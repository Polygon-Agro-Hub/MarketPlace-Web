"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function OrderHistoryRedirect() {
  const router = useRouter();

  useEffect(() => {
    router.replace("/account?tab=orderHistory");
  }, [router]);

  return null;
}
