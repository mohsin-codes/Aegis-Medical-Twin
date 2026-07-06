FROM python:3.11-slim AS base

# ----------------------------------------------------------
# System dependencies
# ----------------------------------------------------------
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

WORKDIR /workspace

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        build-essential \
        libpq-dev \
        curl \
    && rm -rf /var/lib/apt/lists/*


# ----------------------------------------------------------
# Python dependencies (cached layer)
# ----------------------------------------------------------
COPY requirements.txt .
RUN pip install -r requirements.txt

# ----------------------------------------------------------
# Application code
# ----------------------------------------------------------
COPY . .

EXPOSE 8000

# Uvicorn: bind all interfaces so Docker port-mapping works
CMD ["uvicorn", "app.main:app", \
     "--host", "0.0.0.0", \
     "--port", "8000", \
     "--workers", "1", \
     "--log-level", "info"]
