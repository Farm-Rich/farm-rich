import Link from "next/link";
import { Clock, Mail, Phone, ShieldCheck, Truck } from "lucide-react";

const ACTIVE_ZONES = [
  "Maitama",
  "Wuse II",
  "Asokoro",
  "Gwarinpa",
  "Jabi / Utako",
  "Lugbe",
];

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="no-print relative overflow-hidden bg-farm-deep text-farm-cream border-t border-white/10 mt-auto">
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-9 sm:py-10 space-y-7">
        {/* Compact 4-Column Main Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 pb-7 border-b border-white/10">
          {/* Brand & Support */}
          <div className="sm:col-span-2 lg:col-span-4 space-y-3.5">
            <Link href="/" className="inline-flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-farm-forest flex items-center justify-center border border-white/15">
                <svg
                  className="w-5 h-5 text-farm-turmeric"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M11 20A7 7 0 0 1 9.8 6.1C15.5 5 17 4.48 19 2c1 2 2 4.18 2 8 0 5.5-4.78 10-10 10Z" />
                  <path d="M2 21c0-3 1.85-5.36 5.08-6C9.5 14.52 12 13 13 12" />
                </svg>
              </div>
              <div>
                <span className="font-serif text-lg font-bold text-white block leading-none">
                  Farm Rich Food Mart
                </span>
                <span className="text-[10px] uppercase tracking-[0.18em] text-farm-cream/65 font-semibold block mt-0.5">
                  Scheduled Harvest
                </span>
              </div>
            </Link>

            <p className="text-xs text-farm-cream/75 leading-relaxed max-w-xs">
              You plan it. We source it fresh. Every week. Demand-led Abuja
              produce boxes with zero cold-room leftovers.
            </p>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-farm-cream/85 pt-0.5">
              <a
                href="tel:+2347079949636"
                className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
              >
                <Phone className="w-3.5 h-3.5 text-farm-turmeric" />
                <span>+234 707 994 9636</span>
              </a>
              <a
                href="mailto:orders@farmrichabuja.ng"
                className="inline-flex items-center gap-1.5 hover:text-white transition-colors"
              >
                <Mail className="w-3.5 h-3.5 text-farm-turmeric" />
                <span>orders@farmrichabuja.ng</span>
              </a>
            </div>
          </div>

          {/* Explore */}
          <div className="lg:col-span-2 space-y-2.5">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-farm-turmeric">
              Explore
            </h3>
            <ul className="space-y-2 text-xs text-farm-cream/80">
              <li>
                <Link href="/" className="hover:text-white transition-colors">
                  Home
                </Link>
              </li>
              <li>
                <Link
                  href="/catalogue"
                  className="hover:text-white transition-colors"
                >
                  Catalogue
                </Link>
              </li>
              <li>
                <Link
                  href="/#how-it-works"
                  className="hover:text-white transition-colors"
                >
                  How It Works
                </Link>
              </li>
              <li>
                <Link
                  href="/#delivery-zones"
                  className="hover:text-white transition-colors"
                >
                  Abuja Zones
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="hover:text-white transition-colors"
                >
                  Contact Us
                </Link>
              </li>
            </ul>
          </div>

          {/* Account */}
          <div className="lg:col-span-2 space-y-2.5">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-farm-turmeric">
              Account
            </h3>
            <ul className="space-y-2 text-xs text-farm-cream/80">
              <li>
                <Link
                  href="/checkout"
                  className="hover:text-white transition-colors"
                >
                  Checkout
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard"
                  className="hover:text-white transition-colors"
                >
                  Subscriber Dashboard
                </Link>
              </li>
              <li>
                <Link
                  href="/dashboard/deliveries"
                  className="hover:text-white transition-colors"
                >
                  Weekly Deliveries
                </Link>
              </li>
              <li>
                <Link
                  href="/login"
                  className="hover:text-white transition-colors"
                >
                  Sign In
                </Link>
              </li>
            </ul>
          </div>

          {/* Abuja Operating Rhythm & Zones */}
          <div className="sm:col-span-2 lg:col-span-4 space-y-3">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.16em] text-farm-turmeric">
              Abuja Delivery Schedule
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center gap-2">
                <Clock className="w-3.5 h-3.5 text-farm-turmeric shrink-0" />
                <div className="text-[11px] leading-tight">
                  <span className="font-bold text-white block">Cut-Off</span>
                  <span className="text-farm-cream/75">Thu, 6:00 PM WAT</span>
                </div>
              </div>
              <div className="px-3 py-2.5 rounded-xl bg-white/5 border border-white/10 flex items-center gap-2">
                <Truck className="w-3.5 h-3.5 text-farm-turmeric shrink-0" />
                <div className="text-[11px] leading-tight">
                  <span className="font-bold text-white block">Dispatch</span>
                  <span className="text-farm-cream/75">Sat &amp; Wed Windows</span>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {ACTIVE_ZONES.map((zone) => (
                <span
                  key={zone}
                  className="px-2 py-0.5 rounded-md bg-white/10 border border-white/10 text-[11px] text-farm-cream/85"
                >
                  {zone}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Slim Bottom Bar */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-farm-cream/65">
          <p>&copy; {year} Farm Rich Food Mart (Abuja). All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-2">
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-white/5 border border-white/10 text-farm-cream/85 font-semibold text-[11px]">
              <ShieldCheck className="w-3 h-3 text-farm-turmeric" />
              <span>Price-Locked</span>
            </span>
            <span className="px-2.5 py-0.5 rounded-md bg-white/5 border border-white/10 text-farm-cream/85 font-semibold text-[11px]">
              Paystack
            </span>
            <span className="px-2.5 py-0.5 rounded-md bg-white/5 border border-white/10 text-farm-cream/85 font-semibold text-[11px]">
              Flutterwave
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
