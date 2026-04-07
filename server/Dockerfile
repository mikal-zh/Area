FROM node:24-alpine

WORKDIR /server

COPY package*.json /server

RUN npm install

COPY . /server

RUN apk add --no-cache openssl

# change to build if prod
# RUN npm run build

EXPOSE 8080

# change to run prod if on prod
CMD ["sh", "-c", "npm run db:start && npm run start:dev"]
# CMD ["sh", "-c", "npm run start:prod"]
