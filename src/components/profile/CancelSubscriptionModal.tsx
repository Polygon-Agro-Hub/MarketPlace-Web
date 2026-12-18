"use client";

import React, { useEffect, useState, type ChangeEvent } from "react";
import { AlertTriangle } from "lucide-react";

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

  const isMatch = confirmText === "CANCEL";
  const canConfirm = isMatch && !loading && !submitting;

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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-6 sm:p-4">
      <div className="max-h-[85dvh] w-full max-w-[320px] overflow-y-auto rounded-2xl bg-white p-4 shadow-xl [scrollbar-color:auto] [scrollbar-width:auto] [&::-webkit-scrollbar]:w-1.5 [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:bg-[#FF6232] [&::-webkit-scrollbar-track]:my-3 [&::-webkit-scrollbar-track]:bg-transparent sm:max-w-[400px] sm:p-5">
        {/* Header */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FDECEC] sm:h-9 sm:w-9">
            <AlertTriangle className="h-4 w-4 text-[#DC2626] sm:h-[18px] sm:w-[18px]" />
          </span>
          <h2 className="text-base font-semibold text-[#1F2937]">
            Cancel Subscription
          </h2>
        </div>

        {/* Question */}
        <p className="mt-2.5 text-sm text-[#4B5563] sm:mt-3 sm:text-[13px]">
          Are you sure you want to cancel your
          <strong className="text-[#1F2937]">
            {" Package Subscription "}({scheduleLabel})
          </strong>
          ?
        </p>

        {/* Warning box */}
        <div className="mt-2.5 rounded-xl bg-[#FDECEC] p-2.5 sm:mt-3 sm:p-3">
          <ul className="space-y-1 text-[13px] leading-normal text-[#7F1D1D] sm:space-y-1.5 sm:text-xs sm:leading-relaxed">
            <li className="flex gap-2">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#DC2626] sm:mt-2" />
              <span>
                Any payments made for paused or upcoming orders that
                haven&apos;t been processed will be automatically refunded to
                your <strong>Polygon Wallet</strong> at 7:00 AM on the day after
                your subscription ends.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#DC2626] sm:mt-2" />
              <span>
                A <strong>Rs. 2,000.00</strong> cancellation fee will be
                deducted from the total refund value.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#DC2626] sm:mt-2" />
              <span>
                Active orders currently in Ordered &amp; Confirmed, Processing,
                Out for Delivery, Collected by a Driver, Delivery on the Way, or
                Hold status will not be cancelled.
              </span>
            </li>
            <li className="flex gap-2">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#DC2626] sm:mt-2" />
              <span>This action is permanent and cannot be undone.</span>
            </li>
          </ul>
        </div>

        {/* Confirmation input */}
        <label
          htmlFor="cancel-confirm"
          className="mt-2.5 block text-[13px] font-semibold text-[#1F2937] sm:mt-3 sm:text-xs"
        >
          Type &quot;CANCEL&quot; to confirm
        </label>
        <input
          id="cancel-confirm"
          type="text"
          value={confirmText}
          onPaste={(e) => e.preventDefault()}
          onDrop={(e) => e.preventDefault()}
          onChange={(e) => {
            // only allow manual typing (no paste, drop or autocomplete)
            if (!isManualTyping(e, confirmText)) return;
            // strip spaces, including leading and trailing ones
            setConfirmText(e.target.value.replace(/\s/g, ""));
          }}
          placeholder="CANCEL"
          autoCapitalize="characters"
          autoComplete="off"
          autoCorrect="off"
          spellCheck={false}
          disabled={loading || submitting}
          className={`mt-1.5 h-8 w-full rounded-full border px-4 text-base font-semibold outline-none transition-colors focus:border-[#DC2626] sm:h-9 sm:text-xs ${
            isMatch
              ? "border-[#DC2626] text-[#B91C1C]"
              : "border-[#DC2626]/70 text-[#9CA3AF] placeholder:text-[#9CA3AF]"
          }`}
        />

        {error && (
          <p className="mt-2 text-[13px] font-medium text-[#DC2626] sm:text-xs">
            {error}
          </p>
        )}

        {/* Actions */}
        <div className="mt-3 flex flex-col-reverse gap-1.5 sm:mt-4 sm:flex-row sm:justify-end sm:gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting}
            className="inline-flex h-8 cursor-pointer items-center justify-center rounded-full bg-[#FF6232] px-5 text-[13px] font-semibold text-white transition-colors hover:bg-[#E85527] disabled:cursor-not-allowed disabled:opacity-60 sm:h-9 sm:text-xs"
          >
            Keep Subscription
          </button>
          <button
            type="button"
            onClick={handleConfirm}
            disabled={!canConfirm}
            className={`inline-flex h-8 items-center justify-center rounded-full px-5 text-[13px] font-semibold transition-colors sm:h-9 sm:text-xs ${
              canConfirm
                ? "cursor-pointer bg-[#B91C1C] text-white hover:bg-[#991B1B]"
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