import React from "react";
import Image from "next/image";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCartShopping,
  faReceipt,
  faMedal,
  faArrowRight,
  faAngleLeft,
} from "@fortawesome/free-solid-svg-icons";
// Adjust these three paths to where you place this file
import visaLogo from "../../../../public/icons/Visa-Logo.png";
import mastercardLogo from "../../../../public/icons/Master-Card.png";
import masterCardText from "../../../../public/icons/MasterCardText.png";

interface Props {
  balance: number; // negative number
  busy: boolean;
  onPay: () => void;
  onBack: () => void;
}

const benefits = [
  { icon: faCartShopping, title: "Shop without limits", text: "Clear your balance to add items to your cart." },
  { icon: faReceipt, title: "Smooth Checkout", text: "Enjoy a hassle-free checkout experience." },
  { icon: faMedal, title: "Better Experience", text: "Keep your account in good standing and get the best service." },
];

const ClearBalanceView: React.FC<Props> = ({ balance, busy, onPay, onBack }) => {
  const amount = Math.abs(balance).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <div>
      <button
        type="button"
        onClick={onBack}
        className="flex items-center gap-1.5 text-[13px] underline text-[#111827] mt-4 cursor-pointer"
      >
        <FontAwesomeIcon icon={faAngleLeft} className="w-3 h-3" /> Go Back
      </button>

      <div className="flex flex-col items-center pt-6 pb-8">
        <h3 className="text-base sm:text-xl font-semibold text-gray-800 mb-2 sm:mb-3 text-center">
          You have a <span style={{ color: "#D40000" }}>negative Polygon Wallet</span>
        </h3>
        <p className="text-2xl sm:text-3xl font-bold mb-3 sm:mb-4" style={{ color: "#D40000" }}>
          - Rs. {amount}
        </p>
        <p className="text-sm text-[#5B5B5B] text-center max-w-3xl leading-relaxed">
          This amount is due to order return adjustments, handling fee and delivery charges, and
          increased delivery costs. Please clear your balance to continue shopping.
        </p>
      </div>

      {/* Why clear your balance */}
      <div
        className="w-full rounded-2xl px-4 sm:px-8 py-6 border border-[#FFC8C8] mb-5"
        style={{ backgroundColor: "#FFF1F1" }}
      >
        <h4 className="text-base font-semibold text-center mb-6" style={{ color: "#D40000" }}>
          Why clear your balance?
        </h4>
        <div className="flex flex-col sm:flex-row sm:items-stretch">
          {benefits.map((b, i) => (
            <React.Fragment key={b.title}>
              {i > 0 && (
                <>
                  <div
                    className="hidden sm:block w-px self-stretch mx-1 shrink-0"
                    style={{ backgroundColor: "#D02124" }}
                  />
                  <div className="sm:hidden h-px" style={{ backgroundColor: "#fca5a5" }} />
                </>
              )}
              <div className="flex-1 flex flex-row items-center gap-3 py-3 sm:py-0 sm:px-4">
                <div className="w-11 h-11 rounded-full flex items-center justify-center shrink-0 bg-white border border-[#E08888]">
                  <FontAwesomeIcon icon={b.icon} style={{ color: "#FF0000", fontSize: 18 }} />
                </div>
                <div className="text-left">
                  <p className="text-sm font-semibold text-gray-700 mb-0.5">{b.title}</p>
                  <p className="text-xs text-gray-500 leading-relaxed">{b.text}</p>
                </div>
              </div>
            </React.Fragment>
          ))}
        </div>
      </div>

      {/* Pay now */}
      <div className="w-full rounded-2xl border border-[#E4E1F5] px-4 sm:px-8 py-6 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="text-center md:text-left">
          <p className="text-black font-semibold text-base mb-1">Pay now to start your next order</p>
          <p className="font-medium text-[#323232] text-xs">
            Clear your negative Polygon Wallet balance securely using your Visa, Mastercard, or
            American Express card.
          </p>
        </div>

        <div className="flex flex-col items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onPay}
            disabled={busy}
            className="inline-flex items-center justify-center gap-2 rounded-full bg-[#FF6232] hover:bg-[#E8561F] text-white text-sm font-medium px-8 py-3 w-full md:w-auto cursor-pointer transition-colors disabled:opacity-70 disabled:cursor-not-allowed"
            style={{ boxShadow: "0px 2px 5px 0px rgba(0, 0, 0, 0.1)" }}
          >
            {busy ? (
              "Redirecting to payment..."
            ) : (
              <>
                Pay Now with Card <FontAwesomeIcon icon={faArrowRight} className="w-3 h-3" />
              </>
            )}
          </button>

          <div className="flex items-center gap-2">
            <div style={{ background: "#424241", borderRadius: 6, padding: "10px 13px" }}>
              <Image src={visaLogo} alt="Visa logo" width={26} height={26} />
            </div>
            <div
              style={{
                background: "#424241",
                borderRadius: 6,
                padding: "4px 6px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 2,
              }}
            >
              <Image src={mastercardLogo} alt="Mastercard logo" width={20} height={20} />
              <Image src={masterCardText} alt="Mastercard text" width={43} height={43} />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ClearBalanceView;