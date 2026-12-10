import { isDevMode } from '@angular/core';

/**
 * CONFIGURACIÓN DEL ASISTENTE IA.
 *
 * ⚠️ SEGURIDAD — leer antes de tocar `enabled`:
 * Este archivo se compila dentro del bundle que descarga el navegador, así
 * que aquí NO va ninguna API key. La clave del modelo vive en el servidor
 * (proxy propio) y el frontend solo llama a ese endpoint.
 *
 * ── Local vs producción ──────────────────────────────────────────────
 * `ng serve` (modo desarrollo) usa el backend local en el puerto 8001. El
 * build de producción (`ng build`, `ng deploy`) usa el servicio de Render.
 * El cambio es automático: no hay que editar este archivo para desplegar.
 * Si el servicio de Render cambia de nombre, actualizar `ENDPOINT_PRODUCCION`.
 *
 * Con `enabled: false` el chat funciona en MODO DEMO local: responde con
 * orientación básica del portal, sin llamar a ningún modelo. Sirve para
 * probar la interfaz y la navegación sin gastar cuota ni exponer claves.
 */
export interface AiConfig {
  /** true = llama al endpoint real; false = modo demo local. */
  enabled: boolean;
  /**
   * URL del proxy de chat. Relativa (`/api/chat`) si el backend se sirve en
   * el mismo origen; absoluta si vive en otro host.
   */
  endpoint: string;
  /** Máximo de mensajes de historial que se envían al backend. */
  maxHistory: number;
  /** Tiempo máximo de espera por respuesta, en milisegundos. */
  timeoutMs: number;
}

/** Backend local: uvicorn en 8001 (la API de calculadoras usa 8000). */
const ENDPOINT_LOCAL = 'http://localhost:8001/chat';

/**
 * Servicio desplegado en Render. El nombre del Web Service define el
 * subdominio: `metodos-numericos-project.onrender.com`.
 */
const ENDPOINT_PRODUCCION = 'https://metodos-numericos-project.onrender.com/chat';

export const AI_CONFIG: AiConfig = {
  enabled: true,
  // `ng serve` → local; build de producción → Render.
  endpoint: isDevMode() ? ENDPOINT_LOCAL : ENDPOINT_PRODUCCION,
  maxHistory: 12,
  timeoutMs: 60_000,
};
