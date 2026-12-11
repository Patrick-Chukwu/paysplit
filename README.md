# PaySplit Web

The web client for PaySplit, a salary-splitting app. A user gets a dedicated
salary account, and split rules move each salary into wallets (money set aside
inside PaySplit) and to beneficiaries (external bank accounts) on payday.

This repository is UI only. It consumes the PaySplit REST API and does not
implement business rules that belong to the backend; where the backend
enforces something, such as KYC gating, the UI mirrors it and explains it.

Live: `https://<your-deployment>.vercel.app` (placeholder)

## Setup

Requirements: Node.js 20.9 or later (developed on 24) and pnpm 12, pinned in `packageManager`.

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

`.env.local` needs one variable:

| Variable       | Purpose                                                                 |
| -------------- | ----------------------------------------------------------------------- |
| `API_BASE_URL` | The API base URL including `/api/v1`. Server-only; must be `https` in production. |

It is read on the server only and validated on first use, so a missing or
malformed value fails the first request with a clear error rather than the build.

## Scripts

| Script            | What it does                                     |
| ----------------- | ------------------------------------------------ |
| `pnpm dev`        | Development server on http://localhost:3000      |
| `pnpm build`      | Production build                                 |
| `pnpm start`      | Serve the production build                       |
| `pnpm lint`       | ESLint, including the full jsx-a11y recommended set |
| `pnpm typecheck`  | Generates Next.js route types, then `tsc --noEmit` |
| `pnpm test`       | Vitest, once                                     |
| `pnpm test:watch` | Vitest in watch mode                             |

## Project structure

```
src/
  app/                    Routes only: pages, layouts and route handlers
    (marketing)/          The public landing page, with no app shell or query cache
    (auth)/               Sign up, verify, sign in, password reset
    (app)/                The signed-in app: dashboard, transactions,
                          destinations, notifications, settings, onboarding
    api/auth/*            Route handlers that set and clear the session cookie
    api/proxy/[...path]   Forwards allowed requests to the API with the token
  features/<feature>/     api.ts, hooks.ts, schemas.ts, types.ts, components/
  components/ui/          Feature-agnostic UI (shadcn/ui primitives and our own)
  lib/                    Helpers: API client, money, dates, query keys, session
  proxy.ts                Route guard (Next.js 16's name for middleware)
  test/                   Fixtures sampled from the sandbox API, test helpers
docs/                     Smoke-test checklist and tool choices
```

## Architecture

### Session: the browser never sees the token

Next.js route handlers act as a thin backend-for-frontend.

- `app/api/auth/*` calls the API's login, set-password, verify-email,
  change-password and logout endpoints, stores the JWT in an httpOnly,
  `Secure` (in production), `SameSite=Lax` cookie, and returns only the user
  and onboarding state.
- `app/api/proxy/[...path]` forwards everything else, adding
  `Authorization: Bearer <cookie>`. It only forwards paths and methods on an
  allowlist (`lib/api/proxy-allowlist.ts`), so admin endpoints and the
  token-issuing auth endpoints are unreachable from the browser.
- A 401 from the API clears the cookie and marks the response with a header;
  the client then redirects to `/sign-in?next=…`. Change-password has its own
  handler because a wrong current password is also a 401 and must not end the session.
- `proxy.ts` only checks that the cookie exists, to redirect between the
  landing page, the auth pages and the app: `/` is public, but a signed-in
  visitor goes straight to the dashboard. Validity is the API's job.

Client code calls the API only through `lib/api/client.ts`, which turns error
bodies into a typed `ApiError` with the API's error code. Each feature maps
those codes to its own user-facing messages; server text is never shown.

### Feature folders

Each feature owns its API calls, query hooks, Zod schemas and components. The
spec has no response schemas, so every response schema was written from a real
sandbox response, and a comment says so. Shapes not yet seen (see Known
limitations) are left out rather than guessed.

