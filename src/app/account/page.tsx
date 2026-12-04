"use client";
import React, { useState, useEffect } from "react";
import LeftSidebar from "@/components/profile/LeftSidebar";
import PersonalDetailsForm from "@/components/profile/PersonalDetailsForm";
import BillingDetailsForm from "@/components/profile/BillingDetailsForm";
import ReportComplaintForm from "@/components/profile/reportComplaint";
import ComplaintsHistory from "@/components/profile/ComplaintsHistory";
import ViewMyList from "@/components/profile/ViewMyList";
import AddMoreItems from "@/components/profile/AddMoreItems";
import DeleteAccount from "@/components/profile/DeleteAccount";
import { useRouter } from 'next/navigation';
import CardDetails from "@/components/profile/CardDetails";
import OrderHistory from "@/components/profile/OrderHistory";

// Tabs that can be opened directly with /account?tab=<key>
const LINKABLE_TABS = ["orderHistory"];

export default function AccountPage() {
  const [selectedMenu, setSelectedMenu] = useState("personalDetails");
  const [isRightContentVisible, setIsRightContentVisible] = useState(true);
  const router = useRouter();

  // Open a tab from the URL (e.g. /history/order forwards to ?tab=orderHistory)
  useEffect(() => {
    const tab = new URLSearchParams(window.location.search).get("tab");
    if (tab && LINKABLE_TABS.includes(tab)) {
      setSelectedMenu(tab);
    }
  }, []);

  const handleComplaintIconClick = (isOpen: boolean) => {
    if (window.innerWidth < 768) {
      setIsRightContentVisible(!isOpen);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <div className="mx-auto w-full max-w-[1280px] px-3 sm:px-6 lg:px-8 py-5 md:py-8">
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
          {selectedMenu === "ExcludedItemList" && <ViewMyList />}
          {selectedMenu === "ViewMyList" && (
            <ViewMyList setSelectedMenu={setSelectedMenu} />
          )}
          {selectedMenu === "AddMoreItems" && <AddMoreItems />}
          {selectedMenu === "deleteAccount" && (
            <DeleteAccount
              onBack={() => setSelectedMenu("personalDetails")}
              onClearNegativeBalance={() => router.push("/clear-balance-page/")}
            />
          )}
        </div>
      )}
        </div>
      </div>
    </div>
  );
}
