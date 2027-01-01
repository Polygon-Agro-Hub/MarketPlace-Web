"use client";
import React, { useState, useEffect, useMemo, useLayoutEffect, useRef, useCallback } from "react";
import CartStepper from "@/components/top-navigation/CartStepper";
import CustomDropdown from "../../components/home/CustomDropdown";
import Swal from "sweetalert2";
import { useDispatch, useSelector } from "react-redux";
import type { AppDispatch, RootState } from "../../store";
import { setFormData, resetFormData } from "../../store/slices/checkoutSlice";
import { useRouter } from "next/navigation";
import SuccessPopup from "@/components/toast-messages/success-message-with-button";
import ErrorPopup from "@/components/toast-messages/error-message";
import { getRecentOrderAddress, getSavedAddresses, SavedAddress } from "@/services/retail-service";
import { selectCartForOrder, getAddonTotals } from "../../store/slices/cartItemsSlice";
import { getPickupCenters, PickupCenter } from "@/services/cart-service";
import dynamic from "next/dynamic";
import Image from "next/image";
import summary from "../../../public/summary.png";
import { getCities, City } from "@/services/cart-service";
import { getAllCities, CityResult } from "@/services/auth-service";
import GeoLocationModal from "@/components/delivery-map/GeoLocationModal";
import { updateCartInfo } from "@/store/slices/authSlice";
import {
  ChevronDown,
  XCircle,
  LocateFixed,
  MapPin,
  MapPinOff,
  ExternalLink,
  ArrowRight,
  Calendar,
  Check,
  Heart,
  BadgeCheck,
} from "lucide-react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faCircleInfo } from "@fortawesome/free-solid-svg-icons";
// import PackageHandlingModal from "@/components/checkout/PackageHandlingModal";
import {
  dayOptions,
  validPeriodOptions,
  TIME_SLOT_OPTIONS,
  TITLE_OPTIONS,
  BUILDING_TYPE_OPTIONS,
  getMinDeliveryDate,
  getMinDateStr,
  getMinSelectableDateStr,
  generateScheduledOrderDates,
  parseDateStr,
  getOrdinal
} from "@/utils/schedule";
import OrderListModal from "@/components/checkout/OrderListModal";
import { getCheckoutScheduleInfo, CheckoutScheduleInfo } from "@/services/product-service";

const OpenStreetMap = dynamic(
  () => import("@/components/open-map/OpenStreetMap"),
  {
    ssr: false,
    loading: () => (
      <div className="w-full h-[300px] bg-gray-200 rounded-lg flex items-center justify-center">
        Loading map...
      </div>
    ),
  },
);

interface FormData {
  centerId: number | null;
  deliveryMethod: any;
  title: string;
  fullName: string;
  phone1: string;
  phone2: string;
  buildingType: string;
  deliveryDate: string;
  timeSlot: string;
  phoneCode1: string;
  phoneCode2: string;
  buildingNo: string;
  buildingName: string;
  flatNumber: string;
  floorNumber: string;
  houseNo: string;
  street: string;
  cityName: string;
  scheduleType: string;
  selectedDays: string[];   // NEW
  validPeriod: string;
  geoLatitude: number | null; // Add this
  geoLongitude: number | null; // Add this
  companycenterId?: any; // Add this to store companycenterId for later use
  saveAs: string;

}

interface FormErrors {
  centerId: string;
  deliveryMethod: string;
  title: string;
  fullName: string;
  phone1: string;
  phone2: string;
  buildingType: string;
  deliveryDate: string;
  timeSlot: string;
  phoneCode1: string;
  phoneCode2: string;
  buildingNo: string;
  buildingName: string;
  flatNumber: string;
  floorNumber: string;
  houseNo: string;
  street: string;
  cityName: string;
  scheduleType: string;
  selectedDays: string;     // NEW
  validPeriod: string;
  geoLatitude: string;
  geoLongitude: string;
  companycenterId?: any;
  saveAs: string; // Add this
}

const initialFormState: FormData = {
  centerId: null,
  deliveryMethod: "home",
  title: "",
  fullName: "",
  phone1: "",
  phone2: "",
  buildingType: "Apartment",
  deliveryDate: "",
  timeSlot: "",
  phoneCode1: "+94",
  phoneCode2: "+94",
  buildingNo: "",
  buildingName: "",
  flatNumber: "",
  floorNumber: "",
  houseNo: "",
  street: "",
  cityName: "",
  scheduleType: "One Time",
  selectedDays: [],          // NEW
  validPeriod: "",
  geoLatitude: null, // Add this
  geoLongitude: null, // Add this
  companycenterId: null,
  saveAs: "",
};

const initioalError = {
  centerId: "",
  deliveryMethod: "",
  title: "",
  fullName: "",
  phone1: "",
  phone2: "",
  buildingType: "",
  deliveryDate: "",
  timeSlot: "",
  phoneCode1: "",
  phoneCode2: "",
  buildingNo: "",
  buildingName: "",
  flatNumber: "",
  floorNumber: "",
  houseNo: "",
  street: "",
  cityName: "",
  scheduleType: "",
  selectedDays: "",          // NEW
  validPeriod: "",
  geoLatitude: "",
  geoLongitude: "",
  saveAs: "",
}

// Field label mapping for dynamic validation messages
const fieldLabels: Record<string, string> = {
  buildingNo: "Apartment or Building No",
  buildingName: "Apartment or Building Name",
  flatNumber: "Flat / Unit Number",
  floorNumber: "Floor Number",
  houseNo: "House Number",
  street: "Street",
  cityName: "Nearest City",
  title: "Title",
  fullName: "Full Name",
  phone1: "Phone Number 1",
  phone2: "Phone Number 2",
  timeSlot: "Time Slot",
  deliveryDate: "Delivery Date",
  buildingType: "Building Type",
  geoLatitude: "Geo Location",
  geoLongitude: "Geo Location",
  centerId: "Pickup Center",
  selectedDays: "Select a day",   // NEW
  validPeriod: "Valid Period",
};

const labelCls = "mb-1.5 block text-[13px] font-semibold text-[#1B1D21]";
const errCls = "mt-1 text-[12px] text-red-600";

const inputCls = (err?: string, readOnly?: boolean) =>
  `h-11 w-full rounded-full border px-5 text-[14px] text-[#1B1D21] placeholder:text-[#9A9DB5] focus:outline-none ${err ? "border-red-500" : "border-[#E6E3F5]"
  } ${readOnly
    ? "pointer-events-none select-none cursor-not-allowed bg-[#EFEEF6] text-[#6B7280]"
    : "bg-[#F7F6FD] focus:border-[#FF6338] focus:ring-2 focus:ring-[#FF6338]/20"
  }`;

// Date -> "YYYY-MM-DD" with local parts
const toDateStr = (d: Date): string => {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
};

const formatExpiry = (dateStr: string): string => {
  const d = parseDateStr(dateStr);
  const opts: Intl.DateTimeFormatOptions = { month: "long", day: "numeric" };
  if (d.getFullYear() !== new Date().getFullYear()) opts.year = "numeric";
  return d.toLocaleDateString("en-US", opts);
};

const DAY_FULL: Record<string, string> = {
  Mo: "Monday", Mon: "Monday",
  Tu: "Tuesday", Tue: "Tuesday",
  We: "Wednesday", Wed: "Wednesday",
  Th: "Thursday", Thu: "Thursday",
  Fr: "Friday", Fri: "Friday",
  Sa: "Saturday", Sat: "Saturday",
  Su: "Sunday", Sun: "Sunday",
};

const SCHEDULE_LABEL: Record<string, string> = {
  "One Time": "One Time",
  "Once a week": "Once a Week",
  "Twice a week": "Twice a Week",
};

/* ---------- numbered white card ("01  Delivery Information") ---------- */
const SectionCard: React.FC<{
  number: string;
  title: string;
  children: React.ReactNode;
}> = ({ number, title, children }) => (
  <section className="rounded-2xl border border-[#E6E3F5] bg-white p-4 shadow-[0_2px_10px_rgba(30,20,70,0.05)] sm:p-6">
    <div className="mb-5 flex items-center gap-3 border-b border-[#EEEDF7] pb-3">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FFF1EC] text-[12px] font-semibold text-[#FF6338]">
        {number}
      </span>
      <h2 className="text-[15px] font-semibold text-[#1B1D21]">{title}</h2>
    </div>
    {children}
  </section>
);

const RadioPill: React.FC<{
  label: string;
  selected: boolean;
  onClick: () => void;
  accentText?: boolean;
  alignLeft?: boolean;
  /** Standalone pill (e.g. the only address option), sized per the design */
  large?: boolean;
}> = ({
  label,
  selected,
  onClick,
  accentText = false,
  alignLeft = false,
  large = false,
}) => {
    /* ── Standalone pill: "Use a New Address" is the only option ──
       Always rendered in the brand orange (#FF6338), per the Figma design. */
    if (large) {
      return (
        <button
          type="button"
          onClick={onClick}
          className="flex h-[52px] w-full cursor-pointer items-center gap-3 whitespace-nowrap rounded-full border-2 border-[#FF6338] bg-white px-5 text-[15px] font-semibold text-[#FF6338] transition-colors sm:w-[360px] sm:text-[16px]"
        >
          <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-[#FF6338]">
            <span className="h-1.5 w-1.5 rounded-full bg-white" />
          </span>
          {label}
        </button>
      );
    }

    /* ── Regular pill (multiple options) ── */
    return (
      <button
        type="button"
        onClick={onClick}
        className={`flex h-11 w-max shrink-0 cursor-pointer items-center gap-2.5 whitespace-nowrap rounded-full border text-[12px] font-medium transition-colors sm:w-full sm:text-[13px] ${alignLeft ? "justify-start px-5" : "justify-center px-3 sm:px-4"
          } ${selected
            ? `border-[#FF6338] bg-[#FFF8F5] ${accentText ? "text-[#FF6338]" : "text-[#1B1D21]"
            }`
            : "border-[#E6E3F5] bg-white text-[#4B5160] hover:border-[#CFCBEA]"
          }`}
      >
        <span
          className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${selected ? "border-[#FF6338]" : "border-[#B8BBCB]"
            }`}
        >
          {selected && <span className="h-2 w-2 rounded-full bg-[#FF6338]" />}
        </span>
        {label}
      </button>
    );
  };

/* ---------- pill dropdown (replaces CustomDropdown on this page) ---------- */
const PillSelect: React.FC<{
  options: { value: any; label: string }[];
  selectedValue: string;
  onSelect: (value: any) => void;
  placeholder?: string;
  disabled?: boolean;
  searchable?: boolean;
  searchPlaceholder?: string;
  leftIcon?: React.ReactNode;
  highlight?: boolean; // orange border (empty required hub select)
  hasError?: boolean;
  className?: string;
}> = ({
  options,
  selectedValue,
  onSelect,
  placeholder = "Select",
  disabled = false,
  searchable = false,
  searchPlaceholder = "Search...",
  leftIcon,
  highlight = false,
  hasError = false,
  className = "",
}) => {
    const [open, setOpen] = useState(false);
    const [query, setQuery] = useState("");
    const ref = useRef<HTMLDivElement>(null);

    useEffect(() => {
      if (!open) return;
      const handle = (e: MouseEvent) => {
        if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
      };
      document.addEventListener("mousedown", handle);
      return () => document.removeEventListener("mousedown", handle);
    }, [open]);

    const selected = options.find((o) => String(o.value) === String(selectedValue));
    const list =
      searchable && query.trim()
        ? options.filter((o) => o.label.toLowerCase().includes(query.trim().toLowerCase()))
        : options;

    return (
      <div className={`relative ${className}`} ref={ref}>
        <button
          type="button"
          disabled={disabled}
          onClick={() => !disabled && setOpen((o) => !o)}
          className={`flex h-11 w-full items-center gap-2 rounded-full border px-4 text-left text-[14px] transition-colors ${disabled
            ? "cursor-not-allowed bg-[#EFEEF6] border-[#E6E3F5]"
            : `bg-[#F7F6FD] cursor-pointer ${hasError
              ? "border-red-500"
              : highlight || open
                ? "border-[#FF6338]"
                : "border-[#E6E3F5]"
            }`
            }`}
        >
          {leftIcon}
          <span className={`flex-1 truncate ${selected ? "font-medium text-[#1B1D21]" : "text-[#9A9DB5]"}`}>
            {selected ? selected.label : placeholder}
          </span>
          {!disabled && (
            <ChevronDown
              size={16}
              className={`shrink-0 text-[#6B7280] transition-transform ${open ? "rotate-180" : ""}`}
            />
          )}
        </button>

        {open && !disabled && (
          <div className="absolute z-30 mt-1.5 w-full min-w-[120px] overflow-hidden rounded-xl border border-[#E6E3F5] bg-white shadow-[0_10px_30px_rgba(30,20,70,0.12)]">
            {searchable && (
              <div className="border-b border-[#EEEDF7] p-2">
                <input
                  autoFocus
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="h-9 w-full rounded-full bg-[#F7F6FD] px-4 text-[13px] outline-none placeholder:text-[#9A9DB5]"
                />
              </div>
            )}
            <ul className="max-h-56 overflow-y-auto py-1">
              {list.length === 0 ? (
                <li className="px-4 py-3 text-sm text-[#6B7280]">No results found</li>
              ) : (
                list.map((o) => (
                  <li key={String(o.value)}>
                    <button
                      type="button"
                      onClick={() => {
                        onSelect(o.value);
                        setOpen(false);
                        setQuery("");
                      }}
                      className={`w-full cursor-pointer px-4 py-2 text-left text-[13px] transition-colors hover:bg-[#F7F6FD] ${String(o.value) === String(selectedValue)
                        ? "bg-[#FFF8F5] font-semibold text-[#FF6338]"
                        : "text-[#1B1D21]"
                        }`}
                    >
                      {o.label}
                    </button>
                  </li>
                ))
              )}
            </ul>
          </div>
        )}
      </div>
    );
  };

