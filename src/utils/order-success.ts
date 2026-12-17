// Gate for the order success page.
//
// Whoever places an order calls markOrderSuccess() right before navigating to
// SUCCESS_ROUTE. The success page only shows while that mark is fresh, and
// consumes it when the user leaves. Reaching the page any other way (Back
// button, typed URL) finds no mark, so it redirects to order history at once.
//
// The mark also records HOW the order was placed:
//   "payment" - paid through the gateway (hosted checkout or saved card)
//   "order"   - placed without a gateway payment (cash, full credit, pay later)

const KEY = "orderSuccessPending";
const TTL_MS = 15_000;

export const SUCCESS_ROUTE = "/payment/success";

export type OrderSuccessKind = "payment" | "order";

type OrderSuccessMark = { kind: OrderSuccessKind; markedAt: number };

export const markOrderSuccess = (kind: OrderSuccessKind = "payment"): void => {
  try {
    sessionStorage.setItem(KEY, `${kind}:${Date.now()}`);
  } catch {
    // storage unavailable: the success page will simply redirect to history
  }
};

// Reads the mark. Accepts the old format (a bare timestamp) as "payment".
const readMark = (): OrderSuccessMark | null => {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;

    const [first, second] = raw.split(":");
    const kind: OrderSuccessKind = first === "order" ? "order" : "payment";
    const markedAt = Number(second ?? first);

    return Number.isFinite(markedAt) ? { kind, markedAt } : null;
  } catch {
    return null;
  }
};

export const hasPendingOrderSuccess = (): boolean => {
  const mark = readMark();
  return !!mark && Date.now() - mark.markedAt < TTL_MS;
};

// Which message the success page should show. Call it while the mark exists
// (before consumeOrderSuccess). Falls back to "payment" if there is no mark.
export const getOrderSuccessKind = (): OrderSuccessKind =>
  readMark()?.kind ?? "payment";

export const consumeOrderSuccess = (): void => {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // ignore
  }
};