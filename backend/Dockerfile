# The server as one container image, for AWS (ECS Fargate). Built from backend/: docker build -t alr-api backend
# Pinned to an exact Node version and image digest (checked on Docker Hub 2026-12-20) so a rebuild never changes by itself.
ARG NODE_IMAGE=node:26.15.1-slim@sha256:a74d637856659a6f5bb7e8e815a0c9c0be1901711ae0d0279c1e8a53e8d0c27e

# Stage 1: everything needed to compile.
FROM ${NODE_IMAGE} AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci
COPY tsconfig.json tsconfig.build.json nest-cli.json ./
COPY src ./src
RUN npm run build

# Stage 2: only the packages the running server needs.
FROM ${NODE_IMAGE} AS production-packages
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

# Stage 3: the image that runs. No compiler, no tests, no settings file, no secrets.
FROM ${NODE_IMAGE}
ENV NODE_ENV=production
WORKDIR /app
COPY --from=production-packages --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --chown=node:node package.json ./
# The Amazon RDS certificates, public, so the server can check it talks to the real database.
COPY --chown=node:node certs ./certs
# The database change files travel with the image so the one-off migrate task can apply them.
COPY --chown=node:node drizzle ./drizzle
# Never run as root: the built-in "node" user has no rights outside this folder.
USER node
EXPOSE 3000
# Slim images have no curl, so Node itself asks /health, which never touches the database.
HEALTHCHECK --interval=15s --timeout=3s --start-period=20s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:' + (process.env.PORT || 3000) + '/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "dist/main.js"]
