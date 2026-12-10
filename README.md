# Sprint Zero · ServiceDesk

An associate developer assessment set inside Spruce, a fictional organisation. Employees report IT problems, support agents take ownership of tickets, and administrators manage the team. You’re joining an existing project with a working baseline and a backlog of engineering and product issues.

**You have 24 hours from the start time in your invitation. Aim for about four hours of active work.** Choose any number of issues, narrow one to a useful slice, or raise your own. AI assistance is encouraged. Submit PRs to your private candidate repository with a short demo and any relevant, sanitised AI interaction logs. See [CONTRIBUTING.md](CONTRIBUTING.md) for the submission workflow.

## Run the desk

From the repository root, with Docker and Docker Compose v2 or later running:

```sh
docker compose up --build -d --wait
```

Open **[ServiceDesk on your computer](http://127.0.0.1:4100)**. The first build downloads the official images and npm packages. Startup applies the Prisma migrations and seeds six fictional users, twenty tickets and four comments. Subsequent starts preserve changes in a named PostgreSQL volume. The app listens on loopback and the database is internal to Compose.

```sh
docker compose ps                    # Both services should be healthy
docker compose logs --tail=80 app    # Inspect migration, seed and startup output
docker compose exec app npm test     # Frontend components, backend unit and HTTP/database tests
docker compose down                 # Stop the desk and retain your data
```

If port 4100 is occupied, set `DESK_PORT=4110` before the `docker compose up` command and open port 4110. After changing code, run `docker compose up --build -d --wait` again or use the live development setup below.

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

`GET /api/health` checks database connectivity. The access roles and ticket data live on the server. All people, tickets and comments in the seed are fictional.