/* ---------- mint "Please Note" box (replaces the old ScheduleNotice) ---------- */
const ScheduleNotice: React.FC<{ info: CheckoutScheduleInfo | null }> = ({ info }) => {
  if (!info) return null;
  const parts = info.note.split(/(\d+-day gap)/i); // bolds "2-day gap"
  return (
    <div
      className={`mb-5 rounded-xl px-4 py-3 text-[12.5px] leading-relaxed text-[#1B1D21] ${info.isSchedulable ? "bg-[#E4FBF3]" : "border border-[#FECACA] bg-[#FEF2F2]"
        }`}
    >
      <p>
        Please Note:{" "}
        {parts.map((p, i) =>
          /-day gap/i.test(p) ? <strong key={i}>{p}</strong> : <React.Fragment key={i}>{p}</React.Fragment>,
        )}
      </p>
      <p className="mt-1 flex items-start gap-2">
        <span
          className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${info.isSchedulable ? "bg-[#12806A]" : "bg-red-500"
            }`}
        />
        {info.rangeText}
      </p>
    </div>
  );
};

/* ---------- centre open / closed badge (Sri Lanka time) ---------- */
const CENTER_OPEN_MIN = 8 * 60;          // 8:00 AM
const CENTER_CLOSE_MIN = 21 * 60 + 30;   // 9:30 PM

const getColomboMinutes = (): number => {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Colombo",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date());
  const h = Number(parts.find((p) => p.type === "hour")?.value ?? 0) % 24;
  const m = Number(parts.find((p) => p.type === "minute")?.value ?? 0);
  return h * 60 + m;
};

const CenterStatusBadge: React.FC = () => {
  const [isOpen, setIsOpen] = useState<boolean>(() => {
    const t = getColomboMinutes();
    return t >= CENTER_OPEN_MIN && t < CENTER_CLOSE_MIN;
  });

  useEffect(() => {
    const tick = () => {
      const t = getColomboMinutes();
      setIsOpen(t >= CENTER_OPEN_MIN && t < CENTER_CLOSE_MIN);
    };
    tick();
    const id = setInterval(tick, 30_000); // re-check every 30s
    return () => clearInterval(id);
  }, []);

  return (
    <span
      className={`mt-1.5 inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-medium ${isOpen ? "bg-[#DDF7EE] text-[#12806A]" : "bg-[#FEE2E2] text-[#B91C1C]"
        }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${isOpen ? "bg-[#12806A]" : "bg-[#DC2626]"}`}
      />
      {isOpen ? "Open · 8:00 AM – 9:30 PM" : "Closed"}
    </span>
  );
};

/* ---------- inline "Your Scheduled Order List" (replaces OrderListModal) ---------- */
const ScheduledOrderList: React.FC<{
  orders: Date[];
  scheduleInfo: CheckoutScheduleInfo | null;
  selectedDays: string[];
}> = ({ orders, scheduleInfo, selectedDays }) => {
  const noOrders = orders.length === 0;

  const limitingPackage =
    scheduleInfo?.oneTimePackages?.find((p) => p.packageId === scheduleInfo.limitingPackageId) ?? null;
  const blockedByExpiry = noOrders && !!limitingPackage;

  const firstOrderIsEarliest =
    !noOrders && !!scheduleInfo?.earliestDate && toDateStr(orders[0]) === scheduleInfo.earliestDate;

  if (noOrders) {
    return blockedByExpiry ? (
      <div className="rounded-xl bg-[#F1F2F7] px-5 py-5 text-center text-sm leading-relaxed text-[#4A4A7A]">
        <p>
          We&apos;re sorry, but we&apos;re unable to fulfill your request at this time. Unfortunately, there are no
          available dates within the next two weeks, and your package expires on{" "}
          {formatExpiry(limitingPackage!.endDate!)}.
        </p>
        <p className="mt-3">We apologize for the inconvenience and appreciate your understanding.</p>
      </div>
    ) : (
      <p className="text-center text-sm text-red-600">
        No orders can be scheduled for the selected day(s). Please choose a different day.
      </p>
    );
  }

  const daysLabel = selectedDays.map((d) => DAY_FULL[d] ?? d).join(" and ");

  return (
    <div className="rounded-2xl bg-[#F4F2FF] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="text-[13px] font-semibold text-[#1B1D21]">
          Your Scheduled Order List ({String(orders.length).padStart(2, "0")} Orders)
        </p>
        <span className="rounded-full bg-[#DDF7EE] px-3 py-1 text-[10.5px] font-medium text-[#12806A]">
          Recurring Weekly Orders • {daysLabel}
        </span>
      </div>

      <div className="grid max-h-[340px] grid-cols-1 gap-3 overflow-y-auto sm:grid-cols-2">
        {orders.map((date, idx) => (
          <div key={idx} className="rounded-xl bg-white px-4 py-3">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[13px] font-semibold text-[#FF6338]">{getOrdinal(idx + 1)} Order</p>
              {idx === 0 && firstOrderIsEarliest && (
                <span className="flex items-center gap-1.5 rounded-full bg-[#DDF7EE] px-2.5 py-0.5 text-[10px] font-medium text-[#12806A]">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#12806A]" />
                  Payment Is Due Today for Card Orders
                </span>
              )}
            </div>
            <p className="mt-1 text-[13px] font-semibold text-[#1B1D21]">
              {date.toLocaleDateString("en-US", {
                weekday: "long",
                month: "short",
                day: "numeric",
                year: "numeric",
              })}
            </p>
          </div>
        ))}
      </div>
    </div>
  );
};

const Page: React.FC = () => {
  const NavArray = [
    { name: "Cart", path: "/cart", status: true },
    { name: "Checkout", path: "/checkout", status: true },
    { name: "Payment", path: "/payment", status: false },
  ];
  const dispatch = useDispatch<AppDispatch>();
  // const storedFormData = useSelector((state: RootState) => state.checkout);

  const [formData, setFormDataLocal] = useState<FormData>(initialFormState);

  const [errors, setErrors] = useState<FormErrors>(initioalError);

  const [duplicatePhoneError, setDuplicatePhoneError] = useState("");

  const token = useSelector((state: RootState) => state.auth.token) as | string | null;
  const [usePreviousAddress, setUsePreviousAddress] = useState(false);
  const cartData = useSelector(selectCartForOrder);

  const [isLoading, setIsLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [isLoadingAddress, setIsLoadingAddress] = useState(false); // New state for address loading
  const [successMsg, setSuccessMsg] = useState("");
  const [errorMsg, setErrorMsg] = useState("");
  const cartPrices = useSelector((state: RootState) => state.cart) || null;
  const { cartId } = useSelector((state: RootState) => state.cartItems);
  const router = useRouter();
  const [showErrorPopup, setShowErrorPopup] = useState(false);
  const [showSuccessPopup, setShowSuccessPopup] = useState(false);
  const [searchParamsLoaded, setSearchParamsLoaded] = useState(false);
  const [selectedPickupCenter, setSelectedPickupCenter] = useState<PickupCenter | null>(null);
  const [pickupCenters, setPickupCenters] = useState<PickupCenter[]>([]);
  const [loadingCenters, setLoadingCenters] = useState(false);
  const [mapCenter, setMapCenter] = useState<[number, number]>([
    6.9271, 79.8612,
  ]); // Default to Colombo
  const [mapZoom, setMapZoom] = useState(12);
  const [cities, setCities] = useState<City[]>([]);
  const [loadingCities, setLoadingCities] = useState(false);
  const [selectedCity, setSelectedCity] = useState<City | null>(null);
  const [deliveryCharge, setDeliveryCharge] = useState<number>(0); // Default charge
  const [isGeoModalOpen, setIsGeoModalOpen] = useState(false);
  const [companycenterId, setCompanycenterId] = useState<number | null>(null);
  const [isViewOnly, setIsViewOnly] = useState(false);
  const memoizedPickupCenters = useMemo(() => pickupCenters, [pickupCenters]);
  const authCart = useSelector((state: RootState) => state.auth.cart);
  const [addressMode, setAddressMode] = useState<"recent" | "previous" | "new">("recent");
  const [hasRecentAddress, setHasRecentAddress] = useState(false);
  const [hasPreviousAddress, setHasPreviousAddress] = useState(false);
  const [addressOptionsResolving, setAddressOptionsResolving] = useState(true);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [selectedAddressKey, setSelectedAddressKey] = useState<string | null>(null);
  const [loadingSavedAddresses, setLoadingSavedAddresses] = useState(false);
  const [recentAddressInfo, setRecentAddressInfo] = useState<{ saveAs: string; isSavedAddress: boolean } | null>(null);
  const [cityAvailabilityMap, setCityAvailabilityMap] = useState<Map<string, boolean>>(new Map());
  const [cityNotAvailable, setCityNotAvailable] = useState(false);
  const [citySearchTerm, setCitySearchTerm] = useState("");
  const [isCityDropdownOpen, setIsCityDropdownOpen] = useState(false);
  const cityDropdownRef = useRef<HTMLDivElement>(null);
  const cityListRef = useRef<HTMLUListElement>(null);
  const [cityScrollIndicator, setCityScrollIndicator] = useState({ thumbSize: 100, thumbTop: 0 });

  // const [showPackagePopup, setShowPackagePopup] = useState(false);
  // const [packageHandlingOption, setPackageHandlingOption] = useState<"review" | "finalize">("review");
  const cartPackages = useSelector((state: RootState) => state.cartItems.packages);
  const isWholesale = useSelector((state: RootState) =>
    (state.auth.user?.buyerType ?? "").toLowerCase().includes("wholesale"),
  );
  // console.log("buyer type:", useSelector((state: RootState) => state.auth.user?.buyerType));

  // console.log("isWholesale:", isWholesale);
  // Default building type used whenever a fresh form is created
  const defaultBuildingType = isWholesale ? "House" : "Apartment";

  // Wholesale accounts can only ever use "House"
  const resolveBuildingType = (type?: string | null) =>
    isWholesale ? "House" : type || "Apartment";


  useEffect(() => {
    if (isWholesale && formData.buildingType !== "House") {
      setFormDataLocal((prev) => ({ ...prev, buildingType: "House" }));
    }
  }, [isWholesale, formData.buildingType]);

  // Fresh-form factory (replaces direct use of initialFormState for resets)
  const getFreshForm = (deliveryMethod: string): FormData => ({
    ...initialFormState,
    deliveryMethod,
    buildingType: defaultBuildingType,
  });
  const userNearestCity = useSelector(
    (state: RootState) => state.auth.user?.nearesCity,
  ) as string | null | undefined;
  const [isNewAddressCityLocked, setIsNewAddressCityLocked] = useState(false);
  const hasPackages = cartPackages.length > 0;

  const [showOrderListModal, setShowOrderListModal] = useState(false);
  const [generatedOrders, setGeneratedOrders] = useState<Date[]>([]);
  const [scheduleInfo, setScheduleInfo] = useState<CheckoutScheduleInfo | null>(null);
  const [loadingScheduleInfo, setLoadingScheduleInfo] = useState(true);

  const isReadOnly =
    formData.deliveryMethod === "home" &&
    (addressMode === "recent" || (addressMode === "previous" && !!selectedAddressKey));

  const isCityFieldLocked =
    isReadOnly ||
    (formData.deliveryMethod === "home" && addressMode === "new" && !hasRecentAddress);

  const hideDeliveryInfoSection =
    formData.deliveryMethod === "home" &&
    addressMode === "previous" &&
    !!selectedAddressKey;

  const firstCardRef = useRef<HTMLDivElement>(null);
  const [twoRowHeight, setTwoRowHeight] = useState<number | null>(null);
  const cartPackagesAll = cartPackages; // already declared above, shown for clarity

  const packageTotal = useMemo(() => {
    const active = (cartPackages || []).filter((p: any) => p.status !== "Disabled");

    const mainTotal = active.reduce(
      (sum: number, p: any) => sum + Number(p.price) * p.quantity,
      0,
    );

    return mainTotal + getAddonTotals(active).total;
  }, [cartPackages]);

  /* 2c. ADD right after the `isUndeliverable` useMemo */
  const scheduledOrders = useMemo(() => {
    const ready =
      formData.scheduleType !== "One Time" &&
      formData.selectedDays.length > 0 &&
      !!formData.validPeriod &&
      (formData.scheduleType !== "Twice a week" || formData.selectedDays.length === 2);
    if (!ready) return null; // null = nothing chosen yet, [] = no valid dates
    return generateScheduledOrderDates(
      formData.scheduleType,
      formData.selectedDays,
      formData.validPeriod,
      scheduleInfo?.minDeliveryDate,
      scheduleInfo?.latestDate,
    );
  }, [formData.scheduleType, formData.selectedDays, formData.validPeriod, scheduleInfo]);

  const firstDeliveryDate =
    formData.scheduleType === "One Time"
      ? formData.deliveryDate
      : scheduledOrders?.[0] ? toDateStr(scheduledOrders[0]) : "";

  const isFreeDelivery =
    formData.deliveryMethod === "home" &&
    !!firstDeliveryDate &&
    firstDeliveryDate === scheduleInfo?.freeDeliveryDate;

  const effectiveDeliveryFee = isFreeDelivery ? 0 : deliveryCharge;

  /* 2d. ADD just before the `return (` */
  const isHome = formData.deliveryMethod === "home";
  const isPickup = formData.deliveryMethod === "pickup";
  const isRecurring = formData.scheduleType !== "One Time";
  const star = isReadOnly ? "" : " *"; // recent address is read-only: no asterisks
  const scheduleStepNo = hideDeliveryInfoSection ? "01" : "02";

  // order summary numbers (display only – same totals you already use)
  const alaCarteGross = Math.max(
    Number(((cartData?.grandTotal || 0) - packageTotal).toFixed(2)),
    0,
  );
  const discountAmt = cartData?.discountAmount || 0;
  const alaCarteNet = alaCarteGross - discountAmt;

  const addressModeOptions = [
    hasPreviousAddress && { value: "previous", label: "Saved Address" },
    hasRecentAddress && { value: "recent", label: "Recent Address" },
    {
      value: "new",
      label: hasPreviousAddress || hasRecentAddress ? "New Address" : "Use a New Address",
    },
  ].filter(Boolean) as { value: "recent" | "previous" | "new"; label: string }[];

  const addressColsClass =
    addressModeOptions.length === 3
      ? "sm:grid-cols-3"
      : addressModeOptions.length === 2
        ? "sm:grid-cols-2"
        : "sm:grid-cols-1"; // single "Use a New Address" pill spans the full card width

  const attachedGeoLocation: [number, number] | null =
    formData.geoLatitude !== null && formData.geoLongitude !== null
      ? [formData.geoLatitude, formData.geoLongitude]
      : null;

  const openViewOnlyMap = () => {
    setIsViewOnly(true);
    setIsGeoModalOpen(true);
  };

  const renderTextField = (
    label: string,
    field: "buildingNo" | "buildingName" | "flatNumber" | "floorNumber" | "houseNo" | "street",
    placeholder: string,
    capitalize = false,
  ) => (
    <div>
      <label className={labelCls}>
        {label}
        {star}
      </label>
      <input
        type="text"
        value={formData[field]}
        readOnly={isReadOnly}
        placeholder={placeholder}
        onChange={(e) => {
          const v = e.target.value.replace(/^\s+/, "");
          handleFieldChange(field, capitalize ? capitalizeFirstLetter(v) : v);
        }}
        onKeyDown={(e) => {
          if (e.key === " " && e.currentTarget.selectionStart === 0) e.preventDefault();
        }}
        className={`${inputCls(errors[field], isReadOnly)} ${capitalize ? "capitalize" : ""}`}
      />
      {errors[field] && <p className={errCls}>{errors[field]}</p>}
    </div>
  );

  const [allCityResults, setAllCityResults] = useState<CityResult[]>([]);
  const scheduleInfoRef = useRef<CheckoutScheduleInfo | null>(null);
  const fetchScheduleInfo = async (): Promise<CheckoutScheduleInfo | null> => {
    try {
      const res = await getCheckoutScheduleInfo(token);
      if (res.status) {
        setScheduleInfo(res.data);
        scheduleInfoRef.current = res.data;
        return res.data;
      }
    } catch (error: any) {
      console.error("Failed to fetch schedule info:", error);
      setErrorMsg(error.message || "Failed to load scheduling information.");
      setShowErrorPopup(true);
    } finally {
      setLoadingScheduleInfo(false);
    }
    return null;
  };

  useEffect(() => {
    if (token) fetchScheduleInfo();
  }, [token]);

  useEffect(() => {
    const fetchCityAvailability = async () => {
      try {
        const results: CityResult[] = await getAllCities();
        setAllCityResults(results);

        const map = new Map<string, boolean>();
        results.forEach((c) => map.set(c.city.trim().toLowerCase(), c.isAvailable));
        setCityAvailabilityMap(map);
      } catch (error) {
        console.error("Failed to fetch city availability:", error);
      }
    };
    fetchCityAvailability();
  }, []);

  const hasAutoFilledNearestCity = useRef(false);

  useEffect(() => {
    if (addressMode !== "new" || formData.deliveryMethod !== "home") {
      hasAutoFilledNearestCity.current = false;
    }
  }, [addressMode, formData.deliveryMethod]);

  useEffect(() => {
    if (
      formData.deliveryMethod === "home" &&
      addressMode === "new" &&
      userNearestCity &&
      allCityResults.length > 0 &&
      cities.length > 0 &&
      !formData.cityName &&
      !hasAutoFilledNearestCity.current
    ) {
      hasAutoFilledNearestCity.current = true;
      handleCitySelect(userNearestCity);
      setCitySearchTerm(userNearestCity);
    }
  }, [
    addressMode,
    formData.deliveryMethod,
    userNearestCity,
    allCityResults,
    cities,
    formData.cityName,
  ]);

  useLayoutEffect(() => {
    if (firstCardRef.current) {
      const cardHeight = firstCardRef.current.offsetHeight;
      const gap = 12; // matches gap-3 (0.75rem = 12px)
      setTwoRowHeight(cardHeight * 2 + gap);
    }
  }, [savedAddresses, addressMode]);

  useEffect(() => {
    // Only run on client side
    if (typeof window === "undefined") return;

    // Get search params from window.location
    const urlParams = new URLSearchParams(window.location.search);
    const deliveryMethodFromQuery = urlParams.get("deliveryMethod");

    if (
      deliveryMethodFromQuery &&
      (deliveryMethodFromQuery === "home" ||
        deliveryMethodFromQuery === "pickup")
    ) {
      setFormDataLocal((prev) => ({
        ...prev,
        deliveryMethod: deliveryMethodFromQuery,
      }));
    }

    setSearchParamsLoaded(true);
  }, []);


  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (cityDropdownRef.current && !cityDropdownRef.current.contains(e.target as Node)) {
        setIsCityDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);



  useEffect(() => {
    const baseTotal = cartData?.grandTotal || 0;
    const discount = cartData?.discountAmount || 0;
    const fee = formData.deliveryMethod === "home" ? effectiveDeliveryFee : 0;

    dispatch(updateCartInfo({
      price: parseFloat((baseTotal - discount + fee).toFixed(2)),
      count: authCart.count,
      creditBalance: authCart.creditBalance,
    }));
  }, [effectiveDeliveryFee, formData.deliveryMethod]);

  useEffect(() => {
    // Only run on client side
    if (typeof window === "undefined") return;

    const fetchPickupCenters = async () => {
      if (formData.deliveryMethod === "pickup") {
        setLoadingCenters(true);
        try {
          const response = await getPickupCenters();
          if (response.success) {
            setPickupCenters(response.data);
          }
        } catch (error: any) {
          console.error("Failed to fetch pickup centers:", error);
          setErrorMsg(error.message || "Failed to load pickup centers.");
          setShowErrorPopup(true);
        } finally {
          setLoadingCenters(false);
        }
      }
    };

    fetchPickupCenters();
  }, [formData.deliveryMethod, token]);

  useEffect(() => {
    // Check if both phone numbers are filled and identical
    if (
      formData.phone1 &&
      formData.phone2 &&
      formData.phone1.trim() === formData.phone2.trim() &&
      formData.phoneCode1 === formData.phoneCode2
    ) {
      setDuplicatePhoneError(
        "Phone Number 1 and Phone Number 2 cannot be the same",
      );
    } else {
      setDuplicatePhoneError("");
    }
  }, [
    formData.phone1,
    formData.phone2,
    formData.phoneCode1,
    formData.phoneCode2,
  ]);

  useEffect(() => {
    setCitySearchTerm(selectedCity?.city || "");
  }, [selectedCity]);

  useEffect(() => {
    const fetchCities = async () => {
      setLoadingCities(true);
      try {
        const response = await getCities();
        if (response.success) {
          setCities(response.data);
        }
      } catch (error: any) {
        console.error("Failed to fetch cities:", error);
        setErrorMsg(error.message || "Failed to load cities.");
        setShowErrorPopup(true);
      } finally {
        setLoadingCities(false);
      }
    };

    fetchCities();
  }, []);

  useEffect(() => {
    const fetchCityAvailability = async () => {
      try {
        const results: CityResult[] = await getAllCities();
        const map = new Map<string, boolean>();
        results.forEach((c) => map.set(c.city.trim().toLowerCase(), c.isAvailable));
        setCityAvailabilityMap(map);
      } catch (error) {
        console.error("Failed to fetch city availability:", error);
      }
    };

    fetchCityAvailability();
  }, []);

  const isCityAvailable = (cityName: string): boolean => {
    if (!cityName) return true;
    if (cityAvailabilityMap.size === 0) return true; // don't block while loading or on fetch failure
    return cityAvailabilityMap.get(cityName.trim().toLowerCase()) ?? true;
  };

  const hasInitializedAddressOptions = useRef(false);

  useEffect(() => {
    if (
      formData.deliveryMethod === "home" &&
      searchParamsLoaded &&
      !loadingCities &&                          // cities fetch attempt has completed
      !hasInitializedAddressOptions.current
    ) {
      hasInitializedAddressOptions.current = true;
      initializeAddressOptions();
    }
  }, [formData.deliveryMethod, searchParamsLoaded, loadingCities]);

  const handleScheduleTypeChange = (value: string) => {
    if (value === formData.scheduleType) return;
    setFormDataLocal((prev) => ({
      ...prev,
      scheduleType: value,
      selectedDays: [],
      validPeriod: "",
      // timeSlot is kept: every frequency uses the same time slot options
      deliveryDate: "",
    }));
    setErrors((prev) => ({
      ...prev,
      selectedDays: "",
      validPeriod: "",
      deliveryDate: "",
    }));
    setGeneratedOrders([]);
    setShowOrderListModal(false);
  };

  const handleDaySelect = (day: string) => {
    setFormDataLocal((prev) => {
      if (prev.scheduleType === "Once a week") {
        return { ...prev, selectedDays: [day] };
      }
      if (prev.scheduleType === "Twice a week") {
        const exists = prev.selectedDays.includes(day);
        let updated: string[];
        if (exists) {
          updated = prev.selectedDays.filter((d) => d !== day);
        } else if (prev.selectedDays.length < 2) {
          updated = [...prev.selectedDays, day];
        } else {
          // keep only the most recent 2 selections
          updated = [prev.selectedDays[1], day];
        }
        return { ...prev, selectedDays: updated };
      }
      return prev;
    });
    setErrors((prev) => ({ ...prev, selectedDays: "" }));
  };

  const handleViewOrders = () => {
    const dates = generateScheduledOrderDates(
      formData.scheduleType,
      formData.selectedDays,
      formData.validPeriod,
      scheduleInfo?.minDeliveryDate,
      scheduleInfo?.latestDate,
    );
    setGeneratedOrders(dates);
    setShowOrderListModal(true);
  };

  const filteredCityOptions = useMemo(() => {
    const term = citySearchTerm.trim().toLowerCase();

    const base = term
      ? allCityResults.filter((c) => c.city.toLowerCase().includes(term))
      : allCityResults;

    // Available first, then "Coming Soon"; each group sorted A → Z
    return [...base].sort((a, b) => {
      if (a.isAvailable !== b.isAvailable) {
        return a.isAvailable ? -1 : 1;
      }
      return a.city.localeCompare(b.city, undefined, { sensitivity: "base" });
    });
  }, [citySearchTerm, allCityResults]);

  const updateCityScrollIndicator = useCallback(() => {
    const list = cityListRef.current;
    if (!list || list.scrollHeight <= list.clientHeight) {
      setCityScrollIndicator({ thumbSize: 100, thumbTop: 0 });
      return;
    }

    const thumbSize = Math.max((list.clientHeight / list.scrollHeight) * 100, 12);
    const scrollRatio = list.scrollTop / (list.scrollHeight - list.clientHeight);
    setCityScrollIndicator({ thumbSize, thumbTop: scrollRatio * (100 - thumbSize) });
  }, []);

  useEffect(() => {
    if (!isCityDropdownOpen) return;
    const frame = requestAnimationFrame(updateCityScrollIndicator);
    return () => cancelAnimationFrame(frame);
  }, [filteredCityOptions.length, isCityDropdownOpen, updateCityScrollIndicator]);

  const handleCitySearchChange = (value: string) => {
    setCitySearchTerm(value);
    setIsCityDropdownOpen(true);

    if (!value.trim()) {
      setSelectedCity(null);
      setFormDataLocal((prev) => ({ ...prev, cityName: "" }));
      setDeliveryCharge(0);
      setCityNotAvailable(false);
    }
  };

  const handleCityArrowClick = () => {
    if (isCityFieldLocked) return;
    setIsCityDropdownOpen((prev) => !prev);
  };

  const handleCityClear = () => {
    setCitySearchTerm("");
    setSelectedCity(null);
    setFormDataLocal((prev) => ({ ...prev, cityName: "" }));
    setDeliveryCharge(0);
    setCityNotAvailable(false);
    setErrors((prev) => ({ ...prev, cityName: "" }));
    setIsCityDropdownOpen(true);
  };

  const handleCityOptionSelect = (city: CityResult) => {
    handleCitySelect(city.city);
    setCitySearchTerm(city.city);
    setIsCityDropdownOpen(false);
  };

  const initializeAddressOptions = async () => {
    setAddressOptionsResolving(true);
    setIsLoadingAddress(true);
    setLoadingSavedAddresses(true);
    setErrors(initioalError);

    try {
      const [recentResult, savedResult] = await Promise.allSettled([
        getRecentOrderAddress(token),
        getSavedAddresses(token),
      ]);

      // --- Saved addresses: always populate this, regardless of recent's outcome ---
      let savedList: SavedAddress[] = [];
      if (savedResult.status === "fulfilled" && savedResult.value?.status && savedResult.value?.hasAddress) {
        savedList = savedResult.value.result;
        setHasPreviousAddress(true);
        setSavedAddresses(savedList);
      } else {
        setHasPreviousAddress(false);
        setSavedAddresses([]);
      }

      // --- Recent address: decide default mode + prefill ---
      const recentOk =
        recentResult.status === "fulfilled" &&
        recentResult.value?.status &&
        recentResult.value?.hasAddress;

      if (recentOk) {
        setHasRecentAddress(true);
        setAddressMode("recent");
        prefillFromRecent(recentResult.value.result);
      } else {
        setHasRecentAddress(false);

        if (savedList.length > 0) {
          setAddressMode("previous");
          selectSavedAddress(savedList[0]);
        } else {
          setAddressMode("new");
          setSelectedCity(null);
          setFormDataLocal((prev) => getFreshForm(prev.deliveryMethod));
          setDeliveryCharge(0);
          hasAutoFilledNearestCity.current = false;
        }
      }
    } catch (error: any) {
      console.error("Failed to initialize address options:", error);
      setHasRecentAddress(false);
      setHasPreviousAddress(false);
      setAddressMode("new");
    } finally {
      setIsLoadingAddress(false);
      setLoadingSavedAddresses(false);
      setAddressOptionsResolving(false);
    }
  };

  const prefillFromRecent = (data: any) => {
    const cityData = cities.find(
      (city) => city.city.toLowerCase() === (data.city || "").toLowerCase(),
    );
    if (cityData) {
      setSelectedCity(cityData);
      const charge = parseFloat(cityData.charge);
      setDeliveryCharge(charge);
      setCompanycenterId(cityData.companycenterId);
    }
    setCityNotAvailable(!isCityAvailable(data.city || ""));

    setRecentAddressInfo({
      saveAs: data.saveAs || "",
      isSavedAddress: !!data.isSavedAddress,
    });

    setFormDataLocal((prev) => ({
      ...prev,
      buildingType: resolveBuildingType(data.buildingType),
      title: data.title ? data.title.replace(/\./g, "") : "",
      fullName: data.fullName || "",
      phone1: data.phone1 || "",
      phone2: data.phone2 || "",
      phoneCode1: data.phonecode1 || "+94",
      phoneCode2: data.phonecode2 || "+94",
      scheduleType: "One Time",
      houseNo: data.houseNo || "",
      street: data.streetName || "",
      cityName: data.city || "",
      buildingNo: data.buildingNo || "",
      buildingName: data.buildingName || "",
      flatNumber: data.unitNo || "",
      floorNumber: data.floorNo || "",
      geoLatitude: data.latitude ? parseFloat(data.latitude) : null,
      geoLongitude: data.longitude ? parseFloat(data.longitude) : null,
      saveAs: data.isSavedAddress ? (data.saveAs || "") : "",
    }));
  };


  // 5. Create city dropdown options
  const cityOptions = cities.map((city) => ({
    value: city.id.toString(),
    label: city.city,
    comCenId: city.companycenterId,
  }));

  const handleLocationSelect = (lat: number, lng: number) => {
    setFormDataLocal((prev) => ({
      ...prev,
      geoLatitude: lat,
      geoLongitude: lng,
    }));

    // Clear any geo location errors
    setErrors((prev) => ({
      ...prev,
      geoLatitude: "",
      geoLongitude: "",
    }));
  };

const handleAddressOptionChange = async (value: "recent" | "previous" | "new") => {
  if (value === "recent") {
    setAddressMode("recent");
    setIsLoadingAddress(true);
    setErrors(initioalError);
    try {
      const response = await getRecentOrderAddress(token);
      if (response && response.status && response.hasAddress) {
        prefillFromRecent(response.result);
      }
    } catch (error: any) {
      console.error("Failed to fetch recent order address:", error);
    } finally {
      setIsLoadingAddress(false);
    }
  } else if (value === "previous") {
    setAddressMode("previous");
    setRecentAddressInfo(null);

    // Re-apply when coming from "New Address" or from Pickup, because both clear the city and fee
    const needsApply =
      addressMode !== "previous" || formData.deliveryMethod !== "home";

    // Keep the previously selected address, or fall back to the first one
    const addr =
      savedAddresses.find((a) => a.addressKey === selectedAddressKey) ??
      savedAddresses[0];

    if (needsApply && addr) {
      selectSavedAddress(addr);
    }
  } else {
    setAddressMode("new");
    setRecentAddressInfo(null);
    setSelectedAddressKey(null);
    setSelectedCity(null);
    setCityNotAvailable(false);
    setFormDataLocal((prev) => getFreshForm(prev.deliveryMethod));
    setDeliveryCharge(0);
    hasAutoFilledNearestCity.current = false;
  }
};



  const selectSavedAddress = (addr: SavedAddress) => {
    setSelectedAddressKey(addr.addressKey);

    const cityData = cities.find(
      (city) => city.city.toLowerCase() === (addr.city || "").toLowerCase(),
    );
    if (cityData) {
      setSelectedCity(cityData);
      const charge = parseFloat(cityData.charge);
      setDeliveryCharge(charge);
      setCompanycenterId(cityData.companycenterId);
    }

    if (cityData) {
      setSelectedCity(cityData);
      const charge = parseFloat(cityData.charge);
      setDeliveryCharge(charge);
      setCompanycenterId(cityData.companycenterId);
    }
    setCityNotAvailable(!isCityAvailable(addr.city || ""));


    setFormDataLocal((prev) => ({
      ...prev,
      buildingType: resolveBuildingType(addr.buildingType),
      title: addr.title ? addr.title.replace(/\./g, "") : "",
      fullName: addr.fullName || "",
      phone1: addr.phone1 || "",
      phone2: addr.phone2 || "",
      phoneCode1: addr.phonecode1 || "+94",
      phoneCode2: addr.phonecode2 || "+94",
      scheduleType: "One Time",
      houseNo: addr.houseNo || "",
      street: addr.streetName || "",
      cityName: addr.city || "",
      buildingNo: addr.buildingNo || "",
      buildingName: addr.buildingName || "",
      flatNumber: addr.unitNo || "",
      floorNumber: addr.floorNo || "",
      geoLatitude: addr.latitude ? parseFloat(addr.latitude as any) : null,
      geoLongitude: addr.longitude ? parseFloat(addr.longitude as any) : null,
      saveAs: addr.saveAs || "", // Add this
    }));

    setErrors((prev) => ({
      ...prev,
      title: "",
      fullName: "",
      phone1: "",
      houseNo: "",
      street: "",
      cityName: "",
      buildingName: "",
      buildingNo: "",
      flatNumber: "",
      floorNumber: "",
      geoLatitude: "",
      geoLongitude: "",
    }));
  };

  useEffect(() => {
    if (searchParamsLoaded && !fetching && !formData.title.trim()) {
      setErrors((prev) => ({
        ...prev,
        title: "Title is required.",
      }));
    }
  }, [searchParamsLoaded, fetching, formData.title]);

  const calculateFinalTotal = (): number => {
    const baseTotal = cartData?.grandTotal || 0;
    const discount = cartData?.discountAmount || 0;

    // effectiveDeliveryFee is 0 when delivery is free
    const fee = formData.deliveryMethod === "home" ? effectiveDeliveryFee : 0;
    return baseTotal - discount + fee;
  };

  const handleCenterSelect = (centerId: string, centerName: string) => {
    const selectedCenter = pickupCenters.find(
      (center) => center.value === centerId,
    );

    if (selectedCenter) {
      const centerIdAsNumber = parseInt(centerId, 10);
      setSelectedPickupCenter(selectedCenter);
      setFormDataLocal((prev) => ({ ...prev, centerId: centerIdAsNumber }));
      setErrors((prev) => ({ ...prev, centerId: "" }));
      setMapCenter([selectedCenter.latitude, selectedCenter.longitude]);
      setMapZoom(15);
    }
  };

  const pickupCenterOptions = pickupCenters.map((center) => ({
    value: center.value,
    label: center.label,
  }));


  const readOnlyFields: (keyof FormData)[] = [
    "title",
    "fullName",
    "phone1",
    "phone2",
    "phoneCode1",
    "phoneCode2",
    "buildingType",
    "buildingNo",
    "buildingName",
    "flatNumber",
    "floorNumber",
    "houseNo",
    "street",
    "cityName",
    "geoLatitude",
    "geoLongitude",
  ];

  const handleFieldChange = (field: keyof FormData, value: string | number) => {
    if (isReadOnly && readOnlyFields.includes(field)) return;

    // Wholesale users cannot choose Apartment for a new address
    if (
      isWholesale &&
      addressMode === "new" &&
      field === "buildingType" &&
      value === "Apartment"
    ) {
      return;
    }
    // Update the form state
    setFormDataLocal((prev) => ({ ...prev, [field]: value }));

    // Validate the field with the updated form data
    const updatedFormData = { ...formData, [field]: value };
    const error = validateField(field, value, updatedFormData);
    setErrors((prev) => ({ ...prev, [field]: error }));

    if (field === "deliveryMethod") {
      // Clear errors for all fields first
      setErrors({
        centerId: "",
        deliveryMethod: "",
        title: "",
        fullName: "",
        phone1: "",
        phone2: "",
        buildingType: "",
        deliveryDate: "",
        timeSlot: "",
        phoneCode1: "",
        phoneCode2: "",
        buildingNo: "",
        buildingName: "",
        flatNumber: "",
        floorNumber: "",
        houseNo: "",
        street: "",
        cityName: "",
        scheduleType: "",
        selectedDays: "",   // NEW
        validPeriod: "",    // NEW
        geoLatitude: "",
        geoLongitude: "",
        saveAs: "",
      });

      if (value === "home") {
        setUsePreviousAddress(true);
        setSelectedPickupCenter(null);

        if (hasRecentAddress) handleAddressOptionChange("recent");
        else if (hasPreviousAddress) handleAddressOptionChange("previous");
        else handleAddressOptionChange("new");
      } else if (value === "pickup") {
        setUsePreviousAddress(false);
        setSelectedCity(null); // Clear city selection
        setCityNotAvailable(false);
        setDeliveryCharge(0); // Reset delivery charge
        const basicInfo = {
          title: formData.title,
          fullName: formData.fullName,
          phone1: formData.phone1,
          phone2: formData.phone2,
          phoneCode1: formData.phoneCode1,
          phoneCode2: formData.phoneCode2,
          deliveryDate: formData.deliveryDate,
          timeSlot: formData.timeSlot,
        };

        setFormDataLocal(() => ({
          ...getFreshForm(value as string),   // was ...initialFormState
          ...basicInfo,
        }));
      }
    }
  };

  const isUndeliverable = useMemo(() => {
    if (!scheduleInfo) return false;

    // Server says no date is possible (package expires too soon)
    if (!scheduleInfo.isSchedulable) return true;

    // Recurring: no order date survives the expiry cutoff
    if (
      formData.scheduleType !== "One Time" &&
      formData.selectedDays.length > 0 &&
      formData.validPeriod
    ) {
      const dates = generateScheduledOrderDates(
        formData.scheduleType,
        formData.selectedDays,
        formData.validPeriod,
        scheduleInfo.minDeliveryDate,
        scheduleInfo.latestDate,
      );
      return dates.length === 0;
    }

    return false;
  }, [scheduleInfo, formData.scheduleType, formData.selectedDays, formData.validPeriod]);

  const isFormValid = (): boolean => {
    const isHomeDelivery = formData.deliveryMethod === "home";
    const isPickup = formData.deliveryMethod === "pickup";
    const isApartment = formData.buildingType === "Apartment";
    if (isUndeliverable) return false;
    // Check for duplicate phone numbers
    if (duplicatePhoneError) {
      return false;
    }

    const requiredFields = [
      "title",
      "fullName",
      "phone1",
      "timeSlot",
    ];

    if (formData.scheduleType === "One Time") {
      requiredFields.push("deliveryDate");
    } else {
      requiredFields.push("selectedDays", "validPeriod");
    }

    // Add delivery method specific required fields
    if (isPickup) {
      requiredFields.push("centerId");
    }

    if (isHomeDelivery) {
      requiredFields.push("buildingType", "houseNo", "street", "cityName");
      // ADD THESE LINES:
      requiredFields.push("geoLatitude", "geoLongitude");

      // Add apartment specific required fields
      if (isApartment) {
        requiredFields.push(
          "buildingName",
          "buildingNo",
          "flatNumber",
          "floorNumber",
        );
      }
    }

    for (const field of requiredFields) {
      const value = formData[field as keyof FormData];

      if (field === "centerId" || field === "geoLatitude" || field === "geoLongitude") {
        if (value === null || value === undefined) return false;
      } else if (field === "selectedDays") {
        const days = (value as string[]) || [];
        if (days.length === 0) return false;
        if (formData.scheduleType === "Twice a week" && days.length !== 2) return false;
      } else {
        if (!value || (typeof value === "string" && !value.trim())) return false;
      }

      const error = validateField(field as keyof FormData, value, formData);
      if (error) return false;
    }

    if (isHomeDelivery && !selectedCity) {
      return false;
    }

    // New: block submit if the chosen city isn't deliverable yet
    if (isHomeDelivery && cityNotAvailable) {
      return false;
    }

    return true;
  };

  const [isFormValidState, setIsFormValidState] = useState(false);

  useEffect(() => {
    setIsFormValidState(isFormValid());
  }, [formData, errors, scheduleInfo, isUndeliverable]);

  const handleCitySelect = (cityName: string) => {
    // Find the city in the full availability list (auth-service) — source of truth for availability
    const cityResult = allCityResults.find(
      (city) => city.city.trim().toLowerCase() === cityName.trim().toLowerCase(),
    );

    if (!cityResult) return; // shouldn't happen if called from the dropdown list itself

    // Try to find matching pricing/center data from the cart-service list (only present for available cities)
    const matchedCity = cities.find(
      (city) => city.city.trim().toLowerCase() === cityName.trim().toLowerCase(),
    );

    if (matchedCity) {
      // City has pricing/center data — fully available for delivery
      setSelectedCity(matchedCity);
      setFormDataLocal((prev) => ({
        ...prev,
        cityName: matchedCity.city,
      }));

      const charge = parseFloat(matchedCity.charge);
      setDeliveryCharge(isNaN(charge) ? 0 : charge);
      setCompanycenterId(matchedCity.companycenterId);
    } else {
      // City exists but has no pricing/center info — not deliverable yet
      setSelectedCity(null);
      setFormDataLocal((prev) => ({
        ...prev,
        cityName: cityResult.city,
      }));
      setDeliveryCharge(0);
      setCompanycenterId(null);
    }

    setCityNotAvailable(!isCityAvailable(cityResult.city));
    setErrors((prev) => ({ ...prev, cityName: "" }));
  };

  const validateField = (
    field: keyof FormData,
    value: string | number | null,
    formData: FormData,
  ): string => {
    const trimmed = typeof value === "string" ? value.trim() : "";
    const isHomeDelivery = formData.deliveryMethod === "home";
    const isPickup = formData.deliveryMethod === "pickup";
    const isApartment = formData.buildingType === "Apartment";

    switch (field) {
      case "centerId":
        if (isPickup) {
          if (value === null || value === undefined) {
            return "Please select a pickup center.";
          }
          if (typeof value === "number" && value > 0) {
            return "";
          }
          return "Please select a pickup center.";
        }
        return "";

      case "fullName":
        if (!trimmed) return `${fieldLabels.fullName} is required.`;
        if (!/^[A-Za-z\s]+$/.test(trimmed))
          return "Full Name must only contain letters and spaces.";
        return "";

      case "title":
        return !trimmed ? `${fieldLabels.title} is required.` : "";

      case "phone1":
        if (!value) return `${fieldLabels.phone1} is required.`;
        if (!/^\d{9}$/.test(value.toString()))
          return "Please enter a valid mobile number (format: 7XXXXXXXX)";
        return "";

      case "phone2":
        return value && !/^\d{9}$/.test(value.toString())
          ? "Please enter a valid mobile number (format: 7XXXXXXXX)"
          : "";

      case "timeSlot":
        return !trimmed ? `${fieldLabels.timeSlot} is required.` : "";

      case "deliveryDate": {
        if (formData.scheduleType !== "One Time") return "";
        if (!value) return `${fieldLabels.deliveryDate} is required.`;

        if (scheduleInfo) {
          const dateStr = value.toString(); // "YYYY-MM-DD" from <input type="date">
          if (dateStr < scheduleInfo.minDeliveryDate) {
            return `Please select a date from ${scheduleInfo.minDeliveryDate} onward.`;
          }
          if (scheduleInfo.latestDate && dateStr > scheduleInfo.latestDate) {
            return `Please select a date on or before ${scheduleInfo.latestDate}.`;
          }
          return "";
        }

        // Fallback if schedule info hasn't loaded
        const selectedDate = new Date(value.toString());
        const minDate = parseDateStr(getMinSelectableDateStr());
        selectedDate.setHours(0, 0, 0, 0);
        return selectedDate < minDate
          ? "Please select a valid delivery date."
          : "";
      }
        return "";

      case "selectedDays":
        if (formData.scheduleType === "One Time") return "";
        if (!formData.selectedDays || formData.selectedDays.length === 0) {
          return `${fieldLabels.selectedDays} is required.`;
        }
        if (formData.scheduleType === "Twice a week" && formData.selectedDays.length !== 2) {
          return "Please select 2 days for twice a week delivery.";
        }
        return "";

      case "validPeriod":
        return formData.scheduleType !== "One Time" && !trimmed
          ? `${fieldLabels.validPeriod} is required.`
          : "";

      case "buildingType":
        if (isHomeDelivery && !trimmed) return `${fieldLabels.buildingType} is required.`;
        if (isWholesale && addressMode === "new" && trimmed === "Apartment")
          return "Apartment is not available for wholesale accounts.";
        return "";

      case "buildingName":
      case "buildingNo":
      case "floorNumber":
      case "flatNumber":
        return isHomeDelivery && isApartment && !trimmed
          ? `${fieldLabels[field]} is required.`
          : "";

      case "street":
      case "houseNo":
        return isHomeDelivery && !trimmed
          ? `${fieldLabels[field]} is required.`
          : "";

      case "cityName":
        if (isHomeDelivery) {
          if (!trimmed) return `${fieldLabels.cityName} is required.`;
          if (!selectedCity) return "Please select a valid city.";
        }
        return "";

      case "geoLatitude":
      case "geoLongitude":
        // UPDATED: Make geo location required for home delivery
        if (isHomeDelivery) {
          if (value === null || value === undefined) {
            return `${fieldLabels.geoLatitude} is required. Please attach your location.`;
          }
        }
        return "";



      default:
        return "";
    }
  };

  const capitalizeFirstLetter = (value: string): string => {
    if (!value) return value;
    return value.charAt(0).toUpperCase() + value.slice(1);
  };

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {} as FormErrors;
    let valid = true;

    (Object.keys(formData) as Array<keyof FormData>).forEach((field) => {
      const value = formData[field];
      const error = validateField(field, value, formData);
      newErrors[field] = error;
      if (error) valid = false;
    });

    setErrors(newErrors);
    return valid;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSuccessMsg("");
    setErrorMsg("");

    // 1. Re-fetch: the 6 PM cutoff may have passed while the page was open
    const latestInfo = (await fetchScheduleInfo()) ?? scheduleInfoRef.current;

    // 2. A package in the cart expires too soon, so no date is possible
    if (latestInfo && !latestInfo.isSchedulable) {
      Swal.fire({
        icon: "error",
        title: "No delivery dates available",
        text: latestInfo.rangeText,
      });
      return;
    }

    // 3. One-time: the chosen date must still be inside the allowed range
    if (
      latestInfo &&
      formData.scheduleType === "One Time" &&
      formData.deliveryDate &&
      (formData.deliveryDate < latestInfo.minDeliveryDate ||
        (latestInfo.latestDate && formData.deliveryDate > latestInfo.latestDate))
    ) {
      setFormDataLocal((prev) => ({ ...prev, deliveryDate: "" }));
      Swal.fire({
        icon: "warning",
        title: "Schedule dates updated",
        text: `Your selected date is no longer available. ${latestInfo.rangeText}`,
      });
      return;
    }

    // 4. Standard form validation
    if (!validateForm()) {
      Swal.fire({
        icon: "error",
        title: "Invalid Form",
        text: "Please correctly fill all the required fields.",
      });
      return;
    }

    // 5. Recurring: make sure at least one order date survives the expiry cutoff
    if (formData.scheduleType !== "One Time") {
      const dates = generateScheduledOrderDates(
        formData.scheduleType,
        formData.selectedDays,
        formData.validPeriod,
        latestInfo?.minDeliveryDate,
        latestInfo?.latestDate,
      );

      if (dates.length === 0) {
        Swal.fire({
          icon: "error",
          title: "No valid order dates",
          text: "Your selected day(s) fall after a package in your cart expires. Please choose a different day.",
        });
        return;
      }
    }

    await proceedToPayment();
  };

  const proceedToPayment = async () => {
    try {
      setIsLoading(true);

      const isRecurring = formData.scheduleType !== "One Time";

      // null for One Time, JSON string for recurring
      const selectedDaysToSend: string | null = isRecurring
        ? JSON.stringify(formData.selectedDays)
        : null;

      let dataToSubmit: FormData = {
        ...initialFormState,
        deliveryMethod: formData.deliveryMethod,
        title: formData.title,
        fullName: formData.fullName,
        phone1: formData.phone1,
        phone2: formData.phone2,
        phoneCode1: formData.phoneCode1,
        phoneCode2: formData.phoneCode2,
        deliveryDate: formData.deliveryDate,
        timeSlot: formData.timeSlot,
        scheduleType: formData.scheduleType,
        selectedDays: selectedDaysToSend as any,
        validPeriod: isRecurring ? formData.validPeriod : "",
        geoLatitude: formData.geoLatitude,
        geoLongitude: formData.geoLongitude,
        companycenterId: companycenterId,
        saveAs: formData.deliveryMethod === "home" ? (formData.saveAs || "") : "",
      };

      if (formData.deliveryMethod === "home") {
        if (formData.buildingType === "Apartment") {
          dataToSubmit = {
            ...dataToSubmit,
            buildingType: formData.buildingType,
            buildingNo: formData.buildingNo,
            buildingName: formData.buildingName,
            flatNumber: formData.flatNumber,
            floorNumber: formData.floorNumber,
            houseNo: formData.houseNo,
            street: formData.street,
            cityName: formData.cityName,
          };
        } else if (formData.buildingType === "House") {
          dataToSubmit = {
            ...dataToSubmit,
            buildingType: formData.buildingType,
            houseNo: formData.houseNo,
            street: formData.street,
            cityName: formData.cityName,
          };
        }
      } else if (formData.deliveryMethod === "pickup") {
        dataToSubmit = {
          ...dataToSubmit,
          centerId: formData.centerId,
        };
      }

      dispatch(resetFormData());
      const scheduledOrderDates = generateScheduledOrderDates(
        formData.scheduleType,
        formData.selectedDays,
        formData.validPeriod,
        scheduleInfoRef.current?.minDeliveryDate ?? scheduleInfo?.minDeliveryDate,
        scheduleInfoRef.current?.latestDate ?? scheduleInfo?.latestDate,
      );



      const recurringPayload = isRecurring
        ? {
          sheduleDate: scheduledOrderDates[0]
            ? scheduledOrderDates[0].toISOString()
            : null,
          validPeriod: formData.validPeriod,
          selectedDays: selectedDaysToSend,
        }
        : {
          sheduleDate: formData.deliveryDate
            ? new Date(formData.deliveryDate).toISOString()
            : null,
          validPeriod: null,
          selectedDays: null,
        };

      dispatch(
        setFormData({
          ...dataToSubmit,
          ...recurringPayload,
          // ESPD: gap-based, NOT the temporary blocking date
          earliestPossibleDate:
            scheduleInfoRef.current?.earliestDate ??
            scheduleInfo?.earliestDate ??
            getMinDateStr(),
          isFinalizeImdt: hasPackages ? 1 : 0,
        } as any),
      );

      localStorage.setItem("deliveryCharge", effectiveDeliveryFee.toString());

      await new Promise((resolve) => setTimeout(resolve, 2500));
      router.push("/payment");
    } catch (err: any) {
      setErrorMsg(err.message || "Check out failed!");
      setShowErrorPopup(true);
    } finally {
      setIsLoading(false);
    }
  };



  // const handlePackagePopupContinue = async () => {
  //   setShowPackagePopup(false);
  //   await proceedToPayment();
  // };

  const formatPrice = (price: number): string => {
    // Convert to fixed decimal first, then add commas
    const fixedPrice = Number(price).toFixed(2);
    const [integerPart, decimalPart] = fixedPrice.split(".");

    // Add commas to integer part
    const formattedInteger = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ",");

    return `${formattedInteger}.${decimalPart}`;
  };

  const countries: any[] = [
    { code: "LK", dialCode: "+94", name: "Sri Lanka" },
  ];

  const getFlagUrl = (countryCode: string): string => {
    return `https://flagcdn.com/24x18/${countryCode.toLowerCase()}.png`;
  };

  const countryOptions = countries.map((country) => ({
    value: country.dialCode,
    label: country.dialCode,
    flag: getFlagUrl(country.code),
    countryName: country.name,
  }));

  return (
    <div className="bg-white">
      <SuccessPopup
        isVisible={showSuccessPopup}
        onClose={() => setShowSuccessPopup(false)}
        title="Check out successfull!"
        description="Let's move to next step."
        path="/payment"
      />
      <ErrorPopup
        isVisible={showErrorPopup}
        onClose={() => setShowErrorPopup(false)}
        title="Oops!"
        description="Something happen, Please try again!"
      />

      <form onSubmit={handleSubmit}>
        <div className="px-3 py-3 sm:px-4 sm:py-5 md:px-8 lg:px-12">
          <CartStepper activeStep={2} />

          <div className="flex flex-col items-start gap-6 lg:flex-row">
            {/* ═════════════ LEFT COLUMN ═════════════ */}
            <div className="w-full space-y-5 lg:w-2/3">
              {/* ───────── CARD A : Checkout (method + address mode / hub) ───────── */}
              <section className="rounded-2xl border border-[#E6E3F5] bg-white p-4 shadow-[0_2px_10px_rgba(30,20,70,0.05)] sm:p-6">
                <div className="flex flex-col gap-3 border-b border-[#EEEDF7] pb-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h1 className="text-[18px] font-semibold text-[#1B1D21]">Checkout</h1>
                    <p className="text-[13px] text-[#6B7280]">Select how you would like to receive your order.</p>
                  </div>

                  {/* Delivery / In-Store Pickup toggle */}
                  <div className="flex rounded-full bg-[#F4F2FA] p-1">
                    {[
                      { v: "home", l: "Delivery" },
                      { v: "pickup", l: "In-Store Pickup" },
                    ].map(({ v, l }) => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => {
                          if (formData.deliveryMethod !== v) handleFieldChange("deliveryMethod", v);
                        }}
                        className={`flex-1 cursor-pointer whitespace-nowrap rounded-full px-5 py-2 text-[13px] font-semibold transition-colors sm:flex-none ${formData.deliveryMethod === v
                          ? "bg-[#FF6338] text-white"
                          : "text-[#4B5160] hover:text-[#1B1D21]"
                          }`}
                      >
                        {l}
                      </button>
                    ))}
                  </div>
                </div>

                {/* ── PICKUP: hub select + map / empty state ── */}
                {isPickup && (
                  <div className="mt-5">
                    <label className={labelCls}>Select Nearest Distribution Hub *</label>

                    {loadingCenters ? (
                      <div className="flex h-11 items-center justify-center rounded-full border border-[#E6E3F5] bg-[#F7F6FD] text-sm text-[#6B7280]">
                        Loading Centres...
                      </div>
                    ) : (
                      <PillSelect
                        options={pickupCenterOptions}
                        selectedValue={selectedPickupCenter?.id?.toString() || ""}
                        onSelect={(value) => {
                          const c = pickupCenters.find((center) => center.value === value);
                          if (c) handleCenterSelect(value, c.label);
                        }}
                        placeholder="Select your preferred distribution hub"
                        searchable
                        searchPlaceholder="Type to search centres..."
                        leftIcon={<MapPin size={16} className="shrink-0 text-[#FF6338]" />}
                        highlight={!selectedPickupCenter}
                        hasError={!!errors.centerId}
                      />
                    )}
                    {errors.centerId && <p className={errCls}>{errors.centerId}</p>}

                    <div className="mt-4">
                      {selectedPickupCenter ? (
                        <div className="relative isolate overflow-hidden rounded-2xl border border-[#E6E3F5]">
                          <OpenStreetMap
                            center={mapCenter}
                            zoom={mapZoom}
                            height="300px"
                            onCenterSelect={handleCenterSelect}
                            pickupCenters={memoizedPickupCenters}
                            selectedCenterId={selectedPickupCenter?.id?.toString()}
                          />

                          {/* info card over the map */}
                          <div className="absolute inset-x-3 bottom-3 z-[1000] rounded-xl bg-white p-3 shadow-[0_8px_24px_rgba(30,20,70,0.15)] sm:inset-x-4 sm:bottom-4 sm:p-4">
                            <p className="text-[14px] font-semibold text-[#1B1D21]">{selectedPickupCenter.name}</p>
                            <CenterStatusBadge />
                            <div className="mt-2 flex flex-wrap items-end justify-between gap-3">
                              <p className="flex items-start gap-1.5 text-[12px] text-[#6B7280]">
                                <MapPin size={13} className="mt-0.5 shrink-0 text-[#FF6338]" />
                                {[selectedPickupCenter.city, selectedPickupCenter.district, selectedPickupCenter.province]
                                  .filter(Boolean)
                                  .join(", ")}
                              </p>
                              <a
                                href={`https://www.google.com/maps/search/?api=1&query=${selectedPickupCenter.latitude},${selectedPickupCenter.longitude}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-2 rounded-full bg-[#1B1D21] px-4 py-2 text-[12px] font-semibold text-white"
                              >
                                <ExternalLink size={13} />
                                Open in Google Map
                              </a>
                            </div>
                          </div>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#D9D6EE] bg-[#FAFAFE] px-6 py-12 text-center">
                          <span className="mb-4 flex h-12 w-12 items-center justify-center rounded-full border border-[#FF6338] text-[#FF6338]">
                            <MapPinOff size={22} />
                          </span>
                          <p className="text-[14px] font-semibold text-[#1B1D21]">
                            Please select the distribution centre first
                          </p>
                          <p className="mt-1 max-w-md text-[12px] text-[#6B7280]">
                            Please choose a distribution centre above to preview map location, operating hours, and
                            earliest pickup readiness window.
                          </p>
                        </div>
                      )}
                    </div>
                  </div>
                )}

                {/* ── DELIVERY: address mode pills + saved address cards ── */}
                {isHome && (
                  <div className="mt-5">
                    {addressOptionsResolving ? (
                      <div className="flex items-center gap-2 py-2 text-sm text-[#6B7280]">
                        <div className="h-4 w-4 animate-spin rounded-full border-b-2 border-[#FF6338]" />
                        Checking saved addresses...
                      </div>
                    ) : (
                      <>
                        <div className={`grid grid-cols-1 gap-3 ${addressColsClass}`}>
                          {addressModeOptions.map((opt) => (
                            <RadioPill
                              key={opt.value}
                              label={opt.label}
                              accentText
                              alignLeft
                              large={addressModeOptions.length === 1}
                              selected={addressMode === opt.value}
                              onClick={() => handleAddressOptionChange(opt.value)}
                            />
                          ))}
                        </div>

                        {addressMode === "previous" && (
                          <div className="mt-5 border-t border-[#EEEDF7] pt-5">
                            {loadingSavedAddresses ? (
                              <div className="flex items-center justify-center py-8">
                                <div className="h-8 w-8 animate-spin rounded-full border-b-2 border-[#FF6338]" />
                              </div>
                            ) : (
                              <div
                                className="grid w-full grid-cols-1 gap-3 overflow-y-auto pr-1 sm:grid-cols-2 lg:grid-cols-3"
                                style={
                                  savedAddresses.length > 2 && twoRowHeight
                                    ? { maxHeight: `${twoRowHeight}px` }
                                    : undefined
                                }
                              >
                                {savedAddresses.map((addr, index) => {
                                  const isSelected = selectedAddressKey === addr.addressKey;
                                  const hasCoords = !!(addr.latitude && addr.longitude);
                                  const summaryText =
                                    addr.buildingType === "Apartment"
                                      ? [
                                        addr.buildingNo,
                                        addr.buildingName,
                                        addr.unitNo,
                                        addr.floorNo,
                                        addr.houseNo,
                                        addr.streetName,
                                        addr.city,
                                      ]
                                      : [addr.houseNo, addr.streetName, addr.city];
                                  const fullAddress = summaryText
                                    .filter((p) => p && p.toString().trim())
                                    .join(", ");

                                  return (
                                    <div
                                      key={addr.addressKey}
                                      ref={index === 0 ? firstCardRef : undefined}
                                      role="button"
                                      tabIndex={0}
                                      title={fullAddress}
                                      onClick={() => selectSavedAddress(addr)}
                                      onKeyDown={(e) => {
                                        if (e.key === "Enter" || e.key === " ") {
                                          e.preventDefault();
                                          selectSavedAddress(addr);
                                        }
                                      }}
                                      className={`min-w-0 cursor-pointer rounded-2xl border p-3.5 transition-colors ${isSelected
                                        ? "border-[#FF6338] bg-[#FFF8F5]"
                                        : "border-[#E6E3F5] bg-white hover:border-[#CFCBEA]"
                                        }`}
                                    >
                                      <div className="flex items-center justify-between gap-2">
                                        <div className="flex min-w-0 items-center gap-3">
                                          <span
                                            className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${isSelected ? "bg-[#FFE9E0] text-[#FF6338]" : "bg-[#F4F2FA] text-[#1B1D21]"
                                              }`}
                                          >
                                            <Heart size={18} />
                                          </span>
                                          <p className="truncate text-[14px] font-semibold text-[#1B1D21]">
                                            {addr.saveAs || addr.buildingType}
                                          </p>
                                        </div>
                                        <span
                                          className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${isSelected
                                            ? "border-[#FF6338] bg-[#FF6338] text-white"
                                            : "border-[#CFCBEA] text-transparent"
                                            }`}
                                        >
                                          <Check size={13} />
                                        </span>
                                      </div>

                                      <div className="mt-3 flex items-center justify-between border-t border-[#EEEDF7] pt-3">
                                        <span className="text-[11px] text-[#9A9DB5]">Click to select</span>
                                        {hasCoords && (
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              selectSavedAddress(addr); // so the modal opens on THIS address
                                              openViewOnlyMap();
                                            }}
                                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#1B1D21] px-3 py-1.5 text-[11px] font-semibold text-white"
                                          >
                                            <MapPin size={12} />
                                            Map
                                            <ExternalLink size={11} />
                                          </button>
                                        )}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                )}
              </section>

              {/* ───────── CARD B : Pickup Person / Delivery Information ───────── */}
              {!hideDeliveryInfoSection && (
                <SectionCard number="01" title={isPickup ? "Pickup Person Information" : "Delivery Information"}>
                  {/* Address saved as (recent, read-only) */}
                  {isHome && addressMode === "recent" && recentAddressInfo?.isSavedAddress && (
                    <div className="mb-5">
                      <label className={labelCls}>Address Saved As</label>
                      <div className="flex h-11 w-full items-center rounded-full border border-[#E6E3F5] bg-[#F7F6FD] px-5 text-[14px] text-[#1B1D21]">
                        {recentAddressInfo.saveAs}
                      </div>
                    </div>
                  )}

                  {/* Save address as (new) */}
                  {isHome && addressMode === "new" && (
                    <div className="mb-5">
                      <label className={labelCls}>Save Address As</label>
                      <input
                        type="text"
                        value={formData.saveAs}
                        onChange={(e) => handleFieldChange("saveAs", e.target.value.replace(/^\s+/, ""))}
                        placeholder="e.g. Home"
                        className={inputCls(errors.saveAs, false)}
                      />
                      {errors.saveAs && <p className={errCls}>{errors.saveAs}</p>}
                    </div>
                  )}

                  {/* Title + Full name */}
                  <div className="mb-5 flex gap-3">
                    <div className="w-[96px] shrink-0">
                      <label className={labelCls}>Title{star}</label>
                      <PillSelect
                        options={TITLE_OPTIONS}
                        selectedValue={formData.title}
                        onSelect={(value) => handleFieldChange("title", value)}
                        placeholder="Title"
                        disabled={isReadOnly}
                        hasError={!!errors.title}
                      />
                      {errors.title && <p className={errCls}>{errors.title}</p>}
                    </div>

                    <div className="min-w-0 flex-1">
                      <label className={labelCls}>Full Name{star}</label>
                      <input
                        type="text"
                        value={formData.fullName}
                        readOnly={isReadOnly}
                        placeholder="Full Name"
                        className={`${inputCls(errors.fullName, isReadOnly)} capitalize`}
                        onChange={(e) => {
                          const value = e.target.value
                            .replace(/^\s+/, "")
                            .replace(/[0-9]/g, "")
                            .replace(/[^a-zA-Z\s]/g, "");
                          handleFieldChange("fullName", capitalizeFirstLetter(value));
                        }}
                        onKeyDown={(e) => {
                          const isNumber = /[0-9]/.test(e.key);
                          const isSpecialChar = /[^a-zA-Z\s]/.test(e.key) && e.key.length === 1;
                          if ((e.key === " " && e.currentTarget.selectionStart === 0) || isNumber || isSpecialChar) {
                            e.preventDefault();
                          }
                        }}
                        onPaste={(e) => {
                          e.preventDefault();
                          const cleaned = e.clipboardData
                            .getData("text")
                            .replace(/^\s+/, "")
                            .replace(/[0-9]/g, "")
                            .replace(/[^a-zA-Z\s]/g, "")
                            .replace(/\s+/g, " ");
                          handleFieldChange("fullName", capitalizeFirstLetter(cleaned));
                        }}
                      />
                      {errors.fullName && <p className={errCls}>{errors.fullName}</p>}
                    </div>
                  </div>

                  {/* Phones */}
                  <div className="mb-5 grid grid-cols-1 gap-5 md:grid-cols-2">
                    <div>
                      <label className={labelCls}>Primary Mobile Number{star}</label>
                      <div className="flex gap-2">
                        <div className="flex h-11 w-16 shrink-0 items-center justify-center rounded-full border border-[#E6E3F5] bg-[#F7F6FD] text-[14px] font-medium text-[#1B1D21]">
                          +94
                        </div>
                        <div className="w-full">
                          <input
                            type="text"
                            inputMode="numeric"
                            value={formData.phone1}
                            readOnly={isReadOnly}
                            maxLength={9}
                            placeholder="7XXXXXXXX"
                            onChange={(e) => handleFieldChange("phone1", e.target.value.replace(/\D/g, ""))}
                            className={inputCls(errors.phone1, isReadOnly)}
                          />
                          {errors.phone1 && <p className={errCls}>{errors.phone1}</p>}
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className={labelCls}>Secondary Mobile Number (Optional)</label>
                      <div className="flex gap-2">
                        <div className="flex h-11 w-16 shrink-0 items-center justify-center rounded-full border border-[#E6E3F5] bg-[#F7F6FD] text-[14px] font-medium text-[#1B1D21]">
                          +94
                        </div>
                        <div className="w-full">
                          <input
                            type="text"
                            inputMode="numeric"
                            value={formData.phone2}
                            readOnly={isReadOnly}
                            maxLength={9}
                            placeholder="7XXXXXXXX"
                            onChange={(e) => handleFieldChange("phone2", e.target.value.replace(/\D/g, ""))}
                            className={inputCls(errors.phone2 || duplicatePhoneError, isReadOnly)}
                          />
                          {errors.phone2 && <p className={errCls}>{errors.phone2}</p>}
                          {duplicatePhoneError && !errors.phone2 && <p className={errCls}>{duplicatePhoneError}</p>}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* ── Home delivery address fields ── */}
                  {isHome && (
                    <>
                      {isLoadingAddress && (
                        <div className="flex items-center justify-center py-10">
                          <div className="h-10 w-10 animate-spin rounded-full border-b-2 border-[#FF6338]" />
                          <span className="ml-3 text-[#6B7280]">Loading address...</span>
                        </div>
                      )}

                      {!isLoadingAddress && (
                        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                          {/* Building type (hidden in read-only mode for houses, like the design) */}
                          {!(isReadOnly && formData.buildingType !== "Apartment") && (
                            <div>
                              <label className={labelCls}>Building Type{star}</label>
                              {isWholesale ? (
                                <div className="flex h-11 w-full items-center rounded-full border border-[#E6E3F5] bg-[#F7F6FD] px-5 text-[14px] text-[#1B1D21]">
                                  House
                                </div>
                              ) : (
                                <PillSelect
                                  options={BUILDING_TYPE_OPTIONS}
                                  selectedValue={formData.buildingType}
                                  onSelect={(value) => handleFieldChange("buildingType", value)}
                                  placeholder="Building type"
                                  disabled={isReadOnly}
                                  hasError={!!errors.buildingType}
                                />
                              )}
                              {errors.buildingType && <p className={errCls}>{errors.buildingType}</p>}
                            </div>
                          )}

                          {formData.buildingType === "Apartment" && (
                            <>
                              {renderTextField("Apartment or Building No", "buildingNo", "Enter House / Building No")}
                              {renderTextField("Apartment or Building Name", "buildingName", "Enter building name")}
                              {renderTextField("Flat / Unit Number", "flatNumber", "Enter flat number")}
                              {renderTextField("Floor Number", "floorNumber", "Enter floor number")}
                            </>
                          )}

                          {renderTextField("House or Plot Number", "houseNo", "e.g. 11/A")}
                          {renderTextField("Street Name", "street", "Street Name", true)}

                          {/* Nearest city (searchable, same logic as before) */}
                          <div ref={cityDropdownRef}>
                            <style
                              dangerouslySetInnerHTML={{
                                __html: `
                                .city-scroll::-webkit-scrollbar{width:8px}
                                .city-scroll::-webkit-scrollbar-track{background:transparent}
                                .city-scroll::-webkit-scrollbar-thumb{background-color:#DBDADD;border-radius:9999px}
                                .city-scroll::-webkit-scrollbar-thumb:hover{background-color:#FF6338}
                                @media (max-width: 767px){
                                  .city-scroll{scrollbar-width:none}
                                  .city-scroll::-webkit-scrollbar{display:none}
                                }
                              `,
                              }}
                            />
                            <label className={labelCls}>Nearest City{star}</label>

                            {loadingCities ? (
                              <div className="flex h-11 items-center justify-center rounded-full border border-[#E6E3F5] bg-[#F7F6FD] text-sm text-[#6B7280]">
                                Loading cities...
                              </div>
                            ) : (
                              <div className="relative">
                                <div
                                  className={`flex h-11 items-center gap-2 rounded-full border px-5 ${errors.cityName ? "border-red-500" : "border-[#E6E3F5]"
                                    } ${isCityFieldLocked
                                      ? "pointer-events-none cursor-not-allowed bg-[#EFEEF6]"
                                      : "bg-[#F7F6FD]"
                                    }`}
                                >
                                  <input
                                    type="text"
                                    value={citySearchTerm}
                                    onChange={(e) => handleCitySearchChange(e.target.value)}
                                    onFocus={() => {
                                      if (!isCityFieldLocked) setIsCityDropdownOpen(true);
                                    }}
                                    placeholder="Search nearest city"
                                    disabled={isCityFieldLocked}
                                    className={`flex-1 border-none bg-transparent text-[14px] outline-none placeholder:text-[#9A9DB5] ${isCityFieldLocked ? "cursor-not-allowed text-[#6B7280]" : "text-[#1B1D21]"
                                      }`}
                                  />
                                  {!isCityFieldLocked && (
                                    <button
                                      type="button"
                                      onClick={() => (citySearchTerm ? handleCityClear() : handleCityArrowClick())}
                                      className="shrink-0 cursor-pointer text-[#6B7280] hover:text-[#FF6338]"
                                      aria-label={citySearchTerm ? "Clear" : "Show all cities"}
                                    >
                                      {citySearchTerm ? (
                                        <XCircle size={16} />
                                      ) : (
                                        <ChevronDown
                                          size={16}
                                          className={`transition-transform ${isCityDropdownOpen ? "rotate-180" : ""}`}
                                        />
                                      )}
                                    </button>
                                  )}
                                </div>

                                {isCityDropdownOpen && !isCityFieldLocked && (
                                  <div className="absolute z-20 mt-1.5 w-full overflow-hidden rounded-xl border border-[#E6E3F5] bg-white shadow-[0_10px_30px_rgba(30,20,70,0.12)]">
                                    {filteredCityOptions.length === 0 ? (
                                      <div className="bg-[#F2F2F6] px-4 py-3 text-sm text-[#4C5160]">City Not Found</div>
                                    ) : (
                                      <div className="relative">
                                        <ul
                                          ref={cityListRef}
                                          onScroll={updateCityScrollIndicator}
                                          className="city-scroll max-h-[420px] overflow-y-auto py-1 pr-5 md:max-h-52 md:pr-0"
                                        >
                                          {filteredCityOptions.map((city) => {
                                            const available = isCityAvailable(city.city);
                                            return (
                                              <li key={city.id}>
                                                <button
                                                  type="button"
                                                  onClick={() => handleCityOptionSelect(city)}
                                                  className="group flex w-full cursor-pointer items-center justify-between px-4 py-2 text-left text-[13px] transition-colors hover:bg-[#F7F6FD]"
                                                >
                                                  <span className="font-medium text-[#1B1D21]">{city.city}</span>
                                                  <span
                                                    className={`text-xs font-medium opacity-0 transition-opacity group-hover:opacity-100 ${available ? "text-[#229777]" : "text-orange-400"
                                                      }`}
                                                  >
                                                    {available ? "Available" : "Coming Soon"}
                                                  </span>
                                                </button>
                                              </li>
                                            );
                                          })}
                                        </ul>
                                        <div className="pointer-events-none absolute right-1.5 top-2 bottom-2 z-30 w-2.5 rounded-full bg-[#D1D5DB] md:hidden" aria-hidden="true">
                                          <div
                                            className="absolute left-0 w-full min-h-8 rounded-full bg-[#4B5563]"
                                            style={{
                                              height: `${cityScrollIndicator.thumbSize}%`,
                                              top: `${cityScrollIndicator.thumbTop}%`,
                                            }}
                                          />
                                        </div>
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            )}

                            {errors.cityName && <p className={errCls}>{errors.cityName}</p>}

                            {!errors.cityName && cityNotAvailable && formData.cityName && (
                              <div className="mt-2 flex items-start gap-2 rounded-xl border border-[#FFDCB5] bg-[#FEF6ED] px-3 py-2.5">
                                <FontAwesomeIcon
                                  icon={faCircleInfo}
                                  className="mt-0.5 h-4 w-4 shrink-0 text-[#EC6821]"
                                />
                                <p className="text-[12px] leading-snug text-[#EC6821] md:text-[13px]">
                                  Delivery not available in {formData.cityName} yet, but we&apos;re working on it and
                                  coming to your area soon!
                                </p>
                              </div>
                            )}
                          </div>

                          {/* Geo location */}
                          <div>
                            <label className={labelCls}>Geo Location{star}</label>

                            {isReadOnly ? (
                              formData.geoLatitude && formData.geoLongitude ? (
                                <button
                                  type="button"
                                  onClick={openViewOnlyMap}
                                  className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full bg-[#1B1D21] px-4 text-[13px] font-semibold text-white"
                                >
                                  <MapPin size={14} />
                                  View on Map
                                  <ExternalLink size={12} />
                                </button>
                              ) : (
                                <p className="text-[13px] text-[#9A9DB5]">No location attached</p>
                              )
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setIsViewOnly(false);
                                    setIsGeoModalOpen(true);
                                  }}
                                  className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full bg-[#FF6338] px-4 text-[13px] font-semibold text-white hover:bg-[#EB5530]"
                                >
                                  <LocateFixed size={15} />
                                  {attachedGeoLocation
                                    ? "Reattach Geo Location"
                                    : "Attach Geo Location"}
                                </button>

                                {(errors.geoLatitude || errors.geoLongitude) && (
                                  <p className={errCls}>{errors.geoLatitude || errors.geoLongitude}</p>
                                )}

                                {attachedGeoLocation && (
                                  <div className="mt-2 flex items-center gap-4">
                                    <p className="text-xs text-green-600">Location attached</p>
                                    <button
                                      type="button"
                                      onClick={openViewOnlyMap}
                                      className="flex cursor-pointer items-center gap-1 text-sm font-medium text-red-600 hover:text-red-700"
                                    >
                                      <LocateFixed size={14} />
                                      <span className="underline">View here</span>
                                    </button>
                                  </div>
                                )}
                              </>
                            )}
                          </div>

                          <GeoLocationModal
                            isOpen={isGeoModalOpen}
                            onClose={() => {
                              setIsGeoModalOpen(false);
                              setIsViewOnly(false);
                            }}
                            onLocationSelect={handleLocationSelect}
                            mode={attachedGeoLocation ? "reattach" : "attach"}
                            initialCenter={attachedGeoLocation ?? mapCenter}
                            savedLocation={attachedGeoLocation}
                            viewOnly={isViewOnly}
                          />
                        </div>
                      )}
                    </>
                  )}
                </SectionCard>
              )}

              {/* The Geo modal must also exist when the info card is hidden (saved address "Map" button) */}
              {hideDeliveryInfoSection && (
                <GeoLocationModal
                  isOpen={isGeoModalOpen}
                  onClose={() => {
                    setIsGeoModalOpen(false);
                    setIsViewOnly(false);
                  }}
                  onLocationSelect={handleLocationSelect}
                  mode={attachedGeoLocation ? "reattach" : "attach"}
                  initialCenter={attachedGeoLocation ?? mapCenter}
                  savedLocation={attachedGeoLocation}
                  viewOnly={isViewOnly}
                />
              )}

              {/* ───────── CARD C : Schedule ───────── */}
              <SectionCard number={scheduleStepNo} title={isPickup ? "Schedule Pickup" : "Schedule Delivery"}>
                <label className={labelCls}>Order Type / Frequency *</label>
                <div className="mb-4 flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:grid sm:grid-cols-3 sm:gap-3 sm:overflow-visible sm:pb-0">
                  {["One Time", "Once a week", "Twice a week"].map((option) => (
                    <RadioPill
                      key={option}
                      label={SCHEDULE_LABEL[option]}
                      selected={formData.scheduleType === option}
                      onClick={() => handleScheduleTypeChange(option)}
                    />
                  ))}
                </div>

                {!loadingScheduleInfo && <ScheduleNotice info={scheduleInfo} />}

                {/* ── One time ── */}
                {!isRecurring ? (
                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    <div>
                      {/* <style
                        dangerouslySetInnerHTML={{
                          __html: `
                          .date-input::-webkit-datetime-edit-text,
                          .date-input::-webkit-datetime-edit-month-field,
                          .date-input::-webkit-datetime-edit-day-field,
                          .date-input::-webkit-datetime-edit-year-field{color:transparent}
                          .date-input.has-value::-webkit-datetime-edit-text,
                          .date-input.has-value::-webkit-datetime-edit-month-field,
                          .date-input.has-value::-webkit-datetime-edit-day-field,
                          .date-input.has-value::-webkit-datetime-edit-year-field{color:#1B1D21}
                          @-moz-document url-prefix(){.custom-date-placeholder{display:none!important}}
                        `,
                        }}
                      /> */}
                      <style
                        dangerouslySetInnerHTML={{
                          __html: `
                                /* --- Base: let the browser vertically center the date text --- */
                                .date-input {
                                  line-height: 44px;            /* matches h-11 = 44px */
                                }

                                /* --- Center the internal native date editor (desktop Safari/Chrome) --- */
                              .date-input {
                                -webkit-appearance: none;
                                appearance: none;
                                min-width: 0;
                                max-width: 100%;
                                width: 100%;
                                box-sizing: border-box;
                                font-size: 16px; /* prevents iOS zoom on focus */
                              }

                                /* --- Hide the placeholder date segments ONLY when empty --- */
                                .date-input:not(.has-value)::-webkit-datetime-edit-text,
                                .date-input:not(.has-value)::-webkit-datetime-edit-month-field,
                                .date-input:not(.has-value)::-webkit-datetime-edit-day-field,
                                .date-input:not(.has-value)::-webkit-datetime-edit-year-field {
                                  color: transparent;
                                }

                                /* --- Make the whole field clickable to open the picker --- */
                                /* Do NOT set opacity:0 on the indicator — that kills the text layer on desktop Safari */
                               .date-input::-webkit-calendar-picker-indicator {
                                  display: none;
                                }

                                /* --- Firefox fallback --- */
                                @-moz-document url-prefix() {
                                  .custom-date-placeholder { display: none !important; }
                                }
                              `,
                        }}
                      />
                      <label className={labelCls}>{isPickup ? "Pickup Date *" : "Delivery Date *"}</label>

                      <div className="relative w-full max-w-full overflow-hidden rounded-full">
                        {/* invisible native input: only used to open the date picker */}
                        <input
                          type="date"
                          aria-label={isPickup ? "Pickup Date" : "Delivery Date"}
                          value={formData.deliveryDate}
                          min={scheduleInfo?.minDeliveryDate ?? getMinSelectableDateStr()}
                          max={scheduleInfo?.latestDate ?? undefined}
                          onChange={(e) => handleFieldChange("deliveryDate", e.target.value)}
                          onClick={(e) => {
                            try {
                              e.currentTarget.showPicker?.();
                            } catch { }
                          }}
                          className="date-input peer absolute left-0 top-0 z-10 block h-full w-full min-w-0 max-w-full cursor-pointer appearance-none opacity-0"
                          style={{ WebkitAppearance: "none", minWidth: 0, maxWidth: "100%", width: "100%" }}
                        />
                        {/* visible field: same styles as the Time Slot dropdown */}
                        <div className={`flex h-11 w-full items-center gap-2 rounded-full border bg-[#F7F6FD] px-4 text-[14px] peer-focus:border-[#FF6338] ${errors.deliveryDate ? "border-red-500" : "border-[#E6E3F5]"}`}>
                          <span
                            className={`flex-1 truncate ${formData.deliveryDate ? "font-medium text-[#1B1D21]" : "text-[#9A9DB5]"
                              }`}
                          >
                            {formData.deliveryDate
                              ? parseDateStr(formData.deliveryDate).toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                              })
                              : "Select a Date"}
                          </span>
                          <Calendar size={16} className="shrink-0 text-[#6B7280]" />
                        </div>
                      </div>

                      {errors.deliveryDate && <p className={errCls}>{errors.deliveryDate}</p>}
                    </div>

                    <div>
                      <label className={labelCls}>
                        {isPickup ? "Preferred Pick up Time Slot *" : "Preferred Delivery Time Slot *"}
                      </label>
                      <PillSelect
                        options={TIME_SLOT_OPTIONS}
                        selectedValue={formData.timeSlot}
                        onSelect={(value) => handleFieldChange("timeSlot", value)}
                        placeholder="Select a Time Slot"
                        hasError={!!errors.timeSlot}
                      />
                      {errors.timeSlot && <p className={errCls}>{errors.timeSlot}</p>}
                    </div>
                  </div>
                ) : (
                  /* ── Recurring ── */
                  <div className="space-y-5">
                    <div>
                      <label className={labelCls}>Select the Preferred Day *</label>
                      <div className="flex flex-wrap gap-2">
                        {dayOptions.map((day) => {
                          const isSelected = formData.selectedDays.includes(day);
                          return (
                            <button
                              key={day}
                              type="button"
                              onClick={() => handleDaySelect(day)}
                              className={`h-10 min-w-[56px] cursor-pointer rounded-full px-5 text-[13px] font-semibold transition-colors ${isSelected
                                ? "bg-[#FF6338] text-white shadow-[0_6px_14px_rgba(255,99,56,0.35)]"
                                : "bg-[#F1F0FB] text-[#1B1D21] hover:bg-[#E8E6F7]"
                                }`}
                            >
                              {day}
                            </button>
                          );
                        })}
                      </div>
                      {errors.selectedDays && <p className={errCls}>{errors.selectedDays}</p>}
                    </div>

                    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                      <div>
                        <label className={labelCls}>Validity Period *</label>
                        <PillSelect
                          options={validPeriodOptions}
                          selectedValue={formData.validPeriod}
                          onSelect={(value) => handleFieldChange("validPeriod", value)}
                          placeholder="Select weeks"
                          hasError={!!errors.validPeriod}
                        />
                        {errors.validPeriod && <p className={errCls}>{errors.validPeriod}</p>}
                      </div>

                      <div>
                        <label className={labelCls}>
                          {isPickup ? "Preferred Pick up Time Slot *" : "Preferred Delivery Time Slot *"}
                        </label>
                        <PillSelect
                          options={TIME_SLOT_OPTIONS}
                          selectedValue={formData.timeSlot}
                          onSelect={(value) => handleFieldChange("timeSlot", value)}
                          placeholder="Select a Time Slot"
                          hasError={!!errors.timeSlot}
                        />
                        {errors.timeSlot && <p className={errCls}>{errors.timeSlot}</p>}
                      </div>
                    </div>

                    {/* inline order list – replaces the "View My Orders" button + modal */}
                    {scheduledOrders !== null && (
                      <ScheduledOrderList
                        orders={scheduledOrders}
                        scheduleInfo={scheduleInfo}
                        selectedDays={formData.selectedDays}
                      />
                    )}
                  </div>
                )}
              </SectionCard>
            </div>

            {/* ═════════════ RIGHT COLUMN : ORDER SUMMARY ═════════════ */}
            <aside className="w-full lg:sticky lg:top-6 lg:w-1/3">
              <div className="rounded-2xl border border-[#E9E7F3] bg-white p-4 shadow-[0_8px_30px_rgba(30,20,70,0.06)] md:p-6">
                <div className="mb-5 flex items-center justify-between">
                  <h2 className="text-[18px] font-semibold text-[#1B1D21] md:text-[20px]">Order Summary</h2>
                  <span className="rounded-full bg-[#F4F2FA] px-3 py-1 text-[12px] font-semibold text-[#4B5160]">
                    {String(cartData?.totalItems || 0).padStart(2, "0")}{" "}
                    {(cartData?.totalItems || 0) === 1 ? "Item" : "Items"}
                  </span>
                </div>

                <div className="space-y-2.5 text-[13px]">
                  {alaCarteGross > 0 && (
                    <>
                      <div className="flex justify-between gap-3 text-[#4B5160]">
                        <span>À la Carte Products (Without Discount)</span>
                        <span className="whitespace-nowrap font-medium">Rs. {formatPrice(alaCarteGross)}</span>
                      </div>

                      {discountAmt > 0 && (
                        <div className="flex justify-between gap-3 font-medium text-[#12806A]">
                          <span className="flex items-center gap-1">
                            À la Carte Discount <BadgeCheck size={14} />
                          </span>
                          <span className="whitespace-nowrap">- Rs. {formatPrice(discountAmt)}</span>
                        </div>
                      )}

                      <div className="flex justify-between gap-3 border-t border-[#EEEEF2] pt-2.5 text-[14px] font-medium text-[#1B1D21]">
                        <span>For À la Carte Products</span>
                        <span className="whitespace-nowrap font-semibold">Rs. {formatPrice(alaCarteNet)}</span>
                      </div>
                    </>
                  )}

                  {packageTotal > 0 && (
                    <div className="flex justify-between gap-3 border-t border-[#EEEEF2] pt-2.5 text-[14px] font-medium text-[#1B1D21]">
                      <span>For Packages</span>
                      <span className="whitespace-nowrap font-semibold">Rs. {formatPrice(packageTotal)}</span>
                    </div>
                  )}

                  {isHome && (
                    <div className="flex justify-between gap-3 border-t border-[#EEEEF2] pt-2.5 text-[14px] font-medium text-[#1B1D21]">
                      <span>Delivery Fee</span>
                      {isFreeDelivery ? (
                        <span className="flex items-center gap-2">
                          {deliveryCharge > 0 && (
                            <s className="text-[#9A9DB5]">+ Rs. {deliveryCharge.toFixed(2)}</s>
                          )}
                          <span className="rounded-full bg-[#E4FBF3] px-3 py-1 font-semibold text-[#12806A]">
                            FREE
                          </span>
                        </span>
                      ) : (
                        <span>+ Rs. {deliveryCharge.toFixed(2)}</span>
                      )}
                    </div>
                  )}
                </div>

                <div className="mt-5 flex items-end justify-between border-t border-[#EEEEF2] pt-4">
                  <p className="text-[16px] font-semibold text-[#1B1D21]">Grand Total</p>
                  <p className="text-[22px] font-bold leading-none text-[#1B1D21] md:text-[26px]">
                    Rs. {formatPrice(calculateFinalTotal())}
                  </p>
                </div>

                {/* button + tooltip (same enable/disable logic as before) */}
                <div className="group relative mt-5">
                  <button
                    type="submit"
                    disabled={!isFormValidState || isLoading}
                    className={`flex w-full items-center justify-center gap-2 rounded-full py-3.5 font-semibold transition ${!isFormValidState || isLoading
                      ? "cursor-not-allowed bg-[#EBEEF2] text-[#B1BAC3]"
                      : "cursor-pointer bg-[#FF6338] text-white shadow-[0_10px_24px_rgba(255,99,56,0.35)] hover:bg-[#EB5530]"
                      }`}
                  >
                    {isLoading ? (
                      "Processing..."
                    ) : (
                      <>
                        Proceed to Payment <ArrowRight size={16} />
                      </>
                    )}
                  </button>

                  {!isFormValidState && !isLoading && (
                    <div className="absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-gray-800 px-3 py-2 text-sm text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
                      Please complete all required fields
                      <div className="absolute left-1/2 top-full h-0 w-0 -translate-x-1/2 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-800" />
                    </div>
                  )}
                </div>
              </div>
              {isFreeDelivery && (
                <div className="mt-3 rounded-xl bg-[#E4FBF3] px-4 py-3 text-[12.5px] leading-relaxed text-[#12806A]">
                  <p className="font-semibold">Free Delivery Unlocked!</p>
                  <p>
                    {formData.scheduleType === "One Time" ? "Your order's" : "Your first order's"} delivery
                    is free because it's scheduled for{" "}
                    {getOrdinal(parseDateStr(firstDeliveryDate).getDate())}{" "}
                    {parseDateStr(firstDeliveryDate).toLocaleDateString("en-GB", {
                      month: "long",
                      year: "numeric",
                    })}
                    , the same day as your subscription order. Enjoy free delivery with no additional charges!
                  </p>
                </div>
              )}
            </aside>
          </div>
        </div>
      </form>
    </div>
  );
};

export default Page;
