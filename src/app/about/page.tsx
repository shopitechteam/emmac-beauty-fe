import Image from "next/image";
import Link from "next/link";
import { ArrowRight, HeartHandshake, PackageCheck, Smartphone, Truck } from "lucide-react";
import { JsonLd } from "@/components/json-ld";
import { MobileAppBar } from "@/components/mobile-app-bar";
import { RoutineLauncher } from "@/components/routine-launcher";
import { organizationId, pageMetadata, websiteId } from "@/lib/seo";
import { absoluteUrl } from "@/lib/site";

const description =
  "Emmac Beauty is a beauty shop in Nyahururu, Kenya. Skincare, makeup and everyday beauty essentials, with free delivery around Nyahururu, M-Pesa payment and pickup from our shop.";

export const metadata = pageMetadata({
  title: "Our Story: Your Beauty Shop in Nyahururu",
  description,
  path: "/about",
  images: [
    {
      url: "/images/our-story.jpg",
      width: 1672,
      height: 941,
      alt: "Holding a jar of cream from the Emmac shelf",
    },
  ],
});

const promises = [
  {
    icon: Truck,
    title: "Free delivery close to home",
    text: "Free on every order in Nyahururu and its surroundings. Free over KSh 1,500 to Nyeri, Nakuru, Rumuruti, Ol Kalou and Gilgil. Further afield, a courier delivers orders over KSh 5,000 for KSh 350.",
  },
  {
    icon: Smartphone,
    title: "Pay the way you already do",
    text: "Pay with M-Pesa on your phone, or pick up from our shop and pay there. Every payment is recorded on your order, so you always know where it stands.",
  },
  {
    icon: PackageCheck,
    title: "Stock you can count on",
    text: "If a product shows as in stock, it is on our shelf. The moment you order, we set it aside for you.",
  },
  {
    icon: HeartHandshake,
    title: "Real people, close by",
    text: "A question about a product, a shade or an order? You are talking to a shop in Nyahururu, not a call centre.",
  },
];

export default function AboutPage() {
  return (
    <>
      {/* The intro below keeps the page's h1, so the bar's title is plain text. */}
      <MobileAppBar title="Our story" titleAs="p" backHref="/" />
      <div className="page-intro">
        <div className="container">
          <span className="eyebrow max-[760px]:hidden!">Our story</span>
          <h1>
            Beauty, close to <em>home.</em>
          </h1>
          <p>
            Emmac is a beauty shop in Nyahururu. We bring skincare, makeup and everyday essentials
            to your door, with the care you would expect from a shop down the road.
          </p>
        </div>
      </div>
      <section className="container about-layout section">
        <div className="about-image">
          <Image
            src="/images/our-story.jpg"
            alt="Holding a jar of cream from the Emmac shelf"
            fill
            sizes="(max-width: 800px) 100vw, 50vw"
          />
        </div>
        <div>
          <span className="eyebrow">Hello, we’re Emmac</span>
          <h2>
            Good beauty shouldn’t be <em>far away.</em>
          </h2>
          <p>
            Finding products you can trust shouldn’t mean a trip to Nairobi, or a gamble on a seller
            you have never heard of. The right serum, the right shade and the small luxuries that
            make your day should be within easy reach, wherever you live.
          </p>
          <p>
            So we built Emmac here in Nyahururu. We choose every product the way we would recommend
            one to a friend: does it work, is it worth the price, and would we use it ourselves? If
            the answer is no, it doesn’t make our shelf.
          </p>
          <p>
            Your daily routine, a wedding weekend, a treat after a long week: whatever brings you
            here, we will help you find what feels like you.
          </p>
          <Link href="/shop" className="button button-dark">
            Explore the shop <ArrowRight size={17} />
          </Link>
        </div>
      </section>
      <section className="container about-layout about-layout-reverse section">
        <div className="about-image">
          <Image
            src="/images/founder-mens-care.jpg"
            alt="Holding a tube of men’s body lotion in the Emmac shop"
            fill
            sizes="(max-width: 800px) 100vw, 50vw"
          />
        </div>
        <div>
          <span className="eyebrow">For him, too</span>
          <h2>
            Good skin care isn’t <em>just for her.</em>
          </h2>
          <p>
            Too many men make do with whatever lotion is in the house, or skip looking after their
            skin altogether. Long days in the sun and cold Nyahururu mornings say it deserves
            better.
          </p>
          <p>
            That is why Emmac has a shelf for men too: body lotion that sinks in without the shine,
            and simple care for face and skin. Routines that take two minutes, not twenty.
          </p>
          <p>
            Not sure where to start? Ask us. No jargon and no judgement, just honest advice and
            something that works.
          </p>
          <RoutineLauncher audience="him" />
        </div>
      </section>
      <section className="about-promises section" aria-labelledby="promise-heading">
        <div className="container">
          <span className="eyebrow">Our promise</span>
          <h2 id="promise-heading">
            Shopping with us, <em>made simple.</em>
          </h2>
          <ul>
            {promises.map(({ icon: Icon, title, text }) => (
              <li key={title}>
                <Icon size={24} aria-hidden />
                <h3>{title}</h3>
                <p>{text}</p>
              </li>
            ))}
          </ul>
          <Link href="/faq" className="about-promises-link">
            Delivery and payment questions <ArrowRight size={16} />
          </Link>
        </div>
      </section>
      <JsonLd
        data={{
          "@type": "AboutPage",
          "@id": `${absoluteUrl("/about")}#webpage`,
          url: absoluteUrl("/about"),
          name: "About Emmac Beauty",
          description,
          inLanguage: "en-KE",
          isPartOf: { "@id": websiteId },
          about: { "@id": organizationId },
          primaryImageOfPage: absoluteUrl("/images/our-story.jpg"),
        }}
      />
    </>
  );
}
