import axios from "@/lib/axios";

export type WalletTransaction = {
  id: number;
  reference: string;
  type: "CLEAR_NEGATIVE" | "RECHARGE_BALANCE";
  status: "PENDING" | "SUCCEEDED" | "FAILED" | "EXPIRED";
  amount: number;
  createdAt: string;
};

export type SavedCard = { cardId: string; scheme: string; last4: string };

export type AllocatedSubscription = {
  subscriptionId: number;
  orderId: number;
  packageName: string;
  status: "Active" | "Paused";
  remainingAmount: number;
  endsOn: string | null;
  pausedUntil: string | null;
  createdAt: string;
};

export type SubscriptionAllocation = {
  totalAllocated: number;
  count: number;
  subscriptions: AllocatedSubscription[]; // newest first
};

export type Wallet = {
  balance: number;
  transactions: WalletTransaction[];
  savedCard: SavedCard | null;
  subscriptionAllocation?: SubscriptionAllocation;
};

const auth = (token: string) => ({ headers: { Authorization: `Bearer ${token}` } });

export const getWallet = async (token: string): Promise<Wallet> => {
  const res = await axios.get("/payment/wallet", auth(token));
  return res.data.data;
};

// checkoutUrl is null for saved card payments (no redirect)
export const rechargeWallet = async (
  token: string,
  amount: number,
  useSavedCard: boolean
): Promise<{ reference: string; checkoutUrl: string | null }> => {
  const res = await axios.post(
    "/payment/wallet/recharge",
    { amount, useSavedCard, returnPath: window.location.pathname },
    auth(token)
  );
  return res.data.data;
};

export const getPaymentStatus = async (token: string, reference: string) => {
  const res = await axios.get(`/payment/order-status/${reference}`, auth(token));
  return res.data as { isCompleted: boolean; newBalance?: number; sessionStatus?: string };
};