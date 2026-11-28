FROM node:20-bookworm-slim AS build
RUN apt-get update && apt-get install -y --no-install-recommends python3 make g++ && rm -rf /var/lib/apt/lists/*
RUN npm install -g pnpm
WORKDIR /app
COPY package.json pnpm-lock.yaml ./
COPY . .

ARG NEXT_PUBLIC_REST_API_ENDPOINT
ENV NEXT_PUBLIC_REST_API_ENDPOINT=$NEXT_PUBLIC_REST_API_ENDPOINT

ARG NEXT_PUBLIC_SOLANA_RPC_URL
ENV NEXT_PUBLIC_SOLANA_RPC_URL=$NEXT_PUBLIC_SOLANA_RPC_URL

ARG NEXT_PUBLIC_SOLANA_SIGNER_ADDRESS
ENV NEXT_PUBLIC_SOLANA_SIGNER_ADDRESS=$NEXT_PUBLIC_SOLANA_SIGNER_ADDRESS

RUN pnpm install
RUN pnpm run build

FROM node:20-bookworm-slim
RUN npm install -g pnpm
WORKDIR /app
COPY --from=build /app/package.json /app/pnpm-lock.yaml ./
COPY --from=build /app/node_modules ./node_modules
COPY --from=build /app/.next ./.next
COPY --from=build /app/public ./public
COPY --from=build /app/next.config.mjs ./

EXPOSE 3000
ENV PNPM_IGNORE_SCRIPTS=1
CMD ["npm", "start"]
