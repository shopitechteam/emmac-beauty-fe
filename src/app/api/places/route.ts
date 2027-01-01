import { cookies } from "next/headers";
import { placeAddress, type GooglePlace, type PlaceSuggestion } from "@/lib/places";
import { fromStorefront } from "@/lib/proxy-security";
import { createRateLimit } from "@/lib/rate-limit";

const google = "https://places.googleapis.com/v1";
const sessionPattern = /^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/;
const placePattern = /^[\w-]{10,300}$/;
/** Nyahururu. Nearby places come first, but all of Kenya can be found. */
const shop = { latitude: 0.0421, longitude: 36.3673 };
const allowRequest = createRateLimit({ total: 600, perVisitor: 60 });

type Autocomplete = {
  suggestions?: Array<{
    placePrediction?: {
      placeId: string;
      structuredFormat?: { mainText?: { text?: string }; secondaryText?: { text?: string } };
    };
  }>;
};

function reply(body: object, status = 200) {
  return Response.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

async function askGoogle<T>(path: string, fields: string, body?: object): Promise<T> {
  const response = await fetch(`${google}/${path}`, {
    method: body ? "POST" : "GET",
    headers: {
      "Content-Type": "application/json",
      "X-Goog-Api-Key": process.env.GOOGLE_PLACES_API_KEY!,
      "X-Goog-FieldMask": fields,
    },
    body: body && JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(5_000),
  });
  if (!response.ok) throw new Error(`Google Places answered ${response.status}`);
  return response.json() as Promise<T>;
}

/**
 * Address search in Kenya for signed-in customers. Send `input` for suggestions,
 * then `placeId` and `name` for the address of the chosen one. One `session` ID
 * covers a whole search, which Google bills together.
 */
export async function POST(request: Request) {
  if (!fromStorefront(request)) return reply({ error: "Start this from the Emmac website." }, 403);
  const jar = await cookies();
  if (!jar.has("emmac_access") && !jar.has("emmac_refresh"))
    return reply({ error: "Sign in to search for an address." }, 401);
  if (!process.env.GOOGLE_PLACES_API_KEY)
    return reply({ error: "Address search is not set up." }, 503);

  const { input, placeId, name, session } = ((await request.json().catch(() => null)) ??
    {}) as Record<string, unknown>;
  if (typeof session !== "string" || !sessionPattern.test(session))
    return reply({ error: "Invalid search." }, 400);
  if (!allowRequest(request)) return reply({ error: "Too many searches. Wait a minute." }, 429);

  try {
    if (typeof placeId === "string" && placePattern.test(placeId) && typeof name === "string") {
      const query = new URLSearchParams({
        languageCode: "en",
        regionCode: "ke",
        sessionToken: session,
      });
      const place = await askGoogle<GooglePlace>(`places/${placeId}?${query}`, "addressComponents");
      return reply(placeAddress(name.trim(), place));
    }
    if (typeof input !== "string" || input.trim().length < 3 || input.length > 180)
      return reply({ error: "Invalid search." }, 400);
    const result = await askGoogle<Autocomplete>(
      "places:autocomplete",
      "suggestions.placePrediction.placeId,suggestions.placePrediction.structuredFormat",
      {
        input: input.trim(),
        includedRegionCodes: ["ke"],
        languageCode: "en",
        regionCode: "ke",
        sessionToken: session,
        locationBias: { circle: { center: shop, radius: 50_000 } },
      },
    );
    const suggestions: PlaceSuggestion[] = (result.suggestions ?? []).flatMap(
      ({ placePrediction: place }) =>
        place?.structuredFormat?.mainText?.text
          ? [
              {
                id: place.placeId,
                name: place.structuredFormat.mainText.text,
                area: place.structuredFormat.secondaryText?.text ?? "",
              },
            ]
          : [],
    );
    return reply({ suggestions });
  } catch (error) {
    console.error("Address search failed:", error instanceof Error ? error.message : error);
    return reply({ error: "Address search is unavailable." }, 502);
  }
}
