"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { Check, X } from "lucide-react";
import { RootState } from "@/store";
import { packageAddToCart } from "@/services/product-service";
import { getCartInfo } from "@/services/auth-service";
import { updateCartInfo } from "@/store/slices/authSlice";
import Loader from "@/components/loader-spinner/Loader";
import {
  formatPrice,
  getSubscriptionPlans,
  PACKAGE_SUBSCRIPTION_ROUTE,
  PlanId,
  saveSubscriptionSelection,
  SubscriptionPackage,
  SubscriptionPlan,
} from "./subscriptionPlans";

interface PackageItem {
  id: number;
  displayName: string;
  quantity: string;
  quantityType: string;
  packageId: number;
  mpItemId: number;
}

interface ViewPackagePopupProps {
  packageItem: SubscriptionPackage;
  packageDetails?: PackageItem[] | null;
  isLoadingDetails: boolean;
  errorDetails?: string | null;
  isAddedToCart?: boolean;
  onClose: () => void;
  onAddToCartStart?: () => void;
  onAddToCartSuccess?: (packageId: number, message: string) => void;
  onAddToCartError?: (message: string) => void;
  onShowLoginPopup: () => void;
  onSubscribe?: (plan: SubscriptionPlan) => void;
  initialPlanId?: PlanId;
}

const PlanCard: React.FC<{
  plan: SubscriptionPlan;
  selected: boolean;
  onSelect: () => void;
}> = ({ plan, selected, onSelect }) => (
  <button
    type="button"
    role="radio"
    aria-checked={selected}
    onClick={onSelect}
    className={`relative flex min-w-0 cursor-pointer flex-col rounded-2xl border-2 px-2.5 pb-3 pt-4 text-left transition-colors ${
      selected
        ? "border-[#FF6338] bg-[#FFF8F5]"
        : "border-[#DCD8F2] bg-white hover:border-[#CFCBEA]"
    }`}
  >
    {plan.badge && (
      <span
        className={`absolute -top-2.5 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white ${
          plan.badge.tone === "green" ? "bg-[#12806A]" : "bg-[#FF6338]"
        }`}
      >
        {plan.badge.text}
      </span>
    )}

    <div className="flex items-start justify-between gap-1">
      <div className="min-w-0">
        <p className="whitespace-nowrap text-[12px] font-semibold leading-tight text-[#1B1D21] sm:text-[13px]">
          {plan.label}
        </p>
        <p className="whitespace-nowrap text-[10px] text-[#6B7280] sm:text-[11px]">{plan.subLabel}</p>
      </div>
      <span
        className={`mt-px flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border-2 ${
          selected ? "border-[#FF6338]" : "border-[#E5B9A9]"
        }`}
      >
        {selected && <span className="h-1.5 w-1.5 rounded-full bg-[#FF6338]" />}
      </span>
    </div>

    <p className="mt-4 whitespace-nowrap text-[14px] font-bold text-[#1B1D21] sm:text-[15px]">
      Rs. {formatPrice(plan.pricePerDelivery)}
    </p>
    <p
      className={`whitespace-nowrap text-[10px] font-medium sm:text-[11px] ${
        plan.freeDelivery ? "text-[#FF6338]" : "text-[#1B1D21]"
      }`}
    >
      {plan.freeDelivery ? "Free Delivery" : "+ Delivery Fee"}
    </p>
  </button>
);

