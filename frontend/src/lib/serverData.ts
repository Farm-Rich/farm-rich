import {
  ABUJA_ZONES,
  CURATED_BOXES,
  DELIVERY_SLOTS,
  INDIVIDUAL_ITEMS,
  type CuratedBox,
  type DeliverySlot,
  type DeliveryZone,
  type IndividualProduceItem,
} from "@/lib/catalogData";
import { getNextThursdayCutoffWAT } from "@/lib/format";
import type { ApiResponse, CataloguePayload, LogisticsPayload } from "@/lib/api";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000/api/v1";

async function fetchJsonWithTimeout<T>(
  endpoint: string,
  revalidateSeconds: number,
  timeoutMs: number = 1200
): Promise<T | null> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(`${API_BASE_URL}${endpoint}`, {
      signal: controller.signal,
      next: { revalidate: revalidateSeconds },
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as ApiResponse<T>;
    if (!payload.success || !payload.data) return null;
    return payload.data;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export interface StorefrontCatalogueData {
  boxes: CuratedBox[];
  items: IndividualProduceItem[];
  source: "api" | "fallback";
}

export interface StorefrontLogisticsData {
  zones: DeliveryZone[];
  slots: DeliverySlot[];
  nextCutoffIso: string;
  source: "api" | "fallback";
}

/**
 * Loads curated boxes & individual produce from the Express backend (/api/v1/catalogue)
 * with graceful fallback while backend services are offline during frontend development.
 */
export async function getStorefrontCatalogue(): Promise<StorefrontCatalogueData> {
  const live = await fetchJsonWithTimeout<CataloguePayload>("/catalogue", 60);
  if (live && live.boxes.length > 0) {
    return {
      boxes: live.boxes,
      items: live.items,
      source: "api",
    };
  }

  return {
    boxes: CURATED_BOXES,
    items: INDIVIDUAL_ITEMS,
    source: "fallback",
  };
}

/**
 * Loads Abuja delivery zones, live slot capacities, and authoritative WAT cut-off
 * from the Express backend (/api/v1/logistics/availability).
 */
export async function getStorefrontLogistics(): Promise<StorefrontLogisticsData> {
  const live = await fetchJsonWithTimeout<LogisticsPayload>(
    "/logistics/availability",
    30
  );
  if (live && live.zones.length > 0 && live.slots.length > 0) {
    return {
      zones: live.zones,
      slots: live.slots,
      nextCutoffIso: live.nextCutoffIso,
      source: "api",
    };
  }

  return {
    zones: ABUJA_ZONES,
    slots: DELIVERY_SLOTS,
    nextCutoffIso: getNextThursdayCutoffWAT(new Date()).toISOString(),
    source: "fallback",
  };
}
