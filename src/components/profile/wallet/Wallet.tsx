import React from "react";
import { useDispatch, useSelector } from "react-redux";
import { FaWallet, FaInfoCircle } from "react-icons/fa";
import { RootState } from "@/store";
import { updateCreditBalance } from "@/store/slices/authSlice";
import { cardTitleClass } from "@/components/profile/personal-details/shared";
import {
  getWallet,
  rechargeWallet,
  getPaymentStatus,
  SavedCard,
  SubscriptionAllocation,
} from "@/services/wallet-service";
import SubscriptionWalletSummary from "./SubscriptionWalletSummary";

const PRESETS = [10000, 25000, 50000, 75000];
const MIN_RECHARGE = 100; // keep in sync with the backend
const MAX_RECHARGE = 1000000;

const money = (n: number) =>
  Math.abs(n).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

/* ───────── Card brand badges ───────── */
const Visa = () => (
  <span className="text-[18px] font-black italic text-[#1A36C9]">VISA</span>
);
const Mastercard = () => (
  <span className="inline-flex" aria-label="Mastercard">
    <span className="h-5 w-5 rounded-full bg-[#EB001B]" />
    <span className="-ml-2 h-5 w-5 rounded-full bg-[#F79E1B] opacity-90" />
  </span>
);
const Amex = () => (
  <span className="rounded bg-[#1F72CF] px-1 py-1 text-[9px] font-bold text-white">
    AMEX
  </span>
);

const SchemeLogo = ({ scheme }: { scheme: string }) => {
  const s = (scheme || "").toLowerCase();
  if (s.includes("visa")) return <Visa />;
  if (s.includes("master")) return <Mastercard />;
  if (s.includes("amex") || s.includes("american")) return <Amex />;
  return <span className="text-xs font-bold uppercase">{scheme}</span>;
};

