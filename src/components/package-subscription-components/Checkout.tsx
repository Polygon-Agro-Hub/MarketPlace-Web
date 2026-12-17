"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Check, ChevronDown, ExternalLink, Heart, Info, MapPin } from "lucide-react";
import { getRecentOrderAddress, getSavedAddresses, SavedAddress } from "@/services/retail-service";
import { getCities, City } from "@/services/cart-service";
import { fetchProfile } from "@/services/auth-service";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import {
  dayOptions,
  getFirstOccurrence,
  getMinRecurringDate,
  getOrdinal,
  parseDateStr,
  TIME_SLOT_OPTIONS,
  TITLE_OPTIONS,
} from "@/utils/schedule";
import { getSubscriptionScheduleInfo, SubscriptionScheduleInfo } from "@/services/subscription-service";
import {
  formatPrice,
  SubscriptionCheckoutData,
  SubscriptionDeliveryAddress,
  SubscriptionSelection,
  toDateStr,
} from "./subscriptionPlans";
import Loader from "@/components/loader-spinner/Loader";
import MobileScrollArea from "./MobileScrollArea";

type AddressMode = "saved" | "recent" | "new";

const formatLongDate = (dateStr: string) => {
  const d = parseDateStr(dateStr);
  const day = d.getDate();
  const suffix = getOrdinal(day).slice(String(day).length); 
  return (
    <>
      {day}
      <sup className="text-[0.65em]">{suffix}</sup> {d.toLocaleDateString("en-GB", { month: "long" })}{" "}
      {d.getFullYear()}
    </>
  );
};

