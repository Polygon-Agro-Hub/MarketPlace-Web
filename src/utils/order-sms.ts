// utils/order-sms.ts
import { parseDateStr, formatOrderDate } from "@/utils/schedule";

// ASSUMPTION (confirm with your team): Processing Date = delivery date - (base gap + 1).
// Retail    : base gap 2 -> Processing Date = delivery date - 3
// Wholesale : base gap 1 -> Processing Date = delivery date - 2
// "Base gap" is the before-cutoff gap, so the offset does not change after 6 PM
// (same behaviour as the old constant). Change the two constants below if this differs.
export const PROCESSING_OFFSET_DAYS = 3; // Retail / default
export const WHOLESALE_PROCESSING_OFFSET_DAYS = 2; // Wholesale (1 day less)

export const isWholesaleBuyer = (buyerType?: string | null): boolean =>
  String(buyerType ?? "").trim().toLowerCase() === "wholesale";

export const getProcessingOffsetDays = (buyerType?: string | null): number =>
  isWholesaleBuyer(buyerType)
    ? WHOLESALE_PROCESSING_OFFSET_DAYS
    : PROCESSING_OFFSET_DAYS;

export type PayMode = "cash" | "card" | "credit"; // cash = Cash or Cash+Credit, card = Card or Card+Credit, credit = Full Credit
export type ConfirmationPaymentType =
  | "COD"
  | "COP"
  | "CASH_CREDIT"
  | "CARD"
  | "CARD_CREDIT"
  | "FULLY_CREDIT"
  | "PREPAID";

export interface OrderSmsContext {
  scheduleType: string;            // only "One Time" is covered by the flowchart
  deliveryDate: string | null;     // "YYYY-MM-DD" chosen by the customer
  earliestDate: string | null;     // "YYYY-MM-DD" EPSD from getCheckoutScheduleInfo
  isReviewPackage: boolean;        // pre-made package(s) + "Review before delivery"
  payMode: PayMode;
  invNo?: string | number | null;  // needed for "confirmed" messages
  buyerType?: string | null;       // from auth slice: state.auth.user?.buyerType
}

const shift = (dateStr: string, days: number): Date => {
  const d = parseDateStr(dateStr);
  d.setDate(d.getDate() + days);
  return d;
};

const requestIntro = (date: Date): string =>
  `Dear Customer, You'll receive an order confirmation request via the Polygon Platform by 8:00 AM on ${formatOrderDate(date)}.`;

// Review Before Delivery uses "review request" wording
const reviewRequestIntro = (date: Date): string =>
  `Dear Customer, You'll receive an order review request via the Polygon Platform by 8:00 AM on ${formatOrderDate(date)}.`;

// "Order confirmed" SMS. Also use this after payment succeeds / the customer accepts.
export const buildConfirmedSms = (invNo: string | number): string =>
  `Dear Customer, your order : ${invNo} is confirmed. Thank you for ordering with Polygon!`;

export interface OrderConfirmationSmsContext {
  paymentType: ConfirmationPaymentType;
  invNo?: string | number | null;
  paymentCompleted?: boolean;
}

// Cash/credit orders are confirmed immediately. Card orders are confirmed
// only after the payment gateway reports a successful payment.
export const buildOrderConfirmationSms = (
  ctx: OrderConfirmationSmsContext,
): string | null => {
  if (!ctx.invNo) return null;

  const isCardPayment =
    ctx.paymentType === "CARD" || ctx.paymentType === "CARD_CREDIT";
  if (isCardPayment && !ctx.paymentCompleted) return null;

  return buildConfirmedSms(ctx.invNo);
};

export const splitSmsPhone = (
  phone: string | null | undefined,
): { code: string; number: string } | null => {
  const value = (phone ?? "").replace(/[^\d+]/g, "");
  if (!value) return null;

  if (value.startsWith("+94")) {
    return { code: "+94", number: value.slice(3).replace(/^0/, "") };
  }
  if (value.startsWith("94")) {
    return { code: "+94", number: value.slice(2).replace(/^0/, "") };
  }
  return { code: "+94", number: value.replace(/^0/, "") };
};

// Package subscription: the whole plan is paid up front (wallet / card), so the
// first order is either confirmed now (delivery date = EPSD, isConfirmed = 1)
// or the customer gets the usual confirmation request on the Processing Date.
export interface SubscriptionSmsContext {
  firstOrderDate: string | null;   // "YYYY-MM-DD" first delivery of the plan
  isConfirmed: boolean;            // processorders.isConfirmed returned by the API
  invNo?: string | number | null;
  buyerType?: string | null;
}

export const buildSubscriptionPlacedSms = (ctx: SubscriptionSmsContext): string | null => {
  if (ctx.isConfirmed) return ctx.invNo ? buildConfirmedSms(ctx.invNo) : null;
  if (!ctx.firstOrderDate) return null;
  const requestDate = shift(ctx.firstOrderDate, -getProcessingOffsetDays(ctx.buyerType));
  return `${requestIntro(requestDate)} Please confirm your order by 6:00 PM or it will be cancelled.`;
};

// SMS to send right after the order is placed.
// Returns null when no SMS should be sent at this moment.
export const buildOrderPlacedSms = (ctx: OrderSmsContext): string | null => {
  if (!ctx.deliveryDate) return null;

  const processingOffsetDays = getProcessingOffsetDays(ctx.buyerType);

  // Pre-made package + Review Before Delivery -> request goes out on Processing Date + 1
  if (ctx.isReviewPackage) {
    const requestDate = shift(ctx.deliveryDate, -processingOffsetDays + 1);
    return `${reviewRequestIntro(requestDate)} Please review and accept your order by 6:00 PM or it will be canceled.`;
  }

  // A la carte, or package + Finalize Immediately
  if (!ctx.earliestDate) return null; // can't tell EPSD, so don't guess

  // Delivery date = EPSD
  if (ctx.deliveryDate <= ctx.earliestDate) {
    if (ctx.payMode === "card") return null; // "confirmed" SMS is sent after the card payment succeeds
    if (!ctx.invNo) return null;
    return buildConfirmedSms(ctx.invNo);
  }

  // Delivery date after EPSD -> request goes out on Processing Date
  const requestDate = shift(ctx.deliveryDate, -processingOffsetDays);
  if (ctx.payMode === "card") {
    return `${requestIntro(requestDate)} Please pay by 6:00 PM to confirm your order, or it will be cancelled.`;
  }
  // cash / cash+credit / full credit
  return `${requestIntro(requestDate)} Please confirm your order by 6:00 PM or it will be cancelled.`;
};