'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FaChevronDown } from 'react-icons/fa6';
import { getAllCities, CityResult } from '@/services/auth-service';
import { fieldBase } from './shared';

interface CityDropdownProps {
  value: string;
  onChange: (city: string) => void;
}

/** Searchable city list. Only cities we deliver to can be picked (same rule as signup). */
const CityDropdown = ({ value, onChange }: CityDropdownProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [cities, setCities] = useState<CityResult[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  const [scrollIndicator, setScrollIndicator] = useState({ thumbSize: 100, thumbTop: 0 });

  const updateScrollIndicator = useCallback(() => {
    const list = listRef.current;
    if (!list || list.scrollHeight <= list.clientHeight) {
      setScrollIndicator({ thumbSize: 100, thumbTop: 0 });
      return;
    }
    const thumbSize = Math.max((list.clientHeight / list.scrollHeight) * 100, 12);
    const scrollRatio = list.scrollTop / (list.scrollHeight - list.clientHeight);
    setScrollIndicator({ thumbSize, thumbTop: scrollRatio * (100 - thumbSize) });
  }, []);

  const open = async () => {
    setQuery('');
    setIsOpen(true);
    if (cities.length > 0 || isLoading) return;

    setIsLoading(true);
    try {
      setCities(await getAllCities());
    } catch (error) {
      console.error('Failed to fetch cities:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // Available cities first; the API already returns them A-Z
  const matches = cities
    .filter((c) => c.city.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => Number(b.isAvailable) - Number(a.isAvailable));

  useEffect(() => {
    if (!isOpen) return;
    const frame = requestAnimationFrame(updateScrollIndicator);
    return () => cancelAnimationFrame(frame);
  }, [isOpen, matches.length, updateScrollIndicator]);

  return (
    <div
      className="relative"
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setIsOpen(false);
      }}
    >
      <input
        type="text"
        value={isOpen ? query : value}
        onChange={(e) => {
          setQuery(e.target.value);
          setIsOpen(true);
        }}
        onFocus={open}
        onClick={() => !isOpen && open()}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.preventDefault(); // don't submit the form
          if (e.key === 'Escape') setIsOpen(false);
        }}
        className={`${fieldBase} pr-10 cursor-pointer`}
        placeholder={value || 'Search your city'}
        autoComplete="off"
      />
      <FaChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-[11px] text-[#4B5563] pointer-events-none" />

      {isOpen && (
        <div className="absolute z-20 mt-1 w-full">
        <ul
          ref={listRef}
          tabIndex={-1}
          onScroll={updateScrollIndicator}
          className="relative max-h-[320px] w-full overflow-y-scroll rounded-2xl border border-[#E4E1F5] bg-white p-1 pr-5 shadow-lg [scrollbar-gutter:stable] md:max-h-52 md:pr-1 max-md:[scrollbar-width:none] max-md:[&::-webkit-scrollbar]:hidden"
        >
          {isLoading || matches.length === 0 ? (
            <li className="px-4 py-2 text-[12px] md:text-[14px] text-[#4B5563]">
              {isLoading ? 'Loading cities...' : 'City Not Found'}
            </li>
          ) : (
            matches.map((c) => (
              <li key={c.id}>
                <button
                  type="button"
                  disabled={!c.isAvailable}
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onChange(c.city);
                    setIsOpen(false);
                    (document.activeElement as HTMLElement | null)?.blur();
                  }}
                  className="group w-full flex items-center justify-between gap-2 px-4 py-2 text-left text-[12px] md:text-[14px] text-[#111827] cursor-pointer hover:bg-[#F6F5FD] disabled:text-[#9CA3AF] disabled:cursor-not-allowed disabled:hover:bg-transparent"
                >
                  <span>
                    <span className="font-medium">{c.city}</span>
                    {c.district && (
                      <span className="ml-1 text-[11px] text-gray-400">— {c.district}</span>
                    )}
                  </span>
                  {c.isAvailable ? (
                    <span className="text-[11px] font-medium text-[#229777] opacity-0 transition-opacity group-hover:opacity-100">
                      Available
                    </span>
                  ) : (
                    <span className="text-[11px] text-orange-400">Coming Soon</span>
                  )}
                </button>
              </li>
            ))
          )}
        </ul>
        {scrollIndicator.thumbSize < 100 && (
          <div className="pointer-events-none absolute right-1.5 top-3 bottom-3 z-30 w-2 rounded-full bg-[#E5E7EB] md:hidden" aria-hidden="true">
            <div className="absolute left-0 w-full rounded-full bg-[#6B7280]" style={{ height: `${scrollIndicator.thumbSize}%`, top: `${scrollIndicator.thumbTop}%` }} />
          </div>
        )}
        </div>
      )}
    </div>
  );
};

export default CityDropdown;
