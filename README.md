# Emmac storefront

A Next.js App Router storefront for Emmac, the Kenyan beauty and cosmetics shop. Bun manages dependencies and runs the development and production scripts. The design uses warm cream, rose pink, and cocoa with original editorial imagery. It connects to the Go REST API with TanStack Query; no GraphQL is used.

## Run locally

Requires Bun 1.4 or later. Start the Go API on port 4000 and create a `.env` file in the project root:

```sh
NEXT_PUBLIC_SITE_URL=http://localhost:3000
API_BASE_URL=http://localhost:4000/api/v1
EMMAC_API_KEY=
NEXT_PUBLIC_MEDIA_HOSTS=media.shopi.co.ke
AI_PROVIDER=auto
OPENAI_API_KEY=
GEMINI_API_KEY=
GOOGLE_PLACES_API_KEY=
```

All settings live in this one file. Git ignores it because it holds secrets, so never commit it. Then:

```sh
bun install --frozen-lockfile
bun dev
```

Open `http://localhost:3000`. Set `API_BASE_URL` to the Go API origin ending in `/api/v1`. If Go `API_KEYS` is enabled, set `EMMAC_API_KEY` in `.env`. This key stays server-side. Set `NEXT_PUBLIC_SITE_URL` to the public storefront origin before deployment so canonical URLs, the sitemap, and structured data use the right address. The Go API's `CORS_ORIGIN` does not need the storefront when requests use the Next.js proxy.

The homepage and explanatory pages can render while the Go API is offline. Product listings, bag actions, sign-in, and checkout need the API and MongoDB running. Add real products, categories, brands, and images through the Go admin API.

## Structure

- `src/app`: routes, metadata, sitemap, robots, REST proxy, and session handlers.
- `src/components`: reusable store UI and TanStack Query provider.
- `src/lib`: REST types, client, server fetcher, formatting, and site settings.
- `public/images`: original Emmac editorial images.

## Search visibility

Set `NEXT_PUBLIC_SITE_URL` to the shop's https address when building for production. Canonical URLs, the sitemap, structured data and the product feed all use it. A build with any other address (local, a Vercel preview, plain http) sends `X-Robots-Tag: noindex` on every response. For a staging site with its own https address, set `SITE_INDEXING=off`.

| URL                                                                   | In search results                                 | Canonical     |
| --------------------------------------------------------------------- | ------------------------------------------------- | ------------- |
| `/`, `/about`, `/faq`, `/routine`                                     | Yes                                               | Itself        |
| `/shop`, `/shop/<category>`, `/shop?brand=<brand>`                    | Yes, when it has products                         | Itself        |
| The same with `?page=2` and up                                        | Yes; 404 past the last page                       | Itself        |
| The same with `?sort=` or tracking parameters                         | Folded into the page above                        | The clean URL |
| `?q=`, price, stock, sale and rating filters, brand within a category | No (`noindex, follow`)                            | None          |
| `/products/<slug>`                                                    | Yes, also when out of stock; 404 when unpublished | Itself        |
| `/products/<slug>?variant=<id>`                                       | Opens that option                                 | The product   |
| Cart, checkout, account, orders, receipts                             | No                                                | None          |

When the catalogue API is down, product pages, the sitemap and the feed answer with a 5xx, never a 404 or a short list, so search engines keep what they have.

Ratings go into structured data only when every published review of the product is a verified purchase. Google forbids marking up reviews that are not from real customers.

`/feeds/google.xml` is the product feed for Google Merchant Center, one offer per option. It leaves out demo products (pictures under `/products/seed/`), options without a picture or price, and options sold on request; the comment on its second line counts them. Supplements carry `custom_label_0` `health-review`, so they can be held back until someone has checked them against Google's health rules. The feed needs an API version with `GET /products?view=detail`.

## Checkout

The Next.js server routes forward only storefront REST paths to Go. API keys and access/refresh tokens stay in HTTP-only cookies or on the server. A guest cart is stored with an HTTP-only cart cookie and merged when the buyer signs in. A checkout attempt reuses its `Idempotency-Key` until the API returns an order. The order page polls while M-Pesa is pending and offers a manual verification button.

The Go API's local Daraja credentials are production credentials. Setting its `MPESA_CALLBACK_BASE_URL` and placing a real M-Pesa order can charge a buyer. No live charge is made by this project setup.

### Address search

