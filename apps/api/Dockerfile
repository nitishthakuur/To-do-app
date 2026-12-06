FROM node:22-alpine AS build

WORKDIR /app/apps/api

COPY apps/api/package.json ./package.json
RUN npm install --include=dev

COPY apps/api/tsconfig.json ./tsconfig.json
COPY apps/api/src ./src
COPY apps/api/prisma ./prisma
COPY tsconfig.base.json /app/tsconfig.base.json

RUN npx prisma generate
RUN npx tsc -p tsconfig.json

FROM node:22-alpine AS runtime

WORKDIR /app/apps/api

ENV NODE_ENV=production

COPY --from=build /app/apps/api/node_modules ./node_modules
COPY --from=build /app/apps/api/dist ./dist
COPY --from=build /app/apps/api/package.json ./package.json
COPY --from=build /app/apps/api/prisma ./prisma

CMD ["node", "dist/server.js"]
