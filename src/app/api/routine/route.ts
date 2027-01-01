import { trustedClientIP } from "@/lib/proxy-security";
import { routineContext, type AdvisorReply, type RoutineConversation } from "@/lib/routine-advisor";
import type { ApiEnvelope } from "@/lib/types";
import { parseRoutineReply, routineCatalog, routineInput, routineInstructions } from "./advisor";
import { completeRoutine, ProviderError, routineProvider } from "./providers";
import { fromStorefront, privateHeaders, readBody, routineStorage } from "./storage";

export const maxDuration = 50;

const chatID = /^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/;
const turnID = /^[a-z0-9-]{1,40}$/;
const WINDOW_MS = 60_000;
const requests = new Map<string, number>();
let windowEndsAt = 0;
let requestsInWindow = 0;

function allowRequest(request: Request) {
  const now = Date.now();
  if (now >= windowEndsAt) {
    requests.clear();
    requestsInWindow = 0;
    windowEndsAt = now + WINDOW_MS;
  }
  if (requestsInWindow >= 120) return false;
  const ip = trustedClientIP(request);
  if (ip) {
    const count = requests.get(ip) ?? 0;
    if (count >= 18) return false;
    requests.set(ip, count + 1);
  }
  requestsInWindow++;
  return true;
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
        "The skin guide is busy. Please wait and try again.",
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

    if (!allowRequest(request))
      return errorResponse("The skin guide is busy. Please wait a minute and try again.", 429);
    const provider = routineProvider();
    if (!provider)
      return errorResponse(
        "The AI skin guide is temporarily unavailable. Please try again later.",
        503,
      );

    const messages = routineContext(chat.turns);
    const catalogue = await routineCatalog(messages, AbortSignal.timeout(4500));
    const text = await completeRoutine(
      provider,
      routineInstructions,
      routineInput(chat.audience, messages, catalogue),
      AbortSignal.timeout(25_000),
    );
    const reply = parseRoutineReply(text, catalogue);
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
