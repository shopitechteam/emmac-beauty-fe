import {
  MAX_ROUTINE_QUESTION,
  MAX_ROUTINE_REPLY,
  MAX_ROUTINE_TURNS,
  type AdvisorMessage,
  type Audience,
} from "@/lib/routine-advisor";
import { siteUrl } from "@/lib/site";
import { parseRoutineReply, routineCatalog, routineInput, routineInstructions } from "./advisor";
import { completeRoutine, ProviderError, routineProvider } from "./providers";

const MAX_BODY_BYTES = 96 * 1024;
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
  const ip =
    request.headers.get("x-real-ip") ||
    request.headers.get("x-forwarded-for")?.split(",").at(-1)?.trim() ||
    "unknown";
  const count = requests.get(ip) ?? 0;
  if (count >= 18 || requestsInWindow >= 120) return false;
  requests.set(ip, count + 1);
  requestsInWindow++;
  return true;
}

function errorResponse(message: string, status: number) {
  return Response.json(
    { error: message },
    {
      status,
      headers: { "Cache-Control": "no-store", ...(status === 429 ? { "Retry-After": "60" } : {}) },
    },
  );
}

async function readConversation(request: Request) {
  const reader = request.body?.getReader();
  if (!reader) return;
  const decoder = new TextDecoder();
  let raw = "";
  let bytes = 0;
  while (true) {
    const { value, done } = await reader.read();
    if (done) break;
    bytes += value.byteLength;
    if (bytes > MAX_BODY_BYTES) {
      await reader.cancel();
      return;
    }
    raw += decoder.decode(value, { stream: true });
  }
  const value = JSON.parse(raw + decoder.decode()) as {
    audience?: Audience;
    messages?: AdvisorMessage[];
  } | null;
  if (
    !value ||
    !Array.isArray(value.messages) ||
    !value.messages.length ||
    value.messages.length > MAX_ROUTINE_TURNS
  )
    return;
  if (value.audience && value.audience !== "him" && value.audience !== "her") return;
  const messages: AdvisorMessage[] = [];
  for (const item of value.messages) {
    if (item?.role !== "user" && item?.role !== "assistant") return;
    if (typeof item.text !== "string") return;
    const text = item.text.trim();
    if (!text || text.length > (item.role === "user" ? MAX_ROUTINE_QUESTION : MAX_ROUTINE_REPLY))
      return;
    messages.push({ role: item.role, text });
  }
  if (messages.at(-1)?.role !== "user") return;
  return { audience: value.audience, messages };
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin && origin !== siteUrl)
    return errorResponse("This request must come from Emmac Beauty.", 403);

  if (!request.headers.get("content-type")?.startsWith("application/json"))
    return errorResponse("Send a JSON conversation to continue.", 415);

  const conversation = await readConversation(request).catch(() => undefined);
  if (!conversation) return errorResponse("Please send a valid question and try again.", 400);
  if (!allowRequest(request))
    return errorResponse("The skin guide is busy. Please wait a minute and try again.", 429);

  const provider = routineProvider();
  if (!provider)
    return errorResponse(
      "The AI skin guide is temporarily unavailable. Please try again later.",
      503,
    );

  try {
    const catalogue = await routineCatalog(
      conversation.messages,
      AbortSignal.any([request.signal, AbortSignal.timeout(4500)]),
    );
    const signal = AbortSignal.any([request.signal, AbortSignal.timeout(25_000)]);
    const text = await completeRoutine(
      provider,
      routineInstructions,
      routineInput(conversation.audience, conversation.messages, catalogue),
      signal,
    );
    return Response.json(parseRoutineReply(text, catalogue), {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    if (!request.signal.aborted) {
      console.warn("Routine AI request failed", {
        provider: provider.kind,
        status: error instanceof ProviderError ? error.status : undefined,
      });
    }
    return errorResponse("The AI skin guide couldn’t answer right now. Please try again.", 503);
  }
}
