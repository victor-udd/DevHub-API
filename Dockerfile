# Use the same major version as `node -v`. The generated Prisma client is a .ts
# file that Node runs directly, so the image needs a Node with built-in
# TypeScript support (22.18+ or 24+).
FROM node:24-alpine
RUN apk add --no-cache openssl
WORKDIR /app

COPY package*.json ./
# --ignore-scripts: the postinstall hook needs a DATABASE_URL we do not have yet
RUN npm ci --ignore-scripts

COPY . .
RUN DATABASE_URL=postgresql://x:x@localhost:5432/x npx prisma generate --config=prisma.config.ts

ENV NODE_ENV=production
EXPOSE 3000
CMD ["sh", "-c", "npx prisma migrate deploy --config=prisma.config.ts && node src/server.js"]
