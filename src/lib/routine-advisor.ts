export type Audience = "him" | "her";

export const MAX_ROUTINE_TURNS = 16;
export const MAX_ROUTINE_QUESTION = 800;
export const MAX_ROUTINE_REPLY = 1800;

export type AdvisorMessage = {
  role: "user" | "assistant";
  text: string;
};

export type RoutineStep = {
  when: string;
  title: string;
  why: string;
  product?: { name: string; href: string };
};

export type Routine = {
  title: string;
  intro: string;
  steps: RoutineStep[];
};

export type AdvisorProduct = {
  name: string;
  href: string;
  price: string;
  reason: string;
};

export type AdvisorReply = {
  message: string;
  suggestions: string[];
  products: AdvisorProduct[];
  routine?: Routine;
};

export type RoutineChatSummary = {
  id: string;
  title: string;
  audience?: Audience;
  updatedAt: string;
  pending?: string;
};

export type RoutineTurn = {
  id: string;
  text: string;
  reply?: AdvisorReply;
};

export type RoutineConversation = RoutineChatSummary & { turns: RoutineTurn[] };

export type RoutineHistory = {
  items: RoutineChatSummary[];
  hasMore: boolean;
  signedIn: boolean;
  hasGuestChats: boolean;
};

export function routineContext(turns: RoutineTurn[]): AdvisorMessage[] {
  return turns
    .flatMap<AdvisorMessage>(({ text, reply }) => {
      const question = { role: "user" as const, text };
      if (!reply) return [question];
      const answer = [
        reply.message,
        ...(reply.routine?.steps.map(
          ({ when, title, why, product }) =>
            `${when}: ${title}. ${why}${product ? ` Suggested: ${product.name}.` : ""}`,
        ) ?? []),
        ...reply.products.map(({ name }) => `Suggested: ${name}.`),
      ]
        .join("\n")
        .slice(0, MAX_ROUTINE_REPLY);
      return [question, { role: "assistant", text: answer }];
    })
    .slice(-MAX_ROUTINE_TURNS);
}
