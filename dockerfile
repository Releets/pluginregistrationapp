# syntax=docker/dockerfile:1

FROM oven/bun:1.3.14 AS base
WORKDIR /app

FROM base AS dependencies
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

FROM base AS production-dependencies
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile --production

FROM dependencies AS build
COPY . .
RUN bun run build

FROM dependencies AS development

COPY --chown=bun:bun . .
USER bun

ENV APP_HOST=0.0.0.0
EXPOSE 3101
VOLUME ["/app/data"]

CMD ["bun", "run", "dev"]

FROM oven/bun:1.3.14-slim AS runtime
WORKDIR /app

COPY --from=production-dependencies /app/node_modules ./node_modules
COPY --from=build /app/package.json ./package.json
# Flatten the self-contained build so runtime resources resolve from /app.
COPY --from=build /app/dist/. ./

RUN mkdir -p /app/data && chown -R bun:bun /app/data

USER bun
ENV NODE_ENV=production
ENV APP_HOST=0.0.0.0
EXPOSE 3101
VOLUME ["/app/data"]

CMD ["bun", "index.js"]
