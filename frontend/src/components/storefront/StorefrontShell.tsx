import { CountdownBar } from "@/components/storefront/CountdownBar";
import { Navbar } from "@/components/storefront/Navbar";
import { Footer } from "@/components/storefront/Footer";
import { CartDrawer } from "@/components/storefront/CartDrawer";
import { ToastBanner } from "@/components/ui/ToastBanner";

export function StorefrontShell({
  children,
  serverCutoffIso,
}: {
  children: React.ReactNode;
  serverCutoffIso?: string;
}) {
  return (
    <div className="min-h-dvh flex flex-col bg-farm-cream text-farm-charcoal">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2.5 focus:rounded-xl focus:bg-farm-forest focus:text-white focus:text-xs focus:font-bold focus:shadow-lg"
      >
        Skip to main content
      </a>
      <CountdownBar serverCutoffIso={serverCutoffIso} />
      <Navbar />
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>
      <Footer />
      <CartDrawer />
      <ToastBanner />
    </div>
  );
}
