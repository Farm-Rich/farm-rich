import { redirect } from "next/navigation";

export default function LegacyAccountOrdersRedirectPage() {
  redirect("/dashboard/orders");
}
