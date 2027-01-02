import { replySchema } from "./advisor";

type Provider = { kind: "gemini" | "openai"; apiKey: string; model: string };

export function routineProvider(): Provider | undefined {
  const openaiKey = process.env.OPENAI_API_KEY?.trim();
  const geminiKey = process.env.GEMINI_API_KEY?.trim();
  const openai = openaiKey
    ? {
        kind: "openai" as const,
        apiKey: openaiKey,
        model:
          process.env.OPENAI_TEXT_MODEL?.trim() ||
          process.env.OPENAI_MODEL?.trim() ||
          "gpt-5.6-luna",
      }
    : undefined;
  const gemini = geminiKey
    ? {
        kind: "gemini" as const,
        apiKey: geminiKey,
        model:
          process.env.GEMINI_TEXT_MODEL?.trim() ||
          process.env.GEMINI_MODEL?.trim() ||
          "gemini-3.5-flash",
      }
    : undefined;

  return process.env.AI_PROVIDER?.trim().toLowerCase() === "gemini"
    ? (gemini ?? openai)
    : (openai ?? gemini);
}

export class ProviderError extends Error {
  constructor(public status: number) {
    super("AI provider request failed");
  }
}

export async function completeRoutine(
  provider: Provider,
  instructions: string,
  input: string,
  signal: AbortSignal,
  /** A JPEG in base64, without the data URL prefix. */
  photo?: string,
): Promise<string> {
  if (provider.kind === "openai") {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { Authorization: `Bearer ${provider.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: provider.model,
        instructions,
        input: photo
          ? [
              {
                role: "user",
                content: [
                  { type: "input_text", text: input },
                  { type: "input_image", image_url: `data:image/jpeg;base64,${photo}` },
                ],
              },
            ]
          : input,
        store: false,
        max_output_tokens: 2400,
        text: { format: { type: "json_object" } },
      }),
      signal,
      redirect: "error",
    });
    if (!response.ok) throw new ProviderError(response.status);
    const result = (await response.json()) as {
      status?: string;
      output_text?: string;
      output?: Array<{ content?: Array<{ type: string; text?: string }> }>;
    };
    const text =
      result.output_text ??
      result.output
        ?.flatMap((item) => item.content ?? [])
        .filter((part) => part.type === "output_text")
        .map((part) => part.text)
        .join("");
    if (!text?.trim() || result.status === "incomplete" || result.status === "failed")
      throw new ProviderError(502);
    return text;
  }

  // Thinking is billed as output, the dearest kind of token, and at "medium" it
  // was most of the cost. The safety rules it helped with are enforced in
  // advisor.ts instead: see `needsGentleCare` and the reply's `care` field.
  const requestBody = (model: string) =>
    JSON.stringify({
      systemInstruction: { parts: [{ text: instructions }] },
      contents: [
        {
          role: "user",
          parts: [
            { text: input },
            ...(photo ? [{ inlineData: { mimeType: "image/jpeg", data: photo } }] : []),
          ],
        },
      ],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 1600,
        responseMimeType: "application/json",
        responseJsonSchema: replySchema,
        // Half the tokens of the default, and enough to see skin clearly.
        ...(photo ? { mediaResolution: "MEDIA_RESOLUTION_MEDIUM" } : {}),
        // Models before Gemini 3 reject this setting.
        ...(model.startsWith("gemini-3") ? { thinkingConfig: { thinkingLevel: "minimal" } } : {}),
      },
    });
  const generate = (model: string) =>
    fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: { "x-goog-api-key": provider.apiKey, "Content-Type": "application/json" },
        body: requestBody(model),
        signal,
        redirect: "error",
      },
    );

  let response = await generate(provider.model);
  const fallback = (process.env.GEMINI_FALLBACK_MODEL ?? "gemini-3.5-flash-lite").trim();
  if (response.status === 503 && fallback && fallback !== provider.model)
    response = await generate(fallback);
  if (!response.ok) throw new ProviderError(response.status);
  const result = (await response.json()) as {
    usageMetadata?: Record<string, unknown>;
    promptFeedback?: { blockReason?: string };
    candidates?: Array<{
      finishReason?: string;
      content?: { parts?: Array<{ text?: string; thought?: boolean }> };
    }>;
  };
  const usage = result.usageMetadata;
  console.info("Advisor tokens", {
    input: usage?.promptTokenCount,
    thinking: usage?.thoughtsTokenCount ?? 0,
    output: usage?.candidatesTokenCount,
    photo: Boolean(photo),
  });
  const candidate = result.candidates?.[0];
  const text = candidate?.content?.parts
    ?.filter((part) => !part.thought)
    .map((part) => part.text)
    .join("");
  // Trying again would be refused again, so answer instead of failing.
  const refused =
    result.promptFeedback?.blockReason ||
    /SAFETY|PROHIBITED|BLOCKLIST/.test(candidate?.finishReason ?? "");
  if (photo && refused)
    return JSON.stringify({
      message:
        "I can’t help with this photo. You can describe the concern in words, or show it to a doctor or pharmacist.",
    });
  if (!text?.trim() || candidate?.finishReason === "MAX_TOKENS") throw new ProviderError(502);
  return text;
}
