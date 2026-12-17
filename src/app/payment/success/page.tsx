"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import { RootState } from "@/store";
import {
  consumeOrderSuccess,
  getOrderSuccessKind,
  hasPendingOrderSuccess,
  OrderSuccessKind,
} from "@/utils/order-success";

const ORDERS_ROUTE = "/history/order";

const COPY: Record<OrderSuccessKind, { title: string; body: string }> = {
  payment: {
    title: "Payment Successful!",
    body: "Thank you for choosing Polygon! We are committed to providing you with the best products, quality, and service possible.",
  },
  order: {
    title: "Order Placed Successfully!",
    body: "Thank you for choosing Polygon! Your order has been placed. You can track it from your order history.",
  },
};

// four-point sparkle centred on (x, y) with radius r
const sparkle = (x: number, y: number, r: number) =>
  `M${x} ${y - r}Q${x} ${y} ${x + r} ${y}Q${x} ${y} ${x} ${y + r}Q${x} ${y} ${x - r} ${y}Q${x} ${y} ${x} ${y - r}Z`;

const SuccessIcon = () => (
  <svg viewBox="0 0 120 120" className="h-[110px] w-[110px] sm:h-[120px] sm:w-[120px]" aria-hidden="true">
    <circle cx="60" cy="60" r="55" fill="#F7F7F7" />
    <circle cx="60" cy="60" r="42" fill="none" stroke="#FF8F14" strokeWidth="2.5" />
    <circle cx="60" cy="60" r="37" fill="#FF8F14" />
    <path d="M43 61l12 11 22-21" fill="none" stroke="#fff" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
    <g fill="#FF8F14">
      <path d={sparkle(13, 24, 5)} />
      <path d={sparkle(98, 16, 4)} />
      <path d={sparkle(110, 69, 7)} />
      <path d={sparkle(19, 97, 9)} />
      <path d={sparkle(93, 94, 4)} />
    </g>
  </svg>
);

export default function PaymentSuccessPage() {
  const router = useRouter();
  const user = useSelector((state: RootState) => state.auth.user);

  const [allowed, setAllowed] = useState(false);
  const [kind, setKind] = useState<OrderSuccessKind>("payment");
  const leftRef = useRef(false);

  const homeUrl = user?.buyerType === "Wholesale" ? "/wholesale/home" : "/";

  const leave = useCallback(
    (to: string) => {
      if (leftRef.current) return;
      leftRef.current = true;
      consumeOrderSuccess();

      if (to === ORDERS_ROUTE) {
        sessionStorage.setItem("blockBackOnOrderHistory", "1");
        router.replace(to);
        return;
      }
      router.push(to);
    },
    [router],
  );

  useEffect(() => {
    // Typed URL / stale visit: go to history without showing anything
    if (!hasPendingOrderSuccess()) {
      router.replace(ORDERS_ROUTE);
      return;
    }
    // Read the kind BEFORE the mark is consumed on leave
    setKind(getOrderSuccessKind());
    setAllowed(true);
  }, [router]);

  // Page restored from bfcache, or returned to via Back: allow re-click
  useEffect(() => {
    const onPageShow = () => {
      leftRef.current = false;
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  if (!allowed) return null;

  const btnCls =
    "cursor-pointer rounded-full px-9 py-3 text-[15px] font-semibold text-white shadow-md transition focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2";

  return (
    <main className="flex min-h-[85vh] flex-col items-center justify-center bg-white px-4 text-center">
      <SuccessIcon />

      <h1 className="mt-6 text-2xl font-bold text-[#171C26]">{COPY[kind].title}</h1>

      <p className="mt-6 max-w-3xl text-sm text-[#4B5563] sm:text-[15px]">
        {COPY[kind].body}
      </p>

      <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={() => leave(ORDERS_ROUTE)}
          className={`${btnCls} bg-[#FF6338] hover:bg-[#EB5530] focus-visible:ring-[#FF6338]`}
        >
          View Order History
        </button>
        <button
          type="button"
          onClick={() => leave(homeUrl)}
          className={`${btnCls} bg-[#171C26] hover:bg-black focus-visible:ring-[#171C26]`}
        >
          Continue Shopping
        </button>
      </div>
    </main>
  );
}