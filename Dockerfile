FROM node:20-slim

WORKDIR /app

# Copy package files
COPY package*.json ./

# Install production dependencies only
RUN npm ci --omit=dev

# Copy app source
COPY server.js ./
COPY public/ ./public/

# Create uploads directory
RUN mkdir -p uploads

# Cloud Run sets PORT env var automatically
ENV PORT=8080

EXPOSE 8080

CMD ["node", "server.js"]
