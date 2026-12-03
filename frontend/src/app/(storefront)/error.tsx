"use client";

import Link from "next/link";
import { AlertTriangle, RefreshCw } from "lucide-react";

export default function StorefrontError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="max-w-lg mx-auto px-4 sm:px-6 py-20 text-center">
      <div className="rounded-3xl bg-white border border-farm-border shadow-editorial p-8 space-y-5">
        <div className="w-14 h-14 rounded-2xl bg-farm-terracottaTint text-farm-terracotta mx-auto flex items-center justify-center">
          <AlertTriangle className="w-7 h-7" />
        </div>
        <div className="space-y-2">
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-farm-forest">
            Something interrupted your harvest view
          </h1>
          <p className="text-sm text-farm-slate leading-relaxed">
            Your Harvest Basket items are safely preserved. Try refreshing this
            section or return to the homepage.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={reset}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-farm-cta text-white text-sm font-bold"
          >
            <RefreshCw className="w-4 h-4" />
            <span>Try Again</span>
          </button>
          <Link
            href="/"
            className="w-full sm:w-auto px-5 py-3 rounded-xl bg-farm-cream border border-farm-border text-farm-forest text-sm font-bold hover:border-farm-sage"
          >
            Return Home
          </Link>
        </div>
      </div>
    </div>
  );
}
