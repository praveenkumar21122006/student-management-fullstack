# Multi-stage build: React static bundle + Express API
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
COPY server/package.json ./server/
COPY client/package.json ./client/
RUN npm install
COPY client ./client
RUN npm run build --workspace=client

FROM node:20-alpine AS runtime
WORKDIR /app
ENV NODE_ENV=production
COPY package*.json ./
COPY server/package.json ./server/
COPY client/package.json ./client/
RUN npm install --omit=dev
COPY server ./server
COPY --from=build /app/client/dist ./client/dist
EXPOSE 5000
CMD ["node", "server/src/index.js"]
