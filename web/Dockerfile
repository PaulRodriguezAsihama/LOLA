FROM node:20-bullseye-slim AS build
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci

COPY . .

ARG NEXT_PUBLIC_REST_API_ENDPOINT
ENV NEXT_PUBLIC_REST_API_ENDPOINT=$NEXT_PUBLIC_REST_API_ENDPOINT

ARG NEXT_PUBLIC_SOLANA_RPC_URL
ENV NEXT_PUBLIC_SOLANA_RPC_URL=$NEXT_PUBLIC_SOLANA_RPC_URL

ARG NEXT_PUBLIC_POLLAR_API_KEY
ENV NEXT_PUBLIC_POLLAR_API_KEY=$NEXT_PUBLIC_POLLAR_API_KEY

RUN npm run build

FROM node:20-bullseye-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

FROM node:20-bullseye-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=3001
COPY --from=deps /app/node_modules ./node_modules
COPY --from=build /app/.next ./.next
COPY --from=build /app/package.json /app/next.config.mjs ./
EXPOSE 3001
CMD ["npm", "run", "start"]