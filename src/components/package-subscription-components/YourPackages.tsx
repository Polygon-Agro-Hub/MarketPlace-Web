"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import { Check, CircleCheck, RefreshCw, Tag, Trash2, X } from "lucide-react";
import { MdDelete } from "react-icons/md";
import { getSubscriptionAddons, getSubscriptionPackageContent } from "@/services/subscription-service";
import { useViewport } from "@/components/home/hooks/useViewport";
import PackageItemInfo from "./PackageItemInfo";
import Loader from "@/components/loader-spinner/Loader";
import ErrorPopup from "@/components/toast-messages/error-message";
import ViewPackagePopup from "./ViewPackagePopup";
import SubscriptionSummary from "./SubscriptionSummary";
import {
  formatPrice,
  getSelectionTotals,
  priceAddonsForPlan,
  RawSubscriptionAddon,
  SubscriptionAddon,
  SubscriptionPlan,
  SubscriptionSelection,
} from "./subscriptionPlans";

interface ContentItem {
  displayName: string;
  quantity: number | string;
  marketplaceItems?: { id: number; name: string }[];
}

interface YourPackagesProps {
  token: string | null;
  selection: SubscriptionSelection;
  onChange: (selection: SubscriptionSelection) => void;
  onProceed: () => void;
  onRemoveMain: () => void;
}

const pad2 = (n: number | string) => String(Number(n) || 0).padStart(2, "0");

const cardCls = "rounded-2xl border bg-white";

const ContentChip: React.FC<{ item: ContentItem }> = ({ item }) => {
  const { isMobile } = useViewport();
  return (
  <div className="flex min-w-0 items-center justify-between gap-2 rounded-xl border border-[#E6E3F5] bg-white px-3 py-2">
    <span className="flex min-w-0 items-center gap-1.5">
      <span className="truncate text-[11.5px] font-medium text-[#1B1D21] sm:text-[12px]">{item.displayName}</span>
      <PackageItemInfo
        name={item.displayName}
        quantity={item.quantity}
        products={item.marketplaceItems ?? []}
        isMobile={isMobile}
      />
    </span>
    <span className="shrink-0 rounded-md bg-[#F4F2FA] px-1.5 py-0.5 text-[11px] font-semibold text-[#1B1D21]">
      {pad2(item.quantity)}
    </span>
  </div>
  );
};

const AddonImage: React.FC<{ src: string; alt: string; size?: number }> = ({ src, alt, size = 80 }) => (
  <div
    className="mx-auto flex items-center justify-center"
    style={{ width: size, height: size }}
  >
    {src ? (
      <Image src={src} alt={alt} width={size} height={size} className="h-full w-full object-contain" />
    ) : null}
  </div>
);

