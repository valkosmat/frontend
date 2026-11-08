FROM node:20-alpine AS build

ARG VITE_API_BASE_URL=http://localhost:8000
ARG VITE_S3_PUBLIC_URL=http://localhost:9000
ARG VITE_S3_BUCKET=padel-video-bucket
ENV VITE_API_BASE_URL=$VITE_API_BASE_URL \
    VITE_S3_PUBLIC_URL=$VITE_S3_PUBLIC_URL \
    VITE_S3_BUCKET=$VITE_S3_BUCKET

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
