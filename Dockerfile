FROM node:22-bookworm
WORKDIR /app
RUN chown node:node /app
USER node

COPY --chown=node:node package.json package-lock.json ./
COPY --chown=node:node client/package.json ./client/
COPY --chown=node:node server/package.json ./server/
COPY --chown=node:node server/prisma ./server/prisma
RUN npm ci --no-audit --no-fund

COPY --chown=node:node . .
RUN npm run build
EXPOSE 4100
CMD ["sh", "-c", "npm run db:deploy && npm run db:seed && exec node server/dist/src/index.js"]
