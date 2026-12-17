import type { Metadata } from "next";
import CatalogStorefront from "@/components/catalog-storefront";
import { catalog } from "@/db/store";
import { seed } from "@/lib/seed";
import { buildPageMetadata } from "@/lib/seo";

const title = "Manisa'da El Yapımı Cookie ve Kurabiye | Pink Rose Cafe";
const description = "Callebaut Belçika çikolatası ve %100 yayık tereyağıyla hazırlanan el yapımı cookie çeşitlerini ve ürün içeriklerini keşfet. Ürün bilgileri için WhatsApp üzerinden iletişim kurun.";

export const metadata: Metadata = buildPageMetadata({ title, description, path: "", imageAlt: "Pink Rose Gülpembe el yapımı kurabiyesi" });
export const dynamic = "force-dynamic";

export default async function Page() {
  let initialCatalog;
  try { initialCatalog = await catalog(); } catch { initialCatalog = undefined; }
  return <CatalogStorefront catalog={initialCatalog || seed} mode="home" />;
}