const DetailsTooltip: React.FC<{ addon: SubscriptionAddon }> = ({ addon }) => {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent | TouchEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("touchstart", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("touchstart", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div ref={ref} className="absolute right-3 top-3 z-20">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="cursor-pointer text-[11px] font-medium text-[#FF6338] underline hover:text-[#EB5530]"
      >
        Details
      </button>
      {open && (
        <div
          role="tooltip"
          className="absolute right-0 top-full mt-2 w-[260px] rounded-xl border border-[#E6E3F5] bg-white p-3 text-left shadow-[0_8px_30px_rgba(30,20,70,0.15)] sm:w-[280px]"
        >
          <span
            className="absolute -top-1.5 right-4 h-3 w-3 rotate-45 border-l border-t border-[#E6E3F5] bg-white"
            aria-hidden="true"
          />
          <div className="flex items-start justify-between gap-2 border-b border-[#EEEDF7] pb-2">
            <p className="text-[12.5px] font-semibold text-[#1B1D21]">{addon.displayName}</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close details"
              className="flex h-4 w-4 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#8A91A0] text-white hover:bg-[#596579]"
            >
              <X size={10} />
            </button>
          </div>
          <p className="mt-2 max-h-[220px] overflow-y-auto whitespace-pre-wrap pr-2 text-[11.5px] leading-relaxed text-[#4B5160] [overflow-wrap:anywhere]">
            {addon.description?.trim() || "No description available for this package."}
          </p>
        </div>
      )}
    </div>
  );
};

const AddonCard: React.FC<{
  addon: SubscriptionAddon;
  deliveries: number;
  added: boolean;
  onAdd: () => void;
  onRemove: () => void;
}> = ({ addon, deliveries, added, onAdd, onRemove }) => (
  <div
    className={`relative flex flex-col rounded-2xl border bg-white px-3 pb-3 pt-4 ${
      added ? "border-[#FF6338]" : "border-[#E6E3F5]"
    }`}
  >
    {addon.savings > 0 && (
      <span className="absolute left-0 top-0 flex items-center gap-1 rounded-br-xl rounded-tl-2xl bg-[#12806A] px-2.5 py-1 text-[10.5px] font-semibold text-white">
        <Tag size={11} />
        Saves Rs. {formatPrice(addon.savings)}
      </span>
    )}
    <DetailsTooltip addon={addon} />

    <div className="mt-3">
      <AddonImage src={addon.image} alt={addon.displayName} />
    </div>
    <p className="mt-2 text-center text-[15px] font-semibold text-[#1B1D21]">{addon.displayName}</p>
    <p className="text-center text-[15px] font-bold text-[#1B1D21]">
      Rs. {formatPrice(addon.pricePerDelivery)}{" "}
      <span className="text-[11px] font-normal text-[#6B7280]">/ per pack</span>
    </p>
    {added && (
      <p className="mx-auto mt-1 rounded-full bg-[#FFF1ED] px-2.5 py-0.5 text-center text-[11px] font-medium text-[#FF6338]">
        Rs. {formatPrice(addon.pricePerDelivery)} × {deliveries} = Rs.{" "}
        {formatPrice(addon.pricePerDelivery * deliveries)}
      </p>
    )}

    {addon.items.length > 0 && (
      <div className="mt-3 space-y-2">
        {addon.items.map((item, i) => (
          <ContentChip key={`${item.displayName}-${i}`} item={item} />
        ))}
      </div>
    )}

    <div className="mt-auto pt-3">
      {added ? (
        <div className="flex gap-2">
          <span className="flex flex-1 items-center justify-center gap-1.5 rounded-full bg-[#DDF7EE] py-2.5 text-[13px] font-semibold text-[#12806A]">
            <CircleCheck size={15} className="fill-[#12806A] text-white" />
            Added
          </span>
          <button
            type="button"
            onClick={onRemove}
            className="flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-[#E6E3F5] bg-white py-2.5 text-[13px] font-semibold text-[#F04438] hover:bg-[#FEF2F2]"
          >
            <Trash2 size={14} />
            Remove
          </button>
        </div>
      ) : (
        <button
          type="button"
          onClick={onAdd}
          className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#FF6338] py-2.5 text-[13px] font-semibold text-white hover:bg-[#EB5530]"
        >
          Add to the Cart <Check size={15} />
        </button>
      )}
    </div>
  </div>
);

const YourPackages: React.FC<YourPackagesProps> = ({ token, selection, onChange, onProceed, onRemoveMain }) => {
  const { plan } = selection;
  const [mainContent, setMainContent] = useState<ContentItem[]>([]);
  const [rawAddons, setRawAddons] = useState<RawSubscriptionAddon[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [showChangePlan, setShowChangePlan] = useState(false);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    setLoading(true);
    Promise.allSettled([
      getSubscriptionPackageContent(selection.package.id, token),
      getSubscriptionAddons(selection.package.id, token),
    ])
      .then(([contentRes, addonsRes]) => {
        if (cancelled) return;
        if (contentRes.status === "fulfilled") {
          setMainContent(contentRes.value);
        } else {
          console.error("Failed to load package content:", contentRes.reason);
        }
        if (addonsRes.status === "fulfilled") {
          setRawAddons(addonsRes.value);
        } else {
          console.error("Failed to load add-on packages:", addonsRes.reason);
          setRawAddons([]);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token, selection.package.id]);

  const availableAddons = useMemo(() => priceAddonsForPlan(rawAddons, plan), [rawAddons, plan]);
  const selectedIds = useMemo(() => new Set((selection.addons ?? []).map((a) => a.id)), [selection.addons]);

  useEffect(() => {
    if (loading) return;
    const current = selection.addons ?? [];
    const refreshed = availableAddons.filter((a) => selectedIds.has(a.id));
    const changed =
      refreshed.length !== current.length ||
      refreshed.some((a) => {
        const old = current.find((c) => c.id === a.id);
        return !old || old.pricePerDelivery !== a.pricePerDelivery || old.savings !== a.savings;
      });
    if (changed) onChange({ ...selection, addons: refreshed });
  }, [loading, availableAddons]);

  const totals = getSelectionTotals(selection);

  const addAddon = (addon: SubscriptionAddon) => {
    if (selectedIds.has(addon.id)) return;
    onChange({ ...selection, addons: [...(selection.addons ?? []), addon] });
  };

  const removeAddon = (id: number) => {
    onChange({ ...selection, addons: (selection.addons ?? []).filter((a) => a.id !== id) });
  };

  const handleChangePlan = (newPlan: SubscriptionPlan) => {
    setShowChangePlan(false);
    const repriced = priceAddonsForPlan(rawAddons, newPlan).filter((a) => selectedIds.has(a.id));
    onChange({ ...selection, plan: newPlan, addons: repriced });
  };

  if (loading) {
    return (
      <div className="min-h-[50vh]">
        <Loader isVisible portal />
      </div>
    );
  }

  return (
    <div className="flex flex-col items-start gap-6 lg:flex-row">
      <ErrorPopup
        isVisible={!!errorMessage}
        onClose={() => setErrorMessage("")}
        title="Something went wrong"
        description={errorMessage}
        duration={5000}
      />

      <div className="w-full space-y-6 lg:w-2/3">
        {/* ── Main subscription package ── */}
        <section>
          <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-[17px] font-semibold text-[#1B1D21] sm:text-[18px]">Main Subscription Package</h1>
              <button
                type="button"
                onClick={() => setShowChangePlan(true)}
                className="flex cursor-pointer items-center gap-1.5 text-[13px] font-medium text-[#FF6338] underline underline-offset-4 hover:text-[#EB5530]"
              >
                <RefreshCw size={14} />
                Change Subscription
              </button>
            </div>
            <div className="text-right">
              <p className="text-[10.5px] font-semibold uppercase tracking-wide text-[#8A91A0]">Package Subtotal</p>
              <p className="text-[16px] font-bold text-[#1B1D21]">Rs. {formatPrice(totals.mainTotal)}</p>
            </div>
          </div>

          <div className={`${cardCls} border-[#FF6338] p-4 sm:p-5`}>
            <div className="flex items-start justify-between gap-3 border-b border-[#EEEDF7] pb-3">
              <div className="min-w-0">
                <p className="text-[16px] font-semibold text-[#1B1D21]">{selection.package.displayName}</p>
                <p className="text-[12px] text-[#4B5160]">
                  <span className="font-semibold text-[#1B1D21]">Rs. {formatPrice(totals.mainPerDelivery)}</span> / per
                  package · {plan.label}
                </p>
              </div>
              <div className="flex shrink-0 items-start gap-3">
                <div className="text-right">
                  <p className="text-[11px] text-[#8A91A0]">
                    Rs. {formatPrice(totals.mainPerDelivery)} x {totals.deliveries}
                  </p>
                  <p className="text-[16px] font-bold text-[#1B1D21]">Rs. {formatPrice(totals.mainTotal)}</p>
                </div>
                <button
                  type="button"
                  onClick={onRemoveMain}
                  aria-label="Remove this subscription and go back to home"
                  title="Remove"
                  className="mt-1.5 cursor-pointer text-[#F0284A] transition-colors hover:text-[#C91E3B]"
                >
                  <MdDelete size={22} />
                </button>
              </div>
            </div>

            {mainContent.length > 0 && (
              <>
                <p className="mb-2 mt-3 text-[12px] font-medium text-[#4B5160]">Package Content</p>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                  {mainContent.map((item, i) => (
                    <ContentChip key={`${item.displayName}-${i}`} item={item} />
                  ))}
                </div>
              </>
            )}
          </div>
        </section>

        {/* ── Optional add-ons (only when the main package has some) ── */}
        {availableAddons.length > 0 && (
          <section>
            <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
              <h2 className="text-[17px] font-semibold text-[#1B1D21] sm:text-[18px]">Optional Add-on Packages</h2>
              <p className="text-[12px] font-semibold uppercase tracking-wide text-[#8A91A0]">
                Add-on Subtotal{" "}
                <span className="ml-1 text-[14px] normal-case tracking-normal text-[#1B1D21]">
                  Rs. {formatPrice(totals.addonTotal)}
                </span>
              </p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {availableAddons.map((addon) => (
                <AddonCard
                  key={addon.id}
                  addon={addon}
                  deliveries={totals.deliveries}
                  added={selectedIds.has(addon.id)}
                  onAdd={() => addAddon(addon)}
                  onRemove={() => removeAddon(addon.id)}
                />
              ))}
            </div>
          </section>
        )}
      </div>

      <aside className="w-full lg:sticky lg:top-6 lg:w-1/3">
        <SubscriptionSummary
          selection={selection}
          showDelivery={false}
          totalLabel="Grand Total"
          buttonLabel="Proceed to Checkout"
          onButtonClick={onProceed}
        />
      </aside>

      {showChangePlan && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 px-4 py-6"
          onClick={() => setShowChangePlan(false)}
        >
          <div className="w-full max-w-[560px]" onClick={(e) => e.stopPropagation()}>
            <ViewPackagePopup
              packageItem={selection.package}
              packageDetails={mainContent.map((item, i) => ({
                id: i,
                displayName: item.displayName,
                quantity: String(item.quantity),
                quantityType: "",
                packageId: selection.package.id,
                mpItemId: 0,
              }))}
              isLoadingDetails={false}
              onClose={() => setShowChangePlan(false)}
              onShowLoginPopup={() => setErrorMessage("Please log in again to change your subscription.")}
              onSubscribe={handleChangePlan}
              initialPlanId={plan.id}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default YourPackages;
