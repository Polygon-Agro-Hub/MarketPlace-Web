import axios from "@/lib/axios";
import { getCheckoutScheduleInfo, sendSms } from "@/services/product-service";
import { buildSubscriptionPlacedSms, splitSmsPhone } from "@/utils/order-sms";
import type {
  RawSubscriptionAddon,
  SubscriptionAddonItem,
  SubscriptionCheckoutData,
  SubscriptionSelection,
} from "@/components/package-subscription-components/subscriptionPlans";

export const getSubscriptionPackageContent = async (
  packageId: number,
  token: string,
): Promise<SubscriptionAddonItem[]> => {
  try {
    const res = await axios.get(`/order-subscription/package-content/${packageId}`, auth(token));
    return Array.isArray(res.data?.data) ? res.data.data : [];
  } catch (error) {
    throw toError(error, "Failed to load the package content.");
  }
};

export const getSubscriptionAddons = async (
  packageId: number,
  token: string,
): Promise<RawSubscriptionAddon[]> => {
  try {
    const res = await axios.get(`/order-subscription/addons/${packageId}`, auth(token));
    return Array.isArray(res.data?.data) ? res.data.data : [];
  } catch (error) {
    throw toError(error, "Failed to load add-on packages.");
  }
};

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
    flatNumber: string;
    floorNumber: string;
    houseNo: string;
    street: string;
    cityName: string;
    saveAs: string;
    geoLatitude: number | null;
    geoLongitude: number | null;
  };
  pricePerDelivery: number;
  addonPackageIds: number[];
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
  isConfirmed?: number | boolean;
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
      flatNumber: a.buildingType === "Apartment" ? a.flatNumber || "" : "",
      floorNumber: a.buildingType === "Apartment" ? a.floorNumber || "" : "",
      houseNo: a.houseNo,
      street: a.street,
      cityName: a.city,
      saveAs: a.saveAs,
      geoLatitude: a.latitude,
      geoLongitude: a.longitude,
    },
    pricePerDelivery: checkout.pricePerDelivery,
    addonPackageIds: (selection.addons ?? []).map((addon) => addon.id),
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
  earliestDate: string;
  minDeliveryDate: string;
  minDeliveryDay: string; 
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

export const sendSubscriptionPlacedSms = async (
  token: string,
  ctx: {
    firstOrderDate: string | null;
    isConfirmed?: number | boolean | null;
    invoiceNumber?: string | number | null;
    buyerType?: string | null;
  },
): Promise<void> => {
  try {
    const message = buildSubscriptionPlacedSms({
      firstOrderDate: ctx.firstOrderDate,
      isConfirmed: Boolean(Number(ctx.isConfirmed ?? 0)),
      invNo: ctx.invoiceNumber ?? null,
      buyerType: ctx.buyerType,
    });
    if (!message) return;

    const info = await getCheckoutScheduleInfo(token);
    const phone = info?.data?.phoneNumber
      ? splitSmsPhone(`${info.data.phoneCode || "+94"}${info.data.phoneNumber}`)
      : null;
    if (!phone) {
      console.warn("No account phone number available, skipping subscription SMS");
      return;
    }
    await sendSms(phone.code, phone.number, message);
  } catch (err) {
    console.error("Failed to send subscription SMS:", err);
  }
};
