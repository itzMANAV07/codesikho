FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM node:22-alpine AS runtime
ENV NODE_ENV=production PORT=8787
WORKDIR /app
COPY --from=build /app/build ./build
COPY --from=build /app/server.js ./server.js
COPY --from=build /app/api/chat.js ./api/chat.js
COPY --from=build /app/api/documents.js ./api/documents.js
COPY api/package.json api/package-lock.json ./api/
RUN cd api && npm ci --omit=dev --ignore-scripts --no-audit --no-fund
EXPOSE 8787
CMD ["node", "server.js"]
