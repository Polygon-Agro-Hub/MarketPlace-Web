"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "@/store";
import {
  BadgeCheck,
  Banknote,
  CalendarCheck,
  CalendarDays,
  ChevronLeft,
  Clock,
  CreditCard,
} from "lucide-react";
import UpdatedOrderSummary, {
  type FulfillmentType,
  type PaymentType,
} from "@/components/order-confirmation-components/UpdatedOrderSummary";
import ViewOrderComponent from "@/components/order-confirmation-components/ViewOrderComponent";
import { CancelOrderPopup } from "@/components/toast-messages/cancel-order-popup";
import SuccessPopup from "@/components/toast-messages/success-message";
import {
  cancelOrder,
  getOrderConfirmation,
  confirmOrder,
  getSubscriptionDeliveryConfirmation,
  confirmSubscriptionDelivery,
  cancelSubscriptionDelivery,
  type OrderConfirmationData,
} from "@/services/retail-service";
import { getCartInfo } from "@/services/auth-service";
import { updateCartInfo } from "@/store/slices/authSlice";
import { sendSms, getCheckoutScheduleInfo } from "@/services/product-service";
import { buildOrderConfirmationSms, splitSmsPhone } from "@/utils/order-sms";
import Loader from "@/components/loader-spinner/Loader";
import { getSavedCard, type SavedCard } from "@/services/card-service";
import SavedCardSelection, {
  type PaymentChoice,
} from "@/components/payment/SavedCardSelection";

const getPaymentPill = (
  paymentType: PaymentType,
  fulfillmentType: FulfillmentType,
): { label: string; icon: "cash" | "card" } | null => {
  const cashLabel =
    fulfillmentType === "delivery"
      ? "Pay on Delivery (Cash)"
      : "Pay on Pickup (Cash)";

  switch (paymentType) {
    case "COD":
    case "COP":
    case "CASH_CREDIT":
      return { label: cashLabel, icon: "cash" };
    case "CARD":
    case "CARD_CREDIT":
      return { label: "Card Payment", icon: "card" };
    case "FULLY_CREDIT":
    default:
      return null;
  }
};

const PaymentMethodCard: React.FC<{
  paymentType: PaymentType;
  fulfillmentType: FulfillmentType;
}> = ({ paymentType, fulfillmentType }) => {
  const pill = getPaymentPill(paymentType, fulfillmentType);
  if (!pill) return null;

  const Icon = pill.icon === "card" ? CreditCard : Banknote;

  return (
    <div className="flex items-center gap-3 rounded-full bg-gray-100 px-4 py-3.5">
      <Icon className="h-4 w-4 shrink-0 text-gray-700" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-sm text-gray-900">Payment Method</p>
        <p className="text-sm font-medium text-gray-700">{pill.label}</p>
      </div>
      <BadgeCheck
        className="h-5 w-5 shrink-0 text-blue-600"
        aria-label="Selected"
      />
    </div>
  );
};

const ScheduledDateText: React.FC<{ label?: string | null }> = ({ label }) => {
  const m = /^([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})$/.exec(String(label || "").trim());
  if (!m) return <>{label}</>;
  const day = Number(m[2]);
  const suffix =
    day % 10 === 1 && day !== 11
      ? "st"
      : day % 10 === 2 && day !== 12
        ? "nd"
        : day % 10 === 3 && day !== 13
          ? "rd"
          : "th";
  return (
    <>
      {day}
      <sup>{suffix}</sup> {m[1]} {m[3]}
    </>
  );
};