### Server state

Server state lives in TanStack Query only; there is no global store. All query
keys come from one factory in `lib/query-keys.ts`, so a mutation can invalidate
a whole feature. Filters and pagination live in the URL. Optimistic updates
(notification preferences, mark all as read) snapshot the cache and roll back
on failure.

Every data screen goes through `components/ui/query-state.tsx`, which renders
the four states: a skeleton shaped like the result, an empty state with a next
action, an error with retry, and the data. A failed background refetch keeps
the data on screen; a global handler toasts once if that failure was a lost
connection, and a banner shows while the browser is offline.

## Money and dates

- Money is integer kobo everywhere (NGN 1 = 100 kobo), as the API sends it.
  `parseNairaToKobo` parses typed input such as `1,500.50` with string and
  `BigInt` arithmetic, so no amount passes through a float. `formatKobo` shows
  whole naira when there are no kobo, as the designs do.
- Dates are formatted with `Intl` in `Africa/Lagos`, whatever the machine's
  zone. Date filters are sent as `YYYY-MM-DD` Lagos calendar dates. The test
  run pins `TZ` to Los Angeles to prove the helpers do not depend on the host zone.

## Accessibility

The target is WCAG 2.2 AA.

- Every input has a visible label. Errors are linked with `aria-describedby`;
  on a failed submit, focus moves to the first invalid field or to the
  form-level alert.
- Dialogs and menus use Radix primitives, which trap and restore focus.
- Focus rings are always visible (Blue 700, at least 5.8:1 on every surface).
- Status never relies on colour alone: badges carry text, active nav items
  change weight and gain an underline or bar.
- Touch targets are at least 24x24px. The cash-flow chart has a visually
  hidden data table with the same figures for screen readers.
- Toasts, copy confirmations and async results are announced through live regions.
- `jsx-a11y` runs on every lint, and axe-core runs in the component tests for
  the main forms (empty and with errors).

## Testing

Vitest with React Testing Library and MSW. Tests cover pure helpers (money,
dates, phone numbers, allocation, filters), the BFF route handlers and proxy
allowlist (in the node environment), query hooks including optimistic updates
and rollback, and the main forms, with axe checks. Fixtures in `src/test` are
sandbox responses with fake ids, kept raw so tests can prove internal fields
are stripped before reaching the browser.

`docs/smoke-test.md` is the manual checklist for a deployed build.

## Known limitations

- The sandbox test account has not passed KYC, so several response shapes have
  never been seen. The UI that depends on them is not built: the Split Rules
  page (the nav link leads to a 404), transaction rows, detail and receipt,
  the beneficiary list and detail, and individual notification rows. Forms and
  helpers for some of these (split rule form, allocation maths, status badges)
  exist and are tested, waiting for those screens.
- The primary blue `#33A7F5` is 2.6:1 against white, below AA. It is kept to
  match the design. Input borders (1.4:1) also fall short of the 3:1 non-text minimum.
- The CSP allows inline scripts because pages are statically rendered and
  cannot carry a per-request nonce. Images allow any `https:` host until the
  profile photo host is known.
- The API marks no notification preference as mandatory, so none is shown locked.
- The change-password response has no published schema; the handler assumes
  the login response's token fields and signs the user out safely if they differ.
- There is no dark theme; the designs are light only.

## What I would do next

1. Approve KYC on a sandbox account, capture the missing response shapes, and
   build the Split Rules page, transaction rows and receipt, and notification rows.
2. Agree contrast fixes with design: a darker primary for text and buttons,
   and stronger input borders.
3. Ask the backend for response schemas in the OpenAPI spec, then generate the
   Zod schemas from it instead of sampling.
4. Add a few Playwright end-to-end tests for sign-up, onboarding and settings
   against a seeded environment, and run lint, typecheck and tests in CI.
5. Move to a nonce-based CSP once some pages need dynamic rendering anyway.
