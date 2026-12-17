import { redirect } from "next/navigation";

export default function ClearBalanceRedirect() {
  redirect("/account?tab=polygonWallet");
}