# Simumath AI — proxy de chat con Gemini

Backend mínimo (FastAPI) que recibe el historial de chat del portal **Simumath**
y llama a Gemini con la clave guardada **en el servidor**. El navegador nunca
ve la `GEMINI_API_KEY`.

```
POST /chat
  body: { "messages": [ { "role": "user" | "assistant", "content": "..." } ] }
  200:  { "reply": "..." }
```

Contrato compatible con `simumath/src/app/shared/ai/chat.service.ts`.

## Estructura

```
ai-backend/
├── main.py          # app FastAPI (rutas /, /health, /chat)
├── pyproject.toml   # dependencias (uv)
├── uv.lock          # versiones fijas — se commitea
├── Dockerfile       # imagen para Render
├── render.yaml      # blueprint opcional de Render
└── .env.example     # variables de entorno de referencia
```

## Requisitos

- [uv](https://docs.astral.sh/uv/) (0.12+)
- Python 3.12 (uv lo instala si hace falta)
- Una API key de Gemini: https://aistudio.google.com/apikey

## Correr en local

```bash
cd ai-backend
cp .env.example .env        # editá .env y poné tu GEMINI_API_KEY
uv sync                     # instala dependencias en .venv
uv run --env-file .env uvicorn main:app --reload --port 8001
```

Pruebas rápidas:

```bash
curl http://localhost:8001/health
# {"ok":true,"modelo":"gemini-2.5-flash","api_key_configurada":true,...}

curl -X POST http://localhost:8001/chat \
  -H 'Content-Type: application/json' \
  -d '{"messages":[{"role":"user","content":"¿Qué es bisección?"}]}'
# {"reply":"..."}
```

Documentación interactiva: http://localhost:8001/docs

## Variables de entorno

| Variable | Obligatoria | Default | Descripción |
|---|---|---|---|
| `GEMINI_API_KEY` | **sí** | — | Clave del proveedor. Sin ella, `/chat` responde 500. |
| `GEMINI_MODEL` | no | `gemini-2.5-flash` | Modelo de Gemini. |
| `ALLOWED_ORIGINS` | **sí en prod** | *(vacío)* | Orígenes CORS separados por coma, exactos, sin rutas. Vacío = ningún navegador pasa (fail-closed). |
| `MAX_MENSAJES` | no | `12` | Máximo de mensajes por request. |
| `MAX_CARACTERES` | no | `4000` | Máximo de caracteres por mensaje. |
| `MAX_TOTAL_CARACTERES` | no | `24000` | Máximo total del historial. |
| `MAX_OUTPUT_TOKENS` | no | `800` | Tope de tokens de la respuesta. |
| `TEMPERATURE` | no | `0.3` | Creatividad del modelo. |
| `PROVIDER_TIMEOUT_SECONDS` | no | `45` | Timeout de la llamada a Gemini. |
| `RATE_LIMIT_PER_MINUTE` | no | `15` | Límite por IP (en memoria). |
| `LOG_LEVEL` | no | `INFO` | Nivel de logs. |

## Desplegar en Render

### Opción A — Docker (recomendada)

1. Subí el repo a GitHub.
2. En Render: **New → Web Service**, conectá el repo.
3. Configurá:
   - **Root Directory**: `ai-backend`
   - **Runtime**: Docker
   - **Dockerfile Path**: `./Dockerfile`
4. En **Environment**, agregá:
   - `GEMINI_API_KEY` = tu clave (marcala como *secret*)
   - `GEMINI_MODEL` = `gemini-2.5-flash`
   - `ALLOWED_ORIGINS` = `https://pauloquen.github.io`
5. Deploy. Render inyecta `PORT` solo; el `CMD` ya lo respeta.
6. Verificá: `https://TU-SERVICIO.onrender.com/health`.

> También podés usar el blueprint `render.yaml` (New → Blueprint) y cargar
> `GEMINI_API_KEY` a mano cuando lo pida.

### Opción B — Runtime nativo Python

- **Build Command**: `pip install uv && uv sync --frozen --no-dev`
- **Start Command**: `uv run --no-dev uvicorn main:app --host 0.0.0.0 --port $PORT`
- Mismas variables de entorno.

### Notas de producción

- **Free tier duerme**: el primer request tras inactividad tarda 30–60 s. El
  frontend debe usar `timeoutMs` de al menos `60_000`. Si molesta, usá un plan
  pago o un host sin cold start (Fly.io, Railway).
- **Un solo worker**: el rate limit es en memoria. No escales a varios workers
  sin mover el límite a un almacén compartido (Redis).
- **CORS exacto**: `https://pauloquen.github.io` no lleva path. El `baseHref`
  `/METODOS-NUMERICOS-PROJECT/` no afecta CORS.

## Conectar el frontend

`ai.config.ts` elige el endpoint automáticamente:

- `ng serve` (desarrollo) → `http://localhost:8001/chat`.
- Build de producción / `ng deploy` → `https://simumath-ai.onrender.com/chat`.

Si el servicio de Render tiene otro nombre, actualizá `ENDPOINT_PRODUCCION` en
`simumath/src/app/shared/ai/ai.config.ts` y volvé a publicar el frontend.
`timeoutMs` queda en `60_000` por el arranque en frío del plan gratuito.
