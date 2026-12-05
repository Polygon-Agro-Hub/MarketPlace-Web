"use client";

import React, { useState, useEffect } from "react";
import {
  FaUser,
  FaExclamationTriangle,
  FaTrash,
  FaCreditCard,
  FaHistory,
  FaShoppingBag,
  FaWallet,
} from "react-icons/fa";
import { FaLocationDot, FaTriangleExclamation } from "react-icons/fa6";
import { FiLogOut } from "react-icons/fi";
import { useRouter } from "next/navigation";
import { useSelector, useDispatch } from "react-redux";
import { createPortal } from "react-dom";
import { logout } from "@/store/slices/authSlice";
import { clearCart } from "@/store/slices/cartSlice";

interface LeftSidebarProps {
  selectedMenu: string;
  setSelectedMenu: React.Dispatch<React.SetStateAction<string>>;
  onComplaintIconClick: (isOpen: boolean) => void;
}

interface RootState {
  auth: {
    user: {
      buyerType: string;
      firstName?: string;
      lastName?: string;
      image?: string | null;
    } | null;
  };
}

const LeftSidebar: React.FC<LeftSidebarProps> = ({
  selectedMenu,
  setSelectedMenu,
  onComplaintIconClick,
}) => {
  const [complaintSubmenuOpen, setComplaintSubmenuOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const router = useRouter();
  const dispatch = useDispatch();
  const [showLogoutModal, setShowLogoutModal] = useState(false);

  // Clear the session + cart, then send the user to the logged-out landing page
  const confirmLogout = () => {
    setShowLogoutModal(false);
    dispatch(logout());
    dispatch(clearCart());
    router.replace("/");
  };

  const buyerType = useSelector(
    (state: RootState) => state.auth.user?.buyerType,
  );

  // Display only (name + avatar at the top of the menu card)
  const user = useSelector((state: RootState) => state.auth.user);
  const fullName = `${user?.firstName || ""} ${user?.lastName || ""}`.trim();
  const initials =
    `${user?.firstName?.charAt(0) || ""}${user?.lastName?.charAt(0) || ""}`.toUpperCase() || "U";

  useEffect(() => {
    const handleResize = () => {
      setIsDesktop(window.innerWidth >= 768);
    };
    handleResize();
    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const handleComplaintClick = () => {
    const nextState = !complaintSubmenuOpen;
    setComplaintSubmenuOpen(nextState);
    if (
      nextState &&
      !["reportComplaint", "ComplaintHistory"].includes(selectedMenu)
    ) {
      setSelectedMenu("reportComplaint");
    }
    onComplaintIconClick(nextState);
  };

  const handleSubMenuClick = (menu: string) => {
    setSelectedMenu(menu);
    if (!isDesktop) {
      setComplaintSubmenuOpen(false);
      onComplaintIconClick(false);
    }
  };

  const handleMenuClick = (menu: string) => {
    setSelectedMenu(menu);
    setComplaintSubmenuOpen(false);
    onComplaintIconClick(false);
  };

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const handleBackClick = () => {
    if (buyerType === "Wholesale") {
      router.push("/wholesale/home");
    } else {
      router.push("/");
    }
  };

  const isActive = (menu: string) => selectedMenu === menu;
  const isComplaintSectionActive = [
    "complaints",
    "reportComplaint",
    "ComplaintHistory",
  ].includes(selectedMenu);
  const isExcludeSectionActive = [
    "ExcludedItemList",
    "ViewMyList",
    "AddMoreItems",
  ].includes(selectedMenu);

  /* ───────────── Styles ───────────── */
  const rowClass = (active: boolean) =>
    `flex items-center justify-center md:justify-start gap-3 w-full px-2 md:px-3 py-2.5 rounded-[12px] cursor-pointer transition-colors border-l-[3px] ${
      active
        ? "bg-[#FFF4F0] text-[#FF6232] border-[#FF6232]"
        : "text-[#374151] border-transparent hover:bg-[#F9FAFB]"
    }`;
  const iconClass = (active: boolean) =>
    `shrink-0 text-[14px] ${active ? "text-[#FF6232]" : "text-[#4B5563]"}`;
  const labelClass = "hidden md:inline font-medium text-[15px] lg:text-[16px] whitespace-nowrap";

  const subWrapClass = isDesktop
    ? "flex flex-col mt-1 pl-[30px] gap-0.5"
    : "absolute left-[58px] top-0 w-[200px] shadow-lg z-20 bg-white border border-[#E4E1F5] rounded-[12px] overflow-hidden flex flex-col";
  const subRowClass = (active: boolean, withDivider = false) =>
    `cursor-pointer text-[14px] leading-tight px-3 py-2 whitespace-nowrap ${
      isDesktop ? "rounded-[10px] text-left" : `text-center ${withDivider ? "border-t border-[#E4E1F5]" : ""}`
    } ${active ? "text-[#FF6232] font-semibold bg-[#FFF4F0]" : "text-[#374151] font-medium hover:bg-[#F9FAFB]"}`;

  return (
    <aside className="w-[58px] md:w-[240px] lg:w-[260px] shrink-0 bg-white border border-[#E4E1F5] rounded-[16px] px-1.5 md:px-4 py-4">
      {/* User */}
      <div className="flex items-center justify-center md:justify-start gap-3 pb-4 border-b border-[#E4E1F5]">
        {user?.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={user.image}
            alt={fullName || "Profile"}
            className="w-9 h-9 md:w-10 md:h-10 rounded-full object-cover shrink-0"
          />
        ) : (
          <div className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-[#FF6232] text-white flex items-center justify-center text-[13px] font-medium shrink-0">
            {initials}
          </div>
        )}
        <span className="hidden md:inline font-medium text-[15px] lg:text-[16px] text-[#111827] truncate">
          {fullName}
        </span>
      </div>

      <ul className="flex flex-col gap-1 py-3">
        {/* Personal Details */}
        <li onClick={() => handleMenuClick("personalDetails")}>
          <div className={rowClass(isActive("personalDetails"))}>
            <FaUser className={iconClass(isActive("personalDetails"))} />
            <span className={labelClass}>Personal Details</span>
          </div>
        </li>

        {/* Saved Addresses (Billing Address) */}
        <li onClick={() => handleMenuClick("billingAddress")}>
          <div className={rowClass(isActive("billingAddress"))}>
            <FaLocationDot className={iconClass(isActive("billingAddress"))} />
            <span className={labelClass}>Saved Addresses</span>
          </div>
        </li>

        {/* Saved Cards (Card Details) */}
        <li onClick={() => handleMenuClick("cardDetails")}>
          <div className={rowClass(isActive("cardDetails"))}>
            <FaCreditCard className={iconClass(isActive("cardDetails"))} />
            <span className={labelClass}>Saved Cards</span>
          </div>
        </li>

        {/* Order History */}
        <li onClick={() => handleMenuClick("orderHistory")}>
          <div className={rowClass(isActive("orderHistory"))}>
            <FaHistory className={iconClass(isActive("orderHistory"))} />
            <span className={labelClass}>Order History</span>
          </div>
        </li>

        {/* Package Preferences (Item Preferences) - hidden for Wholesale */}
        {buyerType !== "Wholesale" && (
          <li onClick={() => handleMenuClick("AddMoreItems")}>
            <div className={rowClass(isExcludeSectionActive)}>
              <FaShoppingBag className={iconClass(isExcludeSectionActive)} />
              <span className={labelClass}>Package Preferences</span>
            </div>
          </li>
        )}

        {/* Polygon Wallet - display only (no function yet) */}
        {/* <li>
          <div className={rowClass(false)}>
            <FaWallet className={iconClass(false)} />
            <span className={labelClass}>Polygon Wallet</span>
          </div>
        </li> */}

        {/* Complaints */}
        {/* <li className="relative">
          <div onClick={handleComplaintClick} className={rowClass(isComplaintSectionActive)}>
            <FaExclamationTriangle className={iconClass(isComplaintSectionActive)} />
            <span className={labelClass}>Complaints</span>
          </div>

          {complaintSubmenuOpen && (
            <div className={subWrapClass}>
              <div
                onClick={() => handleSubMenuClick("reportComplaint")}
                className={subRowClass(isActive("reportComplaint"))}
              >
                Report a Complaint
              </div>
              <div
                onClick={() => handleSubMenuClick("ComplaintHistory")}
                className={subRowClass(isActive("ComplaintHistory"), true)}
              >
                View Complaint History
              </div>
            </div>
          )}
        </li> */}
        <li onClick={() => handleMenuClick("ComplaintHistory")}>
          <div className={rowClass(isActive("ComplaintHistory"))}>
            <FaTriangleExclamation className={iconClass(isActive("ComplaintHistory"))} />
            <span className={labelClass}>View Complaint History</span>
          </div>
        </li>

        {/* Delete Account */}
        <li onClick={() => handleMenuClick("deleteAccount")}>
          <div className={rowClass(isActive("deleteAccount"))}>
            <FaTrash className={iconClass(isActive("deleteAccount"))} />
            <span className={labelClass}>Delete Account</span>
          </div>
        </li>
      </ul>

      {/* Logout */}
      <div className="pt-3 border-t border-[#E4E1F5]">
        <button
          type="button"
          onClick={() => setShowLogoutModal(true)}
          className="flex items-center justify-center md:justify-start gap-2 w-full px-2 md:px-3 py-2 rounded-[12px] text-[#E4001A] hover:bg-[#FFF1F2] transition-colors cursor-pointer"
          aria-label="Logout"
        >
          <FiLogOut className="shrink-0 text-[15px]" />
          <span className="hidden md:inline font-medium text-[15px] lg:text-[16px]">Logout</span>
        </button>
      </div>

      {showLogoutModal &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[120] flex items-center justify-center bg-black/60 px-4"
            onClick={() => setShowLogoutModal(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="logout-dialog-title"
              className="w-full max-w-[440px] rounded-[24px] bg-white px-6 py-9 sm:px-10 text-center shadow-xl"
              onClick={(e) => e.stopPropagation()}
            >
              <p
                id="logout-dialog-title"
                className="text-[16px] md:text-[18px] font-medium text-[#111827] mb-7"
              >
                Are you sure you want to logout?
              </p>
              <div className="flex justify-center gap-4 sm:gap-6">
                <button
                  type="button"
                  onClick={() => setShowLogoutModal(false)}
                  className="min-w-[110px] sm:min-w-[122px] h-[44px] px-6 rounded-full bg-[#97A6BA] text-white text-[14px] md:text-[16px] font-medium shadow-[0_6px_14px_rgba(151,166,186,0.45)] hover:bg-[#8696AB] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={confirmLogout}
                  className="min-w-[110px] sm:min-w-[122px] h-[44px] px-6 rounded-full bg-[#E4001A] text-white text-[14px] md:text-[16px] font-medium shadow-[0_6px_14px_rgba(228,0,26,0.3)] hover:bg-[#C70017] transition-colors cursor-pointer"
                >
                  Logout
                </button>
              </div>
            </div>
          </div>,
          document.body,
        )}
    </aside>
  );
};

export default LeftSidebar;
