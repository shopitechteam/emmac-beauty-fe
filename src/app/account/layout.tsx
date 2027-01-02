import type { Metadata } from "next";
import { connection } from "next/server";
import "./account.css";

export const metadata: Metadata = {
  title: "Your account",
  description: "Manage your Emmac orders, delivery addresses and account details.",
  robots: { index: false, follow: false },
};

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  // Render per request, so the first paint already knows which tab was asked for.
  await connection();
  return <div className="account-route">{children}</div>;
}
