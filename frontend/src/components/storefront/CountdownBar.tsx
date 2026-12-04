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
    <div className="no-print bg-farm-deep text-farm-cream border-b border-white/10 px-3.5 sm:px-6 py-2 text-xs sm:text-sm">
      <div className="max-w-7xl mx-auto flex items-center justify-between gap-2.5 sm:gap-4">
        {/* Mobile: Clear 2-line What + Why with popping deadline */}
        <div className="sm:hidden min-w-0 leading-tight">
          <p className="flex items-center gap-1.5 font-semibold text-white text-[12px]">
            <span
              aria-hidden="true"
              className="w-1.5 h-1.5 rounded-full bg-farm-terracotta shrink-0"
            />
            <span className="truncate">Weekly harvest orders close</span>
          </p>
          <p className="text-[11px] text-farm-cream/75 pl-3 truncate mt-0.5">
            <strong className="text-farm-turmeric font-bold">
              Thu 6 PM WAT
            </strong>{" "}
            for Sat delivery
          </p>
        </div>

        {/* Tablet & Desktop: Single editorial row */}
        <div className="hidden sm:flex items-center gap-2.5 min-w-0">
          <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-farm-terracotta text-white shrink-0 whitespace-nowrap">
            <span
              aria-hidden="true"
              className="w-1.5 h-1.5 rounded-full bg-white"
            />
            <span>Weekly Harvest</span>
          </span>

          <span className="text-farm-cream/90 truncate">
            Weekly harvest orders close{" "}
            <strong className="text-white font-semibold">
              Thursday at 6:00 PM WAT
            </strong>{" "}
            for Saturday Abuja delivery.
          </span>
        </div>

        {/* Right: Crisp live countdown */}
        <div className="flex items-center gap-2 font-medium shrink-0">
          <span className="hidden lg:inline text-farm-cream/75 text-xs">
            Cut-off in:
          </span>
          <div
            aria-label={
              parts
                ? `Weekly harvest orders close in ${parts.days} days, ${parts.hours} hours, ${parts.minutes} minutes, ${parts.seconds} seconds`
                : "Weekly harvest cut-off countdown"
            }
            className="flex items-center gap-1 font-mono text-[11px] sm:text-xs font-bold text-farm-turmeric bg-white/10 px-2 sm:px-2.5 py-1 rounded-lg border border-white/10 tabular-nums whitespace-nowrap"
          >
            <span>{parts ? parts.days : "00"}d</span>
            <span aria-hidden="true" className="text-white/40">
              :
            </span>
            <span>{parts ? parts.hours : "00"}h</span>
            <span aria-hidden="true" className="text-white/40">
              :
            </span>
            <span>{parts ? parts.minutes : "00"}m</span>
            <span aria-hidden="true" className="text-white/40">
              :
            </span>
            <span>{parts ? parts.seconds : "00"}s</span>
          </div>
        </div>
      </div>
    </div>
  );
}
