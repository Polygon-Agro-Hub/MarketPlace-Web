// utils/schedule.ts
export const dayOptions = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];

// TEMPORARY: Management can only deliver orders from 12 Dec 2026.
// Blocking date only. Must match TEMP_MIN_DELIVERY_DATE in the backend.
export const TEMP_MIN_DELIVERY_DATE = "2026-12-12";

export const MAX_RECURRING_WEEKS = 12; // 84 days (was 4)

// Weeks offered in the "Valid Period" dropdown
export const VALID_PERIOD_WEEKS = [2, 3, 4, 12];

export const validPeriodOptions = VALID_PERIOD_WEEKS.map((week) => {
  const padded = String(week).padStart(2, "0");
  return { value: padded, label: `${padded} weeks` };
});

export const dayNameToIndex: Record<string, number> = {
  Su: 0, Mo: 1, Tu: 2, We: 3, Th: 4, Fr: 5, Sa: 6,
};

export const TIME_SLOT_OPTIONS = [
  { value: "08:00 AM - 12:00 PM", label: "08:00 AM - 12:00 PM" },
  { value: "12:00 PM - 04:00 PM", label: "12:00 PM - 04:00 PM" },
  { value: "04:00 PM - 09:00 PM", label: "04:00 PM - 09:00 PM" },
];

export const TITLE_OPTIONS = [
  { value: "Mr", label: "Mr" },
  { value: "Ms", label: "Ms" },
  { value: "Mrs", label: "Mrs" },
  { value: "Rev", label: "Rev" },
];

export const BUILDING_TYPE_OPTIONS = [
  { value: "Apartment", label: "Apartment" },
  { value: "House", label: "House" },
];

export const parseDateStr = (dateStr: string): Date => {
  const [y, m, d] = dateStr.split("-").map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0);
};

const formatDateStr = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// TEMPORARY: never earlier than the management's delivery start date.
const applyTempMin = (d: Date): Date => {
  const tempMin = parseDateStr(TEMP_MIN_DELIVERY_DATE);
  return d < tempMin ? tempMin : d;
};

// ESPD fallback (gap-based, NO temp min). Used for earliestPossibleDate.
export const getMinDeliveryDate = (): Date => {
  const now = new Date();
  const extraDays = now.getHours() >= 18 ? 4 : 3;
  const minDate = new Date(now.getFullYear(), now.getMonth(), now.getDate() + extraDays);
  minDate.setHours(0, 0, 0, 0);
  return minDate;
};

export const getMinDateStr = (): string => formatDateStr(getMinDeliveryDate());

// TEMPORARY: selectable-date fallback when scheduleInfo hasn't loaded.
export const getMinSelectableDateStr = (): string =>
  formatDateStr(applyTempMin(getMinDeliveryDate()));

// `minDeliveryDate` = scheduleInfo.minDeliveryDate (the selectable date)
export const getMinRecurringDate = (minDeliveryDate?: string | null): Date => {
  if (minDeliveryDate) return applyTempMin(parseDateStr(minDeliveryDate)); // TEMPORARY guard

  const now = new Date();
  const base = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  base.setHours(0, 0, 0, 0);
  const minDate = new Date(base);

  if (now.getHours() < 18) {
    minDate.setDate(minDate.getDate() + 3);
  } else {
    minDate.setDate(minDate.getDate() + 4);
    const dow = minDate.getDay();
    if (dow === 0) minDate.setDate(minDate.getDate() + 1);
    else if (dow === 6) minDate.setDate(minDate.getDate() + 2);
  }
  return applyTempMin(minDate); // TEMPORARY
};

// First date that falls on `dayCode` and is on or after `minDate`.
export const getFirstOccurrence = (dayCode: string, minDate: Date): Date => {
  const start = new Date(minDate);
  start.setHours(0, 0, 0, 0);
  const diff = (dayNameToIndex[dayCode] - start.getDay() + 7) % 7;
  const occurrence = new Date(start);
  occurrence.setDate(occurrence.getDate() + diff);
  return occurrence;
};

// 4th argument is the SELECTABLE date (scheduleInfo.minDeliveryDate)
export const generateScheduledOrderDates = (
  scheduleType: string,
  selectedDays: string[],
  validPeriod: string,
  minDeliveryDate?: string | null,
  latestDate?: string | null,
): Date[] => {
  const weeks = Math.min(parseInt(validPeriod, 10) || 0, MAX_RECURRING_WEEKS);
  const minDate = getMinRecurringDate(minDeliveryDate);
  const maxDate = latestDate ? parseDateStr(latestDate) : null;
  const dates: Date[] = [];

  const daysToUse =
    scheduleType === "Once a week" ? selectedDays.slice(0, 1) :
    scheduleType === "Twice a week" ? selectedDays :
    [];

  daysToUse.forEach((dayCode) => {
    const first = getFirstOccurrence(dayCode, minDate);
    for (let i = 0; i < weeks; i++) {
      const d = new Date(first);
      d.setDate(d.getDate() + i * 7);
      if (maxDate && d > maxDate) break;
      dates.push(d);
    }
  });

  dates.sort((a, b) => a.getTime() - b.getTime());
  return dates;
};

export const getOrdinal = (n: number): string => {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`;
};

export const formatOrderDate = (date: Date): string =>
  date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });