"use client";

import { FiCheck, FiX } from "react-icons/fi";

export type SelectionStatus = "include" | "exclude" | "none";
export type SelectionAction = "include" | "exclude";

interface CustomizationItemTileProps {
  displayName: string;
  image: string;
  status: SelectionStatus;
  disabled?: boolean;
  onSelect: (action: SelectionAction) => void;
}

export default function CustomizationItemTile({
  displayName,
  image,
  status,
  disabled = false,
  onSelect,
}: CustomizationItemTileProps) {
  const isIncluded = status === "include";
  const isExcluded = status === "exclude";

  const segmentBase =
    "inline-flex items-center gap-1 rounded-md px-1 py-1 text-[10px] font-semibold transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3E206D]/40 sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs";

  return (
    <div className="flex items-center justify-between gap-2 rounded-xl border border-[#E4E1F5] bg-white px-2.5 py-2 shadow-[0_1px_2px_rgba(16,24,40,0.04)] sm:gap-3 sm:px-4 sm:py-2.5">
      {/* Image + name */}
      <div className="flex min-w-0 items-center gap-2 sm:gap-4">
        <img
          src={image}
          alt={displayName}
          className="h-8 w-9 flex-shrink-0 object-contain sm:h-10 sm:w-12"
          onError={(e) => {
            e.currentTarget.src = "/images/fallback.png";
          }}
        />
        <span
          title={displayName}
          className="truncate text-[11px] font-semibold text-[#0F172A] sm:text-[15px]"
        >
          {displayName}
        </span>
      </div>

      {/* Include / Exclude segmented control */}
      <div
        role="group"
        aria-label={`Preference for ${displayName}`}
        className="flex flex-shrink-0 items-center gap-0.5 rounded-lg border border-[#E4E1F5] bg-[#F7F6FF] p-1 text-sm sm:text-base"
      >
        <button
          type="button"
          disabled={disabled}
          aria-pressed={isIncluded}
          aria-label={`Include ${displayName}`}
          onClick={() => onSelect("include")}
          className={`${segmentBase} ${
            isIncluded
              ? "bg-[#10B981] text-white shadow-sm"
              : "text-[#475569] hover:bg-white"
          }`}
        >
          <FiCheck className="h-3.5 w-3.5" strokeWidth={2.5} />
          Include
        </button>
        <button
          type="button"
          disabled={disabled}
          aria-pressed={isExcluded}
          aria-label={`Exclude ${displayName}`}
          onClick={() => onSelect("exclude")}
          className={`${segmentBase} ${
            isExcluded
              ? "bg-[#EF4444] text-white shadow-sm"
              : "text-[#475569] hover:bg-white"
          }`}
        >
          <FiX className="h-3.5 w-3.5" strokeWidth={2.5} />
          Exclude
        </button>
      </div>
    </div>
  );
}