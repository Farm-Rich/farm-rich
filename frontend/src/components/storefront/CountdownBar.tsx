"use client";

import { useEffect, useState } from "react";
import {
  getCutoffCountdownParts,
  getNextThursdayCutoffWAT,
  type CountdownParts,
} from "@/lib/format";

interface CountdownBarProps {
  /** Optional authoritative server cutoff ISO timestamp from backend API */
  serverCutoffIso?: string;
}

export function CountdownBar({ serverCutoffIso }: CountdownBarProps) {
  const [parts, setParts] = useState<CountdownParts | null>(null);

  useEffect(() => {
    function tick() {
      const target = serverCutoffIso
        ? new Date(serverCutoffIso)
        : getNextThursdayCutoffWAT(new Date());
      setParts(getCutoffCountdownParts(target, new Date()));
    }

    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [serverCutoffIso]);

  return (
    <div className="no-print bg-farm-deep text-farm-cream border-b border-white/10 px-4 py-2.5 text-xs sm:text-sm">
      <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-center sm:text-left">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-farm-terracotta text-white shrink-0">
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
            Weekly Harvest Cycle
          </span>
          <span className="text-farm-cream/90">
            Order closes{" "}
            <strong className="text-white font-semibold">
              Thursday at 6:00 PM WAT
            </strong>{" "}
            for Saturday Abuja delivery.
          </span>
        </div>

        <div className="flex items-center gap-2 font-medium shrink-0">
          <span className="text-farm-cream/75 text-xs">Cut-off in:</span>
          <div className="flex items-center gap-1.5 font-mono text-xs sm:text-sm font-bold text-farm-turmeric bg-white/10 px-2.5 py-1 rounded-lg border border-white/10 tabular-nums">
            <span>{parts ? parts.days : "00"}</span>d :
            <span>{parts ? parts.hours : "00"}</span>h :
            <span>{parts ? parts.minutes : "00"}</span>m :
            <span>{parts ? parts.seconds : "00"}</span>s
          </div>
        </div>
      </div>
    </div>
  );
}
