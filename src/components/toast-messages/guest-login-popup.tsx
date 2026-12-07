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
              className="relative w-full max-w-[600px] rounded-[26px] bg-white px-4 py-8 text-center sm:px-12 sm:pb-[50px] sm:pt-16"
              onClick={(event) => event.stopPropagation()}
            >
              <button
                type="button"
                onClick={onClose}
                aria-label="Close login prompt"
                className="absolute right-4 top-4 rounded-full p-2 text-[#8492A3] transition-colors hover:bg-[#F5F5F5] hover:text-black"
              >
                <X size={22} />
              </button>
              <div className="mb-6 sm:mb-9">
                <h2
                  id="guest-login-title"
                  className="mb-4 text-[20px] font-normal leading-tight text-black sm:mb-6 sm:text-[26px]"
                >
                  Welcome, Guest! <span className="text-xl sm:text-2xl">👋🏻</span>
                </h2>
                <p className="text-[15px] leading-6 text-[#8492A3] sm:text-[21px] sm:leading-8">
                  We&apos;re excited to have you here!
                  <br />
                  To unlock the best experience,
                  <br />
                  please log in or create a new account.
                </p>
              </div>
              <div className="flex flex-row items-center justify-center gap-3 sm:gap-7">
                <button
                  type="button"
                  onClick={() => openAuthModal("signup")}
                  className="h-11 w-full max-w-[148px] rounded-full bg-[#FFF0ED] text-[16px] font-medium text-[#FF5635] shadow-[0_3px_5px_rgba(0,0,0,0.16)] transition-colors hover:bg-[#FFE5DF] cursor-pointer sm:h-14 sm:text-[21px]"
                >
                  Register
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal("login")}
                  className="h-11 w-full max-w-[148px] rounded-full bg-[#FF5635] text-[16px] font-medium text-white shadow-[0_3px_5px_rgba(0,0,0,0.16)] transition-colors hover:bg-[#F24E2C] cursor-pointer sm:h-14 sm:text-[21px]"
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
