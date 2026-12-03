import { LandingClient } from "@/components/storefront/LandingClient";
import {
  getStorefrontCatalogue,
  getStorefrontLogistics,
} from "@/lib/serverData";

export default async function HomePage() {
  const [catalogue, logistics] = await Promise.all([
    getStorefrontCatalogue(),
    getStorefrontLogistics(),
  ]);

  return (
    <LandingClient
      boxes={catalogue.boxes}
      individualItems={catalogue.items}
      slots={logistics.slots}
      zones={logistics.zones}
    />
  );
}
