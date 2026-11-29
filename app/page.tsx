import type { Metadata } from "next";
import Storefront from "./storefront";
import { catalog } from "@/db/store";
import { buildPageMetadata } from "@/lib/seo";

const title = "Manisa'da El Yapımı Cookie ve Kurabiye | Pink Rose Cafe";
const description =
  "Manisa'da Callebaut Belçika çikolatası ve %100 yayık tereyağıyla hazırlanan el yapımı cookie çeşitlerini keşfet. Ücretsiz gel-al, Manisa ve İzmir'e ücretli teslimat.";

export const metadata: Metadata = buildPageMetadata({
  title,
  description,
  path: "",
  imageAlt: "Pink Rose Gülpembe el yapımı kurabiyesi",
});

export const dynamic = "force-dynamic";

export default async function Page() {
  let initialCatalog;
  try {
    initialCatalog = await catalog();
  } catch {
    initialCatalog = undefined;
  }
  return <Storefront initialCatalog={initialCatalog} />;
}
