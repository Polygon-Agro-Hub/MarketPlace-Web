"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import {
  useForm,
  SubmitHandler,
  UseFormRegister,
  FieldErrors,
  UseFormSetValue,
} from "react-hook-form";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import { FaAngleDown, FaRegEdit, FaTrash } from "react-icons/fa";
import {
  fetchBillingDetails,
  saveBillingDetails,
  deleteBillingAddress,
  fetchCities,
  fetchProfile,
  searchCities,
  getAllCities,
  UserAddressEntry,
  CityOption,
  CityResult,
} from "@/services/auth-service";
import SuccessPopup from "@/components/toast-messages/success-message";
import ErrorPopup from "@/components/toast-messages/error-message";
import Loader from "@/components/loader-spinner/Loader";
import GeoLocationModal from "@/components/delivery-map/GeoLocationModal";
import {
  cardTitleClass,
  cardSubTitleClass,
  labelClass,
  fieldBase,
  codeBoxClass,
  errorClass,
  primaryBtn,
  secondaryBtn,
} from "@/components/profile/personal-details/shared";
import {
  LocateFixed,
  MoreVertical,
  Plus,
  Heart,
  MapPin,
  ExternalLink,
  ChevronLeft,
  Info,
  Loader2,
  ChevronDown,
  XCircle,
} from "lucide-react";

type BillingFormData = {
  saveAs: string;
  billingTitle: string;
  billingName: string;
  houseNo: string;
  buildingNo: string;
  buildingType: string;
  apartmentName?: string;
  flatNumber?: string;
  apartmentFloor?: string;
  apartmentHouseNo?: string;
  houseStreet: string;
  houseCity: string;
  apartmentStreet: string;
  apartmentCity: string;
  phonecode1: string;
  phone1: string;
  phonecode2?: string;
  phone2?: string;
  geoLatitude?: number | null;
  geoLongitude?: number | null;
};

const EMPTY_FORM: BillingFormData = {
  saveAs: "",
  billingTitle: "",
  billingName: "",
  houseNo: "",
  buildingNo: "",
  buildingType: "",
  apartmentName: "",
  flatNumber: "",
  apartmentFloor: "",
  apartmentHouseNo: "",
  houseStreet: "",
  houseCity: "",
  apartmentStreet: "",
  apartmentCity: "",
  phonecode1: "+94",
  phone1: "",
  phonecode2: "+94",
  phone2: "",
  geoLatitude: null,
  geoLongitude: null,
};

const capitalizeWordInitials = (value: string): string =>
  value.replace(/(^|\s)([a-z])/g, (_, whitespace: string, letter: string) =>
    `${whitespace}${letter.toUpperCase()}`,
  );

type CapitalizedBillingField =
  | "saveAs"
  | "billingName"
  | "houseStreet"
  | "apartmentName"
  | "apartmentStreet";

interface CustomDropdownProps {
  register: UseFormRegister<BillingFormData>;
  setValue: UseFormSetValue<BillingFormData>;
  name: keyof BillingFormData;
  value: string | undefined;
  errors?: FieldErrors<BillingFormData>;
  options: { value: string; label: string; countryCode?: string }[];
  placeholder: string;
  withSearch?: boolean;
  maxVisibleItems?: number;
  disabled?: boolean;
  hideArrow?: boolean;
}

const CustomDropdown = ({
  register,
  setValue,
  name,
  value,
  errors,
  options,
  placeholder,
  withSearch = false,
  maxVisibleItems = 6,
  disabled = false,
  hideArrow = false,
}: CustomDropdownProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
        setSearchTerm("");
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelect = (optionValue: string) => {
    setValue(name, optionValue, { shouldValidate: true });
    setIsOpen(false);
    setSearchTerm("");
  };

  const filteredOptions = withSearch
    ? options.filter((option) =>
      option.label.toLowerCase().includes(searchTerm.toLowerCase()),
    )
    : options;

  const selectedOption = options.find((opt) => opt.value === value);

  return (
    <div className="relative cursor-pointer" ref={dropdownRef}>
      <input type="hidden" {...register(name)} />
      <div
        className={`appearance-none border border-[#E4E1F5] bg-[#F8F7FF] rounded-full pl-4 pr-8 w-full h-[42px] text-[12px] md:text-[14px] flex items-center justify-between ${value ? "text-[#111827]" : "text-[#8787AC]"} ${disabled
          ? "cursor-not-allowed opacity-70"
          : hideArrow
            ? "cursor-default"
            : "cursor-pointer"
          }`}
        onClick={() => !disabled && !hideArrow && setIsOpen(!isOpen)}
      >
        <span className="flex items-center gap-2">
          {selectedOption?.countryCode && (
            <img
              src={`https://flagcdn.com/24x18/${selectedOption.countryCode.toLowerCase()}.png`}
              alt={selectedOption.countryCode}
              className="w-5 h-4 object-cover"
            />
          )}
          <span>{(value && selectedOption?.label) || placeholder}</span>
        </span>
        {!disabled && !hideArrow && (
          <FaAngleDown className="absolute right-3 top-1/2 -translate-y-1/2 text-[#111827] text-xs pointer-events-none" />
        )}
      </div>
      {isOpen && !disabled && (
        <div className="absolute z-10 w-full min-w-[80px] bg-white border border-[#E4E1F5] rounded-xl mt-1 shadow-lg overflow-hidden">
          {withSearch && (
            <div className="p-2 border-b border-[#E4E1F5]">
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search..."
                className="w-full px-3 py-2 text-xs md:text-sm border border-[#E4E1F5] rounded-full focus:outline-none focus:border-[#FF6232]"
                onClick={(e) => e.stopPropagation()}
              />
            </div>
          )}
          <ul
            key={searchTerm}
            className={`overflow-y-auto ${withSearch ? "max-h-[240px]" : ""}`}
            style={{ maxHeight: `${maxVisibleItems * 40}px` }}
          >
            {filteredOptions.length > 0 ? (
              filteredOptions.map((option, index) => (
                <li
                  key={`${option.value}-${index}`}
                  className={`px-3 py-2 text-[12px] md:text-[14px] cursor-pointer hover:bg-[#FFF4F0] flex items-center gap-2 ${option.value === value ? "text-[#FF6232] font-medium" : "text-[#111827]"}`}
                  onClick={() => handleSelect(option.value)}
                >
                  {option.countryCode && (
                    <img
                      src={`https://flagcdn.com/24x18/${option.countryCode.toLowerCase()}.png`}
                      alt={option.countryCode}
                      className="w-5 h-4 object-cover"
                    />
                  )}
                  <span>{option.label}</span>
                </li>
              ))
            ) : (
              <li className="p-2 text-[12px] md:text-[14px] text-gray-500 text-center flex items-center justify-center gap-2">
                <Info size={14} />
                City not found.
              </li>
            )}
          </ul>
        </div>
      )}
      <p className="text-red-500 text-xs">{errors?.[name]?.message}</p>
    </div>
  );
};

interface CityDropdownProps {
  value: string;
  onSelect: (city: CityResult) => void;
  onClear: () => void;
  placeholder?: string;
  disabled?: boolean;
}

