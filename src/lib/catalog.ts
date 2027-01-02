import { getPublicResource } from "./server-api";
import type { Page, Product, ProductCard } from "./types";

const LIMIT = 100;
const AT_ONCE = 5;

/** Every published product, as shown on a card. */
export const getAllProducts = () => readAll<ProductCard>("", false);

/** Every published product in full, options and all, read live. */
export async function getAllProductDetails(): Promise<Product[]> {
  const products = await readAll<Product>("&view=detail", true);
  if (products.some((product) => !product.variants))
    throw new Error("The API does not support products?view=detail yet: deploy it first");
  return products;
}

/**
 * Reads the catalogue page by page. Throws when any page cannot be read, so
 * callers never mistake half a catalogue for the whole one.
 */
async function readAll<T extends ProductCard>(view: string, live: boolean): Promise<T[]> {
  const read = async (page: number) => {
    const result = await getPublicResource<Page<T>>(
      `products?limit=${LIMIT}&page=${page}${view}`,
      live,
    );
    if (!result) throw new Error(`Catalogue page ${page} is missing`);
    return result;
  };
  const first = await read(1);
  const products = [...first.items];
  for (let page = 2; page <= first.meta.pages; page += AT_ONCE) {
    const batch = Array.from({ length: AT_ONCE }, (_, index) => page + index).filter(
      (number) => number <= first.meta.pages,
    );
    for (const result of await Promise.all(batch.map(read))) products.push(...result.items);
  }
  // A product added meanwhile can push another onto the next page twice.
  return [...new Map(products.map((product) => [product.id, product])).values()];
}
