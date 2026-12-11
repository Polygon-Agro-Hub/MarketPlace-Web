"use client";

import { RootState } from "@/store";
import { useState, useEffect } from "react";
import { FiSearch, FiX, FiHeart, FiSlash, FiArrowRight } from "react-icons/fi";
import { useSelector } from "react-redux";
import {
  getMarketplaceSuggestions,
  excludeItems,
  getExcludedItems,
  deleteExcludedItems,
  getIncludedItems,
  addIncludedItems,
  deleteIncludedItems,
  updateUserStatus,
} from "@/services/product-service";
import { useRouter } from "next/navigation";
import Lottie from "react-lottie";
import noResultsAnimation from "../../../../public/noAddItem.json";
import CustomizationHelpModal from "@/components/profile/CustomizationHelpModal";
import CustomizationItemTile, {
  SelectionAction,
  SelectionStatus,
} from "@/components/customize-mani-components/CustomizationItemTile";
import ErrorPopup from "@/components/toast-messages/error-message";
// import { Roboto } from "next/font/google";
interface SuggestedItem {
  displayName: string;
  image: string;
}

// const roboto = Roboto({
//   subsets: ["latin"],
//   weight: ["400", "500", "700"],
// });

const ALL_TAB = "All Produce";
const TABS = [
  ALL_TAB,
  "Vegetables & Mushrooms",
  "Fruits",
  "Cereals & Legumes",
  "Spices",
];
const ALLOW_EXCLUDE = 5;

