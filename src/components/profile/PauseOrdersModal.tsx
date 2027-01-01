"use client";

import React, { useEffect, useState, type ChangeEvent } from "react";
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

const BLOCKED_INPUT_TYPES = [
  "insertFromPaste",
  "insertFromDrop",
  "insertFromYank",
  "insertReplacementText",
];

// true only when the change came from typing one character (or deleting)
const isManualTyping = (
  e: ChangeEvent<HTMLInputElement>,
  previousValue: string,
): boolean => {
  const inputType = (e.nativeEvent as InputEvent).inputType;
  if (inputType && BLOCKED_INPUT_TYPES.includes(inputType)) return false;
  return e.target.value.length - previousValue.length <= 1;
};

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
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-6 sm:p-4"
      onClick={() => !submitting && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pause-orders-title"
        className="flex max-h-[85dvh] w-full max-w-[320px] flex-col rounded-2xl bg-white shadow-xl sm:max-w-[400px]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <h2
          id="pause-orders-title"
          className="shrink-0 px-4 pb-3 pt-4 text-base font-semibold text-[#111827]"
        >
          Pause Upcoming Orders
        </h2>

        {/* Scrollable body */}
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 [scrollbar-color:auto] [scrollbar-width:auto] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#FF6232] [&::-webkit-scrollbar-track]:bg-transparent">
          {loading && (
            <p className="py-6 text-center text-[13px] text-[#536078] sm:text-xs">
              Loading dates...
            </p>
          )}

          {!loading && error && (
            <div className="rounded-xl bg-[#FEF2F2] p-3 text-[13px] text-[#B91C1C] sm:text-xs">
              {error}
            </div>
          )}

          {showInfo && (
            <div className="flex gap-2 rounded-xl bg-[#F8F7FF] p-3 text-[13px] leading-[19px] text-[#536078] sm:text-[11px] sm:leading-4">
              <Info size={14} className="mt-0.5 shrink-0 text-[#B91C1C]" />
              <div className="min-w-0">
                <p className="font-semibold text-[#111827]">
                  Your subscription valid until:{" "}
                  {formatDate(data?.validUntil ?? null)}.
                </p>
                <p>
                  You can pause a maximum of{" "}
                  <strong className="text-[#111827]">4 upcoming orders</strong>.
                </p>
                <p>Please note that this action is permanent and cannot be undone.</p>
                <p className="mt-2">
                  Orders that are already{" "}
                  <strong className="text-[#111827]">under processing</strong> or
                  confirmed for delivery cannot be paused.
                </p>
                <p className="mt-2">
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
            <div className="mt-3 rounded-xl bg-[#FFF5F5] px-4 py-4 text-center">
              <p className="text-sm font-semibold text-[#111827]">
                No Upcoming Orders Available to Pause
              </p>
              <p className="mt-1 text-[13px] text-[#374151] sm:text-xs">
                You are near the end of your subscription period, and any
                remaining orders are already processing or confirmed for
                delivery.
              </p>
            </div>
          )}

          {showInfo && dates.length > 0 && (
            <>
              <p className="mb-2 mt-3 text-[13px] font-semibold text-[#111827] sm:text-xs">
                Until which delivery date would you like to pause your orders?
              </p>

              <ul className="space-y-2">
                {dates.map((date, index) => {
                  const checked = index < selectedCount;
                  return (
                    <li key={date}>
                      <button
                        type="button"
                        aria-pressed={checked}
                        onClick={() => toggle(index)}
                        className={`flex h-11 w-full cursor-pointer items-center gap-2 rounded-full border px-3 text-left text-[13px] font-semibold text-[#111827] transition-colors sm:h-9 sm:text-xs ${checked
                          ? "border-[#111827] bg-[#F8F7FF]"
                          : "border-[#DCD8F5] bg-white hover:border-[#111827]"
                          }`}
                      >
                        <span
                          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${checked
                            ? "bg-[#111827] text-white"
                            : "border border-[#DCD8F5] bg-white"
                            }`}
                        >
                          {checked && <Check size={10} strokeWidth={3} />}
                        </span>
                        {formatDate(date)}
                      </button>
                    </li>
                  );
                })}
              </ul>

              {selectedCount > 0 && (
                <div className="mt-3 flex items-center gap-2 rounded-lg bg-[#FFECE7] px-3 py-2 text-[13px] leading-[19px] text-[#374151] sm:text-[11px] sm:leading-4">
                  <CalendarCheck size={16} className="shrink-0 text-[#B91C1C]" />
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

              {/* 16px on mobile stops iOS zooming in on focus */}
              <label className="mt-3 block text-[13px] font-semibold text-[#111827] sm:text-xs">
                Type &quot;PAUSE&quot; to confirm
                <input
                  type="text"
                  value={confirmText}
                  placeholder="PAUSE"
                  autoCapitalize="characters"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  onPaste={(e) => e.preventDefault()}
                  onDrop={(e) => e.preventDefault()}
                  onChange={(e) => {
                    // only allow manual typing (no paste, drop or autocomplete)
                    if (!isManualTyping(e, confirmText)) return;
                    // strip spaces and convert to capital letters
                    setConfirmText(e.target.value.replace(/\s/g, "").toUpperCase());
                  }}
                  className="mt-1.5 h-11 w-full rounded-full border border-[#FF6232] px-4 text-base font-semibold text-[#111827] outline-none placeholder:font-normal placeholder:text-[#8A86B3] sm:h-9 sm:px-3 sm:text-xs"
                />
              </label>

              {submitError && (
                <p className="mt-2 text-[13px] text-[#B91C1C] sm:text-xs">{submitError}</p>
              )}
            </>
          )}
        </div>

        {/* Footer */}
        <div className="grid shrink-0 grid-cols-2 gap-2 px-4 pb-4 pt-3 sm:flex sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="inline-flex h-11 cursor-pointer items-center justify-center rounded-full bg-[#536078] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#445066] disabled:cursor-not-allowed disabled:opacity-50 sm:h-8 sm:text-xs"
          >
            Close
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!canSubmit}
            className={`inline-flex h-11 items-center justify-center rounded-full px-4 text-[13px] font-semibold transition-colors sm:h-8 sm:text-xs ${canSubmit
              ? "cursor-pointer bg-[#B91C1C] text-white hover:bg-[#991B1B]"
              : "cursor-not-allowed bg-[#E5E7EB] text-[#9CA3AF]"
              }`}
          >
            {submitting ? "Pausing..." : "Pause Orders"}
          </button>
        </div>
      </div>
    </div>
  );
}