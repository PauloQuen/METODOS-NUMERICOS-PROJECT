import { Injectable } from '@angular/core';
import { normalizar } from '../search/normalizacion';
import { AI_CONFIG } from './ai.config';

/**
 * CLIENTE DEL ASISTENTE IA.
 *
 * ── Por qué un servicio y no `fetch` dentro del componente ───────────
 * El componente solo dibuja; este servicio decide a quién llamar. Así el
 * día que cambie el proveedor (Gemini, un proxy propio, ADK en un server)
 * se toca un solo archivo y la UI no se entera.
 *
 * ── Contrato del backend (proxy) ─────────────────────────────────────
 *   POST {endpoint}
 *   body: { messages: [{ role: 'user' | 'assistant', content: string }, …] }
 *   resp: { reply: string }                     (200)
 *         { detail?: string }                   (4xx / 5xx, opcional)
 *
 * El navegador NUNCA ve la API key: la guarda el proxy. Ver `ai.config.ts`.
 *
 * ── Modo demo ─────────────────────────────────────────────────────────
 * Si `AI_CONFIG.enabled` es `false`, no se hace red: se responde con una
 * orientación local sobre los temas del portal, marcada como `demo`. Esto
 * permite probar el botón y la conversación sin backend ni clave.
 *
 * ── Respaldo automático ───────────────────────────────────────────────
 * Si `enabled` es `true` pero el backend falla (red, timeout, 5xx o respuesta
 * inválida), el servicio NO propaga el error: responde en demo con
 * `respaldo: true` y activa un enfriamiento (`ENFRIAMIENTO_MS`) para no
 * repetir la espera en cada mensaje. Un envío exitoso lo reinicia.
 */

export type ChatRole = 'user' | 'assistant';

export interface ChatMessage {
  role: ChatRole;
  content: string;
}

/** Acción sugerida: un enlace interno del portal. */
export interface ChatAccion {
  etiqueta: string;
  ruta: string;
}

export interface ChatReply {
  content: string;
  /** true cuando la respuesta la generó el modo demo, no un modelo. */
  demo: boolean;
  /**
   * true cuando se respondió en demo porque el backend falló (red, timeout,
   * 5xx o respuesta inválida), no porque el modo demo esté desactivado.
   */
  respaldo?: boolean;
  /** Enlace opcional a una página del portal relacionada. */
  accion?: ChatAccion;
}

export type ChatErrorKind = 'red' | 'servidor' | 'respuesta';

/** Error de chat con un `kind` para que la UI elija el mensaje adecuado. */
export class ChatError extends Error {
  constructor(
    message: string,
    readonly kind: ChatErrorKind,
  ) {
    super(message);
    this.name = 'ChatError';
  }
}

/* ------------------------------------------------------------------ */
/* Base de conocimiento del modo demo                                  */
/* ------------------------------------------------------------------ */

interface TemaDemo {
  /** Claves ya normalizadas (sin tildes, minúsculas). */
  claves: readonly string[];
  titulo: string;
  detalle: string;
  ruta?: string;
}

/**
 * Respuestas locales mínimas para que el botón sea útil sin backend.
 * No pretenden ser un modelo: son atajos de orientación del portal.
 * El orden importa: las claves más específicas van primero
 * (`gauss seidel` antes que `gauss`).
 */
