"use client";

import React, { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import { FiSearch, FiX, FiCheck, FiHeart, FiSlash } from "react-icons/fi";
import Loader from "@/components/loader-spinner/Loader";
import SuccessPopup from "@/components/toast-messages/success-message";
import Lottie from "react-lottie";
import noAddItemAnimation from "../../../public/noAddItem.json";
import {
  getIncludedItems,
  addIncludedItems,
  deleteIncludedItems,
  getExcludedItems,
  excludeItems,
  deleteExcludedItems,
  getMarketplaceSuggestionsProfile,
} from "@/services/product-service";
import NeedHelpLink from "@/components/profile/NeedHelpLink";
import {
  cardTitleClass,
  cardSubTitleClass,
} from "@/components/profile/personal-details/shared";

type IncludeState = "include" | "none";
type ExcludeState = "exclude" | "none";
type Preference = "include" | "exclude" | "none";

interface ItemState {
  displayName: string;
  image: string;
  category?: string;
  includeToggle: IncludeState;
  includeOriginal: IncludeState;
  excludeToggle: ExcludeState;
  excludeOriginal: ExcludeState;
}

interface Baseline {
  included: Set<string>;
  excluded: Set<string>;
  excludedItems: any[];
}

const CATEGORIES = [
  "All Produce",
  "Vegetables & Mushrooms",
  "Fruits",
  "Cereals & Legumes",
  "Spices",
];

/** Maximum number of items a user can mark as "Exclude" */
const MAX_EXCLUDED_ITEMS = 5;
const EXCLUDE_LIMIT_MESSAGE = `You can exclude a maximum of ${MAX_EXCLUDED_ITEMS} items. Remove one to exclude another.`;

/* ── Segmented Include / Exclude control ── */
const SegmentedToggle = ({
  value,
  onChange,
  name,
  excludeLocked = false,
}: {
  value: Preference;
  onChange: (v: Preference) => void;
  name: string;
  /** True when the exclude limit is reached and this item isn't excluded yet */
  excludeLocked?: boolean;
}) => (
  <div className="flex items-center rounded-xl border border-[#E4E1F5] bg-[#F8F7FF] p-[3px] flex-shrink-0">
    <button
      onClick={() => onChange(value === "include" ? "none" : "include")}
      aria-label={`Include ${name}`}
      className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer
        ${value === "include"
          ? "bg-[#10B981] text-white shadow-sm"
          : "text-[#374151] hover:bg-white"
        }`}
    >
      <FiCheck size={11} /> Include
    </button>
    <button
      onClick={() => onChange(value === "exclude" ? "none" : "exclude")}
      aria-label={`Exclude ${name}`}
      aria-disabled={excludeLocked}
      title={excludeLocked ? EXCLUDE_LIMIT_MESSAGE : undefined}
      className={`flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium transition-colors
        ${value === "exclude"
          ? "bg-[#EF4444] text-white shadow-sm cursor-pointer"
          : excludeLocked
            ? "text-[#9CA3AF] opacity-60 cursor-not-allowed"
            : "text-[#374151] hover:bg-white cursor-pointer"
        }`}
    >
      <FiX size={11} /> Exclude
    </button>
  </div>
);

const UpdatePreferences = () => {
  const authToken = useSelector((state: RootState) => state.auth.token);

  // Master list of every item loaded so far (keeps unsaved toggles across tabs/searches)
  const [items, setItems] = useState<ItemState[]>([]);
  // Names of the items matching the current tab + search
  const [visibleNames, setVisibleNames] = useState<string[]>([]);
  const [baseline, setBaseline] = useState<Baseline | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [activeTab, setActiveTab] = useState("All Produce");
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [limitMessage, setLimitMessage] = useState<string | null>(null);

  // Hide the "max excluded" notice after a few seconds
  useEffect(() => {
    if (!limitMessage) return;
    const t = setTimeout(() => setLimitMessage(null), 4000);
    return () => clearTimeout(t);
  }, [limitMessage]);

  // Debounce the search box so we don't hit the API on every keystroke
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(searchQuery.trim()), 300);
    return () => clearTimeout(t);
  }, [searchQuery]);

  // 1) Load the user's saved include / exclude lists once
  useEffect(() => {
    const loadBaseline = async () => {
      if (!authToken) {
        setError("Authentication token is missing");
        setLoading(false);
        return;
      }
      try {
        const [includedRes, excludedRes] = await Promise.all([
          getIncludedItems(authToken),
          getExcludedItems(authToken),
        ]);

        const includedItems =
          includedRes.status && Array.isArray(includedRes.items)
            ? includedRes.items
            : [];
        const excludedItems =
          excludedRes.status && Array.isArray(excludedRes.items)
            ? excludedRes.items
            : [];

        setBaseline({
          included: new Set(includedItems.map((i: any) => i.displayName)),
          excluded: new Set(excludedItems.map((i: any) => i.displayName)),
          excludedItems,
        });
      } catch (err: any) {
        setError(err.message || "Failed to fetch items");
        setLoading(false);
      }
    };
    loadBaseline();
  }, [authToken]);

  // 2) Fetch suggestions from the server whenever the tab or search changes
  useEffect(() => {
    if (!authToken || !baseline) return;
    let cancelled = false;

    const fetchSuggestions = async () => {
      setLoading(true);
      try {
        const res = await getMarketplaceSuggestionsProfile(authToken, {
          category: activeTab === "All Produce" ? undefined : activeTab,
          search: debouncedSearch || undefined,
        });
        if (cancelled) return;

        const suggestions =
          res.status && Array.isArray(res.items) ? res.items : [];

        // Excluded items aren't filtered by the server, so filter them here
        const q = debouncedSearch.toLowerCase();
        const matchingExcluded = baseline.excludedItems.filter(
          (e: any) =>
            (activeTab === "All Produce" || e.category === activeTab) &&
            e.displayName?.toLowerCase().includes(q),
        );

        const incoming = [...matchingExcluded, ...suggestions];

        setItems((prev) => {
          const known = new Map(prev.map((i) => [i.displayName, i]));
          incoming.forEach((item: any) => {
            if (known.has(item.displayName)) return;
            const incState: IncludeState = baseline.included.has(
              item.displayName,
            )
              ? "include"
              : "none";
            const excState: ExcludeState = baseline.excluded.has(
              item.displayName,
            )
              ? "exclude"
              : "none";
            known.set(item.displayName, {
              displayName: item.displayName,
              image: item.image,
              category: item.category,
              includeToggle: incState,
              includeOriginal: incState,
              excludeToggle: excState,
              excludeOriginal: excState,
            });
          });
          return Array.from(known.values()).sort((a, b) =>
            a.displayName.localeCompare(b.displayName),
          );
        });

        setVisibleNames(
          Array.from(new Set(incoming.map((i: any) => i.displayName))),
        );
        setError(null);
      } catch (err: any) {
        if (!cancelled) setError(err.message || "Failed to fetch items");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchSuggestions();
    return () => {
      cancelled = true;
    };
  }, [authToken, baseline, activeTab, debouncedSearch]);

  // Total excluded = items loaded so far that are toggled "exclude"
  // + saved exclusions that haven't been loaded into the list yet (other tabs/searches)
  const loadedNames = new Set(items.map((i) => i.displayName));
  const excludedCount =
    items.filter((i) => i.excludeToggle === "exclude").length +
    (baseline
      ? Array.from(baseline.excluded).filter((n) => !loadedNames.has(n)).length
      : 0);
  const isExcludeLimitReached = excludedCount >= MAX_EXCLUDED_ITEMS;

  // One control holds all three states, so choosing one clears the other
  const setPreference = (displayName: string, value: Preference) => {
    if (value === "exclude") {
      const current = items.find((i) => i.displayName === displayName);
      const alreadyExcluded = current?.excludeToggle === "exclude";
      if (!alreadyExcluded && isExcludeLimitReached) {
        setLimitMessage(EXCLUDE_LIMIT_MESSAGE);
        return;
      }
    }
    setLimitMessage(null);
    setItems((prev) =>
      prev.map((item) =>
        item.displayName !== displayName
          ? item
          : {
            ...item,
            includeToggle: value === "include" ? "include" : "none",
            excludeToggle: value === "exclude" ? "exclude" : "none",
          },
      ),
    );
  };

  const handleSave = async () => {
    if (!authToken) return;
    // Safety net: never save more than the allowed number of exclusions
    const addsExclusions = items.some(
      (i) => i.excludeToggle === "exclude" && i.excludeOriginal !== "exclude",
    );
    if (addsExclusions && excludedCount > MAX_EXCLUDED_ITEMS) {
      setLimitMessage(EXCLUDE_LIMIT_MESSAGE);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const toInclude = items
        .filter(
          (i) =>
            i.includeToggle === "include" && i.includeOriginal !== "include",
        )
        .map((i) => i.displayName);

      const toDeleteInclude = items
        .filter(
          (i) => i.includeToggle === "none" && i.includeOriginal === "include",
        )
        .map((i) => i.displayName);

      const toExclude = items
        .filter(
          (i) =>
            i.excludeToggle === "exclude" && i.excludeOriginal !== "exclude",
        )
        .map((i) => i.displayName);

      const toDeleteExclude = items
        .filter(
          (i) => i.excludeToggle === "none" && i.excludeOriginal === "exclude",
        )
        .map((i) => i.displayName);

      if (toInclude.length > 0) {
        const res = await addIncludedItems(toInclude, authToken);
        if (!res.status)
          throw new Error(res.message || "Failed to save include items");
      }
      if (toDeleteInclude.length > 0) {
        const res = await deleteIncludedItems(toDeleteInclude, authToken);
        if (!res.status)
          throw new Error(res.message || "Failed to remove include items");
      }
      if (toExclude.length > 0) {
        const res = await excludeItems(toExclude, authToken);
        if (!res.status)
          throw new Error(res.message || "Failed to save exclude items");
      }
      if (toDeleteExclude.length > 0) {
        const res = await deleteExcludedItems(toDeleteExclude, authToken);
        if (!res.status) throw new Error("Failed to remove exclude items");
      }

      setItems((prev) =>
        prev.map((item) => ({
          ...item,
          includeOriginal: item.includeToggle,
          excludeOriginal: item.excludeToggle,
        })),
      );
      window.scrollTo({ top: 0, behavior: "smooth" });
      setShowSuccessPopup(true);
      setTimeout(() => setShowSuccessPopup(false), 3000);
    } catch (err: any) {
      setError(err.message || "Failed to save preferences");
      setTimeout(() => setError(null), 4000);
    } finally {
      setSaving(false);
    }
  };

  // Filtering is done by the server; just pick the items it returned
  const visibleSet = new Set(visibleNames);
  const filteredItems = items.filter((item) =>
    visibleSet.has(item.displayName),
  );

  const hasChanges =
    items.some((i) => i.includeToggle !== i.includeOriginal) ||
    items.some((i) => i.excludeToggle !== i.excludeOriginal);

  // Render
  return (
    <div className="relative bg-white p-4 sm:p-6">
      <SuccessPopup
        isVisible={showSuccessPopup}
        onClose={() => setShowSuccessPopup(false)}
        title="Success!"
        description="Your preferences have been saved."
      />
      <Loader isVisible={loading || saving} />

      <div className="w-full">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-[#E4E1F5] pb-4">
          <div className="min-w-0">
            <h2 className={cardTitleClass}>Customize Your Package</h2>
            <p className={cardSubTitleClass}>
              Choose items you&apos;d prefer to include or exclude from your
              weekly harvest box. An item cannot be both preferred and
              excluded.
            </p>
          </div>
          <NeedHelpLink className="flex-shrink-0" />
        </div>
        <div className="mb-5" />

        {/* Info cards */}
        <div className="mb-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="flex items-start gap-3 rounded-2xl border border-[#D9F5E8] bg-gradient-to-br from-[#F4FDF9] to-white p-4 shadow-[0_6px_20px_rgba(16,185,129,0.06)]">
            <div className="flex h-8 w-8 sm:h-10 sm:w-10 flex-shrink-0 items-center justify-center rounded-lg sm:rounded-xl border border-[#BBF0D6] bg-[#E7F8F0] text-[#10B981]">
              <FiHeart className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
            <div>
              <p className="text-[14px] font-semibold text-[#0F172A]">
                Prefer to Include
              </p>
              <p className="text-[13px] text-[#4B5563]">
                If you request customization, we&apos;ll tailor the package to
                your needs by replacing excluded items with matching prefered
                alternatives.
              </p>
            </div>
          </div>
          <div className="flex items-start gap-3 rounded-2xl border border-[#FBDADD] bg-gradient-to-br from-[#FFF6F6] to-white p-4 shadow-[0_6px_20px_rgba(239,68,68,0.06)]">
            <div className="flex h-8 w-8 sm:h-10 sm:w-10 flex-shrink-0 items-center justify-center rounded-xl border border-[#FBCACA] bg-[#FEEDED] text-[#EF4444]">
              <FiSlash className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
            </div>
            <div>
              <p className="text-[14px] font-semibold text-[#0F172A]">
                Prefer to Exclude
              </p>
              <p className="text-[13px] text-[#4B5563]">
                Please mark any items you&apos;re allergic to or prefer not to
                have as &ldquo;Exclude.&rdquo;
              </p>
              <p
                className={`mt-1.5 inline-flex items-center rounded-full px-2.5 py-0.5 text-[12px] font-semibold ${isExcludeLimitReached
                    ? "bg-[#FEE2E2] text-[#DC2626]"
                    : "bg-[#F8F7FF] text-[#4B5563]"
                  }`}
              >
                Excluded: {excludedCount}/{MAX_EXCLUDED_ITEMS}
              </p>
            </div>
          </div>
        </div>

        {/* Filter bar */}
        <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-[#F1EFFD] bg-[#F8F7FF] p-2 md:flex-row md:items-center md:justify-between">
          <div className="-my-1 flex gap-1 overflow-x-auto px-1 py-2">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setActiveTab(cat)}
                className={`shrink-0 whitespace-nowrap rounded-full border border-transparent px-4 py-1.5 text-[12px] font-medium transition-colors cursor-pointer
                  ${activeTab === cat
                    ? "border-[#E4E1F5] bg-white text-[#0F172A] font-semibold shadow-sm"
                    : "text-[#4B5563] hover:bg-white/60"
                  }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="relative w-full md:w-64">
            <FiSearch
              className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9CA3AF]"
              size={14}
            />
            <input
              type="text"
              placeholder="Search Products"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              aria-label="Search products"
              className="w-full rounded-full border border-[#E4E1F5] bg-white py-2 pl-9 pr-8 text-[12px] text-[#0F172A] outline-none transition placeholder:text-[#9CA3AF] focus:border-[#FF6232]"
            />
            {searchQuery && (
              <FiX
                className="absolute right-3 top-1/2 -translate-y-1/2 cursor-pointer text-[#9CA3AF]"
                onClick={() => setSearchQuery("")}
                aria-label="Clear search"
              />
            )}
          </div>
        </div>

        {/* Error */}
        {error && (
          <p className="mb-3 text-center text-sm text-red-500">{error}</p>
        )}

        {/* Exclude limit notice */}
        {limitMessage && (
          <div
            role="alert"
            className="mb-3 flex items-center gap-2 rounded-xl border border-[#FBCACA] bg-[#FFF6F6] px-4 py-2.5 text-[13px] font-medium text-[#DC2626]"
          >
            <FiSlash size={14} className="flex-shrink-0" />
            {limitMessage}
          </div>
        )}

        {/* Items grid */}
        {!loading && filteredItems.length > 0 && (
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredItems.map((item) => {
              const value: Preference =
                item.includeToggle === "include"
                  ? "include"
                  : item.excludeToggle === "exclude"
                    ? "exclude"
                    : "none";
              return (
                <div
                  key={item.displayName}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-[#E4E1F5] bg-white px-4 py-2.5 shadow-[0_4px_14px_rgba(62,32,109,0.05)] transition hover:border-[#D6D1F0]"
                >
                  <div className="flex min-w-0 items-center gap-4">
                    <img
                      src={item.image}
                      alt={item.displayName}
                      className="h-10 w-12 flex-shrink-0 object-contain"
                      onError={(e) => {
                        e.currentTarget.src = "/images/fallback.png";
                      }}
                    />
                    <span className="truncate text-[14px] font-semibold text-[#0F172A]">
                      {item.displayName}
                    </span>
                  </div>
                  <SegmentedToggle
                    value={value}
                    name={item.displayName}
                    excludeLocked={isExcludeLimitReached && value !== "exclude"}
                    onChange={(v) => setPreference(item.displayName, v)}
                  />
                </div>
              );
            })}
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && filteredItems.length === 0 && (
          <div className="flex flex-col items-center justify-center py-8">
            <Lottie
              options={{
                loop: false,
                autoplay: true,
                animationData: noAddItemAnimation,
                rendererSettings: { preserveAspectRatio: "xMidYMid slice" },
              }}
              height={200}
              width={200}
            />
            <p className="mt-4 text-center text-sm italic text-[#4C5160] md:text-base">
              No Search Results Found
            </p>
          </div>
        )}

        {/* Save button (stays visible if there are unsaved changes in other tabs) */}
        {!loading && (filteredItems.length > 0 || hasChanges) && (
          <div className="flex justify-center">
            <button
              onClick={handleSave}
              disabled={!hasChanges || saving}
              aria-label="Save preferences"
              className={`mt-8 flex items-center gap-2 rounded-full bg-[#FF6232] px-8 py-3 text-[14px] font-semibold text-white shadow-[0_6px_16px_rgba(255,98,50,0.28)] transition-opacity
                ${hasChanges && !saving
                  ? "cursor-pointer hover:opacity-90"
                  : "cursor-not-allowed opacity-50"
                }`}
            >
              {saving ? "Updating..." : "Update My Preferences"}
              {!saving && <span aria-hidden>→</span>}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default UpdatePreferences;
