# Tool choices

What the web client is built with, why, and what I considered instead. The
general rule I followed: prefer the platform, add a library only when it
removes real work or real risk, and keep the dependency list short enough to
read in one go.

## Framework

### Next.js (App Router), React, TypeScript

I needed server code next to the UI for one reason above all: the API issues a
JWT with no refresh token, and I did not want it readable by JavaScript in the
browser. Next.js route handlers let me keep the token in an httpOnly cookie and
proxy requests to the API without running a separate backend. The App Router
also gives route groups for the signed-in and signed-out layouts, per-route
loading and error files, and a route guard (`proxy.ts`).

Considered: a Vite single-page app. It is simpler to host, but it would have
needed either the token in browser storage or a separate proxy service, which
is more to deploy and secure than a few route handlers.

TypeScript runs with `strict: true` and no `any`. With an API that publishes no
response schemas, types are the main defence against misreading a payload.

### Turbopack

It is Next.js 16's default bundler for dev and build. I kept the default.

## Styling and components

### Tailwind CSS 4

The designs come with a fixed palette and type scale. I put those in the
Tailwind theme and removed the default colours, so every colour in the app
traces back to the design file. Utility classes keep the styles next to the
markup and leave no unused CSS behind.

Considered: CSS Modules. They work well, but every component would have needed
its own file, and sharing design tokens would have meant custom properties
anyway.

### shadcn/ui on Radix primitives

Dialogs, menus, selects, tabs and switches are where accessibility usually
breaks: focus traps, focus restore, roving tab index, ARIA states. Radix
(`radix-ui`) gets those right, and shadcn/ui copies the components into the
repo, so I can change them (I did, for focus rings and sizes) without forking
a package. `class-variance-authority` handles button variants, and `cn` merges
Tailwind classes without conflicts.

Considered: MUI and Chakra. Both are accessible, but they bring their own
styling system, which would have fought the design tokens. Building the
primitives myself was not a good use of time.

### lucide-react

The icon set shadcn/ui expects. It is tree-shaken per icon, and every icon is
marked `aria-hidden` next to a text label.

### sonner

The toaster shadcn/ui ships with. It announces toasts through a polite live
region.

### tw-animate-css

Supplies the enter and exit animations the shadcn/ui components reference.

### next/font

Loads Inter, self-hosted at build time, so the browser makes no request to
Google and the layout does not shift while the font loads.

## Data and forms

### TanStack Query v5

Almost every screen is a view of API data. TanStack Query gives caching,
deduplication, background refetch, refetch on focus (the notification bell
uses it), retries, and optimistic updates with rollback, which I would
otherwise have written by hand and less carefully. Because it owns server
state, there is no global store.

Considered: SWR, which is lighter but has weaker support for mutations and
optimistic updates; and React Server Components fetching directly, which would
have meant reading the cookie on every server render and giving up client-side
caching between screens.

### React Hook Form and Zod

Zod does two jobs: it validates form input, and it parses every API response
the UI reads, which strips fields the browser should not see and fails loudly
if a payload changes. React Hook Form keeps inputs uncontrolled, so large forms
do not re-render on every keystroke, and it focuses the first invalid field on
submit. `@hookform/resolvers` connects the two.

Considered: Formik (more re-renders, less actively maintained) and plain
controlled inputs (fine for one form, repetitive for twenty).

### The platform

`fetch` for HTTP, `Intl` for money and date formatting in `Africa/Lagos`,
`URLSearchParams` for filters in the URL, and `BigInt` for converting typed
naira to kobo without floating point.

Considered: axios, date-fns or Day.js, and a money library. None of them did
anything here that the platform does not, and each would have been one more
dependency to update.

## Testing and quality

### Vitest

Shares the TypeScript and path setup with the app, is fast in watch mode, and
runs route-handler tests in a node environment and component tests in jsdom
from the same config.

Considered: Jest, which needs more configuration for ESM and TypeScript.

### React Testing Library and user-event

Tests find elements by role and label, the way assistive technology does, so a
passing test is also evidence that the markup is accessible.

### MSW

Mocks the API at the network layer, so tests exercise the real API client,
error parsing and route handlers rather than a mocked module.

### axe-core

Runs inside the component tests for the main forms. I call it directly rather
than through a wrapper package; the helper is a dozen lines. Colour contrast is
checked by hand because jsdom does no layout.

### ESLint

Next.js's config plus the full `jsx-a11y` recommended rules, which catch
missing labels and keyboard handlers before review.

## Tooling and hosting

### pnpm

Pinned through `packageManager`. Fast installs, a strict `node_modules` that
stops code from importing packages it does not declare, and a supply-chain
policy check on the lockfile at install.

### Vercel

Runs Next.js route handlers and the route guard without extra configuration,
gives a preview deployment per branch, and keeps `API_BASE_URL` as a
server-only environment variable.

Considered: a container on Cloud Run next to the API. That would also work, but
it means maintaining a Dockerfile and build pipeline for a front end that
Vercel supports directly.
