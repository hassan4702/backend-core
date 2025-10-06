# Stage 1: Build stage
FROM node:22-alpine AS builder

WORKDIR /source

# Copy workspace configuration and package files
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY services/api/package.json ./services/api/

# Install pnpm and dependencies
RUN npm install -g pnpm && \
    pnpm install --frozen-lockfile

# Copy source code and build
COPY . .
RUN pnpm --filter ./services/api build

# Stage 2: Production stage
FROM node:22-alpine

# Install pnpm
RUN npm install -g pnpm

# Set up workspace structure
WORKDIR /app
COPY --from=builder /source/package.json /source/pnpm-lock.yaml /source/pnpm-workspace.yaml ./
COPY --from=builder /source/services/api/package.json ./services/api/

# Install production dependencies only
RUN pnpm install --prod --frozen-lockfile

# Copy built application to the correct location
COPY --from=builder /source/services/api/dist ./services/api/dist

# Run from services/api where dependencies are available
WORKDIR /app/services/api

EXPOSE 3000
CMD ["node", "dist/index.js"]