const ScheduleNotice: React.FC<{ info: SubscriptionScheduleInfo }> = ({ info }) => {
  const parts = info.note.split(/(\d+-day gap)/i); // bolds "2-day gap"
  return (
    <div className="mb-5 rounded-xl bg-[#E4FBF3] px-4 py-3 text-[12.5px] leading-relaxed text-[#1B1D21]">
      <p>
        Please Note:{" "}
        {parts.map((p, i) =>
          /-day gap/i.test(p) ? <strong key={i}>{p}</strong> : <React.Fragment key={i}>{p}</React.Fragment>,
        )}
      </p>
      <p className="mt-1 flex items-center gap-2">
        <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-[#12806A]" />
        <span>
          Scheduling Available From: <strong>{formatLongDate(info.minDeliveryDate)}</strong>
        </span>
      </p>
    </div>
  );
};

interface CheckoutProps {
  token: string | null;
  selection: SubscriptionSelection;
  initialData?: SubscriptionCheckoutData | null;
  onProceed: (data: SubscriptionCheckoutData) => void;
}

const DAY_SHORT: Record<string, string> = {
  Mo: "Mon", Tu: "Tue", We: "Wed", Th: "Thu", Fr: "Fri", Sa: "Sat", Su: "Sun",
};
const DAY_PLURAL: Record<string, string> = {
  Mo: "Mondays", Tu: "Tuesdays", We: "Wednesdays", Th: "Thursdays", Fr: "Fridays", Sa: "Saturdays", Su: "Sundays",
};

const labelCls = "mb-1.5 block text-[13px] font-semibold text-[#1B1D21]";
const errCls = "mt-1 text-[12px] text-red-600";
const cardCls =
  "rounded-2xl border border-[#E6E3F5] bg-white p-4 shadow-[0_2px_10px_rgba(30,20,70,0.05)] sm:p-6";
const inputCls = (err?: string) =>
  `h-11 w-full rounded-full border bg-[#F7F6FD] px-5 text-[14px] text-[#1B1D21] placeholder:text-[#9A9DB5] focus:border-[#FF6338] focus:outline-none focus:ring-2 focus:ring-[#FF6338]/20 ${
    err ? "border-red-500" : "border-[#E6E3F5]"
  }`;

const emptyNewAddress: SubscriptionDeliveryAddress = {
  source: "new",
  addressKey: null,
  saveAs: "",
  title: "",
  fullName: "",
  phoneCode1: "+94",
  phone1: "",
  buildingType: "House",
  buildingNo: "",
  buildingName: "",
  houseNo: "",
  street: "",
  city: "",
  latitude: null,
  longitude: null,
};

const fromSaved = (a: SavedAddress): SubscriptionDeliveryAddress => ({
  source: "saved",
  addressKey: a.addressKey,
  saveAs: a.saveAs || "",
  title: a.title || "",
  fullName: a.fullName || "",
  phoneCode1: a.phonecode1 || "+94",
  phone1: a.phone1 || "",
  buildingType: a.buildingType === "Apartment" ? "Apartment" : "House",
  buildingNo: a.buildingNo || "",
  buildingName: a.buildingName || "",
  houseNo: a.houseNo || "",
  street: a.streetName || "",
  city: a.city || "",
  latitude: a.latitude ?? null,
  longitude: a.longitude ?? null,
});

type RecentAddressResult = Partial<Omit<SavedAddress, "latitude" | "longitude">> & {
  latitude?: string | number | null;
  longitude?: string | number | null;
  isSavedAddress?: boolean;
};

const fromRecent = (a: RecentAddressResult): SubscriptionDeliveryAddress => ({
  source: "recent",
  addressKey: null,
  saveAs: a?.isSavedAddress ? a?.saveAs || "" : "",
  title: (a?.title || "").replace(/\./g, ""),
  fullName: a?.fullName || "",
  phoneCode1: a?.phonecode1 || "+94",
  phone1: a?.phone1 || "",
  buildingType: a?.buildingType === "Apartment" ? "Apartment" : "House",
  buildingNo: a?.buildingNo || "",
  buildingName: a?.buildingName || "",
  houseNo: a?.houseNo || "",
  street: a?.streetName || "",
  city: a?.city || "",
  latitude: a?.latitude ? parseFloat(String(a.latitude)) : null,
  longitude: a?.longitude ? parseFloat(String(a.longitude)) : null,
});

const addressLine = (a: SubscriptionDeliveryAddress) =>
  (a.buildingType === "Apartment"
    ? [a.buildingNo, a.buildingName, a.houseNo, a.street, a.city]
    : [a.houseNo, a.street, a.city]
  )
    .filter((p) => p && String(p).trim())
    .join(", ");

const openMap = (lat: number | null, lng: number | null) => {
  if (lat == null || lng == null) return;
  window.open(`https://www.google.com/maps?q=${lat},${lng}`, "_blank", "noopener,noreferrer");
};

const RadioPill: React.FC<{ label: string; selected: boolean; onClick: () => void }> = ({
  label,
  selected,
  onClick,
}) => (
  <button
    type="button"
    onClick={onClick}
    className={`flex h-11 w-max shrink-0 cursor-pointer items-center justify-center gap-2.5 whitespace-nowrap rounded-full border px-4 text-[12px] font-medium transition-colors sm:w-full sm:text-[13px] ${
      selected
        ? "border-[#FF6338] bg-[#FFF8F5] text-[#1B1D21]"
        : "border-[#E6E3F5] bg-white text-[#4B5160] hover:border-[#CFCBEA]"
    }`}
  >
    <span
      className={`flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 ${
        selected ? "border-[#FF6338]" : "border-[#B8BBCB]"
      }`}
    >
      {selected && <span className="h-2 w-2 rounded-full bg-[#FF6338]" />}
    </span>
    {label}
  </button>
);

const PillSelect: React.FC<{
  options: { value: string; label: string }[];
  selectedValue: string;
  onSelect: (value: string) => void;
  placeholder?: string;
  searchable?: boolean;
  hasError?: boolean;
}> = ({ options, selectedValue, onSelect, placeholder = "Select", searchable = false, hasError = false }) => {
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

  const selected = options.find((o) => o.value === selectedValue);
  const list =
    searchable && query.trim()
      ? options.filter((o) => o.label.toLowerCase().includes(query.trim().toLowerCase()))
      : options;

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`flex h-11 w-full cursor-pointer items-center gap-2 rounded-full border bg-[#F7F6FD] px-4 text-left text-[14px] transition-colors ${
          hasError ? "border-red-500" : open ? "border-[#FF6338]" : "border-[#E6E3F5]"
        }`}
      >
        <span className={`flex-1 truncate ${selected ? "font-medium text-[#1B1D21]" : "text-[#9A9DB5]"}`}>
          {selected ? selected.label : placeholder}
        </span>
        <ChevronDown
          size={16}
          className={`shrink-0 text-[#6B7280] transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {open && (
        <div className="absolute z-30 mt-1.5 w-full min-w-[120px] overflow-hidden rounded-xl border border-[#E6E3F5] bg-white shadow-[0_10px_30px_rgba(30,20,70,0.12)]">
          {searchable && (
            <div className="border-b border-[#EEEDF7] p-2">
              <input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search..."
                className="h-9 w-full rounded-full bg-[#F7F6FD] px-4 text-[13px] outline-none placeholder:text-[#9A9DB5]"
              />
            </div>
          )}
          <ul className="max-h-56 overflow-y-auto py-1">
            {list.length === 0 ? (
              <li className="px-4 py-3 text-sm text-[#6B7280]">No results found</li>
            ) : (
              list.map((o) => (
                <li key={o.value}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelect(o.value);
                      setOpen(false);
                      setQuery("");
                    }}
                    className={`w-full cursor-pointer px-4 py-2 text-left text-[13px] transition-colors hover:bg-[#F7F6FD] ${
                      o.value === selectedValue ? "bg-[#FFF8F5] font-semibold text-[#FF6338]" : "text-[#1B1D21]"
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

const Checkout: React.FC<CheckoutProps> = ({ token, selection, initialData, onProceed }) => {
  const { plan } = selection;

  const [loadingAddresses, setLoadingAddresses] = useState(true);
  const [savedAddresses, setSavedAddresses] = useState<SavedAddress[]>([]);
  const [recentAddress, setRecentAddress] = useState<SubscriptionDeliveryAddress | null>(null);
  const [addressMode, setAddressMode] = useState<AddressMode>(initialData?.address.source ?? "new");
  const [selectedAddressKey, setSelectedAddressKey] = useState<string | null>(
    initialData?.address.source === "saved" ? initialData.address.addressKey ?? null : null,
  );
  const [newAddress, setNewAddress] = useState<SubscriptionDeliveryAddress>(
    initialData?.address.source === "new" ? initialData.address : emptyNewAddress,
  );
  const [cities, setCities] = useState<City[]>([]);

  const [preferredDay, setPreferredDay] = useState<string>(initialData?.preferredDay ?? "");
  const [timeSlot, setTimeSlot] = useState<string>(initialData?.timeSlot ?? "");
  const [showErrors, setShowErrors] = useState(false);
  const [scheduleInfo, setScheduleInfo] = useState<SubscriptionScheduleInfo | null>(null);
  const [loadingSchedule, setLoadingSchedule] = useState(true);
  // Same rule as Personal Details: the nearest city stays the signup city
  // until the customer has had an order delivered (profile.isAvalabaleChange).
  const signupCity = useSelector((state: RootState) => state.auth.user?.nearesCity) as string | null | undefined;
  const [canChangeCity, setCanChangeCity] = useState(false);
  const [loadingProfile, setLoadingProfile] = useState(true);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    fetchProfile({ token })
      .then((profile) => {
        if (!cancelled) setCanChangeCity(Boolean(profile.isAvalabaleChange));
      })
      .catch((err) => console.error("Failed to load profile:", err))
      .finally(() => {
        if (!cancelled) setLoadingProfile(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  const isCityLocked = !canChangeCity && !!signupCity;

  useEffect(() => {
    if (loadingProfile || !signupCity) return;
    if (!canChangeCity || !newAddress.city) {
      setNewAddress((prev) => (prev.city === signupCity ? prev : { ...prev, city: signupCity }));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadingProfile, canChangeCity, signupCity]);

  // Schedule window from the server. The first deliverable day (today + 3 days,
  // + 4 after 6 PM) is selected by default, unless a day was already chosen.
  useEffect(() => {
    if (!token) return;
    let cancelled = false;
    getSubscriptionScheduleInfo(token)
      .then((info) => {
        if (cancelled || !info) return;
        setScheduleInfo(info);
        if (info.minDeliveryDay) setPreferredDay((prev) => prev || info.minDeliveryDay);
      })
      .catch((err) => console.error("Failed to load schedule info:", err))
      .finally(() => {
        if (!cancelled) setLoadingSchedule(false);
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (!token) return;
    let cancelled = false;

    const load = async () => {
      setLoadingAddresses(true);
      const [recentRes, savedRes] = await Promise.allSettled([
        getRecentOrderAddress(token),
        getSavedAddresses(token),
      ]);
      if (cancelled) return;

      const saved: SavedAddress[] =
        savedRes.status === "fulfilled" && savedRes.value?.status && savedRes.value?.hasAddress
          ? savedRes.value.result || []
          : [];
      const recent =
        recentRes.status === "fulfilled" && recentRes.value?.status && recentRes.value?.hasAddress
          ? fromRecent(recentRes.value.result)
          : null;

      setSavedAddresses(saved);
      setRecentAddress(recent);

      if (!initialData) {
        if (saved.length > 0) {
          setAddressMode("saved");
          setSelectedAddressKey(saved[0].addressKey);
        } else if (recent) {
          setAddressMode("recent");
        } else {
          setAddressMode("new");
        }
      }
      setLoadingAddresses(false);
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [token, initialData]);

  useEffect(() => {
    getCities()
      .then((res) => setCities(res?.data || []))
      .catch((err) => console.error("Failed to load cities:", err));
  }, []);

  const cityOptions = useMemo(
    () => cities.map((c) => ({ value: c.city, label: c.city })),
    [cities],
  );

  const addressModeOptions = [
    savedAddresses.length > 0 && { value: "saved" as const, label: "Saved Address" },
    recentAddress && { value: "recent" as const, label: "Recent Address" },
    {
      value: "new" as const,
      label: savedAddresses.length > 0 || recentAddress ? "New Address" : "Use a New Address",
    },
  ].filter(Boolean) as { value: AddressMode; label: string }[];

  const selectedSaved = savedAddresses.find((a) => a.addressKey === selectedAddressKey) ?? null;

  const activeAddress: SubscriptionDeliveryAddress | null =
    addressMode === "saved"
      ? selectedSaved
        ? fromSaved(selectedSaved)
        : null
      : addressMode === "recent"
        ? recentAddress
        : newAddress;

  const newAddressErrors = useMemo(() => {
    const e: Partial<Record<keyof SubscriptionDeliveryAddress, string>> = {};
    if (!newAddress.title) e.title = "Title is required.";
    if (!newAddress.fullName.trim()) e.fullName = "Full Name is required.";
    if (!/^\d{9}$/.test(newAddress.phone1)) e.phone1 = "Enter a valid 9 digit phone number.";
    if (newAddress.buildingType === "Apartment") {
      if (!newAddress.buildingNo.trim()) e.buildingNo = "Apartment or Building No is required.";
      if (!newAddress.buildingName.trim()) e.buildingName = "Apartment or Building Name is required.";
    } else if (!newAddress.houseNo.trim()) {
      e.houseNo = "House Number is required.";
    }
    if (!newAddress.street.trim()) e.street = "Street is required.";
    if (!newAddress.city) e.city = "Nearest City is required.";
    return e;
  }, [newAddress]);

  const isAddressValid =
    addressMode === "new" ? Object.keys(newAddressErrors).length === 0 : !!activeAddress;

  const updateNew = (field: keyof SubscriptionDeliveryAddress, value: string) =>
    setNewAddress((prev) => ({ ...prev, [field]: value }));

  const orderDates = useMemo(() => {
    if (!preferredDay) return [];
    const first = getFirstOccurrence(preferredDay, getMinRecurringDate(scheduleInfo?.minDeliveryDate));
    return Array.from({ length: plan.deliveries }, (_, i) => {
      const d = new Date(first);
      d.setDate(d.getDate() + i * 7);
      return d;
    });
  }, [preferredDay, plan.deliveries, scheduleInfo]);

  const packageTotal = plan.pricePerDelivery * plan.deliveries;
  const deliveryFee = 0;
  const grandTotal = packageTotal + deliveryFee;

  const isFormValid = isAddressValid && !!preferredDay && !!timeSlot;

  const handleProceed = () => {
    if (!isFormValid || !activeAddress) {
      setShowErrors(true);
      return;
    }
    onProceed({
      address: activeAddress,
      scheduleType: "Once a week",
      preferredDay,
      timeSlot,
      orderDates: orderDates.map(toDateStr),
      deliveries: plan.deliveries,
      pricePerDelivery: plan.pricePerDelivery,
      packageTotal,
      deliveryFee,
      grandTotal,
    });
  };

  const fieldErr = (field: keyof SubscriptionDeliveryAddress) =>
    showErrors ? newAddressErrors[field] : undefined;

  const renderText = (
    label: string,
    field: "fullName" | "buildingNo" | "buildingName" | "houseNo" | "street" | "saveAs",
    placeholder: string,
    required = true,
  ) => (
    <div>
      <label className={labelCls}>
        {label}
        {required && " *"}
      </label>
      <input
        type="text"
        value={newAddress[field] as string}
        onChange={(e) => updateNew(field, e.target.value.replace(/^\s+/, ""))}
        placeholder={placeholder}
        className={inputCls(fieldErr(field))}
      />
      {fieldErr(field) && <p className={errCls}>{fieldErr(field)}</p>}
    </div>
  );

  return (
    <div className="flex flex-col items-start gap-6 lg:flex-row">
      <Loader isVisible={loadingAddresses || loadingSchedule || loadingProfile} portal />
      <div className="w-full space-y-5 lg:w-2/3">
        <section className={cardCls}>
          <div className="border-b border-[#EEEDF7] pb-4">
            <h1 className="text-[18px] font-semibold text-[#1B1D21]">Checkout</h1>
          </div>

          {loadingAddresses ? (
            <div className="mt-5 space-y-3">
              <div className="h-11 animate-pulse rounded-full bg-[#F4F2FA]" />
              <div className="h-24 animate-pulse rounded-2xl bg-[#F4F2FA]" />
            </div>
          ) : (
            <>
              {addressModeOptions.length === 1 ? (
                <div className="mt-5">
                  <button
                    type="button"
                    onClick={() => setAddressMode("new")}
                    className="flex h-[52px] w-full cursor-default items-center gap-3 whitespace-nowrap rounded-full border-2 border-[#FF6338] bg-white px-5 text-[15px] font-semibold text-[#FF6338] sm:w-[360px] sm:text-[16px]"
                  >
                    <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full bg-[#FF6338]">
                      <span className="h-1.5 w-1.5 rounded-full bg-white" />
                    </span>
                    {addressModeOptions[0].label}
                  </button>
                </div>
              ) : (
              <div
                className={`mt-5 flex flex-nowrap gap-2 overflow-x-auto pb-1 sm:grid sm:gap-3 sm:overflow-visible sm:pb-0 ${
                  addressModeOptions.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2"
                }`}
              >
                {addressModeOptions.map((o) => (
                  <RadioPill
                    key={o.value}
                    label={o.label}
                    selected={addressMode === o.value}
                    onClick={() => {
                      setAddressMode(o.value);
                      if (o.value === "saved" && !selectedAddressKey && savedAddresses[0]) {
                        setSelectedAddressKey(savedAddresses[0].addressKey);
                      }
                    }}
                  />
                ))}
              </div>
              )}

              {/* Saved address cards */}
              {addressMode === "saved" && (
                <div className="mt-5 grid max-h-[260px] grid-cols-1 gap-3 overflow-y-auto border-t border-[#EEEDF7] pr-1 pt-5 sm:grid-cols-2 lg:grid-cols-3">
                  {savedAddresses.map((addr) => {
                    const isSelected = selectedAddressKey === addr.addressKey;
                    const hasCoords = !!(addr.latitude && addr.longitude);
                    return (
                      <div
                        key={addr.addressKey}
                        role="button"
                        tabIndex={0}
                        title={addressLine(fromSaved(addr))}
                        onClick={() => setSelectedAddressKey(addr.addressKey)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            setSelectedAddressKey(addr.addressKey);
                          }
                        }}
                        className={`min-w-0 cursor-pointer rounded-2xl border p-3.5 transition-colors ${
                          isSelected
                            ? "border-[#FF6338] bg-[#FFF8F5]"
                            : "border-[#E6E3F5] bg-white hover:border-[#CFCBEA]"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-3">
                            <span
                              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                                isSelected ? "bg-[#FFE9E0] text-[#FF6338]" : "bg-[#F4F2FA] text-[#1B1D21]"
                              }`}
                            >
                              <Heart size={18} />
                            </span>
                            <p className="truncate text-[14px] font-semibold text-[#1B1D21]">
                              {addr.saveAs || addr.buildingType}
                            </p>
                          </div>
                          <span
                            className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${
                              isSelected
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
                                openMap(addr.latitude, addr.longitude);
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

              {/* Recent address (read only) */}
              {addressMode === "recent" && recentAddress && (
                <div className="mt-5 border-t border-[#EEEDF7] pt-5">
                  <div className="rounded-2xl border border-[#FF6338] bg-[#FFF8F5] p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        {recentAddress.saveAs && (
                          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-[#FF6338]">
                            {recentAddress.saveAs}
                          </p>
                        )}
                        <p className="text-[14px] font-semibold text-[#1B1D21]">
                          {[recentAddress.title, recentAddress.fullName].filter(Boolean).join(". ")}
                        </p>
                        <p className="mt-0.5 text-[13px] text-[#4B5160]">
                          {recentAddress.phoneCode1} {recentAddress.phone1}
                        </p>
                        <p className="mt-1 text-[13px] text-[#4B5160]">{addressLine(recentAddress)}</p>
                      </div>
                      {recentAddress.latitude != null && recentAddress.longitude != null && (
                        <button
                          type="button"
                          onClick={() => openMap(recentAddress.latitude, recentAddress.longitude)}
                          className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#1B1D21] px-3 py-1.5 text-[11px] font-semibold text-white"
                        >
                          <MapPin size={12} />
                          Map
                          <ExternalLink size={11} />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {/* New address form */}
              {addressMode === "new" && (
                <div className="mt-5 space-y-5 border-t border-[#EEEDF7] pt-5">
                  {renderText("Save Address As", "saveAs", "e.g. Home", false)}

                  <div className="flex gap-3">
                    <div className="w-[96px] shrink-0">
                      <label className={labelCls}>Title *</label>
                      <PillSelect
                        options={TITLE_OPTIONS}
                        selectedValue={newAddress.title}
                        onSelect={(v) => updateNew("title", v)}
                        placeholder="Title"
                        hasError={!!fieldErr("title")}
                      />
                    </div>
                    <div className="min-w-0 flex-1">{renderText("Full Name", "fullName", "Enter Full Name")}</div>
                  </div>
                  {fieldErr("title") && <p className={`${errCls} -mt-4`}>{fieldErr("title")}</p>}

                  <div>
                    <label className={labelCls}>Phone Number *</label>
                    <div className="flex gap-2">
                      <div className="flex h-11 w-[72px] shrink-0 items-center justify-center rounded-full border border-[#E6E3F5] bg-[#EFEEF6] text-[14px] text-[#6B7280]">
                        +94
                      </div>
                      <input
                        type="tel"
                        inputMode="numeric"
                        value={newAddress.phone1}
                        onChange={(e) => updateNew("phone1", e.target.value.replace(/\D/g, "").replace(/^0/, "").slice(0, 9))}
                        placeholder="7XXXXXXXX"
                        className={inputCls(fieldErr("phone1"))}
                      />
                    </div>
                    {fieldErr("phone1") && <p className={errCls}>{fieldErr("phone1")}</p>}
                  </div>

                  <div>
                    <label className={labelCls}>Building Type *</label>
                    <div className="grid grid-cols-2 gap-3">
                      {(["House", "Apartment"] as const).map((type) => (
                        <RadioPill
                          key={type}
                          label={type}
                          selected={newAddress.buildingType === type}
                          onClick={() => setNewAddress((prev) => ({ ...prev, buildingType: type }))}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                    {newAddress.buildingType === "Apartment" ? (
                      <>
                        {renderText("Apartment or Building No", "buildingNo", "Enter Building No")}
                        {renderText("Apartment or Building Name", "buildingName", "Enter Building Name")}
                      </>
                    ) : (
                      renderText("House Number", "houseNo", "Enter House Number")
                    )}
                    {renderText("Street", "street", "Enter Street")}
                    <div>
                      <label className={labelCls}>Nearest City *</label>
                      {isCityLocked ? (
                        <>
                          <input
                            type="text"
                            value={newAddress.city}
                            readOnly
                            tabIndex={-1}
                            className={`${inputCls()} cursor-not-allowed opacity-70`}
                          />
                          <p className="mt-1.5 flex items-center gap-1.5 text-[11px] text-[#4B5563] md:text-[12px]">
                            <Info size={14} className="shrink-0" />
                            You&apos;ll be able to change the city to another once an order is delivered.
                          </p>
                        </>
                      ) : (
                        <PillSelect
                          options={cityOptions}
                          selectedValue={newAddress.city}
                          onSelect={(v) => updateNew("city", v)}
                          placeholder="Select City"
                          searchable
                          hasError={!!fieldErr("city")}
                        />
                      )}
                      {fieldErr("city") && <p className={errCls}>{fieldErr("city")}</p>}
                    </div>
                  </div>
                </div>
              )}
            </>
          )}
        </section>

        {/* ───────── Schedule Delivery ───────── */}
        <section className={cardCls}>
          <div className="mb-5 border-b border-[#EEEDF7] pb-3">
            <h2 className="text-[15px] font-semibold text-[#1B1D21]">Schedule Delivery</h2>
          </div>

          <label className={labelCls}>Order Type / Frequency</label>
          <div className="mb-4 w-max">
            <RadioPill label="Once a Week" selected onClick={() => undefined} />
          </div>

          {scheduleInfo && <ScheduleNotice info={scheduleInfo} />}

          <label className={labelCls}>Select the Preferred Day *</label>
          <div className="mb-1 flex flex-wrap gap-2">
            {dayOptions.map((day) => {
              const isSelected = preferredDay === day;
              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => setPreferredDay(day)}
                  className={`h-10 min-w-[56px] cursor-pointer rounded-full px-5 text-[13px] font-semibold transition-colors ${
                    isSelected
                      ? "bg-[#FF6338] text-white shadow-[0_6px_14px_rgba(255,99,56,0.35)]"
                      : "bg-[#F1F0FB] text-[#1B1D21] hover:bg-[#E8E6F7]"
                  }`}
                >
                  {DAY_SHORT[day] ?? day}
                </button>
              );
            })}
          </div>
          {showErrors && !preferredDay && <p className={errCls}>Please select a preferred day.</p>}

          <div className="mt-5 grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <label className={labelCls}>Subscription</label>
              <div className="flex h-11 w-full items-center rounded-full border border-[#E6E3F5] bg-[#EFEEF6] px-5 text-[14px] font-medium text-[#1B1D21]">
                {String(plan.months).padStart(2, "0")} Months
              </div>
            </div>
            <div>
              <label className={labelCls}>Preferred Delivery Time Slot *</label>
              <PillSelect
                options={TIME_SLOT_OPTIONS}
                selectedValue={timeSlot}
                onSelect={setTimeSlot}
                placeholder="Select a Time Slot"
                hasError={showErrors && !timeSlot}
              />
              {showErrors && !timeSlot && <p className={errCls}>Time Slot is required.</p>}
            </div>
          </div>

          {orderDates.length > 0 && (
            <div className="mt-5 rounded-2xl bg-[#F4F2FF] p-4">
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-[13px] font-semibold text-[#1B1D21]">
                  Your Scheduled Order List ({String(orderDates.length).padStart(2, "0")} Orders)
                </p>
                <span className="rounded-full bg-[#DDF7EE] px-3 py-1 text-[10.5px] font-medium text-[#12806A]">
                  Recurring Weekly Orders • {DAY_PLURAL[preferredDay] ?? preferredDay}
                </span>
              </div>

              <MobileScrollArea
                className="grid max-h-[340px] grid-cols-1 gap-3 sm:grid-cols-2"
                contentKey={orderDates.length}
              >
                {orderDates.map((date, idx) => (
                  <div key={idx} className="rounded-xl bg-white px-4 py-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="text-[13px] font-semibold text-[#FF6338]">{getOrdinal(idx + 1)} Order</p>
                      <span className="flex items-center gap-1.5 rounded-full bg-[#DDF7EE] px-2.5 py-0.5 text-[10px] font-medium text-[#12806A]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[#12806A]" />
                        Payment Is Due Today
                      </span>
                    </div>
                    <p className="mt-1 text-[13px] font-semibold text-[#1B1D21]">
                      {date.toLocaleDateString("en-US", {
                        weekday: "long",
                        month: "short",
                        day: "2-digit",
                        year: "numeric",
                      })}
                    </p>
                  </div>
                ))}
              </MobileScrollArea>
            </div>
          )}
        </section>
      </div>

      <aside className="w-full lg:sticky lg:top-6 lg:w-1/3">
        <SubscriptionSummary
          lines={[{ label: "For Packages", value: `Rs. ${formatPrice(plan.pricePerDelivery)} X ${plan.deliveries}` }]}
          remaining={grandTotal}
          buttonLabel="Proceed to Payment"
          buttonDisabled={!isFormValid}
          disabledHint="Please complete all required fields"
          onButtonClick={handleProceed}
        />
      </aside>
    </div>
  );
};

export const SubscriptionSummary: React.FC<{
  lines: { label: string; value: string; tone?: "default" | "green" }[];
  remaining: number;
  buttonLabel: React.ReactNode;
  buttonDisabled?: boolean;
  disabledHint?: string;
  isLoading?: boolean;
  onButtonClick: () => void;
}> = ({ lines, remaining, buttonLabel, buttonDisabled = false, disabledHint, isLoading = false, onButtonClick }) => (
  <div className="rounded-2xl border border-[#E9E7F3] bg-white p-4 shadow-[0_8px_30px_rgba(30,20,70,0.06)] md:p-6">
    <div className="mb-5 flex items-center justify-between">
      <h2 className="text-[18px] font-semibold text-[#1B1D21]">Order Summary</h2>
      <span className="rounded-full bg-[#F4F2FA] px-3 py-1 text-[12px] font-semibold text-[#4B5160]">01 Item</span>
    </div>

    <div className="space-y-2.5 text-[13px]">
      {lines.map((line, i) => (
        <div
          key={line.label}
          className={`flex justify-between gap-3 text-[14px] font-medium ${
            i > 0 ? "border-t border-[#EEEEF2] pt-2.5" : ""
          } ${line.tone === "green" ? "text-[#12806A]" : "text-[#1B1D21]"}`}
        >
          <span>{line.label}</span>
          <span className="whitespace-nowrap font-semibold">{line.value}</span>
        </div>
      ))}

      <div className="flex items-center justify-between gap-3 border-t border-[#EEEEF2] pt-2.5 text-[14px] font-medium text-[#1B1D21]">
        <span>Delivery Fee</span>
        <span className="rounded-full bg-[#DDF7EE] px-3 py-0.5 text-[12px] font-bold text-[#12806A]">FREE</span>
      </div>
    </div>

    <div className="mt-4 flex gap-3 rounded-xl bg-[#E4FBF3] p-3">
      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#12A77F] text-[#12A77F]">
        <Check size={12} />
      </span>
      <div>
        <p className="text-[12px] font-semibold text-[#12806A]">Free Delivery Unlocked!</p>
        <p className="text-[11px] text-[#4B5F57]">
          Congratulations! Free delivery is applied to all recurring scheduled orders.
        </p>
      </div>
    </div>

    <div className="mt-5 flex items-end justify-between border-t border-[#EEEEF2] pt-4">
      <p className="text-[14px] font-semibold text-[#1B1D21] md:text-[16px]">Remaining to Pay</p>
      <p className="text-[22px] font-bold leading-none text-[#1B1D21] md:text-[26px]">Rs. {formatPrice(remaining)}</p>
    </div>

    <div className="group relative mt-5">
      <button
        type="button"
        onClick={onButtonClick}
        disabled={isLoading}
        aria-disabled={buttonDisabled}
        className={`flex w-full items-center justify-center gap-2 rounded-full py-3.5 font-semibold transition ${
          buttonDisabled || isLoading
            ? "cursor-not-allowed bg-[#EBEEF2] text-[#B1BAC3]"
            : "cursor-pointer bg-[#FF6338] text-white shadow-[0_10px_24px_rgba(255,99,56,0.35)] hover:bg-[#EB5530]"
        }`}
      >
        {isLoading ? (
          "Processing..."
        ) : (
          <>
            {buttonLabel} <ArrowRight size={16} />
          </>
        )}
      </button>
      {buttonDisabled && !isLoading && disabledHint && (
        <div className="pointer-events-none absolute bottom-full left-1/2 z-10 mb-2 -translate-x-1/2 whitespace-nowrap rounded-lg bg-gray-800 px-3 py-2 text-sm text-white opacity-0 transition-opacity duration-200 group-hover:opacity-100">
          {disabledHint}
          <div className="absolute left-1/2 top-full h-0 w-0 -translate-x-1/2 border-l-4 border-r-4 border-t-4 border-transparent border-t-gray-800" />
        </div>
      )}
    </div>
  </div>
);

export default Checkout;
