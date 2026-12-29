"use client";

import React from "react";
import { ArrowRight, Check } from "lucide-react";
import { formatPrice, getSelectionTotals, SubscriptionSelection } from "./subscriptionPlans";

interface SummaryLine {
  label: string;
  value: string;
  tone?: "default" | "green";
}

interface SubscriptionSummaryProps {
  selection: SubscriptionSelection;
  extraLines?: SummaryLine[];
  showDelivery?: boolean;
  totalLabel?: string;
  total?: number;
  buttonLabel: React.ReactNode;
  buttonDisabled?: boolean;
  disabledHint?: string;
  isLoading?: boolean;
  onButtonClick: () => void;
}

const pad2 = (n: number) => String(n).padStart(2, "0");

const SubscriptionSummary: React.FC<SubscriptionSummaryProps> = ({
  selection,
  extraLines = [],
  showDelivery = true,
  totalLabel = "Remaining to Pay",
  total,
  buttonLabel,
  buttonDisabled = false,
  disabledHint,
  isLoading = false,
  onButtonClick,
}) => {
  const totals = getSelectionTotals(selection);
  const addons = selection.addons ?? [];
  const deliveries = totals.deliveries;

  return (
    <div className="rounded-2xl border border-[#E9E7F3] bg-white p-4 shadow-[0_8px_30px_rgba(30,20,70,0.06)] md:p-6">
      <div className="mb-5 flex items-center justify-between">
        <h2 className="text-[18px] font-semibold text-[#1B1D21]">Order Summary</h2>
        <span className="rounded-full bg-[#F4F2FA] px-3 py-1 text-[12px] font-semibold text-[#4B5160]">
          {pad2(totals.itemCount)} {totals.itemCount === 1 ? "Item" : "Items"}
        </span>
      </div>

      <div className="space-y-2.5 text-[13px]">
        {/* Main package */}
        <div>
          <div className="flex justify-between gap-3 text-[14px] font-medium text-[#1B1D21]">
            <span>Main Packages</span>
            <span className="whitespace-nowrap font-semibold">Rs. {formatPrice(totals.mainTotal)}</span>
          </div>
          <div className="mt-1.5 flex justify-between gap-3 rounded-md bg-[#F7F6FD] px-2.5 py-1.5 text-[12px] text-[#4B5160]">
            <span className="min-w-0 truncate">{selection.package.displayName}</span>
            <span className="whitespace-nowrap">
              Rs. {formatPrice(totals.mainPerDelivery)} x {deliveries}
            </span>
          </div>
        </div>

        {/* Add-ons */}
        {addons.length > 0 && (
          <div className="border-t border-[#EEEEF2] pt-2.5">
            <div className="flex justify-between gap-3 text-[14px] font-medium text-[#1B1D21]">
              <span>Add-on packages</span>
              <span className="whitespace-nowrap font-semibold">Rs. {formatPrice(totals.addonTotal)}</span>
            </div>
            <div className="mt-1.5 space-y-1">
              {addons.map((addon) => (
                <div
                  key={addon.id}
                  className="flex justify-between gap-3 rounded-md bg-[#F7F6FD] px-2.5 py-1.5 text-[12px] text-[#4B5160]"
                >
                  <span className="min-w-0 truncate">{addon.displayName}</span>
                  <span className="whitespace-nowrap">
                    Rs. {formatPrice(addon.pricePerDelivery)} x {deliveries}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}

        {extraLines.map((line) => (
          <div
            key={line.label}
            className={`flex justify-between gap-3 border-t border-[#EEEEF2] pt-2.5 text-[14px] font-medium ${
              line.tone === "green" ? "text-[#12806A]" : "text-[#1B1D21]"
            }`}
          >
            <span>{line.label}</span>
            <span className="whitespace-nowrap font-semibold">{line.value}</span>
          </div>
        ))}

        {showDelivery && (
          <div className="flex items-center justify-between gap-3 border-t border-[#EEEEF2] pt-2.5 text-[14px] font-medium text-[#1B1D21]">
            <span>Delivery Fee</span>
            <span className="rounded-full bg-[#DDF7EE] px-3 py-0.5 text-[12px] font-bold text-[#12806A]">FREE</span>
          </div>
        )}
      </div>

      {showDelivery && (
        <div className="mt-4 flex gap-3 rounded-xl bg-[#E4FBF3] p-3">
          <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#12A77F] text-[#12A77F]">
            <Check size={12} />
          </span>
          <div>
            <p className="text-[12px] font-semibold text-[#12806A]">Free Delivery Unlocked!</p>
            <p className="text-[11px] text-[#4B5F57]">
              Congratulations! Free delivery is applied to all recurring scheduled orders.
            </p>
          </div>
        </div>
      )}

      {/* Saves X from the selected add-ons (only when positive) */}
      {totals.savings > 0 && (
        <div className="mt-4 rounded-xl bg-[#E4FBF3] p-3">
          <p className="text-[12px] font-semibold text-[#12806A]">Congratulations!</p>
          <p className="text-[11px] text-[#12806A]">
            You&apos;ve saved Rs. {formatPrice(totals.savings)} compared to the average market price by purchasing our
            add-on packages. Enjoy more value for less!
          </p>
        </div>
      )}

      <div className="mt-5 flex items-end justify-between border-t border-[#EEEEF2] pt-4">
        <p className="text-[14px] font-semibold text-[#1B1D21] md:text-[16px]">{totalLabel}</p>
        <p className="text-[22px] font-bold leading-none text-[#1B1D21] md:text-[26px]">
          Rs. {formatPrice(total ?? totals.grandTotal)}
        </p>
      </div>

      <div className="group relative mt-5">
        <button
          type="button"
          onClick={onButtonClick}
          disabled={isLoading}
          aria-disabled={buttonDisabled}
          className={`flex w-full items-center justify-center gap-2 rounded-full py-3.5 font-semibold transition ${
            buttonDisabled || isLoading
              ? "cursor-not-allowed bg-[#EBEEF2] text-[#B1BAC3]"
              : "cursor-pointer bg-[#FF6338] text-white shadow-[0_10px_24px_rgba(255,99,56,0.35)] hover:bg-[#EB5530]"
          }`}
        >
          {isLoading ? (
            "Processing..."
          ) : (
            <>
              {buttonLabel} <ArrowRight size={16} />
            </>
          )}
        </button>
        {buttonDisabled && !isLoading && disabledHint && (
          <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-gray-800 px-3 py-2 text-sm text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
            {disabledHint}
            <div className="absolute left-1/2 top-full h-0 w-0 -translate-x-1/2 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-800" />
          </div>
        )}
      </div>
    </div>
  );
};

export default SubscriptionSummary;
