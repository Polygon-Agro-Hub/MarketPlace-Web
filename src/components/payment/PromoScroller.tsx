"use client";
import React, { useState, useEffect, useRef } from "react";


const PromoScroller: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const listRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ x: number; scroll: number } | null>(null);
  const [thumb, setThumb] = useState({ width: 100, left: 0 });

  const updateThumb = () => {
    const el = listRef.current;
    if (!el) return;
    setThumb({
      width: (el.clientWidth / el.scrollWidth) * 100,
      left: (el.scrollLeft / el.scrollWidth) * 100,
    });
  };

  useEffect(() => {
    updateThumb();
    window.addEventListener("resize", updateThumb);
    return () => window.removeEventListener("resize", updateThumb);
  }, [children]);

  const stopDrag = () => {
    dragRef.current = null;
  };

  return (
    <div>
      <div
        ref={listRef}
        onScroll={updateThumb}
        className="flex gap-2 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {children}
      </div>

      {thumb.width < 100 && (
        <div
          className="mt-1 cursor-pointer touch-none py-1"
          onPointerDown={(e) => {
            const el = listRef.current;
            if (!el) return;
            e.preventDefault();

            // clicking outside the thumb jumps to that position
            const rect = e.currentTarget.getBoundingClientRect();
            const pos = ((e.clientX - rect.left) / rect.width) * 100;
            if (pos < thumb.left || pos > thumb.left + thumb.width) {
              el.scrollLeft = (pos / 100) * el.scrollWidth - el.clientWidth / 2;
            }

            dragRef.current = { x: e.clientX, scroll: el.scrollLeft };
            e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={(e) => {
            const el = listRef.current;
            if (!el || !dragRef.current) return;
            const ratio = el.scrollWidth / e.currentTarget.clientWidth;
            el.scrollLeft = dragRef.current.scroll + (e.clientX - dragRef.current.x) * ratio;
          }}
          onPointerUp={stopDrag}
          onPointerCancel={stopDrag}
        >
          <div className="h-1.5 rounded-full bg-[#F1F2F4]">
            <div
              className="h-full rounded-full bg-[#C9CCD3] hover:bg-[#FF6338]"
              style={{ width: `${thumb.width}%`, marginLeft: `${thumb.left}%` }}
            />
          </div>
        </div>
      )}
    </div>
  );
};

export default PromoScroller;