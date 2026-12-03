import { redirect } from "next/navigation";

export default function LegacyAccountAddressesRedirectPage() {
  redirect("/dashboard/addresses");
}
