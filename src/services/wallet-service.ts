import axios from "@/lib/axios";

export type WalletTransaction = {
  id: number;
  reference: string;
  type: string;
  status: "PENDING" | "SUCCEEDED" | "FAILED" | "EXPIRED";
  amount: number;
  createdAt: string;
};

export type Wallet = { balance: number; transactions: WalletTransaction[] };

const auth = (token: string) => ({ headers: { Authorization: `Bearer ${token}` } });

export const getWallet = async (token: string): Promise<Wallet> => {
  const res = await axios.get("/payment/wallet", auth(token));
  return res.data.data;111
};

// Returns the Payments.lk hosted checkout URL
export const startClearNegativeBalance = async (token: string): Promise<string> => {
  const res = await axios.post(
    "/payment/wallet/clear",
    { returnPath: window.location.pathname },
    auth(token)
  );
  return res.data.data.checkoutUrl;
};

export const getPaymentStatus = async (token: string, reference: string) => {
  const res = await axios.get(`/payment/order-status/${reference}`, auth(token));
  return res.data as { isCompleted: boolean; newBalance?: number; sessionStatus?: string };
};