import type { Metadata, Viewport } from "next";
import { SITE_URL, SITE_NAME, DEFAULT_SOCIAL_IMAGE, safeJsonLd } from "@/lib/seo";
import "./globals.css";
import "./storefront-pages.css";
import "./mobile-storefront.css";

const siteTitle = "Pink Rose Cafe | Manisa El Yapımı Cookie ve Kurabiye";
const siteDescription =
  "Manisa'da Callebaut Belçika çikolatası ve %100 yayık tereyağıyla hazırlanan el yapımı cookie ve kurabiyeler. Ürün kataloğunu inceleyin; ürün ve teslimat bilgileri için WhatsApp üzerinden iletişim kurun.";

export const viewport: Viewport = {
  themeColor: "#fffafc",
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: siteTitle,
  description: siteDescription,
  openGraph: {
    title: siteTitle,
    description: siteDescription,
    url: SITE_URL,
    siteName: SITE_NAME,
    locale: "tr_TR",
    type: "website",
    images: [
      {
        url: DEFAULT_SOCIAL_IMAGE,
        alt: "Pink Rose Gülpembe el yapımı kurabiyesi",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: siteTitle,
    description: siteDescription,
    images: [DEFAULT_SOCIAL_IMAGE],
  },
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

const siteGraphSchema = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": ["Bakery", "Organization"],
      "@id": `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: SITE_URL,
      logo: {
        "@type": "ImageObject",
        url: `${SITE_URL}/favicon.svg`,
      },
      founder: {
        "@type": "Person",
        name: "Arife Betül Boztepe",
      },
      image: `${SITE_URL}${DEFAULT_SOCIAL_IMAGE}`,
      description: siteDescription,
      telephone: "+905075738349",
      priceRange: "₺₺",
      servesCuisine: ["Cookie", "Kurabiye"],
      hasMenu: `${SITE_URL}/kurabiyeler`,
      address: {
        "@type": "PostalAddress",
        addressLocality: "Manisa",
        addressRegion: "Manisa",
        addressCountry: "TR",
      },
      areaServed: [
        { "@type": "City", name: "Manisa" },
        { "@type": "City", name: "İzmir" },
      ],
      sameAs: ["https://www.instagram.com/pinkrosecafe.tr/"],
      contactPoint: {
        "@type": "ContactPoint",
        telephone: "+905075738349",
        contactType: "customer service",
        areaServed: ["Manisa", "İzmir"],
        availableLanguage: ["Turkish", "English"],
      },
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      url: SITE_URL,
      name: SITE_NAME,
      inLanguage: ["tr-TR", "en"],
      publisher: { "@id": `${SITE_URL}/#organization` },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="tr">
      <body className="antialiased">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: safeJsonLd(siteGraphSchema) }}
        />
        {children}
      </body>
    </html>
  );
}
