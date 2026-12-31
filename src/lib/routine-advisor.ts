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
