# ==========================================
# Etapa 1: Instalación de dependencias
# ==========================================
FROM node:20-slim AS builder

WORKDIR /app

COPY package*.json ./
RUN npm ci --omit=dev

# ==========================================
# Etapa 2: Imagen final de producción (Cloud Run)
# ==========================================
FROM node:20-slim AS runner

WORKDIR /app

ENV NODE_ENV=production
ENV PORT=8080

COPY --from=builder --chown=node:node /app/node_modules ./node_modules
COPY --chown=node:node package*.json ./
COPY --chown=node:node index.js ./
COPY --chown=node:node configs ./configs
COPY --chown=node:node middlewares ./middlewares
COPY --chown=node:node src ./src
COPY --chown=node:node utils ./utils

USER node

EXPOSE 8080

CMD ["node", "index.js"]
