# The API's production image. CI and Railway build it with the same command as a laptop, from the
# repository root: docker build -t api -f apps/api/Dockerfile .
# Node is the version in .nvmrc; the digest pins the exact image.
FROM node:26.15.1-alpine3.24@sha256:dd6f241b9c59c6b93629e3b597f4581a834bce342b9834a68cd6cb264abe113f AS node

FROM node AS build
# pnpm's version comes from "packageManager" in package.json.
COPY package.json /tmp/
RUN npm install --global "$(node -p "require('/tmp/package.json').packageManager")"
WORKDIR /repo
COPY . .
RUN pnpm install --frozen-lockfile
RUN pnpm turbo run build --filter=@app/api
RUN pnpm --filter @app/api deploy --prod /out

FROM node
# pg_dump for the nightly backup (R0-26), the same major version as Neon.
RUN apk add --no-cache postgresql18-client
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /out .
USER node
CMD ["node", "dist/main.js"]
