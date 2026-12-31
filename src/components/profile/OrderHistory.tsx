"use client";

import React, { useEffect, useState, useRef } from "react";
import { createPortal } from "react-dom";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import { useRouter } from "next/navigation";
import Select, { ActionMeta, SingleValue } from "react-select";
import Loader from "@/components/loader-spinner/Loader";
import { getOrderHistory, getOrderDetails, getOrderComplaint } from "@/services/retail-order-service";
import type { OrderComplaint } from "@/services/retail-order-service";
import { FaAngleDown, FaCommentDots, FaShoppingCart } from "react-icons/fa";
import { ArrowLeft, ArrowRight, CheckCircle2, Truck, Store } from "lucide-react";
import SuccessPopup from "@/components/toast-messages/success-message";
import {
  ReportComplaintModal,
  ViewComplaintModal,
  ComplaintReplyModal,
  COMPLAINT_STATUS,
} from "@/components/complaints/OrderComplaintModals";
import { cardTitleClass } from "@/components/profile/personal-details/shared";
import RecurringOrderDetailsComponent, {
  normalizeRecurringStatus,
  type RecurringOrderPreview,
} from "@/components/profile/RecurringOrderDetails";

// Define interfaces based on the API responses
interface DetailedItem {
  id: number;
  name: string;
  weight: string;
  price: string;
  quantity: string;
  unit: string;
  image?: string;
  amount?: string;
}

interface DetailedPackage {
  packageId: number;
  name: string;
  items: DetailedItem[];
  totalPrice: string;
  isAddon?: boolean;
}

interface PickupInfo {
  centerName: string;
  contact01: string;
  fullName?: string;
  buildingNumber: string;
  street: string;
  city: string;
  district: string;
  province: string;
  country: string;
  zipCode: string;
  title: string;
}

interface DeliveryInfo {
  buildingType: string;
  houseNo: string;
  street: string;
  city: string;
  buildingNo: string;
  buildingName: string;
  flatNo: string;
  floorNo: string;
}

interface OrderSummary {
  invoiceNo: string;
  orderId: string;
  scheduleDate: string;
  scheduleTime: string;
  deliveryType: string;
  total: string;
  orderPlaced: string;
  status: string;
  createdAt: Date;
  canComplain: number;
  complaintStatus: string | null;
  isFinalized: boolean;
}

interface DetailedOrder {
  orderId: string;
  invoiceNo: string;
  scheduleDate: string;
  scheduleTime: string;
  deliveryType: string;
  total: string;
  orderPlaced: string;
  status: string;
  fullName?: string;
  phonecode1?: string;
  phone1?: string;
  phonecode2?: string;
  phone2?: string;
  pickupInfo?: PickupInfo;
  deliveryInfo?: DeliveryInfo;
  familyPackItems?: DetailedPackage[];
  additionalItems?: DetailedItem[];
  discount?: string;
  deliveryFee?: number;
  displayDeliveryFee?: number;
  couponDiscount?: number;
  isFreeDeliveryCoupon?: boolean;
  serviceFee?: number;
  title: string;
  ordType?: string;
}

// Service fee applies only to Dash retail orders without packages
const SERVICE_FEE = 180;

function formatDateTime(
  dateTimeStr: string,
  type: "date" | "time" = "date",
): string {
  if (!dateTimeStr || dateTimeStr === "N/A") return "N/A";
  const date = new Date(dateTimeStr);
  if (isNaN(date.getTime())) {
    if (type === "time" && dateTimeStr.match(/^\d{2}:\d{2}:\d{2}$/)) {
      return dateTimeStr.slice(0, 5);
    }
    return "N/A";
  }
  if (type === "time") {
    return date.toLocaleString("en-US", {
      timeZone: "Asia/Colombo",
      timeStyle: "short",
    });
  }
  return date.toLocaleString("en-US", {
    timeZone: "Asia/Colombo",
    dateStyle: "medium",
  });
}

function formatQuantity(quantity: string | number, unit: string = ""): string {
  const numQty = typeof quantity === "string" ? parseFloat(quantity) : quantity;
  if (isNaN(numQty)) return `${quantity}${unit}`;
  const formattedQty =
    numQty % 1 === 0
      ? numQty.toString()
      : numQty.toFixed(2).replace(/\.?0+$/, "");
  return unit ? `${formattedQty}${unit}` : formattedQty;
}

const WEEK_DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];

const DAY_ALIASES: Record<string, string> = {
  mo: "Monday", mon: "Monday", monday: "Monday",
  tu: "Tuesday", tue: "Tuesday", tues: "Tuesday", tuesday: "Tuesday",
  we: "Wednesday", wed: "Wednesday", weds: "Wednesday", wednesday: "Wednesday",
  th: "Thursday", thu: "Thursday", thur: "Thursday", thurs: "Thursday", thursday: "Thursday",
  fr: "Friday", fri: "Friday", friday: "Friday",
  sa: "Saturday", sat: "Saturday", saturday: "Saturday",
  su: "Sunday", sun: "Sunday", sunday: "Sunday",
};

const ALLOWED_ORDER_STATUSES = [
  "ordered",
  "processing",
  "out for delivery",
  "collected",
  "ready to pickup",
  "picked up",
  "on the way",
  "delivered",
  "hold",
  "return",
  "return received",
  "cancelled",
];

// "Return" / "Return Received" orders
const isReturnStatus = (status: unknown): boolean =>
  ["return", "return received"].includes(
    String(status || "").trim().toLowerCase(),
  );

const getStatusClass = (status: string): string => {
  switch (status.toLowerCase()) {
    case "ordered":
      return "bg-[#ECFCCB] text-[#4D7C0F]";
    case "processing":
      return "bg-[#DBE8FF] text-[#2563EB]";
    case "out for delivery":
      return "bg-[#F3E3FF] text-[#8B2FC9]";
    case "collected":
      return "bg-[#FDF6B2] text-[#8A6D00]";
    case "ready to pickup":
      return "bg-[#CFF8FB] text-[#00818A]";
    case "picked up":
      return "bg-[#D8F8DF] text-[#15803D]";
    case "on the way":
      return "bg-[#FFEDD5] text-[#C2410C]";
    case "delivered":
      return "bg-[#D8F8DF] text-[#15803D]";
    case "hold":
      return "bg-[#FFEDD5] text-[#C2410C]";
    case "return":
    case "return received":
      return "bg-[#FFDCDA] text-[#DC2626]";
    case "one time":
      return "bg-[#DBEAFE] text-[#2563EB]";
    case "cancelled":
      return "bg-[#F2F2F2] text-[#454545]";
    default:
      return "bg-[#F3F4F6] text-[#4B5563]";
  }
};

const getDisplayStatus = (status: string): string => {
  if (status.toLowerCase() === "return received") return "Return";
  return status;
};

const isCancelled = (status: string): boolean =>
  status.toLowerCase() === "cancelled";

