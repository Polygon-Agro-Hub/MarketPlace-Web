// hooks/useCoupons.ts
import { useState } from "react";
import { validateCoupons, AppliedCoupon } from "@/services/cart-service";

const MAX_COUPONS = 5;

export const isFreeDeliveryType = (type: string) =>
  type === "Free Delivery" || type === "Free Delivary";

export function useCoupons(token: string | null, deliveryMethod: string) {
  const [applied, setApplied] = useState<AppliedCoupon[]>([]);
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const canAddMore =
    applied.length === 0 || (applied[0].category === "Selling" && applied.length < MAX_COUPONS);

  // The server re-checks the whole list and returns every discount
  const validate = async (codes: string[]) => {
    setLoading(true);
    setError("");
    try {
      if (!token) throw new Error("Please log in to apply coupon");
      const res = await validateCoupons(codes, token, deliveryMethod);
      if (!res.status) throw new Error(res.message);
      setApplied(res.coupons);
      setCode("");
      return true;
    } catch (e: any) {
      setError(e?.message || "Failed to apply coupon");
      return false;
    } finally {
      setLoading(false);
    }
  };

  const apply = async (override?: string) => {
    const next = (override ?? code).trim().toUpperCase();
    if (!next || loading) return;
    if (applied.some((c) => c.code === next)) return setError("This code is already applied.");
    await validate([...applied.map((c) => c.code), next]);
  };

  const reset = () => {
    setApplied([]);
    setCode("");
    setError("");
  };

  const remove = async (removed: string) => {
    const rest = applied.filter((c) => c.code !== removed);
    // keep a paid voucher first; without one only a single code may stay
    rest.sort((a, b) => Number(b.category === "Selling") - Number(a.category === "Selling"));
    const keep = rest[0]?.category === "Selling" ? rest : rest.slice(0, 1);
    if (!keep.length) return reset();
    if (!(await validate(keep.map((c) => c.code)))) setApplied([]);
  };

  return {
    applied,
    code,
    setCode: (v: string) => {
      setCode(v.toUpperCase());
      setError("");
    },
    error,
    loading,
    canAddMore,
    apply,
    remove,
    reset,
    totalDiscount: applied.reduce((sum, c) => sum + c.discount, 0),
    freeDelivery: applied.some((c) => isFreeDeliveryType(c.type)),
  };
}