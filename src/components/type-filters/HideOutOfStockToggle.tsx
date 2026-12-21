import React from "react";

interface HideOutOfStockToggleProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  className?: string;
}

export default function HideOutOfStockToggle({
  checked,
  onChange,
  className = "",
}: HideOutOfStockToggleProps) {
  return (
    <label
      className={`flex shrink-0 cursor-pointer select-none items-center gap-2 ${className}`}
    >
      <span className="whitespace-nowrap text-xs text-[#34343b] sm:text-sm">
        Hide out-of-stock products
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label="Hide out-of-stock products"
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[#ff603d]/40 ${
          checked ? "bg-[#ff603d]" : "bg-[#d4d4dc]"
        }`}
      >
        <span
          className={`inline-block h-4 w-4 rounded-full bg-white shadow transition-transform ${
            checked ? "translate-x-[18px]" : "translate-x-[2px]"
          }`}
        />
      </button>
    </label>
  );
}
