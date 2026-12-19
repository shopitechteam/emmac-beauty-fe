export type ApiEnvelope<T> =
  { success: true; data: T } | { success: false; error: { code: string; message: string } };
export type ProductCard = {
  id: string;
  name: string;
  slug: string;
  brand: string;
  imageUrl: string;
  minPrice: number;
  compareAtPrice?: number;
  inStock: boolean;
  stockState?: string;
  isFeatured?: boolean;
  variantCount?: number;
};
export type Variant = {
  id: string;
  sku: string;
  price: number;
  compareAtPrice: number;
  stock: number;
  isActive: boolean;
  isOnRequest: boolean;
  imageUrls: string[];
  video?: { url: string; posterUrl?: string } | null;
  attributes: Array<{ name?: string; value?: string }>;
};
export type Product = ProductCard & {
  description: string;
  shortDescription?: string;
  variants: Variant[];
  heroImageUrl: string;
  category?: { id: string };
  specifications?: Array<Record<string, string>>;
};
export type Category = {
  id: string;
  name: string;
  slug: string;
  imageUrl?: string;
  description?: string;
};
export type Brand = { id: string; name: string; slug: string; logoUrl?: string };
export type Page<T> = {
  items: T[];
  meta: { page: number; limit: number; total: number; pages: number; hasNextPage: boolean };
};
export type CartLine = {
  id: string;
  productId: string;
  variantId: string;
  slug: string;
  name: string;
  brand: string;
  imageUrl: string;
  unitPrice: number;
  quantity: number;
  lineTotal: number;
  availableStock: number;
  issues: string[];
  attributes: Array<{ name?: string; value?: string }>;
};
export type Cart = {
  id: string;
  lines: CartLine[];
  totals: {
    subtotal: number;
    deliveryFee: number;
    total: number;
    itemCount: number;
    amountToFreeDelivery?: number;
  };
  isCheckoutable: boolean;
  deliveryOptionId: string;
};
export type DeliveryOption = {
  id: string;
  label: string;
  description: string;
  price: number;
  eta: string;
  isPickup: boolean;
};
export type Order = {
  id: string;
  reference: string;
  status: string;
  items: Array<{ id: string; name: string; imageUrl: string; quantity: number; lineTotal: number }>;
  totals: { subtotal: number; deliveryFee: number; total: number };
  payment: { method: string; status: string; receipt?: string; failureReason?: string };
  delivery: { label: string; address: Record<string, string> };
  createdAt: string;
};
export type OrderSummary = {
  id: string;
  reference: string;
  status: string;
  paymentStatus: string;
  total: number;
  itemCount: number;
  createdAt: string;
};
export type AuthData = {
  user: { id: string; email: string; firstName: string };
  tokens: { accessToken: string; refreshToken: string };
};