export default function ExcludeItems() {
  const router = useRouter();
  const authToken = useSelector((state: RootState) => state.auth.token) || null;
  const user = useSelector((state: RootState) => state.auth.user);

  // Items for the ACTIVE tab only (fetched from the server per tab)
  const [items, setItems] = useState<SuggestedItem[]>([]);
  // Saved state from the server, loaded once: displayName -> include | exclude
  const [originals, setOriginals] = useState<Record<string, SelectionStatus>>(
    {},
  );
  // Pending choices across ALL tabs: displayName -> include | exclude | none
  const [selections, setSelections] = useState<Record<string, SelectionStatus>>(
    {},
  );
  const [originalsReady, setOriginalsReady] = useState(false);

  const [searchQuery, setSearchQuery] = useState<string>("");
  const [activeTab, setActiveTab] = useState<string>(ALL_TAB);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [skipping, setSkipping] = useState(false);
  const [showHelp, setShowHelp] = useState(false);
  const [showExcludeLimitPopup, setShowExcludeLimitPopup] = useState(false);
  const isSearching = searchQuery.trim().length > 0;

  const getStatus = (displayName: string): SelectionStatus =>
    selections[displayName] ?? originals[displayName] ?? "none";

  // ── Fetch 1: saved include/exclude lists (once) ───────────────────
  useEffect(() => {
    if (!authToken) {
      setError("Authentication token is missing");
      setLoading(false);
      return;
    }

    let cancelled = false;

    const loadOriginals = async () => {
      try {
        const [excludedData, includedData] = await Promise.all([
          getExcludedItems(authToken),
          getIncludedItems(authToken),
        ]);
        if (cancelled) return;

        const map: Record<string, SelectionStatus> = {};
        if (Array.isArray(excludedData.items)) {
          excludedData.items.forEach((i: SuggestedItem) => {
            map[i.displayName] = "exclude";
          });
        }
        if (includedData.status && Array.isArray(includedData.items)) {
          includedData.items.forEach((i: SuggestedItem) => {
            map[i.displayName] = "include";
          });
        }

        setOriginals(map);
        setOriginalsReady(true);
      } catch (err: any) {
        if (cancelled) return;
        setError(err.message || "Failed to fetch items");
        setLoading(false);
      }
    };

    loadOriginals();
    return () => {
      cancelled = true;
    };
  }, [authToken]);

  // ── Fetch 2: suggestions for the active tab (re-runs on tab change) ─
  useEffect(() => {
    if (!authToken || !originalsReady) return;

    let cancelled = false;

    const fetchItems = async () => {
      setLoading(true);
      setError(null);

      try {
        const data = await getMarketplaceSuggestions(authToken, activeTab);
        if (cancelled) return;

        if (data.status && Array.isArray(data.items)) {
          setItems(
            data.items
              .filter(
                (item: any) =>
                  typeof item.displayName === "string" &&
                  typeof item.image === "string",
              )
              .map((item: any) => ({
                displayName: item.displayName,
                image: item.image,
              })),
          );
        } else {
          setItems([]);
          setError(data.message || "Failed to fetch items");
        }
      } catch (err: any) {
        if (cancelled) return;
        setItems([]);
        setError(err.message || "Failed to fetch items");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    fetchItems();
    return () => {
      cancelled = true;
    };
  }, [authToken, activeTab, originalsReady]);

  // ── Selection (one handler for both Include / Exclude) ────────────
  // Clicking the active option clears it; clicking the other option switches.
  // const handleSelect = (displayName: string, action: SelectionAction) => {
  //   const current = selections[displayName] ?? originals[displayName] ?? "none";
  //   const next: SelectionStatus = current === action ? "none" : action;

  //   if (next === "exclude" && current !== "exclude") {
  //     const allNames = new Set([
  //       ...Object.keys(originals),
  //       ...Object.keys(selections),
  //     ]);
  //     const excludedCount = [...allNames].filter(
  //       (name) => (selections[name] ?? originals[name] ?? "none") === "exclude",
  //     ).length;

  //     if (excludedCount >= 5) {
  //       setShowExcludeLimitPopup(true);
  //       return;
  //     }
  //   }

  //   setError(null);
  //   setSelections((prev) => {
  //     return { ...prev, [displayName]: next };
  //   });
  // };

  const handleSelect = (displayName: string, action: SelectionAction) => {
    const current = selections[displayName] ?? originals[displayName] ?? "none";
    const next: SelectionStatus = current === action ? "none" : action;

    if (next === "exclude" && current !== "exclude") {
      const allNames = new Set([
        ...Object.keys(originals),
        ...Object.keys(selections),
      ]);
      const excludedCount = [...allNames].filter(
        (name) => (selections[name] ?? originals[name] ?? "none") === "exclude",
      ).length;

      if (excludedCount >= ALLOW_EXCLUDE) {
        setShowExcludeLimitPopup(true);
        return;
      }
    }

    setError(null);
    setSelections((prev) => ({ ...prev, [displayName]: next }));
  };

  const handleContinue = async () => {
    if (!authToken) return;
    setSaving(true);

    try {
      const names = Object.keys(selections);

      const toInclude = names.filter(
        (n) => selections[n] === "include" && originals[n] !== "include",
      );
      const toDeleteInclude = names.filter(
        (n) => originals[n] === "include" && selections[n] !== "include",
      );
      const toExclude = names.filter(
        (n) => selections[n] === "exclude" && originals[n] !== "exclude",
      );
      const toDeleteExclude = names.filter(
        (n) => originals[n] === "exclude" && selections[n] !== "exclude",
      );

      // Deletes first: an item can switch Include <-> Exclude in one save
      if (toDeleteInclude.length > 0) {
        await deleteIncludedItems(toDeleteInclude, authToken);
      }
      if (toDeleteExclude.length > 0) {
        await deleteExcludedItems(toDeleteExclude, authToken);
      }
      if (toInclude.length > 0) {
        await addIncludedItems(toInclude, authToken);
      }
      if (toExclude.length > 0) {
        await excludeItems(toExclude, authToken);
      }

      const statusResponse = await updateUserStatus(authToken);
      if (!statusResponse.status) {
        setError(statusResponse.message || "Failed to update user status.");
        setTimeout(() => setError(null), 4000);
        return;
      }

      const { isDashUser, isPswUpdateed, isMarketPlaceUser, buyerType } =
        user || {};

      if (isDashUser === 1 && isPswUpdateed === 0) {
        router.push("/dash-password-update");
      } else if (
        (isDashUser === 1 && isPswUpdateed === 1) ||
        (isMarketPlaceUser === 1 && isDashUser === 0)
      ) {
        if (buyerType === "Retail") router.push("/");
        else if (buyerType === "Wholesale") router.push("/wholesale/home");
        else router.push("/signin");
      } else {
        router.push("/signin");
      }
    } catch (err: any) {
      setError(err.message || "Failed to save preferences");
      setTimeout(() => setError(null), 4000);
    } finally {
      setSaving(false);
    }
  };

  const handleSkip = async () => {
    if (!authToken || saving || skipping) return;
    setSkipping(true);

    try {
      const statusResponse = await updateUserStatus(authToken);
      if (!statusResponse.status) {
        setError(statusResponse.message || "Failed to update user status.");
        setTimeout(() => setError(null), 4000);
        return;
      }

      const { isDashUser, isPswUpdateed, isMarketPlaceUser, buyerType } =
        user || {};

      const goToHome = () => {
        if (buyerType === "Retail") router.push("/");
        else if (buyerType === "Wholesale") router.push("/wholesale/home");
        else router.push("/signin");
      };

      if (isDashUser === 1 && isPswUpdateed === 0) {
        router.push("/dash-password-update");
      } else if (isDashUser === 1 && isPswUpdateed === 1) {
        goToHome();
      } else if (isMarketPlaceUser === 1 && isDashUser === 0) {
        goToHome();
      } else {
        router.push("/signin");
      }
    } catch (err: any) {
      setError(err.message || "An unexpected error occurred.");
      setTimeout(() => setError(null), 4000);
    } finally {
      setSkipping(false);
    }
  };

  // ── Derived ───────────────────────────────────────────────────────
  // Tab filtering is done by the server; search is applied to the current tab
  const filteredItems = items.filter((item) =>
    item.displayName.toLowerCase().includes(searchQuery.trim().toLowerCase()),
  );

  // Any pending choice differs from its saved state (across ALL tabs)
  const hasChanges = Object.entries(selections).some(
    ([name, status]) => status !== (originals[name] ?? "none"),
  );

  const baseBtn =
    "inline-flex w-full max-w-[220px] h-8 items-center justify-center gap-2 rounded-full font-semibold text-xs transition-colors md:max-w-[300px] md:h-11 md:text-sm";

  // ── Render ────────────────────────────────────────────────────────
  return (
    <div className="mx-auto min-h-screen w-full max-w-6xl bg-white px-2 py-6 md:px-8">
      {/* Header: stacked on mobile, side by side on desktop */}
      <div className="mx-3 flex items-start md:mx-0 md:justify-between md:gap-4">
        <p
          className={
            "text-[18px] font-[600] text-[#0F172A] md:text-[18px]"
          }
        >
          Customize Your Package
        </p>
        <button
          type="button"
          onClick={() => setShowHelp(true)}
          className="hidden whitespace-nowrap text-[14px] font-medium text-[#1A56DB] underline md:mt-1 md:block"
        >
          Need Help?
        </button>
      </div>
      <p
        className={
          "mx-3 mt-1 text-[12px] leading-snug text-[#475569] md:mx-0 md:border-b md:border-[#EEF0F4] md:pb-3 md:text-[12px]"
        }
      >
        Choose items you'd prefer to include or exclude from your weekly harvest
        box. An item cannot be both preferred and excluded.
      </p>
      <button
        type="button"
        onClick={() => setShowHelp(true)}
        className="mx-3 mt-3 block border-b border-[#EEF0F4] pb-3 text-left text-[13px] font-medium text-[#1A56DB] underline md:hidden"
      >
        Need Help?
      </button>

      {/* Info cards */}
      <div className="mt-3 grid grid-cols-1 gap-2 md:mt-5 md:grid-cols-2 md:gap-4">
        <div className="flex items-start gap-3 rounded-xl border border-[#D9F5EA] bg-gradient-to-br from-[#F4FDF9] to-white p-3 md:p-4">
          <span className="flex h-6 w-6 md:h-9 md:w-9 flex-shrink-0 items-center justify-center rounded-md md:rounded-lg bg-[#DDF7EC] text-[#10B981]">
            <FiHeart className="h-3 w-3 md:h-4 md:w-4" />
          </span>
          <div>
            <p className="text-[13px] md:text-[16px] font-bold text-[#0F172A]">
              Prefer to Include
            </p>
            <p className="text-[11px] md:text-[14px] leading-snug md:leading-relaxed text-[#475569]">
              If you request customization, we'll tailor the package to your
              needs by replacing excluded items with matching preferred
              alternatives.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3 rounded-xl border border-[#FBDDE0] bg-gradient-to-br from-[#FFF6F7] to-white p-3 md:p-4">
          <span className="flex h-6 w-6 md:h-9 md:w-9 flex-shrink-0 items-center justify-center rounded-md md:rounded-lg bg-[#FDE1E4] text-[#EF4444]">
            <FiSlash className="h-3 w-3 md:h-4 md:w-4" />
          </span>
          <div>
            <p className="text-[13px] md:text-[16px] font-bold text-[#0F172A]">
              Prefer to Exclude
            </p>
            <p className="text-[11px] md:text-[14px] leading-snug md:leading-relaxed text-[#475569]">
              Please mark any items you're allergic to or prefer not to have as
              “Exclude.”
            </p>
          </div>
        </div>
      </div>

      {/* Tabs + search */}
      <div className="mt-3 flex flex-col gap-2 md:mt-5 md:flex-row md:items-center md:justify-between md:gap-3 md:rounded-xl md:bg-[#F8F8FF] md:p-2">
        <div
          className="flex w-full gap-1 overflow-x-auto rounded-xl bg-[#F8F8FF] px-3 py-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:w-auto md:rounded-none md:bg-transparent md:px-0 md:py-3"
          role="tablist"
        >
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              title={tab}
              role="tab"
              aria-selected={activeTab === tab}
              disabled={saving || skipping}
              onClick={() => setActiveTab(tab)}
              className={`shrink-0 whitespace-nowrap rounded-full px-2 py-1 text-[10px] font-medium transition-colors disabled:cursor-not-allowed md:px-3.5 md:py-1.5 md:text-[13px] ${activeTab === tab
                ? "bg-white text-[#0F172A] font-semibold shadow-[0_2px_6px_rgba(15,23,42,0.14)]"
                : "text-[#475569] hover:text-[#0F172A]"
                }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="relative w-full px-3 md:w-[350px] md:px-0">
          <FiSearch className="pointer-events-none absolute left-6 top-1/2 h-4 w-4 -translate-y-1/2 text-[#94A3B8] md:left-3.5" />
          <input
            type="text"
            placeholder="Search produce (e.g. Corn, Ginger)"
            title="Search produce (e.g. Corn, Ginger)"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label="Search products"
            className="w-full rounded-full border border-[#E4E1F5] bg-white py-1.5 pl-10 pr-9 text-[12px] text-[#0F172A] placeholder:text-ellipsis placeholder-[#94A3B8] outline-none focus:border-[#3E206D] md:py-2 md:text-[14px]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              aria-label="Clear search"
              className="absolute right-6 top-1/2 -translate-y-1/2 text-[#94A3B8] hover:text-[#0F172A] md:right-3"
            >
              <FiX className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <p className="mt-4 text-center text-sm text-red-500">{error}</p>
      )}

      {/* Loading */}
      {loading && <p className="mt-6 text-center text-[#475569]">Loading...</p>}

      {/* Empty state */}
      {!loading && !error && filteredItems.length === 0 && (
        <div className="flex flex-col items-center justify-center py-8">
          <Lottie
            options={{
              loop: false,
              autoplay: true,
              animationData: noResultsAnimation,
              rendererSettings: { preserveAspectRatio: "xMidYMid slice" },
            }}
            height={200}
            width={200}
          />
          <p className="mt-4 text-center text-sm italic text-[#475569]">
            No items found
          </p>
        </div>
      )}

      {/* Tiles (single column on mobile, two on desktop) */}
      {!loading && !error && filteredItems.length > 0 && (
        <div className="mt-3 grid grid-cols-1 gap-x-6 gap-y-3 px-1 md:mt-4 md:grid-cols-2 md:px-0">
          {filteredItems.map((item) => (
            <div
              key={item.displayName}
              className={
                saving || skipping
                  ? "cursor-not-allowed [&_button]:cursor-not-allowed"
                  : "cursor-pointer [&_button]:cursor-pointer"
              }
            >
              <CustomizationItemTile
                displayName={item.displayName}
                image={item.image}
                status={getStatus(item.displayName)}
                disabled={saving || skipping}
                onSelect={(action) => handleSelect(item.displayName, action)}
              />
            </div>
          ))}
        </div>
      )}

      {/* Actions */}
      <div className="mt-2 flex flex-col items-center gap-3 md:mt-6">
        <button
          type="button"
          onClick={handleContinue}
          disabled={!hasChanges || saving}
          aria-label="Save my preferences and continue"
          className={`${baseBtn} ${!hasChanges || saving
            ? "cursor-not-allowed bg-[#E5E7EB] text-[#9CA3AF]"
            : "cursor-pointer bg-[#FF6B35] text-white hover:bg-[#F25A22]"
            }`}
        >
          {saving ? "Saving..." : "Save My Preferences & Continue"}
          {!saving && <FiArrowRight className="h-4 w-4" />}
        </button>

        {/* Skip: hidden while searching or once there are unsaved changes */}
        {!isSearching && !hasChanges && (
          <button
            type="button"
            onClick={handleSkip}
            disabled={skipping || saving}
            aria-label="Skip for now"
            className={`${baseBtn} bg-[#111827] text-white ${skipping || saving
              ? "cursor-not-allowed opacity-60"
              : "cursor-pointer hover:bg-black"
              }`}
          >
            {skipping ? "Please wait..." : "Skip for Now"}
            {!skipping && <FiArrowRight className="h-4 w-4" />}
          </button>
        )}
      </div>

      <CustomizationHelpModal
        isOpen={showHelp}
        onClose={() => setShowHelp(false)}
      />
      {/* <ErrorPopup
        isVisible={showExcludeLimitPopup}
        onClose={() => setShowExcludeLimitPopup(false)}
        title="Selection Limit Reached"
        description="You can exclude a maximum of 5 items."
      /> */}
      <ErrorPopup
        isVisible={showExcludeLimitPopup}
        onClose={() => setShowExcludeLimitPopup(false)}
        title="Selection Limit Reached"
        description={`You can exclude a maximum of ${ALLOW_EXCLUDE} items.`}
      />
    </div>
  );
}
