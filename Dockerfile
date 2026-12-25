# Build: installs everything, generates the Prisma client and compiles.
# The tag says the version; the digest pins the exact image (Dependabot updates both).
FROM node:26.15.1-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33 AS build
WORKDIR /app
COPY package.json package-lock.json prisma7.config.ts ./
COPY prisma ./prisma
RUN npm ci
COPY . .
RUN npm run build

# Production: only what runs the API.
FROM node:26.15.1-alpine@sha256:5f34ae846dc28d3666d2929d94301a3cf79ca946c36f467525ee869dfb171e33
ENV NODE_ENV=production
WORKDIR /app
COPY package.json package-lock.json ./
# The client is already in dist: no prisma generate here.
RUN npm ci --omit=dev --ignore-scripts && npm rebuild @prisma/engines && npm cache clean --force
COPY --from=build /app/dist ./dist
COPY prisma7.config.ts ./
COPY prisma/migrations ./prisma/migrations
COPY prisma/schema.prisma ./prisma/
USER node
EXPOSE 3000
# Liveness (14-02): Docker marks the container unhealthy if /health stops answering.
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s \
  CMD node -e "fetch('http://localhost:' + (process.env.PORT ?? 3000) + '/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
# The image prepares its own database: migrate deploy only applies what is
# pending, and exec makes node the process that receives SIGTERM.
CMD ["sh", "-c", "./node_modules/.bin/prisma migrate deploy && exec node dist/main"]
