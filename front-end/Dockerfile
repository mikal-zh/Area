FROM node:22-alpine

WORKDIR /web

COPY package*.json /web

RUN npm install

# with development no copy to have instant update
COPY . /web

# change to build if prod
# RUN npm run build

EXPOSE 8081

# change to run prod if on prod
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "8081"]
# CMD ["npm", "run", "preview"]
