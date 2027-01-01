import Link from "next/link";
import { JsonLd } from "@/components/json-ld";
import { MobileAppBar } from "@/components/mobile-app-bar";
import { buildFaq, type DeliveryInfo } from "@/lib/faq";
import { getPublic } from "@/lib/server-api";
import { breadcrumbJsonLd, pageMetadata, websiteId } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site";

export const metadata = pageMetadata({
  title: "Delivery, Payment & Order FAQs",
  description:
    "Answers to common questions about shopping at Emmac: delivery across Kenya, free delivery, shop pickup in Nyahururu, M-Pesa and cash payment, stock and orders.",
  path: "/faq",
});

export default async function FaqPage() {
  const sections = buildFaq(await getPublic<DeliveryInfo>("delivery-options"));
  const url = absoluteUrl("/faq");
  return (
    <>
      <MobileAppBar title="Help & FAQs" backHref="/" />
      <div className="page-intro faq-intro">
        <div className="container">
          <span className="eyebrow">Here to help</span>
          <h1>
            Good questions, <em>clear answers.</em>
          </h1>
          <p>Everything you need to know about delivery, payment and your Emmac order.</p>
        </div>
      </div>
      <div className="section container faq-list">
        {sections.map((section, index) => (
          <section key={section.title} aria-labelledby={`faq-section-${index}`}>
            <h2 id={`faq-section-${index}`}>{section.title}</h2>
            {section.items.map((item) => (
              <article key={item.q}>
                <h3>{item.q}</h3>
                <p>
                  {item.a}
                  {item.link && (
                    <>
                      {" "}
                      <Link href={item.link.href} className="underlined-link">
                        {item.link.label}
                      </Link>
                    </>
                  )}
                </p>
              </article>
            ))}
          </section>
        ))}
        <p>
          Need to start an order?{" "}
          <Link href="/shop" className="underlined-link">
            Explore the collection →
          </Link>
        </p>
      </div>
      <JsonLd
        data={[
          {
            "@type": "FAQPage",
            "@id": `${url}#faq`,
            url,
            name: "Emmac delivery, payment and order FAQs",
            inLanguage: "en-KE",
            isPartOf: { "@id": websiteId },
            mainEntity: sections
              .flatMap((section) => section.items)
              .map((item) => ({
                "@type": "Question",
                name: item.q,
                acceptedAnswer: { "@type": "Answer", text: item.a },
              })),
          },
          breadcrumbJsonLd([
            { name: "Home", path: "/" },
            { name: "FAQs", path: "/faq" },
          ]),
        ]}
      />
    </>
  );
}
