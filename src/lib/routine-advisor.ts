/**
 * The routine guide behind /routine.
 *
 * For now the guide is scripted: it asks a fixed set of questions and builds a
 * routine from the answers. The chat page only talks to `RoutineAdvisor`, so a
 * real AI can replace `scriptedAdvisor` later without touching the page: it
 * receives the answers so far plus the customer's latest input, and returns
 * what to say next (messages, then either a question or a finished routine).
 */

export type Audience = "him" | "her";
type QuestionId = "audience" | "skin" | "concern" | "time" | "budget";
export type Answers = Partial<Record<QuestionId, string>>;

export type Choice = { value: string; label: string; keywords: string[]; reply?: string };
export type Question = { id: QuestionId; text: string; choices: Choice[] };

export type RoutineStep = {
  when: "Morning" | "Evening" | "Morning & night" | "Twice a week" | "After your shower";
  title: string;
  why: string;
  href: string;
  linkLabel: string;
};
export type Routine = {
  title: string;
  intro: string;
  steps: RoutineStep[];
  shopAll: { href: string; label: string };
};

/** What the guide says next. */
export type AdvisorTurn = { messages: string[]; question?: Question; routine?: Routine };
export type AdvisorInput = { choice?: string; text?: string };

export interface RoutineAdvisor {
  respond(answers: Answers, input?: AdvisorInput): Promise<{ answers: Answers; turn: AdvisorTurn }>;
}

const ORDER: QuestionId[] = ["audience", "skin", "concern", "time", "budget"];

function questionFor(id: QuestionId, answers: Answers): Question {
  const him = answers.audience === "him";
  switch (id) {
    case "audience":
      return {
        id,
        text: "Who are we building a routine for today?",
        choices: [
          {
            value: "him",
            label: "For him",
            keywords: ["him", "man", "men", "male", "guy", "husband", "boyfriend"],
          },
          {
            value: "her",
            label: "For her",
            keywords: ["her", "woman", "women", "female", "lady", "wife", "girlfriend"],
          },
        ],
      };
    case "skin":
      return {
        id,
        text: "How does your skin feel by midday?",
        choices: [
          {
            value: "oily",
            label: "Shiny all over",
            keywords: ["oily", "shiny", "greasy", "oil"],
            reply:
              "Shine all over usually means oily skin. A good cleanser and a light moisturiser make a big difference.",
          },
          {
            value: "combination",
            label: "Shiny forehead and nose",
            keywords: ["combination", "combo", "t-zone", "forehead", "nose"],
            reply:
              "That is combination skin: oily in the middle, normal or dry on the cheeks. We will balance both.",
          },
          {
            value: "dry",
            label: "Tight, dry or ashy",
            keywords: ["dry", "tight", "flaky", "ashy", "rough"],
            reply:
              "Dry skin needs gentle cleansing and plenty of moisture, especially on cold Nyahururu mornings.",
          },
          {
            value: "sensitive",
            label: "Stings or reddens easily",
            keywords: ["sensitive", "sting", "red", "itch", "burn", "irritat"],
            reply: "Sensitive skin it is. I will keep everything gentle, with no harsh scrubs.",
          },
          {
            value: "normal",
            label: "Comfortable, no problems",
            keywords: ["normal", "fine", "comfortable", "okay", "ok", "good"],
            reply: "Lucky you! We will keep it simple and protect what you have.",
          },
        ],
      };
    case "concern":
      return {
        id,
        text: "What would you most like to improve?",
        choices: him
          ? [
              {
                value: "bumps",
                label: "Bumps after shaving",
                keywords: ["bump", "shav", "razor", "ingrown"],
                reply:
                  "Razor bumps are very common, and very fixable. The trick is gentle exfoliation and soothing after you shave.",
              },
              {
                value: "spots",
                label: "Dark spots or uneven tone",
                keywords: ["dark", "spot", "uneven", "marks", "tone", "patch"],
                reply: "Dark marks fade with the right serum and, most of all, daily sunscreen.",
              },
              {
                value: "oil",
                label: "Oily, shiny face",
                keywords: ["oily", "shine", "shiny", "grease", "oil"],
                reply: "Let us get that shine under control without drying you out.",
              },
              {
                value: "beard",
                label: "Rough or itchy beard",
                keywords: ["beard", "itch", "facial hair", "moustache"],
                reply:
                  "A soft beard starts with the skin underneath. Beard oil will change things fast.",
              },
              {
                value: "dryness",
                label: "Dry, ashy skin",
                keywords: ["dry", "ashy", "rough", "flaky"],
                reply: "Ashy skin is all about moisture, for your face and your body.",
              },
            ]
          : [
              {
                value: "spots",
                label: "Dark spots or uneven tone",
                keywords: ["dark", "spot", "uneven", "marks", "tone", "hyperpigment"],
                reply: "Dark marks fade with the right serum and, most of all, daily sunscreen.",
              },
              {
                value: "breakouts",
                label: "Breakouts and pimples",
                keywords: ["breakout", "pimple", "acne", "spots", "zits"],
                reply: "Breakouts calm down with a steady, gentle routine. No harsh scrubbing.",
              },
              {
                value: "dryness",
                label: "Dryness",
                keywords: ["dry", "dryness", "tight", "flaky", "ashy"],
                reply: "Let us get your skin drinking properly again.",
              },
              {
                value: "dull",
                label: "Dull, tired-looking skin",
                keywords: ["dull", "tired", "glow", "radiant", "bright"],
                reply: "Glow coming right up. Brightening plus hydration does wonders.",
              },
              {
                value: "lines",
                label: "Fine lines",
                keywords: ["line", "wrinkle", "aging", "ageing", "firm"],
                reply: "Fine lines soften with a night treatment and daily sunscreen.",
              },
            ],
      };
    case "time":
      return {
        id,
        text: "How much time do you have for your skin each day?",
        choices: [
          {
            value: "quick",
            label: "2 minutes, keep it simple",
            keywords: ["quick", "simple", "2", "two", "fast", "little", "busy", "minimal"],
            reply: "Simple works. I will stick to the steps that matter most.",
          },
          {
            value: "full",
            label: "5 to 10 minutes",
            keywords: ["5", "10", "five", "ten", "full", "more", "time", "enjoy"],
            reply: "Great, I will give you a full morning and evening routine.",
          },
        ],
      };
    case "budget":
      return {
        id,
        text: "Last one: what would you like to spend per product?",
        choices: [
          {
            value: "1500",
            label: "Under KSh 1,500",
            keywords: ["under", "cheap", "1500", "1,500", "low", "affordable"],
          },
          {
            value: "3000",
            label: "Up to KSh 3,000",
            keywords: ["3000", "3,000", "middle", "medium", "mid"],
          },
          {
            value: "any",
            label: "Show me everything",
            keywords: ["any", "no limit", "everything", "all", "best"],
          },
        ],
      };
  }
}

