import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Your account",
  description: "Manage your Emmac orders, delivery addresses and account details.",
  robots: { index: false, follow: false },
};

export default function AccountLayout({ children }: { children: React.ReactNode }) {
  return children;
}
