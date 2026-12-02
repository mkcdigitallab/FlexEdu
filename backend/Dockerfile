FROM node:22.12-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM node:22.12-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
RUN addgroup -S flexedu && adduser -S flexedu -G flexedu
COPY package*.json ./
RUN npm ci --omit=dev --no-audit --no-fund
COPY --from=build --chown=flexedu:flexedu /app/dist ./dist
COPY --chown=flexedu:flexedu migrations ./migrations
COPY --chown=flexedu:flexedu config ./config
USER flexedu
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 CMD wget -qO- http://127.0.0.1:3000/api/health || exit 1
CMD ["node", "dist/src/server.js"]
