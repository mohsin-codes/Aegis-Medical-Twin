FROM node:20-alpine AS base

WORKDIR /workspace

# ----------------------------------------------------------
# Install dependencies (cached layer)
# ----------------------------------------------------------
COPY package*.json ./
RUN npm ci --prefer-offline

# ----------------------------------------------------------
# Application source
# ----------------------------------------------------------
COPY . .

EXPOSE 5173

# Bind to all interfaces so Docker port-mapping works
CMD ["npm", "run", "dev", "--", "--host", "0.0.0.0", "--port", "5173"]