Set `GOOGLE_PLACES_API_KEY` to a Google Cloud key with **Places API (New)** enabled. The server route `/api/places` uses it to suggest Kenyan addresses to signed-in customers at checkout and in the address book, and fills in the town and county of the one they choose. The key stays on the server. If you restrict it, restrict it by server IP address, not by website. Without the key, customers type the address themselves.

## Notifications

`NotificationsLive` in the root layout opens `/api/notifications/stream` while a signed-in customer's tab is visible. It shows each new notification, updates the Profile badge and refreshes open order pages. Sold-out options on a product page offer "Notify me when back". Customers manage all of it at `/account?tab=notifications`. Email and SMS are set up in the API; see its README.

## AI Beauty Advisor

The Advisor tab (`/routine`) and desktop chat use the shared server route `/api/routine`. Set
`AI_PROVIDER` to `gemini`, `openai`, or `auto` in the storefront's server
environment. Set `GEMINI_API_KEY` or `OPENAI_API_KEY` for the provider you use.
The text model can be overridden with `GEMINI_TEXT_MODEL` or `OPENAI_TEXT_MODEL`,
and the legacy `GEMINI_MODEL` and `OPENAI_MODEL` aliases also work. In automatic
mode OpenAI takes preference when both keys are present. If the preferred
provider has no key, the other configured provider is used. Restart the
storefront after changing these settings.

The chat sends recent messages to the configured model to answer follow-up
questions. Product links and displayed prices come from the Emmac catalogue.

### Photos

Shoppers can add a photo of their skin, hair or nails. The browser shrinks it to
a JPEG, which also removes location details. The API stores it in the private R2
bucket set by its `R2_PRIVATE_BUCKET` and returns it only to the chat's owner,
who can delete it. Closing an account deletes its chats and photos.

The server sends the AI each photo once, with its own question, at medium
detail. Later questions rely on the description in the reply. The catalogue goes
as short numbered lines. Both keep tokens down. Use a paid Gemini project: on
the free tier Google may use what is sent to improve its products.

### Cost

- Gemini runs with `thinkingLevel: "minimal"`. Thinking is billed as output, and
  `medium` cost about three times as much per answer.
- So safety is not left to the model. `advisor.ts` only offers plain products in
  pregnancy, breastfeeding or for children, and removes all products when a
  question needs a doctor.
- 40 catalogue lines and the last 9 messages are sent with each question.
- The same short first question is answered from memory for an hour.
- The API allows each account or address 10 answers a minute and 100 a day.
- The server logs `Advisor tokens` for every answer, so use is easy to check.

## Loading states

Wrap the real component in `<Skeleton loading label="…">` and give it sample data
from `src/lib/samples.ts` while the request is pending. Its text turns into soft bars and
its pictures are hidden, so the placeholder has the same shape as the page and
nothing moves when the data arrives. Do not add "Loading…" text or hand-drawn
grey boxes.

```tsx
const { data: loaded, isPending } = useOrders();
const orders = loaded?.items ?? (isPending ? sampleOrders(3) : []);
```

## Formatting on save

Open this repository in VS Code or Cursor and install the recommended Prettier and ESLint extensions. The committed `.vscode/settings.json` formats supported files when saved and applies auto-fixable ESLint rules on save. Install dependencies first with `bun install --frozen-lockfile` so the extensions use the project-local tools.

You can also run `bun run format`, `bun run format:check`, and `bun run lint:fix` from the terminal.

## Checks

```sh
bun run typecheck
bun run lint
bun run build
```

## Google sign-in

Set `GOOGLE_CLIENT_ID` to the same Google Identity Services web client ID in the storefront and the Go API. The sign-in button uses the browser credential flow, so a client secret and redirect URI are unnecessary. Add the storefront’s exact scheme, host and port under **Authorized JavaScript origins** for that Google web client, including the development origin used by your browser. See [Google’s client setup](https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid).

An existing email account confirms its Emmac password the first time it connects to Google. New Google accounts can set an Emmac password in **Password & security**.

Behind a managed ingress that always overwrites a single client-IP header, set `TRUSTED_CLIENT_IP_HEADER` to that header's name. The storefront sends the validated address as `X-Forwarded-For` for its API proxy routes. The Go API must separately trust only the immediate storefront or gateway addresses through `TRUSTED_PROXY_CIDRS`. Leave both settings empty unless you control the forwarding chain.
