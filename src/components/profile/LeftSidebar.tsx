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
import { FaLocationDot } from "react-icons/fa6";
import { FiLogOut } from "react-icons/fi";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";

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
  const [excludeSubmenuOpen, setExcludeSubmenuOpen] = useState(false);
  const [complaintSubmenuOpen, setComplaintSubmenuOpen] = useState(false);
  const [isDesktop, setIsDesktop] = useState(false);
  const router = useRouter();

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
    setExcludeSubmenuOpen(false);
    if (
      nextState &&
      !["reportComplaint", "ComplaintHistory"].includes(selectedMenu)
    ) {
      setSelectedMenu("reportComplaint");
    }
    onComplaintIconClick(nextState);
  };

  const handleExcludeClick = () => {
    const nextState = !excludeSubmenuOpen;
    setExcludeSubmenuOpen(nextState);
    setComplaintSubmenuOpen(false);
    if (nextState && !["ViewMyList", "AddMoreItems"].includes(selectedMenu)) {
      setSelectedMenu("ViewMyList");
    }
    onComplaintIconClick(nextState);
  };

  const handleSubMenuClick = (menu: string) => {
    setSelectedMenu(menu);
    if (!isDesktop) {
      setExcludeSubmenuOpen(false);
      setComplaintSubmenuOpen(false);
      onComplaintIconClick(false);
    }
  };

  const handleMenuClick = (menu: string) => {
    setSelectedMenu(menu);
    setExcludeSubmenuOpen(false);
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

        {/* Order History - display only (no function yet) */}
        <li>
          <div className={rowClass(false)}>
            <FaHistory className={iconClass(false)} />
            <span className={labelClass}>Order History</span>
          </div>
        </li>

        {/* Package Preferences (Item Preferences) - hidden for Wholesale */}
        {buyerType !== "Wholesale" && (
          <li className="relative">
            <div onClick={handleExcludeClick} className={rowClass(isExcludeSectionActive)}>
              <FaShoppingBag className={iconClass(isExcludeSectionActive)} />
              <span className={labelClass}>Package Preferences</span>
            </div>

            {excludeSubmenuOpen && (
              <div className={subWrapClass}>
                <div
                  onClick={() => handleSubMenuClick("ViewMyList")}
                  className={subRowClass(isActive("ViewMyList"))}
                >
                  View My Preferences
                </div>
                <div
                  onClick={() => handleSubMenuClick("AddMoreItems")}
                  className={subRowClass(isActive("AddMoreItems"), true)}
                >
                  Update My Preferences
                </div>
              </div>
            )}
          </li>
        )}

        {/* Polygon Wallet - display only (no function yet) */}
        <li>
          <div className={rowClass(false)}>
            <FaWallet className={iconClass(false)} />
            <span className={labelClass}>Polygon Wallet</span>
          </div>
        </li>

        {/* Complaints */}
        <li className="relative">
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
        </li>

        {/* Delete Account */}
        <li onClick={() => handleMenuClick("deleteAccount")}>
          <div className={rowClass(isActive("deleteAccount"))}>
            <FaTrash className={iconClass(isActive("deleteAccount"))} />
            <span className={labelClass}>Delete Account</span>
          </div>
        </li>
      </ul>

      {/* Logout - display only (no function yet) */}
      <div className="pt-3 border-t border-[#E4E1F5]">
        <div className="flex items-center justify-center md:justify-start gap-2 w-full px-2 md:px-3 py-2 rounded-[12px] text-[#E4001A] cursor-pointer">
          <FiLogOut className="shrink-0 text-[15px]" />
          <span className="hidden md:inline font-medium text-[15px] lg:text-[16px]">Logout</span>
        </div>
      </div>
    </aside>
  );
};

export default LeftSidebar;
