# ==============================================================================
# PROJECT ORBIT — PRODUCTION DOCKERFILE
# Multi-stage build packaging both Client (React/Vite) & Server (Node.js/Express)
# ==============================================================================

# Stage 1: Build the Client
FROM node:20-alpine AS client-builder
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# Stage 2: Build the Server & Runtime
FROM node:20-alpine AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3001

# Copy server package files and install dependencies
COPY server/package*.json ./server/
WORKDIR /app/server
RUN npm ci

# Copy server source
COPY server/ ./

# Copy built client distribution into place
COPY --from=client-builder /app/client/dist /app/client/dist

# Expose server port
EXPOSE 3001

# Start the unified server
CMD ["npm", "start"]
