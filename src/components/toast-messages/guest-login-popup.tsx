"use client";

import { createPortal } from "react-dom";
import { useState } from "react";
import { X } from "lucide-react";
import MainLoginComponent from "@/components/main-login-component/MainLoginComponent";

type GuestLoginPopupProps = {
  isOpen: boolean;
  onClose: () => void;
};

const GuestLoginPopup = ({ isOpen, onClose }: GuestLoginPopupProps) => {
  const [isAuthModalOpen, setIsAuthModalOpen] = useState(false);
  const [authTab, setAuthTab] = useState<"login" | "signup">("login");

  const openAuthModal = (tab: "login" | "signup") => {
    setAuthTab(tab);
    setIsAuthModalOpen(true);
    onClose();
  };

  if (typeof document === "undefined") return null;

  return (
    <>
      {isOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 px-3 py-6"
            onClick={onClose}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="guest-login-title"
              className="relative w-fit max-w-full rounded-[18px] bg-white px-14 pb-7 pt-7 text-center sm:rounded-[22px] sm:px-[72px] sm:pb-8 sm:pt-8"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                onClick={onClose}
                aria-label="Close login prompt"
                className="absolute right-2 top-2 cursor-pointer rounded-full p-2 sm:right-3 sm:top-3 text-[#8492A3] transition-colors hover:bg-[#F5F5F5] hover:text-black"
              >
                <X className="h-[18px] w-[18px] sm:h-5 sm:w-5" />
              </button>
              <div className="mb-4 sm:mb-5">
                <h2
                  id="guest-login-title"
                  className="mb-2 text-[16px] font-normal leading-tight text-black sm:mb-3 sm:text-[18px]"
                >
                  Welcome, Guest! <span className="text-base sm:text-lg">👋🏻</span>
                </h2>
                <p className="text-[12px] leading-5 text-[#8492A3] sm:text-[14px] sm:leading-6">
                  We&apos;re excited to have you here!
                  <br />
                  To unlock the best experience,
                  <br />
                  please log in or create a new account.
                </p>
              </div>
              <div className="flex flex-row items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={() => openAuthModal("signup")}
                  className="h-8 w-[104px] rounded-full bg-[#FFF0ED] text-[13px] font-medium text-[#FF5635] shadow-[0_3px_5px_rgba(0,0,0,0.16)] transition-colors hover:bg-[#FFE5DF] cursor-pointer sm:h-10 sm:w-[120px] sm:text-[15px]"
                >
                  Register
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal("login")}
                  className="h-8 w-[104px] rounded-full bg-[#FF5635] text-[13px] font-medium text-white shadow-[0_3px_5px_rgba(0,0,0,0.16)] transition-colors hover:bg-[#F24E2C] cursor-pointer sm:h-10 sm:w-[120px] sm:text-[15px]"
                >
                  Login
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
      <MainLoginComponent
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        defaultTab={authTab}
      />
    </>
  );
};

export default GuestLoginPopup;
