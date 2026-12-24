import React from "react";
import { FaWallet, FaChevronRight, FaTimes } from "react-icons/fa";
import {
  AllocatedSubscription,
  SubscriptionAllocation,
} from "@/services/wallet-service";

const money = (n: number) =>
  Math.abs(n).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

const ordinal = (d: number) => {
  if (d % 100 >= 11 && d % 100 <= 13) return "th";
  return (
    ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[d % 10] || "th"
  );
};

const FormattedDate = ({ ymd }: { ymd: string | null }) => {
  if (!ymd) return <>-</>;
  const [y, m, d] = ymd.split("-").map(Number);
  const month = new Date(y, m - 1, 1).toLocaleString("en-US", {
    month: "long",
  });
  return (
    <>
      {d}
      <sup>{ordinal(d)}</sup> {month} {y}
    </>
  );
};

const IconCircle = ({ className }: { className: string }) => (
  <span
    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-white ${className}`}
  >
    <FaWallet className="text-sm" />
  </span>
);

const StatusBadge = ({ sub }: { sub: AllocatedSubscription }) =>
  sub.status === "Paused" ? (
    <span className="whitespace-nowrap rounded-full bg-[#D8EEFF] px-3 py-0.5 text-[11px] font-medium text-[#0B3B66]">
      ● Paused
      {sub.pausedUntil && (
        <>
          {" "}
          until <FormattedDate ymd={sub.pausedUntil} />
        </>
      )}
    </span>
  ) : (
    <span className="rounded-full bg-[#BBF451] px-3 py-0.5 text-[11px] font-medium text-[#1E3A0B]">
      ● Active
    </span>
  );

const AllocatedFundsModal = ({
  allocation,
  onClose,
}: {
  allocation: SubscriptionAllocation;
  onClose: () => void;
}) => {
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/40 p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="allocated-funds-title"
    >
      <div
        className="flex max-h-[90vh] w-full max-w-[440px] flex-col rounded-2xl bg-white shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-[#E4E1F5] px-5 py-4">
          <h3
            id="allocated-funds-title"
            className="text-[17px] font-semibold text-[#111827]"
          >
            Allocated Subscription Funds
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-[#3F4553] text-white hover:bg-[#2A2F3A]"
          >
            <FaTimes className="text-xs" />
          </button>
        </div>

        <div className="space-y-3 overflow-y-auto px-5 py-4">
          <div className="flex items-center justify-between rounded-xl bg-[#FFF1EC] px-4 py-3">
            <span className="text-[15px] font-semibold text-[#111827]">
              Total Allocated
            </span>
            <span className="text-[15px] font-semibold text-[#FF6232]">
              Rs. {money(allocation.totalAllocated)}
            </span>
          </div>

          {allocation.subscriptions.map((sub) => (
            <div
              key={sub.subscriptionId}
              className="rounded-xl border border-[#E4E1F5] px-4 py-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[14px] font-semibold text-[#111827]">
                  {sub.packageName}
                </p>
                <StatusBadge sub={sub} />
              </div>
              <div className="mt-2 grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[12px] text-[#4B5160]">
                    Remaining Allocated Amount
                  </p>
                  <p className="text-[13px] font-semibold text-[#111827]">
                    Rs. {money(sub.remainingAmount)}
                  </p>
                </div>
                <div>
                  <p className="text-[12px] text-[#4B5160]">
                    Subscription Plan Ends On
                  </p>
                  <p className="text-[13px] font-semibold text-[#111827]">
                    <FormattedDate ymd={sub.endsOn} />
                  </p>
                </div>
              </div>
            </div>
          ))}

          <ul className="space-y-2 rounded-xl bg-[#F9F9FF] px-4 py-3 text-[12px] text-[#161C26]">
            {[
              "As you confirm each scheduled order, the order amount is deducted from your allocated funds.",
              "If an order is returned, a handling fee is deducted and the remaining amount for that order is returned to your allocated funds until the subscription ends.",
              "After each subscription's last delivery date, any remaining balance from unconfirmed, paused or returned orders is automatically released to your Ready-to-Use Wallet.",
            ].map((t) => (
              <li key={t} className="flex gap-2">
                <span className="mt-[5px] h-1.5 w-1.5 shrink-0 rounded-full bg-[#FF6232]" />
                {t}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};

const SubscriptionWalletSummary = ({
  balance,
  allocation,
  info,
}: {
  balance: number;
  allocation: SubscriptionAllocation;
  info?: React.ReactNode;
}) => {
  const [open, setOpen] = React.useState(false);
  const close = React.useCallback(() => setOpen(false), []);
  const isNegative = balance < 0;

  return (
    <>
      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
        {/* Ready to use */}
        <div
          className={`rounded-2xl px-4 py-4 ${isNegative ? "bg-[#FFF1F1]" : "bg-[#D5FDF0]"}`}
        >
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3">
              <IconCircle className="bg-[#111827]" />
              <p className="flex items-center gap-1 text-[15px] font-semibold text-[#111827]">
                Ready to Use Wallet {info}
              </p>
            </div>
            <span
              className={`whitespace-nowrap rounded-full border px-3 py-0.5 text-[11px] font-semibold ${
                isNegative
                  ? "border-[#FFD0D0] bg-[#FFE2E2] text-[#B91C1C]"
                  : "border-[#12806A] text-[#12806A]"
              }`}
            >
              ● {isNegative ? "Action Required" : "Active"}
            </span>
          </div>
          <p
            className={`mt-2 text-[22px] font-bold ${isNegative ? "text-[#E00000]" : "text-[#111827]"}`}
          >
            {isNegative ? "- " : ""}Rs. {money(balance)}
          </p>
          <p className="text-[11px] text-[#374151]">
            {isNegative
              ? "Clear the negative balance to place new orders."
              : "Available for instant checkout & à la carte orders"}
          </p>
        </div>

        {/* Allocated for subscriptions */}
        <div className="rounded-2xl bg-[#FFF5F2] px-4 py-4">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3">
              <IconCircle className="bg-[#FF6232]" />
              <p className="text-[14px] text-[#111827]">
                Allocated for Next Subscription Orders
              </p>
            </div>
            <span className="whitespace-nowrap rounded-full border border-[#FF6232] px-3 py-0.5 text-[11px] font-semibold text-[#FF6232]">
              ● Reserved
            </span>
          </div>
          <div className="mt-2 flex items-end justify-between gap-2">
            <div>
              <p className="text-[22px] font-bold text-[#111827]">
                Rs. {money(allocation.totalAllocated)}
              </p>
              <p className="text-[11px] text-[#374151]">
                Reserved across {allocation.count} subscription
                {allocation.count === 1 ? "" : "s"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setOpen(true)}
              className="flex cursor-pointer items-center gap-1 whitespace-nowrap rounded-full bg-[#111827] px-3 py-1.5 text-[11px] font-medium text-white hover:bg-black"
            >
              View Details <FaChevronRight className="text-[9px]" />
            </button>
          </div>
        </div>
      </div>

      {open && <AllocatedFundsModal allocation={allocation} onClose={close} />}
    </>
  );
};

export default SubscriptionWalletSummary;