function formatAmount(amount: string | number, decimals: number = 2): string {
  if (amount === null || amount === undefined || amount === "N/A") {
    return "N/A";
  }
  let numValue: number;
  if (typeof amount === "string") {
    const cleanAmount = amount.replace(/Rs\.\s*/g, "").trim();
    numValue = parseFloat(cleanAmount);
  } else {
    numValue = amount;
  }
  if (isNaN(numValue)) {
    return "N/A";
  }
  return numValue.toLocaleString("en-US", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

function formatCurrency(amount: string | number, decimals: number = 2): string {
  const formatted = formatAmount(amount, decimals);
  return formatted === "N/A" ? "N/A" : `Rs. ${formatted}`;
}

function getPlanLabel(weeks?: number | null, packFee?: number | null): string {
  if (!weeks || weeks <= 0) return "";
  const months = Math.max(1, Math.round((weeks * 12) / 52));
  const label = `${months} ${months === 1 ? "Month" : "Months"}`;
  return packFee != null ? `${label} (${formatCurrency(packFee)})` : label;
}

const filterOptions = [
  { value: "this-week", label: "This Week" },
  { value: "last-week", label: "Last Week" },
  { value: "last-2-weeks", label: "Last 2 Weeks" },
  { value: "this-month", label: "Last Month" },
  { value: "last-3-months", label: "Last 3 Months" },
  // { value: "all", label: "All" },
];

/* ───────────── Shared UI classes ───────────── */
const pillBtn =
  "inline-flex h-8 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 text-[11px] lg:text-xs font-medium transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-60";
const outlineBtn = `${pillBtn} border border-[#D1D5DB] bg-white text-[#111827] hover:bg-[#F8F7FF] hover:border-[#C9C3EA]`;
const darkBtn = `${pillBtn} bg-[#111827] text-white hover:bg-black`;

export default function OrderHistory() {
  const router = useRouter();
  const token = useSelector((state: RootState) => state.auth.token);

  const [orders, setOrders] = useState<OrderSummary[]>([]);
  const [recurringOrders, setRecurringOrders] = useState<RecurringOrderPreview[]>([]);
  const [oneTimeCount, setOneTimeCount] = useState<number | null>(null);
  const [recurringCount, setRecurringCount] = useState<number | null>(null);
  const [fetching, setLoading] = useState(true);
  const [loadedKey, setLoadedKey] = useState("");
  const [filterLoading, setFilterLoading] = useState(false);
  const [filter, setFilter] = useState("this-week");
  const [activeTab, setActiveTab] = useState<"one-time" | "recurring">(
    "one-time",
  );
  const [selectedRecurringOrder, setSelectedRecurringOrder] =
    useState<RecurringOrderPreview | null>(null);
  const [selectedOrder, setSelectedOrder] = useState<DetailedOrder | null>(
    null,
  );
  const [isFetchingDetails, setIsFetchingDetails] = useState(false);

  // ── Pagination state ──
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [limit, setLimit] = useState(10);
  const [refreshKey, setRefreshKey] = useState(0);
  const requestKey = `${activeTab}|${filter}|${limit}|${refreshKey}`;
  const loading = fetching || (!!token && loadedKey !== requestKey);
  const sentinelRef = useRef<HTMLDivElement>(null);
  const detailDrawerRef = useRef<HTMLDivElement>(null);
  const user = useSelector((state: RootState) => state.auth.user);
  const homeUrl = user?.buyerType === "Wholesale" ? "/wholesale/home" : "/";
  const homeUrlRef = useRef(homeUrl);
  homeUrlRef.current = homeUrl;


  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("restore") !== "1") return;

    try {
      const raw = sessionStorage.getItem("orderHistoryRestoreView");
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed?.activeTab === "one-time" || parsed?.activeTab === "recurring") {
          setActiveTab(parsed.activeTab);
        }
        if (parsed?.filter) setFilter(parsed.filter);
        if (parsed?.selectedRecurringOrder) {
          setSelectedRecurringOrder(parsed.selectedRecurringOrder);
        }
      }
    } catch {
      // ignore invalid saved data
    }

    // Used once: clear it so the next visit starts on the One-Time list
    sessionStorage.removeItem("orderHistoryRestoreView");
    url.searchParams.delete("restore");
    url.searchParams.delete("tab");
    window.history.replaceState(null, "", url.toString());
  }, []);

  useEffect(() => {
    if (selectedRecurringOrder) {
      window.scrollTo({ top: 0, behavior: "auto" });
    }
  }, [selectedRecurringOrder]);

  useEffect(() => {
    if (detailDrawerRef.current) {
      detailDrawerRef.current.scrollTop = 0;
    }
  }, [selectedOrder, isFetchingDetails]);

  useEffect(() => {
    if (sessionStorage.getItem("blockBackOnOrderHistory") !== "1") return;

    // Keep an entry for Order History so Back can redirect to the landing page
    // instead of reopening the completed checkout.
    const currentState = history.state ?? {};
    if (currentState.orderHistoryBackGuard !== true) {
      history.pushState(
        { ...currentState, orderHistoryBackGuard: true },
        "",
        window.location.href,
      );
    }

    const onPop = () => {
      sessionStorage.removeItem("blockBackOnOrderHistory");
      router.replace(homeUrlRef.current);
    };

    window.addEventListener("popstate", onPop);

    return () => {
      window.removeEventListener("popstate", onPop);
    };
  }, [router]);

  // ── Detect mobile/desktop and set limit ──
  useEffect(() => {
    const update = () => setLimit(window.innerWidth < 640 ? 5 : 10);
    update();
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  }, []);


  const toAmount = (value: unknown): number => {
    if (typeof value === "number") return isNaN(value) ? 0 : value;
    const n = parseFloat(
      String(value ?? "")
        .replace(/Rs\.?/gi, "")
        .replace(/[^0-9.-]/g, ""),
    );
    return isNaN(n) ? 0 : n;
  };

  const getListTotal = (order: any): number => {
    const fullTotal = toAmount(order.fullTotal);
    // Returned orders: amount when it has a value, otherwise fullTotal
    if (isReturnStatus(order.processStatus)) {
      const paidAmount = toAmount(order.paidAmount);
      return paidAmount > 0 ? paidAmount : fullTotal;
    }
    const isDelivered =
      String(order.processStatus || "").trim().toLowerCase() === "delivered";
    if (
      !isDelivered ||
      order.curDlvrCharge == null ||
      order.deliveryCharge == null ||
      order.isFreeDeliveryCoupon ||
      order.hasFreeDeliveryCoupon
    ) {
      return fullTotal;
    }
    const oldFee = toAmount(order.deliveryCharge);
    const newFee = toAmount(order.curDlvrCharge);
    return fullTotal - oldFee + newFee;
  };

  // ── Normalize raw API rows → OrderSummary[] ──
  const normalizeOrders = (orderHistory: any[]): OrderSummary[] =>
    orderHistory
      .map((order: any) => ({
        orderId: order.orderId ? String(order.orderId) : "N/A",
        invoiceNo: order.invoiceNo ? String(order.invoiceNo) : "N/A",
        scheduleDate: order.scheduleDate
          ? formatDateTime(order.scheduleDate, "date")
          : "N/A",
        scheduleTime: order.scheduleTime || "N/A",
        deliveryType: order.delivaryMethod || "N/A",
        total: formatCurrency(getListTotal(order)),
        orderPlaced: order.createdAt
          ? formatDateTime(order.createdAt, "date")
          : "N/A",
        status: order.processStatus || "Pending",
        createdAt: new Date(order.createdAt || order.scheduleDate),
        canComplain: Number(order.canComplain) || 0,
        complaintStatus: order.complaintStatus
          ? String(order.complaintStatus).toLowerCase()
          : null,
        isFinalized:
          order.isFinalized === true ||
          order.isFinalized === 1 ||
          order.isFinalized === "1" ||
          String(order.isFinalized).toLowerCase() === "true",
      }))
      .filter((order) =>
        ALLOWED_ORDER_STATUSES.includes(order.status.toLowerCase())
      );



  const normalizeRecurringOrders = (orderHistory: any[]): RecurringOrderPreview[] =>
    orderHistory.map((order: any) => {
      return {
        id: String(order.orderId || order.invoiceNo || order.createdAt || "recurring-order"),
        title: getRecurringTitle(order),
        status: normalizeRecurringStatus(order.recurringStatus),
        schedule: getRecurringScheduleLabel(order),
        deliveryType: order.delivaryMethod || "Delivery",
        recentOrderId: String(order.invoiceNo || order.orderId || "N/A"),
        recentOrderStatus: order.processStatus || "Pending",
        scheduleDate: order.scheduleDate
          ? formatDateTime(order.scheduleDate, "date")
          : "N/A",
        total: formatCurrency(getListTotal(order)),
        orderPlaced: order.createdAt
          ? formatDateTime(order.createdAt, "date")
          : "N/A",
        scheduleTime: order.scheduleTime || "N/A",
        orderId: order.orderId ? String(order.orderId) : undefined,
        invoiceNo: order.invoiceNo ? String(order.invoiceNo) : undefined,
        processStatus: order.processStatus || "Pending",
        isFinalized: order.isFinalized === true || order.isFinalized === 1,
        ordType: order.ordType,
        plan:
          String(order.ordType || "").toLowerCase() === "subscription"
            ?
              getPlanLabel(order.validityPeriod, order.allPackPrice ?? order.packFee)
            : undefined,
        addon: order.addon
          ? {
            addonCount: Number(order.addon.addonCount || 0),
            addonFeeSum: Number(order.addon.addonFeeSum || 0),
          }
          : { addonCount: 0, addonFeeSum: 0 },
        recurringPackageNames: order.recurringPackageNames,
        packFee: order.packFee
      };
    });

  const extractTotalCount = (data: any): number | null => {
    const raw =
      data?.pagination?.total ??
      data?.pagination?.totalCount ??
      data?.pagination?.totalItems ??
      data?.pagination?.totalOrders ??
      data?.total;
    if (raw === null || raw === undefined || raw === "") return null;
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
  };

  const resolveOrderCount = async (
    firstPageData: any,
    scheduleType: "one-time" | "recurring",
    currentFilter: string,
  ): Promise<number> => {
    const serverTotal = extractTotalCount(firstPageData);
    if (serverTotal !== null) {
      return serverTotal;
    }

    const firstRows = Array.isArray(firstPageData?.orderHistory)
      ? firstPageData.orderHistory
      : [];
    const normalize = (rows: any[]) =>
      scheduleType === "one-time"
        ? normalizeOrders(rows)
        : normalizeRecurringOrders(rows);

    const hasMorePages = Boolean(firstPageData?.pagination?.hasMore);
    if (!hasMorePages) {
      return normalize(firstRows).length;
    }

    // Use a fixed page size independent of viewport (mobile 5 vs desktop 10)
    // so both views always compute the exact same count.
    const countLimit = 10;
    const seenIds = new Set<string>();
    let total = 0;
    let nextPage = 1;
    let more = true;
    const maxPages = 50;

    while (more && nextPage <= maxPages) {
      const pageData = await getOrderHistory(
        token,
        currentFilter,
        scheduleType,
        nextPage,
        countLimit,
      );
      const rows = Array.isArray(pageData?.orderHistory)
        ? pageData.orderHistory
        : [];
      const normalized = normalize(rows);
      for (const item of normalized) {
        const key =
          scheduleType === "one-time"
            ? (item as OrderSummary).orderId
            : (item as RecurringOrderPreview).id;
        if (!seenIds.has(key)) {
          seenIds.add(key);
          total += 1;
        }
      }
      more = Boolean(pageData?.pagination?.hasMore) && rows.length > 0;
      nextPage += 1;
    }

    return total;
  };

  // ── Reset + initial fetch whenever filter, limit, or activeTab changes ──
  useEffect(() => {
    if (!token) {
      setLoading(false);
      setOneTimeCount(null);
      setRecurringCount(null);
      return;
    }

    let cancelled = false;

    const fetchInitial = async () => {
      try {
        setLoading(true);
        setOrders([]);
        setRecurringOrders([]);
        setOneTimeCount(null);
        setRecurringCount(null);
        setPage(1);
        setHasMore(false);

        const [oneTimeData, recurringData] = await Promise.all([
          getOrderHistory(token, filter, "one-time", 1, limit),
          getOrderHistory(token, "all", "recurring", 1, limit),
        ]);

        if (cancelled) return;

        const oneTimeHistory = Array.isArray(oneTimeData?.orderHistory)
          ? oneTimeData.orderHistory
          : [];
        const recurringHistory = Array.isArray(recurringData?.orderHistory)
          ? recurringData.orderHistory
          : [];

        if (activeTab === "one-time") {
          setOrders(normalizeOrders(oneTimeHistory));
          setHasMore(oneTimeData?.pagination?.hasMore ?? false);
        } else {
          setRecurringOrders(normalizeRecurringOrders(recurringHistory));
          setHasMore(recurringData?.pagination?.hasMore ?? false);
        }
        setPage(2);

        const [resolvedOneTimeCount, resolvedRecurringCount] = await Promise.all([
          resolveOrderCount(oneTimeData, "one-time", filter),
          resolveOrderCount(recurringData, "recurring", "all"),
        ]);

        if (cancelled) return;
        setOneTimeCount(resolvedOneTimeCount);
        setRecurringCount(resolvedRecurringCount);
      } catch {
        if (!cancelled) {
          setOrders([]);
          setRecurringOrders([]);
        }
      } finally {
        if (!cancelled) {
          setLoadedKey(requestKey);
          setLoading(false);
        }
      }
    };

    fetchInitial();

    return () => {
      cancelled = true;
    };
  }, [token, filter, limit, activeTab, refreshKey]);

  // ── Load next page ──
  const loadMore = async () => {
    if (!token || isFetchingMore || !hasMore) return;
    try {
      setIsFetchingMore(true);
      const scheduleType = activeTab === "one-time" ? "one-time" : "recurring";
      const data = await getOrderHistory(
        token,
        activeTab === "recurring" ? "all" : filter,
        scheduleType,
        page,
        limit,
      );
      const orderHistory = data.orderHistory || [];

      if (Array.isArray(orderHistory)) {
        const nextHasMore = data.pagination?.hasMore ?? false;
        const serverTotal = extractTotalCount(data);

        if (activeTab === "one-time") {
          const newItems = normalizeOrders(orderHistory);
          setOrders((prev) => {
            const updated = [...prev, ...newItems];
            if (serverTotal !== null) {
              setOneTimeCount(serverTotal);
            } else if (!nextHasMore) {
              setOneTimeCount(updated.length);
            }
            return updated;
          });
        } else {
          const newItems = normalizeRecurringOrders(orderHistory);
          setRecurringOrders((prev) => {
            const updated = [...prev, ...newItems];
            if (serverTotal !== null) {
              setRecurringCount(serverTotal);
            } else if (!nextHasMore) {
              setRecurringCount(updated.length);
            }
            return updated;
          });
        }
        setHasMore(nextHasMore);
        setPage((p) => p + 1);
      }
    } catch {
      // silently ignore
    } finally {
      setIsFetchingMore(false);
    }
  };

  // ── IntersectionObserver: trigger loadMore when sentinel is visible ──
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !isFetchingMore) {
          loadMore();
        }
      },
      { threshold: 0.1 },
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [hasMore, isFetchingMore, page, activeTab, loading, filterLoading]);

  // ── Lock page scroll while the order drawer is open ──
  useEffect(() => {
    if (!(selectedOrder || isFetchingDetails)) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, [selectedOrder, isFetchingDetails]);

  // ── Fetch detailed order for modal ──
  const fetchDetailedOrder = async (orderId: string) => {
    if (!token) return;
    try {
      setIsFetchingDetails(true);
      setSelectedOrder(null);
      const {
        order: orderData,
        packages: packagesData,
        additionalItems: additionalItemsData,
      } = await getOrderDetails(token, orderId);

      if (orderData.status && orderData.order) {
        const apiOrder = orderData.order;
        const totalDiscount = parseFloat(apiOrder.discount || "0");

        const detailedOrder: DetailedOrder = {
          orderId: String(apiOrder.id) || "N/A",
          invoiceNo: String(apiOrder.invoiceNo) || "N/A",
          scheduleDate: apiOrder.scheduleDate
            ? formatDateTime(apiOrder.scheduleDate, "date")
            : "N/A",
          scheduleTime: apiOrder.sheduleTime || "N/A",
          deliveryType: apiOrder.delivaryMethod || "N/A",
          total: formatCurrency(apiOrder.fullTotal || 0, 2),
          orderPlaced: apiOrder.createdAt
            ? formatDateTime(apiOrder.createdAt, "date")
            : "N/A",
          status: apiOrder.processStatus || "Pending",
          fullName: apiOrder.fullName || "N/A",
          ordType: apiOrder.ordType || selectedRecurringOrder?.ordType || "",
          title: apiOrder.title || "N/A",
          phonecode1: apiOrder.phonecode1 || "",
          phone1: apiOrder.phone1 || "",
          phonecode2: apiOrder.phonecode2 || "",
          phone2: apiOrder.phone2 || "",
          pickupInfo:
            apiOrder.delivaryMethod?.toLowerCase() === "pickup" &&
              apiOrder.pickupInfo
              ? {
                centerName: apiOrder.pickupInfo.centerName || "N/A",
                contact01: apiOrder.pickupInfo.contact01 || "N/A",
                fullName: apiOrder.pickupInfo.fullName || "N/A",
                buildingNumber: apiOrder.pickupInfo.address?.street || "N/A",
                street: apiOrder.pickupInfo.address?.street || "N/A",
                city: apiOrder.pickupInfo.address?.city || "N/A",
                district: apiOrder.pickupInfo.address?.district || "N/A",
                province: apiOrder.pickupInfo.address?.province || "N/A",
                country: apiOrder.pickupInfo.address?.country || "N/A",
                zipCode: apiOrder.pickupInfo.address?.zipCode || "N/A",
                title: apiOrder.pickupInfo.title?.title || "N/A",
              }
              : undefined,
          deliveryInfo:
            apiOrder.delivaryMethod?.toLowerCase() === "delivery" &&
              apiOrder.deliveryInfo
              ? {
                buildingType: apiOrder.deliveryInfo.buildingType || "N/A",
                houseNo: apiOrder.deliveryInfo.houseNo || "N/A",
                street:
                  apiOrder.deliveryInfo.streetName ||
                  apiOrder.deliveryInfo.street ||
                  "N/A",
                city: apiOrder.deliveryInfo.city || "N/A",
                buildingNo: apiOrder.deliveryInfo.buildingNo || "N/A",
                buildingName: apiOrder.deliveryInfo.buildingName || "N/A",
                flatNo: apiOrder.deliveryInfo.flatNo || "N/A",
                floorNo: apiOrder.deliveryInfo.floorNo || "N/A",
              }
              : undefined,
          familyPackItems:
            packagesData.status && packagesData.data
              ? packagesData.data.map((pack: any, index: number) => ({
                packageId: `${pack.packageId}_${index}`,
                name: pack.displayName || "Family Pack",
                isAddon: Boolean(pack.isAddon),
                items:
                  pack.products?.map((item: any) => ({
                    id: item.id || 0,
                    name: item.typeName || "Unknown",
                    weight: item.weight || "1 kg",
                    price: formatCurrency(parseFloat(item.price || "0"), 2),
                    quantity: String(item.qty || 1),
                  })) || [],
                totalPrice: formatCurrency(pack.productPrice || 0, 2),
              }))
              : [],
          additionalItems:
            additionalItemsData.status && additionalItemsData.data
              ? additionalItemsData.data.map((item: any) => ({
                id: item.id || 0,
                name: item.displayName || "Unknown",
                quantity: String(item.qty || 1),
                unit: item.unit || "kg",
                weight: `${item.qty || "1"} ${item.unit || "kg"}`,
                price: formatCurrency(parseFloat(item.price || "0"), 2),
                image: item.image || undefined,
                amount: formatCurrency(parseFloat(item.price || "0"), 2),
              }))
              : [],
          discount: formatCurrency(
            totalDiscount > 0 ? ` ${totalDiscount.toFixed(2)}` : " 0.00",
          ),
          deliveryFee: parseFloat(apiOrder.deliveryCharge || "0") || 0,
          displayDeliveryFee:
            parseFloat(
              // Delivered and returned orders use the charge recorded during delivery
              (String(apiOrder.processStatus || "").trim().toLowerCase() === "delivered" ||
                isReturnStatus(apiOrder.processStatus)) &&
                apiOrder.curDlvrCharge != null
                ? apiOrder.curDlvrCharge
                : apiOrder.deliveryCharge || "0",
            ) || 0,
          couponDiscount: parseFloat(apiOrder.couponDiscount || "0") || 0,
          isFreeDeliveryCoupon:
            !!(apiOrder.isFreeDeliveryCoupon ?? apiOrder.hasFreeDeliveryCoupon) ||
            ["free delivery", "free delivary"].includes(
              String(apiOrder.couponType || "").trim().toLowerCase(),
            ),
          serviceFee:
            Number(apiOrder.isPackage) === 0 &&
              String(apiOrder.orderApp || "").trim().toLowerCase() === "dash" &&
              String(apiOrder.buyerType || "").trim().toLowerCase() === "retail"
              ? SERVICE_FEE
              : 0,
        };

        setSelectedOrder(detailedOrder);
      }
    } catch {
      setSelectedOrder(null);
    } finally {
      setIsFetchingDetails(false);
    }
  };

  const handleFilterChange = (
    newValue: SingleValue<{ value: string; label: string }>,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    actionMeta: ActionMeta<{ value: string; label: string }>,
  ): void => {
    if (newValue) {
      setFilterLoading(true);
      setTimeout(() => {
        setFilter(newValue.value);
        setFilterLoading(false);
      }, 300);
    }
  };

  const [reportOrder, setReportOrder] = useState<OrderSummary | null>(null);
  const [complaintView, setComplaintView] = useState<{
    type: "view" | "reply";
    loading: boolean;
    data: OrderComplaint | null;
    error: string | null;
  } | null>(null);
  const [showComplaintSuccess, setShowComplaintSuccess] = useState(false);

  const openComplaint = async (order: OrderSummary, type: "view" | "reply") => {
    if (!token) return;
    setComplaintView({ type, loading: true, data: null, error: null });
    try {
      const data = await getOrderComplaint(token, order.orderId);
      setComplaintView({ type, loading: false, data, error: null });
    } catch (err: any) {
      setComplaintView({
        type,
        loading: false,
        data: null,
        error: err.message || "Failed to load complaint.",
      });
    }
  };

  const handleComplaintSubmitted = () => {
    if (reportOrder) {
      const id = reportOrder.orderId;
      // Flip the button to "Complaint Under Review" without refetching the list
      setOrders((prev) =>
        prev.map((o) => (o.orderId === id ? { ...o, complaintStatus: COMPLAINT_STATUS.OPENED } : o)),
      );
    }
    setReportOrder(null);
    setShowComplaintSuccess(true);
  };

  const handleViewInvoice = (
    order: Pick<OrderSummary, "orderId" | "invoiceNo" | "status" | "isFinalized">,
  ) => {
    try {
      sessionStorage.setItem(
        "orderHistoryRestoreView",
        JSON.stringify({ activeTab, filter, selectedRecurringOrder }),
      );
      const url = new URL(window.location.href);
      url.searchParams.set("tab", "orderHistory");
      url.searchParams.set("restore", "1");
      window.history.replaceState(null, "", url.toString());
    } catch {
      // ignore storage errors
    }
    if (order.isFinalized) {
      router.push(
        `/history/post-invoice?orderId=${order.orderId}` +
        `&invoiceNo=${encodeURIComponent(order.invoiceNo)}` +
        `&status=${encodeURIComponent(order.status)}`,
      );
    } else {
      router.push(`/history/invoice?orderId=${order.orderId}`);
    }
  };

  const renderComplaintButton = (order: OrderSummary) => {
    if (order.complaintStatus === COMPLAINT_STATUS.CLOSED) {
      return (
        <button onClick={() => openComplaint(order, "reply")} className={darkBtn}>
          <FaCommentDots className="text-[#FF6232]" /> View Complaint Reply
        </button>
      );
    }
    if (order.complaintStatus === COMPLAINT_STATUS.OPENED) {
      return (
        <button onClick={() => openComplaint(order, "view")} className={darkBtn}>
          Complaint Under Review
        </button>
      );
    }
    if (!order.complaintStatus && order.canComplain === 1) {
      return (
        <button onClick={() => setReportOrder(order)} className={darkBtn}>
          Report an Issue
        </button>
      );
    }
    return null;
  };

  const renderDeliveryType = (deliveryType: string) => {
    const isPickup = deliveryType.toLowerCase() === "pickup";
    return (
      <span className="inline-flex items-center gap-1.5 text-[#111827]">
        {isPickup ? (
          <Store size={14} className="text-[#FF6338]" />
        ) : (
          <Truck size={14} className="text-[#FF6338]" />
        )}
        {deliveryType}
      </span>
    );
  };

  if (selectedRecurringOrder) {
    return (
      <>
        <RecurringOrderDetailsComponent
          order={selectedRecurringOrder}
          orders={recurringOrders}
          token={token}
          onViewOrder={fetchDetailedOrder}
          onViewInvoice={(scheduledOrder) =>
            handleViewInvoice({
              orderId: scheduledOrder.orderId || scheduledOrder.id,
              invoiceNo: scheduledOrder.invoiceNo || scheduledOrder.recentOrderId,
              status: scheduledOrder.processStatus || scheduledOrder.recentOrderStatus,
              isFinalized: scheduledOrder.isFinalized || false,
            })
          }
          onCancelSubscription={(updatedOrder) => {
            setRecurringOrders((prev) =>
              prev.map((item) =>
                item.id === updatedOrder.id
                  ? { ...item, status: updatedOrder.status }
                  : item,
              ),
            );
            setSelectedRecurringOrder(updatedOrder);
          }}
          onBack={() => {
            sessionStorage.removeItem("orderHistoryRestoreView");
            setSelectedRecurringOrder(null);
            setRefreshKey((k) => k + 1);
          }}
        />
        {(selectedOrder || isFetchingDetails) &&
          typeof document !== "undefined" &&
          createPortal(
            <div className="fixed inset-0 z-[1000] flex justify-end bg-black/50">
              <div
                ref={detailDrawerRef}
                className="relative h-full w-full max-w-4xl overflow-y-auto bg-white shadow-2xl animate-slideInRight sm:rounded-l-[20px]"
              >
                <Loader isVisible={isFetchingDetails} />
                {selectedOrder && !isFetchingDetails && (
                  <OrderDetailView
                    order={selectedOrder}
                    onClose={() => setSelectedOrder(null)}
                  />
                )}
              </div>
            </div>,
            document.body,
          )}
      </>
    );
  }

  return (
    <div className="relative bg-white p-4 sm:p-6">
      <Loader isVisible={loading} />

      {/* Header */}
      <div>
        <h2 className={cardTitleClass}>Order History</h2>

        {/* Price notice */}
        <div className="mt-4 rounded-[22px] bg-[#FEFBE8] px-4 py-2 text-[13px] leading-[1.55] text-[#111827] sm:px-[18px] sm:py-2">
          <p>Please Note:</p>
          <ol className="mt-0.5 list-decimal space-y-0.5 pl-6">
            <li>
              The à la carte prices may vary depending on the day. Therefore, the
              total amount confirmed on the order date may differ from the
              applicable prices on the delivery date.
            </li>
            <li>
              For delivery orders where a free delivery promotion is not applied,
              any increase or decrease in delivery charges will be adjusted and
              applied based on the delivery fee applicable on the delivery date.
            </li>
          </ol>
        </div>

        {/* Order type tabs */}
        <div className="mt-7 grid w-full grid-cols-2 items-stretch rounded-full bg-[#F8F7FF] p-1 sm:inline-flex sm:h-11 sm:w-auto sm:items-center">
          <button
            type="button"
            onClick={() => setActiveTab("one-time")}
            className={`inline-flex min-h-9 cursor-pointer items-center justify-center rounded-full px-2.5 py-1.5 text-center text-[11px] font-semibold leading-[1.15] transition-colors sm:h-9 sm:min-h-0 sm:whitespace-nowrap sm:px-5 sm:py-2 sm:text-sm sm:leading-none ${activeTab === "one-time"
              ? "bg-[#FF6232] text-white shadow-sm"
              : "text-[#4B5872] hover:bg-white"
              }`}
          >
            One-Time Orders
            {activeTab === "one-time" &&
              !loading &&
              !filterLoading &&
              oneTimeCount !== null
              ? ` (${oneTimeCount})`
              : ""}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("recurring")}
            className={`inline-flex min-h-9 cursor-pointer items-center justify-center rounded-full px-2.5 py-1.5 text-center text-[11px] font-semibold leading-[1.15] transition-colors sm:h-9 sm:min-h-0 sm:whitespace-nowrap sm:px-5 sm:py-2 sm:text-sm sm:leading-none ${activeTab === "recurring"
              ? "bg-[#FF6232] text-white shadow-sm"
              : "text-[#4B5872] hover:bg-white"
              }`}
          >
            Recurring Orders
            {activeTab === "recurring" &&
              !loading &&
              !filterLoading &&
              recurringCount !== null
              ? ` (${recurringCount})`
              : ""}
          </button>
        </div>

        {/* Date filters apply only to one-time orders. Recurring orders show the full schedule. */}
        {activeTab === "one-time" && (
          <div className="relative mt-4 w-[136px] sm:w-[156px]">
            <Select
              instanceId="order-history-filter"
              options={filterOptions}
              value={filterOptions.find((option) => option.value === filter)}
              onChange={handleFilterChange}
              isSearchable={false}
              className="text-xs lg:text-sm"
              styles={{
                control: (base, { isFocused }) => ({
                  ...base,
                  border: `1px solid ${isFocused ? "#FF6232" : "#DCD8F5"}`,
                  borderRadius: "9999px",
                  minHeight: "36px",
                  height: "36px",
                  backgroundColor: "white",
                  cursor: "pointer",
                  paddingLeft: "8px",
                  paddingRight: "12px",
                  boxShadow: "none",
                  alignItems: "center",
                  ":hover": { borderColor: "#FF6232" },
                }),
                valueContainer: (base) => ({
                  ...base,
                  padding: "0 4px",
                }),
                dropdownIndicator: (base) => ({
                  ...base,
                  padding: "0 2px",
                }),
                option: (base, { isFocused, isSelected }) => ({
                  ...base,
                  cursor: "pointer",
                  backgroundColor: isFocused ? "#FFF4F0" : "white",
                  color: isSelected ? "#FF6232" : "#111827",
                  fontWeight: isSelected ? 600 : 400,
                  padding: "8px 14px",
                }),
                menu: (base) => ({
                  ...base,
                  marginTop: "6px",
                  borderRadius: "12px",
                  overflow: "hidden",
                  border: "1px solid #E4E1F5",
                  boxShadow: "0 8px 24px rgba(17,24,39,0.10)",
                  zIndex: 30,
                }),
                singleValue: (base) => ({ ...base, color: "#111827" }),
              }}
              components={{
                DropdownIndicator: () => (
                  <FaAngleDown className="text-[#111827] text-xs" />
                ),
                IndicatorSeparator: () => null,
              }}
            />
          </div>
        )}
      </div>

      {activeTab === "recurring" ? loading ? null : filterLoading ? (
        <div className="flex h-[40vh] flex-col items-center justify-center text-center">
          <Loader isVisible={true} />
        </div>
      ) : recurringOrders.length > 0 ? (
        <>
          <RecurringOrdersList
            orders={recurringOrders}
            onViewAll={setSelectedRecurringOrder}
          />
          <div ref={sentinelRef} className="h-4" />
          {isFetchingMore && (
            <div className="flex justify-center py-4">
              <Loader isVisible={true} />
            </div>
          )}
          {!hasMore && recurringOrders.length > 0 && !loading && (
            <p className="py-4 text-center text-sm italic text-[#9CA3AF]">
              — You&apos;ve reached the end —
            </p>
          )}
        </>
      ) : (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <div className="relative">
            <span className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#FF6232] bg-[#FFF4F0] md:h-20 md:w-20">
              <FaShoppingCart className="text-[22px] text-[#FF6232] md:text-[30px]" />
            </span>
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FF6232] px-1 text-[10px] font-semibold text-white md:h-6 md:min-w-6 md:px-1.5 md:text-[11px]">
              0
            </span>
          </div>
          <p className="mt-4 text-sm font-medium text-[#111827]">
            --No orders available here--
          </p>
          <button
            type="button"
            onClick={() => router.push(homeUrl)}
            className="mt-4 inline-flex h-[40px] items-center gap-2 rounded-full bg-[#FF6232] px-6 text-sm font-medium text-white shadow-[0_6px_16px_rgba(255,98,50,0.28)] transition-colors hover:bg-[#F0521F] cursor-pointer"
          >
            Start Shopping <ArrowRight size={16} />
          </button>
        </div>
      ) : loading ? null : filterLoading ? (
        <div className="flex flex-col items-center justify-center h-[40vh] text-center">
          <Loader isVisible={true} />
        </div>
      ) : orders.length > 0 ? (
        <div className="mt-4 space-y-3 sm:space-y-4">
          {orders.map((order) => (
            <div
              key={order.orderId}
              className="rounded-[16px] border border-[#E4E1F5] bg-white px-4 py-4 sm:px-5 shadow-[0_4px_14px_rgba(62,32,109,0.04)]"
            >
              {/* Top row */}
              <div className="flex items-start justify-between gap-3">
                <div className="grid grid-cols-2 gap-x-6 gap-y-3 sm:flex sm:gap-x-10">
                  <div>
                    <p className="text-[10px] lg:text-[11px] font-medium text-[#111827]">
                      Scheduled Date
                    </p>
                    <p className="text-xs lg:text-sm font-bold text-[#111827]">
                      {order.scheduleDate}
                    </p>
                  </div>
                  <div>
                    <p className="text-[10px] lg:text-[11px] font-medium text-[#111827]">
                      Total
                    </p>
                    <p className="text-xs lg:text-sm font-bold text-[#111827]">
                      {order.total}
                    </p>
                  </div>
                  <div className="col-span-2 sm:col-span-1">
                    <p className="text-[10px] lg:text-[11px] font-medium text-[#111827]">
                      Order ID
                    </p>
                    <p className="text-xs lg:text-sm text-[#111827]">
                      #{order.invoiceNo}
                    </p>
                  </div>
                </div>
                <span
                  className={`shrink-0 whitespace-nowrap rounded-full px-3 py-1 text-[10px] lg:text-[11px] font-medium ${getStatusClass(order.status)}`}
                >
                  {getDisplayStatus(order.status)}
                </span>
              </div>

              <div className="my-3 border-t border-[#ECEAF7]" />

              {/* Bottom row */}
              <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                <div className="flex flex-wrap items-center gap-x-6 gap-y-1.5 text-[11px] lg:text-xs text-[#4B5563]">
                  <span>
                    Order Placed:{" "}
                    <span className="font-semibold text-[#111827]">
                      {order.orderPlaced}
                    </span>
                  </span>
                  <span>
                    Scheduled Time:{" "}
                    <span className="font-semibold text-[#111827]">
                      {order.scheduleTime}
                    </span>
                  </span>
                  {renderDeliveryType(order.deliveryType)}
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start lg:justify-end">
                  {renderComplaintButton(order)}
                  <button
                    onClick={() => fetchDetailedOrder(order.orderId)}
                    className={outlineBtn}
                    disabled={isFetchingDetails}
                  >
                    View Order
                  </button>
                  {!isCancelled(order.status) && (
                    <button
                      onClick={() => handleViewInvoice(order)}
                      className={outlineBtn}
                      disabled={isFetchingDetails}
                    >
                      View Invoice
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}

          {/* ── Sentinel div: IntersectionObserver watches this ── */}
          <div ref={sentinelRef} className="h-4" />

          {/* ── Spinner while loading more ── */}
          {isFetchingMore && (
            <div className="flex justify-center py-4">
              <Loader isVisible={true} />
            </div>
          )}

          {/* ── End of list message ── */}
          {!hasMore && orders.length > 0 && !loading && (
            <p className="text-center text-sm text-[#9CA3AF] py-4 italic">
              — You&apos;ve reached the end —
            </p>
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-10 text-center">
          <div className="relative">
            <span className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#FF6232] bg-[#FFF4F0] md:h-20 md:w-20">
              <FaShoppingCart className="text-[22px] text-[#FF6232] md:text-[30px]" />
            </span>
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#FF6232] px-1 text-[10px] font-semibold text-white md:h-6 md:min-w-6 md:px-1.5 md:text-[11px]">
              0
            </span>
          </div>
          <p className="mt-4 text-sm font-medium text-[#111827]">
            --No orders available here--
          </p>
          <button
            type="button"
            onClick={() => router.push(homeUrl)}
            className="mt-4 inline-flex h-[40px] items-center gap-2 rounded-full bg-[#FF6232] px-6 text-sm font-medium text-white shadow-[0_6px_16px_rgba(255,98,50,0.28)] transition-colors hover:bg-[#F0521F] cursor-pointer"
          >
            Start Shopping <ArrowRight size={16} />
          </button>
        </div>
      )}

      {/* Order details drawer */}
      {(selectedOrder || isFetchingDetails) &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[1000] flex justify-end bg-black/50">
            <div
              ref={detailDrawerRef}
              className="relative h-full w-full max-w-4xl overflow-y-auto bg-white shadow-2xl animate-slideInRight sm:rounded-l-[20px]"
            >
              <Loader isVisible={isFetchingDetails} />
              {selectedOrder && !isFetchingDetails && (
                <OrderDetailView
                  order={selectedOrder}
                  onClose={() => setSelectedOrder(null)}
                />
              )}
            </div>
          </div>,
          document.body,
        )}

      <ReportComplaintModal
        isOpen={!!reportOrder}
        invoiceNo={reportOrder?.invoiceNo ?? ""}
        onClose={() => setReportOrder(null)}
        onSubmitted={handleComplaintSubmitted}
      />
      <ViewComplaintModal
        isOpen={complaintView?.type === "view"}
        loading={!!complaintView?.loading}
        complaint={complaintView?.data ?? null}
        error={complaintView?.error ?? null}
        onClose={() => setComplaintView(null)}
      />
      <ComplaintReplyModal
        isOpen={complaintView?.type === "reply"}
        loading={!!complaintView?.loading}
        complaint={complaintView?.data ?? null}
        error={complaintView?.error ?? null}
        onClose={() => setComplaintView(null)}
      />
      <SuccessPopup
        isVisible={showComplaintSuccess}
        onClose={() => setShowComplaintSuccess(false)}
        title="Complaint Submitted"
        description="Your complaint has been sent. We'll get back to you soon."
        duration={3000}
      />
    </div>
  );
}

/* ───────────── Order detail drawer (delivery + pickup) ───────────── */

function getRecurringStatusClass(status: string): string {
  switch (status.trim().toLowerCase()) {
    case "active":
      return "bg-[#D7F99B] text-[#356300]";
    case "finished":
      return "bg-[#147D64] text-white";
    case "paused":
      return "bg-[#D1ECFF] text-[#002B80]";
    case "cancelled":
    case "canceled":
      return "bg-[#FFD6D4] text-[#9B1111]";
    default:
      return "bg-[#E5E7EB] text-[#4B5563]";
  }
}

// Reads the selected days from whichever field the API sends (array, JSON string, or "Mon, Thu")
function parseScheduleDays(order: any): string[] {
  let raw =
    order.selectedDays ?? order.scheduleDays ?? order.weekDays ??
    order.recurringDays ?? order.days ?? order.scheduleDay;
  if (raw == null || raw === "") return [];

  if (typeof raw === "string") {
    try {
      const parsed = JSON.parse(raw);
      raw = Array.isArray(parsed) ? parsed : raw;
    } catch { /* plain string */ }
  }
  const list: string[] = Array.isArray(raw)
    ? raw.map(String)
    : String(raw).split(/[,&/|]+|\band\b/i);

  const days = list
    .map((d) => DAY_ALIASES[d.trim().toLowerCase()])
    .filter(Boolean);

  return Array.from(new Set(days)); // dedupe, keep the API's order
}

function getPackageNames(order: any): string {
  return String(order.recurringPackageNames || "").trim();
}

function getWeekdayFromDate(value: any): string | null {
  if (!value) return null;
  const date = new Date(value);
  if (isNaN(date.getTime())) return null;
  return date.toLocaleDateString("en-US", {
    timeZone: "Asia/Colombo",
    weekday: "long",
  });
}

function getRecurringTitle(order: any): string {
  // ordType: "Subscription" → "... Subscription", "Regular" → "... Recurring Order"
  const ordType = String(order.ordType || "").trim().toLowerCase();
  const isSubscription = ordType === "subscription";
  const isRegular = ordType === "regular";
  const suffix = isSubscription ? "Subscription" : "Recurring Order";

  const type = String(order.scheduleType || "").toLowerCase();
  const days = parseScheduleDays(order);
  const frequencyPrefix = /twice/.test(type)
    ? "Twice a Week"
    : /once/.test(type)
      ? "Once a Week"
      : days.length === 2
        ? "Twice a Week"
        : days.length === 1
          ? "Once a Week"
          : "";

  if (isRegular) {
    return frequencyPrefix ? `${frequencyPrefix} ${suffix}` : suffix;
  }

  const packageNames = getPackageNames(order);
  if (packageNames) return `${packageNames} ${suffix}`;

  return frequencyPrefix ? `${frequencyPrefix} ${suffix}` : suffix;
}

function getRecurringScheduleLabel(order: any): string {
  const days = parseScheduleDays(order);
  if (days.length > 0) return `Every ${days.join(" & ")}`;

  // Package subscription without selectedDays → weekday of the schedule date
  if (getPackageNames(order)) {
    const weekday = getWeekdayFromDate(order.scheduleDate);
    if (weekday) return `Every ${weekday}`;
  }
  return order.scheduleType || "Recurring Schedule";
}

function RecurringOrdersList({
  orders,
  onViewAll,
}: {
  orders: RecurringOrderPreview[];
  onViewAll: (order: RecurringOrderPreview) => void;
}) {
  return (
    <div className="mt-5 space-y-4 sm:space-y-[18px]">
      {orders.map((order) => (
        <article
          key={order.id}
          className="rounded-[18px] border border-[#DCD8F5] bg-white p-4 sm:p-[18px]"
        >
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="w-full text-sm font-semibold text-[#1F2937] sm:mr-1 sm:w-auto sm:text-[14px]">
              {order.title}
            </h3>
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-[10px] font-semibold ${getRecurringStatusClass(order.status)}`}
            >
              <span className="h-1.5 w-1.5 rounded-full bg-current" />
              {order.status}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFEAE4] px-3 py-1 text-[10px] font-semibold text-[#7A2210]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#FF6232]" />
              {order.schedule}
            </span>
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FFEAE4] px-3 py-1 text-[10px] font-semibold text-[#4E423F]">
              <Truck size={11} className="text-[#FF6232]" />
              {order.deliveryType}
            </span>
          </div>

          {order.plan && (
            <>
              <p className="mt-2 text-[11px] text-[#536078] lg:text-xs">
                {order.plan}
              </p>
              <p className="mt-2 text-[10px] text-[#C8420E] lg:text-xs">
                {order.recurringPackageNames} (Rs.
                {Number(order.packFee).toLocaleString('en-LK', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
                ) + {order.addon.addonCount}{" "}
                {order.addon.addonCount === 1 ? "Add-on" : "Add-ons"} (Rs.
                {Number(order.addon.addonFeeSum).toLocaleString('en-LK', {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
                )
              </p>
            </>
          )}

          <div className="mt-3 flex flex-col gap-3 rounded-2xl bg-[#F9F9FE] px-4 py-3 text-[11px] text-[#5D6678] sm:flex-row sm:items-center sm:justify-between sm:rounded-full sm:px-4 sm:py-2.5">
            <div className="flex items-center gap-2">
              <CheckCircle2 size={15} className="shrink-0 text-[#009B83]" />
              <span>
                <strong className="font-semibold text-[#1F2937]">Recent Order:</strong>{" "}
                Last Order: #{order.recentOrderId} •{" "}
                <span className="font-semibold text-[#585F6B]">
                  {order.recentOrderStatus}
                </span>
              </span>
            </div>
            <button
              type="button"
              onClick={() => onViewAll(order)}
              className="inline-flex h-8 cursor-pointer items-center justify-center gap-2 self-center rounded-full bg-[#FF6232] px-4 text-xs font-medium text-white transition-colors hover:bg-[#F0521F] sm:self-auto"
            >
              View Orders <ArrowRight size={14} />
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}

const InfoLabel = ({ children }: { children: React.ReactNode }) => (
  <p className="text-xs text-[#6B7280] mb-1">{children}</p>
);

function OrderDetailView({
  order,
  onClose,
}: {
  order: DetailedOrder;
  onClose: () => void;
}) {
  const isPickup = order.deliveryType.toLowerCase() === "pickup";


  const isSubscription =
    String(order.ordType || "").trim().toLowerCase() === "subscription";
  const hasPackages =
    order.familyPackItems?.some((pack) => pack.items.length > 0) ?? false;
  const hasAlaCarteItems = (order.additionalItems?.length ?? 0) > 0;

  const familyPackTotalNum =
    order.familyPackItems?.reduce(
      (sum, pack) =>
        sum +
        parseFloat(
          pack.totalPrice.replace("Rs. ", "").replace(/,/g, "") || "0",
        ),
      0,
    ) || 0;

  const additionalItemsTotalNum =
    order.additionalItems?.reduce((sum, item) => {
      const itemAmount = parseFloat(
        item.amount?.replace("Rs. ", "").replace(/,/g, "") || "0",
      );
      return sum + itemAmount;
    }, 0) || 0;

  const additionalItemsTotal = formatAmount(additionalItemsTotalNum, 2);
  const totalPrice = formatAmount(
    familyPackTotalNum + additionalItemsTotalNum,
    2,
  );

  const deliveryFeeNum = order.isFreeDeliveryCoupon
    ? 0
    : order.displayDeliveryFee ?? order.deliveryFee ?? 0;
  const couponDiscountNum = order.couponDiscount || 0;
  const serviceFeeNum = order.serviceFee || 0;
  const grandTotal = formatAmount(
    familyPackTotalNum +
    additionalItemsTotalNum +
    deliveryFeeNum +
    serviceFeeNum -
    couponDiscountNum,
    2,
  );

  const phones = `${order.phone1 ? `${order.phonecode1 || ""} ${order.phone1}` : ""}${order.phone2 ? `, ${order.phonecode2 || ""} ${order.phone2}` : ""
    }`;

  const addressLine = (label: string, value: string | undefined, fallback = "--") => (
    <p>
      {label} : {value || fallback}
      {","}
    </p>
  );

  return (
    <div className="w-full">
      {/* Header */}
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-[#E5E7EB] bg-white px-4 py-4 sm:px-6">
        <button
          type="button"
          onClick={onClose}
          className="flex min-w-0 items-center gap-3 text-left cursor-pointer"
          aria-label="Close order details"
        >
          <ArrowLeft size={20} className="shrink-0 text-[#111827]" />
          <span className="truncate text-base sm:text-lg font-semibold text-[#111827]">
            Order ID : #{order.invoiceNo}
          </span>
        </button>
        <span
          className={`shrink-0 whitespace-nowrap rounded-full px-4 py-1 text-xs sm:text-sm font-medium ${getStatusClass(order.status)}`}
        >
          {getDisplayStatus(order.status)}
        </span>
      </div>

      {/* Summary row */}
      <div className="grid grid-cols-2 gap-4 border-b border-[#E5E7EB] px-4 py-5 sm:grid-cols-4 sm:px-6">
        <div>
          <InfoLabel>Order Placed :</InfoLabel>
          <p className="text-sm font-semibold text-[#111827]">{order.orderPlaced || "N/A"}</p>
        </div>
        <div>
          <InfoLabel>Scheduled Date :</InfoLabel>
          <p className="text-sm font-semibold text-[#111827]">{order.scheduleDate || "N/A"}</p>
        </div>
        <div>
          <InfoLabel>Scheduled Time :</InfoLabel>
          <p className="text-sm font-semibold text-[#111827]">{order.scheduleTime || "N/A"}</p>
        </div>
        <div>
          <InfoLabel>Delivery / Pickup :</InfoLabel>
          <p className="text-sm font-semibold text-[#111827]">{order.deliveryType || "N/A"}</p>
        </div>
      </div>

      <div className="px-4 py-5 sm:px-6">
        {/* Delivery / Pickup information */}
        <h3 className="text-base sm:text-lg font-medium text-[#111827] mb-3">
          {isPickup ? "Pickup Information" : "Delivery Information"}
        </h3>

        <div className="grid grid-cols-1 gap-5 text-sm sm:grid-cols-2">
          {isPickup ? (
            <div>
              <InfoLabel>Pickup Centre :</InfoLabel>
              <p className="font-semibold text-[#111827] mb-1">
                {order.pickupInfo?.centerName || "N/A"}
              </p>
              <div className="space-y-0.5 text-[13px] text-[#111827]">
                <p>City : {order.pickupInfo?.city || "N/A"},</p>
                <p>District : {order.pickupInfo?.district || "N/A"},</p>
                <p>Province : {order.pickupInfo?.province || "N/A"}</p>
              </div>
            </div>
          ) : (
            <div>
              <InfoLabel>Address :</InfoLabel>
              <p className="font-semibold text-[#111827] mb-1">
                {order.deliveryInfo?.buildingType || "N/A"}
              </p>
              <div className="space-y-0.5 text-[13px] text-[#111827]">
                {order.deliveryInfo?.buildingType === "Apartment" ? (
                  <>
                    {addressLine("No", order.deliveryInfo?.buildingNo)}
                    {addressLine("Name", order.deliveryInfo?.buildingName)}
                    {addressLine("Flat", order.deliveryInfo?.flatNo)}
                    {addressLine("Floor", order.deliveryInfo?.floorNo)}
                    {addressLine("House No", order.deliveryInfo?.houseNo, "N/A")}
                    {addressLine("Street Name", order.deliveryInfo?.street, "N/A")}
                    <p>City : {order.deliveryInfo?.city || "N/A"}</p>
                  </>
                ) : (
                  <>
                    {addressLine("House No", order.deliveryInfo?.houseNo, "N/A")}
                    {addressLine("Street Name", order.deliveryInfo?.street, "N/A")}
                    <p>City : {order.deliveryInfo?.city || "N/A"}</p>
                  </>
                )}
              </div>
            </div>
          )}

          <div>
            <InfoLabel>
              {isPickup ? "Pickup Person Information :" : "Receiving Person Information :"}
            </InfoLabel>
            <p className="font-semibold text-[#111827] mb-1">
              {order.title || "N/A"}. {order.fullName || "N/A"}
            </p>
            <p className="text-[13px] text-[#111827]">{phones}</p>
          </div>
        </div>

        {/* Ordered items */}
        <div className="mt-6 overflow-hidden rounded-[14px] border border-[#E5E7EB] text-sm">
          {/* Grand total breakdown */}
          <div className="border-b border-[#E5E7EB] px-4 py-4">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <span className="text-[16px] font-semibold text-[#1F2937]">Grand Total</span>
              <span className="text-[20px] font-bold text-[#FF6338]">
                Rs. {grandTotal}
              </span>
            </div>
            <div className="space-y-2">
              {hasPackages && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[14px] font-semibold text-[#1F2937]">For Packages</span>
                  <span className="text-[14px] font-bold text-[#161C26]">Rs. {formatAmount(familyPackTotalNum, 2)}</span>
                </div>
              )}
              {!isSubscription && hasAlaCarteItems && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[14px] font-semibold text-[#1F2937]">For Ala Carte Items</span>
                  <span className="text-[14px] font-bold text-[#161C26]">Rs. {additionalItemsTotal}</span>
                </div>
              )}
              {!isPickup && (
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <span className="text-[14px] font-semibold text-[#1F2937]">Delivery Fee</span>
                    {order.isFreeDeliveryCoupon && (
                      <p className="text-[13px] font-medium text-[#12806A]">
                        Delivery Fee Free Coupon Applied!
                      </p>
                    )}
                  </div>
                  <span className="text-[14px] font-bold text-[#161C26]">
                    Rs. {formatAmount(order.isFreeDeliveryCoupon ? 0 : order.displayDeliveryFee || 0, 2)}
                  </span>
                </div>
              )}
              {serviceFeeNum > 0 && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[14px] font-semibold text-[#1F2937]">Service Fee</span>
                  <span className="text-[14px] font-bold text-[#161C26]">Rs. {formatAmount(serviceFeeNum, 2)}</span>
                </div>
              )}
              {couponDiscountNum > 0 && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[14px] font-semibold text-[#1F2937]">Coupon Discount</span>
                  <span className="text-[14px] font-bold text-[#161C26]">- Rs. {formatAmount(couponDiscountNum, 2)}</span>
                </div>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] px-4 py-3">
            <span className="text-[12px] font-normal text-[#1F2937]">Ordered Items</span>
            <span className="text-[14px] font-bold text-[#FF6338]">
              Total Price : Rs. {totalPrice}
            </span>
          </div>

          {order.familyPackItems?.filter((pack) => pack.items.length > 0).map((pack, packIndex) => (
            <React.Fragment key={packIndex}>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] px-4 py-3">
                <span className="flex flex-wrap items-center gap-2.5 text-[14px] font-medium text-[#111827]">
                  <span>
                    {pack.name} ({String(pack.items.length).padStart(2, "0")}{" "}
                    {pack.items.length === 1 ? "Item" : "Items"})
                  </span>
                  {pack.isAddon && (
                    <span className="inline-flex items-center rounded-md bg-[#F3F4F6] px-2 py-0.5 text-[11px] font-semibold text-[#111827]">
                      Add-on
                    </span>
                  )}
                </span>
                <span className="font-semibold text-[#FF6232]">{pack.totalPrice}</span>
              </div>
              <div className="border-b border-[#E5E7EB] px-4 py-2 last:border-b-0">
                {pack.items.map((item, itemIndex) => (
                  <div
                    key={`${packIndex}-${itemIndex}`}
                    className="grid grid-cols-[1fr_auto] sm:grid-cols-[minmax(0,180px)_1fr] gap-6 py-2 text-[13px] text-[#111827]"
                  >
                    <span>{item.name}</span>
                    <span>{formatQuantity(item.quantity).padStart(2, "0")}</span>
                  </div>
                ))}
              </div>
            </React.Fragment>
          ))}

          {order.additionalItems && order.additionalItems.length > 0 && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E5E7EB] px-4 py-3">
                <span className="font-bold text-[#111827]">
                  Additional Items (
                  {String(order.additionalItems.length ?? 0).padStart(2, "0")}{" "}
                  Item{order.additionalItems.length > 1 ? "s" : ""})
                </span>
                <div className="flex items-center gap-4">
                  {order.discount && order.discount !== "Rs. 0.00" && (
                    <span className="text-[11px] sm:text-xs text-[#FF6232]">
                      You have saved {order.discount} with us!
                    </span>
                  )}
                  <span className="font-semibold text-[#FF6232]">
                    Rs. {additionalItemsTotal}
                  </span>
                </div>
              </div>
              <div className="px-4 py-2">
                {order.additionalItems.map((item, index) => (
                  <div
                    key={index}
                    className="grid grid-cols-[56px_1fr_auto] sm:grid-cols-[56px_minmax(0,140px)_80px_1fr] items-center gap-4 py-2.5 text-[13px] text-[#111827]"
                  >
                    {item.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={item.image}
                        alt={item.name}
                        className="h-10 w-14 rounded-md object-cover"
                      />
                    ) : (
                      <div className="flex h-10 w-14 items-center justify-center rounded-md bg-[#F3F4F6]">
                        <span className="text-[10px] text-[#6B7280]">No Image</span>
                      </div>
                    )}
                    <span className="truncate font-medium">{item.name}</span>
                    <span className="hidden sm:block">
                      {formatQuantity(item.quantity, item.unit)}
                    </span>
                    <span className="text-right sm:text-left font-medium">
                      <span className="mr-2 text-[#6B7280] sm:hidden">
                        {formatQuantity(item.quantity, item.unit)}
                      </span>
                      {item.price}
                    </span>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
