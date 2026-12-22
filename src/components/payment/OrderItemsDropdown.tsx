"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";

interface Props {
  packages?: any[];
  additionalItems?: any[];
  totalItems: number;
}

const headingClass = "mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-[#6B7280]";
const rowClass = "flex justify-between gap-3 py-0.5 text-[12px] text-[#6B7280]";
const valueClass = "whitespace-nowrap font-semibold text-[#1B1D21]";

export default function OrderItemsDropdown({
  packages = [],
  additionalItems = [],
  totalItems,
}: Props) {
  const [open, setOpen] = useState(false);

  // Disabled packages are not part of the order total, so they are not listed
  const activePackages = packages.filter((p) => p.status !== "Disabled");
  const products = additionalItems.flatMap((group) => group.Items || []);

  if (activePackages.length === 0 && products.length === 0) return null;

  return (
    <div className="mb-4 rounded-xl border border-[#E6E3F5] bg-[#F9F8FE]">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="flex w-full cursor-pointer items-center justify-between gap-3 px-3 py-2.5 text-[12px] font-medium text-[#1B1D21]"
      >
        <span>View items in this order ({String(totalItems).padStart(2, "0")})</span>
        <ChevronDown size={16} className={`shrink-0 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>

      {open && (
        <div className="max-h-60 overflow-y-auto border-t border-[#E6E3F5] px-3 py-2.5">
          {activePackages.length > 0 && (
            <div>
              <p className={headingClass}>Packages</p>
              {activePackages.map((pack, i) => (
                <div key={i} className={rowClass}>
                  <span className="min-w-0 break-words">{pack.packageName ?? pack.name}</span>
                  <span className={valueClass}>X {pack.quantity}</span>
                </div>
              ))}
            </div>
          )}

          {products.length > 0 && (
            <div className={activePackages.length > 0 ? "mt-2.5 border-t border-[#E6E3F5] pt-2.5" : ""}>
              <p className={headingClass}>À la Carte Products</p>
              {products.map((item: any, i: number) => (
                <div key={i} className={rowClass}>
                  <span className="min-w-0 break-words">{item.name ?? item.displayName}</span>
                  <span className={valueClass}>
                    {Number(item.quantity ?? item.qty)} {item.unit}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}