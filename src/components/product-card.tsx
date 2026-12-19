import Image from "next/image";
import Link from "next/link";
import type { ProductCard as ProductCardType } from "@/lib/types";
import { money } from "@/lib/site";
export function ProductCard({ product }: { product: ProductCardType }) {
  return (
    <article className="product-card">
      <Link
        href={`/products/${product.slug}`}
        className="product-image"
        aria-label={`View ${product.name}`}
      >
        {product.imageUrl ? (
          <Image
            src={product.imageUrl}
            alt={product.name}
            fill
            unoptimized
            sizes="(max-width: 600px) 50vw, 25vw"
          />
        ) : (
          <span className="product-placeholder">
            emmac<span>.</span>
          </span>
        )}
        {!product.inStock && <span className="stock-label">Currently unavailable</span>}
      </Link>
      <div className="product-content">
        <span className="product-brand">{product.brand}</span>
        <Link href={`/products/${product.slug}`}>
          <h3>{product.name}</h3>
        </Link>
        <div className="product-price">
          <strong>{money(product.minPrice)}</strong>
          {product.compareAtPrice && product.compareAtPrice > product.minPrice ? (
            <s>{money(product.compareAtPrice)}</s>
          ) : null}
        </div>
      </div>
    </article>
  );
}
