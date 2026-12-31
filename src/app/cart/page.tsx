"use client";
import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Plus,
  Minus,
  Trash,
  ShoppingCart,
  X,
  ArrowRight,
  Award,
  BadgeCheck,
  PlusCircle,
} from "lucide-react";
import CartStepper from "@/components/top-navigation/CartStepper";
import Loader from "@/components/loader-spinner/Loader";
import {
  getUserCart,
  updateCartProductQuantity,
  removeCartProduct,
  removeCartPackage,
  bulkRemoveCartProducts,

} from "@/services/cart-service";
import { addPackageQty, decrementPackageQty, validateCartItems } from "@/services/product-service";
import { useSelector, useStore } from "react-redux";
import { RootState } from "@/store";
import { useDispatch } from "react-redux";
import {
  setCartData,
  updateProductQuantity,
  removeProduct,
  removePackage,
  adjustPackageQuantity,
  selectCartSummary,
  getAddonTotals,
  getCountedAddons,
} from "@/store/slices/cartItemsSlice";
import { useRouter } from "next/navigation";
import empty from "../../../public/empty.jpg";
import pickupBox from "../../../public/HMI.png";
import deliveryStore from "../../../public/IP.png";
import summary from "../../../public/summary.png";
import Image from "next/image";
import { updateCartInfo } from "@/store/slices/authSlice";
import { getCartInfo } from "@/services/auth-service";
import SuccessPopup from "@/components/toast-messages/success-message";
import invalidPackageIcon from "../../../public/invalid-package.png";
// import socketService from "@/services/socketService";
import { FaInfoCircle, FaClock } from "react-icons/fa";
import PackageAddons, { Addon } from "@/components/cart/PackageAddons";

interface MarketplaceItem {
  id: number;
  name: string;
  quantity: number;
}

interface PackageItem {
  name: string;
  quantity: number;
  hasSpecialBadge: boolean;
  marketplaceItems?: MarketplaceItem[];
}

interface SeasonalNotice {
  title: string;
  message: string;
  date: string;
}

interface CartPackage {
  id: number;
  packageId?: number;
  cartItemId: number;
  packageName: string;
  totalItems: number;
  price: number;
  quantity: number;
  image: string;
  description: string;
  items: PackageItem[];
  status?: string;
  isValid?: number;
  packageType?: "One Time" | "Recurring";
  endDate?: string;
  seasonalNotice?: SeasonalNotice | null;
  addons?: Addon[];
}

interface CartItem {
  id: number;
  cartItemId: number;
  name: string;
  unit: "kg" | "g";
  quantity: number;
  discount: number;
  price: number;
  normalPrice: number;
  discountedPrice: number | null;
  startValue: number;
  changeby: number;
  image: string;
  varietyNameEnglish: string;
  category: string;
  createdAt: string;
  maxQuantity?: number;
  isEnable?: number;
}

interface AdditionalItems {
  id: number;
  packageName: string;
  Items: CartItem[];
}

interface ConfirmModal {
  type: "product" | "package" | "bulk";
  id: number;
  selectedIds?: number[];
}

const byName = (a: string = "", b: string = "") =>
  a.localeCompare(b, undefined, { sensitivity: "base", numeric: true });

