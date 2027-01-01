"use client";
import React, { useState } from "react";
import { Check, CheckCircle2, Tag, Trash, X } from "lucide-react";

export interface AddonItem {
  name: string;
  quantity: number;
  hasSpecialBadge: boolean;
  marketplaceItems?: { id: number; name: string; quantity: number }[];
}

export interface Addon {
  id: number;
  mainId: number;
  packageName: string;
  image: string;
  description: string;
  price: number;
  quantity: number;
  isAdded: boolean;
  isAvailable: boolean;
  items: AddonItem[];
  savings: number;
}

interface Props {
  addons: Addon[];
  formatPrice: (n: number) => string;
  isBusy: (addonId: number) => boolean;
  disabled: boolean;
  onAdd: (addon: Addon) => void;
  onRemove: (addon: Addon) => void;
  renderInfo: (item: AddonItem) => React.ReactNode;
}

export default function PackageAddons({
  addons,
  formatPrice,
  isBusy,
  disabled,
  onAdd,
  onRemove,
  renderInfo,
}: Props) {
  const [detailsId, setDetailsId] = useState<number | null>(null);

  if (!addons.length) return null;

  const subtotal = addons.reduce(
    (sum, a) => (a.isAdded && a.isAvailable ? sum + a.price * a.quantity : sum),
    0,
  );

  return (
    <div className="mt-4 border-t border-[#9CA3AF] pt-3">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[12px] font-semibold text-[#1B1D21] md:text-[13px]">
          Optional Add-on packages
        </p>
        <p className="text-[11px] font-semibold uppercase text-[#6B7280] md:text-[13px]">
          Add-on subtotal{" "}
          <span className="ml-1 text-[#1B1D21]">Rs. {formatPrice(subtotal)}</span>
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {addons.map((addon) => {
          const busy = isBusy(addon.id);
          return (
            <div
              key={addon.id}
              className={`relative flex flex-col items-center rounded-xl border bg-white p-3 ${addon.isAdded ? "border-[#FF6338]" : "border-[#E6E3F5]"
                } ${busy ? "opacity-50" : ""}`}
            >
              {addon.savings > 0 && (
                <span className="absolute -left-px -top-px flex items-center gap-1 rounded-br-xl rounded-tl-xl bg-[#12806A] px-2.5 py-1 text-[11px] font-semibold text-white">
                  <Tag size={12} /> Saves Rs. {formatPrice(addon.savings)}
                </span>
              )}
              <button
                type="button"
                onClick={() => setDetailsId(detailsId === addon.id ? null : addon.id)}
                aria-expanded={detailsId === addon.id}
                className="absolute right-3 top-2 cursor-pointer text-[12px] font-medium text-[#FF6338] underline"
              >
                Details
              </button>

              {detailsId === addon.id && (
                <div className="absolute right-2 top-8 z-30 w-[220px] rounded-xl border border-[#ECEAF5] bg-white p-3 text-left shadow-[0_10px_30px_rgba(30,20,70,0.12)]">
                  <div className="flex items-start justify-between gap-2 border-b border-[#F0EEF7] pb-2">
                    <p className="text-[12px] font-semibold text-[#1B1D21]">{addon.packageName}</p>
                    <button
                      type="button"
                      onClick={() => setDetailsId(null)}
                      aria-label="Close details"
                      className="cursor-pointer rounded-full bg-[#F1F2F4] p-0.5 text-[#626D76]"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </div>
                  <p className="mt-2 max-h-48 overflow-y-auto whitespace-pre-wrap break-words text-[11px] leading-snug text-[#626D76]">
                    {addon.description}
                  </p>
                </div>
              )}

              <img
                src={addon.image}
                alt=""
                className="h-14 w-14 object-contain"
                onError={(e) => (e.currentTarget.src = "/placeholder-image.jpg")}
              />
              <p className="mt-2 text-center text-[14px] font-semibold text-[#1B1D21]">
                {addon.packageName}
              </p>
              <p className="mb-3 mt-1 text-[11px] text-[#8A91A0]">
                <span className="text-[14px] font-bold text-[#1B1D21]">
                  Rs. {formatPrice(addon.price)}
                </span>{" "}
                / per pack
              </p>

              <div className="w-full space-y-1.5">
                {addon.items.map((item, i) => (
                  <div
                    key={i}
                    className="flex items-center justify-between gap-2 rounded-lg border border-[#E6E3F5] px-2 py-1"
                  >
                    <div className="flex min-w-0 items-center gap-2">
                      <span className="truncate text-[11px] font-medium text-[#1B1D21]">{item.name}</span>
                      {renderInfo(item)}
                    </div>
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F4F2FA] text-[11px] font-bold">
                      {String(item.quantity).padStart(2, "0")}
                    </span>
                  </div>
                ))}
              </div>

              {!addon.isAvailable && (
                <p className="mt-3 text-[12px] font-medium text-[#D32F2F]">Currently unavailable</p>
              )}

              <div className="mt-auto flex w-full gap-2 pt-3">
                {addon.isAdded ? (
                  <>
                    <span className="flex flex-1 items-center justify-center gap-1 rounded-full bg-[#E6F7F0] py-2 text-[12px] font-semibold text-[#12806A]">
                      <CheckCircle2 size={14} /> Added
                    </span>
                    <button
                      type="button"
                      onClick={() => onRemove(addon)}
                      disabled={busy || disabled}
                      className="flex flex-1 cursor-pointer items-center justify-center gap-1 rounded-full border border-[#ECEAF5] py-2 text-[12px] font-semibold text-[#FF3B5C] disabled:cursor-not-allowed"
                    >
                      <Trash size={14} fill="currentColor" /> Remove
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => onAdd(addon)}
                    disabled={busy || disabled}
                    className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#FF6338] py-2 text-[12px] font-semibold text-white hover:bg-[#EB5530] disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {busy ? "Adding..." : "Add to the Cart"} <Check size={14} />
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}