// components/payment/CouponSection.tsx
import React from "react";
import { Check } from "lucide-react";
import type { AvailableCoupon } from "@/services/cart-service";
import { useCoupons, isFreeDeliveryType } from "@/utils/useCoupons";
import PromoScroller from "./PromoScroller";

type Props = { coupons: ReturnType<typeof useCoupons>; promos: AvailableCoupon[] };

const rs = (n: number) => n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function CouponSection({ coupons, promos }: Props) {
  const { applied, code, setCode, error, loading, canAddMore, apply, remove } = coupons;
  const hasPromo = applied.some((c) => c.category === "Promos");
  const canApply = !!code.trim() && !loading && canAddMore;

  return (
    <div className="mb-4">
      <h3 className="mb-3 text-[13px] font-semibold text-[#1B1D21]">Promo Coupon or Voucher</h3>

      {canAddMore && (
        <div className="flex gap-2">
          <input
            type="text"
            placeholder="Type Promo or Voucher Code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                apply();
              }
            }}
            disabled={loading}
            className={`h-11 min-w-0 flex-1 rounded-full border bg-[#F7F6FD] px-5 text-[13px] text-[#1B1D21] placeholder:text-[#9A9DB5] focus:outline-none focus:ring-2 focus:ring-[#FF6338]/20 ${error ? "border-red-400" : "border-[#E6E3F5]"}`}
          />
          <button
            type="button"
            onClick={() => apply()}
            disabled={!canApply}
            className={`h-11 rounded-full px-5 text-[13px] font-semibold transition ${canApply ? "cursor-pointer bg-[#FF6338] text-white hover:bg-[#EB5530]" : "cursor-not-allowed border border-[#E6E3F5] bg-white text-[#1B1D21]"}`}
          >
            {loading ? "Verifying..." : "Apply"}
          </button>
        </div>
      )}

      {error && <p className="mt-2 text-[12px] text-red-600">{error}</p>}

      {applied.length > 0 && (
        <div className="mt-3 space-y-2">
          {applied.map((c) => (
            <div key={c.code} className="flex items-center justify-between gap-3 rounded-xl border border-[#BDEFDC] bg-[#E4FBF3] px-3 py-2.5">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#12A77F] text-white">
                  <Check size={13} />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-bold text-[#1B1D21]">{c.code}</p>
                  <p className="text-[11px] text-[#12806A]">
                    {isFreeDeliveryType(c.type)
                      ? "Free Delivery"
                      : c.percentage != null
                        ? `${c.percentage}% OFF (- Rs. ${rs(c.discount)})`
                        : `Rs. ${rs(c.discount)} OFF`}
                  </p>
                </div>
              </div>
              <button type="button" disabled={loading} onClick={() => remove(c.code)} className="cursor-pointer text-[12px] text-[#1B1D21] underline">
                Remove
              </button>
            </div>
          ))}
        </div>
      )}

      {promos.length > 0 && (
        <div className="mt-4">
          <div className="mb-2 flex items-center justify-between text-[11px]">
            <span className="font-semibold text-[#1B1D21]">Available Promos</span>
            <span className="text-[#6B7280]">Add a paid voucher first to use more than one</span>
          </div>
          <PromoScroller>
            {promos.map((p) => {
              const isApplied = applied.some((c) => c.code === p.code.toUpperCase());
              const disabled = isApplied || loading || !canAddMore;
              return (
                <button
                  key={p.code}
                  type="button"
                  disabled={disabled}
                  onClick={() => apply(p.code)}
                  className={`flex min-w-[150px] items-start justify-between gap-2 rounded-xl border px-3 py-2 text-left ${isApplied ? "border-[#BDEFDC] bg-[#E4FBF3]" : disabled ? "border-[#E6E3F5] bg-white opacity-60" : "cursor-pointer border-[#E6E3F5] bg-white hover:border-[#CFCBEA]"}`}
                >
                  <span>
                    <span className="block text-[11px] font-bold text-[#1B1D21]">{p.code}</span>
                    <span className="block text-[10px] text-[#6B7280]">{p.label}</span>
                  </span>
                  <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${isApplied ? "bg-[#BDEFDC] text-[#12806A]" : "bg-[#FFF1EC] text-[#FF6338]"}`}>
                    {isApplied ? "✓ Applied" : "+ Apply"}
                  </span>
                </button>
              );
            })}
          </PromoScroller>
        </div>
      )}
    </div>
  );
}