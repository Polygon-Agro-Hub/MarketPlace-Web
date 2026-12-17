"use client";

import React, { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Truck } from "lucide-react";
import Loader from "@/components/loader-spinner/Loader";
import {
  getRecurringOrderDetails,
  getPausableDates,
  pauseOrderDates,
  cancelSubscription,
} from "@/services/retail-order-service";
import PauseOrdersModal, {
  PausableData,
} from "@/components/profile/PauseOrdersModal";
import CancelSubscriptionModal from "@/components/profile/CancelSubscriptionModal";

export type RecurringOrderStatus =
  | "Active"
  | "Finished"
  | "Paused"
  | "Cancelled";

export interface RecurringOrderPreview {
  id: string;
  title: string;
  status: RecurringOrderStatus;
  schedule: string;
  scheduleType?: string;
  deliveryType: string;
  recentOrderId: string;
  recentOrderStatus: string;
  scheduleDate: string;
  total: string;
  orderPlaced: string;
  scheduleTime: string;
  plan?: string;
  ordersUntil?: string;
  displayName?: string;
  orderId?: string;
  subscriptionId?: string;
  invoiceNo?: string;
  processStatus?: string;
  isFinalized?: boolean;
  ordType?: string;
  nextOrderDate?: string | null;
  pausedUntilEnd?: boolean;
}

const outlineButtonClass =
  "inline-flex h-9 cursor-pointer items-center justify-center rounded-full border border-[#DCD8F5] bg-white px-5 text-xs font-semibold text-[#1F2937] transition-colors hover:border-[#FF6232] hover:text-[#FF6232]";

const formatPlanDuration = (
  validityPeriod: unknown,
  isSubscription: boolean,
): string => {
  if (
    validityPeriod === null ||
    validityPeriod === undefined ||
    validityPeriod === ""
  ) {
    return "Recurring";
  }
  const num = parseFloat(String(validityPeriod));
  if (!Number.isFinite(num) || num <= 0) {
    return `${validityPeriod} ${isSubscription ? "Months" : "Weeks"}`;
  }
  if (isSubscription) {
    const months = Math.max(1, Math.round((num * 12) / 52));
    return `${months} ${months === 1 ? "Month" : "Months"}`;
  }
  return `${num} ${num === 1 ? "Week" : "Weeks"}`;
};

const getStatusClass = (status: string): string => {
  switch (status.trim().toLowerCase()) {
    case "ordered":
      return "bg-[#E9F9C9] text-[#4D7C0F]";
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
    case "cancelled":
    case "canceled":
      return "bg-[#F2F2F2] text-[#454545]";
    default:
      return "bg-[#F3F4F6] text-[#4B5563]";
  }
};

const getRecurringStatusClass = (status: string): string => {
  switch (status.trim().toLowerCase()) {
    case "cancelled":
    case "canceled":
      return "bg-[#FFD6D4] text-[#9B1111]";
    case "paused":
      return "bg-[#D1ECFF] text-[#002B80]";
    case "finished":
      return "bg-[#147D64] text-white";
    case "active":
    default:
      return "bg-[#D7F99B] text-[#356300]";
  }
};

