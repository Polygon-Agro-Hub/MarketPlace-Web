"use client";

import { createPortal } from "react-dom";

type GuestLoginPopupProps = {
  isOpen: boolean;
  onClose: () => void;
  onLogin: () => void;
  onRegister: () => void;
};

const GuestLoginPopup = ({
  isOpen,
  onClose,
  onLogin,
  onRegister,
}: GuestLoginPopupProps) => {
  if (!isOpen || typeof document === "undefined") return null;

  return createPortal(
    <div className="fixed top-0 left-0 w-full h-full bg-black/50 flex items-center justify-center z-[9999]">
      <div className="bg-white rounded-lg p-8 max-w-md w-full mx-4 relative">
        <button
          type="button"
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 cursor-pointer"
          aria-label="Close login prompt"
        >
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M6 18L18 6M6 6l12 12"
            />
          </svg>
        </button>
        <div className="text-center mb-6">
          <h2 className="text-xl font-bold text-[#000000] mb-4">
            Welcome, Guest! <span className="text-3xl">👋</span>
          </h2>
          <p className="text-[#8492A3] text-base leading-relaxed">
            We&apos;re excited to have you here!
            <br />
            To unlock the best experience,
            <br />
            please log in or create a new account.
          </p>
        </div>
        <div className="flex justify-center space-x-4">
          <button
            type="button"
            onClick={onRegister}
            className="py-3 px-6 max-w-32 flex-1 rounded-2xl bg-[#EDE1FF] text-[#3E206D] text-sm sm:text-base font-semibold hover:bg-[#DCC7FF] transition-colors cursor-pointer"
          >
            Register
          </button>
          <button
            type="button"
            onClick={onLogin}
            className="py-3 px-6 max-w-32 flex-1 rounded-2xl bg-[#3E206D] text-white font-semibold hover:bg-[#2D1A4F] text-sm sm:text-base transition-colors cursor-pointer"
          >
            Login
          </button>
        </div>
      </div>
    </div>,
    document.body,
  );
};

export default GuestLoginPopup;