function nextQuestion(answers: Answers) {
  const id = ORDER.find((item) => !answers[item]);
  return id ? questionFor(id, answers) : undefined;
}

function match(question: Question, input: AdvisorInput) {
  if (input.choice) return question.choices.find((item) => item.value === input.choice);
  const text = (input.text || "").toLowerCase();
  if (!text.trim()) return undefined;
  return question.choices.find(
    (item) =>
      text.includes(item.label.toLowerCase()) ||
      item.keywords.some((word) => new RegExp(`(^|[^a-z])${word}`).test(text)),
  );
}

function shop(category: string, max: string | undefined) {
  const params = new URLSearchParams({ category });
  if (max) params.set("max", max);
  return `/shop?${params}`;
}

/** Builds a routine from complete answers. Exported for tests and for a future AI to reuse. */
export function buildRoutine(answers: Answers): Routine {
  const him = answers.audience === "him";
  const skin = answers.skin || "normal";
  const concern = answers.concern || "";
  const quick = answers.time === "quick";
  const max = answers.budget && answers.budget !== "any" ? answers.budget : undefined;
  const oily = skin === "oily" || skin === "combination";
  const gentle = skin === "dry" || skin === "sensitive";
  const step = (
    when: RoutineStep["when"],
    title: string,
    why: string,
    category: string,
    linkLabel: string,
  ): RoutineStep => ({ when, title, why, href: shop(category, max), linkLabel });

  const cleanser = oily
    ? step(
        quick ? "Morning & night" : "Morning",
        "Foaming cleanser",
        "Lifts oil, sweat and dust without stripping your skin.",
        "foaming-cleansers",
        "Shop foaming cleansers",
      )
    : gentle
      ? step(
          quick ? "Morning & night" : "Morning",
          "Cream cleanser",
          "Cleans gently and leaves skin soft, never tight.",
          "cream-cleansers",
          "Shop cream cleansers",
        )
      : step(
          quick ? "Morning & night" : "Morning",
          "Gentle cleanser",
          "Keeps skin clean and balanced.",
          "cleansers",
          "Shop cleansers",
        );

  const treatments: RoutineStep[] = [];
  switch (concern) {
    case "spots":
    case "dull":
      treatments.push(
        step(
          "Morning",
          "Vitamin C serum",
          concern === "spots"
            ? "Fades dark marks and evens your tone over a few weeks."
            : "Wakes up dull skin and brings back your glow.",
          "vitamin-c-serums",
          "Shop vitamin C serums",
        ),
      );
      break;
    case "breakouts":
    case "oil":
      treatments.push(
        step(
          concern === "oil" ? "Morning" : "Evening",
          "Niacinamide serum",
          concern === "oil"
            ? "Keeps shine in check all day and tightens the look of pores."
            : "Calms breakouts and helps marks fade.",
          "niacinamide",
          "Shop niacinamide",
        ),
      );
      break;
    case "dryness":
      treatments.push(
        step(
          "Morning",
          "Hyaluronic acid serum",
          "Pulls water into dry skin so it stays plump and comfortable.",
          "hyaluronic-acid",
          "Shop hyaluronic acid",
        ),
      );
      if (him || !quick)
        treatments.push(
          step(
            "After your shower",
            "Body lotion",
            "Ends ashy skin on arms and legs. Apply while skin is still a little damp.",
            "body-lotions",
            "Shop body lotions",
          ),
        );
      break;
    case "lines":
      treatments.push(
        skin === "sensitive"
          ? step(
              "Evening",
              "Night cream",
              "Repairs and plumps while you sleep, gently enough for sensitive skin.",
              "night-creams",
              "Shop night creams",
            )
          : step(
              "Evening",
              "Retinol",
              "Smooths fine lines over time. Start twice a week and build up.",
              "retinol-retinoids",
              "Shop retinol",
            ),
      );
      break;
    case "bumps":
      treatments.push(
        step(
          "Morning",
          "Aftershave balm",
          "Soothes skin straight after you shave, so bumps never get started.",
          "aftershave-balm",
          "Shop aftershave balms",
        ),
        step(
          "Twice a week",
          "Exfoliating toner",
          "Frees trapped hairs that cause razor bumps. Use it at night, not right after shaving.",
          "chemical-exfoliants",
          "Shop exfoliants",
        ),
      );
      break;
    case "beard":
      treatments.push(
        step(
          "Morning",
          "Beard oil",
          "Softens the beard and stops the itch underneath. A few drops is enough.",
          "beard-oils",
          "Shop beard oils",
        ),
      );
      if (!quick)
        treatments.push(
          step(
            "Twice a week",
            "Beard shampoo",
            "Cleans the beard without drying out the skin below.",
            "beard-shampoo",
            "Shop beard shampoo",
          ),
        );
      break;
  }

  const moisturiser = oily
    ? step(
        "Morning",
        "Light gel moisturiser",
        "Hydrates without adding shine.",
        "gel-moisturisers",
        "Shop gel moisturisers",
      )
    : step(
        "Morning",
        gentle ? "Rich moisturiser" : "Daily moisturiser",
        gentle ? "Locks in moisture all day." : "Keeps skin soft and protected.",
        gentle ? "day-creams" : "moisturisers",
        gentle ? "Shop day creams" : "Shop moisturisers",
      );
  if (quick) moisturiser.when = "Morning & night";

  const sunscreen = step(
    "Morning",
    "Sunscreen, SPF 30 or higher",
    "The sun is strong here all year. Daily SPF is the best thing you can do against dark spots and early lines.",
    "face-sunscreen",
    "Shop sunscreen",
  );

  const morning = treatments.filter((item) => item.when === "Morning");
  const later = treatments.filter((item) => item.when !== "Morning");
  const steps = [cleanser, ...morning, moisturiser, sunscreen];
  if (quick) {
    steps.push(...later.slice(0, 1));
  } else {
    steps.push(
      step(
        "Evening",
        "Cleanse again",
        "Washes off the day, so your night products can work.",
        cleanser.href.includes("foaming") ? "foaming-cleansers" : "cleansers",
        "Shop cleansers",
      ),
      ...later,
      oily
        ? step(
            "Twice a week",
            "Clay mask",
            "Draws out oil and clears pores.",
            "clay-masks",
            "Shop clay masks",
          )
        : step(
            "Twice a week",
            "Hydrating sheet mask",
            "A quick moisture boost when skin feels tired.",
            "sheet-masks",
            "Shop sheet masks",
          ),
    );
  }

  return {
    title: him ? "Your routine, sorted" : "Your routine is ready",
    intro: quick
      ? `${steps.length} simple steps, about two minutes a day. Stick with them and you will see the difference in a few weeks.`
      : "A full morning and evening routine. Give it four to six weeks to show what it can do.",
    steps,
    shopAll: him
      ? { href: shop("mens-grooming", max), label: "Shop all men’s grooming" }
      : { href: shop("skincare", max), label: "Shop all skincare" },
  };
}