const OrderConfirmationContent = () => {
  const searchParams = useSearchParams();
  const processedOrderId = searchParams.get("processedOrderId");
  // Package Subscription delivery from the popup: no processorders row until confirm / cancel
  const subscriptionOrderId = searchParams.get("subscriptionOrderId");
  const sheduleDate = searchParams.get("sheduleDate");
  const isSubscriptionDelivery =
    !processedOrderId && !!subscriptionOrderId && !!sheduleDate;
  const hasTarget = !!processedOrderId || isSubscriptionDelivery;
  const token = useSelector((state: RootState) => state.auth.token);
  const dispatch = useDispatch();

  const loadOrder = () =>
    isSubscriptionDelivery
      ? getSubscriptionDeliveryConfirmation(token!, subscriptionOrderId!, sheduleDate!)
      : getOrderConfirmation(token!, processedOrderId!);

  const [order, setOrder] = useState<OrderConfirmationData | null>(null);
  const [loading, setLoading] = useState(hasTarget);
  const [error, setError] = useState<string | null>(null);
  const [detailsOpen, setDetailsOpen] = useState(false);

  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [successVisible, setSuccessVisible] = useState(false);
  const [cancelSuccessVisible, setCancelSuccessVisible] = useState(false);
  const confirmationSmsSent = useRef(false);
  const [savedCard, setSavedCard] = useState<SavedCard | null>(null);
  const [showCardSelection, setShowCardSelection] = useState(false);
  const [cardChoice, setCardChoice] = useState<PaymentChoice>("new");
  const [saveCard, setSaveCard] = useState(false);
  // Regular recurring delivery: processorders row created on the first confirm attempt
  const [createdProcessOrderId, setCreatedProcessOrderId] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    getSavedCard(token)
      .then((card) => {
        if (!cancelled) {
          setSavedCard(card);
          setCardChoice(card ? "saved" : "new");
        }
      })
      .catch(() => {
        if (!cancelled) setSavedCard(null);
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  const notifyOrderConfirmed = async (
    paymentCompleted: boolean,
    invoiceNumber?: string | null, // subscription delivery: invoice is made on confirm
  ) => {
    if (confirmationSmsSent.current || !order || !token) return;

    const message = buildOrderConfirmationSms({
      paymentType: order.summary.paymentType,
      invNo: invoiceNumber ?? order.invoiceNumber,
      paymentCompleted,
    });
    if (!message) return;

    confirmationSmsSent.current = true;
    try {
      const info = await getCheckoutScheduleInfo(token);
      if (!info?.data?.phoneNumber) return;
      void sendSms(
        info.data.phoneCode || "+94",
        info.data.phoneNumber,
        message,
      );
    } catch (e) {
      console.warn("Confirmation SMS skipped:", e);
    }
  };

  useEffect(() => {
    if (!hasTarget || !token) return;
    let cancelled = false;

    setLoading(true);
    loadOrder()
      .then((data) => {
        if (cancelled) return;
        setOrder(data);
        setError(null);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("Failed to load order confirmation:", err);
        setError("Failed to load your order. Please try again.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [processedOrderId, subscriptionOrderId, sheduleDate, token]);

  useEffect(() => {
    if (!processedOrderId || !token || !order || order.isConfirmed) return;
    if (searchParams.get("returned") !== "1") return;

    let tries = 0;
    const id = setInterval(async () => {
      tries += 1;
      try {
        const fresh = await getOrderConfirmation(token, processedOrderId);
        setOrder(fresh);
        if (fresh.isConfirmed || tries >= 10) clearInterval(id);
      } catch {
        clearInterval(id);
      }
    }, 3000);

    return () => clearInterval(id);
  }, [processedOrderId, token, order?.isConfirmed, searchParams]);

  useEffect(() => {
    if (searchParams.get("returned") === "1" && order?.isConfirmed) {
      setSubmitting(false);
      notifyOrderConfirmed(true);
      setSuccessVisible(true);
    }
  }, [order?.isConfirmed, searchParams, order]);

  if (loading) {
    return (
      <div className="flex h-[70vh] flex-col items-center justify-center text-center">
        <Loader isVisible={true} />
      </div>
    );
  }

  if (error) {
    return <div className="py-16 text-center text-red-600">{error}</div>;
  }

  if (!order) {
    return (
      <div className="py-16 text-center text-gray-500">No order selected.</div>
    );
  }

  // processorders row to act on (a subscription delivery may not have one yet)
  const targetProcessOrderId =
    processedOrderId ??
    createdProcessOrderId ??
    (order.processOrderId ? String(order.processOrderId) : null);
  const isNewSubscriptionDelivery = isSubscriptionDelivery && !targetProcessOrderId;
  const isPrepaid = order.summary.paymentType === "PREPAID";

  const handleConfirm = async () => {
    if (!token || submitting) return;

    // if (typeof window !== "undefined") {
    window.scrollTo({ top: 0, behavior: "smooth" });
    // }

    // Package Subscription delivery: the backend creates the processorders row (with QR) now
    if (isNewSubscriptionDelivery && isPrepaid) {
      try {
        setSubmitting(true);
        setActionError(null);
        const result = await confirmSubscriptionDelivery(
          token,
          subscriptionOrderId!,
          sheduleDate!,
        );
        setOrder((prev) =>
          prev ? { ...prev, isConfirmed: true, invoiceNumber: result.invoiceNumber } : prev,
        );
        setSubmitting(false);
        notifyOrderConfirmed(true, result.invoiceNumber);
        setSuccessVisible(true);
      } catch (err: any) {
        setActionError(
          err?.message || "Could not confirm your order. Please try again.",
        );
        setSubmitting(false);
      }
      return;
    }

    if (!targetProcessOrderId && !isNewSubscriptionDelivery) return;

    const isCardPayment =
      order?.summary.paymentType === "CARD" ||
      order?.summary.paymentType === "CARD_CREDIT";

    if (isCardPayment && !showCardSelection) {
      setShowCardSelection(true);
      setCardChoice(savedCard ? "saved" : "new");
      return;
    }

    try {
      setSubmitting(true);
      setActionError(null);

      let processedOrderId = targetProcessOrderId;
      let invoiceNumber = order.invoiceNumber;

      // Regular recurring delivery: create its processorders row first, then the normal flow
      if (!processedOrderId) {
        const created = await confirmSubscriptionDelivery(
          token,
          subscriptionOrderId!,
          sheduleDate!,
        );
        processedOrderId = String(created.processOrderId);
        invoiceNumber = created.invoiceNumber;
        setCreatedProcessOrderId(processedOrderId);
        setOrder((prev) =>
          prev
            ? { ...prev, invoiceNumber, processOrderId: created.processOrderId }
            : prev,
        );
      }

      const result = await confirmOrder(
        token,
        processedOrderId,
        showCardSelection && cardChoice === "saved",
      );

      if (result.paymentUrl) {
        router.replace(result.paymentUrl);
        return;
      }

      // Charge still settling: wait for the webhook to confirm the order (~60s)
      if (result.processing) {
        for (let i = 0; i < 30; i++) {
          await new Promise((r) => setTimeout(r, 2000));
          const fresh = await getOrderConfirmation(token, processedOrderId);
          if (fresh.isConfirmed) {
            setOrder(fresh);
            setSubmitting(false);
            notifyOrderConfirmed(true, invoiceNumber);
            setSuccessVisible(true);
            return;
          }
        }
        throw new Error(
          "Your payment is still processing. Please check your orders in a moment before trying again.",
        );
      }

      setSubmitting(false);
      notifyOrderConfirmed(true, invoiceNumber);
      setSuccessVisible(true);
    } catch (err: any) {
      if (
        ["NO_SAVED_CARD", "CARD_EXPIRED", "CARD_NOT_USABLE", "PAYMENT_DECLINED"].includes(err?.code)
      ) {
        setCardChoice("new");
      }
      setActionError(
        err?.message || "Could not confirm your order. Please try again.",
      );
      setSubmitting(false);
    }
  };

  const handleCancel = () => {
    setActionError(null);
    setCancelOpen(true);
  };

  const handleCancelConfirm = async () => {
    if (!token || submitting || (!targetProcessOrderId && !isNewSubscriptionDelivery)) return;

    try {
      setSubmitting(true);
      setActionError(null);
      if (isNewSubscriptionDelivery) {
        // Recurring delivery with no row yet: saved as a 'Cancelled' processorders row
        await cancelSubscriptionDelivery(token, subscriptionOrderId!, sheduleDate!);
      } else {
        await cancelOrder(token, targetProcessOrderId!);
      }
      try {
        const updatedCartInfo = await getCartInfo(token);
        dispatch(updateCartInfo(updatedCartInfo));
      } catch (balanceError) {
        console.error(
          "Failed to refresh credit balance after cancellation:",
          balanceError,
        );
      }
      setCancelOpen(false);
      setCancelSuccessVisible(true);
    } catch (err: any) {
      setActionError(
        err?.message || "Could not cancel your order. Please try again.",
      );
      throw err;
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <main
      aria-busy={submitting}
      className={`mx-auto w-full max-w-[1200px] px-4 pb-8 sm:px-6 lg:px-8 ${showCardSelection ? "pt-4 md:pt-3 md:-mt-6" : "pt-4 md:-mt-6 md:pt-3"
        }`}
    >
      <Loader
        isVisible={submitting}
        overlayClassName="!z-[9999] !backdrop-blur-md bg-white/25"
        portal
      />
      {showCardSelection ? (
        /* Payment step: Go Back + heading */
        <>
          <button
            type="button"
            onClick={() => {
              setActionError(null);
              setShowCardSelection(false);
            }}
            className="mt-8 inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-gray-900 underline underline-offset-2 md:mt-0"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Go Back
          </button>
          <h1 className="mt-6 text-2xl font-bold text-gray-900">
            Please Complete Your Payment
          </h1>
        </>
      ) : (
        <>
          {/* Status pill */}
          <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 px-3 py-2">
            <span className="h-2 w-2 rounded-full bg-[#FF6338]" />
            {/* Order Status: {order.statusLabel} */}
            <p className="text-[#475469] font-[600] text-xs md:text-sm">Order Status: Pending Review</p>
          </span>

          {/* Heading */}
          <h1 className="mt-4 text-2xl font-bold text-gray-900 md:text-3xl">
            Order Confirmation
          </h1>
          {/* Subscription: no subtitle. Others: scheduled date (no invoice number) */}
          {!isPrepaid && (
            <p className="mt-1 text-sm text-gray-600 md:text-base">
              Here is the updated total for your order scheduled to{" "}
              <ScheduledDateText label={order.schedule.date} />.
            </p>
          )}

          {/* Action required */}
          <div className="mt-5 flex items-center gap-3 rounded-3xl bg-gray-100 px-5 py-4">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-black text-sm font-bold text-white">
              !
            </span>
            <div>
              <p className="text-sm font-semibold text-gray-900">Action Required</p>
              <p className="text-xs text-gray-600 sm:text-sm">
                Review your updated order details below. Please confirm to proceed
                with scheduling before {order.confirmBefore} or cancel if no longer
                needed.
              </p>
            </div>
          </div>
        </>
      )}
      {actionError && (
        <p role="alert" className="mt-3 text-sm text-red-600">
          {actionError}
        </p>
      )}

      {/* Two columns */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-[1fr_360px] lg:items-start">
        {/* Left: card selection or schedule */}
        {showCardSelection ? (
          <SavedCardSelection
            token={token}
            value={cardChoice}
            onChange={setCardChoice}
            actionLabel="Pay Now"
            onCardLoaded={setSavedCard}
          />
        ) : (
          <section
            aria-label="Order schedule"
            className="rounded-3xl border border-gray-100 bg-white p-5 shadow-sm"
          >
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-1.5 text-base font-semibold text-gray-900">
                <CalendarCheck
                  className="h-4 w-4 text-blue-600"
                  aria-hidden="true"
                />
                Order Schedule
              </h2>
              <button
                type="button"
                onClick={() => setDetailsOpen(true)}
                className="text-sm font-medium text-blue-600 underline underline-offset-2 hover:text-blue-800 cursor-pointer"
              >
                View Order Details
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="flex items-center gap-3 rounded-lg bg-gray-100 px-4 py-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black">
                  <CalendarDays
                    className="h-4 w-4 text-white"
                    aria-hidden="true"
                  />
                </span>
                <div>
                  <p className="text-xs text-gray-600">Schedule Date</p>
                  <p className="text-base font-semibold text-gray-900">
                    {order.schedule.date}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-lg bg-gray-100 px-4 py-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-black">
                  <Clock className="h-4 w-4 text-white" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs text-gray-600">Schedule Time Slot</p>
                  <p className="text-base font-semibold text-gray-900">
                    {order.schedule.timeSlot}
                  </p>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Right: summary + payment method */}
        <aside className="space-y-4">
          {order.isConfirmed ? (
            <div className="rounded-3xl bg-green-50 p-5 text-sm text-green-800">
              This order has already been confirmed.
            </div>
          ) : (
            <>
              <UpdatedOrderSummary
                data={{
                  ...order.summary,
                  savedCard: savedCard
                    ? {
                      brand:
                        savedCard.scheme?.toLowerCase() === "visa"
                          ? "visa"
                          : "mastercard",
                      last4: savedCard.last4,
                    }
                    : undefined,
                }}
                onConfirm={handleConfirm}
                onCancel={handleCancel}
                submitting={submitting}
                showCardSelection={showCardSelection}
              />
            </>
          )}
          {!showCardSelection && (
            <PaymentMethodCard
              paymentType={order.summary.paymentType}
              fulfillmentType={order.summary.fulfillmentType}
            />
          )}
          {!order.isConfirmed && !!order.summary.deliveryFeeWaived && (
            <div className="rounded-2xl bg-green-50 px-4 py-3 text-xs text-green-700 sm:text-sm">
              <p className="font-semibold text-green-800">Free Delivery Unlocked!</p>
              <p className="mt-0.5">
                When you confirm your order, you&apos;ll enjoy free delivery because you
                already have{" "}
                {order.summary.freeDeliveryOrderType === "subscription"
                  ? "a subscription order"
                  : "another order"}{" "}
                scheduled for <ScheduledDateText label={order.schedule.date} />. Since
                both orders are scheduled for the same day, your delivery fee is waived.
                Enjoy!
              </p>
            </div>
          )}
        </aside>
      </div>

      {/* View order details drawer */}
      <ViewOrderComponent
        open={detailsOpen}
        onClose={() => setDetailsOpen(false)}
        details={order.details}
        summary={order.summary}
      />

      <CancelOrderPopup
        open={cancelOpen}
        creditAmount={order.summary.cancelRefundAmount ?? order.summary.creditApplied}
        subscriptionRefund={
          order.summary.paymentType === "PREPAID"
            ? {
                amount: order.summary.packagesTotal ?? order.summary.total,
                endDate: order.summary.subscriptionEndDate,
              }
            : undefined
        }
        onClose={() => setCancelOpen(false)}
        onConfirm={handleCancelConfirm}
      />

      <SuccessPopup
        isVisible={successVisible}
        title="Order confirmed successfully!"
        description="Your order has been confirmed."
        onClose={() => router.replace("/")}
      />

      <SuccessPopup
        isVisible={cancelSuccessVisible}
        title="Order cancelled successfully!"
        description={
          order.summary.cancelRefundAmount || order.summary.creditApplied
            ? "Your order has been cancelled, and your Polygon Wallet amount has been refunded."
            : "Your order has been cancelled."
        }
        onClose={() => router.replace("/")}
      />
    </main>
  );
};

const OrderConfirmationPage = () => (
  <Suspense fallback={null}>
    <OrderConfirmationContent />
  </Suspense>
);

export default OrderConfirmationPage;
