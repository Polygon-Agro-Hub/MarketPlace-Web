"use client";

import React, { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";

export interface PackageItemProduct {
  id: number;
  name: string;
  quantity?: number;
  isEnable?: number;
}

interface PackageItemInfoProps {
  name: string;
  quantity: number | string;
  products: PackageItemProduct[];
  isMobile: boolean;
}

const PackageItemInfo: React.FC<PackageItemInfoProps> = ({ name, quantity, products, isMobile }) => {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [mobilePos, setMobilePos] = useState<{
    left: number;
    top: number;
    width: number;
    triggerTop: number;
    triggerBottom: number;
  } | null>(null);

  const handleMobileToggle = () => {
    if (!isMobile) return;
    if (open) {
      setOpen(false);
      return;
    }
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const width = Math.min(260, window.innerWidth - 24);
    const left = Math.min(Math.max(12, rect.left + rect.width / 2 - width / 2), window.innerWidth - width - 12);
    setMobilePos({ left, top: rect.bottom + 8, width, triggerTop: rect.top, triggerBottom: rect.bottom });
    setOpen(true);
  };

  useEffect(() => {
    if (!open || !isMobile || !mobilePos || !tooltipRef.current) return;
    const height = tooltipRef.current.getBoundingClientRect().height;
    const below = mobilePos.triggerBottom + 8;
    const top = below + height <= window.innerHeight - 12 ? below : Math.max(12, mobilePos.triggerTop - height - 8);
    if (top !== mobilePos.top) setMobilePos((current) => (current ? { ...current, top } : current));
  }, [open, isMobile, mobilePos]);

  useEffect(() => {
    if (!open || !isMobile) return;
    const handleOutside = (e: MouseEvent | TouchEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("touchstart", handleOutside);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("touchstart", handleOutside);
    };
  }, [open, isMobile]);

  if (products.length === 0) return null;

  return (
    <div
      className="relative inline-flex"
      ref={wrapperRef}
      onMouseEnter={() => !isMobile && setOpen(true)}
      onMouseLeave={() => !isMobile && setOpen(false)}
    >
      <button
        type="button"
        ref={triggerRef}
        onClick={handleMobileToggle}
        onFocus={() => !isMobile && setOpen(true)}
        onBlur={() => !isMobile && setOpen(false)}
        aria-label={`What is included in ${name}`}
        className="flex h-[16px] w-[16px] shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#1B1D21] text-[10px] font-bold leading-none text-white"
      >
        !
      </button>

      {open && (
        <div
          className={`z-50 ${isMobile ? "fixed" : "absolute left-1/2 top-full -translate-x-1/2 pt-2"}`}
          style={
            isMobile && mobilePos
              ? {
                  left: mobilePos.left,
                  top: mobilePos.top,
                  width: mobilePos.width,
                  maxHeight: "calc(100dvh - 24px)",
                  overflowY: "auto",
                }
              : undefined
          }
        >
          <div
            ref={tooltipRef}
            className="relative w-full rounded-2xl border border-[#ECEAF5] bg-white p-3.5 text-left shadow-[0_10px_30px_rgba(30,20,70,0.12)] md:w-[260px]"
          >
            <div className="flex items-start justify-between gap-2 border-b border-[#F0EEF7] pb-2.5">
              <div className="flex items-start gap-2">
                <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#E6F7F0] text-[10px] text-[#12806A]">
                  ✓
                </span>
                <p className="text-[12px] font-semibold leading-tight text-[#1B1D21]">What are included in {name}?</p>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="shrink-0 cursor-pointer rounded-full bg-[#F1F2F4] p-0.5 text-[#626D76] hover:text-black"
              >
                <X className="h-3 w-3" />
              </button>
            </div>

            <p className="mt-2.5 text-[11px] leading-snug text-[#626D76]">
              We include {quantity} of these products from time to time, depending on the season.
            </p>

            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {products.map((p) => (
                <span
                  key={p.id}
                  className="rounded-full bg-[#E6F7F0] px-3 py-1 text-[11px] font-medium text-[#12806A]"
                >
                  {p.name}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default PackageItemInfo;
