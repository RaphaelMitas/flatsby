# [AGENTS.md](http://AGENTS.md)

You are an agent working in the Flatsby repo. This file exists to tell you how to
change this codebase and what to know before you do. It is not a README. If you want
to know what Flatsby does for the people who use it, read `README.md`. If you want to
know how to touch it without breaking it, keep reading.

Treat what follows as good defaults, not hard rules. The developer prompting you
overrides anything here.

## What Flatsby is

Flatsby is a household management app. People living together share shopping lists,
split expenses, and settle debts. It is a TypeScript monorepo: an Expo app for iOS and
Android, a Next.js app for web, and a set of shared packages that both clients depend
on. The tRPC API lives inside the Next.js app, so the web app is also the backend.

Both clients are real products with real users. Neither is a demo of the other.

## What we never compromise on

**Real-time sync.** The product is people editing the same list at the same time and
seeing it happen. Optimistic updates are everywhere: over twenty components use
`onMutate`, across both clients, and about thirty files invalidate queries. This is
not incidental polish, it is the feature. A change that swaps an optimistic update for a spinner, drops an
invalidation, or makes one client wait on a refetch is a regression even when nothing
throws. If you touch a mutation, say what happens to its optimistic path and its
invalidations.

**Web and mobile parity.** Both clients talk to the same router and the same
validators. A feature that lands on one client is not done. If parity genuinely does
not apply, say so out loud and say why, rather than leaving it silently uneven. This
is the single most common way work in this repo goes wrong, so there is a checklist
for it below.

## A note from Ruffy

I like small changes that leave the codebase smaller than they found it. Search for
the helper that already exists before you write a new one. Code that rhymes with code
nearby is a signal to refactor, not to copy.

Do not preserve complexity because it is already there, and do not add machinery
because it looks thorough. When you find yourself building a staged rollout, a
migration path, or a config surface I did not ask for, stop and ask. I would rather
review ten lines twice than a hundred once.

Be honest about what you actually ran. "Typecheck passes, I could not run the
simulator" is worth more to me than a confident summary I find out is wrong.

## Glossary

Use these words when you talk to me, because they are the words I use.

- **you**: the agent reading this and changing Flatsby.
- **I**, **me**, **Ruffy**: the person you are working with.
- **user**: someone using the Flatsby app. Not me.
- **group**: a household. The unit of sharing and the unit of access control.
- **member**: a user's membership in a group, carrying a role.
- **list**: a shopping list, owned by a group.
- **expense**: a cost one member paid, split across members.
- **settlement**: a payment that clears debt between two members.
- **surface**: one place a feature has to exist. See the checklist below.
- **client**: the Expo app or the Next.js app.
- **shared packages**: everything under `packages/`, which both clients depend on.
- **catalog**: the pinned dependency versions in `pnpm-workspace.yaml`. Bumping a
dependency usually means editing the catalog, not a package's `package.json`.



## Hit every surface

The most common defect here is a change that works on the path you tested and is
missing everywhere else. Before you call work done, walk this list and say which
entries applied.

- **Both clients.** `apps/expo` and `apps/nextjs`. Shared behavior belongs in
`packages/`, not copied into each client.
- **The router.** `packages/api/src/router/`. New data access goes through a procedure,
not a direct query from a client.
- **The validators.** `packages/validators/`. Input and output shapes are shared Zod
schemas using `zod/v4`. If you changed a shape in one place and not here, the other
client will find out at runtime.
- **The schema.** `packages/db/`. Schema changes need a generated migration, not just
a push.
- **Group scoping.** Every query that reads group data goes through a membership
check in `packages/api/src/effect/groups.ts`: `requireMember` or `getGroupWithAccess`
when you have a group id, `requireMemberIn` when the members came with the row. There
is no group-scoped procedure middleware, so this is enforced per router and easy to forget. Forgetting
it leaks one household's data to another.
- **Optimistic paths.** If a mutation has an `onMutate`, changing its input or output
means changing the optimistic update too.
- **E2E flows.** `apps/expo/e2e/flows/` covers auth, expenses, group, and
shopping-list. A feature change in one of those areas usually needs its flow
updated. A phone flow is the slowest test there is, so it only checks what the Expo
client does on its own: sign-in, sheets, gestures, the offline queue, optimistic
updates. A rule that lives in `packages/` gets a unit test or a web spec instead.
Android runs every flow. iOS runs only `IOS_FLOWS` in
`apps/expo/e2e/run-flows.mjs`: a real sign-in through onboarding, which is what
catches an app that only breaks there. Every e2e job runs its own Postgres and web app on the runner
(`tooling/github/e2e-stack`) and talks to `http://localhost:3000`, so nothing in the
suite depends on a deployment. Run the suites locally with `pnpm ci:local`, never
`maestro` on its own: without a device it picks whatever it finds first,
someone's own phone or emulator included.

