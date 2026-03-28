# ---- Stage 1: Build frontend ----
FROM node:22-slim AS frontend-build

WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json* ./
RUN npm ci
COPY frontend/ ./
# Empty VITE_API_BASE so the frontend uses relative URLs (same origin)
ENV VITE_API_BASE=""
RUN npm run build

# ---- Stage 2: Runtime ----
FROM python:3.12-slim

# WeasyPrint system dependencies for PDF rendering
RUN apt-get update && apt-get install -y --no-install-recommends \
    libpango-1.0-0 \
    libpangocairo-1.0-0 \
    libgdk-pixbuf2.0-0 \
    libffi-dev \
    libcairo2 \
    fonts-liberation \
    fonts-dejavu-core \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Install Python dependencies
COPY backend/pyproject.toml ./backend/
RUN pip install --no-cache-dir ./backend

# Copy backend source
COPY backend/ ./backend/

# Copy built frontend into backend for static serving
COPY --from=frontend-build /app/frontend/dist ./backend/static

WORKDIR /app/backend

EXPOSE 8000

# Database stored in a persistent volume
ENV DATA_DIR="/app/data"
VOLUME ["/app/data"]

CMD ["sh", "-c", "alembic upgrade head && uvicorn app.main:app --host 0.0.0.0 --port 8000"]
