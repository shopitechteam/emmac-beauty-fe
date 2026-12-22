import { business, money } from "./site";
import type { DeliveryOption } from "./types";

export type DeliveryInfo = { freeDeliveryThreshold?: number; options: DeliveryOption[] };
export type Faq = { q: string; a: string; link?: { href: string; label: string } };
export type FaqSection = { title: string; items: Faq[] };

/** Used when the delivery API cannot be reached; mirrors the zones the API serves. */
const fallbackDelivery =
  "Yes. Delivery is free on every order in Nyahururu and its surroundings, KSh 200 or free on orders of KSh 1,500 or more to Nyeri, Nakuru, Rumuruti, Ol Kalou and Gilgil, and KSh 350 by courier elsewhere in Kenya on orders of KSh 5,000 or more. You choose your area at checkout and see the fee before you pay.";

/** "Nyeri, Nakuru… or Gilgil: KSh 200, free on orders of KSh 1,500 or more, in 1–2 days." */
function zoneSentence(option: DeliveryOption) {
  const fee =
    option.price === 0
      ? "free on every order"
      : option.freeFrom
        ? `${money(option.price)}, or free on orders of ${money(option.freeFrom)} or more`
        : option.minOrder
          ? `${money(option.price)} on orders of ${money(option.minOrder)} or more`
          : money(option.price);
  // "1–2 days" → "in 1–2 days"; "Same day" or "Today" → "same day" / "today".
  const eta = option.eta
    ? /^\d/.test(option.eta)
      ? `, in ${option.eta}`
      : `, ${option.eta.toLowerCase()}`
    : "";
  return `${option.label}: ${fee}${eta}.`;
}

/**
 * Questions shoppers (and answer engines) ask, answered in plain sentences that
 * stand on their own. Delivery answers come from the same delivery options the
 * checkout uses, so the FAQ never promises something checkout does not offer.
 * Used by /faq (page and FAQPage structured data) and /llms.txt.
 */
export function buildFaq(delivery: DeliveryInfo | null): FaqSection[] {
  const pickup = delivery?.options.find((option) => option.isPickup);
  const zones = delivery?.options.filter((option) => !option.isPickup) ?? [];
  const hours = business.openingHours.label;

  return [
    {
      title: "Delivery and pickup",
      items: [
        {
          q: "Where is the Emmac shop?",
          a: `Emmac Beauty is in ${business.streetAddress}, ${business.locality}, Kenya. Look for the Emmac Beauty sign. We are open ${hours}.`,
        },
        {
          q: "What are Emmac's opening hours?",
          a: `The Emmac Beauty shop in ${business.locality} is open ${hours}. You can order online at any time.`,
        },
        {
          q: "Where does Emmac deliver, and how much does it cost?",
          a: zones.length
            ? `Emmac delivers across Kenya. ${zones.map(zoneSentence).join(" ")} You choose your area at checkout and see the fee before you pay.`
            : fallbackDelivery,
        },
        {
          q: "Is delivery free?",
          a: zones.length
            ? [
                ...zones
                  .filter((option) => option.price === 0)
                  .map((option) => `Delivery to ${option.label} is free on every order.`),
                ...zones
                  .filter((option) => option.price > 0 && option.freeFrom)
                  .map(
                    (option) =>
                      `Delivery to ${option.label} is free on orders of ${money(option.freeFrom ?? 0)} or more.`,
                  ),
                ...zones
                  .filter((option) => option.price > 0 && !option.freeFrom)
                  .map(
                    (option) =>
                      `${option.label} delivery costs ${money(option.price)}${option.minOrder ? ` on orders of ${money(option.minOrder)} or more` : ""}.`,
                  ),
                "Pickup from the shop is always free.",
              ].join(" ")
            : fallbackDelivery,
        },
        {
          q: "Can I collect my order from the shop?",
          a: `Yes. Choose ${pickup ? `“${pickup.label}”` : "pickup"} at checkout and collect your order from our shop in ${business.locality}, ${hours}. Pickup is free, and you can pay with M-Pesa or cash when you collect.`,
        },
      ],
    },
    {
      title: "Payment",
      items: [
        {
          q: "Can I pay with M-Pesa?",
          a: "Yes. Enter your M-Pesa phone number at checkout and complete the prompt on your phone. Your order page shows when payment is confirmed.",
        },
        {
          q: "Can I pay in cash or on delivery?",
          a: `Delivered orders are paid with M-Pesa. If you pick up from our shop in ${business.locality}, you can pay by M-Pesa or cash when you collect.`,
        },
        {
          q: "Are prices shown in Kenyan shillings?",
          a: "Yes. Every price on Emmac is in Kenyan shillings (KES), and checkout shows your full total, delivery included, before you pay.",
        },
      ],
    },
    {
      title: "Products and routines",
      items: [
        {
          q: "If a product shows as in stock, is it really available?",
          a: `Yes. If a product shows as in stock, it is on our shelf in ${business.locality}. The moment you order, we set it aside for you.`,
        },
        {
          q: "Does Emmac sell skincare for men?",
          a: "Yes. Emmac has a shelf for men too: body lotion that sinks in without the shine, and simple care for face and skin, with routines that take two minutes.",
          link: { href: "/routine?for=him", label: "Find a routine for him" },
        },
        {
          q: "How do I choose the right skincare routine?",
          a: "Use the Emmac skin guide. Answer a few quick questions about your skin and, in under a minute, it suggests a routine and the products to go with it.",
          link: { href: "/routine", label: "Start the skin guide" },
        },
      ],
    },
    {
      title: "Your order",
      items: [
        {
          q: "How do I check my order?",
          a: "After placing an order, keep your order reference. Sign in with the account you used at checkout to see the latest order and payment status.",
          link: { href: "/account", label: "Go to your account" },
        },
      ],
    },
  ];
}
