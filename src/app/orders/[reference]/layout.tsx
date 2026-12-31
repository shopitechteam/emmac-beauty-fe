import type { Metadata } from "next";
import { MobileAppBar } from "@/components/mobile-app-bar";
import "./order-mobile.css";

export const metadata: Metadata = { title: "Your order", robots: { index: false, follow: false } };
export default function PrivateLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <MobileAppBar
        title="Order details"
        titleAs="p"
        backHref="/account?tab=orders"
        backLabel="Back to my orders"
        backToParent
      />
      {children}
    </>
  );
}
