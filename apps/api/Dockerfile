# Containerized API. Build from the repo root (monorepo build context):
#   docker compose build api   /   docker compose up -d
FROM node:22-alpine
RUN corepack enable
WORKDIR /app

# Install dependencies first, using only the workspace manifests for better
# layer caching (this layer is reused until a package.json or the lockfile change).
COPY pnpm-workspace.yaml package.json pnpm-lock.yaml ./
COPY packages/shared/package.json packages/shared/package.json
COPY apps/api/package.json apps/api/package.json
COPY apps/web/package.json apps/web/package.json
RUN pnpm install --frozen-lockfile

# Copy the rest of the sources and generate the Prisma client.
COPY . .
RUN pnpm --filter @marketplace/api exec prisma generate

WORKDIR /app/apps/api
EXPOSE 3000

# Apply migrations, then start the API. tsx runs the TypeScript sources directly
# (the same way `pnpm dev` does), so the workspace `@marketplace/shared` package
# resolves without a separate transpile step.
CMD ["sh", "-c", "pnpm exec prisma migrate deploy && pnpm exec tsx src/index.ts"]
