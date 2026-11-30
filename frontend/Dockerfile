FROM node:20-alpine AS builder
WORKDIR /app

# npm 10.8.2 from this image crashes while resolving a tree without a lockfile.
RUN npm install -g npm@11

COPY package*.json ./
RUN npm install

COPY . .
RUN npx vite build

FROM alpine:3.22 AS export
WORKDIR /app
COPY --from=builder /app/dist ./dist

CMD ["sh", "-c", "mkdir -p /out && rm -rf /out/* && cp -r /app/dist/. /out/ && echo 'Frontend bundle exported to /out'"]
