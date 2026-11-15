# Multi-stage production build for Project Orbit
# Stage 1: Build client frontend
FROM node:20-alpine AS client-builder
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# Stage 2: Build server backend
FROM node:20-alpine AS server-builder
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci
COPY server/ ./
RUN npm run build

# Stage 3: Production Runner
FROM node:20-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3001

# Copy server package and install production dependencies
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci --only=production

# Copy compiled backend dist
COPY --from=server-builder /app/server/dist ./dist
COPY --from=server-builder /app/server/data ./data

# Copy built frontend assets to client dist
WORKDIR /app
COPY --from=client-builder /app/client/dist ./client/dist

WORKDIR /app/server

EXPOSE 3001

CMD ["node", "dist/index.js"]
