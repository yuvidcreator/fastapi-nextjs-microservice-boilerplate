# =============================================================================
# Alternative Development Dockerfile (Commented Out)
# =============================================================================

# For development, you might want a simpler Dockerfile:

FROM python:3.12-slim-bookworm

WORKDIR /app

# Install system dependencies
RUN apt-get update && apt-get install -y \
    gcc \
    postgresql-client \
    curl \
    && rm -rf /var/lib/apt/lists/*

# Install uv for fast package management
RUN pip install --no-cache-dir uv

COPY pyproject.toml ./

RUN uv venv

RUN uv pip install --system --no-cache -r pyproject.toml

# Development-specific dependencies
RUN uv pip install --system --no-cache \
    watchfiles \
    debugpy

COPY . .

# COPY alembic/docker.ini alembic.ini
# RUN alembic upgrade head

# COPY ./scripts/migrate.sh /migrate.sh
# # RUN sed -i 's/\r$//g' /migrate.sh
RUN chmod +x /app/scripts/*.sh && \
    chmod +x /app/scripts/*.py

# # RUN /app/migrate.sh

# RUN ["/migrate.sh"]

RUN uv sync

# Development server with auto-reload
CMD ["uvicorn", "app.main:app", \
     "--host", "0.0.0.0", \
     "--port", "8001", \
     "--reload"]

# =============================================================================