## Where things live

```
apps/expo        Expo app, iOS and Android
apps/nextjs      Next.js web app, and the tRPC API
packages/api     tRPC routers, procedures, group access helpers
packages/auth    Better Auth config, shared by both clients
packages/db      Drizzle schema and migrations
packages/ui      Shared web components, shadcn based
packages/validators  Shared Zod schemas
tooling/         Shared configs, and the composite GitHub Actions setup
```

Complexity belongs at the edges. Routers stay thin, shared logic goes in packages, UI  
components stay dumb.

## Commands

```bash
pnpm dev                      # all apps, watch mode
pnpm dev:next                 # web only
pnpm check                    # Biome and Prettier across the workspace
pnpm check:fix                # fix what is fixable
pnpm typecheck                # every package, this is the one that catches parity breaks
pnpm db:generate              # generate a migration from schema changes
pnpm db:migrate               # apply pending migrations
pnpm db:studio
pnpm ui-add                   # add shadcn components
pnpm -F @flatsby/expo typecheck
pnpm -F @flatsby/nextjs dev
pnpm ci:local [checks web ios android]  # CI on this machine, see --help
pnpm op <command>             # run any command with dev secrets from 1Password
pnpm op-prod <command>        # same, with production secrets
```

Node and pnpm versions come from `.nvmrc` and the root `packageManager` field. Read
them, do not assume them, and do not write them down anywhere else.

A few things that will surprise you:

- `pnpm db:push` is marked interactive in `turbo.json` and fails in a headless shell.
Run `pnpm -F @flatsby/db push --force` instead, which skips turbo. Push is for local
dev and the CI e2e database, real changes get a generated migration.
- Env vars come from the 1Password dev Environment via `pnpm op <command>`, which
works from any worktree, or from a repo-root `.env` via `dotenv`, which never
overrides a variable already set. So under `op`, 1Password's `DATABASE_URL` wins
over a worktree's own `.env`; check which database you are on before a push or
migrate. `@t3-oss/env-nextjs` validates env vars at startup and skips validation
when `CI=true`.
- `pnpm op-prod` points at the production database and services. Never run it
unless Ruffy asks for it in that message.
- `op` and `op-prod` need the 1Password CLI beta (`1password-cli@beta`) and the
Environment IDs in `FLATSBY_OP_ENVIRONMENT` and `FLATSBY_OP_PROD_ENVIRONMENT`.
`pnpm op` runs unattended when the Keychain holds `flatsby-op-dev`, a read-only
service account for the dev Environment only. Without it, and always for
`op-prod`, op blocks on a desktop unlock prompt only Ruffy can answer. If it
hangs or says not signed in, ask rather than retry.
- `pnpm ci:local` runs the checks and the e2e suites against its own stack on
ports derived from the worktree, so several worktrees can run at once. Devices
are throwaway simulators and emulators, or leased from a Simlock gateway when
`SIMLOCK_URL` and `SIMLOCK_TOKEN` are set. Each platform gets `--devices`, or
the machine's `CI_LOCAL_DEVICES`, or 2. Each run writes its logs and a
`summary.json` to `.ci-local/<run>/`; the last five runs are kept. A native build it can't take from the
cache regenerates the worktree's `apps/expo/ios` and `android` folders.
- `pnpm install` runs `pnpm lint:ws` as a postinstall hook.
- `pnpm dev:next` is `turbo watch dev`, so shared packages rebuild on change without  
you restarting anything.

