"use client";

import { useEffect, useState } from "react";
import { Truck } from "lucide-react";
import { useAdminStore } from "@/store/useAdminStore";
import { Modal } from "@/components/ui/Modal";

interface RiderAssignModalProps {
  isOpen: boolean;
  title: string;
  subtitle: string;
  targetZoneName?: string;
  initialRiderName?: string;
  riderLoadMap?: Record<string, number>;
  onClose: () => void;
  onAssign: (riderName: string) => void;
}

export function RiderAssignModal({
  isOpen,
  title,
  subtitle,
  targetZoneName,
  initialRiderName,
  riderLoadMap = {},
  onClose,
  onAssign,
}: RiderAssignModalProps) {
  const riders = useAdminStore((s) => s.riders);
  const [selectedRider, setSelectedRider] = useState(
    initialRiderName || riders[0]?.name || ""
  );

  // Sync active rider every time the modal opens for a different drop or zone
  useEffect(() => {
    if (!isOpen) return;
    if (initialRiderName) {
      setSelectedRider(initialRiderName);
      return;
    }
    const zoneMatch = targetZoneName
      ? riders.find((r) => r.assignedZones.includes(targetZoneName))
      : undefined;
    setSelectedRider(zoneMatch?.name || riders[0]?.name || "");
  }, [isOpen, initialRiderName, targetZoneName, riders]);

  function handleConfirm(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedRider) return;
    onAssign(selectedRider);
    onClose();
  }

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      eyebrow="Abuja Dispatch Fleet"
      title={title}
      maxWidthClass="max-w-lg"
    >
      <form onSubmit={handleConfirm} className="space-y-4">
        <p className="text-xs sm:text-sm text-farm-slate">{subtitle}</p>

        {riders.length === 0 ? (
          <div className="p-5 rounded-xl bg-farm-cream border border-farm-border text-xs text-farm-slate text-center">
            No riders in your Abuja fleet yet. Add a rider from the Manage
            Riders panel first.
          </div>
        ) : (
          <div className="space-y-2.5">
            {riders.map((rider) => {
              const active = selectedRider === rider.name;
              const activeDrops = riderLoadMap[rider.name] || 0;
              const matchesZone =
                targetZoneName && rider.assignedZones.includes(targetZoneName);
              return (
                <button
                  key={rider.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedRider(rider.name)}
                  className={`w-full p-3.5 rounded-xl border text-left transition-colors flex items-start justify-between gap-3 ${
                    active
                      ? "bg-farm-mist border-2 border-farm-emerald"
                      : "bg-farm-cream/60 border-farm-border hover:border-farm-sage"
                  }`}
                >
                  <div className="space-y-0.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-bold text-farm-forest flex items-center gap-1.5">
                        <Truck
                          className="w-4 h-4 text-farm-emerald shrink-0"
                          aria-hidden="true"
                        />
                        <span>{rider.name}</span>
                      </p>
                      {matchesZone && (
                        <span className="px-2 py-0.5 rounded-full bg-farm-forest text-white text-[10px] font-semibold">
                          Zone match
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-farm-slate">
                      {rider.vehicle} ({rider.phone})
                    </p>
                    <p className="text-[11px] text-farm-emerald font-medium">
                      Usual zones: {rider.assignedZones.join(", ") || "All Abuja"}
                    </p>
                  </div>

                  <span className="px-2.5 py-1 rounded-full bg-white border border-farm-border text-[11px] font-bold text-farm-forest tabular-nums shrink-0">
                    {activeDrops} drop{activeDrops === 1 ? "" : "s"}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div className="pt-3 border-t border-farm-border flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-white border border-farm-border text-xs font-bold text-farm-slate"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={!selectedRider}
            className="min-h-[44px] px-5 py-2 rounded-xl bg-farm-cta text-white text-xs font-bold disabled:opacity-50"
          >
            Confirm assignment
          </button>
        </div>
      </form>
    </Modal>
  );
}