const PackageItemInfo = ({
  item,
  isMobile,
}: {
  item: PackageItem;
  isMobile: boolean;
}) => {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [mobileTooltipPosition, setMobileTooltipPosition] = useState<{
    left: number;
    top: number;
    width: number;
    triggerTop: number;
    triggerBottom: number;
  } | null>(null);
  const list = item.marketplaceItems ?? [];

  const handleMobileToggle = () => {
    if (!isMobile) return;
    if (open) {
      setOpen(false);
      return;
    }

    const triggerRect = triggerRef.current?.getBoundingClientRect();
    if (!triggerRect) return;

    const width = Math.min(260, window.innerWidth - 24);
    const left = Math.min(
      Math.max(12, triggerRect.left + triggerRect.width / 2 - width / 2),
      window.innerWidth - width - 12,
    );

    setMobileTooltipPosition({
      left,
      top: triggerRect.bottom + 8,
      width,
      triggerTop: triggerRect.top,
      triggerBottom: triggerRect.bottom,
    });
    setOpen(true);
  };

  useEffect(() => {
    if (!open || !isMobile || !mobileTooltipPosition || !tooltipRef.current) {
      return;
    }

    const tooltipHeight = tooltipRef.current.getBoundingClientRect().height;
    const topBelow = mobileTooltipPosition.triggerBottom + 8;
    const top =
      topBelow + tooltipHeight <= window.innerHeight - 12
        ? topBelow
        : Math.max(12, mobileTooltipPosition.triggerTop - tooltipHeight - 8);

    if (top !== mobileTooltipPosition.top) {
      setMobileTooltipPosition((current) =>
        current ? { ...current, top } : current,
      );
    }
  }, [
    open,
    isMobile,
    mobileTooltipPosition,
  ]);

  // Close on outside tap (mobile)
  useEffect(() => {
    if (!open || !isMobile) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
    };
  }, [open, isMobile]);

  if (list.length === 0) return null;

  return (
    <div
      className="relative inline-flex"
      ref={wrapperRef}
      onMouseEnter={() => !isMobile && setOpen(true)}
      onMouseLeave={() => !isMobile && setOpen(false)}
    >
      {/* Black "!" icon */}
      <button
        type="button"
        ref={triggerRef}
        onClick={handleMobileToggle}
        onFocus={() => !isMobile && setOpen(true)}
        onBlur={() => !isMobile && setOpen(false)}
        aria-label={`What is included in ${item.name}`}
        className="flex h-[18px] w-[18px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#1B1D21] text-[11px] font-bold leading-none text-white"
      >
        !
      </button>

      {open && (
        // pt-2 (not margin) keeps the hover area continuous between the
        // icon and the card, so it doesn't flicker closed.
        <div
          className={`z-50 ${isMobile ? "fixed" : "absolute left-1/2 top-full -translate-x-1/2 pt-2"
            }`}
          style={
            isMobile && mobileTooltipPosition
              ? {
                left: mobileTooltipPosition.left,
                top: mobileTooltipPosition.top,
                width: mobileTooltipPosition.width,
                maxHeight: "calc(100dvh - 24px)",
                overflowY: "auto",
              }
              : undefined
          }
        >
          <div
            ref={tooltipRef}
            className="relative w-full rounded-2xl border border-[#ECEAF5] bg-white p-3.5 shadow-[0_10px_30px_rgba(30,20,70,0.12)] md:w-[260px]"
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-2 border-b border-[#F0EEF7] pb-2.5">
              <div className="flex items-start gap-2">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#E6F7F0] text-[10px] text-[#12806A]">
                  ✓
                </span>
                <p className="text-[12px] font-semibold leading-tight text-[#1B1D21]">
                  What are included in {item.name}?
                </p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="shrink-0 cursor-pointer rounded-full bg-[#F1F2F4] p-0.5 text-[#626D76] hover:text-black"
              >
                <X className="h-3 w-3" />
              </button>
            </div>

            {/* Description */}
            <p className="mt-2.5 text-[11px] leading-snug text-[#626D76]">
              We include {item.quantity} of these products from time to time,
              depending on the season.
            </p>

            {/* Chips */}
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {list.map((m) => (
                <span
                  key={m.id}
                  className="rounded-full bg-[#E6F7F0] px-3 py-1 text-[11px] font-medium text-[#12806A]"
                >
                  {m.name}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

// Unsaved quantity edits survive a browser refresh via sessionStorage (no API calls)
type StoredPending = { productId: number; newQuantity: number; unit?: "kg" | "g" };

const readStoredPending = (key: string): StoredPending[] => {
  if (!key || typeof window === "undefined") return [];
  try {
    const parsed = JSON.parse(window.sessionStorage.getItem(key) || "[]");
    return Array.isArray(parsed)
      ? parsed.filter(
        (u) => Number.isFinite(u?.productId) && Number.isFinite(u?.newQuantity),
      )
      : [];
  } catch {
    return [];
  }
};

const writeStoredPending = (key: string, updates: StoredPending[]) => {
  if (!key || typeof window === "undefined") return;
  try {
    if (updates.length === 0) window.sessionStorage.removeItem(key);
    else window.sessionStorage.setItem(key, JSON.stringify(updates));
  } catch {
    /* storage unavailable - edits just won't survive a refresh */
  }
};

const Page: React.FC = () => {
  const NavArray = [
    { name: "Cart", path: "/cart", status: true },
    { name: "Checkout", path: "/checkout", status: false },
    { name: "Payment", path: "/payment", status: false },
  ];

  const token = useSelector((state: RootState) => state.auth.token) as
    | string
    | null;
  const rehydrated = useSelector(
    (state: any) => state._persist?.rehydrated === true,
  ) as boolean;
  const cartData = useSelector((state: RootState) => state.cartItems);
  const calculatedSummary = useSelector(selectCartSummary);

  const [unitSelection, setUnitSelection] = useState<
    Record<number, "kg" | "g">
  >({});
  const [pendingUpdates, setPendingUpdates] = useState<
    { productId: number; newQuantity: number; unit?: string }[]
  >([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [couponCode, setCouponCode] = useState("");
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponMessage, setCouponMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [checkoutLoading, setCheckoutLoading] = useState(false);
  const [removingItems, setRemovingItems] = useState<Set<string>>(new Set());
  const [showConfirmModal, setShowConfirmModal] = useState<ConfirmModal | null>(
    null,
  );
  const [selectedProducts, setSelectedProducts] = useState<Set<number>>(
    new Set(),
  );
  const [selectAll, setSelectAll] = useState(false);
  const [bulkDeleteLoading, setBulkDeleteLoading] = useState(false);
  const [showDeliveryModal, setShowDeliveryModal] = useState(false);
  const [selectedDeliveryMethod, setSelectedDeliveryMethod] = useState<
    "pickup" | "delivery" | null
  >(null);
  const [tooltipStates, setTooltipStates] = useState<
    Record<number, "min" | "max" | boolean>
  >({});
  const buyerType = useSelector(
    (state: RootState) => state.auth.user?.buyerType,
  );

  const store = useStore<RootState>();

  const pkgQueueRef = useRef<Promise<void>>(Promise.resolve());
  const pkgPendingRef = useRef(0);
  const pkgErrorRef = useRef<string | null>(null);
  const pkgFailuresRef = useRef(0);

  const pendingUpdatesRef = useRef(pendingUpdates);
  const unitSelectionRef = useRef(unitSelection);
  pendingUpdatesRef.current = pendingUpdates;
  unitSelectionRef.current = unitSelection;

  const getPkgKey = (p: any) => p.packageId ?? p.id;

  const groupedPackages = useMemo(() => {
    const map = new Map<number, CartPackage>();
    (cartData.packages || []).forEach((p: CartPackage) => {
      const key = getPkgKey(p);
      const existing = map.get(key);
      if (existing) {
        map.set(key, { ...existing, quantity: existing.quantity + (p.quantity || 1) });
      } else {
        map.set(key, { ...p, quantity: p.quantity || 1 });
      }
    });
    return Array.from(map.values()).sort((a, b) =>
      byName(a.packageName, b.packageName),
    );
  }, [cartData.packages]);


  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [successDescription, setSuccessDescription] = useState("");
  const [successPopupKey, setSuccessPopupKey] = useState(0);
  const [isMobile, setIsMobile] = useState(false);
  const dispatch = useDispatch();
  const router = useRouter();
  const authCart = useSelector((state: RootState) => state.auth.cart);
  const pendingStorageKey = token ? `cart-pending-qty:${token.slice(-16)}` : "";
  const [catalogNotice, setCatalogNotice] = useState<string | null>(null);

  // // Refs so the socket listener always sees the latest values
  // const pendingUpdatesRef = useRef(pendingUpdates);
  // const unitSelectionRef = useRef(unitSelection);
  // const busyRef = useRef(false);
  // const refreshRef = useRef<() => Promise<void>>(async () => { });

  // pendingUpdatesRef.current = pendingUpdates;
  // unitSelectionRef.current = unitSelection;
  // busyRef.current = checkoutLoading || removingItems.size > 0 || bulkDeleteLoading;


  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 768);
    };

    checkMobile();
    window.addEventListener('resize', checkMobile);

    return () => window.removeEventListener('resize', checkMobile);
  }, []);


  const mergeAdditionalItemsWithPending = (
    additionalItems: AdditionalItems[],
    pending: { productId: number; newQuantity: number }[],
  ): AdditionalItems[] =>
    additionalItems?.map((group) => ({
      ...group,
      Items: group.Items.map((item) => {
        const update = pending.find((u) => u.productId === item.id);
        return update ? { ...item, quantity: update.newQuantity } : item;
      }),
    })) ?? additionalItems;

  const buildUnitSelection = (
    additionalItems: AdditionalItems[],
    existing: Record<number, "kg" | "g"> = {},
  ): Record<number, "kg" | "g"> => {
    const updated = { ...existing };
    additionalItems?.forEach((group) =>
      group.Items.forEach((item) => {
        if (!updated[item.id]) {
          updated[item.id] = item.unit.toLowerCase() === "kg" ? "kg" : "g";
        }
      }),
    );
    return updated;
  };

  // Dispatches setCartData with pending quantity edits merged back in, and
  // keeps unitSelection in sync. Returns the merged additionalItems for
  // callers that need it for a summary calc.
  const applyCartRefresh = (
    updatedCartData: any,
    pending: { productId: number; newQuantity: number }[] = [],
  ) => {
    const mergedAdditionalItems = mergeAdditionalItemsWithPending(
      updatedCartData.additionalItems,
      pending,
    );
    dispatch(
      setCartData({
        cart: updatedCartData.cart,
        packages: updatedCartData.packages,
        additionalItems: mergedAdditionalItems,
        summary: updatedCartData.summary,
      }),
    );
    setUnitSelection((prev) => buildUnitSelection(mergedAdditionalItems, prev));

    // Drop selections / pending edits for items that no longer exist
    const validIds = new Set<number>(
      mergedAdditionalItems.flatMap((g: AdditionalItems) => g.Items.map((i) => i.id)),
    );
    setSelectedProducts((prev) => {
      const next = new Set(Array.from(prev).filter((id) => validIds.has(id)));
      setSelectAll(validIds.size > 0 && Array.from(validIds).every((id) => next.has(id)));
      return next;
    });
    setPendingUpdates((prev) => prev.filter((u) => validIds.has(u.productId)));

    return mergedAdditionalItems;
  };



  const syncCartInfoSummary = async (
    packages: CartPackage[],
    additionalItems: AdditionalItems[],
    unitSel: Record<number, "kg" | "g">,
    fallbackCreditBalance: number | undefined,
  ) => {
    const creditBalance = fallbackCreditBalance ?? 0;
    const freshSummary = computeSummaryFrom(packages, additionalItems, unitSel);
    dispatch(
      updateCartInfo({
        price: parseFloat(freshSummary.finalTotal.toFixed(2)),
        count: freshSummary.totalItems,
        creditBalance,
      }),
    );
    try {
      const cartInfo = await getCartInfo(token);
      dispatch(
        updateCartInfo({
          price: parseFloat(freshSummary.finalTotal.toFixed(2)),
          count: freshSummary.totalItems,
          creditBalance: cartInfo?.creditBalance ?? creditBalance,
        }),
      );
    } catch (cartError) {
      console.error("Error fetching cart info:", cartError);
    }
    return freshSummary;
  };

  const calculateDiscount = (
    baseDiscount: number,
    unit: "kg" | "g",
    quantity: number,
  ): number => {
    const quantityInKg = unit === "g" ? quantity / 1000 : quantity;
    return parseFloat((baseDiscount * quantityInKg).toFixed(3));
  };

  const calculatePrice = (
    basePrice: number,
    unit: "kg" | "g",
    quantity: number,
  ): number => {
    const quantityInKg = unit === "g" ? quantity / 1000 : quantity;
    return parseFloat((basePrice * quantityInKg).toFixed(3));
  };

  const getDisplayDiscount = (item: CartItem): number => {
    const selectedUnit =
      unitSelection[item.id] || (item.unit.toLowerCase() as "kg" | "g");
    return calculateDiscount(item.discount, selectedUnit, item.quantity);
  };

  const getDisplayPrice = (item: CartItem): number => {
    const selectedUnit =
      unitSelection[item.id] || (item.unit.toLowerCase() as "kg" | "g");
    return calculatePrice(item.normalPrice, selectedUnit, item.quantity);
  };

  const isCartEmpty = (): boolean => {
    if (!cartData.cart) return true;
    const hasPackages = cartData.packages && cartData.packages.length > 0;
    const hasAdditionalItems =
      cartData.additionalItems &&
      cartData.additionalItems.length > 0 &&
      cartData.additionalItems.some(
        (group) => group.Items && group.Items.length > 0,
      );
    return !hasPackages && !hasAdditionalItems;
  };

  const hasNoValidItems = (): boolean => {
    if (!cartData.cart) return true;
    const hasValidPackages =
      cartData.packages && cartData.packages.some((pkg) => pkg.status !== "Disabled");
    const hasAdditionalItems =
      cartData.additionalItems &&
      cartData.additionalItems.length > 0 &&
      cartData.additionalItems.some(
        (group) => group.Items && group.Items.length > 0,
      );
    return !hasValidPackages && !hasAdditionalItems;
  };

  useEffect(() => {
    const fetchCartData = async () => {
      try {
        setLoading(true);
        const response = await getUserCart(token);

        const disabledProductIds: number[] = [];
        const filteredAdditionalItems = (response.additionalItems || [])
          .map((itemGroup: AdditionalItems) => {
            const enabledItems = itemGroup.Items.filter((item: CartItem) => {
              if (item.isEnable === 0) {
                disabledProductIds.push(item.id);
                return false;
              }
              return true;
            });
            return { ...itemGroup, Items: enabledItems };
          })
          .filter((itemGroup) => itemGroup.Items.length > 0);

        // Quantity edits are only saved on checkout, so restore the ones made before this
        // refresh (kept in sessionStorage - no extra API calls) on top of the server data.
        const existingIds = new Set<number>(
          filteredAdditionalItems.flatMap((g: AdditionalItems) =>
            g.Items.map((i: CartItem) => i.id),
          ),
        );
        const restoredPending = readStoredPending(pendingStorageKey).filter((u) =>
          existingIds.has(u.productId),
        );
        const mergedAdditionalItems = mergeAdditionalItemsWithPending(
          filteredAdditionalItems,
          restoredPending,
        );

        const initialUnitSelection: Record<number, "kg" | "g"> = {};
        mergedAdditionalItems.forEach((itemGroup: AdditionalItems) => {
          itemGroup.Items.forEach((item: CartItem) => {
            const normalizedUnit = item.unit.toLowerCase() === "kg" ? "kg" : "g";
            initialUnitSelection[item.id] = normalizedUnit;
          });
        });
        restoredPending.forEach((u) => {
          if (u.unit === "kg" || u.unit === "g") initialUnitSelection[u.productId] = u.unit;
        });

        dispatch(
          setCartData({
            cart: response.cart,
            packages: response.packages,
            additionalItems: mergedAdditionalItems,
            summary: response.summary,
          }),
        );
        setPendingUpdates(restoredPending);

        const hasValidPackages =
          response.packages &&
          response.packages.some((pkg: CartPackage) => pkg.status !== "Disabled");
        const hasAdditionalItems =
          mergedAdditionalItems.length > 0 &&
          mergedAdditionalItems.some(
            (group: AdditionalItems) => group.Items && group.Items.length > 0,
          );
        const cartHasOnlyInvalidItems = !hasValidPackages && !hasAdditionalItems;

        const freshSummary = computeSummaryFrom(
          response.packages,
          mergedAdditionalItems,
          initialUnitSelection,
        );

        dispatch(
          updateCartInfo({
            price: cartHasOnlyInvalidItems
              ? 0
              : parseFloat(freshSummary.finalTotal.toFixed(2)),
            count: cartHasOnlyInvalidItems ? 0 : freshSummary.totalItems,
            creditBalance: response.cart?.creditBalance ?? 0,
          }),
        );

        setUnitSelection(initialUnitSelection);
        setError(null);

        if (disabledProductIds.length > 0) {
          bulkRemoveCartProducts(disabledProductIds, token).catch((err) =>
            console.error("Silent cleanup of disabled products failed:", err),
          );
        }
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (!rehydrated) return;
    if (token) fetchCartData();
    else setLoading(false);
  }, [token, dispatch, rehydrated]);

  // Mirror unsaved quantity edits to sessionStorage so a browser refresh keeps them
  // (nothing is sent to the server until checkout, so there are no per-click API calls).
  useEffect(() => {
    if (loading) return; // don't overwrite the stored edits before they are restored
    writeStoredPending(
      pendingStorageKey,
      pendingUpdates.map((u) => ({
        productId: u.productId,
        newQuantity: u.newQuantity,
        unit: unitSelection[u.productId] ?? u.unit,
      })),
    );
  }, [pendingUpdates, unitSelection, loading, pendingStorageKey]);

  // // Silent refresh: no spinner, keeps pending quantity edits and unit choices
  // const refreshCartRealtime = async () => {
  //   if (!token) return;
  //   try {
  //     const response = await getUserCart(token);

  //     const disabledProductIds: number[] = [];
  //     const filteredAdditionalItems = (response.additionalItems || [])
  //       .map((group: AdditionalItems) => ({
  //         ...group,
  //         Items: group.Items.filter((item) => {
  //           if (item.isEnable === 0) {
  //             disabledProductIds.push(item.id);
  //             return false;
  //           }
  //           return true;
  //         }),
  //       }))
  //       .filter((group: AdditionalItems) => group.Items.length > 0);

  //     // Keep the user's unsaved quantity edits on top of fresh server data
  //     const merged = mergeAdditionalItemsWithPending(
  //       filteredAdditionalItems,
  //       pendingUpdatesRef.current,
  //     );
  //     const unitSel = buildUnitSelection(merged, unitSelectionRef.current);

  //     dispatch(
  //       setCartData({
  //         cart: response.cart,
  //         packages: response.packages, // disabled ones render as <InvalidPackageCard/>
  //         additionalItems: merged,
  //         summary: response.summary,
  //       }),
  //     );
  //     setUnitSelection(unitSel);

  //     // Drop selections / pending edits for items that no longer exist
  //     const validIds = new Set<number>(
  //       merged.flatMap((g: AdditionalItems) => g.Items.map((i) => i.id)),
  //     );
  //     setSelectedProducts((prev) => {
  //       const next = new Set(Array.from(prev).filter((id) => validIds.has(id)));
  //       setSelectAll(validIds.size > 0 && Array.from(validIds).every((id) => next.has(id)));
  //       return next;
  //     });
  //     setPendingUpdates((prev) => prev.filter((u) => validIds.has(u.productId)));

  //     // Header bag count/price (computeSummaryFrom already skips disabled packages)
  //     const summary = computeSummaryFrom(response.packages, merged, unitSel);
  //     dispatch(
  //       updateCartInfo({
  //         price: parseFloat(summary.finalTotal.toFixed(2)),
  //         count: summary.totalItems,
  //       }),
  //     );

  //     if (disabledProductIds.length > 0) {
  //       setCatalogNotice(
  //         "Some items in your cart are no longer available and were removed.",
  //       );
  //       bulkRemoveCartProducts(disabledProductIds, token).catch((err) =>
  //         console.error("Silent cleanup of disabled products failed:", err),
  //       );
  //     }
  //   } catch (err) {
  //     console.error("Realtime cart refresh failed:", err); // don't replace the page with an error
  //   }
  // };
  // refreshRef.current = refreshCartRealtime;

  useEffect(() => {
    if (!token) return;
    let timer: ReturnType<typeof setTimeout> | null = null;

    const run = async () => {
      try {
        const response = await getUserCart(token);
        const additionalItems = applyCartRefresh(response, pendingUpdates);
        const unitSel = buildUnitSelection(additionalItems, unitSelection);
        await syncCartInfoSummary(
          response.packages || [],
          additionalItems,
          unitSel,
          response.cart?.creditBalance,
        );
      } catch (err) {
        console.error("Realtime cart refresh failed:", err);
      }
    };

    const schedule = (delay: number) => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(run, delay);
    };

    // const unsubscribe = socketService.onCatalogUpdate(() => {
    //   schedule(300 + Math.random() * 700);
    // });

    // return () => {
    //   unsubscribe();
    //   if (timer) clearTimeout(timer);
    // };
  }, [token, pendingUpdates, unitSelection]);

  const hasInvalidPackage = (): boolean => {
    return Boolean(
      cartData.packages && cartData.packages.some((pkg) => pkg.status === "Disabled"),
    );
  };

  const calculateSavedAmount = (): number => {
    let totalSaved = 0;

    if (cartData.additionalItems) {
      cartData.additionalItems.forEach((itemGroup) => {
        itemGroup.Items.filter(isActiveItem).forEach((item) => {
          const comPrice = ((item as any).comPrice as number) || 0;
          const discountedPrice = item.discountedPrice ?? item.normalPrice;
          const selectedUnit = unitSelection[item.id] || item.unit;

          const qtyInKg = selectedUnit === "g" ? item.quantity / 1000 : item.quantity;

          const diff = (comPrice - discountedPrice) * qtyInKg;
          totalSaved += diff > 0 ? diff : 0;
        });
      });
    }

    return parseFloat(totalSaved.toFixed(2));
  };

  const formatPrice = (price: number | null | undefined): string => {
    const safe = Number(price);
    const fixedPrice = Number.isFinite(safe) ? safe : 0;
    const [integerPart, decimalPart] = fixedPrice.toFixed(2).split(".");
    const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return `${formattedInteger}.${decimalPart}`;
  };



  const pad2 = (n: number) => (n === 0 ? "0" : String(n).padStart(2, "0"));
  const isActiveItem = (item: CartItem) => item.isEnable !== 0;

  // min / max in the CURRENTLY SELECTED unit (same math your handler uses)
  const getLimits = (item: CartItem) => {
    const unit = unitSelection[item.id] || (item.unit.toLowerCase() as "kg" | "g");
    const factor = unit === "g" ? 1000 : 1;
    const min = parseFloat(((item.startValue || 1) * factor).toFixed(3));
    const max =
      item.maxQuantity !== undefined && item.maxQuantity !== null
        ? parseFloat((item.maxQuantity * factor).toFixed(3))
        : null;
    return { unit, min, max };
  };

  const sectionHeader = (title: string, count: number, label: string, amount: number) => (
    <div className="mb-3 flex items-end justify-between gap-3 md:mb-4">
      <div className="flex min-w-0 items-center gap-2 md:gap-3">
        <h2 className="text-[15px] font-semibold leading-tight text-[#1B1D21] md:text-[22px]">{title}</h2>
        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#F4F2FA] text-[11px] font-semibold text-[#1B1D21] md:h-8 md:w-8 md:text-[13px]">
          {pad2(count)}
        </span>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-[9px] font-medium uppercase tracking-wider text-[#8A91A0] md:text-[11px]">{label}</p>
        <p className="text-[13px] font-bold text-[#1B1D21] md:text-[18px]">Rs. {formatPrice(amount)}</p>
      </div>
    </div>
  );

  // Put this at the top level of the file, outside Page (e.g. above PackageItemInfo)
  const TrashBtn: React.FC<{
    onClick: () => void;
    disabled?: boolean;
    title: string;
    className?: string;
  }> = ({ onClick, disabled, title, className = "" }) => (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      title={title}
      className={`shrink-0 cursor-pointer p-1.5 text-[#FF3B5C] transition-transform hover:scale-110 disabled:cursor-not-allowed disabled:opacity-50 md:p-2 ${className}`}
    >
      <Trash size={18} fill="currentColor" strokeWidth={2} />
    </button>
  );



  const handleUnitChange = (itemId: number, newUnit: "kg" | "g") => {
    let currentItem: CartItem | null = null;
    for (const itemGroup of cartData.additionalItems) {
      const item = itemGroup.Items.find((item) => item.id === itemId);
      if (item) {
        currentItem = item;
        break;
      }
    }

    if (!currentItem) return;

    const currentUnit =
      unitSelection[itemId] || (currentItem.unit.toLowerCase() as "kg" | "g");

    if (currentUnit === newUnit) return;

    let newQuantity = currentItem.quantity;

    if (currentUnit === "kg" && newUnit === "g") {
      newQuantity = parseFloat((currentItem.quantity * 1000).toFixed(3));
    } else if (currentUnit === "g" && newUnit === "kg") {
      newQuantity = parseFloat((currentItem.quantity / 1000).toFixed(3));
    }

    setUnitSelection((prev) => ({ ...prev, [itemId]: newUnit }));
    dispatch(updateProductQuantity({ productId: itemId, newQuantity }));

    setPendingUpdates((prev) => {
      const filtered = prev.filter((update) => update.productId !== itemId);
      return [...filtered, { productId: itemId, newQuantity }];
    });
  };


  // Checks the cart on the server before the delivery modal is shown.
  // If anything is disabled, the modal stays closed and the cart is refreshed
  // so the invalid package / product cards appear.
  // Server-side check right before the delivery modal. Returns true if the modal was opened.
  const openDeliveryModalIfValid = async (): Promise<boolean> => {
    if (!token) return false;

    try {
      const result = await validateCartItems(token);

      if (result.hasUnavailableItems) {
        setCatalogNotice(
          "Some items in your cart are no longer available. Please remove them to continue.",
        );

        // Refresh so disabled items show as unavailable, keeping unsaved quantity edits
        try {
          const response = await getUserCart(token);
          applyCartRefresh(response, pendingUpdates);
        } catch (refreshErr) {
          console.error("Cart refresh after availability check failed:", refreshErr);
        }
        return false; // do NOT open the modal
      }

      setCatalogNotice(null);
      setShowDeliveryModal(true);   // <-- the line that was replaced by mistake
      return true;
    } catch (err: any) {
      console.error("Cart availability check failed:", err);
      setCatalogNotice(
        err?.message || "Could not verify your cart. Please try again.",
      );
      return false;
    }
  };

  const handleProductQuantityChange = (productId: number, delta: number) => {
    let currentItem: CartItem | null = null;

    for (const itemGroup of cartData.additionalItems) {
      const item = itemGroup.Items.find((item) => item.id === productId);
      if (item) {
        currentItem = item;
        break;
      }
    }

    if (!currentItem) return;

    const selectedUnit =
      unitSelection[productId] ||
      (currentItem.unit.toLowerCase() as "kg" | "g");

    const currentQuantity = currentItem.quantity;

    let changeBy: number;
    let startValue: number;
    let maxQuantity =
      currentItem.maxQuantity !== undefined && currentItem.maxQuantity !== null
        ? currentItem.maxQuantity
        : Infinity;

    if (selectedUnit === "g") {
      changeBy = parseFloat((currentItem.changeby * 1000).toFixed(3));
      startValue = parseFloat((currentItem.startValue * 1000).toFixed(3));
      if (maxQuantity !== Infinity) {
        maxQuantity = parseFloat((maxQuantity * 1000).toFixed(3));
      }
    } else {
      changeBy = currentItem.changeby || 1;
      startValue = currentItem.startValue || 1;
    }

    const newQuantity = parseFloat(
      (currentQuantity + changeBy * delta).toFixed(3),
    );

    // Show the min / max tooltip for 2 seconds and stop
    const limit =
      delta > 0 && newQuantity > maxQuantity
        ? "max"
        : delta < 0 && newQuantity < startValue
          ? "min"
          : null;

    if (limit) {
      setTooltipStates((prev) => ({ ...prev, [productId]: limit }));
      setTimeout(() => {
        setTooltipStates((prev) => ({ ...prev, [productId]: false }));
      }, 2000);
      return;
    }

    dispatch(updateProductQuantity({ productId, newQuantity }));

    // Header price and count, including packages and add-ons
    syncHeaderFromStore();

    setPendingUpdates((prev) => {
      const existing = prev.find((update) => update.productId === productId);
      if (existing) {
        return prev.map((update) =>
          update.productId === productId ? { ...update, newQuantity } : update,
        );
      }
      return [...prev, { productId, newQuantity }];
    });
  };

  const handleRemoveProduct = async (productId: number) => {
    const itemKey = `product-${productId}`;
    if (removingItems.has(itemKey)) return;

    // Drop it from the selection right away, so "Delete Selected Items"
    // doesn't count an item that is already being removed.
    const wasSelected = selectedProducts.has(productId);
    if (wasSelected) {
      setSelectedProducts((prev) => {
        const next = new Set(prev);
        next.delete(productId);
        return next;
      });
      setSelectAll(false);
    }

    try {
      setRemovingItems((prev) => new Set(prev).add(itemKey));
      await pkgQueueRef.current;
      await removeCartProduct(productId, token);
      dispatch(removeProduct(productId));

      try {
        dispatch(updateCartInfo(await getCartInfo(token)));
      } catch (cartError) {
        console.error("Error fetching cart info:", cartError);
      }

      const updatedCartData = await getUserCart(token);
      applyCartRefresh(updatedCartData, pendingUpdates);

      setSuccessDescription("Product removed successfully.");
      setSuccessPopupKey((prev) => prev + 1);
      setShowSuccessPopup(true);
    } catch (error: any) {
      console.error("Error removing product:", error);
      // Removal failed: the item is still in the cart, so restore its selection
      if (wasSelected) {
        setSelectedProducts((prev) => {
          const next = new Set(prev).add(productId);
          const allProductIds = getAllProductIds();
          setSelectAll(
            allProductIds.length > 0 && allProductIds.every((id) => next.has(id)),
          );
          return next;
        });
      }
      alert("Failed to remove item. Please try again.");
    } finally {
      setRemovingItems((prev) => {
        const newSet = new Set(prev);
        newSet.delete(itemKey);
        return newSet;
      });
    }
  };

  const handleRemovePackage = (packageId: number) => {
    setShowConfirmModal({ type: "package", id: packageId });
  };

  const removeAllPackageRows = async (packageKey: number) => {
    await pkgQueueRef.current; // let queued package changes finish first
    const rowCount =
      (store.getState().cartItems.packages || []).filter((p) => getPkgKey(p) === packageKey).length || 1;

    await removeCartPackage(packageKey, token); // first call must succeed

    for (let i = 1; i < rowCount; i++) {
      try {
        await removeCartPackage(packageKey, token);
      } catch {
        break; // backend already removed everything
      }
    }
    dispatch(removePackage(packageKey));
  };

  const confirmRemovePackage = async (packageId: number) => {
    const itemKey = `package-${packageId}`;
    if (removingItems.has(itemKey)) return;

    try {
      // confirmRemovePackage
      setRemovingItems((prev) => new Set(prev).add(itemKey));
      await removeAllPackageRows(packageId);          // was: removeCartPackage + dispatch
      dispatch(removePackage(packageId));

      const updatedCartData = await getUserCart(token);
      const mergedAdditionalItems = applyCartRefresh(updatedCartData, pendingUpdates);

      await syncCartInfoSummary(
        updatedCartData.packages,
        mergedAdditionalItems,
        unitSelection,
        updatedCartData.cart?.creditBalance ?? authCart.creditBalance,
      );

      setSuccessDescription("Package Removed Successfully.");
      setSuccessPopupKey((prev) => prev + 1);
      setShowSuccessPopup(true);
    } catch (error: any) {
      console.error("Error removing package:", error);
      alert("Failed to remove package. Please try again.");
    } finally {
      setRemovingItems((prev) => {
        const newSet = new Set(prev);
        newSet.delete(itemKey);
        return newSet;
      });
    }
  };

  const syncHeaderFromStore = () => {
    const { packages, additionalItems } = store.getState().cartItems;
    const { finalTotal, totalItems } = computeSummaryFrom(
      packages,
      additionalItems,
      unitSelectionRef.current,
    );
    dispatch(
      updateCartInfo({
        price: parseFloat(finalTotal.toFixed(2)),
        count: totalItems,
      }),
    );
  };

  const syncAfterPackageQueue = async () => {
    try {
      const response = await getUserCart(token);
      if (pkgPendingRef.current > 0) return;
      applyCartRefresh(response, pendingUpdatesRef.current);
      syncHeaderFromStore();
    } catch (error) {
      console.error("Error syncing cart:", error);
    }
  };

  const changePackageQty = (pkg: CartPackage, delta: 1 | -1) => {
    if (!token || checkoutLoading) return;
    const packageKey = getPkgKey(pkg);

    dispatch(adjustPackageQuantity({ packageKey, delta }));
    syncHeaderFromStore();
    pkgPendingRef.current += 1;

    pkgQueueRef.current = pkgQueueRef.current.then(async () => {
      try {
        if (delta > 0) await addPackageQty(packageKey, token, 1);
        else await decrementPackageQty(packageKey, token);
      } catch (error: any) {
        console.error("Error updating package quantity:", error);
        pkgFailuresRef.current += 1;
        pkgErrorRef.current =
          error.message || "Failed to update quantity. Please try again.";
        // Undo the instant update
        dispatch(adjustPackageQuantity({ packageKey, delta: delta > 0 ? -1 : 1 }));
        syncHeaderFromStore();
      }
      pkgPendingRef.current -= 1;
      if (pkgPendingRef.current > 0) return;

      await syncAfterPackageQueue();
      if (pkgErrorRef.current) {
        const message = pkgErrorRef.current;
        pkgErrorRef.current = null;
        alert(message);
      }
    });
  };

  const handleIncreasePackage = (pkg: CartPackage) => changePackageQty(pkg, 1);

  const handleDecreasePackage = (pkg: CartPackage) => {
    if (pkg.quantity > 1) changePackageQty(pkg, -1);
  };

  const changeAddon = async (addon: Addon, action: "add" | "remove") => {
    const key = `addon-${addon.id}`;
    if (!token || removingItems.has(key)) return;
    setRemovingItems((prev) => new Set(prev).add(key));

    const task = pkgQueueRef.current.then(async () => {
      try {
        if (action === "add") {
          await addPackageQty(addon.id, token, 1);
        } else {
          // the delete API lowers the quantity by 1 per call
          for (let i = 0; i < addon.quantity; i++) {
            await removeCartPackage(addon.id, token);
          }
        }
      } catch (error: any) {
        console.error("Error updating add-on:", error);
        alert(error.message || "Failed to update add-on. Please try again.");
      } finally {
        await syncAfterPackageQueue();
        setRemovingItems((prev) => {
          const next = new Set(prev);
          next.delete(key);
          return next;
        });
      }
    });

    pkgQueueRef.current = task;
    await task;
  };

  const getAllProductIds = (): number[] => {
    const productIds: number[] = [];
    cartData.additionalItems.forEach((itemGroup) => {
      itemGroup.Items.forEach((item) => {
        productIds.push(item.id);
      });
    });
    return productIds;
  };

  const handleSelectProduct = (productId: number) => {
    setSelectedProducts((prev) => {
      const newSet = new Set(prev);
      if (newSet.has(productId)) {
        newSet.delete(productId);
      } else {
        newSet.add(productId);
      }

      const allProductIds = getAllProductIds();
      setSelectAll(
        allProductIds.length > 0 && allProductIds.every((id) => newSet.has(id)),
      );

      return newSet;
    });
  };

  const handleSelectAll = () => {
    const allProductIds = getAllProductIds();

    if (selectAll) {
      setSelectedProducts(new Set());
      setSelectAll(false);
    } else {
      setSelectedProducts(new Set(allProductIds));
      setSelectAll(true);
    }
  };

  const handleBulkDelete = () => {
    if (selectedProducts.size === 0) {
      alert("Please select products to delete");
      return;
    }

    setShowConfirmModal({
      type: "bulk",
      id: 0,
      selectedIds: Array.from(selectedProducts),
    });
  };

  const confirmBulkDelete = async (productIds: any) => {
    try {
      setBulkDeleteLoading(true);

      if (!Array.isArray(productIds)) {
        throw new Error("ProductIds must be an array");
      }
      const validProductIds = productIds
        .map((id) => parseInt(String(id), 10))
        .filter((id) => !isNaN(id) && id > 0);

      if (validProductIds.length === 0) {
        throw new Error("No valid product IDs to delete");
      }

      await pkgQueueRef.current; // let queued package changes finish first
      await bulkRemoveCartProducts(validProductIds, token);
      validProductIds.forEach((productId) => dispatch(removeProduct(productId)));

      try {
        dispatch(updateCartInfo(await getCartInfo(token)));
      } catch (cartError) {
        console.error("Error fetching cart info:", cartError);
      }

      const updatedCartData = await getUserCart(token);
      const remainingPendingUpdates = pendingUpdates.filter(
        (u) => !validProductIds.includes(u.productId),
      );
      applyCartRefresh(updatedCartData, remainingPendingUpdates);
      setPendingUpdates(remainingPendingUpdates);

      setSelectedProducts(new Set());
      setSelectAll(false);
      setSuccessDescription("Products Removed Successfully.");
      setSuccessPopupKey((prev) => prev + 1);
      setShowSuccessPopup(true);
    } catch (error: any) {
      console.error("Error bulk deleting products:", error);
      alert(error.message || "Failed to remove selected items. Please try again.");
    } finally {
      setBulkDeleteLoading(false);
    }
  };

  const handleRemoveInvalidPackage = async (packageId: number) => {
    const itemKey = `package-${packageId}`;

    if (removingItems.has(itemKey)) return;

    try {
      setRemovingItems((prev) => new Set(prev).add(itemKey));
      await removeAllPackageRows(packageId);

      dispatch(removePackage(packageId));

      const updatedCartData = await getUserCart(token);

      dispatch(
        setCartData({
          cart: updatedCartData.cart,
          packages: updatedCartData.packages,
          additionalItems: updatedCartData.additionalItems,
          summary: updatedCartData.summary,
        }),
      );

      try {
        const cartInfo = await getCartInfo(token);
        dispatch(updateCartInfo(cartInfo));
      } catch (cartError) {
        console.error("Error fetching cart info:", cartError);
      }

      setSuccessDescription("Package Removed Successfully.");
      setSuccessPopupKey((prev) => prev + 1);
      setShowSuccessPopup(true);
    } catch (error: any) {
      console.error("Error removing invalid package:", error);
      alert("Failed to remove package. Please try again.");
    } finally {
      setRemovingItems((prev) => {
        const newSet = new Set(prev);
        newSet.delete(itemKey);
        return newSet;
      });
    }
  };

  const handleCheckout = async () => {
    if (hasInvalidPackage()) {
      alert("Please remove the invalid package before proceeding to checkout.");
      return;
    }

    if (hasNoValidItems()) {
      dispatch(
        updateCartInfo({
          price: 0,
          count: 0,
          creditBalance: authCart.creditBalance,
        }),
      );
      return;
    }

    if (
      isCartEmpty() ||
      !calculatedSummary ||
      calculatedSummary.totalItems === 0
    ) {
      alert("Your cart is empty");
      return;
    }

    try {
      setCheckoutLoading(true);

      const failuresBefore = pkgFailuresRef.current;
      await pkgQueueRef.current;
      if (pkgFailuresRef.current !== failuresBefore) return;

      for (const update of pendingUpdates) {
        const unit = unitSelection[update.productId];
        await updateCartProductQuantity(update.productId, update.newQuantity, token, unit);
      }

      setPendingUpdates([]);

      const updatedCartData = await getUserCart(token);

      const freshUnitSelection: Record<number, "kg" | "g"> = {};
      if (updatedCartData.additionalItems) {
        updatedCartData.additionalItems.forEach((itemGroup: AdditionalItems) => {
          itemGroup.Items.forEach((item: CartItem) => {
            const normalizedUnit =
              item.unit.toLowerCase() === "kg" ? "kg" : "g";
            freshUnitSelection[item.id] = normalizedUnit;
          });
        });
      }

      setUnitSelection(freshUnitSelection);

      dispatch(
        setCartData({
          cart: updatedCartData.cart,
          packages: updatedCartData.packages,
          additionalItems: updatedCartData.additionalItems,
          summary: updatedCartData.summary,
        }),
      );

      const freshSummary = computeSummaryFrom(
        updatedCartData.packages,
        updatedCartData.additionalItems,
        freshUnitSelection,
      );

      dispatch(
        updateCartInfo({
          price: parseFloat(freshSummary.finalTotal.toFixed(2)),
          count: freshSummary.totalItems,
          creditBalance: updatedCartData.cart?.creditBalance ?? authCart.creditBalance,
        }),
      );

      try {
        const cartInfo = await getCartInfo(token);
        dispatch(updateCartInfo({
          price: parseFloat(freshSummary.finalTotal.toFixed(2)),
          count: freshSummary.totalItems,
          creditBalance: cartInfo?.creditBalance ?? updatedCartData.cart?.creditBalance,
        }));
      } catch (cartError) {
        console.error("Error fetching cart info:", cartError);
      }

      await openDeliveryModalIfValid();
    } catch (error) {
      console.error("Error during checkout:", error);
      alert("Something went wrong. Please try again.");
    } finally {
      setCheckoutLoading(false);
    }
  };

  const handleContinueShopping = () => {
    if (buyerType === "Wholesale") {
      router.push("/wholesale/home");
    } else {
      router.push("/");
    }
  };

  const handleAddMore = () => {
    if (buyerType === "Wholesale") {
      router.push("/wholesale/home");
    } else {
      router.push("/");
    }
  };

  const handleDeliveryMethodSelect = (method: any) => {
    setSelectedDeliveryMethod(method);
    setShowDeliveryModal(false);
    router.push(`/checkout?deliveryMethod=${method}`);
  };

  const calculateItemGroupTotal = (itemGroup: AdditionalItems): number => {
    return itemGroup.Items.filter(isActiveItem).reduce((total, item) => {
      const selectedUnit = unitSelection[item.id] || item.unit;
      const itemPrice = calculatePrice(item.normalPrice, selectedUnit, item.quantity);
      const itemDiscount = calculateDiscount(item.discount, selectedUnit, item.quantity);
      return total + (itemPrice - itemDiscount);
    }, 0);
  };

  const computeSummaryFrom = (
    packages: CartPackage[],
    additionalItems: AdditionalItems[],
    unitSel: Record<number, "kg" | "g">,
  ) => {
    const validPackages = (packages || []).filter((p) => p.status !== "Disabled");
    const addons = getAddonTotals(validPackages);

    let packageTotal =
      validPackages.reduce((sum, p) => sum + p.price * p.quantity, 0) + addons.total;
    let totalItems =
      validPackages.reduce((sum, p) => sum + p.quantity, 0) + addons.count;
    let productTotal = 0;
    let totalDiscount = 0;

    (additionalItems || []).forEach((group) => {
      group.Items.filter(isActiveItem).forEach((item) => {
        const unit = unitSel[item.id] || item.unit;
        productTotal += calculatePrice(item.normalPrice, unit, item.quantity);
        totalDiscount += calculateDiscount(item.discount, unit, item.quantity);
        totalItems += 1;
      });
    });

    const grandTotal = packageTotal + productTotal;
    const finalTotal = grandTotal - totalDiscount;

    return { totalItems, packageTotal, productTotal, totalDiscount, grandTotal, finalTotal };
  };
  const getUpdatedCartSummary = () => {
    const base = computeSummaryFrom(cartData.packages, cartData.additionalItems, unitSelection);
    const savedAmount = calculateSavedAmount();
    return { ...base, savedAmount };
  };

  const dynamicSummary = getUpdatedCartSummary();

  const activePackages = (cartData.packages || []).filter((p) => p.status !== "Disabled");

  const packageCount =
    activePackages.reduce((sum, p) => sum + (p.quantity || 1), 0) +
    getAddonTotals(activePackages).count;

  const addonSavings = getCountedAddons(cartData.packages || []).reduce(
    (sum, a) => sum + (Number(a.savings) || 0) * a.quantity,
    0,
  );

  const InvalidPackageCard: React.FC<{
    pkg: CartPackage;
    onRemove: (packageId: number) => void;
    isRemoving: boolean;
  }> = ({ pkg, onRemove, isRemoving }) => (
    <div className={`w-full rounded-xl border border-red-300 overflow-hidden bg-[#FDEEF0] ${isRemoving ? "opacity-50" : ""}`}>
      <div className="flex justify-between items-center px-4 sm:px-6 py-3 border-b border-[#FF0000] bg-[#FDEEF0]">
        <div className="flex items-center gap-2">
          <h3 className="text-sm sm:text-base font-medium text-red-600">
            Your Selected Package :{" "}
            <span className="font-semibold">{pkg.packageName}</span>{" "}
            ({pkg.totalItems} Items)
          </h3>
          <button
            onClick={() => onRemove(pkg.id)}
            disabled={isRemoving}
            className="text-red-500 hover:scale-105 transition-transform disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed flex-shrink-0"
            title={isRemoving ? "Removing..." : "Remove package"}
          >
            <Trash size={18} fill="red" strokeWidth={2} />
          </button>
        </div>
        <span className="text-sm sm:text-base font-bold text-red-600 whitespace-nowrap">
          Rs. {pkg.price.toLocaleString(undefined, { minimumFractionDigits: 2 })}
        </span>
      </div>

      <div className="flex items-center gap-4 sm:gap-6 px-4 sm:px-6 py-4 sm:py-5 bg-[#FFF1F1]">
        <Image
          src={invalidPackageIcon}
          alt="Package unavailable"
          width={145}
          height={118}
          className="w-[100px] h-[81px] sm:w-[145px] sm:h-[118px] object-contain flex-shrink-0"
        />
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-gray-900 text-sm sm:text-base mb-1">
            This package is no longer valid
          </p>
          <p className="text-xs sm:text-sm text-gray-600 mb-3">
            We're sorry, but this package is currently unavailable. It may have been removed or is no longer offered.
          </p>
          <button
            onClick={handleContinueShopping}
            className="text-sm font-medium text-[#3E1E6A] bg-[#F2E3FC] border border-[#3E1E6A] rounded-lg px-4 py-2 hover:bg-[#E1D5F5] transition-colors cursor-pointer"
          >
            Explore Other Packages
          </button>
        </div>
      </div>
    </div>
  );

  const SeasonalNoticeBox: React.FC<{ notice: SeasonalNotice; compact?: boolean }> = ({
    notice,
    compact = false,
  }) => (
    <div
      className={`rounded-lg bg-[#E4FFE4] ${compact ? "px-3 py-2.5 mb-3" : "px-4 py-3 mb-4"
        } w-full lg:w-fit lg:max-w-full`}
    >
      <p className="flex items-center gap-2 text-sm font-semibold text-black mb-0.5">
        <FaClock size={14} />
        {notice.title}
      </p>
      <p className={`text-black ${compact ? "text-xs" : "text-[13px]"}`}>
        This package will no longer be available for delivery after this date :{" "}
        <span className="font-bold">{notice.date}</span>. We appreciate your
        understanding and support.
      </p>
    </div>
  );
  // Mobile Product Card Component
  const renderProductCard = (item: CartItem) => {
    const { unit, min, max } = getLimits(item);
    const isRemoving = removingItems.has(`product-${item.id}`);
    const isSelected = selectedProducts.has(item.id);
    const unavailable = item.isEnable === 0;
    const atMin = item.quantity <= min; // visual only, click still shows your "min" tooltip
    const finalPrice = getDisplayPrice(item) - getDisplayDiscount(item);

    // ---------- UNAVAILABLE ----------
    if (unavailable) {
      return (
        <div
          key={item.id}
          className={`rounded-2xl border border-dashed border-[#F5A3AE] bg-[#FFF4F5] p-4 md:flex md:items-center md:gap-6 md:px-5 ${isRemoving ? "opacity-50" : ""
            }`}
        >
          <div className="flex items-start gap-3 md:min-w-0 md:flex-1 md:items-center md:gap-4">
            <img
              src={item.image}
              alt={item.name}
              className="h-9 w-14 shrink-0 rounded-md object-cover md:h-14 md:w-14 md:rounded-xl md:object-contain"
              onError={(e) => (e.currentTarget.src = "/placeholder-image.jpg")}
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-[15px] font-semibold text-[#1B1D21]/30">{item.name}</p>
              <p className="text-[12px] font-medium text-[#D32F2F] md:text-[13px]">
                This item is currently unavailable.
              </p>
            </div>
            <TrashBtn
              className="md:hidden"
              onClick={() => handleRemoveProduct(item.id)}
              disabled={isRemoving}
              title="Remove item"
            />
          </div>

          <div className="pointer-events-none mt-3 flex items-center justify-between gap-3 opacity-40 md:mt-0 md:justify-end md:gap-6">
            <div className="flex items-center gap-2 md:gap-6">
              <div className="flex rounded-full bg-[#E3E5EA] p-1">
                {(["kg", "g"] as const).map((u) => (
                  <span key={u} className="rounded-full px-2.5 py-1 text-[11px] font-semibold text-[#8A91A0] md:px-3.5 md:text-[12px]">
                    {u}
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-2 rounded-full bg-[#E3E5EA] p-1 md:gap-3">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#C9CCD3] text-white md:h-7 md:w-7"><Minus size={12} /></span>
                <span className="min-w-[48px] text-center text-[12px] font-semibold md:min-w-[56px] md:text-sm">
                  {parseFloat(item.quantity.toFixed(3))} {unit}
                </span>
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#C9CCD3] text-white md:h-7 md:w-7"><Plus size={12} /></span>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-medium uppercase tracking-wider text-[#8A91A0]">Final price</p>
              <p className="text-[14px] font-bold md:text-[18px]">Rs. {formatPrice(finalPrice)}</p>
            </div>
          </div>

          <TrashBtn
            className="hidden md:inline-flex"
            onClick={() => handleRemoveProduct(item.id)}
            disabled={isRemoving}
            title="Remove item"
          />
        </div>
      );
    }

    // ---------- NORMAL ----------
    return (
      <div
        key={item.id}
        className={`rounded-2xl border bg-white p-4 shadow-[0_2px_10px_rgba(30,20,70,0.05)] md:flex md:items-center md:gap-6 md:px-5 ${isSelected ? "border-[#9E8FB5]" : "border-[#ECEAF5]"
          } ${isRemoving ? "opacity-50" : ""}`}
      >
        {/* image + name + price (+ trash on mobile) */}
        <div className="flex items-start gap-3 md:min-w-0 md:flex-1 md:items-center md:gap-4">
          <input
            type="checkbox"
            className="mt-1 h-4 w-4 shrink-0 cursor-pointer rounded border-gray-300 accent-[#1B1D21] md:mt-0"
            checked={isSelected}
            onChange={() => handleSelectProduct(item.id)}
            disabled={isRemoving}
          />
          <img
            src={item.image}
            alt={item.name}
            className="h-14 w-14 shrink-0 rounded-xl object-contain"
            onError={(e) => (e.currentTarget.src = "/placeholder-image.jpg")}
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-semibold text-[#1B1D21]">{item.name}</p>
            <p className="text-[12px] md:text-[13px]">
              <span className="font-semibold text-[#1B1D21]">Rs. {formatPrice(item.normalPrice - item.discount)}</span>{" "}
              <span className="text-[#8A91A0]">/ per kg</span>
            </p>
          </div>
          <TrashBtn
            className="md:hidden"
            onClick={() => handleRemoveProduct(item.id)}
            disabled={isRemoving}
            title={isRemoving ? "Removing..." : "Remove item"}
          />
        </div>

        {/* divider – mobile only */}
        <div className="my-3 border-t border-[#F0EEF7] md:hidden" />

        {/* unit + quantity + final price */}
        <div className="flex items-center justify-between gap-3 md:justify-end md:gap-6">
          <div className="flex items-center gap-2 md:gap-6">
            {/* unit toggle */}
            <div className="flex rounded-full bg-[#F1F2F4] p-1">
              {(["kg", "g"] as const).map((u) => (
                <button
                  key={u}
                  onClick={() => handleUnitChange(item.id, u)}
                  disabled={isRemoving}
                  className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors disabled:cursor-not-allowed md:px-3.5 md:text-[12px] ${unit === u ? "bg-[#1B1D21] text-white" : "text-[#8A91A0] hover:text-[#1B1D21]"
                    }`}
                >
                  {u}
                </button>
              ))}
            </div>

            {/* quantity stepper + tooltips */}
            <div className="relative flex items-center gap-2 rounded-full bg-[#F1F2F4] p-1 md:gap-3">
              <button
                onClick={() => handleProductQuantityChange(item.id, -1)}
                disabled={isRemoving}
                className={`flex h-6 w-6 cursor-pointer items-center justify-center rounded-full text-white disabled:cursor-not-allowed md:h-7 md:w-7 ${atMin ? "bg-[#D5D8DE]" : "bg-[#1B1D21]"
                  }`}
              >
                <Minus size={12} />
              </button>

              <span className="min-w-[48px] text-center text-[12px] font-semibold text-[#1B1D21] md:min-w-[56px] md:text-sm">
                {parseFloat(item.quantity.toFixed(3))} {unit}
              </span>

              <button
                onClick={() => handleProductQuantityChange(item.id, 1)}
                disabled={isRemoving}
                className="flex h-6 w-6 cursor-pointer items-center justify-center rounded-full bg-[#1B1D21] text-white disabled:cursor-not-allowed md:h-7 md:w-7"
              >
                <Plus size={12} />
              </button>

              {tooltipStates[item.id] && (
                <div className="absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-[#191D28] px-3 py-2 text-xs text-white shadow-lg">
                  {tooltipStates[item.id] === "min"
                    ? `Minimum quantity is ${min} ${unit}`
                    : `Maximum quantity is ${max ?? "∞"} ${unit}`}
                </div>
              )}
            </div>
          </div>

          {/* final price */}
          <div className="text-right md:min-w-[96px]">
            <p className="text-[10px] font-medium uppercase tracking-wider text-[#8A91A0]">Final price</p>
            <p className="whitespace-nowrap text-[14px] font-bold text-[#1B1D21] md:text-[18px]">
              Rs. {formatPrice(finalPrice)}
            </p>
          </div>
        </div>

        <TrashBtn
          className="hidden md:inline-flex"
          onClick={() => handleRemoveProduct(item.id)}
          disabled={isRemoving}
          title={isRemoving ? "Removing..." : "Remove item"}
        />
      </div>
    );
  };
  const renderUnavailablePackage = (pkg: CartPackage) => {
    const isRemoving = removingItems.has(`package-${getPkgKey(pkg)}`);
    return (
      <div
        key={getPkgKey(pkg)}
        className={`flex items-center justify-between gap-3 rounded-2xl border border-dashed border-[#F5A3AE] bg-[#FFF4F5] p-4 md:px-6 md:py-5 ${isRemoving ? "opacity-50" : ""
          }`}
      >
        <div className="min-w-0">
          <p className="truncate text-[15px] font-semibold text-[#1B1D21]/30 md:text-[18px]">{pkg.packageName}</p>
          <p className="text-[12px] font-medium text-[#D32F2F] md:text-[13px]">This item is currently unavailable.</p>
        </div>
        <div className="flex shrink-0 items-center gap-2 md:gap-4">
          <div className="text-right opacity-40">
            <p className="text-[10px] text-[#8A91A0] md:text-[11px]">
              Rs. {formatPrice(pkg.price)} x {pkg.quantity}
            </p>
            <p className="text-[14px] font-bold md:text-[18px]">Rs. {formatPrice(pkg.price * pkg.quantity)}</p>
          </div>
          <TrashBtn
            onClick={() => handleRemoveInvalidPackage(getPkgKey(pkg))}
            disabled={isRemoving}
            title={isRemoving ? "Removing..." : "Remove package"}
          />
        </div>
      </div>
    );
  };

  const renderPackageCard = (pkg: CartPackage) => {
    if (pkg.status === "Disabled") return renderUnavailablePackage(pkg);

    const packageKey = getPkgKey(pkg);
    const isRemoving = removingItems.has(`package-${packageKey}`);

    return (
      <div
        key={packageKey}
        className={`rounded-2xl border border-[#E6E3F5] bg-white p-3 shadow-[0_2px_10px_rgba(30,20,70,0.05)] md:px-6 md:py-5 ${isRemoving ? "opacity-50" : ""
          }`}
      >
        {/* name | qty stepper | price | trash */}
        <div className="flex items-center gap-2 md:gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-semibold text-[#1B1D21] md:text-[18px]">
              {pkg.packageName}
            </p>
            <p className="truncate text-[9px] md:text-[13px]">
              <span className="font-semibold text-[#1B1D21]">Rs. {formatPrice(pkg.price)}</span>{" "}
              <span className="text-[#8A91A0]">/ per package</span>
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 rounded-full bg-[#F1F2F4] p-1 md:gap-3">
            <button
              type="button"
              onClick={() => handleDecreasePackage(pkg)}
              disabled={pkg.quantity <= 1 || checkoutLoading || isRemoving}
              aria-label="Decrease package quantity"
              className={`flex h-6 w-6 items-center justify-center rounded-full text-white md:h-7 md:w-7 ${pkg.quantity <= 1 || checkoutLoading
                ? "cursor-not-allowed bg-[#D5D8DE]"
                : "cursor-pointer bg-[#1B1D21]"
                }`}
            >
              <Minus size={12} />
            </button>

            <span className="min-w-[16px] text-center text-[12px] font-semibold text-[#1B1D21] md:min-w-[24px] md:text-sm">
              {pkg.quantity}
            </span>

            <button
              type="button"
              onClick={() => handleIncreasePackage(pkg)}
              disabled={checkoutLoading || isRemoving}
              aria-label="Increase package quantity"
              className={`flex h-6 w-6 items-center justify-center rounded-full text-white md:h-7 md:w-7 ${checkoutLoading
                ? "cursor-not-allowed bg-[#D5D8DE]"
                : "cursor-pointer bg-[#1B1D21]"
                }`}
            >
              <Plus size={12} />
            </button>
          </div>

          <div className="shrink-0 text-right">
            <p className="text-[9px] text-[#8A91A0] md:text-[11px]">
              Rs. {formatPrice(pkg.price)} x {pkg.quantity}
            </p>
            <p className="text-[12px] font-bold text-[#1B1D21] md:text-[18px]">
              Rs. {formatPrice(pkg.price * pkg.quantity)}
            </p>
          </div>

          <TrashBtn
            onClick={() => handleRemovePackage(packageKey)}
            disabled={isRemoving}
            title={isRemoving ? "Removing..." : "Remove package"}
          />
        </div>

        {pkg.seasonalNotice && (
          <div className="mt-3 md:mt-4">
            <SeasonalNoticeBox notice={pkg.seasonalNotice} compact={isMobile} />
          </div>
        )}

        <div className="mt-3 border-t border-[#F0EEF7] pt-3 md:mt-4 md:pt-4">
          <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-[#6B7280] md:mb-3 md:text-[12px] md:font-medium md:normal-case md:tracking-normal">
            Package Content
          </p>
          <div className="grid grid-cols-2 gap-2 md:gap-3 lg:grid-cols-3">
            {pkg.items.map((it, idx) => (
              <div
                key={idx}
                className="flex items-center justify-between gap-1.5 rounded-lg border border-[#E6E3F5] bg-white px-2 py-1.5 md:rounded-xl md:px-4 md:py-2.5"
              >
                <div className="flex min-w-0 items-center gap-1.5 md:gap-2">
                  <span className="truncate text-[11px] font-medium text-[#1B1D21] md:text-[13px]">
                    {it.name}
                  </span>
                  <PackageItemInfo item={it} isMobile={isMobile} />
                </div>
                <span className="shrink-0 text-[11px] font-bold text-[#1B1D21] md:flex md:h-8 md:w-8 md:items-center md:justify-center md:rounded-full md:bg-[#F4F2FA] md:text-[12px]">
                  {pad2(it.quantity)}
                </span>
              </div>
            ))}
          </div>
        </div>
        <PackageAddons
          addons={pkg.addons ?? []}
          formatPrice={formatPrice}
          isBusy={(id) => removingItems.has(`addon-${id}`)}
          disabled={checkoutLoading}
          onAdd={(a) => changeAddon(a, "add")}
          onRemove={(a) => changeAddon(a, "remove")}
          renderInfo={(item) => <PackageItemInfo item={item} isMobile={isMobile} />}
        />
      </div>
    );
  };

  // Wait for the fresh cart from the server so stale (pre-refresh) data is never shown
  if (loading) {
    return (
      <div className="min-h-[70vh] px-2 sm:px-4 md:px-8 lg:px-12 pt-0 pb-3 sm:pb-5">
        <CartStepper activeStep={1} className="!mt-3 sm:!mt-0" />
        <Loader isVisible={true} />
      </div>
    );
  }

  if (error) {
    return (
      <div className="px-2 sm:px-4 md:px-8 lg:px-12 pt-0 pb-3 sm:pb-5">
        <CartStepper activeStep={1} className="!mt-3 sm:!mt-0" />
        <div className="text-red-500 text-center py-10">{error}</div>
      </div>
    );
  }

  if (isCartEmpty()) {
    return (
      <>
        <SuccessPopup
          key={successPopupKey}
          isVisible={showSuccessPopup}
          onClose={() => setShowSuccessPopup(false)}
          title="Successfully Deleted!"
          description={successDescription}
        />
        <div className="pb-3 pt-1 sm:pb-5 sm:pt-2">
          {
            catalogNotice && (
              <div className="mx-2 mb-4 flex items-start justify-between gap-3 rounded-lg border border-[#FFD9A0] bg-[#FFF8EB] px-4 py-3 text-sm text-[#7A4B00] sm:mx-4 md:mx-8 lg:mx-12">
                <span>{catalogNotice}</span>
                <button onClick={() => setCatalogNotice(null)} className="cursor-pointer">
                  <X size={16} />
                </button>
              </div>
            )
          }
          {/* Full-width stepper (border spans the page) with extra space below the header */}
          <CartStepper activeStep={1} className="!mt-3 sm:!mt-0" />

          <div className="flex flex-col items-center justify-center py-8 px-4">
            <div className="mb-6">
              <Image
                src={empty}
                alt="Empty Cart"
                width={256}
                height={256}
                className="w-32 h-32 sm:w-40 sm:h-40 md:w-48 md:h-48 lg:w-64 lg:h-64 object-contain"
                priority
              />
              <ShoppingCart size={80} className="text-gray-400 hidden" />
            </div>

            <div className="text-center max-w-md">
              <h2 className="text-xl sm:text-2xl font-bold text-gray-800 mb-3">
                Your Cart is Empty
              </h2>
              <p className="text-gray-600 text-base sm:text-lg mb-6">
                Looks like you haven't added any items to your cart yet. Start
                shopping to fill it up!
              </p>

              <button
                onClick={handleContinueShopping}
                className="mx-auto h-11 w-full max-w-[350px] rounded-full bg-[#FF6338] text-base font-semibold text-white transition-colors hover:bg-[#EB5530] shadow-[0_6px_16px_rgba(255,99,56,0.28)] cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <SuccessPopup
        key={successPopupKey}
        isVisible={showSuccessPopup}
        onClose={() => {
          setShowSuccessPopup(false);
        }}
        title="Successfully Deleted!"
        description={successDescription}
      />

      {checkoutLoading && (
        <div
          className="fixed inset-0 z-[10000] flex cursor-wait items-center justify-center bg-black/40"
          role="alert"
          aria-busy="true"
          aria-live="assertive"
        >
          <div className="flex flex-col items-center gap-3 rounded-2xl bg-white px-8 py-6 shadow-xl">
            <svg className="h-10 w-10 animate-spin text-[#FF6338]" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
              <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
              />
            </svg>
            <p className="text-sm font-medium text-[#1B1D21]">Processing your cart...</p>
          </div>
        </div>
      )}

      {/* ───────── Confirm modal (unchanged) ───────── */}
      {showConfirmModal && (
        <div className="fixed inset-0 bg-black/40 bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white p-6 rounded-lg shadow-lg w-full max-w-sm md:max-w-md lg:max-w-lg text-center mx-4 md:mx-0">
            <p className="text-base md:text-lg font-medium mb-4 md:mb-6">
              {showConfirmModal.type === "bulk"
                ? `Are you sure you want to remove ${showConfirmModal.selectedIds?.length === 1 ? "" : showConfirmModal.selectedIds?.length} selected ${showConfirmModal.selectedIds?.length === 1 ? "product" : "products"}?`
                : `Are you sure you want to remove this package?`}
            </p>
            <div className="flex justify-center gap-3 md:gap-4">
              <button
                onClick={() => setShowConfirmModal(null)}
                className="px-4 md:px-6 py-2 bg-gray-200 text-gray-800 rounded-full hover:bg-gray-300 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  setShowConfirmModal(null);

                  if (showConfirmModal.type === "bulk") {
                    confirmBulkDelete(showConfirmModal.selectedIds || []);
                  } else {
                    confirmRemovePackage(showConfirmModal.id);
                  }
                }}
                disabled={showConfirmModal.type === "bulk" && bulkDeleteLoading}
                className="px-4 md:px-6 py-2 bg-red-600 text-white rounded-full hover:bg-red-700 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {showConfirmModal.type === "bulk" && bulkDeleteLoading
                  ? "Removing..."
                  : "Remove"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ───────── Delivery method modal ───────── */}
      {showDeliveryModal && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center overflow-y-auto bg-black/55 p-3">
          <div className="relative my-auto flex h-auto w-full max-w-[440px] shrink-0 flex-col items-center rounded-3xl bg-[#ff6338] px-4 py-6 shadow-xl sm:min-h-[360px] sm:px-6 sm:py-9">
            <button
              type="button"
              aria-label="Close delivery method selection"
              onClick={() => setShowDeliveryModal(false)}
              className="absolute right-3 top-3 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-white transition-colors hover:bg-black/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white sm:right-4 sm:top-4"
            >
              <X size={17} />
            </button>
            <h2 className="mb-5 text-center text-xl font-semibold text-white sm:mb-6 sm:text-2xl">
              Select a method
            </h2>

            <div className="grid w-full max-w-[350px] grid-cols-2 gap-3 sm:gap-4">
              <button
                type="button"
                aria-label="Select in-store pickup"
                onClick={() => handleDeliveryMethodSelect("pickup")}
                className="flex aspect-[0.82] w-full cursor-pointer flex-col items-center justify-center rounded-[20px] bg-white p-3 text-black shadow-[0_6px_12px_rgba(0,0,0,0.12)] transition-transform hover:scale-[1.02] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E206D] sm:p-4"
              >
                <Image
                  src={pickupBox}
                  alt=""
                  width={100}
                  height={100}
                  className="h-14 w-14 object-contain sm:h-16 sm:w-16"
                />
                <p className="mt-3 text-center text-xs font-bold uppercase leading-snug sm:text-sm">
                  Instore
                  <br />
                  Pickup
                </p>
              </button>

              <button
                type="button"
                aria-label="Select home delivery"
                onClick={() => handleDeliveryMethodSelect("delivery")}
                className="flex aspect-[0.82] w-full cursor-pointer flex-col items-center justify-center rounded-[20px] bg-white p-3 text-black shadow-[0_6px_12px_rgba(0,0,0,0.12)] transition-transform hover:scale-[1.02] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#3E206D] sm:p-4"
              >
                <Image
                  src={deliveryStore}
                  alt=""
                  width={100}
                  height={100}
                  className="h-14 w-14 object-contain sm:h-16 sm:w-16"
                />
                <p className="mt-3 text-center text-xs font-bold uppercase leading-snug sm:text-sm">
                  Delivery
                </p>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ───────── PAGE ───────── */}
      <div className="px-3 sm:px-4 md:px-8 lg:px-12 pt-0 pb-3 sm:pb-5">
        <CartStepper activeStep={1} className="!mt-3 sm:!mt-0" />

        {/* catalog notice (from the realtime refresh) */}
        {catalogNotice && (
          <div className="mb-4 flex items-start justify-between gap-3 rounded-lg border border-[#FFD9A0] bg-[#FFF8EB] px-4 py-3 text-sm text-[#7A4B00]">
            <span>{catalogNotice}</span>
            <button onClick={() => setCatalogNotice(null)} className="cursor-pointer">
              <X size={16} />
            </button>
          </div>
        )}

        <div className="flex flex-col items-start gap-6 lg:flex-row">
          {/* ═════════ LEFT COLUMN ═════════ */}
          <div className="w-full lg:w-2/3">
            <button
              type="button"
              onClick={handleAddMore}
              className="mb-3 inline-flex cursor-pointer items-center gap-1.5 text-[13px] font-medium text-[#FF6338] underline underline-offset-4 transition-colors hover:text-[#EB5530]"
            >
              <PlusCircle size={14} />
              Add More
            </button>

            {/* À la carte products */}
            {cartData.additionalItems.map((itemGroup: AdditionalItems) => (
              <section key={itemGroup.id} className="mb-8 md:mb-10">
                {sectionHeader(
                  "À la carte products",
                  itemGroup.Items.filter(isActiveItem).length,
                  "À la carte subtotal",
                  calculateItemGroupTotal(itemGroup),
                )}

                {/* select all + bulk delete (existing logic, kept) */}
                <div className="mb-3 flex items-center justify-between">
                  <label className="flex cursor-pointer items-center gap-2 text-[13px] text-[#6B7280]">
                    <input
                      type="checkbox"
                      className="h-4 w-4 cursor-pointer rounded border-gray-300 accent-[#1B1D21]"
                      checked={selectAll}
                      onChange={handleSelectAll}
                    />
                    Select All to Delete
                  </label>

                  {selectedProducts.size > 0 && (
                    <button
                      onClick={handleBulkDelete}
                      disabled={bulkDeleteLoading}
                      className="flex cursor-pointer items-center gap-2 text-[#FF3B5C] disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <Trash size={16} fill="currentColor" />
                      <span className="text-sm underline">Delete Selected Items</span>
                    </button>
                  )}
                </div>

                <div className="space-y-3 md:space-y-4">
                  {[...itemGroup.Items]
                    .sort((a, b) => byName(a.name, b.name))
                    .map(renderProductCard)}
                </div>
              </section>
            ))}

            {/* Packages */}
            {cartData.packages.length > 0 && (
              <section>
                {sectionHeader(
                  "Packages",
                  packageCount,
                  "Package subtotal",
                  dynamicSummary.packageTotal,
                )}
                <div className="space-y-3 md:space-y-4">
                  {groupedPackages.map(renderPackageCard)}
                </div>
              </section>
            )}
          </div>

          {/* ═════════ RIGHT COLUMN – ORDER SUMMARY ═════════ */}
          <div className="w-full lg:sticky lg:top-6 lg:w-1/3">
            <div className="rounded-2xl border border-[#E9E7F3] bg-white p-4 shadow-[0_8px_30px_rgba(30,20,70,0.06)] md:p-6">
              <div className="mb-5 flex items-center justify-between">
                <h2 className="text-[18px] font-semibold text-[#1B1D21] md:text-[22px]">
                  Order Summary
                </h2>
                <span className="rounded-full bg-[#F4F2FA] px-3 py-1 text-[12px] font-semibold text-[#4B5160]">
                  {pad2(dynamicSummary.totalItems)}{" "}
                  {dynamicSummary.totalItems === 1 ? "Item" : "Items"}
                </span>
              </div>

              <div className="space-y-2.5 text-[13px]">
                {dynamicSummary.productTotal > 0 && (
                  <>
                    <div className="flex justify-between gap-3 text-[#4B5160]">
                      <span>À la Carte Products (Without Discount)</span>
                      <span className="whitespace-nowrap font-medium">
                        Rs. {formatPrice(dynamicSummary.productTotal)}
                      </span>
                    </div>

                    {dynamicSummary.totalDiscount > 0 && (
                      <div className="flex justify-between gap-3 font-medium text-[#12806A]">
                        <span className="flex items-center gap-1">
                          À la Carte Discount <BadgeCheck size={14} />
                        </span>
                        <span className="whitespace-nowrap">
                          - Rs.{" "}
                          {formatPrice(Math.round(dynamicSummary.totalDiscount * 100) / 100)}
                        </span>
                      </div>
                    )}

                    <div className="flex justify-between gap-3 border-t border-[#EEEEF2] pt-2.5 text-[15px] font-medium text-[#1B1D21] md:text-[14px]">
                      <span>For À la Carte Products</span>
                      <span className="whitespace-nowrap font-semibold">
                        Rs.{" "}
                        {formatPrice(dynamicSummary.productTotal - dynamicSummary.totalDiscount)}
                      </span>
                    </div>
                  </>
                )}

                {dynamicSummary.packageTotal > 0 && (
                  <div className="flex justify-between gap-3 border-t border-[#EEEEF2] pt-2.5 text-[15px] font-medium text-[#1B1D21] md:text-[14px]">
                    <span>For Packages</span>
                    <span className="whitespace-nowrap font-semibold">
                      Rs. {formatPrice(dynamicSummary.packageTotal)}
                    </span>
                  </div>
                )}
              </div>

              {addonSavings > 0 && (
                <div className="mt-4 rounded-xl border border-[#CBF3E3] bg-[#E4FBF3] px-4 py-3 text-[#12806A]">
                  <p className="text-[13px] font-semibold">Congratulations!</p>
                  <p className="mt-0.5 text-[12px] leading-relaxed">
                    You&apos;ve saved Rs. {formatPrice(addonSavings)} compared to the average market price
                    by purchasing our Add-on Packages. Enjoy more value for less!
                  </p>
                </div>
              )}

              {/* coupon applied block (existing logic, kept) */}
              {cartData.cart?.isCoupon === 1 && (
                <div className="mt-4 rounded-lg border border-green-200 bg-green-50 p-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-green-800">Coupon Applied</p>
                      <p className="text-xs text-green-600">
                        You saved Rs.{" "}
                        {calculatedSummary?.totalDiscount?.toFixed(2) || "0.00"}
                      </p>
                    </div>
                    <button
                      disabled={couponLoading}
                      className="text-sm font-medium text-red-500 hover:text-red-700"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              )}

              {couponMessage && (
                <div
                  className={`mt-3 rounded p-2 text-sm ${couponMessage.type === "success"
                    ? "border border-green-200 bg-green-100 text-green-800"
                    : "border border-red-200 bg-red-100 text-red-800"
                    }`}
                >
                  {couponMessage.text}
                </div>
              )}

              {/* grand total */}
              <div className="mt-5 flex items-end justify-between border-t border-[#EEEEF2] pt-4">
                <p className="text-[18px] font-semibold text-[#1B1D21] md:text-[16px]">
                  Grand Total
                </p>
                <p className="text-[20px] font-bold leading-none text-[#1B1D21] md:text-[26px]">
                  Rs. {formatPrice(dynamicSummary.finalTotal)}
                </p>
              </div>

              {/* price difference notice */}
              <div className="mt-5 flex items-start gap-1.5 rounded-lg bg-[#FFF5E9] px-3 py-3 text-[12px] leading-relaxed text-[#31111D]">
                <FaInfoCircle className="mt-[3px] shrink-0 text-[12px]" />
                <p>
                  Please note that the total amount on the delivery date may differ
                  from the amount shown on the order date. If there is any price
                  difference, the final amount applicable on the delivery date will
                  be charged later.
                </p>
              </div>

              {/* checkout button */}
              <button
                onClick={handleCheckout}
                disabled={
                  checkoutLoading ||
                  isCartEmpty() ||
                  dynamicSummary.totalItems === 0 ||
                  hasInvalidPackage()
                }
                title={
                  hasInvalidPackage()
                    ? "Remove the invalid package before checking out"
                    : undefined
                }
                className="mt-5 flex w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#FF6338] py-3.5 font-semibold text-white shadow-[0_10px_24px_rgba(255,99,56,0.35)] transition hover:bg-[#EB5530] disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-[#FF6338]"
              >
                {checkoutLoading ? (
                  "Processing..."
                ) : (
                  <>
                    Proceed to Checkout <ArrowRight size={16} />
                  </>
                )}
              </button>
            </div>

            {/* savings box */}
            {dynamicSummary.savedAmount > 0 && (
              <div className="mt-4 flex items-start gap-3 rounded-2xl border border-[#CBF3E3] bg-[#E4FBF3] p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#12806A] text-white">
                  <Award size={18} />
                </span>
                <div>
                  <p className="text-[14px] font-semibold text-[#12806A]">Congratulations!</p>
                  <p className="text-[12.5px] leading-snug text-[#12806A]">
                    You saved{" "}
                    <span className="font-bold">
                      Rs. {formatPrice(dynamicSummary.savedAmount)}
                    </span>{" "}
                    compared to the average market price by shopping with Polygon.
                  </p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default Page;
