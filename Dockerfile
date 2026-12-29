FROM node:24-alpine AS deps
RUN apk add --no-cache libc6-compat
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

FROM node:24-alpine AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production
# Written into the pages while building: a new address needs a new build
ARG NEXT_PUBLIC_BASE_URL
# The .env is only lent to the build. Next.js puts a copy in its output, which is removed again
RUN --mount=type=secret,id=env,target=/app/.env,required=true \
    npm run build && rm -f .next/standalone/.env && test -f .next/standalone/server.js

FROM node:24-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
RUN addgroup --system --gid 1001 nodejs && adduser --system --uid 1001 nextjs
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder /app/public ./public
LABEL app=binibazar
# https://binibazar.com/version.txt says which commit is live
ARG COMMIT=unknown
RUN echo "$COMMIT" > public/version.txt
# Resized pictures: kept in a volume, so a new version does not start with none
RUN mkdir -p .next/cache/images && chown -R nextjs:nodejs .next/cache
USER nextjs
EXPOSE 3000
CMD ["node", "server.js"]