const CityDropdown = ({
  value,
  onSelect,
  onClear,
  placeholder = "Search your city",
  disabled = false,
}: CityDropdownProps) => {
  const [searchTerm, setSearchTerm] = useState(value || "");
  const [results, setResults] = useState<CityResult[]>([]);
  const [allCities, setAllCities] = useState<CityResult[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingAll, setIsLoadingAll] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);

  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const searchSeqRef = useRef(0);
  const skipSyncRef = useRef(false);
  const cityListRef = useRef<HTMLUListElement>(null);
  const [scrollIndicator, setScrollIndicator] = useState({ thumbSize: 100, thumbTop: 0 });

  useEffect(() => {
    if (skipSyncRef.current) {
      skipSyncRef.current = false;
      return;
    }
    setSearchTerm(value || "");
  }, [value]);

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
    if (disabled) return;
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
      const fetched = await getAllCities();
      setAllCities(fetched);
      setResults(fetched);
    } catch {
      setResults([]);
    } finally {
      setIsLoadingAll(false);
    }
  }, [isDropdownOpen, allCities, disabled]);

  const handleSearch = useCallback(
    (val: string) => {
      setSearchTerm(val);
      setHasSearched(false);
      skipSyncRef.current = true;
      onClear();

      if (debounceRef.current) clearTimeout(debounceRef.current);

      const seq = ++searchSeqRef.current;

      if (!val.trim()) {
        setResults(allCities);
        setIsDropdownOpen(allCities.length > 0);
        setIsSearching(false);
        return;
      }

      setIsSearching(true);
      setIsDropdownOpen(true);

      debounceRef.current = setTimeout(async () => {
        try {
          const fetched = await searchCities(val);
          if (seq !== searchSeqRef.current) return;
          setResults(fetched);
          setHasSearched(true);
        } catch {
          if (seq !== searchSeqRef.current) return;
          setResults([]);
          setHasSearched(true);
        } finally {
          if (seq === searchSeqRef.current) setIsSearching(false);
        }
      }, 350);
    },
    [allCities, onClear],
  );

  const handleSelectCity = (city: CityResult) => {
    setSearchTerm(city.city);
    setIsDropdownOpen(false);
    setResults([]);
    setHasSearched(false);
    skipSyncRef.current = true;
    onSelect(city);
  };

  const handleClear = () => {
    setSearchTerm("");
    setResults(allCities);
    setHasSearched(false);
    setIsDropdownOpen(allCities.length > 0);
    inputRef.current?.focus();
    skipSyncRef.current = true;
    onClear();
  };

  const showSpinner = isSearching || isLoadingAll;
  const displayList = results;

  const updateScrollIndicator = useCallback(() => {
    const list = cityListRef.current;
    if (!list || list.scrollHeight <= list.clientHeight) {
      setScrollIndicator({ thumbSize: 100, thumbTop: 0 });
      return;
    }

    const thumbSize = Math.max((list.clientHeight / list.scrollHeight) * 100, 12);
    const scrollRatio = list.scrollTop / (list.scrollHeight - list.clientHeight);
    setScrollIndicator({ thumbSize, thumbTop: scrollRatio * (100 - thumbSize) });
  }, []);

  useEffect(() => {
    if (!isDropdownOpen) return;
    const frame = requestAnimationFrame(updateScrollIndicator);
    return () => cancelAnimationFrame(frame);
  }, [displayList.length, isDropdownOpen, updateScrollIndicator]);

  return (
    <div className="relative" ref={dropdownRef}>
      <div
        className={`flex items-center gap-2 border border-[#E4E1F5] bg-[#F8F7FF] rounded-full h-[42px] pl-4 pr-3 transition ${disabled
          ? "cursor-not-allowed opacity-70"
          : "focus-within:border-[#FF6232]"
          }`}
      >
        <input
          ref={inputRef}
          type="text"
          value={searchTerm}
          disabled={disabled}
          onChange={(e) => handleSearch(e.target.value)}
          onFocus={() => {
            if (disabled) return;
            if (
              !isDropdownOpen &&
              (results.length > 0 || allCities.length > 0)
            ) {
              setResults(searchTerm.trim() ? results : allCities);
              setIsDropdownOpen(true);
            }
          }}
          placeholder={placeholder}
          className="flex-1 min-w-0 text-[12px] md:text-[14px] placeholder:text-[#8787AC] text-[#111827] placeholder:text-[#8787AC] bg-transparent border-none outline-none disabled:cursor-not-allowed"
        />

        {!disabled && (
          <button
            type="button"
            onClick={() => (searchTerm ? handleClear() : handleArrowClick())}
            className="flex-shrink-0 text-[#111827] hover:text-[#FF6232] transition-colors cursor-pointer"
            aria-label={searchTerm ? "Clear" : "Show all cities"}
          >
            {showSpinner ? (
              <Loader2 size={16} className="animate-spin text-[#FF6232]" />
            ) : searchTerm ? (
              <XCircle size={16} />
            ) : (
              <ChevronDown
                size={16}
                className={`transition-transform duration-200 ${isDropdownOpen ? "rotate-180" : ""
                  }`}
              />
            )}
          </button>
        )}
      </div>

      {isDropdownOpen && !disabled && (
        <div className="absolute z-10 w-full bg-white border border-[#E4E1F5] rounded-xl mt-1 shadow-lg overflow-hidden">
          {showSpinner ? (
            <div className="py-3 px-3 flex items-center gap-2 text-sm text-gray-500">
              <Loader2 size={14} className="animate-spin" />
              {isLoadingAll ? "Loading cities..." : "Searching..."}
            </div>
          ) : hasSearched && displayList.length === 0 ? (
            <div className="py-3 px-3 text-sm text-gray-400 flex items-center gap-2">
              <Info size={14} />
              City Not Found
            </div>
          ) : displayList.length === 0 ? null : (
            <div className="relative">
            <ul
              ref={cityListRef}
              onScroll={updateScrollIndicator}
              className="max-h-[420px] overflow-y-scroll rounded-xl pr-5 [scrollbar-gutter:stable] sm:max-h-[420px] md:max-h-52 md:pr-0 max-md:[scrollbar-width:none] max-md:[&::-webkit-scrollbar]:hidden"
            >
              {displayList.map((city) => (
                <li key={city.id}>
                  <button
                    type="button"
                    onClick={() => handleSelectCity(city)}
                    className="w-full text-left px-3 py-2 text-sm hover:bg-[#FFF4F0] flex items-center justify-between group transition-colors cursor-pointer"
                  >
                    <div>
                      <span className="font-medium text-gray-800">
                        {city.city}
                      </span>
                      {city.district && (
                        <span className="text-xs text-gray-400 ml-1">
                          — {city.district}
                        </span>
                      )}
                    </div>
                    {city.isAvailable ? (
                      <span className="text-xs text-[#2E7D32] font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                        Available
                      </span>
                    ) : (
                      <span className="text-xs text-orange-400 font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                        Coming soon
                      </span>
                    )}
                  </button>
                </li>
              ))}
            </ul>
            {displayList.length > 0 && (
              <div className="pointer-events-none absolute right-1.5 top-2 bottom-2 z-30 w-2.5 rounded-full bg-[#D1D5DB] md:hidden" aria-hidden="true">
                <div
                  className="absolute left-0 w-full min-h-8 rounded-full bg-[#4B5563]"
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
    </div>
  );
};

const BillingDetailsForm = () => {
  const token = useSelector((state: RootState) => state.auth.token);

  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [showCancelSuccessPopup, setShowCancelSuccessPopup] = useState(false);
  const [showErrorPopup, setShowErrorPopup] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [initialFormData, setInitialFormData] =
    useState<BillingFormData | null>(null);
  const [addressBook, setAddressBook] = useState<UserAddressEntry[]>([]);
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(
    null,
  );
  const [isEditingAddress, setIsEditingAddress] = useState(false);
  const [openAddressMenuId, setOpenAddressMenuId] = useState<number | null>(
    null,
  );
  
  const [expandedAddressIds, setExpandedAddressIds] = useState<number[]>([]);

  const toggleAddressDetails = (id: number) =>
    setExpandedAddressIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  const [isLoading, setIsLoading] = useState(false);
  const [cities, setCities] = useState<CityOption[]>([]);
  const [hasFormChanged, setHasFormChanged] = useState(false);
  const [isGeoModalOpen, setIsGeoModalOpen] = useState(false);
  const [mapCenter, setMapCenter] = useState<[number, number]>([
    6.9271, 79.8612,
  ]);
  const [isViewingLocation, setIsViewingLocation] = useState(false);
  const [hasGeoLocation, setHasGeoLocation] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const addressBookMenuRef = useRef<HTMLDivElement>(null);
  const [addressPendingDelete, setAddressPendingDelete] =
    useState<UserAddressEntry | null>(null);
  const selectedAddressIdRef = useRef<number | null>(null);
  const [isAvalabaleChange, setIsAvalabaleChange] = useState(false);
  const [signupCity, setSignupCity] = useState("");
  const [showGoBackConfirm, setShowGoBackConfirm] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [showDeleteSuccessPopup, setShowDeleteSuccessPopup] = useState(false);
  const [houseCityAvailable, setHouseCityAvailable] = useState(true);
  const [apartmentCityAvailable, setApartmentCityAvailable] = useState(true);
  const submitLockRef = useRef(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const isWholesale = useSelector((state: RootState) =>
    (state.auth.user?.buyerType ?? "").toLowerCase().includes("wholesale"),
  );

  useEffect(() => {
    setIsMounted(true);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        addressBookMenuRef.current &&
        !addressBookMenuRef.current.contains(event.target as Node)
      ) {
        setOpenAddressMenuId(null);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    selectedAddressIdRef.current = selectedAddressId;
  }, [selectedAddressId]);

  const getOrdinalSuffix = (num: number): string => {
    const j = num % 10;
    const k = num % 100;
    if (j === 1 && k !== 11) return "st";
    if (j === 2 && k !== 12) return "nd";
    if (j === 3 && k !== 13) return "rd";
    return "th";
  };

  const getAddressSummary = (entry: UserAddressEntry) => {
    const address = entry.address;
    const type = entry.buildingType?.toLowerCase();

    if (type === "apartment") {
      const parts = [
        address.buildingNo,
        address.buildingName,
        address.unitNo,
        address.floorNo,
        address.houseNo,
        address.streetName,
        address.city,
      ]
        .filter(Boolean)
        .map(String);

      return parts.length > 0
        ? parts.join(", ")
        : "No address details available";
    }

    // House type (default)
    const parts = [address.houseNo, address.streetName, address.city]
      .filter(Boolean)
      .map(String);

    return parts.length > 0 ? parts.join(", ") : "No address details available";
  };

  // ── Helper: match city case-insensitively against fetched list ──────────
  const findMatchingCity = (
    cityValue: string,
    citiesList: CityOption[],
  ): string => {
    if (!cityValue) return "";
    const match = citiesList.find(
      (c) => c.city.toLowerCase() === cityValue.toLowerCase(),
    );
    return match ? match.city : cityValue;
  };

  const mapEntryToFormData = (
    entry: UserAddressEntry,
    fetchedCities: CityOption[],
  ): BillingFormData => {
    const type = entry.buildingType?.toLowerCase();
    return {
      saveAs: entry.address?.saveAs || "",
      billingTitle: normalizeTitle(entry.billingTitle || ""),
      billingName: entry.billingName || "",
      buildingType: type || "",
      houseNo: type === "house" ? entry.address?.houseNo || "" : "",
      buildingNo: type === "apartment" ? entry.address?.buildingNo || "" : "",
      apartmentName:
        type === "apartment" ? entry.address?.buildingName || "" : "",
      flatNumber: type === "apartment" ? entry.address?.unitNo || "" : "",
      apartmentFloor:
        type === "apartment" ? String(entry.address?.floorNo ?? "") : "",
      apartmentHouseNo:
        type === "apartment" ? entry.address?.houseNo || "" : "",
      houseStreet: type === "house" ? entry.address?.streetName || "" : "",
      houseCity:
        type === "house"
          ? findMatchingCity(entry.address?.city || "", fetchedCities)
          : "",
      apartmentStreet:
        type === "apartment" ? entry.address?.streetName || "" : "",
      apartmentCity:
        type === "apartment"
          ? findMatchingCity(entry.address?.city || "", fetchedCities)
          : "",
      phonecode1: entry.phoneCode || "+94",
      phone1: entry.phoneNumber || "",
      phonecode2: entry.phoneCode2 || "+94",
      phone2: entry.phoneNumber2 || "",
      geoLatitude: entry.geoLatitude ?? null,
      geoLongitude: entry.geoLongitude ?? null,
    };
  };

  const startCreateAddress = () => {
    setSelectedAddressId(null);
    setOpenAddressMenuId(null);
    setInitialFormData(null);
    setHasFormChanged(false);
    setIsEditingAddress(true);
    setHasGeoLocation(false);
    setHouseCityAvailable(true);
    setApartmentCityAvailable(true);
    reset({
      ...EMPTY_FORM,
      buildingType: isWholesale ? "house" : "",
    });
  };

  const startEditAddress = (entry: UserAddressEntry) => {
    const formData = mapEntryToFormData(entry, cities);

    setSelectedAddressId(entry.id);
    setOpenAddressMenuId(null);
    setInitialFormData(formData);
    setHasFormChanged(false);
    setIsEditingAddress(true);
    setHouseCityAvailable(true);
    setApartmentCityAvailable(true);
    reset(formData);
    setValue("buildingType", formData.buildingType);
    setValue("geoLatitude", formData.geoLatitude, { shouldValidate: false });
    setValue("geoLongitude", formData.geoLongitude, { shouldValidate: false });
    setHasGeoLocation(Boolean(formData.geoLatitude && formData.geoLongitude));
  };

  const closeAddressForm = () => {
    setIsEditingAddress(false);
    setOpenAddressMenuId(null);
    if (selectedAddressId) {
      const selectedEntry = addressBook.find(
        (entry) => entry.id === selectedAddressId,
      );
      if (selectedEntry) {
        const formData = mapEntryToFormData(selectedEntry, cities);
        setInitialFormData(formData);
        reset(formData);
      }
    }
  };

  const handleViewLocation = () => {
    const lat = watch("geoLatitude");
    const lng = watch("geoLongitude");
    if (lat && lng) {
      setMapCenter([lat, lng]);
      setIsViewingLocation(true);
      setIsGeoModalOpen(true);
    }
  };

  const handleAttachLocation = () => {
    setIsViewingLocation(false);
    setIsGeoModalOpen(true);
  };

  const compareFormData = (
    current: BillingFormData,
    initial: BillingFormData | null,
  ): boolean => {
    if (!initial) return false;

    const stringFieldsToCompare: (keyof BillingFormData)[] = [
      "saveAs",
      "billingTitle",
      "billingName",
      "houseNo",
      "buildingNo",
      "buildingType",
      "apartmentName",
      "flatNumber",
      "apartmentFloor",
      "apartmentHouseNo",
      "houseStreet",
      "houseCity",
      "apartmentStreet",
      "apartmentCity",
      "phonecode1",
      "phone1",
      "phonecode2",
      "phone2",
    ];

    const stringFieldsChanged = stringFieldsToCompare.some((field) => {
      const currentValue = current[field] || "";
      const initialValue = initial[field] || "";
      return currentValue !== initialValue;
    });

    if (stringFieldsChanged) return true;

    const geoLatChanged =
      (current.geoLatitude ?? null) !== (initial.geoLatitude ?? null);
    const geoLngChanged =
      (current.geoLongitude ?? null) !== (initial.geoLongitude ?? null);

    return geoLatChanged || geoLngChanged;
  };

  const billingTitleOptions = [
    { value: "Mr", label: "Mr" },
    { value: "Mrs", label: "Mrs" },
    { value: "Ms", label: "Ms" },
    { value: "Rev", label: "Rev" },
  ];

  const buildingTypeOptions = [
    { value: "house", label: "House / Industrial Building" },
    { value: "apartment", label: "Apartment" },
  ].filter((o) => !(isWholesale && !selectedAddressId && o.value === "apartment"));

  const cityOptions = cities.map((c) => ({ value: c.city, label: c.city }));

  const isCityDeliverable = (cityName: string): boolean => {
    if (!cityName) return true;
    const match = cities.find(
      (c) => c.city.toLowerCase() === cityName.toLowerCase(),
    );
    return match ? match.isAvailable : true;
  };

  const countries = [
    { code: "LK", dialCode: "+94", name: "Sri Lanka" },
  ];

  const phoneCodeOptions = countries.map((country) => ({
    value: country.dialCode,
    label: country.dialCode,
    countryCode: country.code,
  }));

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    getValues,
    trigger,
    formState: { errors, isValid },
  } = useForm<BillingFormData>({
    defaultValues: EMPTY_FORM,
    mode: "onChange",
  });

  const handleCapitalizedTextChange = (
    fieldName: CapitalizedBillingField,
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const capitalizedValue = capitalizeWordInitials(event.currentTarget.value);
    event.currentTarget.value = capitalizedValue;
    setValue(fieldName, capitalizedValue, {
      shouldDirty: true,
      shouldValidate: true,
    });
  };

  const buildingType = watch("buildingType");
  const billingTitleValue = watch("billingTitle");
  const houseCityValue = watch("houseCity");
  const apartmentCityValue = watch("apartmentCity");
  const phonecode1Value = watch("phonecode1");
  const phonecode2Value = watch("phonecode2");
  const isCityValidForSave =
    buildingType === "house"
      ? houseCityAvailable
      : buildingType === "apartment"
        ? apartmentCityAvailable
        : true;

  const canSave = isEditingAddress
    ? (selectedAddressId ? hasFormChanged : isValid) && isCityValidForSave
    : false;

  useEffect(() => {
    if (buildingType !== "apartment") {
      setValue("apartmentName", "");
      setValue("flatNumber", "");
      setValue("apartmentFloor", "");
      setValue("apartmentHouseNo", "");
      setValue("apartmentStreet", "");
      setValue("apartmentCity", "");
    }
    if (buildingType !== "house") {
      setValue("houseNo", "");
      setValue("houseStreet", "");
      setValue("houseCity", "");
    }
    if (!buildingType) {
      setValue("houseNo", "");
      setValue("buildingNo", "");
    }
  }, [buildingType, setValue]);

  // ── Load cities + address book ────────────────────────────────────────
  useEffect(() => {
    const loadAll = async () => {
      if (!token) return;
      setIsLoading(true);
      try {
        const fetchedCities = await fetchCities(token as string);
        setCities(fetchedCities);

        const [data, profile] = await Promise.all([
          fetchBillingDetails({ token }),
          fetchProfile({ token }),
        ]);
        setIsAvalabaleChange(Boolean(profile.isAvalabaleChange));

        if (!data || !data.addresses || data.addresses.length === 0) {
          setAddressBook([]);
          setSelectedAddressId(null);
          setInitialFormData(null);
          setHasFormChanged(false);
          setIsEditingAddress(false);
          setSignupCity(data?.nearesCity || "");
          return;
        }

        setAddressBook(data.addresses);
        setSignupCity(data.nearesCity || "");
      } catch (error: any) {
        console.error("Error loading data:", error);
        setErrorMessage(error.message || "Failed to load billing details");
        setShowErrorPopup(true);
        setCities([
          { id: 1, city: "Colombo", isAvailable: true },
          { id: 2, city: "Kandy", isAvailable: true },
          { id: 3, city: "Galle", isAvailable: true },
          { id: 4, city: "Jaffna", isAvailable: true },
          { id: 5, city: "Negombo", isAvailable: true },
          { id: 6, city: "Anuradhapura", isAvailable: true },
        ]);
      } finally {
        setIsLoading(false);
      }
    };

    if (token) {
      loadAll();
    }
  }, [token]);

  useEffect(() => {
    if (!signupCity || (buildingType !== "house" && buildingType !== "apartment")) return;

    const cityField = buildingType === "house" ? "houseCity" : "apartmentCity";
    if (!isAvalabaleChange || !getValues(cityField)) {
      setValue(cityField, signupCity, { shouldValidate: true });
    }
  }, [
    isAvalabaleChange,
    signupCity,
    buildingType,
    isEditingAddress,
    selectedAddressId,
    setValue,
    getValues,
  ]);

  useEffect(() => {
    const subscription = watch((value) => {
      if (initialFormData) {
        const currentFormData = value as BillingFormData;
        setHasFormChanged(compareFormData(currentFormData, initialFormData));
      }
    });
    return () => subscription.unsubscribe();
  }, [watch, initialFormData]);

  useEffect(() => {
    register("buildingType", {
      required: "Building Type is required",
      validate: (value) =>
        isWholesale && !selectedAddressIdRef.current && value === "apartment"
          ? "Apartment is not available for wholesale accounts."
          : true,
    });
    register("saveAs", {
      required: "Save Address As is required",
      validate: (value) => {
        const trimmedValue = (value || "").trim().toLowerCase();
        if (!trimmedValue) return true;

        const isDuplicate = addressBook.some(
          (entry) =>
            entry.id !== selectedAddressIdRef.current &&
            (entry.address.saveAs || "").trim().toLowerCase() === trimmedValue,
        );

        return isDuplicate
          ? "This name is already used. Please choose another."
          : true;
      },
    });

    register("houseNo", {
      validate: (value) =>
        buildingType === "house" && !value ? "Plot No is required" : true,
    });
    register("houseStreet", {
      validate: (value) =>
        buildingType === "house" && !value ? "Street Name is required" : true,
    });
    register("houseCity", {
      validate: (value) =>
        buildingType === "house" && !value ? "City is required" : true,
    });

    register("buildingNo", {
      validate: (value) =>
        buildingType === "apartment" && !value
          ? "Building No is required"
          : true,
    });
    register("apartmentName", {
      validate: (value) =>
        buildingType === "apartment" && !value
          ? "Apartment/Building Name is required"
          : true,
    });
    register("flatNumber", {
      validate: (value) =>
        buildingType === "apartment" && !value
          ? "Flat/Unit Number is required"
          : true,
    });
    register("apartmentFloor", {
      validate: (value) =>
        buildingType === "apartment" && !value
          ? "Floor Number is required"
          : true,
    });
    register("apartmentHouseNo", {
      validate: (value) =>
        buildingType === "apartment" && !value
          ? "House Number is required"
          : true,
    });
    register("apartmentStreet", {
      validate: (value) =>
        buildingType === "apartment" && !value
          ? "Street Name is required"
          : true,
    });
    register("apartmentCity", {
      validate: (value) =>
        buildingType === "apartment" && !value ? "City is required" : true,
    });

    register("phonecode1", { required: "Phone code is required" });
    register("geoLatitude");
    register("geoLongitude");
  }, [register, buildingType, addressBook, isWholesale]);

  const handleLocationSelect = (lat: number, lng: number) => {
    setValue("geoLatitude", lat, {
      shouldValidate: true,
      shouldDirty: true,
      shouldTouch: true,
    });
    setValue("geoLongitude", lng, {
      shouldValidate: true,
      shouldDirty: true,
      shouldTouch: true,
    });
    setHasGeoLocation(true);

    if (initialFormData) {
      const currentData = getValues();
      setHasFormChanged(
        compareFormData(currentData as BillingFormData, initialFormData),
      );
    }
  };

  const normalizeTitle = (title: string): string =>
    (title || "").trim().replace(/\.+$/, "");

  const doSubmit: SubmitHandler<BillingFormData> = async (data) => {
    setIsLoading(true);
    await trigger();

    const ok = await trigger();
    if (!ok) {
      setIsLoading(false);
      return;
    }

    if (!token) {
      setErrorMessage("You are not authenticated. Please login first.");
      setShowErrorPopup(true);
      setIsLoading(false);
      return;
    }

    if (
      !data.billingTitle ||
      !["Rev", "Mr", "Ms", "Mrs"].includes(data.billingTitle)
    ) {
      setErrorMessage(
        "Please select a valid billing title (Mr, Ms, Mrs, or Rev).",
      );
      setShowErrorPopup(true);
      setIsLoading(false);
      return;
    }

    if (!data.buildingType) {
      setErrorMessage("Please select a building type.");
      setShowErrorPopup(true);
      setIsLoading(false);
      return;
    }

    if (isWholesale && !selectedAddressId && data.buildingType === "apartment") {
      setErrorMessage("Apartment addresses are not available for wholesale accounts.");
      setShowErrorPopup(true);
      setIsLoading(false);
      return;
    }

    if (data.buildingType === "house") {
      if (!data.houseNo || !data.houseStreet || !data.houseCity) {
        setErrorMessage(
          "Please fill all required house address fields including city.",
        );
        setShowErrorPopup(true);
        setIsLoading(false);
        return;
      }
      if (!houseCityAvailable) {
        setErrorMessage(`Delivery is not available in ${data.houseCity} yet.`);
        setShowErrorPopup(true);
        setIsLoading(false);
        return;
      }
      if (!data.geoLatitude || !data.geoLongitude) {
        setErrorMessage(
          "Geo Location is required. Please attach your geo location.",
        );
        setShowErrorPopup(true);
        setIsLoading(false);
        return;
      }
    } else if (data.buildingType === "apartment") {
      if (
        !data.buildingNo ||
        !data.apartmentName ||
        !data.flatNumber ||
        !data.apartmentFloor ||
        !data.apartmentHouseNo ||
        !data.apartmentStreet ||
        !data.apartmentCity
      ) {
        setErrorMessage(
          "Please fill all required apartment address fields including city.",
        );
        setShowErrorPopup(true);
        setIsLoading(false);
        return;
      }

      if (!apartmentCityAvailable) {
        setErrorMessage(
          `Delivery is not available in ${data.apartmentCity} yet.`,
        );
        setShowErrorPopup(true);
        setIsLoading(false);
        return;
      }

      if (!data.geoLatitude || !data.geoLongitude) {
        setErrorMessage(
          "Geo Location is required. Please attach your geo location.",
        );
        setShowErrorPopup(true);
        setIsLoading(false);
        return;
      }
    }

    if (!data.phonecode1 || !data.phone1) {
      setErrorMessage("Phone Number 1 is required.");
      setShowErrorPopup(true);
      setIsLoading(false);
      return;
    }

    const addressPayload = {
      saveAs: data.saveAs || undefined,
      houseNo:
        data.buildingType === "house"
          ? data.houseNo || undefined
          : data.buildingType === "apartment"
            ? data.apartmentHouseNo || undefined
            : undefined,
      buildingNo:
        data.buildingType === "apartment"
          ? data.buildingNo || undefined
          : undefined,
      buildingName:
        data.buildingType === "apartment"
          ? data.apartmentName || undefined
          : undefined,
      unitNo:
        data.buildingType === "apartment"
          ? data.flatNumber || undefined
          : undefined,
      floorNo:
        data.buildingType === "apartment"
          ? data.apartmentFloor || undefined
          : undefined,
      streetName:
        data.buildingType === "house"
          ? data.houseStreet || undefined
          : data.buildingType === "apartment"
            ? data.apartmentStreet || undefined
            : undefined,
      city:
        data.buildingType === "house"
          ? data.houseCity || undefined
          : data.buildingType === "apartment"
            ? data.apartmentCity || undefined
            : undefined,
    };

    const phone2Trimmed = (data.phone2 || "").trim();
    const hasPhone2 = phone2Trimmed.length > 0;

    try {
      const result = await saveBillingDetails({
        token,
        data: {
          addressId: selectedAddressId,
          billingTitle: normalizeTitle(data.billingTitle),
          billingName: data.billingName,
          phoneCode: data.phonecode1,
          phoneNumber: data.phone1,
          phoneCode2: hasPhone2 ? data.phonecode2 : null,
          phoneNumber2: hasPhone2 ? phone2Trimmed : null,
          buildingType: data.buildingType,
          geoLatitude: data.geoLatitude,
          geoLongitude: data.geoLongitude,
          address: addressPayload,
        },
      });

      const savedEntry: UserAddressEntry = {
        id: result.addressId,
        buildingType: result.buildingType,
        billingTitle: normalizeTitle(data.billingTitle),
        billingName: data.billingName,
        phoneCode: data.phonecode1,
        phoneNumber: data.phone1,
        phoneCode2: hasPhone2 ? data.phonecode2 : null,
        phoneNumber2: hasPhone2 ? phone2Trimmed : null,
        geoLatitude: data.geoLatitude ?? undefined,
        geoLongitude: data.geoLongitude ?? undefined,
        address: { ...addressPayload, id: result.addressId },
      };

      setAddressBook((prev) => {
        const index = prev.findIndex((entry) => entry.id === result.addressId);
        if (index >= 0) {
          const next = [...prev];
          next[index] = savedEntry;
          return next;
        }
        return [...prev, savedEntry];
      });

      setSelectedAddressId(result.addressId);
      setInitialFormData(data);
      setHasFormChanged(false);
      setIsEditingAddress(false);
      setOpenAddressMenuId(null);
      window.scrollTo({ top: 0, behavior: "smooth" });
      setShowSuccessPopup(true);
      setTimeout(() => setShowSuccessPopup(false), 3000);
    } catch (error: any) {
      setErrorMessage(error.message || "Failed to save billing details");
      setShowErrorPopup(true);
    } finally {
      setIsLoading(false);
    }
  };

  const onSubmit: SubmitHandler<BillingFormData> = async (data) => {
    if (submitLockRef.current) return; // blocks double clicks and Enter key
    submitLockRef.current = true;
    setIsSubmitting(true);
    try {
      await doSubmit(data);
    } finally {
      submitLockRef.current = false;
      setIsSubmitting(false);
    }
  };

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === " " && e.currentTarget.selectionStart === 0) {
      e.preventDefault();
    }
  };

  const handleBillingNameKeyDown = (
    e: React.KeyboardEvent<HTMLInputElement>,
  ) => {
    const isNumber = /[0-9]/.test(e.key);
    const isInvalidChar = /[0-9!@#$%^&*()_+\-=\[\]{};':"\\|,.<>/?]/.test(e.key);

    if (e.key === " " && e.currentTarget.selectionStart === 0) {
      e.preventDefault();
      return;
    }

    if (isNumber) {
      e.preventDefault();
    } else if (
      isInvalidChar &&
      !["Backspace", "Tab", "ArrowLeft", "ArrowRight"].includes(e.key)
    ) {
      e.preventDefault();
    }
  };

  const handlePhoneKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const allowedKeys = [
      "Backspace",
      "Delete",
      "Tab",
      "Escape",
      "Enter",
      "ArrowLeft",
      "ArrowRight",
      "ArrowUp",
      "ArrowDown",
    ];
    if (allowedKeys.includes(e.key)) return;
    if (
      (e.ctrlKey || e.metaKey) &&
      ["a", "c", "v", "x"].includes(e.key.toLowerCase())
    )
      return;
    if (!/^[0-9]$/.test(e.key)) {
      e.preventDefault();
    }
  };

  const handlePhoneChange = (
    e: React.ChangeEvent<HTMLInputElement>,
    fieldName: "phone1" | "phone2",
  ) => {
    const numericValue = e.target.value.replace(/\D/g, "");
    setValue(fieldName, numericValue, { shouldValidate: true });
  };

  const confirmGoBack = () => {
    setShowGoBackConfirm(false);
    handleCancel();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelGoBack = () => {
    setShowGoBackConfirm(false);
  };

  const confirmCancelChanges = () => {
    setShowCancelConfirm(false);
    handleCancel();
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const dismissCancelConfirm = () => {
    setShowCancelConfirm(false);
  };

  const handleCancel = () => {
    closeAddressForm();
    setHasFormChanged(false);
    setShowCancelSuccessPopup(true);
    setTimeout(() => setShowCancelSuccessPopup(false), 2000);
  };

  // Called from the 3-dot menu "Delete" button — just opens the confirmation modal
  const requestDeleteAddress = (entry: UserAddressEntry) => {
    setOpenAddressMenuId(null);
    setAddressPendingDelete(entry);
  };

  // Called when user confirms in the modal
  const confirmDeleteAddress = async () => {
    if (!token || !addressPendingDelete) return;
    const entry = addressPendingDelete;

    setAddressPendingDelete(null);
    setIsLoading(true);
    try {
      await deleteBillingAddress({
        token,
        addressId: entry.id,
        buildingType: entry.buildingType,
      });

      setAddressBook((prev) => prev.filter((item) => item.id !== entry.id));

      if (selectedAddressId === entry.id) {
        setSelectedAddressId(null);
        setInitialFormData(null);
        setIsEditingAddress(false);
      }

      setShowDeleteSuccessPopup(true);
      setTimeout(() => setShowDeleteSuccessPopup(false), 3000);
    } catch (error: any) {
      setErrorMessage(error.message || "Failed to delete address");
      setShowErrorPopup(true);
    } finally {
      setIsLoading(false);
    }
  };

  // ── UI helpers (presentation only) ─────────────────────────────────────
  const sectionTitleClass =
    "font-semibold text-[14px] md:text-[16px] text-[#111827] mb-3";
  const sectionDivider = "border-t border-[#E4E1F5] my-5";
  const formGridClass =
    "grid grid-cols-1 md:grid-cols-2 gap-x-4 lg:gap-x-5 gap-y-4";
  const modalNoBtn =
    "px-6 py-2.5 rounded-full bg-[#F3F4F7] text-[#757E87] font-medium hover:bg-[#e1e2e5] cursor-pointer";
  const modalYesBtn =
    "px-6 py-2.5 rounded-full bg-[#FF6232] text-white font-medium hover:bg-[#F0521F] cursor-pointer";

  const hasAttachedGeo = Boolean(
    isMounted &&
    (hasGeoLocation || (watch("geoLatitude") && watch("geoLongitude"))),
  );

  const renderGeoLocationField = () => (
    <div>
      <label className={labelClass}>Geo Location *</label>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <button
          type="button"
          onClick={handleAttachLocation}
          className="inline-flex h-[42px] items-center gap-2 rounded-full bg-[#FF6232] px-5 text-[12px] md:text-[14px] font-medium text-white shadow-[0_6px_16px_rgba(255,98,50,0.24)] transition hover:bg-[#F0521F] cursor-pointer"
        >
          <LocateFixed size={16} />
          {hasAttachedGeo ? "Re-attach Geo Location" : "Attach Geo Location"}
        </button>
        {hasAttachedGeo && (
          <button
            type="button"
            onClick={handleViewLocation}
            className="inline-flex items-center gap-1.5 text-[11px] md:text-[13px] font-medium text-[#FF6232] underline underline-offset-2 hover:text-[#F0521F] cursor-pointer"
          >
            <MapPin size={14} />
            View Here
          </button>
        )}
      </div>
    </div>
  );

  const renderCityUnavailable = (cityName: string) => (
    <div className="mt-2 flex items-start gap-2.5 rounded-xl border border-[#FFDCB5] bg-[#FEF6ED] px-3 py-2">
      <Info size={16} className="mt-0.5 flex-shrink-0 text-[#EC6821]" />
      <p className="text-[12px] font-medium text-[#EC6821] leading-snug">
        Delivery not available in {cityName} yet, but we&apos;re working on it
        and coming to your area soon!
      </p>
    </div>
  );

  return (
    <div className="relative bg-white p-4 sm:p-6">
      <Loader isVisible={isLoading} />
      <SuccessPopup
        isVisible={showSuccessPopup}
        onClose={() => setShowSuccessPopup(false)}
        title="Sucessful!"
        description="Your billing details have been saved successfully."
        duration={3000}
      />

      <SuccessPopup
        isVisible={showDeleteSuccessPopup}
        onClose={() => setShowDeleteSuccessPopup(false)}
        title="Sucessful!"
        description="Your address has been deleted successfully."
        duration={3000}
      />

      <ErrorPopup
        isVisible={showErrorPopup}
        onClose={() => setShowErrorPopup(false)}
        title="Error!"
        description={errorMessage}
      />

      {!isEditingAddress && (
        <div className="bg-white">
          <div className="flex flex-col gap-3 border-b border-[#E4E1F5] pb-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className={cardTitleClass}>Saved Addresses</h2>
              <p className={cardSubTitleClass}>
                Manage your saved delivery addresses.
              </p>
            </div>
            {addressBook.length < 16 && (
              <button
                type="button"
                onClick={startCreateAddress}
                className="inline-flex h-[40px] w-fit cursor-pointer items-center justify-center gap-2 rounded-full bg-[#FF6232] px-5 text-[13px] md:text-[16px] font-medium text-white shadow-[0_6px_16px_rgba(255,98,50,0.28)] transition hover:bg-[#F0521F]"
              >
                <Plus size={18} />
                Add New Address
              </button>
            )}
          </div>

          {addressBook.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-10 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#FFF1EC] md:h-20 md:w-20">
                <MapPin size={24} className="text-[#FF6232] md:hidden" />
                <MapPin size={34} className="hidden text-[#FF6232] md:block" />
              </span>
              <p className="mt-5 text-[14px] md:text-[16px] font-semibold text-[#111827]">
                No saved addresses yet
              </p>
              <p className="mt-1 max-w-md text-[12px] md:text-[13px] text-[#4B5563]">
                Add a delivery address to enjoy faster checkout and accurate
                delivery estimates for your orders.
              </p>
            </div>
          ) : (
            <div
              ref={addressBookMenuRef}
              className="grid grid-cols-1 items-start gap-4 pt-5 pb-8 sm:grid-cols-2 lg:grid-cols-3"
            >
              {[...addressBook]
                .sort((a, b) =>
                  (a.address.saveAs || "").localeCompare(
                    b.address.saveAs || "",
                    undefined,
                    { sensitivity: "base" },
                  ),
                )
                .map((entry) => {
                  const isMenuOpen = openAddressMenuId === entry.id;
                  const isExpanded = expandedAddressIds.includes(entry.id);
                  const hasMap = Boolean(
                    entry.geoLatitude && entry.geoLongitude,
                  );

                  return (
                    <div
                      key={entry.id}
                      className={`relative flex flex-col rounded-[16px] border border-[#D1D5DB] bg-gradient-to-b from-[#F8F7FF] to-white px-4 pt-3.5 pb-3 ${isMenuOpen ? "z-20" : ""}`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#F1EFFD] text-[#111827]">
                            <Heart size={16} strokeWidth={2.2} />
                          </span>
                          <h3
                            className="truncate text-[14px] md:text-[16px] font-semibold text-[#111827]"
                            title={entry.address.saveAs || "Address"}
                          >
                            {entry.address.saveAs || "Address"}
                          </h3>
                        </div>

                        <div className="relative flex-shrink-0">
                          <button
                            type="button"
                            onClick={() =>
                              setOpenAddressMenuId(isMenuOpen ? null : entry.id)
                            }
                            className="rounded-full p-1 text-[#111827] hover:bg-[#F1EFFD] cursor-pointer"
                            aria-label={`Open actions for ${entry.address.saveAs || "address"}`}
                          >
                            <MoreVertical size={18} strokeWidth={2.5} />
                          </button>

                          {isMenuOpen && (
                            <div className="absolute right-0 top-8 z-30 w-[130px] overflow-hidden rounded-xl border border-[#E4E1F5] bg-white shadow-[0_8px_24px_rgba(17,24,39,0.12)]">
                              <button
                                type="button"
                                onClick={() => startEditAddress(entry)}
                                className="flex w-full cursor-pointer items-center gap-2.5 px-4 py-2.5 text-left text-[13px] font-medium text-[#111827] hover:bg-[#F8F7FF]"
                              >
                                <FaRegEdit size={14} />
                                Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => requestDeleteAddress(entry)}
                                className="flex w-full cursor-pointer items-center gap-2.5 border-t border-[#E4E1F5] px-4 py-2.5 text-left text-[13px] font-medium text-[#DC2626] hover:bg-[#FEF2F2]"
                              >
                                <FaTrash size={13} />
                                Delete
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="my-3 border-t border-[#ECEAF7]" />

                      {isExpanded && (
                        <p className="mb-2.5 text-[12px] md:text-[13px] leading-5 text-[#4B5563]">
                          {getAddressSummary(entry)}
                        </p>
                      )}

                      <div className="mt-auto flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={() => toggleAddressDetails(entry.id)}
                          className="text-[11px] md:text-[12px] text-[#4B5563] underline underline-offset-2 hover:text-[#111827] cursor-pointer"
                        >
                          {isExpanded ? "Hide Details" : "View Details"}
                        </button>

                        {hasMap && (
                          <a
                            href={`https://www.google.com/maps?q=${entry.geoLatitude},${entry.geoLongitude}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 rounded-full bg-[#111827] px-3 py-1.5 text-[11px] md:text-[12px] font-semibold text-white transition hover:bg-black"
                          >
                            <MapPin size={12} />
                            Map
                            <ExternalLink size={11} />
                          </a>
                        )}
                      </div>
                    </div>
                  );
                })}
            </div>
          )}
        </div>
      )}

      <form
        onSubmit={handleSubmit(onSubmit)}
        className={isEditingAddress ? "bg-white" : "hidden"}
      >
        <h3 className={`${cardTitleClass} border-b border-[#E4E1F5] pb-4`}>
          {selectedAddressId ? "Edit Address" : "Save a New Address"}
        </h3>

        <button
          type="button"
          onClick={() => setShowGoBackConfirm(true)}
          className="mt-3 sm:mt-4 inline-flex items-center gap-0.5 sm:gap-1 text-xs sm:text-sm font-medium text-[#111827] underline underline-offset-2 cursor-pointer"
          aria-label="Go back"
        >
          <ChevronLeft size={14} strokeWidth={2.5} className="sm:w-4 sm:h-4" />
          <span>Go Back</span>
        </button>

        {/* ── Save As ─────────────────────────────────────────── */}
        <h3 className={`${sectionTitleClass} mt-4`}>
          {selectedAddressId ? "Edit Address" : "Add New Address"}
        </h3>
        <div className={formGridClass}>
          <div>
            <label className={labelClass}>Save Address As *</label>
            <input
              {...register("saveAs")}
              type="text"
              placeholder="e.g. Home"
              className={fieldBase}
              onBlur={() => trigger("saveAs")}
              onKeyDown={handleInputKeyDown}
              onChange={(e) => handleCapitalizedTextChange("saveAs", e)}
            />
            <p className={errorClass}>{errors.saveAs?.message}</p>
          </div>
        </div>

        <div className={sectionDivider} />

        {/* ── Billing Name ───────────────────────────────────── */}
        <h3 className={sectionTitleClass}>Billing Name</h3>
        <div className="flex gap-2 sm:gap-3">
          <div className={codeBoxClass}>
            <label className={labelClass}>Title *</label>
            <CustomDropdown
              register={register}
              setValue={setValue}
              name="billingTitle"
              value={billingTitleValue}
              errors={errors}
              options={billingTitleOptions}
              placeholder="Title"
            />
          </div>

          <div className="flex-1 min-w-0">
            <label className={labelClass}>Full Name *</label>
            <input
              {...register("billingName", {
                required: "Full Name is required",
                pattern: {
                  value: /^[A-Za-z\s]+$/,
                  message: "Full Name must contain only letters and spaces",
                },
              })}
              className={fieldBase}
              onKeyDown={handleBillingNameKeyDown}
              onChange={(e) => handleCapitalizedTextChange("billingName", e)}
              placeholder="Enter Receiver's Name"
            />
            <p className={errorClass}>{errors.billingName?.message}</p>
          </div>
        </div>

        <div className={sectionDivider} />

        {/* ── Address ────────────────────────────────────────── */}
        <h3 className={sectionTitleClass}>Address</h3>
        <div className={formGridClass}>
          <div>
            <label className={labelClass}>Building Type *</label>
            <CustomDropdown
              register={register}
              setValue={setValue}
              name="buildingType"
              value={watch("buildingType")}
              errors={errors}
              options={
                isWholesale
                  ? [{ value: "house", label: "House / Industrial Building" }]
                  : [
                    { value: "house", label: "House / Industrial Building" },
                    { value: "apartment", label: "Apartment" },
                  ]
              }
              placeholder="Select building type"
              hideArrow={isWholesale}
            />
          </div>
          <div className="hidden md:block" />

          {buildingType === "house" && (
            <>
              <div>
                <label className={labelClass}>House or Plot Number *</label>
                <input
                  {...register("houseNo")}
                  className={fieldBase}
                  placeholder="Type House or Plot Number"
                  onKeyDown={handleInputKeyDown}
                />
                <p className={errorClass}>{errors.houseNo?.message}</p>
              </div>

              <div>
                <label className={labelClass}>Street Name *</label>
                <input
                  {...register("houseStreet")}
                  className={fieldBase}
                  placeholder="Street Name"
                  onKeyDown={handleInputKeyDown}
                  onChange={(e) => handleCapitalizedTextChange("houseStreet", e)}
                />
                <p className={errorClass}>{errors.houseStreet?.message}</p>
              </div>

              <div>
                <label className={labelClass}>Nearest City *</label>
                <CityDropdown
                  value={houseCityValue}
                  onSelect={(city) => {
                    setValue("houseCity", city.city, {
                      shouldValidate: true,
                    });
                    setHouseCityAvailable(city.isAvailable);
                  }}
                  onClear={() => {
                    setValue("houseCity", "", { shouldValidate: true });
                    setHouseCityAvailable(true);
                  }}
                  placeholder="Search your city"
                  disabled={!isAvalabaleChange}
                />
                {!isAvalabaleChange && (
                  <p className="flex items-center gap-1.5 text-[11px] md:text-[12px] text-[#4B5563] mt-1.5">
                    <Info size={14} className="shrink-0" />
                    You&apos;ll be able to change the city to another once an order is delivered.
                  </p>
                )}
                <p className={errorClass}>{errors.houseCity?.message}</p>
                {houseCityValue &&
                  !houseCityAvailable &&
                  renderCityUnavailable(houseCityValue)}
              </div>

              {renderGeoLocationField()}
            </>
          )}

          {buildingType === "apartment" && (
            <>
              <div>
                <label className={labelClass}>Building No *</label>
                <input
                  {...register("buildingNo")}
                  className={fieldBase}
                  placeholder="Building Number"
                  onKeyDown={handleInputKeyDown}
                />
                <p className={errorClass}>{errors.buildingNo?.message}</p>
              </div>

              <div>
                <label className={labelClass}>
                  Apartment or Building Name *
                </label>
                <input
                  {...register("apartmentName")}
                  className={fieldBase}
                  placeholder="Apartment or Building Name"
                  onKeyDown={handleInputKeyDown}
                  onChange={(e) => handleCapitalizedTextChange("apartmentName", e)}
                />
                <p className={errorClass}>{errors.apartmentName?.message}</p>
              </div>

              <div>
                <label className={labelClass}>Flat/Unit Number *</label>
                <input
                  {...register("flatNumber")}
                  className={fieldBase}
                  placeholder="Flat/Unit Number"
                  onKeyDown={handleInputKeyDown}
                />
                <p className={errorClass}>{errors.flatNumber?.message}</p>
              </div>

              <div>
                <label className={labelClass}>Floor Number *</label>
                <input
                  {...register("apartmentFloor")}
                  className={fieldBase}
                  placeholder="Floor Number"
                  onKeyDown={handleInputKeyDown}
                />
                <p className={errorClass}>{errors.apartmentFloor?.message}</p>
              </div>

              <div>
                <label className={labelClass}>House Number *</label>
                <input
                  {...register("apartmentHouseNo")}
                  className={fieldBase}
                  placeholder="House Number"
                  onKeyDown={handleInputKeyDown}
                />
                <p className={errorClass}>
                  {errors.apartmentHouseNo?.message}
                </p>
              </div>

              <div>
                <label className={labelClass}>Street Name *</label>
                <input
                  {...register("apartmentStreet")}
                  className={fieldBase}
                  placeholder="Street Name"
                  onKeyDown={handleInputKeyDown}
                  onChange={(e) => handleCapitalizedTextChange("apartmentStreet", e)}
                />
                <p className={errorClass}>{errors.apartmentStreet?.message}</p>
              </div>

              <div>
                <label className={labelClass}>Nearest City *</label>
                <CityDropdown
                  value={apartmentCityValue}
                  onSelect={(city) => {
                    setValue("apartmentCity", city.city, {
                      shouldValidate: true,
                    });
                    setApartmentCityAvailable(city.isAvailable);
                  }}
                  onClear={() => {
                    setValue("apartmentCity", "", { shouldValidate: true });
                    setApartmentCityAvailable(true);
                  }}
                  placeholder="Search your city"
                  disabled={!isAvalabaleChange}
                />
                {!isAvalabaleChange && (
                  <p className="flex items-center gap-1.5 text-[11px] md:text-[12px] text-[#4B5563] mt-1.5">
                    <Info size={14} className="shrink-0" />
                    You&apos;ll be able to change the city to another once an order is delivered.
                  </p>
                )}
                <p className={errorClass}>{errors.apartmentCity?.message}</p>
                {apartmentCityValue &&
                  !apartmentCityAvailable &&
                  renderCityUnavailable(apartmentCityValue)}
              </div>

              {renderGeoLocationField()}
            </>
          )}
        </div>

        <div className={sectionDivider} />

        {/* ── Contact ────────────────────────────────────────── */}
        <h3 className={sectionTitleClass}>Contact</h3>
        <div className={formGridClass}>
          {[1, 2].map((num) => (
            <div key={num}>
              <label className={labelClass}>
                {num === 1
                  ? "Primary Mobile Number *"
                  : "Secondary Mobile Number (Optional)"}
              </label>
              <div className="flex gap-2 sm:gap-3">
                <div className={codeBoxClass}>
                  <div className="flex h-[42px] items-center justify-center rounded-full border border-[#E4E1F5] bg-[#F8F7FF] px-3 text-[12px] md:text-[14px] text-[#111827] select-none">
                    +94
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <input
                    type="text"
                    {...register(`phone${num}` as "phone1" | "phone2", {
                      required:
                        num === 1 ? "Phone Number 1 is required" : false,
                      pattern: {
                        value: /^7[0-9]{8}$/,
                        message:
                          "Please enter a valid Phone Number (format: +947XXXXXXXX)",
                      },
                      validate:
                        num === 2
                          ? {
                            notDuplicate: (value) =>
                              !value ||
                              !watch("phone1") ||
                              watch("phonecode1") !== watch("phonecode2") ||
                              value !== watch("phone1") ||
                              "Phone numbers cannot be the same",
                          }
                          : undefined,
                    })}
                    className={fieldBase}
                    placeholder="7XXXXXXXX"
                    inputMode="numeric"
                    maxLength={9}
                    onKeyDown={handlePhoneKeyDown}
                    onChange={(e) =>
                      handlePhoneChange(e, `phone${num}` as "phone1" | "phone2")
                    }
                  />
                  <p className={errorClass}>
                    {errors[`phone${num}` as "phone1" | "phone2"]?.message}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        <div className="mt-8 flex justify-end gap-2 sm:gap-3">
          <button
            type="button"
            className={secondaryBtn(isLoading || isSubmitting || !canSave)}
            onClick={() => setShowCancelConfirm(true)}
            disabled={isLoading || isSubmitting || !canSave}
          >
            Cancel
          </button>

          <button
            type="submit"
            className={primaryBtn(isLoading || isSubmitting || !canSave)}
            disabled={isLoading || isSubmitting || !canSave}
          >
            {isSubmitting ? "Saving..." : "Save"}
          </button>
        </div>

        <GeoLocationModal
          isOpen={isGeoModalOpen}
          onClose={() => {
            setIsGeoModalOpen(false);
            setIsViewingLocation(false);
          }}
          onLocationSelect={handleLocationSelect}
          initialCenter={mapCenter}
          savedLocation={
            isViewingLocation && watch("geoLatitude") && watch("geoLongitude")
              ? [Number(watch("geoLatitude")), Number(watch("geoLongitude"))]
              : null
          }
          viewOnly={isViewingLocation}
        />
      </form>

      {addressPendingDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-xl">
            <p className="text-[16px] md:text-[18px] font-medium text-[#111827] mb-6">
              Are you sure you want to delete?
            </p>
            <div className="flex justify-center gap-4">
              <button
                type="button"
                onClick={() => setAddressPendingDelete(null)}
                className={modalNoBtn}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={confirmDeleteAddress}
                className="px-6 py-2.5 rounded-full bg-[#E11D48] text-white font-medium hover:bg-[#be123c] cursor-pointer"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {showGoBackConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-xl">
            <p className="text-[16px] md:text-[18px] font-medium text-[#111827] mb-6">
              Are you sure you want to Go Back?
              <br />
              All unsaved changes will be lost.
            </p>
            <div className="flex justify-center gap-4">
              <button type="button" onClick={cancelGoBack} className={modalNoBtn}>
                No
              </button>
              <button type="button" onClick={confirmGoBack} className={modalYesBtn}>
                Yes
              </button>
            </div>
          </div>
        </div>
      )}

      {showCancelConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-4">
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 text-center shadow-xl">
            <p className="text-[16px] md:text-[18px] font-medium text-[#111827] mb-6">
              You have unsaved changes.
              <br />
              Are you sure you want to discard them?
            </p>
            <div className="flex justify-center gap-4">
              <button
                type="button"
                onClick={dismissCancelConfirm}
                className={modalNoBtn}
              >
                No
              </button>
              <button
                type="button"
                onClick={confirmCancelChanges}
                className={modalYesBtn}
              >
                Yes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BillingDetailsForm;
