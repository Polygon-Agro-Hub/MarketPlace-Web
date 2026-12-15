"use client";

import React, { useEffect, useState } from "react";
import { CalendarCheck, Check, Info } from "lucide-react";

export interface PausableData {
  subscriptionId: number | string;
  orderId: number | string;
  validUntil: string | null;
  pausableDates: string[];
  nextOrderDate: string | null;
}

interface Props {
  open: boolean;
  data: PausableData | null;
  loading: boolean;
  error: string;
  onClose: () => void;
  onConfirm: (
    selectedDates: string[],
    subscriptionId: number | string,
  ) => Promise<void>;
}

// "2026-12-23" -> "23rd December 2026" (no timezone shifting)
const formatDate = (value: string | null): string => {
  if (!value) return "N/A";
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return "N/A";
  const suffix =
    d % 100 >= 11 && d % 100 <= 13
      ? "th"
      : ["th", "st", "nd", "rd"][d % 10] ?? "th";
  const month = new Date(y, m - 1, d).toLocaleDateString("en-GB", {
    month: "long",
  });
  return `${d}${suffix} ${month} ${y}`;
};

export default function PauseOrdersModal({
  open,
  data,
  loading,
  error,
  onClose,
  onConfirm,
}: Props) {
  const [selectedCount, setSelectedCount] = useState(0); // first N dates are selected
  const [confirmText, setConfirmText] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  // reset the form every time the modal opens
  useEffect(() => {
    if (!open) return;
    setSelectedCount(0);
    setConfirmText("");
    setSubmitError("");
  }, [open]);

  if (!open) return null;

  const dates = data?.pausableDates ?? [];
  const lastIdx = selectedCount - 1;
  const nextDate =
    selectedCount === 0
      ? null
      : lastIdx < dates.length - 1
        ? dates[lastIdx + 1]
        : (data?.nextOrderDate ?? null);
  const canSubmit = selectedCount > 0 && confirmText === "PAUSE" && !submitting;
  const showInfo = !loading && !error;
  const noDates = !loading && !error && dates.length === 0;

  // "Until which date" behaviour: picking a date selects everything up to it
  const toggle = (index: number) =>
    setSelectedCount(index < selectedCount ? index : index + 1);

  const handleSubmit = async () => {
    if (!data || !canSubmit) return;
    try {
      setSubmitting(true);
      setSubmitError("");
      await onConfirm(dates.slice(0, selectedCount), data.subscriptionId);
      onClose();
    } catch (e: any) {
      setSubmitError(e.message || "Failed to pause orders");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4"
      onClick={() => !submitting && onClose()}
    >
      {/* shell: no scrolling here, just the rounded card with padding */}
      <div
        className="w-full max-w-lg rounded-[28px] bg-white py-5 pl-6 pr-4 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* scroll container: the scrollbar lives inside the card */}
        <div
          className="
            max-h-[calc(92vh-2.5rem)] overflow-y-auto pr-3
            [scrollbar-width:thin] [scrollbar-color:#C9C4F0_transparent]
            [&::-webkit-scrollbar]:w-1.5
            [&::-webkit-scrollbar-track]:my-2
            [&::-webkit-scrollbar-track]:rounded-full
            [&::-webkit-scrollbar-track]:bg-transparent
            [&::-webkit-scrollbar-thumb]:rounded-full
            [&::-webkit-scrollbar-thumb]:bg-[#C9C4F0]
            [&::-webkit-scrollbar-thumb:hover]:bg-[#FF6232]
          "
        >
          <h2 className="mb-4 text-xl font-semibold text-[#111827]">
            Pause Upcoming Orders
          </h2>

          {loading && (
            <p className="py-10 text-center text-sm text-[#536078]">
              Loading dates...
            </p>
          )}

          {!loading && error && (
            <div className="rounded-2xl bg-[#FEF2F2] p-4 text-sm text-[#B91C1C]">
              {error}
            </div>
          )}

          {showInfo && (
            <div className="flex gap-3 rounded-2xl bg-[#F8F7FF] p-4 text-sm text-[#536078]">
              <Info size={18} className="mt-0.5 shrink-0 text-[#B91C1C]" />
              <div>
                <p className="font-semibold text-[#111827]">
                  Your subscription valid until:{" "}
                  {formatDate(data?.validUntil ?? null)}.
                </p>
                <p>
                  You can pause a maximum of{" "}
                  <strong className="text-[#111827]">4 upcoming orders</strong>.
                </p>
                <p>
                  Please note that this action is permanent and cannot be
                  undone.
                </p>
                <p className="mt-4">
                  Orders that are already{" "}
                  <strong className="text-[#111827]">under processing</strong>{" "}
                  or confirmed for delivery cannot be paused.
                </p>
                <p className="mt-4">
                  <strong className="text-[#111827]">Please Note :</strong> For
                  paused orders, the amount you&apos;ve already paid will be
                  refunded to your{" "}
                  <strong className="text-[#111827]">Polygon Wallet</strong> at
                  7:00 AM on the day after your subscription ends.
                </p>
              </div>
            </div>
          )}

          {noDates && (
            <div className="mt-5 rounded-2xl bg-[#FFF5F5] px-5 py-6 text-center">
              <p className="text-base font-semibold text-[#111827]">
                No Upcoming Orders Available to Pause
              </p>
              <p className="mt-2 text-sm text-[#374151]">
                You are near the end of your subscription period, and any
                remaining orders are already processing or confirmed for
                delivery.
              </p>
            </div>
          )}

          {showInfo && dates.length > 0 && (
            <>
              <p className="mb-3 mt-5 text-sm font-semibold text-[#111827]">
                Until which delivery date would you like to pause your orders?
              </p>

              <ul className="space-y-3">
                {dates.map((date, index) => {
                  const checked = index < selectedCount;
                  return (
                    <li key={date}>
                      <button
                        type="button"
                        onClick={() => toggle(index)}
                        className={`flex w-full items-center gap-3 rounded-full border px-4 py-3 text-left text-sm font-semibold text-[#111827] transition-colors ${
                          checked
                            ? "border-[#111827] bg-[#F8F7FF]"
                            : "border-[#DCD8F5] bg-white hover:border-[#111827]"
                        }`}
                      >
                        <span
                          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${
                            checked
                              ? "bg-[#111827] text-white"
                              : "border border-[#DCD8F5] bg-white"
                          }`}
                        >
                          {checked && <Check size={12} strokeWidth={3} />}
                        </span>
                        {formatDate(date)}
                      </button>
                    </li>
                  );
                })}
              </ul>

              {selectedCount > 0 && (
                <div className="mt-4 flex items-center gap-3 rounded-xl bg-[#FFECE7] px-4 py-3 text-sm text-[#374151]">
                  <CalendarCheck
                    size={20}
                    className="shrink-0 text-[#B91C1C]"
                  />
                  {nextDate ? (
                    <p>
                      You will get your next order on{" "}
                      <strong className="text-[#111827]">
                        {formatDate(nextDate)}
                      </strong>{" "}
                      if you pause your deliveries for this period.
                    </p>
                  ) : (
                    <p>
                      You won&apos;t receive any further orders under this
                      subscription, as you&apos;ve paused deliveries until the
                      final delivery date.
                    </p>
                  )}
                </div>
              )}

              <label className="mt-5 block text-sm font-semibold text-[#111827]">
                Type &quot;PAUSE&quot; to confirm
                <input
                  type="text"
                  value={confirmText}
                  placeholder="PAUSE"
                  onChange={(e) => setConfirmText(e.target.value)}
                  className="mt-2 h-12 w-full rounded-full border border-[#FF6232] px-4 text-sm font-semibold text-[#111827] outline-none placeholder:font-normal placeholder:text-[#8A86B3]"
                />
              </label>

              {submitError && (
                <p className="mt-3 text-sm text-[#B91C1C]">{submitError}</p>
              )}
            </>
          )}

          <div className="mt-6 flex justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="inline-flex h-10 items-center justify-center rounded-full bg-[#536078] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#445066] disabled:opacity-50"
            >
              Close
            </button>
            <button
              type="button"
              onClick={handleSubmit}
              disabled={!canSubmit}
              className={`inline-flex h-10 items-center justify-center rounded-full px-6 text-sm font-semibold transition-colors ${
                canSubmit
                  ? "bg-[#B91C1C] text-white hover:bg-[#991B1B]"
                  : "cursor-not-allowed bg-[#E5E7EB] text-[#9CA3AF]"
              }`}
            >
              {submitting ? "Pausing..." : "Pause Orders"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}