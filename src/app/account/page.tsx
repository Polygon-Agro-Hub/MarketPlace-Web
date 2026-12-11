"use client";
import React, { useState, useEffect } from "react";
import { useSelector } from "react-redux";
import LeftSidebar from "@/components/profile/LeftSidebar";
import PersonalDetailsForm from "@/components/profile/PersonalDetailsForm";
import BillingDetailsForm from "@/components/profile/BillingDetailsForm";
import ReportComplaintForm from "@/components/profile/reportComplaint";
import ComplaintsHistory from "@/components/profile/ComplaintsHistory";
import ViewMyList from "@/components/profile/ViewMyList";
import AddMoreItems from "@/components/profile/AddMoreItems";
import DeleteAccount from "@/components/profile/DeleteAccount";
import CardDetails from "@/components/profile/CardDetails";
import OrderHistory from "@/components/profile/OrderHistory";
import Wallet from "@/components/profile/wallet/Wallet";

// Tabs that can be opened directly with /account?tab=<key>
const LINKABLE_TABS = ["orderHistory", "polygonWallet"];

export default function AccountPage() {
  const buyerType = useSelector(
    (state: { auth: { user: { buyerType?: string } | null } }) =>
      state.auth.user?.buyerType,
  );
  const [selectedMenu, setSelectedMenu] = useState("personalDetails");
  const [isRightContentVisible, setIsRightContentVisible] = useState(true);

  // Open a tab from the URL:
  //   /account?tab=orderHistory | /account?tab=polygonWallet
  //   /account?wallet=return&reference=...  (back from the wallet payment gateway)
  //   /account?card=return                  (back from the save-card gateway)
  // The query string is left untouched here: Wallet / CardDetails read it
  // themselves and clean it up after they finish.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const tab = params.get("tab");

    if (params.get("wallet") === "return") {
      setSelectedMenu("polygonWallet");
    } else if (params.get("card") === "return") {
      setSelectedMenu("cardDetails");
    } else if (tab && LINKABLE_TABS.includes(tab)) {
      setSelectedMenu(tab);
    }
  }, []);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: "smooth" });
  }, [selectedMenu]);

  const handleComplaintIconClick = (isOpen: boolean) => {
    if (window.innerWidth < 768) {
      setIsRightContentVisible(!isOpen);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto w-full max-w-[1280px] mt-3 sm:-mt-6 px-3 sm:px-6 lg:px-6 pt-2 pb-5 md:pb-6">
        <h1 className="font-semibold text-[16px] md:text-[17.5px] text-[#111827]">My Account</h1>
        <p className="text-[12px] md:text-[14px] text-[#4B5563] mt-1">
          Manage your personal details, delivery addresses, payment methods, and package preferences.
        </p>

        <div className="flex items-start gap-3 md:gap-5 mt-5">
          <LeftSidebar
            selectedMenu={selectedMenu}
            setSelectedMenu={setSelectedMenu}
            onComplaintIconClick={handleComplaintIconClick}
          />
          {isRightContentVisible && (
            <div
              className={`flex-1 min-w-0 ${
                selectedMenu === "personalDetails"
                  ? ""
                  : "bg-white border border-[#E4E1F5] rounded-[16px] overflow-hidden"
              }`}
            >
              {selectedMenu === "personalDetails" && <PersonalDetailsForm />}
              {selectedMenu === "billingAddress" && <BillingDetailsForm />}
              {selectedMenu === "Complaints" && <ReportComplaintForm />}
              {selectedMenu === "reportComplaint" && <ReportComplaintForm />}
              {selectedMenu === "ComplaintHistory" && <ComplaintsHistory />}
              {selectedMenu === "cardDetails" && <CardDetails />}
              {selectedMenu === "orderHistory" && <OrderHistory />}
              {selectedMenu === "polygonWallet" && <Wallet />}
              {selectedMenu === "ExcludedItemList" && <ViewMyList />}
              {selectedMenu === "ViewMyList" && (
                <ViewMyList setSelectedMenu={setSelectedMenu} />
              )}
              {selectedMenu === "AddMoreItems" && <AddMoreItems />}
              {selectedMenu === "deleteAccount" && buyerType !== "Wholesale" && (
                <DeleteAccount
                  onBack={() => setSelectedMenu("personalDetails")}
                  onClearNegativeBalance={() => setSelectedMenu("polygonWallet")}
                />
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}