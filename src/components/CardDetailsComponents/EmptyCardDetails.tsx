import React from 'react';
import Image from 'next/image';
import Amex from '../../../public/AMEX.png';

type EmptyCardDetailsProps = {
  onAddCard: () => void;
  busy?: boolean;
};

export const EmptyCardDetails = ({ onAddCard, busy = false }: EmptyCardDetailsProps) => {
  return (
    <div className="w-full flex justify-center pt-6 sm:pt-8">
      <div className="w-full max-w-3xl bg-white rounded-[20px] border border-[#F1EFFD] shadow-[0_8px_30px_rgba(62,32,109,0.06)] px-5 py-10 sm:px-10 sm:py-14 flex flex-col items-center text-center">

        {/* Card Icon with Plus Badge */}
        <div className="relative mb-6">
          <div className="w-20 h-20 sm:w-24 sm:h-24 bg-[#F1EFFD] rounded-2xl flex items-center justify-center shadow-[0_4px_14px_rgba(62,32,109,0.08)]">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              className="w-9 h-9 sm:w-11 sm:h-11 text-[#111827]"
            >
              <rect x="2" y="5" width="20" height="14" rx="2" fill="currentColor" />
              <rect x="2" y="9" width="20" height="3" fill="#4b5563" />
              <circle cx="17" cy="15" r="2" fill="#9ca3af" />
            </svg>
          </div>
          <div className="absolute -bottom-1 -right-1 w-6 h-6 sm:w-7 sm:h-7 rounded-full bg-[#FF6232] border-2 border-white shadow-[0_4px_10px_rgba(255,98,50,0.35)] flex items-center justify-center">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="white"
              strokeWidth="3"
              strokeLinecap="round"
              className="w-3 h-3 sm:w-3.5 sm:h-3.5"
            >
              <line x1="12" y1="5" x2="12" y2="19" />
              <line x1="5" y1="12" x2="19" y2="12" />
            </svg>
          </div>
        </div>

        <h2 className="text-lg sm:text-2xl font-semibold text-[#111827] mb-3">
          No Card Added Yet
        </h2>

        <p className="text-sm sm:text-base text-[#4B5563] max-w-md leading-relaxed mb-6">
          You don't have any saved payment cards linked to your account. Add a
          credit or debit card for faster, friction-free checkout.
        </p>

        {/* Note */}
        <div className="inline-flex items-center gap-2 bg-[#F8F7FF] border border-[#E4E1F5] rounded-full px-3 py-1.5 sm:px-4 sm:py-2 mb-3">
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#FF6232] flex-shrink-0"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="16" x2="12" y2="12" />
            <line x1="12" y1="8" x2="12.01" y2="8" />
          </svg>
          <span className="text-xs sm:text-sm text-[#4B5563]">
            Note: You can save{' '}
            <span className="font-semibold text-[#111827]">1 active card</span> at
            a time
          </span>
        </div>

        <p className="text-xs sm:text-sm text-[#6B7280] max-w-md mb-6 sm:mb-8">
          A Rs. 10.00 verification payment is made when you add a card. Tick "Keep my
          card on file" on the payment page. If you don't, the card isn't saved and
          the Rs. 10.00 is refunded.
        </p>

        {/* Add New Card Button */}
        <button
          onClick={onAddCard}
          disabled={busy}
          className="w-full sm:w-auto sm:min-w-[320px] inline-flex items-center justify-center gap-2 bg-[#FF6232] hover:bg-[#F0521F] active:bg-[#E04A1A] disabled:opacity-60 disabled:cursor-not-allowed text-white font-medium text-sm sm:text-base rounded-full px-6 py-3 sm:py-3.5 shadow-[0_6px_16px_rgba(255,98,50,0.28)] transition-colors duration-200 cursor-pointer"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            className="w-4 h-4"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
          {busy ? 'Redirecting...' : 'Add New Card'}
        </button>

        {/* Supported Footer */}
        <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 mt-6 sm:mt-8">
          <span className="text-[10px] sm:text-xs font-semibold tracking-wider text-[#6B7280] uppercase">
            Supported:
          </span>
          <div className="flex items-center gap-1.5 sm:gap-2">
            <span className="inline-flex items-center justify-center h-5 sm:h-6 px-2 bg-[#F8F7FF] border border-[#E4E1F5] rounded-md text-[10px] sm:text-xs font-bold italic text-[#1A1F71] tracking-tight">
              VISA
            </span>
            <span className="inline-flex items-center justify-center h-5 sm:h-6 w-8 sm:w-9 bg-[#F8F7FF] border border-[#E4E1F5] rounded-md">
              <svg viewBox="0 0 32 20" className="h-3 sm:h-3.5">
                <circle cx="12" cy="10" r="7" fill="#EB001B" />
                <circle cx="20" cy="10" r="7" fill="#F79E1B" fillOpacity="0.9" />
                <path d="M16 4.5a7 7 0 000 11 7 7 0 000-11z" fill="#FF5F00" />
              </svg>
            </span>
            {/* Mastercard span stays as it is */}

            {/* American Express */}
            <span className="inline-flex items-center justify-center h-5 sm:h-6 w-8 sm:w-9 bg-[#F8F7FF] border border-[#E4E1F5] rounded-md">
              <Image
                src={Amex}
                alt="American Express"
                width={16}
                height={16}
                className="h-3.5 sm:h-4 w-auto object-contain rounded-[2px]"
              />
            </span>

            {/* 3D Secure span stays as it is */}
            <span className="inline-flex items-center gap-1 h-5 sm:h-6 px-2 bg-[#F0FDF4] border border-[#DCFCE7] rounded-md text-[10px] sm:text-xs font-medium text-[#15803D]">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                className="w-2.5 h-2.5 sm:w-3 sm:h-3"
              >
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z" />
              </svg>

              3D Secure
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};