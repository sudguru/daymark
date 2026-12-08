# Copilot instructions

## Commands

- `npm run dev` starts the Vite development server.
- `npm run build` creates the production build.
- `npm run preview` serves the production build locally.
- `npm run typecheck` runs TypeScript with `tsc --noEmit`.

There are no test or lint scripts configured in `package.json`.

## Architecture

- This is a React SPA. `src/main.tsx` mounts the app and `src/router.tsx` configures TanStack Router.
- Routes are file-based under `src/routes/`. The Vite TanStack Router plugin generates `src/routeTree.gen.ts`; do not edit that generated file manually.
- `src/routes/__root.tsx` checks the Supabase session for the entire route tree. `/signin` is the unauthenticated entry point; other routes require a user.
- Supabase Auth handles sign-in. The profile page reads and writes `public.profiles`; its schema and row-level security are defined in `supabase/migrations/`.
- Todo data is currently stored in browser `localStorage`, not Supabase. `src/data/todos.ts` owns parsing, validation, and mutations; list and detail routes use those helpers.

## Repository conventions

- Define routes with `createFileRoute` and keep route-specific loaders/components in their route files. Use typed TanStack `Link`/navigation APIs rather than raw URL construction.
- The todo list's `q`, `status`, and `sort` state is URL search state validated with Zod in `src/routes/index.tsx`. Keep filters and sorting driven by that validated state.
- Keep all todo persistence behind `src/data/todos.ts`; its reader validates stored JSON and throws a descriptive error for invalid data.
- Use the shared browser Supabase client from `src/lib/supabase/client.ts`. Local configuration is `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`, documented in `.env.example`.
- Database changes belong in timestamped SQL migrations under `supabase/migrations/`; profile access must remain user-scoped through RLS.
- Shared layout and visual styles live in `src/components/` and `src/styles.css`. Route failures and loading states use the components in `src/components/RouteStates.tsx`.

## Product direction

- Treat tasks, income, and expenses as connected: tasks represent work that earns money or incurs costs, and reports should help users understand that relationship.
- Build useful deterministic reports first. Their calculations and figures must come from explicit, structured data and remain authoritative.
- Integrate OpenUI as a complementary generative-UI showcase: help users discover and explore reports the built-in set may not anticipate, without replacing trusted calculations.
- Keep report data access and calculations independent of any particular LLM provider; generated presentations must not invent or silently alter financial figures.
