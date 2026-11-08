# ---- build stage: compile TypeScript to JavaScript ----
FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY tsconfig.json tsconfig.build.json ./
COPY scripts ./scripts
COPY src ./src
RUN npm run build

# ---- runtime stage: only compiled code and production dependencies ----
FROM node:22-alpine
ENV NODE_ENV=production
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY --from=build /app/dist ./dist
COPY scripts ./scripts

USER node
EXPOSE 4000
# Migrations run automatically at start (RUN_MIGRATIONS=true by default)
CMD ["node", "dist/server.js"]
