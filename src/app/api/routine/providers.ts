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
): Promise<string> {
  if (provider.kind === "openai") {
    const response = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { Authorization: `Bearer ${provider.apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        model: provider.model,
        instructions,
        input,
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

  const requestBody = JSON.stringify({
    systemInstruction: { parts: [{ text: instructions }] },
    contents: [{ role: "user", parts: [{ text: input }] }],
    generationConfig: {
      temperature: 0.3,
      maxOutputTokens: 3000,
      responseMimeType: "application/json",
    },
  });
  const generate = (model: string) =>
    fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
      {
        method: "POST",
        headers: { "x-goog-api-key": provider.apiKey, "Content-Type": "application/json" },
        body: requestBody,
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
    candidates?: Array<{
      finishReason?: string;
      content?: { parts?: Array<{ text?: string; thought?: boolean }> };
    }>;
  };
  const candidate = result.candidates?.[0];
  const text = candidate?.content?.parts
    ?.filter((part) => !part.thought)
    .map((part) => part.text)
    .join("");
  if (!text?.trim() || candidate?.finishReason === "MAX_TOKENS") throw new ProviderError(502);
  return text;
}
