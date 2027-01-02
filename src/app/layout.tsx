import type { Metadata, Viewport } from "next";
import "./tailwind.css";
import "./globals.css";
import "./shopping-flow.css";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { BottomTabs } from "@/components/bottom-tabs";
import { NotificationsLive } from "@/components/notifications-live";
import { Providers } from "@/components/providers";
import { RoutineWidgetProvider } from "@/components/routine-launcher";
import { JsonLd } from "@/components/json-ld";
import { organizationJsonLd, websiteJsonLd, defaultOgImage } from "@/lib/seo";
import { siteDescription, siteLegalName, siteName, siteTitle, siteUrl } from "@/lib/site";
// Colours the phone's browser bar to match the top of the site. "cover" lets the
// bottom bars reach the screen edge and pad themselves clear of the home indicator.
export const viewport: Viewport = { themeColor: "#6b263e", viewportFit: "cover" };
// Defaults for every route. There is deliberately no canonical here: a
// canonical set in the root layout is inherited by every page that forgets
// its own (404s included) and points them all at the home page. Pages set
// their own canonical and Open Graph through pageMetadata() in lib/seo.ts.
export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: siteTitle, template: `%s | ${siteName}` },
  description: siteDescription,
  applicationName: siteLegalName,
  formatDetection: { telephone: false, address: false, email: false },
  openGraph: {
    type: "website",
    locale: "en_KE",
    siteName: siteLegalName,
    title: siteTitle,
    description: siteDescription,
    images: [defaultOgImage],
  },
  twitter: { card: "summary_large_image", title: siteTitle, description: siteDescription },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1 },
  },
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    // The attribute lets Next.js skip smooth scrolling when it opens a new page at the top.
    <html lang="en-KE" data-scroll-behavior="smooth">
      <body>
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-100 focus:rounded-lg focus:bg-emmac-berry focus:px-4 focus:py-2.5 focus:text-sm focus:font-semibold focus:text-white"
        >
          Skip to content
        </a>
        <Providers>
          <RoutineWidgetProvider>
            <Header />
            <main id="main">{children}</main>
            <Footer />
            <BottomTabs />
            <NotificationsLive />
          </RoutineWidgetProvider>
        </Providers>
        <JsonLd data={[organizationJsonLd(), websiteJsonLd()]} />
      </body>
    </html>
  );
}