const TEMAS_DEMO: readonly TemaDemo[] = [
  {
    claves: ['biseccion'],
    titulo: 'Bisección',
    detalle:
      'es un método cerrado: se parte un intervalo [a, b] con f(a)·f(b) < 0 y se conserva la mitad que cambia de signo, hasta que el error cae bajo la tolerancia.',
    ruta: '/modulo1/tipos/cerrados/biseccion',
  },
  {
    claves: ['regla falsa', 'falsa posicion'],
    titulo: 'Regla falsa',
    detalle:
      'también es cerrado, pero en vez del punto medio usa la intersección de la recta entre (a, f(a)) y (b, f(b)) con el eje x.',
    ruta: '/modulo1/tipos/cerrados/regla-falsa',
  },
  {
    claves: ['newton raphson', 'newton'],
    titulo: 'Newton-Raphson',
    detalle:
      'es un método abierto que usa la tangente: xₙ₊₁ = xₙ − f(xₙ)/f′(xₙ). Converge rápido cerca de la raíz, pero necesita la derivada.',
    ruta: '/modulo1/tipos/abiertos/newton-raphson',
  },
  {
    claves: ['secante'],
    titulo: 'Secante',
    detalle:
      'es abierto y aproxima la derivada con dos puntos: xₙ₊₁ = xₙ − f(xₙ)·(xₙ − xₙ₋₁)/(f(xₙ) − f(xₙ₋₁)). No necesita derivada.',
    ruta: '/modulo1/tipos/abiertos/secante',
  },
  {
    claves: ['punto fijo'],
    titulo: 'Punto fijo',
    detalle:
      'reescribe f(x) = 0 como x = g(x) e itera xₙ₊₁ = g(xₙ). Converge si |g′(x)| < 1 cerca de la raíz.',
    ruta: '/modulo1/tipos/abiertos/punto-fijo',
  },
  {
    claves: ['cardano'],
    titulo: 'Fórmula de Cardano',
    detalle:
      'resuelve cúbicas de forma analítica. En el portal se compara con los métodos iterativos para ver el efecto de los errores de redondeo.',
    ruta: '/modulo1/tipos/polinomios/cardano',
  },
  {
    claves: ['gauss seidel', 'seidel'],
    titulo: 'Gauss-Seidel',
    detalle:
      'es iterativo para sistemas lineales: usa cada valor recién calculado dentro de la misma iteración, así suele converger más rápido que Jacobi.',
    ruta: '/modulo2/tipos/iterativos/gauss-seidel',
  },
  {
    claves: ['jacobi'],
    titulo: 'Jacobi',
    detalle:
      'es iterativo para sistemas lineales y calcula la nueva aproximación usando solo los valores de la iteración anterior.',
    ruta: '/modulo2/tipos/iterativos/jacobi',
  },
  {
    claves: ['gauss', 'eliminacion gaussiana'],
    titulo: 'Eliminación gaussiana',
    detalle:
      'es un método directo: transforma la matriz aumentada en triangular superior y luego resuelve por sustitución regresiva.',
    ruta: '/modulo2/tipos/directos/gauss',
  },
  {
    claves: ['lu', 'doolittle', 'crout', 'cholesky'],
    titulo: 'Factorización LU',
    detalle:
      'descompone A = L·U para resolver varios sistemas con la misma matriz. El portal incluye las variantes Doolittle, Crout y Cholesky.',
    ruta: '/modulo2/tipos/directos/lu',
  },
  {
    claves: ['lagrange', 'interpolacion'],
    titulo: 'Interpolación de Lagrange',
    detalle:
      'construye un polinomio que pasa exactamente por un conjunto de puntos, usando los polinomios base de Lagrange.',
    ruta: '/modulo3/tipos/interpolacion/lagrange-nuevo',
  },
  {
    claves: ['minimos cuadrados', 'ajuste'],
    titulo: 'Mínimos cuadrados',
    detalle:
      'ajusta una curva a datos experimentales minimizando la suma de errores al cuadrado; es el método de ajuste del Módulo 3.',
    ruta: '/modulo3/tipos/ajuste/minimos-cuadrados',
  },
  {
    claves: ['trapecio'],
    titulo: 'Regla del trapecio',
    detalle:
      'aproxima una integral con trapecios. En su forma compuesta divide [a, b] en n subintervalos y suma las áreas.',
    ruta: '/modulo4/tipos/newton-cotes/trapecio',
  },
  {
    claves: ['simpson'],
    titulo: 'Regla de Simpson 1/3',
    detalle:
      'aproxima la integral con parábolas sobre pares de subintervalos; suele ser más precisa que el trapecio para funciones suaves.',
    ruta: '/modulo4/tipos/newton-cotes/simpson',
  },
  {
    claves: ['rk4', 'runge kutta'],
    titulo: 'Runge-Kutta 4',
    detalle:
      'resuelve ecuaciones diferenciales ordinarias combinando cuatro pendientes por paso; es más preciso que Euler al mismo tamaño de paso.',
    ruta: '/modulo5/tipos/edo-clasicos/rk4',
  },
  {
    claves: ['euler'],
    titulo: 'Método de Euler',
    detalle:
      'es el método de un paso más simple para EDO: yₙ₊₁ = yₙ + h·f(xₙ, yₙ). Avanza siguiendo la pendiente en el punto actual.',
    ruta: '/modulo5/tipos/edo-clasicos/euler',
  },
  {
    claves: ['error', 'errores', 'cifras significativas', 'taylor'],
    titulo: 'Errores numéricos',
    detalle:
      'el Módulo 0 cubre cifras significativas, error absoluto y relativo, propagación de errores y series de Taylor.',
    ruta: '/modulo0',
  },
];

/** Compara una consulta normalizada contra una palabra/frase clave. */
function menciona(consultaNormalizada: string, clave: string): boolean {
  if (!consultaNormalizada) return false;
  if (clave.includes(' ')) return consultaNormalizada.includes(clave);
  return ` ${consultaNormalizada} `.includes(` ${clave} `);
}

const TEMAS_DEMO_TEXTO =
  'bisección, regla falsa, Newton-Raphson, secante, punto fijo, Cardano, ' +
  'Gauss, LU, Jacobi, Gauss-Seidel, Lagrange, mínimos cuadrados, trapecio, ' +
  'Simpson, Euler y RK4.';

/**
 * Respuesta local. `respaldo` distingue dos casos: el modo demo pedido
 * (`AI_CONFIG.enabled = false`) y el respaldo automático porque el backend
 * no respondió. El texto lo refleja para que el alumno sepa qué pasa.
 */