export default function RecurringOrderDetails({
  order,
  orders,
  token,
  onViewOrder,
  onViewInvoice,
  onBack,
  onCancelSubscription,
  onStatusChange,
}: {
  order: RecurringOrderPreview;
  orders: RecurringOrderPreview[];
  token: string | null;
  onViewOrder: (orderId: string) => void;
  onViewInvoice: (order: RecurringOrderPreview) => void;
  onBack: () => void;
  onCancelSubscription?: (order: RecurringOrderPreview) => void;
  onStatusChange?: (orderId: string, status: RecurringOrderStatus) => void;
}) {
  const recurringFallbackOrders = useMemo(
    () =>
      orders.filter((scheduledOrder) =>
        isRecurringSchedule(scheduledOrder.schedule),
      ),
    [orders],
  );
  const [details, setDetails] = useState(order);
  const [scheduledOrders, setScheduledOrders] = useState(
    recurringFallbackOrders,
  );
  const [loading, setLoading] = useState(true);
  const [showPauseModal, setShowPauseModal] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);
  const [pauseData, setPauseData] = useState<PausableData | null>(null);
  const [pauseLoading, setPauseLoading] = useState(false);
  const [pauseError, setPauseError] = useState("");
  const [pauseSaved, setPauseSaved] = useState(false);
  const [hasPausedDates, setHasPausedDates] = useState(false);

  // Cancel subscription states
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [cancelError, setCancelError] = useState("");
  const [cancelSaved, setCancelSaved] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [order.id]);

  useEffect(() => {
    let isMounted = true;

    const fetchDetails = async () => {
      try {
        const data = await getRecurringOrderDetails(token, order.id);
        if (!isMounted) return;
        const header = data.recurringOrder || {};
        setHasPausedDates(Boolean(header.hasPausedDates));
        const selectedDays = parseSelectedDays(header.selectedDays);
        const isSubscription =
          String(header.ordType || order.ordType || "")
            .trim()
            .toLowerCase() === "subscription";

        setDetails({
          ...order,
          orderId: header.orderId ? String(header.orderId) : order.orderId,
          subscriptionId: header.subscriptionId
            ? String(header.subscriptionId)
            : order.subscriptionId,
          ordType: header.ordType || order.ordType,
          scheduleType: header.scheduleType || order.scheduleType,
          status: normalizeRecurringStatus(header.status),
          displayName: header.displayName || order.displayName,
          schedule:
            selectedDays.length > 0
              ? formatRecurringSchedule(
                  selectedDays,
                  header.scheduleType || order.schedule,
                )
              : header.scheduleType || order.schedule,
          deliveryType: header.deliveryType || order.deliveryType,
          scheduleTime: header.scheduleTime || order.scheduleTime,
          plan: formatPlanDuration(header.validityPeriod, isSubscription),
          ordersUntil: header.ordersUntil
            ? formatOrdinalDate(header.ordersUntil)
            : "N/A",
          nextOrderDate: header.nextOrderDate ?? null,
          pausedUntilEnd: Boolean(header.pausedUntilEnd),
        });
        setScheduledOrders(
          (data.orders || [])
            .filter((scheduledOrder: any) => {
              const scheduleType = String(scheduledOrder.scheduleType || "")
                .trim()
                .toLowerCase();
              return scheduleType !== "" && scheduleType !== "one time";
            })
            .map((scheduledOrder: any) => ({
              ...order,
              id: String(scheduledOrder.orderId),
              orderId: String(scheduledOrder.orderId),
              invoiceNo: String(
                scheduledOrder.invoiceNo || scheduledOrder.orderId,
              ),
              processStatus: scheduledOrder.processStatus || "Pending",
              isFinalized:
                scheduledOrder.isFinalized === 1 ||
                scheduledOrder.isFinalized === true,
              scheduleDate: formatRecurringDate(scheduledOrder.scheduleDate),
              total: formatRecurringAmount(scheduledOrder.fullTotal),
              recentOrderId: String(
                scheduledOrder.invoiceNo || scheduledOrder.orderId,
              ),
              recentOrderStatus: scheduledOrder.processStatus || "Pending",
              orderPlaced: formatRecurringDate(scheduledOrder.createdAt),
              scheduleTime: scheduledOrder.scheduleTime || order.scheduleTime,
              deliveryType: scheduledOrder.deliveryType || order.deliveryType,
            })),
        );
      } catch {
        if (isMounted) setScheduledOrders(recurringFallbackOrders);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    fetchDetails();
    return () => {
      isMounted = false;
    };
  }, [order, token, recurringFallbackOrders, reloadKey]);

  // Fetch pausable dates each time the Pause button is clicked
  const openPauseModal = async () => {
    setShowPauseModal(true);
    setPauseData(null);
    setPauseError("");

    const subscriptionId = details.subscriptionId;
    if (!subscriptionId) {
      setPauseError("Subscription ID not found");
      return;
    }

    setPauseLoading(true);
    try {
      const res = await getPausableDates(token, subscriptionId);
      setPauseData(res.data);
    } catch (e: any) {
      setPauseError(e.message || "Something went wrong");
    } finally {
      setPauseLoading(false);
    }
  };

  // Save the selected pause dates, then update this page and Order History
  const handleConfirmPause = async (selectedDates: string[]) => {
    const orderId = pauseData?.orderId ?? details.orderId;
    if (!orderId) {
      throw new Error("Order ID not found");
    }

    await pauseOrderDates(token, orderId, selectedDates);

    setDetails((prev) => ({ ...prev, status: "Paused" }));
    setPauseSaved(true);
    setReloadKey((k) => k + 1);
    onStatusChange?.(String(orderId), "Paused");
  };

  // Cancel subscription handlers
  const openCancelModal = () => {
    setCancelError("");
    setShowCancelModal(true);
  };

  const handleConfirmCancel = async () => {
    const orderId = details.orderId;
    if (!orderId) {
      setCancelError("Order ID not found");
      return;
    }

    setCancelLoading(true);
    setCancelError("");
    try {
      await cancelSubscription(token, orderId, 2000);
      const updatedDetails = { ...details, status: "Cancelled" as const };
      setDetails(updatedDetails);
      setCancelSaved(true);
      setShowCancelModal(false);
      setReloadKey((k) => k + 1);
      onCancelSubscription?.(updatedDetails);
      onStatusChange?.(String(orderId), "Cancelled");
    } catch (e: any) {
      setCancelError(e.message || "Failed to cancel subscription");
    } finally {
      setCancelLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center bg-white">
        <Loader isVisible={true} />
      </div>
    );
  }

  const isSubscription =
    String(details.ordType || "")
      .trim()
      .toLowerCase() === "subscription";
  const canManageSubscription =
    isSubscription &&
    !cancelSaved &&
    (details.status === "Active" || details.status === "Paused");

  const pageTitle = formatRecurringTitle(
    details.displayName || details.title,
    details.ordType,
    details.scheduleType,
  );

  return (
    <div className="min-h-full bg-white p-6 sm:p-8">
      <button
        type="button"
        onClick={onBack}
        className="mb-8 inline-flex cursor-pointer items-center gap-1 text-sm font-semibold text-[#1F2937] hover:text-[#FF6232]"
      >
        <ArrowLeft size={15} /> Back to Order History
      </button>

      <section className="rounded-[28px] border border-[#DCD8F5] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-lg font-semibold text-[#1F2937] sm:text-xl">
              {pageTitle}
            </h1>
            <span className="rounded-full border border-[#FF6232] px-4 py-1 text-xs font-semibold text-[#FF6232]">
              {details.schedule}
            </span>
          </div>
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1 text-xs font-semibold ${getRecurringStatusClass(details.status)}`}
          >
            <span className="h-2 w-2 rounded-full bg-current" />
            {details.status}
          </span>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-5 text-sm sm:grid-cols-[2fr_1fr_1fr_1fr] sm:gap-x-8">
          <div className="min-w-0">
            <p className="text-[#536078]">Time Slot</p>
            <p className="font-semibold text-[#1F2937] sm:whitespace-nowrap">
              {formatDeliveryTime(details.scheduleTime)}
            </p>
          </div>
          <div className="min-w-0">
            <p className="text-[#536078]">Method</p>
            <p className="font-semibold text-[#1F2937]">
              {details.deliveryType}
            </p>
          </div>
          <div>
            <p className="text-[#536078]">Plan</p>
            <p className="font-semibold text-[#1F2937]">
              {details.plan || "Recurring"}
            </p>
          </div>
          <div>
            <p className="text-[#536078]">Orders Until</p>
            <p className="font-semibold text-[#1F2937]">
              {details.ordersUntil || "N/A"}
            </p>
          </div>
        </div>

        {details.status === "Paused" &&
          (details.pausedUntilEnd || details.nextOrderDate) && (
            <div className="mt-5 flex items-start gap-3 rounded-xl bg-[#FFECE7] px-4 py-3 text-sm text-[#1F2937]">
              <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[#FF6232]" />
              {details.pausedUntilEnd ? (
                <p>
                  You won&rsquo;t receive any further orders under this
                  subscription, as you&rsquo;ve paused deliveries until the
                  final delivery date.
                </p>
              ) : (
                <p>
                  You will get your next order by{" "}
                  <strong>
                    {formatOrdinalDate(`${details.nextOrderDate}T00:00:00`)}
                  </strong>
                  . Confirm it by{" "}
                  <strong>
                    {formatOrdinalDate(getConfirmByDate(details.nextOrderDate!))}
                  </strong>
                  .
                </p>
              )}
            </div>
          )}

        {canManageSubscription && (
          <div className="mt-5 flex flex-col gap-3 border-t border-[#DCD8F5] pt-5 sm:flex-row sm:flex-wrap sm:justify-end">
            {details.status === "Active" && !pauseSaved && !hasPausedDates && (
              <button
                type="button"
                onClick={openPauseModal}
                className="inline-flex h-11 cursor-pointer items-center justify-center rounded-full bg-[#111827] px-7 text-sm font-semibold text-white transition-colors hover:bg-[#1F2937]"
              >
                Pause Subscription
              </button>
            )}

            <button
              type="button"
              onClick={openCancelModal}
              className="inline-flex h-11 cursor-pointer items-center justify-center rounded-full border border-[#DC2626] bg-white px-7 text-sm font-semibold text-[#B91C1C] transition-colors hover:bg-[#FEF2F2]"
            >
              Cancel Subscription
            </button>
          </div>
        )}
      </section>

      <h2 className="mb-4 mt-9 text-base font-semibold text-[#1F2937] sm:text-lg">
        Scheduled Previous Orders
      </h2>
      <div className="space-y-4">
        {scheduledOrders.map((scheduledOrder) => (
          <article
            key={scheduledOrder.id}
            className="rounded-[22px] border border-[#DCD8F5] p-5 sm:px-6"
          >
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-[120px_95px_1fr_auto] sm:items-start sm:gap-5">
              <div className="min-w-0">
                <p className="text-xs text-[#536078]">Scheduled Date</p>
                <p className="font-semibold text-[#1F2937]">
                  {scheduledOrder.scheduleDate}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-[#536078]">Total</p>
                <p className="font-semibold text-[#1F2937]">
                  {scheduledOrder.total}
                </p>
              </div>
              <div className="min-w-0">
                <p className="text-xs text-[#536078]">Order ID</p>
                <p className="truncate text-[#1F2937] sm:overflow-visible sm:whitespace-normal">
                  #{scheduledOrder.recentOrderId}
                </p>
              </div>
              <span
                className={`inline-flex max-w-full items-center justify-center justify-self-start rounded-full px-2.5 py-1 text-[11px] font-semibold leading-tight sm:px-4 sm:py-2 sm:text-xs ${getStatusClass(scheduledOrder.recentOrderStatus)}`}
              >
                {scheduledOrder.recentOrderStatus}
              </span>
            </div>
            <div className="mt-4 flex flex-col gap-4 border-t border-[#DCD8F5] pt-4 text-sm sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-x-7 gap-y-2 text-[#536078]">
                <span>
                  Order Placed:{" "}
                  <strong className="text-[#1F2937]">
                    {scheduledOrder.orderPlaced}
                  </strong>
                </span>
                <span>
                  Scheduled Time:{" "}
                  <strong className="text-[#1F2937]">
                    {scheduledOrder.scheduleTime}
                  </strong>
                </span>
                <span className="inline-flex items-center gap-1 text-[#1F2937]">
                  <Truck size={15} className="text-[#FF6232]" />
                  {scheduledOrder.deliveryType}
                </span>
              </div>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    onViewOrder(scheduledOrder.orderId || scheduledOrder.id)
                  }
                  className={outlineButtonClass}
                >
                  View Order
                </button>
                <button
                  type="button"
                  onClick={() => onViewInvoice(scheduledOrder)}
                  className={outlineButtonClass}
                >
                  View Invoice
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>

      <PauseOrdersModal
        open={showPauseModal}
        data={pauseData}
        loading={pauseLoading}
        error={pauseError}
        onClose={() => setShowPauseModal(false)}
        onConfirm={handleConfirmPause}
      />

      <CancelSubscriptionModal
        open={showCancelModal}
        subscriptionName={pageTitle}
        scheduleLabel={details.schedule}
        loading={cancelLoading}
        error={cancelError}
        onClose={() => {
          if (!cancelLoading) setShowCancelModal(false);
        }}
        onConfirm={handleConfirmCancel}
      />
    </div>
  );
}

function parseSelectedDays(value: unknown): string[] {
  if (Array.isArray(value)) return value.map(String);
  if (typeof value !== "string") return [];
  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export function normalizeRecurringStatus(value: unknown): RecurringOrderStatus {
  const status = String(value || "")
    .trim()
    .toLowerCase();
  switch (status) {
    case "finished":
      return "Finished";
    case "paused":
      return "Paused";
    case "cancelled":
    case "canceled":
      return "Cancelled";
    case "active":
    default:
      return "Active";
  }
}

function formatRecurringSchedule(days: string[], fallback: string): string {
  const weekdayNames: Record<string, string> = {
    mo: "Monday",
    monday: "Monday",
    tu: "Tuesday",
    tuesday: "Tuesday",
    we: "Wednesday",
    wednesday: "Wednesday",
    th: "Thursday",
    thursday: "Thursday",
    fr: "Friday",
    friday: "Friday",
    sa: "Saturday",
    saturday: "Saturday",
    su: "Sunday",
    sunday: "Sunday",
  };

  const fullDays = days
    .flatMap((day) => day.split(/[,&]/))
    .map((day) => day.trim())
    .filter(Boolean)
    .map((day) => weekdayNames[day.toLowerCase()] || day);

  return fullDays.length > 0 ? `Every ${fullDays.join(" & ")}` : fallback;
}

// "once a week" -> "Once a Week"
function formatScheduleType(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((word, index) =>
      index > 0 && word === "a"
        ? word
        : word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join(" ");
}

function formatRecurringTitle(
  value: string,
  ordType?: string,
  scheduleType?: string,
): string {
  const normalized = value.trim();
  const baseName = normalized
    .replace(/\s*(subscription|recurring order)$/i, "")
    .trim();
  const type = String(ordType || "")
    .trim()
    .toLowerCase();

  // Regular orders: "<scheduleType> Recurring Order"
  if (type === "reguler" || type === "regular") {
    const label = formatScheduleType(scheduleType || "") || baseName;
    return label ? `${label} Recurring Order` : "Recurring Order";
  }

  if (!normalized) return "Recurring Order";
  if (type === "subscription") return `${baseName} Subscription`;

  if (/subscription$/i.test(normalized)) return normalized;
  const title = normalized.toLowerCase();
  if (title.includes("once a week")) return "Once a Week Recurring Order";
  if (title.includes("twice a week")) return "Twice a Week Recurring Order";
  if (/recurring order$/i.test(normalized)) return normalized;
  return `${normalized} Recurring Order`;
}

function isRecurringSchedule(value: string): boolean {
  const scheduleType = value.trim().toLowerCase();
  return scheduleType !== "" && scheduleType !== "one time";
}

function formatRecurringDate(value: unknown): string {
  if (!value) return "N/A";
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return "N/A";
  return date.toLocaleDateString("en-US", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatOrdinalDate(value: unknown): string {
  if (!value) return "N/A";
  const date = new Date(String(value));
  if (Number.isNaN(date.getTime())) return "N/A";

  const day = date.getDate();
  const suffix =
    day % 100 >= 11 && day % 100 <= 13
      ? "th"
      : (["th", "st", "nd", "rd"][day % 10] ?? "th");
  const month = date.toLocaleDateString("en-GB", { month: "long" });

  return `${day}${suffix} ${month} ${date.getFullYear()}`;
}

// The order must be confirmed 3 days before delivery
function getConfirmByDate(value: string): Date {
  const date = new Date(`${value}T00:00:00`);
  date.setDate(date.getDate() - 3);
  return date;
}

function formatRecurringAmount(value: unknown): string {
  if (value === null || value === undefined || value === "") return "Rs. 0.00";
  const numericValue = Number(String(value).replace(/Rs\.\s*/i, ""));
  if (Number.isNaN(numericValue)) return String(value);
  return `Rs. ${numericValue.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function formatDeliveryTime(value: string): string {
  if (!value || value === "N/A") return value || "N/A";
  return value.toLowerCase().startsWith("between ") ? value : `${value}`;
}