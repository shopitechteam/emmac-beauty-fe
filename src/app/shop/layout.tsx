import { connection } from "next/server";
import { ShopShell } from "@/components/shop-shell";
import { getShopChrome } from "./shop-listing";

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  // ShopShell reads the filters from the URL, which only exists at request time.
  await connection();
  const { facets, categoryIntros } = await getShopChrome();
  return (
    <ShopShell facets={facets} categoryIntros={categoryIntros}>
      {children}
    </ShopShell>
  );
}
