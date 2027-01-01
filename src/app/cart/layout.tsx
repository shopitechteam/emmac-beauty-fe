import type { Metadata } from "next";
import { MobileAppBar } from "@/components/mobile-app-bar";
export const metadata: Metadata = { title: "Your bag", robots: { index: false, follow: false } };
export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <MobileAppBar title="Your bag" backHref="/shop" backWithin="/shop" backLabel="Back to shop" />
      {children}
    </>
  );
}
