FROM node:24-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

# O Nginx serve o build do front e faz o proxy reverso (config em nginx/default.conf).
FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
