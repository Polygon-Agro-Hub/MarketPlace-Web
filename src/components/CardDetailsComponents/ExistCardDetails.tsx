import React from 'react';
import type { SavedCard } from '@/services/card-service';

type Props = {
  card: SavedCard;
  onRemoveCard: () => void;
  removing?: boolean;
};

const ExistCardDetails = ({ card, onRemoveCard, removing = false }: Props) => {
  const expiry =
    card.expiryMonth && card.expiryYear
      ? `${String(card.expiryMonth).padStart(2, '0')}/${String(card.expiryYear).slice(-2)}`
      : '--/--';
  const brand = (card.scheme || 'CARD').toUpperCase();

  return (
    <div className="w-full pt-5 flex flex-col gap-5 sm:gap-6">

      {/* Info Banner */}
      <div className="flex items-start sm:items-center gap-2.5 bg-[#F8F7FF] border border-[#E4E1F5] rounded-full px-4 py-2.5 sm:px-5 sm:py-3">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-4 h-4 sm:w-5 sm:h-5 text-[#2563EB] flex-shrink-0 mt-0.5 sm:mt-0"
        >
          <circle cx="12" cy="12" r="10" />
          <line x1="12" y1="16" x2="12" y2="12" />
          <line x1="12" y1="8" x2="12.01" y2="8" />
        </svg>
        <p className="text-xs sm:text-sm text-[#4B5563] leading-snug">
          Only 1 payment card can be saved at a time for 1-click expedited checkout.
        </p>
      </div>

      {/* Card Visual */}
      <div className="relative w-full max-w-[340px] sm:max-w-[400px] aspect-[1.586/1] rounded-2xl overflow-hidden shadow-[0_14px_30px_rgba(15,23,42,0.35)] bg-gradient-to-br from-[#0B1226] via-[#1B2747] to-[#0B1226]">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_75%_35%,rgba(99,124,180,0.35),transparent_55%)]" />

        <div className="relative h-full flex flex-col justify-between p-5 sm:p-6 text-white">

          {/* Top row */}
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-2">
              {/* Chip */}
              <div className="w-8 h-6 sm:w-10 sm:h-7 rounded-md bg-gradient-to-br from-yellow-300 to-yellow-500 relative overflow-hidden">
                <div className="absolute inset-0 grid grid-cols-3 grid-rows-2">
                  {Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} className="border border-yellow-600/30" />
                  ))}
                </div>
              </div>
              {/* Contactless */}
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                className="w-4 h-4 sm:w-5 sm:h-5 text-gray-300"
              >
                <path d="M6 8a8 8 0 010 8" />
                <path d="M9 6a11 11 0 010 12" />
                <path d="M12 4a14 14 0 010 16" />
              </svg>
            </div>

            <span className="text-[9px] sm:text-[10px] font-semibold tracking-wider uppercase bg-white/10 border border-white/20 rounded-full px-2.5 py-1 text-gray-200">
              Primary Card
            </span>
          </div>

          {/* Card Number */}
          <div>
            <p className="text-[9px] sm:text-[10px] font-medium tracking-widest text-gray-400 uppercase mb-1.5">
              Card Number
            </p>
            <div className="flex items-center gap-2 sm:gap-3 text-lg sm:text-xl font-medium tracking-[0.2em]">
              <span className="text-gray-300">••••</span>
              <span className="text-gray-300">••••</span>
              <span className="text-gray-300">••••</span>
              <span className="text-white">{card.last4}</span>
            </div>
          </div>

          {/* Bottom row */}
          <div className="flex items-end gap-8 sm:gap-10">
            <div className="min-w-0">
              <p className="text-[9px] sm:text-[10px] font-medium tracking-widest text-gray-400 uppercase mb-1">
                Card Holder
              </p>
              <p className="text-xs sm:text-sm font-medium tracking-wide text-white truncate">
                {card.email || '-'}
              </p>
            </div>
            <div>
              <p className="text-[9px] sm:text-[10px] font-medium tracking-widest text-gray-400 uppercase mb-1">
                Expires
              </p>
              <p className="text-xs sm:text-sm font-medium tracking-wide text-white">
                {expiry}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Card details panel */}
      <div className="rounded-[20px] border border-[#F1EFFD] bg-white shadow-[0_8px_30px_rgba(62,32,109,0.06)] p-4 sm:p-5 flex flex-col gap-4">

        {/* Brand + Status row */}
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <span className="text-sm sm:text-base font-extrabold italic tracking-tight text-[#1A1F71]">
            {brand}
          </span>
          <span className="text-sm sm:text-base font-semibold text-[#111827]">
            Card ending in {card.last4}
          </span>
          <span className="inline-flex items-center gap-1 bg-[#DCFCE7] text-[#15803D] text-[10px] sm:text-xs font-semibold rounded-full px-2.5 py-1">
            <svg viewBox="0 0 24 24" className="w-3.5 h-3.5" fill="currentColor" aria-hidden="true">
              <path d="M12 2a10 10 0 100 20 10 10 0 000-20zm-1.2 14.2L6.6 12l1.4-1.4 2.8 2.8 5.2-5.2 1.4 1.4-6.6 6.6z" />
            </svg>
            Active Default
          </span>
        </div>

        {/* Encrypted Vault Storage */}
        <div className="flex items-start gap-3 bg-[#F8F7FF] border border-[#F1EFFD] rounded-2xl px-4 py-3.5 sm:px-5 sm:py-4">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4 sm:w-5 md:w-6 h-4 sm:h-5 md:h-6 text-[#111827] flex-shrink-0 mt-[2px] sm:mt-0.5"
          >
            <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
            <path d="M9 12l2 2 4-4" />
          </svg>
          <div>
            <p className="text-sm sm:text-base font-medium text-[#111827] mb-0.5">
              Encrypted Vault Storage
            </p>
            <p className="text-xs sm:text-sm text-[#4B5563] leading-relaxed">
              Your card details are tokenized securely with your issuing bank. Only
              one primary payment card can be kept active at a time.
            </p>
          </div>
        </div>

        {/* Remove Card Button */}
        <div>
          <button
            onClick={onRemoveCard}
            disabled={removing}
            className="inline-flex items-center gap-2 bg-[#DC2626] hover:bg-[#B91C1C] active:bg-[#991B1B] disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm sm:text-base font-medium rounded-[100px] px-4 py-2.5 sm:px-5 sm:py-3 shadow-[0_6px_16px_rgba(220,38,38,0.25)] transition-colors duration-200 cursor-pointer"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-4 h-4"
            >
              <polyline points="3 6 5 6 21 6" />
              <path d="M19 6l-1 14a2 2 0 01-2 2H8a2 2 0 01-2-2L5 6" />
              <path d="M10 11v6M14 11v6" />
              <path d="M9 6V4a1 1 0 011-1h4a1 1 0 011 1v2" />
            </svg>
            {removing ? 'Removing...' : 'Remove Card'}
          </button>
          <p className="text-xs sm:text-sm text-[#4B5563] mt-3 leading-relaxed max-w-xl">
            To add another card, delete your current active card above and link a
            new payment method during checkout or right here.
          </p>
        </div>
      </div>

      {/* Feature footer */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
        <div className="flex items-center gap-3 rounded-[16px] border border-[#F1EFFD] bg-white shadow-[0_6px_20px_rgba(62,32,109,0.05)] px-4 py-3.5">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#F8F7FF] flex items-center justify-center flex-shrink-0">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="w-4 h-4 sm:w-5 sm:h-5 text-[#111827]"
            >
              <rect x="3" y="11" width="18" height="11" rx="2" />
              <path d="M7 11V7a5 5 0 0110 0v4" />
            </svg>
          </div>
          <div>
            <p className="text-sm sm:text-base font-medium text-[#111827]">
              Encrypted Protection
            </p>
            <p className="text-xs sm:text-sm text-[#4B5563]">
              100% Safe token-based transactions
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 rounded-[16px] border border-[#F1EFFD] bg-white shadow-[0_6px_20px_rgba(62,32,109,0.05)] px-4 py-3.5">
          <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-[#F8F7FF] flex items-center justify-center flex-shrink-0">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="currentColor"
              className="w-4 h-4 sm:w-5 sm:h-5 text-[#111827]"
            >
              <path d="M13 2L3 14h7l-1 8 10-12h-7l1-8z" />
            </svg>
          </div>
          <div>
            <p className="text-sm sm:text-base font-medium text-[#111827]">
              Fast 1-Click Checkout
            </p>
            <p className="text-xs sm:text-sm text-[#4B5563]">
              Instant order dispatch approval
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ExistCardDetails;
