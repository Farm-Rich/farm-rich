import type { Metadata } from "next";
import { OrderConfirmationClient } from "@/components/checkout/OrderConfirmationClient";
import { ToastBanner } from "@/components/ui/ToastBanner";

export const metadata: Metadata = {
  title: "Official Payment Receipt | Farm Rich Abuja",
  description:
    "Verified payment receipt and scheduled Abuja delivery timeline for your Farm Rich order.",
};

export default async function OrderConfirmationPage({
  params,
}: {
  params: Promise<{ orderRef: string }>;
}) {
  const { orderRef } = await params;
  return (
    <>
      <OrderConfirmationClient orderRef={orderRef} />
      <ToastBanner />
    </>
  );
}
