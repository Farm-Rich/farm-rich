import { ToastBanner } from "@/components/ui/ToastBanner";

export default function PortalGroupLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      {children}
      <ToastBanner />
    </>
  );
}
