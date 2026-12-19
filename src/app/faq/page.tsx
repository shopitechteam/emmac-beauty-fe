import type { Metadata } from "next";
import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
export const metadata: Metadata = {
  title: "Delivery and payment questions",
  description:
    "Clear answers about shopping with Emmac in Kenya, delivery options, M-Pesa and order status.",
  alternates: { canonical: "/faq" },
};
const questions = [
  {
    q: "Where does Emmac deliver?",
    a: "Emmac offers delivery options in Kenya. Available choices and the delivery fee are shown at checkout for your location.",
  },
  {
    q: "Can I pay with M-Pesa?",
    a: "Yes, when M-Pesa checkout is available. Enter your M-Pesa phone number at checkout and complete the prompt on your phone. Your order page will show when payment is confirmed.",
  },
  {
    q: "Can I pay when my order arrives?",
    a: "Cash on delivery is available as a checkout option. The available delivery and payment choices appear before you place your order.",
  },
  {
    q: "How do I check my order?",
    a: "After placing an order, keep your order reference. Sign in with the account you used at checkout to view the latest order and payment status.",
  },
];
export default function FaqPage() {
  return (
    <>
      <div className="page-intro">
        <div className="container">
          <span className="eyebrow">Here to help</span>
          <h1>
            Good questions, <em>clear answers.</em>
          </h1>
          <p>Everything you need to know about your Emmac order.</p>
        </div>
      </div>
      <section className="section container faq-list">
        {questions.map((item) => (
          <article key={item.q}>
            <h2>{item.q}</h2>
            <p>{item.a}</p>
          </article>
        ))}
        <p>
          Need to start an order?{" "}
          <Link href="/shop" className="underlined-link">
            Explore the collection →
          </Link>
        </p>
      </section>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: questions.map((item) => ({
            "@type": "Question",
            name: item.q,
            acceptedAnswer: { "@type": "Answer", text: item.a },
          })),
        }}
      />
    </>
  );
}
