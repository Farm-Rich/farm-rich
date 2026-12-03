import { redirect } from "next/navigation";

export default function LegacyAccountDeliveriesRedirectPage() {
  redirect("/dashboard/deliveries");
}
