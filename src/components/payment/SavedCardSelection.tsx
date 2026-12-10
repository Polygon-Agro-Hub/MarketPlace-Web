"use client";

import React, { useEffect, useRef, useState } from "react";
import { getSavedCard, SavedCard } from "@/services/card-service";

export type PaymentChoice = "saved" | "new";

type Props = {
  token: string | null;
  value: PaymentChoice;
  onChange: (choice: PaymentChoice) => void;
  actionLabel?: string;
  // Lets the parent know which card was loaded (null = no saved card)
  onCardLoaded?: (card: SavedCard | null) => void;
};

const Radio = ({ checked }: { checked: boolean }) => (
  <span
    className={`flex h-[18px] w-[18px] flex-shrink-0 items-center justify-center rounded-full border-2 ${checked ? "border-[#FF6338] bg-[#FF6338]" : "border-gray-300 bg-white"
      }`}
  >
    {checked && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
  </span>
);

const SavedCardSelection: React.FC<Props> = ({
  token,
  value,
  onChange,
  actionLabel = "Pay Now",
  onCardLoaded,
}) => {
  const [card, setCard] = useState<SavedCard | null>(null);
  const [loading, setLoading] = useState(true);

  // Keep the latest callbacks without re-running the load effect
  const onChangeRef = useRef(onChange);
  const onCardLoadedRef = useRef(onCardLoaded);
  onChangeRef.current = onChange;
  onCardLoadedRef.current = onCardLoaded;

  useEffect(() => {
    if (!token) {
      setLoading(false);
      onChangeRef.current("new");
      return;
    }

    let cancelled = false;
    const load = async () => {
      try {
        const found = await getSavedCard(token);
        if (cancelled) return;
        setCard(found);
        onCardLoadedRef.current?.(found);
        onChangeRef.current(found ? "saved" : "new"); // default to the saved card when there is one
      } catch {
        if (cancelled) return;
        // A failed lookup must never block paying: fall back to a new card
        setCard(null);
        onCardLoadedRef.current?.(null);
        onChangeRef.current("new");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [token]);

  const expiry =
    card?.expiryMonth && card?.expiryYear
      ? `${String(card.expiryMonth).padStart(2, "0")}/${String(card.expiryYear).slice(-2)}`
      : "--/--";

  const selectOnKey = (choice: PaymentChoice) => (e: React.KeyboardEvent) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      onChange(choice);
    }
  };

  return (
    <div className="flex-1">
      {loading ? (
        <div className="space-y-4">
          <div className="h-56 animate-pulse rounded-xl bg-gray-100" />
          <div className="h-28 animate-pulse rounded-xl bg-gray-100" />
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {/* Option 1: saved card (only when one exists) */}
          {card && (
            <div
              role="radio"
              aria-checked={value === "saved"}
              tabIndex={0}
              onClick={() => onChange("saved")}
              onKeyDown={selectOnKey("saved")}
              className={`cursor-pointer rounded-xl border-2 p-4 transition-colors sm:p-5 ${value === "saved" ? "border-[#FF6338] bg-orange-50" : "border-gray-200 bg-white"
                }`}
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <Radio checked={value === "saved"} />
                  <span className="text-sm font-semibold text-[#1a1a2e]">Pay with Saved Card</span>
                </div>
                <span className="hidden text-[10px] text-gray-400 sm:block">
                  Visit My Account section if you want to replace the card
                </span>
              </div>

              {/* <p className="mt-4 text-[10px] font-semibold uppercase tracking-widest text-gray-400 sm:ml-[30px]">
                Selected payment method
              // </p> 

              {/* Card visual */}
              <div className="mt-6 sm:ml-[30px]">
                <div className="relative aspect-[1.586/1] w-full max-w-[270px] overflow-hidden rounded-xl bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 shadow-lg">
                  <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-slate-700/20 to-slate-600/30" />
                  <div className="relative flex h-full flex-col justify-between p-4 text-white">
                    {/* Chip + contactless */}
                    <div className="flex items-start justify-between">
                      <div className="relative h-5 w-8 overflow-hidden rounded bg-gradient-to-br from-yellow-300 to-yellow-500">
                        <div className="absolute inset-0 grid grid-cols-3 grid-rows-2">
                          {Array.from({ length: 6 }).map((_, i) => (
                            <div key={i} className="border border-yellow-600/30" />
                          ))}
                        </div>
                      </div>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        className="h-4 w-4 text-gray-400"
                      >
                        <path d="M6 8a8 8 0 010 8" />
                        <path d="M9 6a11 11 0 010 12" />
                        <path d="M12 4a14 14 0 010 16" />
                      </svg>
                    </div>

                    {/* Number */}
                    <div>
                      <p className="mb-1 text-[8px] font-medium uppercase tracking-widest text-gray-400">
                        Card Number
                      </p>
                      <div className="flex items-center gap-2 text-sm font-medium tracking-widest">
                        <span className="text-gray-300">••••</span>
                        <span className="text-gray-300">••••</span>
                        <span className="text-gray-300">••••</span>
                        <span className="text-white">{card.last4}</span>
                      </div>
                    </div>

                    {/* Email + expiry */}
                    <div className="flex items-end justify-between">
                      <div className="min-w-0 pr-2">
                        <p className="mb-0.5 text-[8px] font-medium uppercase tracking-widest text-gray-400">
                          Email
                        </p>
                        <p className="truncate text-[10px] font-semibold tracking-wide">
                          {card.email || "-"}
                        </p>
                      </div>
                      <div className="flex-shrink-0 text-right">
                        <p className="mb-0.5 text-[8px] font-medium uppercase tracking-widest text-gray-400">
                          Expires
                        </p>
                        <p className="text-[10px] font-semibold tracking-wide">{expiry}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Option 2: another / new card */}
          <div
            role="radio"
            aria-checked={value === "new"}
            tabIndex={0}
            onClick={() => onChange("new")}
            onKeyDown={selectOnKey("new")}
            className={`cursor-pointer transition-colors ${!card
                ? "rounded-2xl border-2 border-[#FF6338] bg-white p-5 sm:px-6 sm:py-6"
                : `rounded-xl border-2 p-4 sm:p-5 ${value === "new"
                  ? "bg-orange-50 border-[#FF6338]"
                  : "border-gray-200 bg-white"
                }`
              }`}
          >
            {!card ? (
              <>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-4">
                    <span className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-[#FFF1EC]">
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 24 24"
                        fill="none"
                        stroke="#FF6338"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="h-5 w-5"
                        aria-hidden="true"
                      >
                        <rect x="2" y="5" width="20" height="14" rx="2" />
                        <line x1="2" y1="10" x2="22" y2="10" />
                      </svg>
                    </span>
                    <div>
                      <p className="text-sm font-semibold text-[#1a1a2e] sm:text-base">
                        Credit or Debit Card
                      </p>
                      <p className="mt-0.5 text-[11px] text-[#626D72] sm:text-xs">
                        Secure payment via online gateway
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 self-end sm:self-auto">
                    <span className="text-xl font-black italic tracking-tight text-[#1A1F71]">
                      VISA
                    </span>
                    <svg viewBox="0 0 32 20" className="h-5 w-8" aria-label="Mastercard">
                      <circle cx="12" cy="10" r="7" fill="#EB001B" />
                      <circle cx="20" cy="10" r="7" fill="#F79E1B" fillOpacity="0.9" />
                      <path d="M16 4.5a7 7 0 000 11 7 7 0 000-11z" fill="#FF5F00" />
                    </svg>
                    <span className="inline-flex h-5 w-8 items-center justify-center rounded-[3px] bg-[#1F72CD] text-[7px] font-bold text-white">
                      AMEX
                    </span>
                  </div>
                </div>

                <hr className="my-5 border-[#E4E1F5]" />

                <p className="text-sm leading-6 text-[#2B3445]">
                  You will be redirected to the secure payment gateway to enter your card details
                  upon clicking <span className="font-bold">{actionLabel}</span>.
                </p>
                <p className="mt-1 text-xs text-[#626D72]">
                  Supports Visa, Mastercard, American Express debit/credit cards.
                </p>

                {/* Save-card note (label only, no checkbox) */}
                <div className="mt-5">
                  <p className="text-sm font-semibold text-[#1a1a2e]">
                    Save this card for faster checkout next time
                  </p>
                  <p className="mt-0.5 text-xs text-[#626D72]">
                    Card details are securely tokenized and encrypted. Only 1 card can be saved at a
                    time.
                  </p>
                </div>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <Radio checked={value === "new"} />
                    <span className="text-sm font-semibold text-[#1a1a2e]">
                      Pay with Another Card
                    </span>
                  </div>
                  <span className="text-[10px] text-gray-400">Credit or Debit card</span>
                </div>

                <div className="mt-4 flex flex-col gap-3 rounded-lg border border-gray-200 bg-gray-50 p-3 sm:ml-[30px] sm:flex-row sm:items-center sm:justify-between sm:p-4">
                  <div className="flex items-start gap-3">
                    <div>
                      <p className="text-xs leading-snug text-gray-700">
                        You will be redirected to the secure payment gateway to enter your card details
                        upon clicking <span className="font-bold">{actionLabel}</span>.
                      </p>
                      <p className="mt-1 text-[10px] text-gray-500">
                        Supports Visa, Mastercard, American Express, and other major debit/credit cards.
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 self-end sm:self-auto">
                    <span className="inline-flex h-7 items-center rounded border border-gray-200 bg-white px-2.5 text-sm font-extrabold italic tracking-tight text-[#1A1F71]">
                      VISA
                    </span>
                    <span className="inline-flex h-7 w-10 items-center justify-center rounded border border-gray-200 bg-white">
                      <svg viewBox="0 0 32 20" className="h-3.5">
                        <circle cx="12" cy="10" r="7" fill="#EB001B" />
                        <circle cx="20" cy="10" r="7" fill="#F79E1B" fillOpacity="0.9" />
                        <path d="M16 4.5a7 7 0 000 11 7 7 0 000-11z" fill="#FF5F00" />
                      </svg>
                    </span>
                    <span className="inline-flex h-7 w-10 items-center justify-center rounded bg-[#2E77BC] text-[8px] font-bold text-white">
                      AMEX
                    </span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default SavedCardSelection;