/* ───────── Payment method row ───────── */
const Method = ({
  checked,
  onSelect,
  title,
  subtitle,
  left,
  right,
}: {
  checked: boolean;
  onSelect: () => void;
  title: string;
  subtitle: string;
  left?: React.ReactNode;
  right?: React.ReactNode;
}) => (
  <label
    className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-3 ${
      checked ? "border-[#FF6232] bg-[#FFF8F6]" : "border-[#E4E1F5] bg-white"
    }`}
  >
    <input
      type="radio"
      name="method"
      checked={checked}
      onChange={onSelect}
      className="accent-[#FF6232]"
    />
    {left}
    <span className="min-w-0 flex-1">
      <span className="block text-[13px] font-semibold text-[#111827]">
        {title}
      </span>
      <span className="block text-[11px] text-[#6B7280]">{subtitle}</span>
    </span>
    {right}
  </label>
);

const InfoTooltip = () => {
  const [open, setOpen] = React.useState(false);
  return (
    <span
      className="relative inline-flex"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        onBlur={() => setOpen(false)}
        aria-label="What is Polygon Wallet?"
        className="cursor-pointer"
      >
        <FaInfoCircle className="text-[11px] text-[#111827]" />
      </button>
      {open && (
        <span className="absolute left-0 top-full z-50 w-[260px] pt-2 -translate-x-1/3 text-left">
          <span className="block rounded-2xl border border-[#ECEAF5] bg-white p-4 text-[12px] text-[#4B5160] shadow-lg">
            <b className="mb-2 block text-[14px] text-[#1B1D21]">
              What is Polygon Wallet?
            </b>
            <span className="mb-1 block">
              It keeps track of your return related balance.
            </span>
            <span className="mb-1 block">
              A negative balance must be paid before your next order (handling
              or delivery fees).
            </span>
            <span className="block">
              A positive balance is credit you can spend like money.
            </span>
          </span>
        </span>
      )}
    </span>
  );
};

const Wallet = () => {
  const dispatch = useDispatch();
  const token = useSelector((state: RootState) => state.auth.token);

  const [balance, setBalance] = React.useState(0);
  const [savedCard, setSavedCard] = React.useState<SavedCard | null>(null);
  const [allocation, setAllocation] =
    React.useState<SubscriptionAllocation | null>(null);
  const [preset, setPreset] = React.useState<number | "due">(PRESETS[0]);
  const [isCustom, setIsCustom] = React.useState(false);
  const [custom, setCustom] = React.useState("");
  const [method, setMethod] = React.useState<"saved" | "gateway">("gateway");
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [notice, setNotice] = React.useState("");

  const isNegative = balance < 0;
  const due = isNegative ? Math.abs(balance) : 0;
  const amount = isCustom
    ? Number(custom) || 0
    : preset === "due"
      ? due
      : preset;
  const min = isNegative ? due : MIN_RECHARGE;
  const max = Math.max(MAX_RECHARGE, due);
  const valid = amount >= min && amount <= max;

  const load = React.useCallback(async () => {
    if (!token) return;
    const w = await getWallet(token);
    setBalance(w.balance);
    setSavedCard(w.savedCard);
    setAllocation(w.subscriptionAllocation ?? null);
    setMethod(w.savedCard ? "saved" : "gateway");
    setPreset(w.balance < 0 ? "due" : PRESETS[0]);
    // Cart / checkout read auth.cart.creditBalance
    dispatch(updateCreditBalance(w.balance));
  }, [token, dispatch]);

  // Webhook may take a moment; the status endpoint also settles as a fallback
  const confirmPayment = React.useCallback(
    async (reference: string) => {
      if (!token) return;
      for (let i = 0; i < 8; i++) {
        const s = await getPaymentStatus(token, reference);
        if (s.isCompleted)
          return setNotice("Payment successful. Your wallet is updated.");
        if (s.sessionStatus === "FAILED" || s.sessionStatus === "EXPIRED") {
          return setError("Your payment was not completed. Please try again.");
        }
        await new Promise((r) => setTimeout(r, 2000));
      }
      setNotice(
        "Your payment is still processing. Check your balance again shortly before retrying.",
      );
    },
    [token],
  );

  React.useEffect(() => {
    // Back from the gateway with the browser back button: reset the stuck state
    const onPageShow = (e: PageTransitionEvent) =>
      e.persisted && setBusy(false);
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  React.useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }
    (async () => {
      const params = new URLSearchParams(window.location.search);
      const returning = params.get("wallet") === "return";
      const reference = params.get("reference");
      try {
        if (returning && reference) await confirmPayment(reference);
        await load();
      } catch {
        setError("Could not load your wallet.");
      } finally {
        if (returning)
          window.history.replaceState({}, "", window.location.pathname);
        setLoading(false);
      }
    })();
  }, [token, load, confirmPayment]);

  const handlePay = async () => {
    if (!token || !valid) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const res = await rechargeWallet(token, amount, method === "saved");
      if (res.checkoutUrl) {
        window.location.href = res.checkoutUrl;
        return; // stay busy while redirecting
      }
      await confirmPayment(res.reference);
      await load();
      setIsCustom(false);
      setCustom("");
    } catch (e: any) {
      setError(e?.response?.data?.message || "Could not complete the payment.");
    }
    setBusy(false);
  };

  const header = (
    <h2 className={`${cardTitleClass} border-b border-[#E4E1F5] pb-4`}>
      Polygon Wallet
    </h2>
  );

  if (loading) {
    return (
      <div className="w-full bg-white p-4 sm:p-6">
        {header}
        <p className="py-12 text-center text-[#4B5563]">Loading...</p>
      </div>
    );
  }

  const chips: (number | "due")[] = isNegative ? ["due", ...PRESETS] : PRESETS;
  const amountLabel = valid ? ` (Rs. ${money(amount)})` : "";
  const hasSubscriptions = !!allocation && allocation.count > 0;

  return (
    <div className="w-full bg-white p-4 sm:p-6">
      {header}

      {/* Balance */}
      {hasSubscriptions ? (
        <SubscriptionWalletSummary
          balance={balance}
          allocation={allocation!}
          info={<InfoTooltip />}
        />
      ) : (
        <div
          className={`mt-4 flex flex-col gap-3 rounded-2xl px-4 py-4 sm:flex-row sm:items-center sm:justify-between ${
            isNegative
              ? "bg-[#FFF1F1]"
              : balance > 0
                ? "bg-[#D5FDF0]"
                : "bg-[#FAF9FF]"
          }`}
        >
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-full bg-[#111827] text-white">
              <FaWallet className="text-sm" />
            </span>
            <div>
              <p className="flex items-center gap-1 text-[12px] text-[#374151]">
                My Polygon Wallet <InfoTooltip />
              </p>
              <p
                className={`text-[22px] font-bold ${isNegative ? "text-[#E00000]" : "text-[#111827]"}`}
              >
                {isNegative ? "- " : ""}Rs. {money(balance)}
              </p>
            </div>
          </div>

          {balance !== 0 && (
            <div className="sm:text-right">
              <span
                className={`inline-block rounded-full border px-3 py-0.5 text-[11px] font-semibold ${
                  isNegative
                    ? "border-[#FFD0D0] bg-[#FFE2E2] text-[#B91C1C]"
                    : "border-[#12806A] text-[#12806A]"
                }`}
              >
                ● {isNegative ? "Action Required" : "Active"}
              </span>
              <p className="mt-1 max-w-[380px] text-[11px] text-[#374151]">
                {isNegative
                  ? "You won’t be able to place a new order until the negative balance is cleared. This balance occurred due to a previous return order. Once the outstanding amount is paid, you’ll be able to place orders again."
                  : "Available for instant checkout & subscriptions"}
              </p>
            </div>
          )}
        </div>
      )}

      {error && (
        <p className="mt-3 rounded-xl bg-red-50 px-4 py-2.5 text-sm text-red-600">
          {error}
        </p>
      )}
      {notice && (
        <p className="mt-3 rounded-xl bg-[#FAF9FF] px-4 py-2.5 text-sm text-[#374151]">
          {notice}
        </p>
      )}

      <div
        className={
          hasSubscriptions
            ? "mt-5 rounded-2xl border border-[#E4E1F5] p-3 sm:p-4"
            : ""
        }
      >
        {/* Amount */}
        {hasSubscriptions ? (
          <div>
            <h3 className="text-[15px] font-semibold text-[#111827]">
              Recharge My Ready-to-Use Wallet
            </h3>
            <p className="mt-1 text-[14px] text-[#4B5160]">
              Current Balance :{" "}
              <span
                className={`font-semibold ${isNegative ? "text-[#E00000]" : "text-[#12806A]"}`}
              >
                {isNegative ? "- " : ""}Rs. {money(balance)}
              </span>
            </p>
          </div>
        ) : (
          <h3 className="mt-5 border-t border-[#E4E1F5] pt-4 text-[15px] font-semibold text-[#111827]">
            Recharge My Wallet
          </h3>
        )}

        {!isCustom && (
          <div className="mt-3 flex flex-wrap gap-2">
            {chips.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setPreset(c)}
                aria-pressed={preset === c}
                className={`min-w-[130px] flex-1 cursor-pointer rounded-full border px-3 py-2 text-[12px] font-semibold ${
                  preset === c
                    ? "border-[#FF6232] text-[#FF6232]"
                    : "border-[#E4E1F5] text-[#4B5160]"
                }`}
              >
                {c === "due"
                  ? `Due (Rs. ${money(due)})`
                  : `+ Rs. ${c.toLocaleString("en-US")}`}
              </button>
            ))}
          </div>
        )}

        <label className="mt-3 flex cursor-pointer items-center gap-2 text-[12px] text-[#111827]">
          <input
            type="checkbox"
            checked={isCustom}
            onChange={(e) => setIsCustom(e.target.checked)}
            className="accent-black"
          />
          Or enter custom amount (Rs.)
        </label>

        {isCustom && (
          <>
            <input
              type="text"
              inputMode="decimal"
              placeholder="0.00"
              value={custom}
              onChange={(e) =>
                /^\d*\.?\d{0,2}$/.test(e.target.value) &&
                setCustom(e.target.value)
              }
              className="mt-2 w-full rounded-full border border-[#E4E1F5] bg-[#FAF9FF] px-4 py-2 text-[13px] font-semibold outline-none focus:border-[#FF6232]"
            />
            {custom && !valid && (
              <p className="mt-1 text-[11px] text-red-600">
                Enter an amount between Rs. {money(min)} and Rs. {money(max)}.
              </p>
            )}
          </>
        )}

        {/* Payment method */}
        <div className="mt-4 space-y-2">
          {savedCard && (
            <Method
              checked={method === "saved"}
              onSelect={() => setMethod("saved")}
              title={`Saved Card — ending in ${savedCard.last4}`}
              subtitle="Default payment method"
              left={<SchemeLogo scheme={savedCard.scheme} />}
              right={
                method !== "saved" && (
                  <span className="text-[11px] text-[#4B5160]">Select</span>
                )
              }
            />
          )}
          <Method
            checked={method === "gateway"}
            onSelect={() => setMethod("gateway")}
            title="Pay via Payment Gateway (PGI)"
            subtitle="Pay securely via IPG Gateway with Visa, Mastercard, or Amex"
            right={
              <span className="hidden items-center gap-3 sm:flex">
                <Visa />
                <Mastercard />
                <Amex />
              </span>
            }
          />
        </div>

        <button
          type="button"
          onClick={handlePay}
          disabled={busy || !valid}
          className="mt-4 w-full cursor-pointer rounded-full bg-[#FF6232] py-3 text-[13px] font-semibold text-white hover:bg-[#E8561F] disabled:cursor-not-allowed disabled:bg-[#E5E7EB] disabled:text-[#9CA3AF]"
        >
          {busy
            ? "Processing payment..."
            : method === "saved"
              ? `Make Payment Now${amountLabel}`
              : `Proceed to Payment Gateway${amountLabel}`}
        </button>
      </div>
    </div>
  );
};

export default Wallet;
