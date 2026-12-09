import React from "react";
import { useDispatch, useSelector } from "react-redux";
import { FaWallet, FaInfoCircle } from "react-icons/fa";
import { RootState } from "@/store";
import { updateCreditBalance } from "@/store/slices/authSlice";
import { cardTitleClass } from "@/components/profile/personal-details/shared";
import { getWallet, startClearNegativeBalance, getPaymentStatus } from "@/services/wallet-service";
import ClearBalanceView from "./ClearBalanceView";

const fmt = (n: number) =>
  `Rs. ${Math.abs(n).toLocaleString("en-LK", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const Wallet = () => {
  const dispatch = useDispatch();
  const token = useSelector((state: RootState) => state.auth.token);

  const [balance, setBalance] = React.useState(0);
  const [loading, setLoading] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState("");
  const [view, setView] = React.useState<"summary" | "clear">("summary");
  const [verifying, setVerifying] = React.useState(false);

  const isNegative = balance < 0;

  React.useEffect(() => {
    // Back from the gateway via the browser back button: reset the stuck state
    const onPageShow = (e: PageTransitionEvent) => e.persisted && setBusy(false);
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  React.useEffect(() => {
    if (!token) {
      setLoading(false);
      return;
    }

    const load = async () => {
      const params = new URLSearchParams(window.location.search);
      const returning = params.get("wallet") === "return";
      const reference = params.get("reference");

      try {
        if (returning && reference) {
          setVerifying(true);
          // Webhook may take a moment; the status endpoint also settles it as a fallback
          for (let i = 0; i < 8; i++) {
            const s = await getPaymentStatus(token, reference);
            if (s.isCompleted) break;
            if (s.sessionStatus === "FAILED" || s.sessionStatus === "EXPIRED") {
              setError("Your payment was not completed. Please try again.");
              break;
            }
            await new Promise((r) => setTimeout(r, 2000));
          }
        }
        const w = await getWallet(token);
        setBalance(w.balance);
        // Cart / checkout read auth.cart.creditBalance, so keep Redux in sync
        dispatch(updateCreditBalance(w.balance));
      } catch {
        setError("Could not load your wallet.");
      } finally {
        if (returning) window.history.replaceState({}, "", window.location.pathname);
        setVerifying(false);
        setLoading(false);
      }
    };

    load();
  }, [token, dispatch]);

  const handlePay = async () => {
    if (!token) return;
    setBusy(true);
    setError("");
    try {
      window.location.href = await startClearNegativeBalance(token);
    } catch (e: any) {
      setError(e?.response?.data?.message || "Could not start payment.");
      setBusy(false);
    }
  };

  const Header = (
    <h2 className={`${cardTitleClass} border-b border-[#E4E1F5] pb-4`}>Polygon Wallet</h2>
  );

  const ErrorBox = error && (
    <p className="text-sm text-red-600 mt-3 rounded-xl border border-red-100 bg-red-50 px-4 py-2.5">{error}</p>
  );

  if (loading || verifying) {
    return (
      <div className="w-full bg-white p-4 sm:p-6">
        {Header}
        <p className="text-center text-[#4B5563] py-12">
          {verifying ? "Confirming your payment..." : "Loading..."}
        </p>
      </div>
    );
  }

  /* ───────── Negative: phase 2 (clear balance) ───────── */
  if (isNegative && view === "clear") {
    return (
      <div className="w-full bg-white p-4 sm:p-6">
        {Header}
        {ErrorBox}
        <ClearBalanceView
          balance={balance}
          busy={busy}
          onPay={handlePay}
          onBack={() => setView("summary")}
        />
      </div>
    );
  }

  /* ───────── Phase 1: summary card (positive / zero / negative) ───────── */
  const cardBg = isNegative ? "bg-[#FFE9E5]" : balance > 0 ? "bg-[#D9FDEE]" : "bg-[#FAF9FF]";

  return (
    <div className="w-full bg-white p-4 sm:p-6">
      {Header}
      {ErrorBox}
      <div className={`mt-4 rounded-2xl px-4 py-5 text-center ${cardBg}`}>
        <span className="mx-auto w-[26px] h-[26px] rounded-full bg-[#111827] text-white flex items-center justify-center text-[11px]">
          <FaWallet />
        </span>
        <p className="mt-2 text-[12px] text-[#374151] inline-flex items-center gap-1">
          My Polygon Wallet
          <FaInfoCircle
            className="text-[#111827] text-[11px]"
            title="Your Polygon Wallet balance can be used at checkout."
          />
        </p>
        <p className={`text-[22px] font-bold ${isNegative ? "text-[#B91C1C]" : "text-[#111827]"}`}>
          {isNegative ? "– " : ""}
          {fmt(balance)}
        </p>

        {isNegative && (
          <>
            <p className="text-[10px] text-[#6B7280] max-w-[480px] mx-auto mt-2">
              You won&apos;t be able to place a new order until the negative balance is cleared. This balance
              occurred due to a previous return order. Once the outstanding amount is paid, you&apos;ll be able
              to place orders again. Thank you for your understanding!
            </p>
            <button
              type="button"
              onClick={() => setView("clear")}
              className="mt-3 rounded-full bg-[#B91C1C] hover:bg-[#991B1B] text-white text-[12px] font-semibold px-10 py-2.5 cursor-pointer transition-colors"
            >
              Clear the negative balance
            </button>
          </>
        )}
      </div>
    </div>
  );
};

export default Wallet;