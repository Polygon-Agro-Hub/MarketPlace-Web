"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Order History now lives inside My Account (see components/profile/OrderHistory.tsx).
// This route is kept so existing links (header, footer, payment success, invoice close)
// keep working — it just forwards to the Order History tab.
export default function OrderHistoryRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/account?tab=orderHistory");
  }, [router]);

  return null;
}
