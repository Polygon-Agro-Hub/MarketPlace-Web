"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";

interface MobileScrollAreaProps {
  children: React.ReactNode;
  /** Classes for the scrolling element (max height, grid, gaps, padding...) */
  className?: string;
  /** Classes for the outer wrapper */
  wrapperClassName?: string;
  /** Changes whenever the content changes, so the indicator is re-measured */
  contentKey?: unknown;
}

/**
 * Scroll container with a scrollbar that stays visible on mobile. Phone browsers hide
 * native scrollbars, so below md a track + thumb is drawn instead (same look as the
 * CityDropdown indicator). md and up keep the normal browser scrollbar.
 */
const MobileScrollArea: React.FC<MobileScrollAreaProps> = ({
  children,
  className = "",
  wrapperClassName = "",
  contentKey,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [indicator, setIndicator] = useState({ thumbSize: 100, thumbTop: 0 });

  const update = useCallback(() => {
    const el = scrollRef.current;
    if (!el || el.scrollHeight <= el.clientHeight + 1) {
      setIndicator({ thumbSize: 100, thumbTop: 0 });
      return;
    }
    const thumbSize = Math.max((el.clientHeight / el.scrollHeight) * 100, 12);
    const scrollRatio = el.scrollTop / (el.scrollHeight - el.clientHeight);
    setIndicator({ thumbSize, thumbTop: scrollRatio * (100 - thumbSize) });
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    Array.from(el.children).forEach((child) => observer.observe(child));
    return () => observer.disconnect();
  }, [update, contentKey]);

  const scrollable = indicator.thumbSize < 100;

  return (
    <div className={`relative ${wrapperClassName}`}>
      <div
        ref={scrollRef}
        onScroll={update}
        className={`overflow-y-auto max-md:[scrollbar-width:none] max-md:[&::-webkit-scrollbar]:hidden ${
          scrollable ? "max-md:pr-4" : ""
        } ${className}`}
      >
        {children}
      </div>

      {scrollable && (
        <div
          className="pointer-events-none absolute bottom-1 right-0 top-1 w-1.5 rounded-full bg-[#E5E7EB] md:hidden"
          aria-hidden="true"
        >
          <div
            className="absolute left-0 w-full rounded-full bg-[#9CA3AF]"
            style={{ height: `${indicator.thumbSize}%`, top: `${indicator.thumbTop}%` }}
          />
        </div>
      )}
    </div>
  );
};

export default MobileScrollArea;
