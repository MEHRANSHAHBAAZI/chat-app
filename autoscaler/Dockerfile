FROM docker:cli

RUN apk add --no-cache nodejs npm

WORKDIR /app

COPY package*.json ./

RUN npm install

COPY index.js ./

ENTRYPOINT ["node", "index.js"]