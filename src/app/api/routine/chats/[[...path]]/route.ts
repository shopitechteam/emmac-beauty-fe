import { MAX_PHOTO_LENGTH } from "@/lib/advisor-photo";
import { fromStorefront, privateHeaders, readBody, routineStorage } from "../../storage";

const id = "[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}";
const chatPath = new RegExp(`^/${id}$`);
const turnPath = new RegExp(`^/${id}/turns/[a-z0-9-]{1,40}$`);
const photoPath = new RegExp(`^/${id}/turns/[a-z0-9-]{1,40}/photo$`);
const importPath = new RegExp(`^/${id}/import$`);

function failure(status: number, message: string, code = "CHAT_REQUEST_FAILED") {
  return Response.json(
    { success: false, error: { code, message } },
    { status, headers: privateHeaders },
  );
}

async function proxy(request: Request, context: { params: Promise<{ path?: string[] }> }) {
  const { path } = await context.params;
  const route = path?.length ? `/${path.join("/")}` : "";
  const method = request.method;
  const allowed =
    (method === "GET" && (route === "" || chatPath.test(route) || photoPath.test(route))) ||
    (method === "DELETE" && photoPath.test(route)) ||
    (method === "PUT" && turnPath.test(route)) ||
    (method === "POST" && (route === "/claim" || importPath.test(route)));
  if (!allowed) return failure(404, "Conversation route not found");
  if (!fromStorefront(request)) return failure(403, "This request must come from Emmac Beauty.");

  try {
    const storage = await routineStorage(request, route === "");
    const query = method === "GET" && route === "" ? new URL(request.url).search : "";
    let body: string | undefined;
    if (method === "PUT" || importPath.test(route)) {
      if (!request.headers.get("content-type")?.startsWith("application/json")) {
        return failure(415, "Send a JSON conversation.");
      }
      body = await readBody(request, importPath.test(route) ? 850_000 : MAX_PHOTO_LENGTH + 8_192);
      if (body === undefined) return failure(413, "This conversation is too large to send.");
    }
    const upstream = await storage(route + query, method, body);
    const retryAfter = upstream.headers.get("Retry-After");
    const photo = method === "GET" && photoPath.test(route) && upstream.ok;
    return new Response(await upstream.arrayBuffer(), {
      status: upstream.status,
      headers: {
        // A photo never changes, so this browser may keep it for a while.
        ...(photo ? { "Cache-Control": "private, max-age=3600", Vary: "Cookie" } : privateHeaders),
        "Content-Type": photo ? "image/jpeg" : "application/json",
        "X-Content-Type-Options": "nosniff",
        ...(retryAfter ? { "Retry-After": retryAfter } : {}),
      },
    });
  } catch {
    return failure(503, "Chat history is temporarily unavailable. Please try again.");
  }
}

export { proxy as GET, proxy as PUT, proxy as POST, proxy as DELETE };
