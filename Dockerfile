# OpsDesk: one image, one process. Express serves the API and the built React app on PORT.
# Build:  docker build -t opsdesk .
# Run:    docker run -p 4000:4000 -e MONGODB_URI=mongodb://host:27017/opsdesk opsdesk

# ---- build the client ---------------------------------------------------------------------
FROM node:20-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY server/package.json server/
COPY client/package.json client/
RUN npm ci --ignore-scripts
COPY shared shared
COPY client client
RUN npm run build -w client

# ---- runtime: production dependencies of the API only --------------------------------------
FROM node:20-alpine
ENV NODE_ENV=production PORT=4000
WORKDIR /app
COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY server/package.json server/
COPY client/package.json client/
RUN npm ci --omit=dev --ignore-scripts --workspace=server --include-workspace-root=false \
  && npm cache clean --force
COPY shared shared
COPY server/src server/src
COPY --from=build /app/client/dist client/dist
USER node
EXPOSE 4000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget -qO- "http://127.0.0.1:${PORT}/api/v1/health" >/dev/null || exit 1
CMD ["node", "server/src/server.js"]
