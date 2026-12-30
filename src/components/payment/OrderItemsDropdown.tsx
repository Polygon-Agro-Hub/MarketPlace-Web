"use client";

import React, { useState } from "react";
import { ChevronDown } from "lucide-react";
import { getCountedAddons } from "@/store/slices/cartItemsSlice";

interface Props {
  packages?: any[];
  additionalItems?: any[];
  totalItems: number;
}

const headingClass = "mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-[#6B7280]";
const rowClass = "flex justify-between gap-3 py-0.5 text-[12px] text-[#6B7280]";
const valueClass = "whitespace-nowrap font-semibold text-[#1B1D21]";
const dividerClass = "mt-2.5 border-t border-[#E6E3F5] pt-2.5";

const itemName = (item: any): string =>
  String(item.packageName ?? item.name ?? item.displayName ?? "").trim();

const byName = (a: string, b: string) =>
  a.localeCompare(b, undefined, { sensitivity: "base", numeric: true });

// Merge entries with the same name and add up their quantities, sorted A-Z
const groupByName = (entries: any[]) => {
  const totals = new Map<string, number>();
  entries.forEach((entry) => {
    const name = itemName(entry);
    totals.set(name, (totals.get(name) ?? 0) + (Number(entry.quantity) || 1));
  });
  return Array.from(totals, ([name, quantity]) => ({ name, quantity })).sort((a, b) =>
    byName(a.name, b.name),
  );
};

export default function OrderItemsDropdown({
  packages = [],
  additionalItems = [],
  totalItems,
}: Props) {
  const [open, setOpen] = useState(false);

  // Disabled packages are not part of the order total, so they are not listed
  const activePackages = groupByName(packages.filter((p) => p.status !== "Disabled"));

  // Same rule as the order total: added, available, each add-on counted once
  const addons = groupByName(getCountedAddons(packages));

  // flatMap returns a new array, so sorting it does not change the cart data
  const products = additionalItems
    .flatMap((group) => group.Items || [])
    .filter((item: any) => item.isEnable !== 0)
    .sort((a: any, b: any) => byName(itemName(a), itemName(b)));

  if (activePackages.length === 0 && addons.length === 0 && products.length === 0) {
    return null;
  }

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
              {activePackages.map((pack) => (
                <div key={pack.name} className={rowClass}>
                  <span className="min-w-0 break-words">{pack.name}</span>
                  <span className={valueClass}>× {pack.quantity}</span>
                </div>
              ))}
            </div>
          )}

          {addons.length > 0 && (
            <div className={activePackages.length > 0 ? dividerClass : ""}>
              <p className={headingClass}>Add-on Packages</p>
              {addons.map((addon) => (
                <div key={addon.name} className={rowClass}>
                  <span className="min-w-0 break-words">{addon.name}</span>
                  <span className={valueClass}>× {addon.quantity}</span>
                </div>
              ))}
            </div>
          )}

          {products.length > 0 && (
            <div className={activePackages.length > 0 || addons.length > 0 ? dividerClass : ""}>
              <p className={headingClass}>À la Carte Products</p>
              {products.map((item: any, i: number) => (
                <div key={item.cartItemId ?? i} className={rowClass}>
                  <span className="min-w-0 break-words">{itemName(item)}</span>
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