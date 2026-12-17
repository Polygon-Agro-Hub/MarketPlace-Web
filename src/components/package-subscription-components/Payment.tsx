"use client";

import React, { useEffect, useState } from "react";
import Image from "next/image";
import { useDispatch, useSelector } from "react-redux";
import { Check, CircleAlert, CreditCard, Info } from "lucide-react";
import { RootState } from "@/store";
import { getCartInfo } from "@/services/auth-service";
import { updateCartInfo } from "@/store/slices/authSlice";
import SavedCardSelection, { PaymentChoice } from "@/components/payment/SavedCardSelection";
import type { SavedCard } from "@/services/card-service";
import Amex from "../../../public/AMEX.png";
import { SubscriptionSummary } from "./Checkout";
import ErrorPopup from "@/components/toast-messages/error-message";
import Loader from "@/components/loader-spinner/Loader";
import {
  buildSubscriptionPayload,
  createSubscriptionOrder,
  initiateSubscriptionPayment,
  waitForSubscriptionOrder,
} from "@/services/subscription-service";
import {
  formatPrice,
  saveSubscriptionCheckoutData,
  SubscriptionCheckoutData,
  SubscriptionSelection,
} from "./subscriptionPlans";

const SESSION_SECONDS = 5 * 60;

const formatTimer = (totalSeconds: number): string =>
  `${String(Math.floor(totalSeconds / 60)).padStart(2, "0")}:${String(totalSeconds % 60).padStart(2, "0")}`;

export type SubscriptionPaymentResult = {
  paidBy: "wallet" | "saved-card";
  orderId?: number;
  invoiceNumber?: string | null;
  isConfirmed?: number | boolean;
};

interface PaymentProps {
  token: string | null;
  selection: SubscriptionSelection;
  checkoutData: SubscriptionCheckoutData;
  /** Session expired -> go back to the checkout step */
  onBack: () => void;
  onSuccess: (result: SubscriptionPaymentResult) => void;
}

