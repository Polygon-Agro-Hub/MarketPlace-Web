"use client";

import React, { useEffect, useState } from "react";
import { AlertCircle, CalendarCheck, Check } from "lucide-react";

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
  onConfirm: (selectedDates: string[], subscriptionId: number | string) => Promise<void>;
}

// "2026-12-23" -> "23rd December 2026" (no timezone shifting)
const formatDate = (value: string | null): string => {
  if (!value) return "N/A";
  const [y, m, d] = value.slice(0, 10).split("-").map(Number);
  if (!y || !m || !d) return "N/A";
  const suffix =
    d % 100 >= 11 && d % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][d % 10] ?? "th";
  const month = new Date(y, m - 1, d).toLocaleDateString("en-GB", { month: "long" });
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
        : data?.nextOrderDate ?? null;
  const canSubmit = selectedCount > 0 && confirmText === "PAUSE" && !submitting;

  // "Until which date" behaviour: picking a date selects everything up to it
  const toggle = (index: number) =>
    setSelectedCount(index < selectedCount ? index : index + 1);

  const handleSubmit = async () => {
    if (!data || !canSubmit) return;
    try {
      setSubmitting(true);
      setSubmitError("");
      await onConfirm(dates.slice(0, selectedCount), data.orderId);
      onClose();
    } catch (e: any) {
      setSubmitError(e.message || "Failed to pause orders");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={() => !submitting && onClose()}
    >
      <div
        className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-[28px] bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center gap-2">
          <CalendarCheck size={20} className="text-[#FF6232]" />
          <h2 className="text-lg font-semibold text-[#1F2937]">Pause Orders</h2>
        </div>

        {loading ? (
          <p className="py-8 text-center text-sm text-[#536078]">
            Loading dates...
          </p>
        ) : error ? (
          <div className="flex items-start gap-2 rounded-xl bg-[#FEF2F2] p-3 text-sm text-[#B91C1C]">
            <AlertCircle size={16} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        ) : dates.length === 0 ? (
          <p className="py-6 text-center text-sm text-[#536078]">
            There are no upcoming orders that can be paused.
          </p>
        ) : (
          <>
            <p className="mb-3 text-sm text-[#536078]">
              Select the last order you want to pause. All orders up to that
              date will be paused.
            </p>

            <ul className="space-y-2">
              {dates.map((date, index) => {
                const checked = index < selectedCount;
                return (
                  <li key={date}>
                    <button
                      type="button"
                      onClick={() => toggle(index)}
                      className={`flex w-full items-center justify-between rounded-xl border px-4 py-3 text-sm font-semibold transition-colors ${
                        checked
                          ? "border-[#FF6232] bg-[#FFF3EE] text-[#FF6232]"
                          : "border-[#DCD8F5] text-[#1F2937] hover:border-[#FF6232]"
                      }`}
                    >
                      <span>{formatDate(date)}</span>
                      {checked && <Check size={16} />}
                    </button>
                  </li>
                );
              })}
            </ul>

            {data?.validUntil && (
              <p className="mt-3 text-xs text-[#536078]">
                Subscription valid until {formatDate(data.validUntil)}
              </p>
            )}

            {selectedCount > 0 && (
              <p className="mt-3 rounded-xl bg-[#F3F4F6] p-3 text-sm text-[#1F2937]">
                Your next order will be on{" "}
                <strong>{formatDate(nextDate)}</strong>.
              </p>
            )}

            <label className="mt-4 block text-sm text-[#536078]">
              Type <strong className="text-[#1F2937]">PAUSE</strong> to confirm
              <input
                type="text"
                value={confirmText}
                onChange={(e) => setConfirmText(e.target.value)}
                className="mt-1 h-10 w-full rounded-xl border border-[#DCD8F5] px-3 text-sm text-[#1F2937] outline-none focus:border-[#FF6232]"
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
            className="inline-flex h-10 items-center justify-center rounded-full border border-[#DCD8F5] px-6 text-sm font-semibold text-[#1F2937] hover:border-[#FF6232] hover:text-[#FF6232] disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="inline-flex h-10 items-center justify-center rounded-full bg-[#111827] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#1F2937] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {submitting ? "Pausing..." : "Pause Orders"}
          </button>
        </div>
      </div>
    </div>
  );
}