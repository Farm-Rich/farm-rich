import { DashboardShell } from "@/components/portal/DashboardShell";
import { getStorefrontLogistics } from "@/lib/serverData";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const logistics = await getStorefrontLogistics();
  return (
    <DashboardShell serverCutoffIso={logistics.nextCutoffIso}>
      {children}
    </DashboardShell>
  );
}
