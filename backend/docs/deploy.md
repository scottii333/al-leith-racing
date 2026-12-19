# Deploying the API (backend side)

**In plain words:** this page says how our server is packed up and started on AWS, and what it needs from the AWS setup around it. The AWS setup itself (`infra/`) is built separately and the owner presses every button in AWS ([decision 0035](../../mobile/docs/decisions/0035-aws-only.md)). Nothing here talks to AWS.

**State (2026-12-20):** the container image is built and tested on this computer. It is not pushed anywhere yet.

## The container image

The `Dockerfile` in `backend/` makes one image that runs on ECS Fargate. The same image is used for the live server and for the one-off database task, with a different start command.

| Choice | Why |
|---|---|
| Three stages: compile, install only the packages the server runs on, then the final image | The final image has no compiler, tests, docs or `.env`, so it is smaller and has less to attack (OWASP Docker Security, CIS Docker benchmark). About 560 MB, most of it Node itself |
| Base image `node:26.15.1-slim`, pinned by its digest (checked on Docker Hub 2026-12-20, published 2026-12-19) | A rebuild never changes by itself; Dependabot or a monthly check raises the version on purpose. Debian "slim" instead of Alpine, so the database and AWS libraries run on the common C library |
| Runs as the built-in `node` user, never root | A bug in the server cannot change the image's files |
| Listens on `0.0.0.0`, port 3000 (`PORT` changes it) | API Gateway reaches the container from outside it |
| `HEALTHCHECK` asks `/health` (never touches the database) | A database problem does not get a healthy server restarted. ECS uses the same address in the task definition. `/ready` is for the load check, not the restart check |
| `NODE_ENV=production` is set in the image | A forgotten setting can only make the server stricter: production refuses to start without `TRUSTED_PROXIES` |
| No secret in the image: `.dockerignore` keeps `.env` out | Every secret comes from SSM Parameter Store when the task starts (root `CLAUDE.md`, Security) |
| `drizzle/` is copied in | The migration task runs from the image (see below, once built) |

Try it on this computer (never push it):

```sh
docker build -t alr-api backend
docker run --rm -p 127.0.0.1:3000:3000 \
  -e NODE_ENV=production -e TRUSTED_PROXIES=1 \
  -e DATABASE_URL=postgres://alr:alr_local_only@host.docker.internal:5433/alr \
  -e COGNITO_USER_POOL_ID=<pool id> -e COGNITO_CLIENT_ID=<client id> alr-api
curl localhost:3000/ready
```
