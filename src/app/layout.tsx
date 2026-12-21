import type { Metadata, Viewport } from "next";
import "./tailwind.css";
import "./globals.css";
import "./shopping-flow.css";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { Providers } from "@/components/providers";
import { JsonLd } from "@/components/json-ld";
import { siteDescription, siteName, siteUrl } from "@/lib/site";
// Colours the phone's browser bar to match the top of the site.
export const viewport: Viewport = { themeColor: "#6b263e" };
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Emmac | Beauty for every version of you", template: "%s | Emmac" },
  description: siteDescription,
  applicationName: siteName,
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    locale: "en_KE",
    siteName,
    title: "Emmac | Beauty for every version of you",
    description: siteDescription,
    url: siteUrl,
    images: [{ url: "/images/hero.jpg", width: 1600, height: 900, alt: "Emmac beauty editorial" }],
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-KE">
      <body>
        <Providers>
          <Header />
          <main id="main">{children}</main>
          <Footer />
        </Providers>
        <JsonLd
          data={{
            "@context": "https://schema.org",
            "@type": "Organization",
            name: "Emmac",
            url: siteUrl,
            logo: `${siteUrl}/icon.svg`,
            description: siteDescription,
            areaServed: { "@type": "Country", name: "Kenya" },
          }}
        />
      </body>
    </html>
  );
}
