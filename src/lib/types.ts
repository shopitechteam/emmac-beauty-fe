export type ApiEnvelope<T> =
  { success: true; data: T } | { success: false; error: { code: string; message: string } };
export type StockState = "in" | "low" | "out" | "onRequest";

export type ProductCard = {
  id: string;
  name: string;
  slug: string;
  brand: string;
  brandSlug?: string;
  imageUrl: string;
  minPrice: number;
  maxPrice?: number;
  compareAtPrice?: number;
  inStock: boolean;
  stockState?: StockState;
  isFeatured?: boolean;
  variantCount?: number;
  categoryId?: string;
  ratingAverage?: number;
  reviewCount?: number;
  isOnSale?: boolean;
  discountPercent?: number;
  /** Last change to the product, for the sitemap. Missing from older API versions. */
  updatedAt?: string;
};
export type Variant = {
  id: string;
  sku: string;
  price: number;
  compareAtPrice: number;
  stock: number;
  stockState?: StockState;
  isActive: boolean;
  isOnRequest: boolean;
  /** The manufacturer's barcode, when staff scanned a real one. Never a shop-made code. */
  gtin?: string;
  imageUrls: string[];
  /** The same pictures with the alt text staff wrote for them. */
  images?: Array<{ url: string; alt?: string }>;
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
  /** Optional overrides staff can set in the admin for search results. */
  seoTitle?: string;
  seoDescription?: string;
  tags?: string[];
  publishedAt?: string;
};
export type Category = {
  id: string;
  name: string;
  slug: string;
  imageUrl?: string;
  imageAlt?: string;
  description?: string;
  parentId?: string | null;
  level?: number;
  isActive?: boolean;
  updatedAt?: string;
};
export type CatalogFacets = {
  total: number;
  categories: Array<{
    id: string;
    name: string;
    slug: string;
    parentId?: string;
    level: number;
    count: number;
  }>;
  brands: Array<{ name: string; slug: string; count: number }>;
  price: { min: number; max: number };
  counts: { inStock: number; onSale: number; reviewed: number };
};
export type Brand = { id: string; name: string; slug: string; logoUrl?: string };
export type Page<T> = {
  items: T[];
  meta: { page: number; limit: number; total: number; pages: number; hasNextPage: boolean };
};
export type Review = {
  id: string;
  productId: string;
  userId: string;
  rating: number;
  comment: string;
  verifiedPurchase: boolean;
  images: string[];
  videos: string[];
  likeCount: number;
  dislikeCount: number;
  userHasLiked: boolean;
  userHasDisliked: boolean;
  replies: Array<{
    id: string;
    comment: string;
    userType: string;
    createdAt: string;
    user: { name: string };
  }>;
  user: { name: string; picture?: string };
  status: string;
  createdAt: string;
};
export type ReviewStats = {
  productId: string;
  averageRating: number;
  totalReviews: number;
  oneStar: number;
  twoStars: number;
  threeStars: number;
  fourStars: number;
  fiveStars: number;
  verifiedCount: number;
  withPhotos: number;
  recommendPercent: number;
};
export type ReviewEligibility = { canReview: boolean; reason: string; hasPurchased: boolean };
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
  /** What can still be bought; the bag itself holds no stock. */
  availableStock: number;
  isOnRequest?: boolean;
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
  /** Orders with at least this subtotal deliver free; 0 means never free. */
  freeFrom?: number;
  /** Smallest subtotal this option accepts; 0 means no minimum. */
  minOrder?: number;
  /** Counties (and common town names) served; empty means anywhere. */
  areas?: string[];
};
export type PaymentEvent = {
  type: "prompt_sent" | "prompt_failed" | "paid" | "failed" | "needs_review" | "receipt" | string;
  at: string;
  message: string;
};
export type OrderPayment = {
  method: string;
  status: "pending" | "paid" | "failed" | "needs_review" | string;
  phone?: string;
  receipt?: string;
  paidAt?: string | null;
  promptedAt?: string | null;
  failureReason?: string;
  /** Why a payment is under review: unconfirmed, push_unknown, mismatch or late. */
  reviewKind?: string;
  events?: PaymentEvent[];
  /** Money sent back, recorded by Emmac once sent. */
  refunds?: Array<{
    id: string;
    amount: number;
    method: "mpesa" | "cash";
    reference?: string;
    at: string;
  }>;
  refundedTotal?: number;
};
export type OrderShipment = {
  carrier?: string;
  riderName?: string;
  riderPhone?: string;
  trackingNumber?: string;
  dispatchedAt?: string;
};
export type Order = {
  id: string;
  reference: string;
  status: string;
  items: Array<{
    id: string;
    productId: string;
    variantId: string;
    name: string;
    imageUrl: string;
    quantity: number;
    lineTotal: number;
  }>;
  totals: { subtotal: number; deliveryFee: number; total: number };
  payment: OrderPayment;
  delivery: {
    label: string;
    isPickup?: boolean;
    address: Record<string, string>;
    shipment?: OrderShipment;
    /** Deliveries that did not reach the customer, with the reason. */
    attempts?: Array<{ at: string; reason: string; message: string }>;
  };
  returns?: Array<{
    id: string;
    amount: number;
    reason: string;
    at: string;
    lines: Array<{ itemId: string; quantity: number }>;
  }>;
  /** The PDF the customer can download: none for an order that was never paid. */
  document?: "receipt" | "confirmation" | "";
  /** Money Emmac owes back and has not sent yet. */
  refundDue?: number;
  cancelledAt?: string | null;
  cancellationReason?: string;
  createdAt: string;
};
export type OrderSummary = {
  id: string;
  reference: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  total: number;
  itemCount: number;
  /** The first item's name. */
  previewName?: string;
  trackingNumber?: string;
  createdAt: string;
};
export type SavedAddress = {
  id: string;
  label: string;
  firstName: string;
  lastName: string;
  phone: string;
  addressLine: string;
  town: string;
  county: string;
  isDefault: boolean;
};
export type AccountUser = {
  hasPassword?: boolean;
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string;
  createdAt: string;
};
export type AuthData = {
  user: AccountUser;
  tokens: { accessToken: string; refreshToken: string };
};
export type AppNotification = {
  id: string;
  type: string;
  topic: "orders" | "stock";
  title: string;
  body: string;
  /** A path on this site. */
  href: string;
  imageUrl?: string;
  readAt: string | null;
  createdAt: string;
};
export type StockAlerts = {
  items: Array<{
    productId: string;
    variantId: string;
    name: string;
    brand: string;
    label: string;
    imageUrl: string;
    /** Empty when the item is no longer sold. */
    href: string;
    createdAt: string;
  }>;
  /** Where back-in-stock news will be sent; empty for a channel that is off. */
  reach: { email: string; sms: string; smsAvailable: boolean };
};
type ChannelPreferences = {
  /** Whether the shop has this channel set up. */
  available: boolean;
  to: string;
  orders: boolean;
  stock: boolean;
};
export type NotificationPreferences = { email: ChannelPreferences; sms: ChannelPreferences };
