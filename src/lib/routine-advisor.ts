export type Audience = "him" | "her";

/** What the AI is reminded of: messages, and the length of each earlier reply. */
const MAX_CONTEXT_MESSAGES = 9;
const MAX_CONTEXT_REPLY = 700;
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
  /** A photo is stored with this question; see `photoUrl`. */
  photo?: boolean;
  reply?: AdvisorReply;
};

export type RoutineConversation = RoutineChatSummary & { turns: RoutineTurn[] };

export type RoutineHistory = {
  items: RoutineChatSummary[];
  hasMore: boolean;
  signedIn: boolean;
  hasGuestChats: boolean;
};

/** Where the browser reads a stored photo. Only the chat's owner gets it. */
export const photoUrl = (chatId: string, turnId: string) =>
  `/api/routine/chats/${chatId}/turns/${turnId}/photo`;

export function routineContext(turns: RoutineTurn[]): AdvisorMessage[] {
  return turns
    .flatMap<AdvisorMessage>(({ text, photo, reply }) => {
      const note = reply ? "[Sent with a photo you can no longer see] " : "[Sent with a photo] ";
      const question = { role: "user" as const, text: photo ? note + text : text };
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
        .slice(0, MAX_CONTEXT_REPLY);
      return [question, { role: "assistant", text: answer }];
    })
    .slice(-MAX_CONTEXT_MESSAGES);
}
