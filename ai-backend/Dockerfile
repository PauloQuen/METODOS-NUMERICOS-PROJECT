# Imagen del proxy de IA de Simumath (FastAPI + Gemini).
# Build reproducible con uv; usa el lockfile para fijar versiones.
FROM python:3.12-slim

# uv copiado desde su imagen oficial.
COPY --from=ghcr.io/astral-sh/uv:0.12.17 /uv /uvx /bin/

WORKDIR /app

# 1) Solo dependencias primero: mejor caché de capas.
COPY pyproject.toml uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project

# 2) Código de la aplicación.
COPY main.py ./
RUN uv sync --frozen --no-dev

# Render inyecta PORT; por defecto 8000 en local.
ENV PORT=8000
EXPOSE 8000

# Un solo worker: el rate limit es en memoria.
CMD ["sh", "-c", "uv run --no-dev uvicorn main:app --host 0.0.0.0 --port ${PORT:-8000}"]
