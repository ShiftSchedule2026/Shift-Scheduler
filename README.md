# Okwa

Workforce scheduling for security contractors and residential care providers: a web app,
iOS and Android apps (from Release 5) and one API. Read `CLAUDE.md` first; product and
technical documents are in `docs/`.

## Layout

| Path                 | What it is                                                 |
| -------------------- | ---------------------------------------------------------- |
| `apps/web`           | Next.js web app (`@app/web`)                               |
| `apps/api`           | NestJS API and background jobs (`@app/api`)                |
| `packages/contracts` | Zod schemas and shared types: the API contract             |
| `packages/db`        | Drizzle schema, migrations and row-level security policies |
| `packages/vendors`   | One wrapper per vendor; features never call a vendor SDK   |
| `packages/ui`        | Shared design tokens and components                        |

## Install

You need the Node version in `.nvmrc` and the pnpm version in `package.json`
(`packageManager`). Installing with any other pnpm version is refused.

```bash
pnpm install
cp .env.example .env
cp .env.migrate.example .env.migrate
```

`.env.example` lists every environment variable the apps read. Keep real values in `.env`,
which git ignores.

## Run each app

Build everything once first, so the apps can use the shared packages:

```bash
pnpm build
```

API, on the port set by `PORT` in `.env` (3001 in the example):

```bash
pnpm --filter @app/api start
```

Check it with `curl http://localhost:3001/health`, which answers `{"status":"ok"}`.

Web app, in development mode on http://localhost:3000:

```bash
pnpm --filter @app/web dev
```

Or the production build of the web app:

```bash
pnpm --filter @app/web start
```

`pnpm dev` starts both apps together.

## Database

A local Postgres in Docker, then every migration, then the two test companies:

```bash
docker compose up -d --wait
pnpm db:migrate
pnpm db:seed
```

Who to sign in as is in `packages/db/seed/README.md`.

Roles, addresses and how to add a migration are in `packages/db/README.md`.

## Checks

Run these from the repository root before opening a pull request:

```bash
pnpm typecheck
pnpm lint
pnpm format:check
pnpm test
```
