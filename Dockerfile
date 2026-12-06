# Build: installs everything, generates the Prisma client and compiles.
FROM node:26.13.1-alpine AS build
WORKDIR /app
COPY package.json package-lock.json prisma7.config.ts ./
COPY prisma ./prisma
RUN npm ci
COPY . .
RUN npm run build

# Production: only what runs the API.
FROM node:26.13.1-alpine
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
# Liveness (12-02): Docker marks the container unhealthy if /health stops answering.
HEALTHCHECK --interval=30s --timeout=3s --start-period=10s \
  CMD node -e "fetch('http://localhost:' + (process.env.PORT ?? 3000) + '/health').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"
# Render's free plan has no pre-deploy command: the migrations run on start.
# migrate deploy only applies what is pending; exec makes node the process
# that receives SIGTERM.
CMD ["sh", "-c", "./node_modules/.bin/prisma migrate deploy && exec node dist/main"]
