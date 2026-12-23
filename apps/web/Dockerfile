# The web app's production image, from the repository root:
# docker build -t web -f apps/web/Dockerfile --build-arg NEXT_PUBLIC_API_URL=https://… .
# Node is the version in .nvmrc; the digest pins the exact image.
FROM node:26.15.1-alpine3.24@sha256:dd6f241b9c59c6b93629e3b597f4581a834bce342b9834a68cd6cb264abe113f AS node

FROM node AS build
# pnpm's version comes from "packageManager" in package.json.
COPY package.json /tmp/
RUN npm install --global "$(node -p "require('/tmp/package.json').packageManager")"
WORKDIR /repo
COPY . .
RUN pnpm install --frozen-lockfile
# Next.js writes it into the browser's code, so it is needed here and not only at startup.
ARG NEXT_PUBLIC_API_URL
RUN test -n "$NEXT_PUBLIC_API_URL" || { echo 'NEXT_PUBLIC_API_URL is missing.' >&2; exit 1; }
RUN pnpm turbo run build --filter=@app/web
RUN rm -rf apps/web/.next/cache && pnpm --filter @app/web deploy --prod /out

FROM node
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build --chown=node /out .
USER node
CMD ["node", "node_modules/next/dist/bin/next", "start"]