const ViewPackagePopup: React.FC<ViewPackagePopupProps> = ({
  packageItem,
  packageDetails,
  isLoadingDetails,
  errorDetails,
  isAddedToCart = false,
  onClose,
  onAddToCartStart,
  onAddToCartSuccess,
  onAddToCartError,
  onShowLoginPopup,
  onSubscribe,
  initialPlanId,
}) => {
  const router = useRouter();
  const dispatch = useDispatch();
  const token = useSelector((state: RootState) => state.auth.token) as string | null;
  const user = useSelector((state: RootState) => state.auth.user) as object | null;
  const isLoggedIn = !!token && !!user;

  const isRecurring = packageItem.packageType === "Recurring";
  const plans = useMemo(() => {
    const all = getSubscriptionPlans(packageItem);
    if (!onSubscribe) return all;
    const subscriptions = all.filter((p) => !p.isTrial);
    return subscriptions.length ? subscriptions : all;
  }, [packageItem, onSubscribe]);
  const defaultPlanId = plans.some((p) => p.id === initialPlanId) ? (initialPlanId as PlanId) : plans[0].id;
  const [selectedPlanId, setSelectedPlanId] = useState<PlanId>(defaultPlanId);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isNavigating, setIsNavigating] = useState(false);

  useEffect(() => {
    setSelectedPlanId(defaultPlanId);
  }, [defaultPlanId]);

  const selectedPlan = plans.find((p) => p.id === selectedPlanId) ?? plans[0];
  const isCartFlow = !isRecurring || selectedPlan.isTrial;
  const hasDetails = !!packageDetails?.length;

  const handleAddToCart = async () => {
    if (!isLoggedIn) {
      onShowLoginPopup();
      return;
    }
    if (!hasDetails) {
      onAddToCartError?.("Package details are empty");
      return;
    }

    setIsSubmitting(true);
    onAddToCartStart?.();
    try {
      const res = await packageAddToCart(packageItem.id, token as string);
      if (res.status === true) {
        try {
          const cartInfo = await getCartInfo(token as string);
          dispatch(updateCartInfo(cartInfo));
        } catch (cartError) {
          console.error("Error fetching cart info:", cartError);
        }
        onAddToCartSuccess?.(packageItem.id, res.message || "Package added to cart successfully!");
      } else {
        onAddToCartError?.(res.message || "Failed to add package to cart");
      }
    } catch (error) {
      console.error("Error adding to cart:", error);
      onAddToCartError?.("Failed to add package to cart. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSubscribe = () => {
    if (!isLoggedIn) {
      onShowLoginPopup();
      return;
    }
    if (onSubscribe) {
      onSubscribe(selectedPlan);
      return;
    }
    saveSubscriptionSelection({ package: packageItem, plan: selectedPlan });
    setIsNavigating(true);
    router.push(PACKAGE_SUBSCRIPTION_ROUTE);
  };

  const scrollRef = useRef<HTMLDivElement>(null);
  const [scrollIndicator, setScrollIndicator] = useState({ thumbSize: 100, thumbTop: 0 });

  const updateScrollIndicator = useCallback(() => {
    const el = scrollRef.current;
    if (!el || el.scrollHeight <= el.clientHeight + 1) {
      setScrollIndicator({ thumbSize: 100, thumbTop: 0 });
      return;
    }
    const thumbSize = Math.max((el.clientHeight / el.scrollHeight) * 100, 12);
    const scrollRatio = el.scrollTop / (el.scrollHeight - el.clientHeight);
    setScrollIndicator({ thumbSize, thumbTop: scrollRatio * (100 - thumbSize) });
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    updateScrollIndicator();
    const observer = new ResizeObserver(updateScrollIndicator);
    observer.observe(el);
    Array.from(el.children).forEach((child) => observer.observe(child));
    return () => observer.disconnect();
  }, [updateScrollIndicator, packageDetails, plans]);

  const cartButtonDisabled = isAddedToCart || isLoadingDetails || !hasDetails || isSubmitting;
  const subscribeDisabled = isLoadingDetails || !hasDetails || isNavigating;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${packageItem.displayName} package details`}
      className="relative mx-auto flex max-h-[78vh] sm:max-h-[90vh] w-full flex-col overflow-hidden rounded-[22px] bg-white text-[#171d27] shadow-2xl"
      data-package-popup={packageItem.id}
    >
      <Loader isVisible={isNavigating} portal />
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#ececf0] px-5 py-4 sm:px-6">
        <h2 className="pr-4 text-lg font-bold tracking-tight sm:text-xl">{packageItem.displayName}</h2>
        <button
          type="button"
          className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#596579] text-white transition-colors hover:bg-[#414c5e]"
          onClick={onClose}
          aria-label="Close package details"
        >
          <X size={19} />
        </button>
      </div>

      <div className="relative flex min-h-0 flex-1 flex-col">
      <div
        ref={scrollRef}
        onScroll={updateScrollIndicator}
        className="min-h-0 flex-1 overflow-y-auto pb-5 pl-5 pr-7 pt-4 sm:px-6 sm:pb-6 max-md:[scrollbar-width:none] max-md:[&::-webkit-scrollbar]:hidden md:pr-6"
      >
        <div className="mb-4 aspect-[2.1/1] w-full overflow-hidden rounded-xl">
          <Image
            src={packageItem.image}
            alt={packageItem.displayName}
            width={800}
            height={380}
            priority
            className="h-full w-full object-contain"
            style={{ objectPosition: "center" }}
          />
        </div>

        <h3 className="mb-1 text-base font-semibold text-[#ff5635] sm:text-lg [overflow-wrap:anywhere]">{packageItem.displayName}</h3>
        <p className="mb-4 text-sm leading-relaxed text-[#46536a] [overflow-wrap:anywhere]">{packageItem.description}</p>

        {/* Package items */}
        <div className="mb-4 grid grid-cols-2 gap-x-6">
          {isLoadingDetails ? (
            <div className="col-span-2 py-4 text-center text-sm text-[#46536a]">Loading products...</div>
          ) : errorDetails ? (
            <div className="col-span-2 py-4 text-center text-sm text-red-600">{errorDetails}</div>
          ) : (
            packageDetails?.map((item) => (
              <div
                key={item.id}
                className="flex min-w-0 items-center justify-between gap-2 border-b border-[#e7e7e7] py-2 text-xs sm:text-sm"
              >
                <span className="min-w-0 truncate">{item.displayName}</span>
                <span className="shrink-0 text-base font-medium text-[#ff5635]">
                  {item.quantity}
                  {item.quantityType && <span className="ml-1">{item.quantityType}</span>}
                </span>
              </div>
            ))
          )}
        </div>

        {/* Plans (recurring packages only) */}
        {isRecurring && (
          <div className="mb-4">
            <p className="border-b border-[#ececf0] pb-2 text-center text-[13px] font-semibold text-[#1B1D21]">
              Choose your plan
            </p>
            <div
              role="radiogroup"
              aria-label="Choose your plan"
              className={`mt-5 grid gap-x-3 gap-y-5 ${
                plans.length === 1 ? "grid-cols-1" : "grid-cols-2"
              } ${
                ["", "sm:grid-cols-1", "sm:grid-cols-2", "sm:grid-cols-3", "sm:grid-cols-4"][plans.length]
              }`}
            >
              {plans.map((plan) => (
                <PlanCard
                  key={plan.id}
                  plan={plan}
                  selected={plan.id === selectedPlanId}
                  onSelect={() => setSelectedPlanId(plan.id)}
                />
              ))}
            </div>
            {!selectedPlan.isTrial && (
              <p className="mt-3 text-[13px] text-[#46536a]">
                3, 6 &amp; 12-month subscriptions deliver{" "}
                <span className="font-semibold text-[#1B1D21]">once a week</span> on your chosen day.
              </p>
            )}
          </div>
        )}

        {/* Action */}
        {isCartFlow ? (
          <button
            type="button"
            className={`inline-flex w-full items-center justify-center gap-2 rounded-full px-5 py-3 text-sm font-semibold transition-colors sm:text-base ${
              isAddedToCart
                ? "cursor-default bg-[#FFEAE4] text-[#FF6338]"
                : "cursor-pointer bg-[#ff603d] text-white hover:bg-[#f24e2c] disabled:cursor-not-allowed disabled:opacity-50"
            }`}
            onClick={handleAddToCart}
            disabled={cartButtonDisabled}
          >
            {isAddedToCart ? (
              <>
                Added to the Cart
                <Check className="h-4 w-4" aria-hidden="true" />
              </>
            ) : isLoadingDetails ? (
              "Loading..."
            ) : (
              <>
                Add to Cart
                <span className="text-xs font-medium sm:text-sm">
                  · Rs. {formatPrice(isRecurring ? selectedPlan.pricePerDelivery : packageItem.subTotal)}
                </span>
              </>
            )}
          </button>
        ) : (
          <button
            type="button"
            className="inline-flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#ff603d] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#f24e2c] disabled:cursor-not-allowed disabled:opacity-50 sm:text-base"
            onClick={handleSubscribe}
            disabled={subscribeDisabled}
          >
            {isLoadingDetails ? (
              "Loading..."
            ) : (
              <>
                Subscribe
                <span className="text-xs font-bold sm:text-sm">
                  · Rs. {formatPrice(selectedPlan.pricePerDelivery)} X {selectedPlan.deliveries}
                </span>
              </>
            )}
          </button>
        )}
      </div>

      {scrollIndicator.thumbSize < 100 && (
        <div
          className="pointer-events-none absolute bottom-3 right-2 top-3 w-1.5 rounded-full bg-[#E5E7EB] md:hidden"
          aria-hidden="true"
        >
          <div
            className="absolute left-0 w-full rounded-full bg-[#9CA3AF]"
            style={{ height: `${scrollIndicator.thumbSize}%`, top: `${scrollIndicator.thumbTop}%` }}
          />
        </div>
      )}
      </div>
    </div>
  );
};

export default ViewPackagePopup;
