# Сборка фронтенда
FROM node:22-alpine AS client-build
WORKDIR /app/client
COPY client/package*.json ./
RUN npm install
COPY client ./
RUN npm run build

# Рабочий образ: сервер + собранный фронтенд
FROM node:22-alpine
WORKDIR /app/server
COPY server/package*.json ./
RUN npm install --omit=dev
COPY server ./
COPY --from=client-build /app/client/dist /app/client/dist
ENV NODE_ENV=production PORT=3000 CLIENT_DIR=/app/client/dist
EXPOSE 3000
CMD ["node", "src/index.js"]