function greeting(answers: Answers) {
  if (answers.audience === "him")
    return [
      "Hi! I’m the Emmac skin guide. Good skin care isn’t just for her, and it doesn’t have to be complicated.",
      "Answer a few quick questions and I’ll put together a routine that works for you.",
    ];
  return [
    "Hi! I’m the Emmac skin guide. Answer a few quick questions and I’ll put together a routine that works for you.",
  ];
}

const pause = () => new Promise((resolve) => setTimeout(resolve, 250));

export const scriptedAdvisor: RoutineAdvisor = {
  async respond(answers, input) {
    await pause();
    if (!input) {
      return { answers, turn: { messages: greeting(answers), question: nextQuestion(answers) } };
    }
    const question = nextQuestion(answers);
    if (!question) return { answers, turn: { messages: [], routine: buildRoutine(answers) } };
    const picked = match(question, input);
    if (!picked) {
      return {
        answers,
        turn: {
          messages: [
            "Sorry, I didn’t quite catch that. Tap one of the options below, or say it another way.",
          ],
          question,
        },
      };
    }
    const next = { ...answers, [question.id]: picked.value };
    const following = nextQuestion(next);
    const messages = picked.reply ? [picked.reply] : [];
    if (following) return { answers: next, turn: { messages, question: following } };
    return {
      answers: next,
      turn: {
        messages: [...messages, "Perfect, thank you. Here is the routine I would recommend."],
        routine: buildRoutine(next),
      },
    };
  },
};