const Radio: React.FC<{ checked: boolean; disabled?: boolean }> = ({ checked, disabled }) => (
  <span
    className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 ${
      disabled ? "border-[#D5D8E2]" : "border-[#FF6338]"
    }`}
  >
    {checked && <span className="h-2.5 w-2.5 rounded-full bg-[#FF6338]" />}
  </span>
);

const CardBrands = () => (
  <div className="flex items-center gap-3">
    <svg width="52" height="18" viewBox="0 0 60 20" aria-label="Visa">
      <text
        x="0"
        y="17"
        fontFamily="Arial, Helvetica, sans-serif"
        fontSize="22"
        fontWeight="900"
        fontStyle="italic"
        fill="#1434CB"
        letterSpacing="-1"
      >
        VISA
      </text>
    </svg>
    <svg width="34" height="22" viewBox="0 0 40 26" aria-label="Mastercard">
      <circle cx="13" cy="13" r="12" fill="#EB001B" />
      <circle cx="27" cy="13" r="12" fill="#F79E1B" />
    </svg>
    <Image src={Amex} alt="American Express" width={24} height={24} className="rounded-[3px] object-contain" />
  </div>
);

const Payment: React.FC<PaymentProps> = ({ token, selection, checkoutData, onBack, onSuccess }) => {
  const dispatch = useDispatch();
  const creditBalance = Number(useSelector((state: RootState) => state.auth.cart?.creditBalance)) || 0;

  // Fetch the latest Polygon Wallet balance: the stored one can be stale or 0,
  // which would hide the wallet option below.
  useEffect(() => {
    if (!token) return;
    getCartInfo(token)
      .then((cartInfo) => {
        if (cartInfo) dispatch(updateCartInfo(cartInfo));
      })
      .catch((err) => console.error("Could not refresh wallet balance:", err));
  }, [token, dispatch]);

  /* ---------- session timer ---------- */
  const [remainingSeconds, setRemainingSeconds] = useState(SESSION_SECONDS);
  const isExpired = remainingSeconds <= 0;

  useEffect(() => {
    const expiresAt = Date.now() + SESSION_SECONDS * 1000;
    const id = setInterval(() => {
      const left = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
      setRemainingSeconds(left);
      if (left <= 0) clearInterval(id);
    }, 1000);
    return () => clearInterval(id);
  }, []);

  /* ---------- wallet ---------- */
  const total = checkoutData.grandTotal;
  // The wallet pays the whole subscription or nothing: it can only be used when the
  // balance covers the full total (no part wallet / part card split).
  const canUseWallet = creditBalance > 0 && creditBalance + 0.001 >= total;
  const [useWallet, setUseWallet] = useState(false);
  const walletApplied = useWallet && canUseWallet ? total : 0;
  const remainingToPay = Math.max(total - walletApplied, 0);
  const isFullyCoveredByWallet = useWallet && remainingToPay === 0;

  /* ---------- card ---------- */
  // Step 1: choose a method (images 5-8). Step 2: saved / new card (images 9-10).
  const [showCardChoice, setShowCardChoice] = useState(false);
  const [cardChoice, setCardChoice] = useState<PaymentChoice>("new");
  const [savedCard, setSavedCard] = useState<SavedCard | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (!canUseWallet) setUseWallet(false);
  }, [canUseWallet]);

  // Wallet now covers everything -> the card step no longer applies
  useEffect(() => {
    if (isFullyCoveredByWallet) setShowCardChoice(false);
  }, [isFullyCoveredByWallet]);

  const placeOrder = async () => {
    if (!token) {
      setErrorMessage("Authentication required. Please log in again.");
      return;
    }
    setIsSubmitting(true);
    let redirecting = false;
    try {
      const payload = buildSubscriptionPayload(selection, checkoutData, walletApplied);

      // 1. Polygon Wallet pays everything: the order is placed right away
      if (isFullyCoveredByWallet) {
        const res = await createSubscriptionOrder(payload, token);
        onSuccess({
          paidBy: "wallet",
          orderId: res?.data?.orderId,
          invoiceNumber: res?.data?.invoiceNumber ?? null,
          isConfirmed: res?.data?.isConfirmed,
        });
        return;
      }

      // 2. Saved card: charged without a redirect, then wait for the order
      if (cardChoice === "saved") {
        const session = await initiateSubscriptionPayment({ ...payload, useSavedCard: true }, token);
        const status = await waitForSubscriptionOrder(session.reference, token);
        onSuccess({
          paidBy: "saved-card",
          orderId: status.orderId,
          invoiceNumber: status.invoiceNumber ?? null,
          isConfirmed: status.isConfirmed,
        });
        return;
      }

      // 3. Another card: hosted checkout. The gateway sends the customer back to
      //    /package-subscription?reference=... and the page finishes the order there.
      const session = await initiateSubscriptionPayment(payload, token);
      if (!session?.checkoutUrl) throw new Error("Could not start the card payment.");
      saveSubscriptionCheckoutData(checkoutData);
      redirecting = true;
      window.location.href = session.checkoutUrl;
    } catch (error) {
      console.error("Subscription payment failed:", error);
      setErrorMessage((error as Error)?.message || "Something went wrong. Please try again.");
    } finally {
      if (!redirecting) setIsSubmitting(false);
    }
  };

  const handlePlaceOrders = () => {
    if (isExpired || isSubmitting) return;
    if (isFullyCoveredByWallet) {
      void placeOrder();
      return;
    }
    if (!showCardChoice) {
      setShowCardChoice(true); // go to the saved / new card step first
      return;
    }
    void placeOrder();
  };

  const summaryLines = [
    { label: "For Packages", value: `Rs. ${formatPrice(checkoutData.packageTotal)}` },
    ...(walletApplied > 0
      ? [{ label: "Polygon Wallet Applied", value: `- Rs. ${formatPrice(walletApplied)}` }]
      : []),
  ];

  return (
    <div className="flex flex-col items-start gap-6 lg:flex-row">
      <Loader isVisible={isSubmitting} portal />
      <ErrorPopup
        isVisible={!!errorMessage}
        onClose={() => setErrorMessage("")}
        title="Payment Failed"
        description={errorMessage}
        duration={5000}
      />

      {/* Session expired */}
      {isExpired && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 px-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-2xl">
            <h2 className="text-[18px] font-semibold text-[#1B1D21]">Session Expired</h2>
            <p className="mt-2 text-[13px] text-[#4B5160]">
              Your payment session has expired. Please review your checkout details and try again.
            </p>
            <button
              type="button"
              onClick={onBack}
              className="mt-5 w-full cursor-pointer rounded-full bg-[#FF6338] py-3 text-[14px] font-semibold text-white hover:bg-[#EB5530]"
            >
              Go Back to Checkout
            </button>
          </div>
        </div>
      )}

      {/* ═════════ LEFT ═════════ */}
      <div className="w-full lg:w-2/3">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#FF6338] bg-white px-4 py-1.5 text-[12px] font-medium text-[#FF6338]">
          <span className={`h-1.5 w-1.5 rounded-full bg-[#FF6338] ${remainingSeconds <= 60 ? "animate-pulse" : ""}`} />
          Session expires in: <span className="font-bold">{formatTimer(remainingSeconds)}</span>
        </div>

        {!showCardChoice && (
          <div className="mt-4 rounded-xl bg-[#FBFDE8] px-4 py-3 text-[13px] leading-relaxed text-[#1B1D21]">
            <span className="font-semibold">Note :</span> Order confirmation notifications will be sent to the
            Polygon mobile app 3 days before the scheduled order date. You can also view the notification on the web
            home page.
            <br />
            Please confirm your order by 6:00 PM on the day you receive the notification.
          </div>
        )}

        <div className="mt-4">
          {showCardChoice ? (
            /* ── Step 2: saved card / another card (images 9 & 10) ── */
            <div className="rounded-2xl border border-[#E6E3F5] bg-white p-4 shadow-[0_2px_10px_rgba(30,20,70,0.05)] sm:p-6 md:p-8">
              {savedCard && (
                <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <h1 className="text-[17px] font-semibold text-[#1B1D21]">Saved Card Info</h1>
                  <span className="inline-flex w-max items-center gap-1.5 rounded-full bg-[#F1F0FB] px-3 py-1 text-[11px] text-[#4B5160]">
                    <Info size={13} className="text-[#1B1D21]" />
                    Only 1 card can be saved at a time.
                  </span>
                </div>
              )}
              <SavedCardSelection
                token={token}
                value={cardChoice}
                onChange={setCardChoice}
                onCardLoaded={setSavedCard}
                actionLabel="Place My Orders"
              />
            </div>
          ) : (
            /* ── Step 1: select payment method (images 5-8) ── */
            <div className="rounded-2xl border border-[#E6E3F5] bg-white p-4 shadow-[0_2px_10px_rgba(30,20,70,0.05)] sm:p-6 md:p-8">
              <h1 className="mb-5 text-[17px] font-semibold text-[#1B1D21]">Select Payment Method</h1>

              {/* Polygon Wallet (only when there is a balance; disabled unless it covers the full total) */}
              {creditBalance > 0 && (
                <div className={isFullyCoveredByWallet ? "" : "mb-5"}>
                  <div className="flex items-center gap-3">
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-white ${
                        canUseWallet ? "bg-[#1B1D21]" : "bg-[#C4C7D0]"
                      }`}
                    >
                      <CreditCard size={18} />
                    </span>
                    <div>
                      <div className="flex items-center gap-2">
                        <p className={`text-[15px] font-semibold ${canUseWallet ? "text-[#1B1D21]" : "text-[#B1B5C4]"}`}>
                          Polygon Wallet
                        </p>
                        <button
                          type="button"
                          role="switch"
                          aria-checked={useWallet}
                          aria-label="Use Polygon Wallet"
                          disabled={!canUseWallet}
                          onClick={() => canUseWallet && setUseWallet((prev) => !prev)}
                          className={`relative inline-flex h-5 w-9 items-center rounded-full transition ${
                            !canUseWallet
                              ? "cursor-not-allowed bg-[#E5E7EB]"
                              : useWallet
                                ? "cursor-pointer bg-[#FF6338]"
                                : "cursor-pointer bg-[#D5D8E2]"
                          }`}
                        >
                          <span
                            className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${
                              useWallet ? "translate-x-[18px]" : "translate-x-0.5"
                            }`}
                          />
                        </button>
                      </div>
                      <p className={`text-[12px] ${canUseWallet ? "text-[#6B7280]" : "text-[#B1B5C4]"}`}>
                        Available balance:{" "}
                        <span className={`font-semibold ${canUseWallet ? "text-[#1B1D21]" : "text-[#9A9DB5]"}`}>
                          Rs. {formatPrice(creditBalance - walletApplied)}
                        </span>
                      </p>
                    </div>
                  </div>

                  {!canUseWallet && (
                    <p className="mt-2 flex items-start gap-1.5 text-[12.5px] text-[#F04438]">
                      <CircleAlert size={15} className="mt-[1px] shrink-0 fill-[#F04438] text-white" />
                      <span>
                        You only have <span className="font-semibold">Rs. {formatPrice(creditBalance)}.</span> Please
                        recharge your polygon wallet to pay using polygon wallet.
                      </span>
                    </p>
                  )}

                  {isFullyCoveredByWallet && (
                    <div className="mt-5 flex items-center gap-3 rounded-xl border border-[#BDEFDC] bg-[#E4FBF3] p-4">
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#12A77F] text-white">
                        <Check size={15} />
                      </span>
                      <div>
                        <p className="text-[14px] font-semibold text-[#1B1D21]">
                          Rs. {formatPrice(walletApplied)} applied from your Polygon Wallet.
                        </p>
                        <p className="text-[12px] text-[#12806A]">No additional payment is required.</p>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {!isFullyCoveredByWallet && (
                <>
                  {/* Card */}
                  <div className="flex flex-col gap-3 rounded-xl border border-[#FF6338] bg-[#FFF9F6] px-5 py-4 ring-1 ring-[#FF6338] sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-4">
                      <Radio checked />
                      <div>
                        <span className="text-[15px] font-medium text-[#1B1D21]">Credit / Debit Card</span>
                        <p className="mt-0.5 text-[12px] text-[#6B7280]">
                          Pay securely via IPG Gateway with Visa, Mastercard, or Amex
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-start gap-2 sm:items-end">
                      <p className="text-[12px] font-semibold text-[#1B1D21]">
                        Remaining to Pay : <span className="text-[#FF6338]">Rs. {formatPrice(remainingToPay)}</span>
                      </p>
                      <CardBrands />
                    </div>
                  </div>

                  {/* Cash: never available for subscriptions */}
                  <div className="mt-4 flex cursor-not-allowed items-center gap-4 rounded-xl border border-[#E6E3F5] bg-[#FAFAFC] px-5 py-4">
                    <Radio checked={false} disabled />
                    <span className="text-[15px] font-medium text-[#B1B5C4]">Pay by Cash</span>
                    <span className="rounded-full border border-[#F5B5B5] bg-[#FEF2F2] px-2.5 py-0.5 text-[11px] font-medium text-red-500">
                      Not Available
                    </span>
                  </div>
                  <div className="mt-3 flex items-center gap-3 rounded-xl bg-[#F7F6FD] px-4 py-3 text-[12.5px] text-[#4B5160]">
                    <Info size={15} className="shrink-0 text-[#3B6FE0]" />
                    <span>Cash on delivery is not available for package subscription orders.</span>
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ═════════ RIGHT : ORDER SUMMARY ═════════ */}
      <aside className="w-full lg:sticky lg:top-6 lg:w-1/3">
        <SubscriptionSummary
          lines={summaryLines}
          remaining={remainingToPay}
          buttonLabel="Place My Orders"
          buttonDisabled={isExpired}
          isLoading={isSubmitting}
          onButtonClick={handlePlaceOrders}
        />
      </aside>
    </div>
  );
};

export default Payment;
