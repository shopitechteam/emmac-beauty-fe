import type { RoutineChatSummary, RoutineTurn } from "@/lib/routine-advisor";
import type {
  AccountUser,
  AppNotification,
  Cart,
  DeliveryOption,
  NotificationPreferences,
  Order,
  OrderSummary,
  ProductCard,
  Review,
  SavedAddress,
} from "@/lib/types";

/**
 * Stand-in data for `Skeleton`. Nobody can read it: only its length and shape
 * show, so keep it typical of what the API returns.
 */

const at = "2026-01-05T09:00:00Z";
const pixel = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
const names = ["Brow Pomade", "Hyaluronic Gel Moisturiser", "Shea Beard Balm", "Cuticle Oil"];

/** Links to sample items lead nowhere, so they must not be prefetched. */
export const isSample = (id: string) => id.startsWith("sample-");

export const sampleProducts = (count: number): ProductCard[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `sample-${index}`,
    name: names[index % names.length],
    slug: "sample",
    brand: "Petal & Clay",
    imageUrl: pixel,
    minPrice: 1200,
    inStock: true,
    variantCount: 3,
    ratingAverage: 4.5,
    reviewCount: 6,
  }));

export const sampleUser: AccountUser = {
  id: "sample-user",
  email: "customer@example.com",
  firstName: "Customer",
  lastName: "Name",
  phone: "0712345678",
  createdAt: at,
};

const address = (index: number): SavedAddress => ({
  id: `sample-${index}`,
  label: "Home",
  firstName: "Customer",
  lastName: "Name",
  phone: "0712345678",
  addressLine: "Kenyatta Avenue, opposite the market",
  town: "Nyahururu",
  county: "Laikipia",
  isDefault: index === 0,
});
export const sampleAddresses = [address(0), address(1)];

export const sampleCart: Cart = {
  id: "sample-cart",
  lines: names.slice(0, 2).map((name, index) => ({
    id: `sample-${index}`,
    productId: "",
    variantId: "",
    slug: "sample",
    name,
    brand: "Petal & Clay",
    imageUrl: pixel,
    unitPrice: 1200,
    quantity: 1,
    lineTotal: 1200,
    availableStock: 20,
    issues: [],
    attributes: [{ value: "200 ml" }],
  })),
  totals: { subtotal: 2400, deliveryFee: 0, total: 2400, itemCount: 2 },
  isCheckoutable: true,
  deliveryOptionId: "sample-0",
};

export const sampleDelivery: DeliveryOption[] = [
  ["Nyahururu and surroundings", "Free delivery on every order in the surrounding area"],
  ["Nyeri, Nakuru, Rumuruti, Ol Kalou or Gilgil", "KSh 200, free on orders of KSh 1,500 or more"],
  ["Rest of Kenya", "Courier delivery for orders of KSh 5,000"],
  [
    "Pick up at our shop",
    "Collect from Emmac Beauty in Mairo Inya, on the outskirts of Nyahururu, near the 4NTE and tuktuk stages. Look for the Emmac Beauty sign.",
  ],
].map(([label, description], index) => ({
  id: `sample-${index}`,
  label,
  description,
  price: 0,
  eta: "1–2 days",
  isPickup: false,
}));

export const sampleOrder: Order = {
  id: "sample-order",
  reference: "EMM-000000",
  status: "processing",
  items: sampleCart.lines.map(({ id, name, imageUrl, quantity, lineTotal }) => ({
    id,
    productId: "",
    variantId: "",
    name,
    imageUrl,
    quantity,
    lineTotal,
  })),
  totals: { subtotal: 2400, deliveryFee: 0, total: 2400 },
  payment: {
    method: "mpesa",
    status: "paid",
    paidAt: at,
    receipt: "SAMPLE0000",
    events: [
      { type: "prompt_sent", at, message: "We sent a payment prompt to your phone." },
      { type: "paid", at, message: "M-Pesa confirmed your payment." },
    ],
  },
  delivery: { label: "Nyahururu and surroundings", address: { ...address(0), isDefault: "" } },
  document: "receipt",
  createdAt: at,
};

export const sampleOrders = (count: number): OrderSummary[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `sample-${index}`,
    reference: "EMM-000000",
    status: "processing",
    paymentStatus: "paid",
    paymentMethod: "mpesa",
    total: 2400,
    itemCount: 2,
    previewName: names[index % names.length],
    createdAt: at,
  }));

export const sampleNotifications: AppNotification[] = Array.from({ length: 4 }, (_, index) => ({
  id: `sample-${index}`,
  type: "order.shipped",
  topic: "orders",
  title: "Your order is on its way",
  body: "Order EMM-000000 has left our shop and will reach you soon.",
  href: "/account",
  readAt: at,
  createdAt: at,
}));

export const samplePreferences: NotificationPreferences = {
  email: { available: true, to: sampleUser.email, orders: true, stock: true },
  sms: { available: false, to: "", orders: false, stock: false },
};

export const sampleReviews = (count: number): Review[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `sample-${index}`,
    productId: "",
    userId: "",
    rating: 5,
    comment: "Lovely texture and it lasts all day. I would happily buy this one again.",
    verifiedPurchase: true,
    images: [],
    videos: [],
    likeCount: 2,
    dislikeCount: 0,
    userHasLiked: false,
    userHasDisliked: false,
    replies: [],
    user: { name: "Customer Name" },
    status: "published",
    createdAt: at,
  }));

export const sampleChats = (count: number): RoutineChatSummary[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `sample-${index}`,
    title: "Build me a simple skincare routine",
    updatedAt: at,
  }));

export const sampleTurns: RoutineTurn[] = [
  {
    id: "sample-0",
    text: "Build me a simple skincare routine",
    reply: {
      message:
        "Here is a simple daily routine to keep your skin clean, soft and protected. Start with a gentle cleanser, follow with a light moisturiser, and finish with sunscreen every morning. What is your skin type?",
      suggestions: [],
      products: ["Green Tea Foaming Cleanser", "Hyaluronic Gel Moisturiser"].map((name) => ({
        name,
        href: "/shop",
        price: "KSh 1,200",
        reason: "Gently cleans and keeps skin feeling soft and comfortable.",
      })),
    },
  },
];
