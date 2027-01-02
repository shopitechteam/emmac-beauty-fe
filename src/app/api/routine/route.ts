import { createRateLimit } from "@/lib/rate-limit";
import { routineContext, type AdvisorReply, type RoutineConversation } from "@/lib/routine-advisor";
import type { ApiEnvelope } from "@/lib/types";
import {
  parseRoutineReply,
  photoInstructions,
  routineCatalog,
  routineInput,
  routineInstructions,
} from "./advisor";
import { completeRoutine, ProviderError, routineProvider } from "./providers";
import { fromStorefront, privateHeaders, readBody, routineStorage } from "./storage";

export const maxDuration = 60;

const chatID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const turnID = /^[a-z0-9-]{1,40}$/;
/** Replies to short first questions, by audience and question. Kept in memory only. */
const sharedReplies = new Map<string, { reply: AdvisorReply; until: number }>();
const allowRequest = createRateLimit({ total: 120, perVisitor: 18 });
const allowPhoto = createRateLimit({ total: 40, perVisitor: 6 });

/**
 * Reads the shopper's stored photo to pass on with the question. Sending the
 * AI a link instead would cost the same tokens, and would need a public address.
 */
async function loadPhoto(storage: Awaited<ReturnType<typeof routineStorage>>, path: string) {
  const response = await storage(path);
  if (!response.ok) throw new Error("Could not load the photo");
  return Buffer.from(await response.arrayBuffer()).toString("base64");
}

function errorResponse(message: string, status: number, retryAfter?: string | null) {
  return Response.json(
    { error: message },
    {
      status,
      headers: {
        ...privateHeaders,
        ...(status === 429 ? { "Retry-After": retryAfter ?? "60" } : {}),
      },
    },
  );
}

export async function POST(request: Request) {
  if (!fromStorefront(request))
    return errorResponse("This request must come from Emmac Beauty.", 403);
  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return errorResponse("Send a JSON conversation to continue.", 415);

  let input: { chatId?: string; turnId?: string } | null;
  try {
    input = JSON.parse((await readBody(request, 2048)) ?? "");
  } catch {
    return errorResponse("Please send a valid question and try again.", 400);
  }
  if (
    typeof input?.chatId !== "string" ||
    !chatID.test(input.chatId) ||
    typeof input.turnId !== "string" ||
    !turnID.test(input.turnId)
  ) {
    return errorResponse("Please send a valid question and try again.", 400);
  }

  try {
    const storage = await routineStorage(request);
    const conversationPath = `/${input.chatId}`;
    const saved = await storage(`${conversationPath}?context=latest`);
    if (saved.status === 401) return errorResponse("Sign in again to continue this chat.", 401);
    if (saved.status === 404) return errorResponse("This conversation could not be found.", 404);
    if (saved.status === 429)
      return errorResponse(
        "The Beauty Advisor is busy. Please wait and try again.",
        429,
        saved.headers.get("Retry-After"),
      );
    if (!saved.ok) throw new Error("Could not load conversation");
    const result = (await saved.json()) as ApiEnvelope<RoutineConversation>;
    if (!result.success) throw new Error("Could not load conversation");

    const chat = result.data;
    const turn = chat.turns.find(({ id }) => id === input.turnId);
    if (turn?.reply) return Response.json(turn.reply, { headers: privateHeaders });
    if (!turn || chat.pending !== turn.id)
      return errorResponse("Reopen the conversation to continue.", 409);

    if (!allowRequest(request) || (turn.photo && !allowPhoto(request)))
      return errorResponse("The Beauty Advisor is busy. Please wait a minute and try again.", 429);
    // Many shoppers tap the same ready-made question: answer it once an hour.
    const shared =
      chat.turns.length === 1 && !turn.photo && turn.text.length <= 60
        ? `${chat.audience ?? ""}|${turn.text.trim().toLowerCase()}`
        : undefined;
    const known = shared && sharedReplies.get(shared);
    const fresh = known && known.until > Date.now() ? known.reply : undefined;

    const provider = routineProvider();
    if (!provider)
      return errorResponse(
        "The Beauty Advisor is temporarily unavailable. Please try again later.",
        503,
      );
    const ask = async () => {
      const messages = routineContext(chat.turns);
      const [catalogue, photo] = await Promise.all([
        routineCatalog(messages, AbortSignal.timeout(4500)),
        turn.photo ? loadPhoto(storage, `${conversationPath}/turns/${turn.id}/photo`) : undefined,
      ]);
      const text = await completeRoutine(
        provider,
        photo ? routineInstructions + photoInstructions : routineInstructions,
        routineInput(chat.audience, messages, catalogue),
        AbortSignal.timeout(photo ? 35_000 : 25_000),
        photo,
      );
      const reply = parseRoutineReply(text, catalogue);
      if (shared) {
        if (sharedReplies.size >= 200) sharedReplies.clear();
        sharedReplies.set(shared, { reply, until: Date.now() + 60 * 60_000 });
      }
      return reply;
    };
    const reply = fresh ?? (await ask());
    const stored = await storage(
      `${conversationPath}/turns/${turn.id}`,
      "PATCH",
      JSON.stringify(reply),
    );
    if (!stored.ok) throw new Error("Could not save the reply");
    const completed = (await stored.json()) as ApiEnvelope<AdvisorReply>;
    if (!completed.success) throw new Error("Could not save the reply");
    return Response.json(completed.data, { headers: privateHeaders });
  } catch (error) {
    console.warn("Routine AI request failed", {
      status: error instanceof ProviderError ? error.status : undefined,
    });
    return errorResponse("Your question is saved. Please try again to get an answer.", 503);
  }
}