function respuestaDemo(consulta: string, respaldo = false): ChatReply {
  const q = normalizar(consulta);
  const tema = TEMAS_DEMO.find((t) => t.claves.some((clave) => menciona(q, clave)));

  const nota = respaldo
    ? 'El asistente de IA no está disponible en este momento, así que respondo ' +
      'en modo demo con orientación fija del portal. Intenta de nuevo en un momento.'
    : 'Estoy en modo demo, así que respondo con orientación fija del portal. ' +
      'Al conectar el backend responderé con el modelo de IA.';

  if (tema) {
    const accion: ChatAccion | undefined = tema.ruta
      ? { etiqueta: `Abrir ${tema.titulo}`, ruta: tema.ruta }
      : undefined;
    return {
      content: `${tema.titulo}: ${tema.detalle}\n\n${nota}`,
      demo: true,
      respaldo: respaldo || undefined,
      accion,
    };
  }

  const inicio = respaldo
    ? 'El asistente de IA no responde en este momento (servicio caído o sin ' +
      'conexión). Sigo en modo demo y puedo orientarte con los temas del portal: '
    : 'Ahora mismo estoy en modo demo, sin conexión a un modelo de IA. ' +
      'Puedo orientarte sobre los temas del portal: ';

  return {
    content:
      `${inicio}${TEMAS_DEMO_TEXTO}\n\n` +
      'Probá con «¿Qué es bisección?» o «Explícame Simpson».',
    demo: true,
    respaldo: respaldo || undefined,
  };
}

/** Espera artificial para que el modo demo se sienta como una respuesta. */
function pausa(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Tras un fallo del backend no se reintenta durante este lapso: si el usuario
 * vuelve a escribir, se responde en demo al instante en vez de esperar otro
 * timeout completo. Un envío exitoso limpia el enfriamiento.
 */
const ENFRIAMIENTO_MS = 60_000;

/** Pausa corta del respaldo y del camino rápido durante el enfriamiento. */
const PAUSA_RESPALDO_MS = 250;

/* ------------------------------------------------------------------ */
/* Servicio                                                            */
/* ------------------------------------------------------------------ */

@Injectable({ providedIn: 'root' })
export class ChatService {
  /** Marca de tiempo hasta la que no se reintenta el backend tras un fallo. */
  private respaldoHasta = 0;

  /**
   * Envía el historial y devuelve la respuesta del asistente.
   *
   * Si el backend real falla (red, timeout, 5xx o respuesta inválida) NO se
   * propaga el error: se degrada a una respuesta demo marcada con `respaldo`
   * y se activa un enfriamiento para no repetir la espera en cada mensaje.
   * Un envío exitoso limpia ese enfriamiento.
   */
  async send(historial: readonly ChatMessage[]): Promise<ChatReply> {
    const ultimo = [...historial].reverse().find((m) => m.role === 'user');
    const consulta = ultimo?.content ?? '';

    if (!AI_CONFIG.enabled) {
      await pausa(350 + Math.min(900, consulta.length * 8));
      return respuestaDemo(consulta);
    }

    // Enfriamiento: el backend falló hace poco; responder demo sin reintentar.
    if (this.respaldoHasta > Date.now()) {
      await pausa(PAUSA_RESPALDO_MS);
      return respuestaDemo(consulta, true);
    }

    const messages = historial
      .filter((m) => m.content.trim().length > 0)
      // Gemini exige que el turno empiece por el usuario; el chat abre con un
      // saludo del asistente, así que se descartan los turnos iniciales del
      // asistente antes de recortar el historial.
      .filter((_, i, arr) => {
        const primerUsuario = arr.findIndex((m) => m.role === 'user');
        return primerUsuario >= 0 && i >= primerUsuario;
      })
      .slice(-AI_CONFIG.maxHistory)
      .map((m) => ({ role: m.role, content: m.content }));

    const controller = new AbortController();
    const temporizador = setTimeout(() => controller.abort(), AI_CONFIG.timeoutMs);

    try {
      const respuesta = await fetch(AI_CONFIG.endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages }),
        signal: controller.signal,
      });

      if (!respuesta.ok) {
        throw new ChatError(
          `El asistente rechazó la solicitud (HTTP ${respuesta.status}).`,
          'servidor',
        );
      }

      let datos: { reply?: unknown };
      try {
        datos = (await respuesta.json()) as { reply?: unknown };
      } catch {
        throw new ChatError('El asistente devolvió una respuesta ilegible.', 'respuesta');
      }

      if (typeof datos.reply !== 'string' || datos.reply.trim().length === 0) {
        throw new ChatError('El asistente devolvió una respuesta vacía.', 'respuesta');
      }

      // Todo bien: el backend volvió; se puede reintentar de inmediato.
      this.respaldoHasta = 0;
      return { content: datos.reply.trim(), demo: false };
    } catch {
      // Fallo del backend: degradar a demo en vez de dejar al usuario sin
      // asistente. Se evita reintentar durante el enfriamiento.
      this.respaldoHasta = Date.now() + ENFRIAMIENTO_MS;
      await pausa(PAUSA_RESPALDO_MS);
      return respuestaDemo(consulta, true);
    } finally {
      clearTimeout(temporizador);
    }
  }
}
