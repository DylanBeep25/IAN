# ==========================================
# Etapa 1: Compilación de la SPA (Vite)
# ==========================================
FROM node:20-alpine AS builder

WORKDIR /app

ARG VITE_API_URL=""
ENV VITE_API_URL=$VITE_API_URL

COPY package*.json ./
RUN npm ci

COPY . .
RUN npm run build

# ==========================================
# Etapa 2: Servidor Nginx no privilegiado (Cloud Run)
# ==========================================
FROM nginxinc/nginx-unprivileged:1.27-alpine AS runner

COPY --chown=101:101 nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder --chown=101:101 /app/dist /usr/share/nginx/html

USER 101

EXPOSE 8080

CMD ["nginx", "-g", "daemon off;"]
