import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import { BackLink } from "@/components/back-link";
import { RoutineChat } from "@/components/routine-chat";

export const metadata: Metadata = {
  title: "Find your routine",
  description:
    "Answer a few quick questions and the Emmac skin guide will suggest a skincare routine and products for your skin, for him or for her.",
  alternates: { canonical: "/routine" },
};

export default async function RoutinePage({
  searchParams,
}: {
  searchParams: Promise<{ for?: string }>;
}) {
  const { for: audience } = await searchParams;
  return (
    <div className="routine-route">
      <div className="page-intro routine-desktop-intro">
        <div className="container">
          <span className="eyebrow">Find your routine</span>
          <h1>
            Skin care, <em>made simple.</em>
          </h1>
          <p>
            Tell our skin guide a little about your skin. In under a minute, you will have a routine
            and the products to go with it.
          </p>
        </div>
      </div>
      <div className="routine-mobile-back">
        <BackLink fallback={audience === "him" ? "/about" : "/"}>
          <ArrowLeft size={20} aria-hidden /> Back
        </BackLink>
      </div>
      <section className="container routine-page section">
        <RoutineChat audience={audience === "him" || audience === "her" ? audience : undefined} />
      </section>
    </div>
  );
}
