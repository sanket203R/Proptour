# ── Backend Dockerfile ──────────────────────────────────────────────────────
# Multi-stage build: deps → production image
FROM node:20-alpine AS deps
WORKDIR /app
COPY package*.json ./
# RUN npm ci --only=production
RUN npm install --only=production

FROM node:20-alpine AS runner
WORKDIR /app

# Non-root user for security
RUN addgroup -S proptour && adduser -S proptour -G proptour

COPY --from=deps /app/node_modules ./node_modules
COPY . .

RUN chown -R proptour:proptour /app
USER proptour

EXPOSE 5000
ENV NODE_ENV=production

HEALTHCHECK --interval=30s --timeout=10s --start-period=15s --retries=3 \
  CMD wget -qO- http://localhost:5000/health || exit 1

CMD ["node", "server.js"]
