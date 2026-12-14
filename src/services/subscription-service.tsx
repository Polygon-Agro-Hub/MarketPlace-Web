import axios from "@/lib/axios";
import type {
  SubscriptionCheckoutData,
  SubscriptionSelection,
} from "@/components/package-subscription-components/subscriptionPlans";

export interface SubscriptionOrderPayload {
  packageId: number;
  preferredDay: string;
  timeSlot: string;
  orderDates: string[];
  lastSheduleDate: string;
  address: {
    buildingType: "Apartment" | "House";
    title: string;
    fullName: string;
    phoneCode1: string;
    phone1: string;
    buildingNo: string;
    buildingName: string;
    houseNo: string;
    street: string;
    cityName: string;
    saveAs: string;
    geoLatitude: number | null;
    geoLongitude: number | null;
  };
  pricePerDelivery: number;
  grandTotal: number;
  isCreditApplied: boolean;
  creditPaid: number;
  moneyPaid: number;
  useSavedCard?: boolean;
}

export interface SubscriptionOrderStatus {
  status: boolean;
  isCompleted: boolean;
  orderId?: number;
  invoiceNumber?: string | null;
  sessionStatus?: string;
}

const auth = (token: string) => ({
  headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
  timeout: 30000,
});

type ApiError = { response?: { data?: { message?: string; error?: string; code?: string } } };

const toError = (error: unknown, fallback: string) => {
  const data = (error as ApiError)?.response?.data;
  return Object.assign(new Error(data?.message || data?.error || fallback), { code: data?.code });
};

export const buildSubscriptionPayload = (
  selection: SubscriptionSelection,
  checkout: SubscriptionCheckoutData,
  walletApplied: number,
): SubscriptionOrderPayload => {
  const a = checkout.address;
  const round2 = (n: number) => Math.round(n * 100) / 100;
  return {
    packageId: selection.package.id,
    preferredDay: checkout.preferredDay,
    timeSlot: checkout.timeSlot,
    orderDates: checkout.orderDates,
    lastSheduleDate: checkout.orderDates[checkout.orderDates.length - 1],
    address: {
      buildingType: a.buildingType,
      title: a.title,
      fullName: a.fullName.trim(),
      phoneCode1: a.phoneCode1 || "+94",
      phone1: a.phone1,
      buildingNo: a.buildingNo,
      buildingName: a.buildingName,
      houseNo: a.houseNo,
      street: a.street,
      cityName: a.city,
      saveAs: a.saveAs,
      geoLatitude: a.latitude,
      geoLongitude: a.longitude,
    },
    pricePerDelivery: checkout.pricePerDelivery,
    grandTotal: checkout.grandTotal,
    isCreditApplied: walletApplied > 0,
    creditPaid: round2(walletApplied),
    moneyPaid: round2(checkout.grandTotal - walletApplied),
  };
};

export const createSubscriptionOrder = async (payload: SubscriptionOrderPayload, token: string) => {
  try {
    const res = await axios.post("/order-subscription/create-order", payload, auth(token));
    return res.data;
  } catch (error) {
    throw toError(error, "Failed to create the subscription.");
  }
};

export const initiateSubscriptionPayment = async (
  payload: SubscriptionOrderPayload,
  token: string,
): Promise<{ reference: string; checkoutUrl?: string; mode?: string }> => {
  try {
    const res = await axios.post("/order-subscription/initiate-payment", payload, auth(token));
    return res.data?.data;
  } catch (error) {
    throw toError(error, "Failed to start the card payment.");
  }
};

export const getSubscriptionOrderStatus = async (
  reference: string,
  token: string,
  checkoutId?: string | null,
): Promise<SubscriptionOrderStatus> => {
  const query = checkoutId ? `?checkout=${encodeURIComponent(checkoutId)}` : "";
  const res = await axios.get(
    `/order-subscription/order-status/${encodeURIComponent(reference)}${query}`,
    auth(token),
  );
  return res.data;
};

export const waitForSubscriptionOrder = async (
  reference: string,
  token: string,
  checkoutId?: string | null,
  attempts = 30,
): Promise<SubscriptionOrderStatus> => {
  for (let i = 0; i < attempts; i++) {
    const status = await getSubscriptionOrderStatus(reference, token, checkoutId);
    if (status.isCompleted) return status;

    const s = String(status.sessionStatus || "").toUpperCase();
    if (s === "FAILED" || s === "EXPIRED") {
      throw new Error("The card payment was not successful. Please try again or use another card.");
    }
    if (s === "NEEDS_REVIEW") {
      throw new Error("Payment received but the order needs review. Please contact support.");
    }
    await new Promise((r) => setTimeout(r, 2000));
  }
  throw new Error("Payment is taking longer than expected. Please check your orders before trying again.");
};

export interface SubscriptionScheduleInfo {
  isAfterCutoff: boolean;
  gapDays: number;
  earliestDate: string; // "YYYY-MM-DD"
  minDeliveryDate: string; // "YYYY-MM-DD" earliest selectable date
  minDeliveryDay: string; // "Th"
  note: string;
}

/** Schedule window for the subscription checkout (no cart involved) */
export const getSubscriptionScheduleInfo = async (token: string): Promise<SubscriptionScheduleInfo> => {
  try {
    const res = await axios.get("/order-subscription/schedule-info", auth(token));
    return res.data?.data;
  } catch (error) {
    throw toError(error, "Failed to load the schedule info.");
  }
};
