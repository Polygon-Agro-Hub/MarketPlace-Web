"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { RootState } from "@/store";
import { updateCartInfo } from "@/store/slices/authSlice";
import { getCartInfo } from "@/services/auth-service";
import { sendSubscriptionPlacedSms, waitForSubscriptionOrder } from "@/services/subscription-service";
import ErrorPopup from "@/components/toast-messages/error-message";
import SuccessPopup from "@/components/toast-messages/success-message";
import Loader from "@/components/loader-spinner/Loader";
import CartStepper from "@/components/top-navigation/CartStepper";
import Checkout from "@/components/package-subscription-components/Checkout";
import Payment, { SubscriptionPaymentResult } from "@/components/package-subscription-components/Payment";
import YourPackages from "@/components/package-subscription-components/YourPackages";
import {
  clearSubscriptionCheckoutData,
  clearSubscriptionSelection,
  readSubscriptionCheckoutData,
  readSubscriptionSelection,
  saveSubscriptionSelection,
  SubscriptionCheckoutData,
  SubscriptionSelection,
} from "@/components/package-subscription-components/subscriptionPlans";

type Step = "packages" | "checkout" | "payment" | "success";
type FlowStep = Exclude<Step, "success">;

const STEPPER_INDEX: Record<FlowStep, number> = { packages: 1, checkout: 2, payment: 3 };

const STEP_LABELS = ["1. Your Package", "2. Checkout", "3. Payment & Bill"];
const ORDERS_ROUTE = "/history/order";

const sparkle = (x: number, y: number, r: number) =>
  `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`;

const SuccessIcon = () => (
  <svg viewBox="0 0 120 120" className="h-[110px] w-[110px] sm:h-[120px] sm:w-[120px]" aria-hidden="true">
    <circle cx="60" cy="60" r="55" fill="#F7F7F7" />
    <circle cx="60" cy="60" r="42" fill="none" stroke="#FF8F14" strokeWidth="2.5" />
    <circle cx="60" cy="60" r="37" fill="#FF8F14" />
    <path d="M43 61l12 11 22-21" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
    <g fill="#FF8F14">
      <path d={sparkle(13, 24, 5)} />
      <path d={sparkle(98, 16, 4)} />
      <path d={sparkle(110, 69, 7)} />
      <path d={sparkle(19, 97, 9)} />
      <path d={sparkle(93, 94, 4)} />
    </g>
  </svg>
);

export default function PackageSubscriptionPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const token = useSelector((state: RootState) => state.auth.token) as string | null;
  const user = useSelector((state: RootState) => state.auth.user);
  const isRehydrated = useSelector(
    (state: RootState) => (state as unknown as { _persist?: { rehydrated?: boolean } })._persist?.rehydrated ?? true,
  );

  const [selection, setSelection] = useState<SubscriptionSelection | null>(null);
  const [checkoutData, setCheckoutData] = useState<SubscriptionCheckoutData | null>(null);
  const [step, setStep] = useState<Step>("packages");
  const [ready, setReady] = useState(false);
  const [verifyingPayment, setVerifyingPayment] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [showRemovedPopup, setShowRemovedPopup] = useState(false);
  const handledReturnRef = useRef(false);
  const smsSentRef = useRef(false);
  const stepRef = useRef<Step>("packages");
  stepRef.current = step;
  const hasCheckoutDataRef = useRef(false);
  hasCheckoutDataRef.current = !!checkoutData;
  const stepStackRef = useRef<FlowStep[]>(["packages"]);
  const stepIndexRef = useRef(0);

  // Order-placed SMS (once per order), same rule set as the normal order flow
  const notifyPlaced = (
    result: { invoiceNumber?: string | null; isConfirmed?: number | boolean },
    firstOrderDate: string | null,
  ) => {
    if (!token || smsSentRef.current) return;
    smsSentRef.current = true;
    void sendSubscriptionPlacedSms(token, {
      firstOrderDate,
      isConfirmed: result.isConfirmed,
      invoiceNumber: result.invoiceNumber,
      buyerType: user?.buyerType,
    });
  };

  const homeUrl = user?.buyerType === "Wholesale" ? "/wholesale/home" : "/";

  useEffect(() => {
    if (!isRehydrated) return;
    const saved = readSubscriptionSelection();
    if (!saved || saved.plan.isTrial || !token) {
      router.replace("/");
      return;
    }
    setSelection(saved);
    setReady(true);

    if (handledReturnRef.current) return;
    handledReturnRef.current = true;
    const params = new URLSearchParams(window.location.search);
    const reference = params.get("reference");
    if (!reference) return;

    const savedCheckout = readSubscriptionCheckoutData();
    window.history.replaceState(window.history.state, "", "/package-subscription");
    if (savedCheckout) {
      setCheckoutData(savedCheckout);
      setStep("payment");
      stepStackRef.current = ["payment"];
      stepIndexRef.current = 0;
    }

    if (params.get("status") === "cancel") {
      setErrorMessage("The card payment was cancelled. Please try again.");
      return;
    }

    setVerifyingPayment(true);
    waitForSubscriptionOrder(reference, token, params.get("checkout") || params.get("checkoutId"))
      .then((status) => {
        notifyPlaced(status, savedCheckout?.orderDates?.[0] ?? null);
        clearSubscriptionCheckoutData();
        clearSubscriptionSelection();
        setStep("success");
      })
      .catch((err: Error) => setErrorMessage(err.message || "Could not confirm the card payment."))
      .finally(() => setVerifyingPayment(false));
  }, [isRehydrated, token, router]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, [step]);

  useEffect(() => {
    window.history.replaceState(
      { ...window.history.state, subscriptionStepIndex: 0 },
      "",
      window.location.href,
    );
  }, []);

  const goForward = (next: FlowStep) => {
    const stack = stepStackRef.current.slice(0, stepIndexRef.current + 1);
    stack.push(next);
    stepStackRef.current = stack;
    stepIndexRef.current = stack.length - 1;
    window.history.pushState(
      { ...window.history.state, subscriptionStepIndex: stepIndexRef.current },
      "",
      window.location.href,
    );
    setStep(next);
  };

  const goBackTo = (target: FlowStep) => {
    const index = stepStackRef.current.lastIndexOf(target, stepIndexRef.current);
    if (index >= 0 && index < stepIndexRef.current) {
      window.history.go(index - stepIndexRef.current);
      return;
    }
    stepStackRef.current = [target];
    stepIndexRef.current = 0;
    window.history.replaceState({ ...window.history.state, subscriptionStepIndex: 0 }, "", window.location.href);
    setStep(target);
  };

  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      if (stepRef.current === "success") {
        router.replace(homeUrl);
        return;
      }
      const index = Number(e.state?.subscriptionStepIndex);
      if (!Number.isInteger(index) || index < 0 || index >= stepStackRef.current.length) return;
      const target = stepStackRef.current[index];
      if (target === "payment" && !hasCheckoutDataRef.current) return;
      stepIndexRef.current = index;
      setStep(target);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [router, homeUrl]);

  const goToCheckout = () => goBackTo("checkout");

  const handleSelectionChange = (next: SubscriptionSelection) => {
    setSelection(next);
    saveSubscriptionSelection(next);
  };

  const handleRemoveMain = () => {
    clearSubscriptionCheckoutData();
    clearSubscriptionSelection();
    setShowRemovedPopup(true);
  };

  const handleProceedToPayment = (data: SubscriptionCheckoutData) => {
    setCheckoutData(data);
    goForward("payment");
  };

  const handlePaymentSuccess = (result: SubscriptionPaymentResult) => {
    notifyPlaced(result, checkoutData?.orderDates?.[0] ?? null);
    clearSubscriptionCheckoutData();
    clearSubscriptionSelection();
    setStep("success");
  };

  useEffect(() => {
    if (step !== "success" || !token) return;
    getCartInfo(token)
      .then((cartInfo) => dispatch(updateCartInfo(cartInfo)))
      .catch((err) => console.error("Error refreshing cart info:", err));
  }, [step, token, dispatch]);

  if (!ready || !selection || verifyingPayment) {
    return (
      <div className="min-h-[60vh]">
        <Loader isVisible portal />
      </div>
    );
  }

  if (step === "success") {
    const btnCls =
      "cursor-pointer rounded-full px-9 py-3 text-[15px] font-semibold text-white shadow-md transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2";
    return (
      <main className="flex flex-col items-center bg-white px-4 pb-16 pt-8 text-center sm:pt-10">
        <SuccessIcon />
        <h1 className="mx-auto mt-6 max-w-[260px] text-xl font-bold leading-snug text-[#171C26] sm:max-w-none sm:text-2xl">
          {selection.plan.label} Subscription Activated Successfully!
        </h1>
        <p className="mt-6 max-w-3xl text-sm text-[#4B5563] sm:text-[15px]">
          Thank you for choosing Polygon! We are committed to providing you with the best products, quality, and
          service possible.
        </p>
        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => router.replace(ORDERS_ROUTE)}
            className={`${btnCls} bg-[#FF6338] hover:bg-[#EB5530] focus-visible:ring-[#FF6338]`}
          >
            View Order History
          </button>
          <button
            type="button"
            onClick={() => router.push(homeUrl)}
            className={`${btnCls} bg-[#171C26] hover:bg-black focus-visible:ring-[#171C26]`}
          >
            Continue Shopping
          </button>
        </div>
      </main>
    );
  }

  return (
    <div className="px-3 pb-3 pt-4 sm:px-4 sm:pt-0 sm:pb-5 md:px-8 lg:px-12">
      <ErrorPopup
        isVisible={!!errorMessage}
        onClose={() => setErrorMessage("")}
        title="Payment Failed"
        description={errorMessage}
        duration={5000}
      />
      <SuccessPopup
        isVisible={showRemovedPopup}
        onClose={() => router.push(homeUrl)}
        title="Package Removed!"
        description="Your subscription package was removed successfully."
        duration={2000}
      />
      <CartStepper
        activeStep={STEPPER_INDEX[step as FlowStep]}
        labels={STEP_LABELS}
        className="!mt-0"
        clickableSteps={step === "payment" ? [1, 2] : step === "checkout" ? [1] : []}
        onStepClick={(s) => {
          if (s === 1) goBackTo("packages");
          else if (s === 2) goToCheckout();
        }}
      />

      <div className={step === "payment" ? "mt-6" : ""}>
        {step === "packages" && (
          <YourPackages
            token={token}
            selection={selection}
            onChange={handleSelectionChange}
            onProceed={() => goForward("checkout")}
            onRemoveMain={handleRemoveMain}
          />
        )}

        {step === "checkout" && (
          <Checkout
            token={token}
            selection={selection}
            initialData={checkoutData}
            onProceed={handleProceedToPayment}
          />
        )}

        {step === "payment" && checkoutData && (
          <Payment
            token={token}
            selection={selection}
            checkoutData={checkoutData}
            onBack={() => goBackTo("packages")}
            onSuccess={handlePaymentSuccess}
          />
        )}
      </div>
    </div>
  );
}
