"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle } from "lucide-react";

interface CancelSubscriptionModalProps {
  open: boolean;
  subscriptionName: string;
  scheduleLabel: string;
  loading?: boolean;
  error?: string;
  onClose: () => void;
  onConfirm: () => Promise<void> | void;
}

export default function CancelSubscriptionModal({
  open,
  subscriptionName,
  scheduleLabel,
  loading = false,
  error = "",
  onClose,
  onConfirm,
}: CancelSubscriptionModalProps) {
  const [confirmText, setConfirmText] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open) {
      setConfirmText("");
      setSubmitting(false);
    }
  }, [open]);

  if (!open) return null;

  const canConfirm = confirmText.trim() === "CANCEL" && !loading && !submitting;

  const handleConfirm = async () => {
    if (!canConfirm) return;
    setSubmitting(true);
    try {
      await onConfirm();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
      <div className="w-full max-w-[520px] rounded-[28px] bg-white p-6 shadow-xl sm:p-8">
        {/* Header */}
        <div className="flex items-center gap-4">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[#FDECEC]">
            <AlertTriangle size={22} className="text-[#DC2626]" />
          </span>
          <h2 className="text-xl font-semibold text-[#1F2937]">
            Cancel Subscription
          </h2>
        </div>

        {/* Question */}
        <p className="mt-5 text-sm text-[#4B5563]">
          Are you sure you want to cancel your{" "}
          <strong className="text-[#1F2937]">{subscriptionName}</strong>{" "}
          <strong className="text-[#1F2937]">({scheduleLabel})</strong>?
        </p>

        {/* Warning box */}
        <div className="mt-4 rounded-2xl bg-[#FDECEC] p-5">
          <ul className="space-y-3 text-sm leading-relaxed text-[#7F1D1D]">
            <li className="flex gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#DC2626]" />
              <span>
                For paused orders, the amount you've already paid will be
                refunded to your <strong>Polygon Wallet</strong> at 7:00 AM on
                the day after your subscription ends.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#DC2626]" />
              <span>
                A <strong>Rs. 2,000.00</strong> cancellation fee will be
                deducted from the total refund value.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#DC2626]" />
              <span>
                Active orders currently in Ordered &amp; Confirmed, Processing,
                Out for Delivery, Collected by a Driver, Delivery on the Way, or
                Hold status will not be cancelled.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#DC2626]" />
              <span>This action is permanent and cannot be undone.</span>
            </li>
          </ul>
        </div>

        {/* Confirmation input */}
        <label className="mt-5 block text-sm font-semibold text-[#1F2937]">
          Type "CANCEL" to confirm
        </label>
        <input
          type="text"
          value={confirmText}
          onChange={(e) => setConfirmText(e.target.value)}
          placeholder="CANCEL"
          disabled={loading || submitting}
          className={`mt-2 h-12 w-full rounded-full border px-5 text-sm font-semibold outline-none transition-colors ${
            confirmText.trim() === "CANCEL"
              ? "border-[#DC2626] text-[#B91C1C]"
              : "border-[#DC2626]/70 text-[#9CA3AF] placeholder:text-[#9CA3AF]"
          } focus:border-[#DC2626]`}
        />

        {error && (
          <p className="mt-3 text-sm font-medium text-[#DC2626]">{error}</p>
        )}

        {/* Actions */}
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="inline-flex h-12 items-center justify-center rounded-full bg-[#FF6232] px-8 text-sm font-semibold text-white transition-colors hover:bg-[#E85527] disabled:opacity-60"
          >
            Keep Subscription
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!canConfirm}
            className={`inline-flex h-12 items-center justify-center rounded-full px-8 text-sm font-semibold transition-colors ${
              canConfirm
                ? "bg-[#B91C1C] text-white hover:bg-[#991B1B]"
                : "cursor-not-allowed bg-[#E5E7EB] text-[#9CA3AF]"
            }`}
          >
            {submitting || loading ? "Cancelling..." : "Confirm Cancellation"}
          </button>
        </div>
      </div>
    </div>
  );
}