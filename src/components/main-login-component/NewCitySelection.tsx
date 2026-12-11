"use client";
import React, {
  useState,
  useRef,
  useEffect,
  useCallback,
  useMemo,
} from "react";
import {
  ArrowRight,
  ChevronDown,
  CircleHelp,
  Info,
  Loader2,
  MapPin,
  Phone,
  XCircle,
} from "lucide-react";
import {
  searchCities,
  getAllCities,
  CityResult,
} from "@/services/auth-service";
import ErrorPopup from "@/components/toast-messages/error-message";
// import { Plus_Jakarta_Sans, Roboto } from "next/font/google";

type CityStatus = "idle" | "not-found" | "available" | "unavailable";

// const jakarta = Plus_Jakarta_Sans({
//   subsets: ["latin"],
//   weight: ["400", "500", "600", "700", "800"],
// });

// const roboto = Roboto({
//   subsets: ["latin"],
//   weight: ["400", "500", "700"],
// });

interface CitySelectionProps {
  onCityConfirmed: (city: CityResult) => void;
  initialCity?: CityResult | null;
}

// Available cities first (A–Z), then Coming Soon cities (A–Z)
const sortCities = (cities: CityResult[]): CityResult[] =>
  [...cities].sort((a, b) => {
    if (a.isAvailable !== b.isAvailable) return a.isAvailable ? -1 : 1;
    return a.city.localeCompare(b.city, undefined, { sensitivity: "base" });
  });

