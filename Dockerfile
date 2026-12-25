
# Build stage
FROM node:22-alpine AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

RUN npm run build

# Production stage
FROM node:22-alpine AS production

WORKDIR /app

ENV NODE_ENV=production

COPY package*.json ./
RUN npm ci --omit=dev

COPY --from=builder /app/dist ./dist
COPY --from=builder /app/src/db/migrations ./src/db/migrations

EXPOSE 3000

# Migra antes de arrancar: el cobro de agendadas consulta tablas desde el primer segundo.
# Si la migración falla, el contenedor termina y Docker lo reinicia.
CMD ["sh", "-c", "node dist/db/migrate.js && exec node dist/server.js"]
