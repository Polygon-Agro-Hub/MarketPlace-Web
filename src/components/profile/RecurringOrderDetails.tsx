"use client";

import React from "react";
import { ArrowLeft, Truck } from "lucide-react";

export interface RecurringOrderPreview {
  id: string;
  title: string;
  status: string;
  schedule: string;
  deliveryType: string;
  recentOrderId: string;
  recentOrderStatus: string;
  scheduleDate: string;
  total: string;
  orderPlaced: string;
  scheduleTime: string;
}

const outlineButtonClass =
  "inline-flex h-9 items-center justify-center rounded-full border border-[#DCD8F5] bg-white px-5 text-xs font-semibold text-[#1F2937] transition-colors hover:border-[#FF6232] hover:text-[#FF6232]";

const getStatusClass = (status: string): string => {
  switch (status.toLowerCase()) {
    case "processing":
      return "bg-[#DBE8FF] text-[#2563EB]";
    case "out for delivery":
      return "bg-[#F3E3FF] text-[#8B2FC9]";
    case "delivered":
      return "bg-[#D8F8DF] text-[#15803D]";
    case "cancelled":
      return "bg-[#F2F2F2] text-[#454545]";
    default:
      return "bg-[#F3F4F6] text-[#4B5563]";
  }
};

export default function RecurringOrderDetails({
  order,
  orders,
  onBack,
}: {
  order: RecurringOrderPreview;
  orders: RecurringOrderPreview[];
  onBack: () => void;
}) {
  return (
    <div className="min-h-full bg-white p-6 sm:p-8">
      <button
        type="button"
        onClick={onBack}
        className="mb-8 inline-flex items-center gap-1 text-sm font-semibold text-[#1F2937] hover:text-[#FF6232]"
      >
        <ArrowLeft size={15} /> Back to Order History
      </button>

      <section className="rounded-[28px] border border-[#DCD8F5] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-lg font-semibold text-[#1F2937] sm:text-xl">
              {order.title}
            </h1>
            <span className="rounded-full border border-[#FF6232] px-4 py-1 text-xs font-semibold text-[#FF6232]">
              {order.schedule}
            </span>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#A6F542] px-4 py-1 text-xs font-semibold text-[#275A08]">
            <span className="h-2 w-2 rounded-full bg-current" />
            {order.status}
          </span>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-5 text-sm sm:grid-cols-4">
          <div>
            <p className="text-[#536078]">Delivery Time Slot</p>
            <p className="font-semibold text-[#1F2937]">{order.scheduleTime}</p>
          </div>
          <div>
            <p className="text-[#536078]">Method</p>
            <p className="font-semibold text-[#1F2937]">{order.deliveryType}</p>
          </div>
          <div>
            <p className="text-[#536078]">Plan</p>
            <p className="font-semibold text-[#1F2937]">Recurring</p>
          </div>
          <div>
            <p className="text-[#536078]">Orders Until</p>
            <p className="font-semibold text-[#1F2937]">N/A</p>
          </div>
        </div>
      </section>

      <h2 className="mb-4 mt-9 text-base font-semibold text-[#1F2937] sm:text-lg">
        Scheduled Previous Orders
      </h2>
      <div className="space-y-4">
        {orders.map((scheduledOrder) => (
          <article
            key={scheduledOrder.id}
            className="rounded-[22px] border border-[#DCD8F5] p-5 sm:px-6"
          >
            <div className="grid grid-cols-2 gap-5 sm:grid-cols-[120px_95px_1fr_auto] sm:items-start">
              <div>
                <p className="text-xs text-[#536078]">Scheduled Date</p>
                <p className="font-semibold text-[#1F2937]">
                  {scheduledOrder.scheduleDate}
                </p>
              </div>
              <div>
                <p className="text-xs text-[#536078]">Total</p>
                <p className="font-semibold text-[#1F2937]">{scheduledOrder.total}</p>
              </div>
              <div>
                <p className="text-xs text-[#536078]">Order ID</p>
                <p className="text-[#1F2937]">#{scheduledOrder.recentOrderId}</p>
              </div>
              <span
                className={`justify-self-start rounded-full px-4 py-2 text-xs font-semibold ${getStatusClass(scheduledOrder.recentOrderStatus)}`}
              >
                {scheduledOrder.recentOrderStatus}
              </span>
            </div>

            <div className="mt-4 flex flex-col gap-4 border-t border-[#DCD8F5] pt-4 text-sm sm:flex-row sm:items-center sm:justify-between">
              <div className="flex flex-wrap gap-x-7 gap-y-2 text-[#536078]">
                <span>
                  Order Placed: <strong className="text-[#1F2937]">{scheduledOrder.orderPlaced}</strong>
                </span>
                <span>
                  Scheduled Time: <strong className="text-[#1F2937]">{scheduledOrder.scheduleTime}</strong>
                </span>
                <span className="inline-flex items-center gap-1 text-[#1F2937]">
                  <Truck size={15} className="text-[#FF6232]" />
                  {scheduledOrder.deliveryType}
                </span>
              </div>
              <div className="flex gap-2">
                <button type="button" className={outlineButtonClass}>View Order</button>
                <button type="button" className={outlineButtonClass}>View Invoice</button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </div>
  );
}
