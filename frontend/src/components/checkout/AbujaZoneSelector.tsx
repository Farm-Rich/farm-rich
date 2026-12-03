"use client";

import { ABUJA_ZONES, type DeliveryZone } from "@/lib/catalogData";
import { formatKoboToNaira } from "@/lib/format";

interface AbujaZoneSelectorProps {
  selectedZoneId: string;
  onSelectZone: (zoneId: string) => void;
  zones?: DeliveryZone[];
}

export function AbujaZoneSelector({
  selectedZoneId,
  onSelectZone,
  zones = ABUJA_ZONES,
}: AbujaZoneSelectorProps) {
  const activeZone = zones.find((z) => z.id === selectedZoneId) || zones[0];

  return (
    <div className="space-y-3 pt-1">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
        <label
          htmlFor="chk-zone-select"
          className="text-xs font-bold uppercase tracking-wider text-farm-forest"
        >
          Abuja Delivery Zone *
        </label>
        <span className="text-xs font-semibold text-farm-emerald">
          {activeZone.tierName} ({formatKoboToNaira(activeZone.deliveryFeeKobo)}{" "}
          / drop)
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
        {zones.map((zone) => {
          const active = zone.id === selectedZoneId;
          return (
            <button
              key={zone.id}
              type="button"
              onClick={() => onSelectZone(zone.id)}
              className={`px-3 py-2.5 rounded-xl text-left border transition-all flex items-center justify-between gap-1.5 ${
                active
                  ? "bg-farm-mist border-2 border-farm-emerald text-farm-forest font-bold"
                  : "bg-farm-cream/60 border-farm-border text-farm-charcoal hover:border-farm-sage font-medium"
              }`}
            >
              <span className="text-xs truncate">{zone.name}</span>
              <span
                className={`text-[11px] font-bold shrink-0 ${
                  active ? "text-farm-emerald" : "text-farm-slate"
                }`}
              >
                {formatKoboToNaira(zone.deliveryFeeKobo)}
              </span>
            </button>
          );
        })}
      </div>

      <select
        id="chk-zone-select"
        value={selectedZoneId}
        onChange={(e) => onSelectZone(e.target.value)}
        className="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl bg-farm-cream border border-farm-border text-base sm:text-sm font-semibold text-farm-forest focus:border-farm-emerald"
      >
        {zones.map((zone) => (
          <option key={zone.id} value={zone.id}>
            {zone.name}, {zone.tierName} (
            {formatKoboToNaira(zone.deliveryFeeKobo)} per delivery)
          </option>
        ))}
      </select>
    </div>
  );
}
