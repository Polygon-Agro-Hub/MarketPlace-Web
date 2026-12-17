"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCircleInfo,
  faCheck,
  faXmark,
  faMinus,
} from "@fortawesome/free-solid-svg-icons";

interface CustomizationHelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

// Styled scrollbar (Chrome/Edge/Safari via ::-webkit, Firefox via scrollbar-*)
const SCROLLBAR =
  "[scrollbar-width:thin] [scrollbar-color:#D1D5DB_transparent] " +
  "[&::-webkit-scrollbar]:w-2 " +
  "[&::-webkit-scrollbar-track]:bg-transparent " +
  "[&::-webkit-scrollbar-thumb]:rounded-full " +
  "[&::-webkit-scrollbar-thumb]:bg-[#D1D5DB] " +
  "[&::-webkit-scrollbar-thumb:hover]:bg-[#9CA3AF]";

export default function CustomizationHelpModal({
  isOpen,
  onClose,
}: CustomizationHelpModalProps) {
  // `document` doesn't exist during server rendering, so only portal after mount
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  // Close on Escape + lock background scroll while open
  useEffect(() => {
    if (!isOpen) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = prevOverflow;
    };
  }, [isOpen, onClose]);

  const scrollRef = useRef<HTMLDivElement>(null);
  const [scrollIndicator, setScrollIndicator] = useState({ thumbSize: 100, thumbTop: 0 });

  const updateScrollIndicator = useCallback(() => {
    const el = scrollRef.current;
    if (!el || el.scrollHeight <= el.clientHeight + 1) {
      setScrollIndicator({ thumbSize: 100, thumbTop: 0 });
      return;
    }
    const thumbSize = Math.max((el.clientHeight / el.scrollHeight) * 100, 12);
    const scrollRatio = el.scrollTop / (el.scrollHeight - el.clientHeight);
    setScrollIndicator({ thumbSize, thumbTop: scrollRatio * (100 - thumbSize) });
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!isOpen || !mounted || !el) return;
    updateScrollIndicator();
    const observer = new ResizeObserver(updateScrollIndicator);
    observer.observe(el);
    Array.from(el.children).forEach((child) => observer.observe(child));
    return () => observer.disconnect();
  }, [isOpen, mounted, updateScrollIndicator]);

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/50 px-7 py-4 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="customization-help-title"
    >
      {/* Card: fixed max height, header + footer stay put, only the middle scrolls */}
      <div
        className="relative flex w-full max-w-[480px] max-h-[72vh] max-h-[72dvh] sm:max-h-[90vh] sm:max-h-[90dvh] flex-col overflow-hidden rounded-3xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header (fixed) */}
        <div className="mx-5 flex flex-shrink-0 items-center justify-between border-b border-[#EEF0F3] pb-4 pt-5 sm:mx-6">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#F1F5F9]">
              <FontAwesomeIcon
                icon={faCircleInfo}
                className="h-4 w-4 text-[#0F172A]"
              />
            </span>
            <h3
              id="customization-help-title"
              className="text-[18px] font-bold text-[#0F172A]"
            >
              How Customization Works
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-[#4B5563] transition-colors hover:bg-[#374151]"
          >
            <FontAwesomeIcon icon={faXmark} className="h-4 w-4 text-white" />
          </button>
        </div>

        {/* Scrollable content */}
        <div className="relative flex min-h-0 flex-1 flex-col">
        <div
          ref={scrollRef}
          onScroll={updateScrollIndicator}
          className={`min-h-0 flex-1 overflow-y-auto overscroll-contain py-4 pl-5 pr-6 sm:px-6 max-md:[scrollbar-width:none] max-md:[&::-webkit-scrollbar]:hidden ${SCROLLBAR}`}
        >
          <div className="space-y-3">
            {/* Include */}
            <div className="rounded-2xl border border-[#D2F6E8] bg-[#E3FFF6] p-4">
              <div className="mb-2 flex items-center gap-3">
                <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-[#0F8F65]">
                  <FontAwesomeIcon
                    icon={faCheck}
                    className="h-3 w-3 text-white"
                  />
                </span>
                <p className="text-[15px] font-bold text-[#0F172A]">
                  Prefer / Include (Green)
                </p>
                <span className="rounded-md bg-[#B8F5E1] px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#0B7A57]">
                  PRIORITY
                </span>
              </div>
              <p className="pl-9 text-[14px] leading-relaxed text-[#1F4D3F]">
                Select products you love and want to receive when you let us
                customize your package including special items you enjoy having.
              </p>
            </div>

            {/* Exclude */}
            <div className="rounded-2xl border border-[#FBD9DC] bg-[#FFF3F3] p-4">
              <div className="mb-2 flex items-center gap-3">
                <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-[#E11D48]">
                  <FontAwesomeIcon
                    icon={faXmark}
                    className="h-3 w-3 text-white"
                  />
                </span>
                <p className="text-[15px] font-bold text-[#0F172A]">
                  Exclude (Red)
                </p>
                <span className="rounded-md bg-[#FFDDE1] px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#BE123C]">
                  NEVER SEND
                </span>
              </div>
              <p className="pl-9 text-[14px] leading-relaxed text-[#7A2E3A]">
                Select items you never want to receive (allergies, dislikes,
                diets). We guarantee they are completely omitted.
              </p>
            </div>

            {/* Neutral */}
            <div className="rounded-2xl border border-[#E2E8F0] bg-[#F8FAFC] p-4">
              <div className="mb-2 flex items-center gap-3">
                <span className="flex h-6 w-6 flex-shrink-0 items-center justify-center rounded-full bg-[#E6FBF3]">
                  <FontAwesomeIcon
                    icon={faMinus}
                    className="h-3 w-3 text-[#0F172A]"
                  />
                </span>
                <p className="text-[15px] font-bold text-[#0F172A]">
                  Unmarked / Neutral
                </p>
                <span className="rounded-md bg-[#E2E8F0] px-2 py-0.5 text-[10px] font-bold tracking-wide text-[#475569]">
                  STANDARD
                </span>
              </div>
              <p className="pl-9 text-[14px] leading-relaxed text-[#475569]">
                Items left off mean standard seasonal packing. We balance your
                box with no particular preference.
              </p>
            </div>
          </div>

          <p className="mt-4 px-2 text-center text-[12px] italic leading-relaxed text-[#475569]">
            "We can only consider these preferences if you allow us to customize
            your package, subject to seasonal supply."
          </p>
        </div>

        {scrollIndicator.thumbSize < 100 && (
          <div
            className="pointer-events-none absolute bottom-3 right-2 top-3 w-1.5 rounded-full bg-[#E5E7EB] md:hidden"
            aria-hidden="true"
          >
            <div
              className="absolute left-0 w-full rounded-full bg-[#9CA3AF]"
              style={{ height: `${scrollIndicator.thumbSize}%`, top: `${scrollIndicator.thumbTop}%` }}
            />
          </div>
        )}
        </div>

        {/* Footer (fixed) */}
        <div className="flex-shrink-0 px-5 pb-5 pt-1 sm:px-6">
          <button
            type="button"
            onClick={onClose}
            className="flex h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#FF6B35] text-[16px] font-semibold text-white shadow-lg shadow-[#FF6B35]/30 transition-colors hover:bg-[#F25A22]"
          >
            Got it
            <FontAwesomeIcon icon={faCheck} className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
}
