import { OrderSummaryData } from "@/components/order-confirmation-components/UpdatedOrderSummary";
import { OrderDetailsData } from "@/components/order-confirmation-components/ViewOrderComponent";
import axios from "@/lib/axios";

interface fetchedFormData {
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
  flatNo: string;
  floorNo: string;
  houseNo: string;
  streetName: string;
  city: string;
  scheduleType: string;
}

export interface SavedAddress {
  id: number;
  addressKey: string;
  buildingType: "Apartment" | "House";
  saveAs: string;
  title: string;
  fullName: string;
  phonecode1: string;
  phone1: string;
  phonecode2: string;
  phone2: string;
  longitude: number | null;
  latitude: number | null;
  buildingNo: string | null;
  buildingName: string | null;
  unitNo: string | null;
  floorNo: string | null;
  houseNo: string | null;
  streetName: string | null;
  city: string | null;
}

// export interface OrderConfirmationData {
//   invoiceNumber: string;
//   placedAt: string;
//   statusLabel: string;
//   confirmBefore: string;
//   schedule: { date: string; timeSlot: string };
//   summary: OrderSummaryData;
//   details: OrderDetailsData;
// }

export interface OrderConfirmationData {
  // null for a Package Subscription delivery that is not confirmed yet (no processorders row)
  invoiceNumber: string | null;
  processOrderId?: number | null;
  subscriptionDelivery?: { orderId: number; sheduleDate: string };
  placedAt: string;
  statusLabel: string;
  confirmBefore: string;
  schedule: { date: string; timeSlot: string };
  summary: OrderSummaryData;
  details: OrderDetailsData;
  isConfirmed: boolean;
}

export interface PendingConfirmationOrder {
  // Package Subscription delivery without a processorders row: processOrderId and
  // invoiceNumber are null, subscriptionOrderId + sheduleDate identify the delivery
  processOrderId: number | null;
  invoiceNumber: string | null;
  subscriptionOrderId?: number;
  sheduleDate?: string;
  ordType?: string; // 'Subscription' | 'Regular' (recurring)
  orderType?: "One Time" | "Recurring" | "Subscription";
  visibleSince: string;
  status: string;
  updatedAt: string;
  msUntilClose: number;
}

export interface ConfirmOrderResult {
  paymentUrl?: string; // card payment: payments.lk page eka
  confirmed?: boolean; // cash / fully credit: direct confirm una
}

export const getRecentOrderAddress = async (token: string | null) => {
  try {
    const response = await axios.get(
      "/retail-order/fetch-recent-order-address",
      {
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
      },
    );
    return response.data;
  } catch (error: any) {
    throw (
      error.response?.data || {
        message: "Failed to fetch recent order address.",
      }
    );
  }
};

export const getSavedAddresses = async (token: string | null) => {
  try {
    const response = await axios.get("/retail-order/fetch-saved-addresses", {
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });
    return response.data;
  } catch (error: any) {
    throw (
      error.response?.data || { message: "Failed to fetch saved addresses." }
    );
  }
};

export const getOrderConfirmation = async (
  token: string,
  processedOrderId: string,
): Promise<OrderConfirmationData> => {
  const res = await axios.get(
    `/retail-order/order-confirmation/${processedOrderId}`,
    {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${token}`,
      },
    },
  );
  return res.data.data;
};

export const getPendingConfirmationOrder = async (
  token: string,
): Promise<PendingConfirmationOrder | null> => {
  const res = await axios.get(`/retail-order/pending-confirmation`, {
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
    timeout: 60000
  });
  return res.data.data ?? null;
};

export const confirmOrder = async (
  token: string,
  processedOrderId: string | number,
  useSavedCard = false,
  saveCard = false,
): Promise<{
  confirmed?: boolean;
  paymentUrl?: string;
  processing?: boolean;
  reference?: string;
}> => {
  try {
    const res = await axios.post(
      `/retail-order/order-confirmation/${processedOrderId}/confirm`, // <- keep your existing path
      { useSavedCard, saveCard },
      { headers: { Authorization: `Bearer ${token}` }, timeout: 60000 },
    );
    // 200 and 202 both land here; data is { confirmed } | { paymentUrl } | { processing, reference }
    return res.data?.data ?? {};
  } catch (error: any) {
    const body = error?.response?.data;
    const err: any = new Error(body?.message || error?.message || "Failed to confirm order.");
    err.code = body?.code; // keep the code so the page can react to it
    err.status = error?.response?.status;
    throw err;
  }
};


// ---------------------------------------------------------------------------
// Package Subscription delivery (orderId + sheduleDate). Its processorders row is
// created by the backend only when the user confirms or cancels.
// ---------------------------------------------------------------------------

const subscriptionDeliveryPath = (orderId: string | number, sheduleDate: string) =>
  `/retail-order/order-confirmation/subscription/${orderId}/${encodeURIComponent(sheduleDate)}`;

export const getSubscriptionDeliveryConfirmation = async (
  token: string,
  orderId: string | number,
  sheduleDate: string,
): Promise<OrderConfirmationData> => {
  const res = await axios.get(subscriptionDeliveryPath(orderId, sheduleDate), {
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  return res.data.data;
};

export const confirmSubscriptionDelivery = async (
  token: string,
  orderId: string | number,
  sheduleDate: string,
): Promise<{
  confirmed?: boolean;
  // Regular recurring order: the row is only created; run confirmOrder(processOrderId) next
  requiresConfirmation?: boolean;
  processOrderId: number;
  invoiceNumber: string;
}> => {
  try {
    const res = await axios.post(
      `${subscriptionDeliveryPath(orderId, sheduleDate)}/confirm`,
      {},
      { headers: { Authorization: `Bearer ${token}` }, timeout: 60000 },
    );
    return res.data.data;
  } catch (error: any) {
    const body = error?.response?.data;
    const err: any = new Error(body?.message || error?.message || "Failed to confirm order.");
    err.code = body?.code;
    err.status = error?.response?.status;
    throw err;
  }
};

export const cancelSubscriptionDelivery = async (
  token: string,
  orderId: string | number,
  sheduleDate: string,
) => {
  try {
    const res = await axios.post(
      `${subscriptionDeliveryPath(orderId, sheduleDate)}/cancel`,
      {},
      { headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` } },
    );
    return res.data.data;
  } catch (error: any) {
    throw error.response?.data || { message: "Failed to cancel order." };
  }
};

export const cancelOrder = async (token: string, processedOrderId: string) => {
  try {
    const res = await axios.post(
      `/retail-order/order-confirmation/${processedOrderId}/cancel`,
      {},
      { headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` } }
    );
    return res.data.data;
  } catch (error: any) {
    throw error.response?.data || { message: "Failed to cancel order." };
  }
};
