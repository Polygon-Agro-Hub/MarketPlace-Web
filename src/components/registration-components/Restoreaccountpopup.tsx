"use client";

import React from "react";
import { X } from "lucide-react";

interface RestoreAccountPopupProps {
  isOpen: boolean;
  nicNumber: string;
  pastOrders: number;
  memberSince: string | null;
  deletedOn: string | null;
  onContinue: () => void;
  onGoBack: () => void;
  onClose: () => void;
}

const formatMonthYear = (value: string | null): string => {
  if (!value) return "-";
  const d = new Date(value);
  if (isNaN(d.getTime())) return "-";
  return d.toLocaleDateString("en-US", { month: "short", year: "numeric" });
};

const RestoreAccountPopup: React.FC<RestoreAccountPopupProps> = ({
  isOpen,
  nicNumber,
  pastOrders,
  memberSince,
  deletedOn,
  onContinue,
  onGoBack,
  onClose,
}) => {
  if (!isOpen) return null;

  const stats = [
    { value: String(pastOrders), label: "Past Orders" },
    { value: formatMonthYear(memberSince), label: "Member Since" },
    { value: formatMonthYear(deletedOn), label: "Deleted On" },
  ];

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center overflow-y-auto bg-black/40 px-3 py-3 sm:px-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="restore-account-title"
        onClick={(e) => e.stopPropagation()}
        className="relative my-auto max-h-[calc(100dvh-1.5rem)] w-full max-w-[480px] overflow-y-auto rounded-[28px] bg-white px-4 pt-3 pb-4 shadow-xl sm:px-6 sm:pb-5 md:px-5 md:pb-4 xl:px-6 xl:pb-5"
      >
        {/* handle */}
        <div className="mx-auto h-1 w-12 rounded-full bg-gray-300" />

        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-5 top-5 text-gray-500 hover:text-gray-800 cursor-pointer"
        >
          <X size={18} />
        </button>

        {/* Title row */}
        <div className="mt-3 flex items-center gap-2 pr-8 sm:mt-4 sm:gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FFF3D6] sm:h-10 sm:w-10">
            <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[#F59E0B] text-xs font-bold text-white sm:h-6 sm:w-6 sm:text-[13px]">
              !
            </span>
          </div>
          <h3
            id="restore-account-title"
            className="text-base font-semibold leading-tight text-[#111827] sm:text-lg md:text-base xl:text-lg"
          >
            Account Found with Previous Order History
          </h3>
        </div>

        <p className="mt-2 pl-10 text-xs leading-5 text-[#6B7280] sm:mt-3 sm:pl-[52px] sm:text-sm sm:leading-6 md:mt-2 md:pl-11 md:text-xs md:leading-5 xl:mt-3 xl:pl-[52px] xl:text-sm xl:leading-6">
          An existing profile registered under NIC{" "}
          <span className="font-medium text-[#111827]">{nicNumber}</span> was
          located. You can restore this account to keep your order history.
        </p>

        {/* Stats */}
        <div className="mt-4 rounded-2xl border border-[#E5E7EB] bg-[#F8F9FB] p-2.5 sm:mt-5 sm:p-3 md:mt-4 md:p-2.5 xl:mt-5 xl:p-3">
          <div className="grid grid-cols-3 gap-2 sm:gap-3">
            {stats.map((s) => (
              <div
                key={s.label}
                className="rounded-xl border border-[#E5E7EB] bg-white px-1.5 py-2 text-center sm:px-2 sm:py-3"
              >
                <p className="text-base font-bold text-[#111827] sm:text-lg md:text-base xl:text-lg">{s.value}</p>
                <p className="mt-1 text-[11px] text-[#6B7280] sm:text-xs">{s.label}</p>
              </div>
            ))}
          </div>
        </div>

        {/* Actions */}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:mt-5 sm:gap-3 md:mt-4 xl:mt-5">
          <button
            type="button"
            onClick={onGoBack}
            className="cursor-pointer rounded-full border border-[#D1D5DB] bg-white px-2 py-2.5 text-xs font-medium leading-tight text-[#111827] hover:bg-gray-50 sm:py-3 sm:text-sm md:py-2.5 md:text-xs xl:py-3 xl:text-sm"
          >
            Go back &amp; Edit NIC
          </button>
          <button
            type="button"
            onClick={onContinue}
            className="cursor-pointer rounded-full bg-black px-2 py-2.5 text-xs font-medium leading-tight text-white hover:bg-[#222] sm:py-3 sm:text-sm md:py-2.5 md:text-xs xl:py-3 xl:text-sm"
          >
            Continue with Account
          </button>
        </div>

        <p className="mt-3 text-center text-[11px] text-[#6B7280] sm:mt-4 sm:text-xs md:mt-3 xl:mt-4 xl:text-xs">
          Not your account?{" "}
          <a
            href="tel:+94114313433"
            className="text-[#094EE8] underline underline-offset-2"
          >
            Hotline : +94 71 2 795 795
          </a>
        </p>
      </div>
    </div>
  );
};

export default RestoreAccountPopup;