export default function CitySelection({
  onCityConfirmed,
  initialCity = null,
}: CitySelectionProps) {
  const [searchTerm, setSearchTerm] = useState(initialCity?.city ?? "");
  const [results, setResults] = useState<CityResult[]>([]);
  const [allCities, setAllCities] = useState<CityResult[]>([]);
  const [selectedCity, setSelectedCity] = useState<CityResult | null>(initialCity);
  const [status, setStatus] = useState<CityStatus>(
    initialCity ? (initialCity.isAvailable ? "available" : "unavailable") : "idle",
  );
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingAll, setIsLoadingAll] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [showCityRequiredError, setShowCityRequiredError] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const cityListRef = useRef<HTMLUListElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [scrollIndicator, setScrollIndicator] = useState({ thumbSize: 100, thumbTop: 0 });

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(e.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleArrowClick = useCallback(async () => {
    if (isDropdownOpen) {
      setIsDropdownOpen(false);
      return;
    }
    if (allCities.length > 0) {
      setResults(allCities);
      setIsDropdownOpen(true);
      inputRef.current?.focus();
      return;
    }

    setIsLoadingAll(true);
    setIsDropdownOpen(true);
    inputRef.current?.focus();

    try {
      const cities = await getAllCities();
      setAllCities(cities);
      setResults(cities);
    } catch {
      setResults([]);
    } finally {
      setIsLoadingAll(false);
    }
  }, [isDropdownOpen, allCities]);

  const handleSearch = useCallback(
    (value: string) => {
      const sanitizedValue = value.replace(/[^\p{L}\p{M}\p{N}\s'-]/gu, "");
      setSearchTerm(sanitizedValue);
      setSelectedCity(null);
      setStatus("idle");
      setHasSearched(false);

      if (debounceRef.current) clearTimeout(debounceRef.current);

      if (!sanitizedValue.trim()) {
        setResults(allCities);
        setIsDropdownOpen(allCities.length > 0);
        setIsSearching(false);
        return;
      }

      setIsSearching(true);
      setIsDropdownOpen(true);

      debounceRef.current = setTimeout(async () => {
        try {
          const cities = await searchCities(sanitizedValue);
          setResults(cities);
          setHasSearched(true);
          if (cities.length === 0) setStatus("not-found");
        } catch {
          setResults([]);
          setHasSearched(true);
          setStatus("not-found");
        } finally {
          setIsSearching(false);
        }
      }, 350);
    },
    [allCities],
  );

  const handleSelectCity = (city: CityResult) => {
    setSelectedCity(city);
    setSearchTerm(city.city);
    setIsDropdownOpen(false);
    setResults([]);
    setHasSearched(false);
    setStatus(city.isAvailable ? "available" : "unavailable");
  };

  const handleClear = () => {
    setSearchTerm("");
    setSelectedCity(null);
    setStatus("idle");
    setResults(allCities);
    setHasSearched(false);
    setIsDropdownOpen(allCities.length > 0);
    inputRef.current?.focus();
  };

  const handleConfirm = () => {
    if (!selectedCity) {
      setShowCityRequiredError(true);
      return;
    }

    if (selectedCity.isAvailable) {
      onCityConfirmed(selectedCity);
    }
  };

  const isConfirmDisabled = status === "unavailable" || status === "not-found";
  const showSpinner = isSearching || isLoadingAll;
  const displayList = useMemo(() => sortCities(results), [results]);

  const updateScrollIndicator = useCallback(() => {
    const list = cityListRef.current;
    if (!list || list.scrollHeight <= list.clientHeight) {
      setScrollIndicator({ thumbSize: 100, thumbTop: 0 });
      return;
    }

    const thumbSize = Math.max((list.clientHeight / list.scrollHeight) * 100, 12);
    const scrollRange = list.scrollHeight - list.clientHeight;
    const scrollRatio = list.scrollTop / scrollRange;
    setScrollIndicator({
      thumbSize,
      thumbTop: scrollRatio * (100 - thumbSize),
    });
  }, []);

  useEffect(() => {
    if (!isDropdownOpen) return;
    const frame = requestAnimationFrame(updateScrollIndicator);
    return () => cancelAnimationFrame(frame);
  }, [displayList.length, isDropdownOpen, updateScrollIndicator]);

  return (
    // Mobile: bordered rounded card. Desktop (md+): plain, no border.
    <div className="w-full rounded-[24px] border border-[#E4DDFB] bg-white p-4 shadow-[0_4px_20px_rgba(99,102,241,0.08)] sm:p-5 md:rounded-none md:border-0 md:p-0 md:shadow-none">
      <style jsx>{`
        @media (min-width: 768px) and (max-height: 700px) {
          .signup-city-hotline {
            margin-block: 0.75rem;
            padding-block: 0.375rem;
            font-size: 0.75rem;
          }

          .signup-city-info-card {
            margin-bottom: 0.75rem;
            padding: 0.75rem;
            border-radius: 1rem;
          }

          .signup-city-info-row {
            gap: 0.5rem;
          }

          .signup-city-info-icon {
            width: 1.5rem;
            height: 1.5rem;
            border-radius: 0.5rem;
          }

          .signup-city-info-icon svg {
            width: 0.875rem;
            height: 0.875rem;
          }

          .signup-city-info-title {
            margin-bottom: 0.25rem;
            font-size: 0.8125rem;
            line-height: 1.25;
          }

          .signup-city-info-copy {
            font-size: 0.75rem;
            line-height: 1.45;
          }

          .signup-city-continue {
            gap: 0.5rem;
            padding-block: 0.625rem;
            font-size: 0.9375rem;
          }

        }

        @media (max-width: 767px) {
          .city-dropdown-scroll {
            -ms-overflow-style: none;
            scrollbar-width: none;
          }

          .city-dropdown-scroll::-webkit-scrollbar {
            display: none;
          }
        }
      `}</style>
      <div className="w-full font-[Inter,sans-serif]">
        {/* ── Header ── */}
        <div className="flex items-start justify-between gap-2 md:gap-3">
          <h1 className={`text-[24px] font-[700] text-[#161C26] leading-tight`}>
            Create your account
          </h1>
          <span className="mt-0.5 inline-flex flex-shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-[#FF6B35] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#FF6B35] md:mt-1 md:gap-2 md:px-4 md:py-1.5 md:text-sm">
            <span className="h-1 w-1 rounded-full bg-[#FF6B35] md:h-2 md:w-2" />
            Step 1 of 2
          </span>
        </div>
        <p className={`text-[13px] text-[#475469] mt-1 mb-8`}>
          Confirm your delivery zone to browse fresh harvest produce.
        </p>

        {/* ── City selection card ── */}
        <div
          ref={dropdownRef}
          className="rounded-2xl border border-[#E4DDFB] bg-white p-3 shadow-[0_2px_10px_rgba(139,92,246,0.08)] md:rounded-3xl md:p-5"
        >
          <div className="mb-3 flex items-center gap-2 md:mb-4 md:gap-3">
            <div className="flex h-5 w-5 items-center justify-center rounded-full bg-[#FF6B35] md:h-7 md:w-7">
              <MapPin
                size={12}
                className="text-white md:hidden"
                strokeWidth={2.5}
              />
              <MapPin
                size={15}
                className="hidden text-white md:block"
                strokeWidth={2.5}
              />
            </div>
            <span className={`text-[11px] font-bold uppercase tracking-wide text-[#111827] md:text-sm`}>
              Select Your City
            </span>
          </div>

          {/* Pill input */}
          <div
            onClick={() => inputRef.current?.focus()}
            className="flex items-center gap-2 rounded-full border border-[#DDD6FE] bg-[#F7F5FF] px-4 py-2.5 transition focus-within:border-[#FF6B35] focus-within:ring-2 focus-within:ring-[#FF6B35]/20 md:px-5 md:py-3"
          >
            <input
              ref={inputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => handleSearch(e.target.value)}
              onFocus={() => {
                if (
                  !isDropdownOpen &&
                  (results.length > 0 || allCities.length > 0)
                ) {
                  setResults(searchTerm.trim() ? results : allCities);
                  setIsDropdownOpen(true);
                }
              }}
              placeholder="Choose your delivery area..."
              className="min-w-0 flex-1 border-none bg-transparent text-sm text-[#111827] placeholder-[#6B7280] outline-none md:text-base"
            />

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (searchTerm) {
                  handleClear();
                } else {
                  handleArrowClick();
                }
              }}
              className="flex-shrink-0 cursor-pointer text-[#111827] transition-colors hover:text-[#8639FF]"
              aria-label={searchTerm ? "Clear" : "Show all cities"}
            >
              {showSpinner ? (
                <Loader2 size={18} className="animate-spin text-[#8639FF]" />
              ) : searchTerm ? (
                <XCircle size={18} className="text-gray-400" />
              ) : (
                <ChevronDown
                  size={18}
                  className={`transition-transform duration-200 ${isDropdownOpen ? "rotate-180" : ""}`}
                />
              )}
            </button>
          </div>

          {/* Dropdown */}
          {isDropdownOpen && (
            <div className="mt-3">
              {showSpinner ? (
                <div className="flex items-center gap-2 px-3 py-3 text-sm text-gray-500">
                  <Loader2 size={14} className="animate-spin" />
                  {isLoadingAll ? "Loading cities..." : "Searching..."}
                </div>
              ) : hasSearched && displayList.length === 0 ? (
                <div className="rounded-2xl bg-[#F2F2F6] px-4 py-3 text-sm text-[#4C5160]">
                  City Not Found
                </div>
              ) : displayList.length === 0 ? null : (
                <div className="relative">
                <ul
                  ref={cityListRef}
                  onScroll={updateScrollIndicator}
                  className="city-dropdown-scroll max-h-[320px] pr-5 sm:max-h-[360px] md:max-h-52 overflow-y-scroll [scrollbar-gutter:stable] rounded-2xl border border-[#EEE9F5] bg-white p-1"
                >
                  {displayList.map((city) => (
                    <li key={city.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectCity(city)}
                        className="group flex w-full cursor-pointer items-center justify-between rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-[#F7F5FF]"
                      >
                        <div>
                          <span className="font-medium text-gray-800">
                            {city.city}
                          </span>
                          {city.district && (
                            <span className="ml-1 text-xs text-gray-400">
                              — {city.district}
                            </span>
                          )}
                        </div>
                        {city.isAvailable ? (
                          <span className="text-xs font-medium text-[#229777] opacity-0 transition-opacity group-hover:opacity-100">
                            Available
                          </span>
                        ) : (
                          <span className="text-xs font-medium text-orange-400 opacity-0 transition-opacity group-hover:opacity-100">
                            Coming Soon
                          </span>
                        )}
                      </button>
                    </li>
                  ))}
                </ul>
                {scrollIndicator.thumbSize < 100 && (
                  <div className="pointer-events-none absolute right-1.5 top-3 bottom-3 w-2 rounded-full bg-[#E5E7EB] md:hidden" aria-hidden="true">
                    <div
                      className="absolute left-0 w-full rounded-full bg-[#6B7280]"
                      style={{
                        height: `${scrollIndicator.thumbSize}%`,
                        top: `${scrollIndicator.thumbTop}%`,
                      }}
                    />
                  </div>
                )}
                </div>
              )}
            </div>
          )}

          {/* Status banners */}
          {status === "available" && selectedCity && (
            <div className="mt-3 flex items-center gap-2 rounded-2xl border border-[#D2ECE1] bg-[#EEFAF3] px-3 py-2 md:px-4 md:py-2.5">
              <Info size={16} className="flex-shrink-0 text-[#229777]" />
              <p className="text-[13px] font-medium text-[#229777] md:text-sm">
                Great news! We deliver to {selectedCity.city}!
              </p>
            </div>
          )}

          {status === "unavailable" && selectedCity && (
            <div className="mt-3 flex items-start gap-2 rounded-2xl border border-[#FFDCB5] bg-[#FEF6ED] px-3 py-2 md:px-4 md:py-2.5">
              <Info size={16} className="mt-0.5 flex-shrink-0 text-[#EC6821]" />
              <p className="text-[13px] text-[#EC6821] md:text-sm">
                Delivery not available in {selectedCity.city} yet, but
                we&apos;re working on it and coming to your area soon!
              </p>
            </div>
          )}
        </div>

        {/* ── Hotline pill ── */}
        <div className="signup-city-hotline my-4 flex justify-center md:my-5">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#DCE3EC] bg-[#F1F5F9] px-4 py-2 text-xs text-[#374151] md:px-5 md:py-2.5 md:text-sm">
            <Phone size={14} className="text-[#4B5563]" />
            <span>
              Need Help? <span className="mx-0.5 text-gray-400 md:mx-1">|</span>
              <strong className="font-bold text-[#111827]">
                Hotline: +94 71 2 795 795
              </strong>
            </span>
          </div>
        </div>

        {/* ── Can't find your city ── */}
        <div className="signup-city-info-card mb-4 rounded-2xl bg-[#F8F7FF] p-4 md:mb-5 md:rounded-3xl md:p-5">
          <div className="signup-city-info-row flex items-start gap-3 md:gap-4">
            <div className="signup-city-info-icon flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-[#13805F] md:h-8 md:w-8">
              <CircleHelp size={16} className="text-white" />
            </div>
            <div>
              <p className="signup-city-info-title mb-1.5 text-sm font-semibold text-[#111827] md:mb-2 md:text-base">
                Can&apos;t find your city?
              </p>
              <p className="signup-city-info-copy text-[13px] leading-relaxed text-[#1F2937] md:text-[15px]">
                We&apos;re expanding our delivery network every day!
                <br />
                If your city isn&apos;t listed, please contact our support team
                and we&apos;ll notify you as soon as we deliver in your area.
              </p>
            </div>
          </div>
        </div>

        {/* ── Important Delivery Zone Policy ── */}
        <div className="signup-city-info-card mb-5 rounded-2xl bg-[#F0FBF5] p-4 md:mb-6 md:rounded-3xl md:p-5">
          <div className="signup-city-info-row flex items-start gap-3 md:gap-4">
            <div className="signup-city-info-icon flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-lg bg-[#13805F] md:h-8 md:w-8">
              <Info size={16} className="text-white" />
            </div>
            <div>
              <p className="signup-city-info-title mb-1.5 text-sm font-semibold text-[#0B4F3A] md:mb-2 md:text-base">
                Important Delivery Zone Policy
              </p>
              <p className="signup-city-info-copy text-[13px] leading-relaxed text-[#4B5563] md:text-[15px]">
                Please select your actual delivery location carefully to ensure
                accurate product availability and delivery coverage.{" "}
                <strong className="font-bold text-[#374151]">
                  You will only be able to change this location after your first
                  successful delivery.
                </strong>{" "}
                Any location changes will require assistance from our support
                team.
              </p>
            </div>
          </div>
        </div>

        {/* ── CTA ── */}
        <button
          type="button"
          onClick={handleConfirm}
          disabled={isConfirmDisabled}
          className={`signup-city-continue flex w-full items-center justify-center gap-2 rounded-full py-3 text-[15px] font-semibold transition-all duration-200 md:py-4 md:text-lg ${
            isConfirmDisabled
              ? "cursor-not-allowed bg-[#EBEEF2] text-gray-500"
              : "cursor-pointer bg-[#FF6B35] text-white shadow-md hover:bg-[#F25A22]"
          }`}
        >
          Continue to Personal Details
          <ArrowRight size={18} />
        </button>
      </div>

      <ErrorPopup
        isVisible={showCityRequiredError}
        onClose={() => setShowCityRequiredError(false)}
        title="City is required!"
        description="Please select your city to continue shopping."
      />
    </div>
  );
}
