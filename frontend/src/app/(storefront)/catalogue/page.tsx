import type { Metadata } from "next";
import { CatalogueClient } from "@/components/storefront/CatalogueClient";
import {
  getStorefrontCatalogue,
  getStorefrontLogistics,
} from "@/lib/serverData";

export const metadata: Metadata = {
  title: "Curated Boxes & Produce Catalogue | Farm Rich Abuja",
  description:
    "Browse curated weekly Nigerian fresh produce boxes (FM1 to FM4) and individual market packs with 4-week price-locked subscriptions.",
};

export default async function CataloguePage() {
  const [catalogue, logistics] = await Promise.all([
    getStorefrontCatalogue(),
    getStorefrontLogistics(),
  ]);

  return (
    <CatalogueClient
      boxes={catalogue.boxes}
      individualItems={catalogue.items}
      serverCutoffIso={logistics.nextCutoffIso}
    />
  );
}
