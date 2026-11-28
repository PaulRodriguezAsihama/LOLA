#Build stage
FROM node:22-alpine AS build
WORKDIR /home/node/app
RUN apk add --no-cache python3 make g++

COPY package*.json ./
RUN npm ci

COPY . .
COPY ./.env.docker ./.env
RUN npm run build

#Test stage
FROM build AS test
CMD ["npm", "run", "test:ci"]

#Deploy stage
FROM node:22-alpine AS deploy
WORKDIR /home/node/app

COPY --from=build /home/node/app/.env ./
COPY --from=build /home/node/app/package*.json ./
COPY --from=build /home/node/app/node_modules ./node_modules
COPY --from=build /home/node/app/dist ./dist
COPY --from=build /home/node/app/public ./public

ENV HOST=0.0.0.0
ARG PORT=5011
ENV PORT=${PORT}

EXPOSE ${PORT}

CMD ["node", "dist/index.js"]
