import { MobileAppBar } from "@/components/mobile-app-bar";
import { RoutineChat } from "@/components/routine-chat";
import { pageMetadata } from "@/lib/seo";

// ?for=him and ?for=her only preset the guide; they all share one canonical.
export const metadata = pageMetadata({
  title: "Find Your Skincare Routine: Free Skin Guide",
  description:
    "Ask the Emmac AI skin guide for a skincare or beard care routine and products that fit your needs and budget.",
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
          <span className="eyebrow">Find your routine</span>
          <h1>
            Skin care, <em>made simple.</em>
          </h1>
          <p>Ask our AI skin guide about skincare, beard care, or products that fit your budget.</p>
        </div>
      </div>
      <MobileAppBar title="Routine" backHref={audience === "him" ? "/about" : "/"} />
      <section className="container routine-page section">
        <RoutineChat key={preset} audience={preset} initialChat={chat === "new" ? null : chat} />
      </section>
    </div>
  );
}
