# Adapted from the Turborepo example at
# https://github.com/vercel/turbo/blob/main/examples/with-docker/apps/api/Dockerfile

# Pin the multi-platform index digest so amd64 and arm64 use the same reviewed release.
FROM node:26.14.0-trixie-slim@sha256:0266f6c9d930c7e62881a56f737231ea23fc02b0e96703da0784a09032f71389 AS base

ARG TARGETARCH

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME/bin:$PATH"

WORKDIR /app
COPY package.json ./

RUN apt-get update \
	&& apt-get install -y --no-install-recommends ca-certificates curl \
	&& rm -rf /var/lib/apt/lists/*

# Verify the release archive before extracting or running pnpm. Update these
# hashes from the pnpm GitHub release assets when packageManager changes.
RUN set -eu; \
	case "$TARGETARCH" in \
		amd64) pnpm_arch=x64; pnpm_sha256=b515e29f2ac1adc0fbe63173414a6682827baff24f17e7ad3476821bdef236ac ;; \
		arm64) pnpm_arch=arm64; pnpm_sha256=dd03f7616625ff8f13d952f641f0864a2300d73d0a751a682737615bd9f9a7a2 ;; \
		*) echo "Unsupported pnpm architecture: $TARGETARCH" >&2; exit 1 ;; \
	esac; \
	pnpm_version="$(node -p "require('./package.json').packageManager.split('@')[1]")"; \
	curl -fsSL "https://github.com/pnpm/pnpm/releases/download/v${pnpm_version}/pnpm-linux-${pnpm_arch}.tar.gz" -o /tmp/pnpm.tar.gz; \
	printf '%s  %s\n' "$pnpm_sha256" /tmp/pnpm.tar.gz | sha256sum -c -; \
	mkdir -p "$PNPM_HOME/bin"; \
	tar -xzf /tmp/pnpm.tar.gz -C "$PNPM_HOME/bin"; \
	rm /tmp/pnpm.tar.gz; \
	test "$(pnpm --version)" = "$pnpm_version"

FROM base AS toolchain

COPY pnpm-lock.yaml pnpm-workspace.yaml ./
COPY tools/docker-toolchain/package.json tools/docker-toolchain/

# Install the workspace's locked Turbo and its platform binary before pruning.
RUN pnpm --filter @repo/docker-toolchain --fail-if-no-match install --frozen-lockfile --ignore-scripts --no-runtime \
	&& tools/docker-toolchain/node_modules/.bin/turbo --version

# ---
# - We download packages asap to avoid re-downloads on code changes
# - We only redownload when the lockfile changes
# ---
FROM base AS fetcher

COPY pnpm*.yaml ./
RUN --mount=type=cache,id=pnpm-store,target=/pnpm-store \
	pnpm fetch --store-dir=/pnpm-store --config.ignore-scripts=true

# ---
# Use Turbo prune to pull out relevant dependencies only.
# ---
FROM toolchain AS pruner

WORKDIR /app
COPY . .
RUN tools/docker-toolchain/node_modules/.bin/turbo prune api --docker

# ---
# Build the app
# ---
FROM fetcher AS builder

WORKDIR /app

# Copy lockfile and package.json's of isolated subworkspace
COPY --from=pruner /app/out/pnpm-lock.yaml ./pnpm-lock.yaml
COPY --from=pruner /app/out/pnpm-workspace.yaml ./pnpm-workspace.yaml
COPY --from=pruner /app/out/json/ .

# Install all deps (prod & dev) from the cache
RUN --mount=type=cache,id=pnpm-store,target=/pnpm-store \
	pnpm install --frozen-lockfile --ignore-scripts --store-dir=/pnpm-store

# Copy source code of isolated subworkspace
COPY --from=pruner /app/out/full/ .

# Generate the Prisma client and build the API's compiled workspace dependencies.
RUN pnpm exec turbo run db:generate build --filter=api...

# Reinstall production dependencies while preserving workspace package paths.
# Node does not type-strip TypeScript files located under node_modules.
# Drop only the installed trees -- `turbo run clean` would also delete build
# output the runtime needs, such as packages/email/dist.
RUN rm -rf node_modules apps/*/node_modules packages/*/node_modules

# Optional dependencies stay installed: sharp ships its native binaries as
# optional platform packages (@img/sharp-*), so --no-optional would break image
# processing. Install scripts stay disabled; Chromium is installed explicitly in
# the runner stage instead of by playwright-chromium's postinstall.
RUN --mount=type=cache,id=pnpm-store,target=/pnpm-store \
	pnpm install --prod --frozen-lockfile --ignore-scripts --store-dir=/pnpm-store

# The API executes TypeScript directly, so validate the installed production
# graph instead of relying on frontend tree shaking, then import every route
# module against it.
RUN pnpm --filter api run check:runtime-dependencies \
	&& pnpm --filter api run smoke:routes

# ---
# Run the app (yippee!)
# ---
FROM node:26.14.0-trixie-slim@sha256:0266f6c9d930c7e62881a56f737231ea23fc02b0e96703da0784a09032f71389 AS runner

WORKDIR /app

ENV NODE_ENV="production"
ENV PORT="3001"
ENV PLAYWRIGHT_BROWSERS_PATH="/app/.playwright"

COPY --chown=node:node --from=builder /app .

# Recipe imports render pages in Chromium. Install the browser and its system
# libraries with the locked playwright-chromium version from the production graph.
RUN node apps/api/node_modules/playwright-chromium/cli.js install --with-deps chromium \
	&& rm -rf /var/lib/apt/lists/* \
	&& chown -R node:node "$PLAYWRIGHT_BROWSERS_PATH"

# The API runs with node alone. Drop the image's bundled npm so its vendored
# dependencies cannot carry vulnerabilities into the production image.
RUN rm -rf /usr/local/lib/node_modules/npm /usr/local/bin/npm /usr/local/bin/npx

USER node

EXPOSE 3001

CMD ["node", "--import", "./apps/api/src/instrument.ts", "apps/api/src/index.ts"]
