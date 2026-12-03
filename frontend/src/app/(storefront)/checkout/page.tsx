import type { Metadata } from "next";
import { CheckoutClient } from "@/components/checkout/CheckoutClient";
import {
  getStorefrontCatalogue,
  getStorefrontLogistics,
} from "@/lib/serverData";

export const metadata: Metadata = {
  title: "Scheduled Abuja Checkout | Farm Rich Food Mart",
  description:
    "Select your Abuja delivery zone, weekly delivery slot, substitution preference, and pay securely via Paystack or Flutterwave.",
};

export default async function CheckoutPage() {
  const [catalogue, logistics] = await Promise.all([
    getStorefrontCatalogue(),
    getStorefrontLogistics(),
  ]);

  return (
    <CheckoutClient
      boxes={catalogue.boxes}
      zones={logistics.zones}
      slots={logistics.slots}
      serverCutoffIso={logistics.nextCutoffIso}
    />
  );
}
