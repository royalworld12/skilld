# Skilld

**A community registry for reusable AI agent skills.**

Skilld helps people discover, publish, and reuse agent workflows. A skill can include a short description, tags, an install command, prompt configuration, and an optional usage example.

## What you can do

- Browse and search the registry by text or tag.
- Open a skill to inspect its configuration and copy its install command.
- Upvote and save skills, and join discussions with comments.
- Publish new skills and manage your own submissions from the creator dashboard.
- Share pages with route-specific search and social metadata.

## Quick start

### Requirements

- Node.js compatible with Vite 8
- [pnpm](https://pnpm.io/installation)
- A [Clerk](https://clerk.com/) application
- A [Supabase](https://supabase.com/) project

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment variables

Create a `.env.local` file in the project root:

```dotenv
# Clerk
VITE_CLERK_PUBLISHABLE_KEY=pk_test_replace_me
CLERK_SECRET_KEY=sk_test_replace_me

# Supabase
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_KEY=sb_publishable_replace_me
```

Use your own values from the Clerk and Supabase dashboards. The Supabase key used by the app must be a **publishable/anon key**. Do not put a Supabase service-role key or any other secret in a `VITE_` variable; Vite exposes `VITE_` values to browser code. Keep `CLERK_SECRET_KEY` server-side and never commit `.env.local`.

### 3. Prepare Supabase

Create the tables and relationships used by the app, then configure Row Level Security (RLS) policies before enabling writes. This repository does not include database migrations or SQL schema files.

The application expects these records and relationships:

| Table | Fields used by the app |
| --- | --- |
| `users` | `clerk_id`, `email`, `username`, `image_url` |
| `skills` | `id`, `author_id`, `title`, `description`, `tags`, `install_command`, `prompt_config`, `usage_example`, `created_at` |
| `saved_skills` | `user_id`, `skill_id`, `created_at` |
| `skill_upvotes` | `user_id`, `skill_id` |
| `skill_comments` | `id`, `skill_id`, `author_id`, `content`, `created_at` |

`tags` is queried as a Postgres text array. The app joins skills to their authors and counts related upvotes and comments, so create the foreign keys expected by those relationships. Make `users.clerk_id` unique for profile upserts; unique `(user_id, skill_id)` constraints on saved skills and upvotes are also recommended.

The app sends Clerk session tokens with authenticated Supabase writes. Configure Clerk JWT verification for Supabase and write RLS policies that authorize actions using those claims. Client-side ownership checks improve the UI but are not a security boundary—enforce ownership and access rules in the database.

### 4. Run locally

```bash
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000).

## Pages

| URL | Purpose |
| --- | --- |
| `/` | Home page and recently published skills |
| `/skills` | Search and filter the registry |
| `/skills/$skillId` | Skill details, upvotes, saves, and comments |
| `/skills/new` | Publish a skill (sign-in required) |
| `/skills/$skillId/edit` | Edit a skill you authored |
| `/saved` | View your saved skills |
| `/dashboard` | Manage your published skills and activity |
| `/sign-in/*`, `/sign-up/*` | Clerk authentication pages |

Private and account-specific pages are marked `noindex`. Public pages provide page-specific titles and descriptions, Open Graph title/description, and Twitter card metadata. Canonical `og:url` values and a share-card `og:image` are not configured yet.

## How the app is put together

```mermaid
flowchart LR
  Browser[Browser and React UI] --> Router[TanStack Router / Start]
  Router --> Query[TanStack Query cache and route loaders]
  Query --> Skills[Skill data helpers]
  Skills --> Supabase[Supabase database]
  Clerk[Clerk user and session] --> Browser
  Clerk -->|Session token for writes| Skills
  Supabase --> RLS[Row Level Security]
```

- **TanStack Start and Router** provide the server-rendered app shell and file-based routes in `src/routes`.
- **TanStack Query** coordinates route-loader data and client-side cache invalidation.
- **Clerk** provides sign-in, user profiles, and session tokens. `src/start.ts` installs Clerk request middleware; the root layout provides `ClerkProvider`.
- **Supabase** stores skills, saved items, votes, comments, and synced user profiles. Public reads use the publishable client; authenticated writes pass the Clerk token.
- **Tailwind CSS 4** and `src/styles.css` provide the app styling.
- **Biome** handles formatting and lint checks.

Feature queries live in `src/lib/skills.ts`; shared record shapes are in `src/types/skill.ts`. `src/lib/supabase/server.ts` contains a cookie-aware SSR client helper, but current feature queries use `src/lib/supabase/client.ts`.

## Development commands

| Command | Description |
| --- | --- |
| `pnpm dev` | Start the development server on port 3000 |
| `pnpm build` | Create the production client and server bundles |
| `pnpm preview` | Preview the production build |
| `pnpm lint` | Run Biome lint checks |
| `pnpm format` | Check formatting with Biome |
| `pnpm check` | Run Biome formatting and lint checks |

To apply formatting to source files:

```bash
pnpm exec biome format --write src
```

There is no test script configured in `package.json` yet.

## Security notes

- Treat all `VITE_` environment variables as public.
- Use only a Supabase publishable/anon key in browser code; never use the service-role key there.
- Keep Clerk secret keys on the server and out of source control.
- Enable RLS and write database policies for every table with user-owned data.
- Validate ownership in database policies for edits, deletes, comments, bookmarks, and upvotes.

## Project layout

```text
public/                 Static assets, including the favicon
src/
  components/           Shared UI
  hooks/                Bookmark and upvote state
  integrations/         Clerk and TanStack Query setup
  lib/                  Skill, SEO, and Supabase helpers
  routes/               File-based pages and route metadata
  types/                Shared TypeScript data models
```
