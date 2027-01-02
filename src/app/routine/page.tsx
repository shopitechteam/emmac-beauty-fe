import { MobileAppBar } from "@/components/mobile-app-bar";
import { RoutineChat } from "@/components/routine-chat";
import { pageMetadata } from "@/lib/seo";

// ?for=him and ?for=her only preset the advisor; they all share one canonical.
export const metadata = pageMetadata({
  title: "Beauty Advisor: Free Skincare Routine & Product Advice",
  description:
    "Ask the Emmac AI Beauty Advisor about skin, hair, body care, makeup, vitamins and everyday health, and find products that fit your budget.",
  path: "/routine",
});

export default async function RoutinePage({
  searchParams,
}: {
  searchParams: Promise<{ for?: string; chat?: string }>;
}) {
  const { for: audience, chat } = await searchParams;
  const preset = audience === "him" || audience === "her" ? audience : undefined;
  return (
    <div className="routine-route">
      <div className="page-intro routine-desktop-intro">
        <div className="container">
          <span className="eyebrow">Beauty Advisor</span>
          <h1>
            Beauty advice, <em>made simple.</em>
          </h1>
          <p>
            Ask anything about beauty and everyday health, and find products that fit your budget.
          </p>
        </div>
      </div>
      <MobileAppBar title="Beauty Advisor" backHref={audience === "him" ? "/about" : "/"} />
      <section className="container routine-page section">
        <RoutineChat key={preset} audience={preset} initialChat={chat === "new" ? null : chat} />
      </section>
    </div>
  );
}
