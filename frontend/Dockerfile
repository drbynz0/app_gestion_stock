# Étape 1 : Image de base Node.js 22
FROM node:22-alpine AS base

WORKDIR /app

# Dépendances système utiles
RUN apk add --no-cache libc6-compat

# Copie des fichiers de dépendances
COPY package*.json ./

# Installation des dépendances (legacy-peer-deps requis pour la compatibilité React 19 / RN)
RUN npm install --legacy-peer-deps

# Étape 2 : Cible de développement (Hot Reloading / Tests navigateur Web)
FROM base AS development
WORKDIR /app
COPY . .
ENV NODE_ENV=development
EXPOSE 3000
CMD ["npm", "run", "web"]

# Étape 3 : Build des assets Web statiques pour la production
FROM base AS builder
WORKDIR /app
COPY . .
ENV NODE_ENV=production
RUN npm run build:web

# Étape 4 : Serveur Nginx léger pour la production
FROM nginx:alpine AS production
COPY --from=builder /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
