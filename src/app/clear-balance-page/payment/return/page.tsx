"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

export default function BalanceReturnRedirect() {
  const router = useRouter();

  useEffect(() => {
    const ref = new URLSearchParams(window.location.search).get("reference");
    router.replace(
      `/account?wallet=return${ref ? `&reference=${ref}` : ""}`
    );
  }, [router]);

  return null;
}