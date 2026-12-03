import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-farm-cream text-farm-charcoal flex items-center justify-center px-4">
      <div className="max-w-md w-full rounded-3xl bg-white border border-farm-border shadow-editorial p-8 text-center space-y-5">
        <span className="inline-flex px-3 py-1 rounded-full bg-farm-mist text-farm-emerald text-xs font-bold uppercase tracking-wider">
          404 &bull; Page Not Found
        </span>
        <h1 className="font-serif text-3xl font-semibold text-farm-forest">
          We couldn&apos;t find that harvest page.
        </h1>
        <p className="text-sm text-farm-slate leading-relaxed">
          The page you requested may have moved. Browse our curated Abuja
          produce boxes or return to the homepage.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="w-full sm:w-auto px-5 py-3 rounded-xl bg-farm-cta text-white text-sm font-bold"
          >
            Go Home
          </Link>
          <Link
            href="/catalogue"
            className="w-full sm:w-auto px-5 py-3 rounded-xl bg-farm-cream border border-farm-border text-farm-forest text-sm font-bold hover:border-farm-sage"
          >
            Curated Boxes
          </Link>
        </div>
      </div>
    </div>
  );
}
