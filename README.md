# Sprint Zero · ServiceDesk

An associate developer assessment set inside Spruce, a fictional organisation. Employees report IT problems, support agents take ownership of tickets, and administrators manage the team. You’re joining an existing project with a working baseline and a backlog of engineering and product issues.

## What we expect

**You have 24 hours from the start time in your invitation to submit. We recommend about four hours of active work.**

Choose as many issues as you think you can do well in that time. One to three well-chosen changes that you can explain and demonstrate are a complete submission. You can also narrow a larger issue to a useful slice or propose an improvement of your own. Start from the [public issue backlog](https://github.com/AR-Experts-LTD/engineering-sprint-zero/issues).

We assess the quality of your investigation, decisions and verification, not the number of issues you close. AI assistance is encouraged and optional. Clone this repository, push it to a new **private** repository on your own GitHub account, and add your reviewer as a collaborator. Everything you submit lives in that repository: your pull requests, plus `submission/SUBMISSION.md` and any AI excerpt on your `main` branch. [CONTRIBUTING.md](CONTRIBUTING.md) describes the path from invitation to submission.

## Run the desk

From the repository root, with Docker and Docker Compose v2 or later running:

```sh
docker compose up --build -d --wait
```

Open **[ServiceDesk on your computer](http://127.0.0.1:4100)**.

> **Port 4100 already in use?** Run `DESK_PORT=4110 docker compose up --build -d --wait` and open port 4110 instead.
>
> **First run:** Docker downloads the Node.js and PostgreSQL images and the npm packages. This can take a while on a slow connection. Later builds reuse them.

Startup applies the Prisma migrations and seeds six fictional users, twenty tickets and four comments. Subsequent starts preserve changes in a named PostgreSQL volume. The app listens on loopback and the database is internal to Compose.

```sh
docker compose ps                    # Both services should be healthy
docker compose logs --tail=80 app    # Inspect migration, seed and startup output
docker compose exec app npm test     # Frontend components, backend unit and HTTP/database tests
docker compose down                 # Stop the desk and retain your data
```

After changing code, run `docker compose up --build -d --wait` again or use the live development setup below.

## Try a ticket from both sides

The sign-in page has a shortcut for each role. To sign in manually, use one of the fictional accounts below with the public demo password `Spruce-Desk-42`. These credentials belong only to this local exercise.

| Role | Demo email | Try this |
| --- | --- | --- |
| Employee · Alix Rowan | `employee@spruce.example` | Create a ticket, post a comment and use the queue to follow your requests. |
| Support agent · Mika Lane | `agent@spruce.example` | Find that ticket by title, claim it, set it to In progress and reply. |
| Administrator · Remy Ash | `admin@spruce.example` | Open People to view accounts and change a teammate’s role. Administrators can also handle tickets. |

Use separate browser profiles to keep simultaneous sessions. A second agent is available at `agent2@spruce.example`. Refresh Alix’s ticket detail to see Mika’s update. The Overview counts reflect the signed-in user’s visible tickets.

## Develop with live reload

Use Node 22.12 or later in the Node 22 series, npm, and Docker Compose. Run the following at the repository root. If you already started the full stack, run `docker compose down` first to free the API port.

```sh
docker compose -f compose.yaml -f compose.dev.yaml up -d --wait db
export DATABASE_URL='postgresql://servicedesk:local-demo-only@127.0.0.1:55432/servicedesk'
npm ci
npm run generate
npm run db:deploy
npm run db:seed
npm run dev:api
```

In a second terminal at the repository root, run `npm run dev:web` and open [the Vite development server](http://127.0.0.1:5173). Vite forwards `/api` to Express on port 4100. Only the development override publishes PostgreSQL on loopback port 55432. If that port is occupied, set `DESK_DB_PORT` for Compose and update the port in `DATABASE_URL` to match.

## Build and test on the host

In a terminal with the same `DATABASE_URL` exported and the migrated database running:

```sh
npm run build
npm test
```

The build generates Prisma Client, type-checks both workspaces and produces the Express server and Vite bundle. The HTTP tests start a local API against PostgreSQL and create their own uniquely named fixtures. They can run without demo seed data. To run one suite, use `npm test -w @sprint-zero/client` or `npm test -w @sprint-zero/server`. GitHub Actions runs the build and baseline tests against its own PostgreSQL service on pushes and pull requests.

To serve the built app directly from Node, stop the development servers, keep the database running, and run `npm start` in the terminal with `DATABASE_URL` exported. Open [the built app](http://127.0.0.1:4100).

## Find your way around

| Path | What lives there |
| --- | --- |
| `client/src/` | React screens for Overview, Ticket queue, ticket details, new requests, sign-in and People. The browser uses same-origin cookie sessions. |
| `server/src/` | Express routes under `/api`, session and role checks, ticket operations and dashboard counts. |
| `server/prisma/` | PostgreSQL schema, versioned migrations and repeatable demo seed. |
| `server/test/` and `client/src/workspace.test.tsx` | API integration, password and rendered UI tests. |
| `.github/` | PR template and baseline CI workflow. |
| `submission/` | Your submission summary. Commit `SUBMISSION.md` and, if you used AI, `ai-log.md` to `main` in your repository. |

`GET /api/health` checks database connectivity. The access roles and ticket data live on the server. All people, tickets and comments in the seed are fictional.
