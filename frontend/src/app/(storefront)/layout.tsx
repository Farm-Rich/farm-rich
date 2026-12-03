import { StorefrontShell } from "@/components/storefront/StorefrontShell";
import { getStorefrontLogistics } from "@/lib/serverData";

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const logistics = await getStorefrontLogistics();
  return (
    <StorefrontShell serverCutoffIso={logistics.nextCutoffIso}>
      {children}
    </StorefrontShell>
  );
}
