import type {
  DatosModulo5,
  EjercicioModulo5,
  ExtraccionDatosM5,
  PreguntaCuestionarioM5,
} from '../modelos/modulo5.model';
import { compilarExacta, compilarF, numeroCorto } from '../shared/edo';
import { eulerExplicito, type ResultadoEuler } from '../tipos/edo-clasicos/euler/euler.algoritmo';
import { rungeKutta4, type ResultadoRk4 } from '../tipos/edo-clasicos/rk4/rk4.algoritmo';

/**
 * BANCO DE AUTOEVALUACIÓN DEL MÓDULO 5 (EULER EXPLÍCITO Y RK4).
 *
 * Conserva intactos los 6 ejercicios base de cada método y agrega 18 PVI
 * curados (7 numéricos y 11 de casuística) hasta completar 24 ejercicios
 * (12 numéricos + 12 de casuística) por método.
 *
 * Todos los pasos numéricos, conclusiones, respuestas y distractores se
 * calculan directamente con `eulerExplicito` y `rungeKutta4`, garantizando
 * consistencia matemática exacta y delimitadores KaTeX válidos en todos
 * los textos que renderiza `<app-math-texto>`.
 */

export type MetodoModulo5Banco = 'euler' | 'rk4';

interface CasoCuradoM5 {
  id: string;
  titulo: string;
  tipo: 'numerico' | 'casuistica';
  enunciado?: string;
  extraccion?: ExtraccionDatosM5;
  planteamiento: string;
  fTex: string;
  exactaTex?: string;
  variableSimbolo?: string;
  parametrosExtra?: { etiqueta: string; valor: string }[];
  pista: string;
  interpretacion: string;
  algoritmo: string;
  criterio: string;
  calculo: DatosModulo5;
}

/* ------------------------------------------------------------------ */
/* Formateo y helpers de KaTeX / opciones únicas                      */
/* ------------------------------------------------------------------ */

/** Formatea un número evitando ceros espurios en magnitudes muy pequeñas. */
function fmtNum(v: number): string {
  if (!Number.isFinite(v)) return '0';
  if (Math.abs(v) < 1e-14) return '0';
  if (Math.abs(v) < 1e-4 || Math.abs(v) >= 1e6) {
    const [mant, exp] = v.toExponential(3).split('e');
    return `$${mant} \\times 10^{${Number(exp)}}$`;
  }
  return numeroCorto(v, 6);
}

/** Formatea un número como texto plano compatible dentro de `$...$`. */
function fmtTex(v: number): string {
  if (!Number.isFinite(v)) return '0';
  if (Math.abs(v) < 1e-14) return '0';
  if (Math.abs(v) < 1e-4 || Math.abs(v) >= 1e6) {
    const [mant, exp] = v.toExponential(3).split('e');
    return `${mant} \\times 10^{${Number(exp)}}`;
  }
  return numeroCorto(v, 6);
}

function funcionATex(expr: string): string {
  return expr
    .replace(/(\d)\*([a-zA-Z(])/g, '$1$2')
    .replace(/\*/g, ' \\cdot ');
}

function crearPregunta(
  id: string,
  enunciado: string,
  correctaTexto: string,
  distractores: readonly string[],
  explicacion: string,
): PreguntaCuestionarioM5 {
  const unicos = [correctaTexto];
  const vistos = new Set<string>(unicos);
  for (const d of distractores) {
    if (!vistos.has(d)) {
      vistos.add(d);
      unicos.push(d);
    }
    if (unicos.length === 4) break;
  }
  return {
    id,
    tipo: 'opcion-multiple',
    enunciado,
    correcta: 'a',
    explicacion,
    opciones: unicos.map((texto, idx) => ({
      id: String.fromCharCode(97 + idx),
      texto,
    })),
  };
}

/**
 * Construye una pregunta numérica con 4 textos de opción estrictamente
 * distintos, incluso cuando `valor` es 0, 1 o muy pequeño.
 */
function preguntaNumerica(
  id: string,
  enunciado: string,
  valor: number,
  candidatos: readonly number[],
  explicacion: string,
  soloEnterosPositivos = false,
): PreguntaCuestionarioM5 {
  const correctaTexto = fmtNum(valor);
  const vistos = new Set<string>([correctaTexto]);
  const distractores: string[] = [];

  const intentar = (v: number): void => {
    if (distractores.length >= 3 || !Number.isFinite(v)) return;
    if (soloEnterosPositivos && (!Number.isInteger(v) || v < 1)) return;
    const txt = fmtNum(v);
    if (!vistos.has(txt)) {
      vistos.add(txt);
      distractores.push(txt);
    }
  };

  for (const c of candidatos) intentar(c);

  const baseDelta = soloEnterosPositivos
    ? 1
    : Math.abs(valor) < 1e-12
      ? 0.05
      : Math.max(1e-6, Math.abs(valor) * 0.25);

  for (let k = 1; distractores.length < 3 && k <= 20; k++) {
    intentar(valor + k * baseDelta);
    if (!soloEnterosPositivos || valor - k * baseDelta >= 1) {
      intentar(valor - k * baseDelta);
    }
  }

  return crearPregunta(id, enunciado, correctaTexto, distractores, explicacion);
}

/* ------------------------------------------------------------------ */
/* Ejecución segura contra los motores puros                          */
/* ------------------------------------------------------------------ */

function ejecutarEuler(datos: DatosModulo5): ResultadoEuler {
  const { f, error } = compilarF(datos.funcion);
  if (!f) throw new Error(`Error compilando f(t,y) "${datos.funcion}": ${error}`);
  const exacta = compilarExacta(datos.exacta);
  const r = eulerExplicito({
    f,
    t0: datos.t0,
    y0: datos.y0,
    h: datos.h,
    tFin: datos.tFin,
    exacta,
  });
  if (r.mensaje || !Number.isFinite(r.yFinal)) {
    throw new Error(`Fallo en Euler para "${datos.funcion}": ${r.mensaje ?? 'yFinal no finito'}`);
  }
  return r;
}

function ejecutarRk4(datos: DatosModulo5): ResultadoRk4 {
  const { f, error } = compilarF(datos.funcion);
  if (!f) throw new Error(`Error compilando f(t,y) "${datos.funcion}": ${error}`);
  const exacta = compilarExacta(datos.exacta);
  const r = rungeKutta4({
    f,
    t0: datos.t0,
    y0: datos.y0,
    h: datos.h,
    tFin: datos.tFin,
    exacta,
  });
  if (r.mensaje || !Number.isFinite(r.yFinal)) {
    throw new Error(`Fallo en RK4 para "${datos.funcion}": ${r.mensaje ?? 'yFinal no finito'}`);
  }
  return r;
}

/* ------------------------------------------------------------------ */
/* Generador de las 12 preguntas por ejercicio                        */
/* ------------------------------------------------------------------ */

function preguntasEuler(datos: DatosModulo5, r: ResultadoEuler): PreguntaCuestionarioM5[] {
  const fTex = funcionATex(datos.funcion);
  const fila0 = r.filas[0];
  const fila1 = r.filas[1];
  const hPaso0 = Math.min(datos.h, datos.tFin - datos.t0);
  const t1 = Number(fila1.t);
  const k1 = Number(fila0.k1);
  const y1 = Number(fila1.y);
  const pasos = r.pasos;

  const q12 =
    r.exactaFinal !== undefined && r.errorFinal !== undefined
      ? preguntaNumerica(
          'b-error',
          `Sabiendo que la solución exacta en $t_{\\text{fin}} = ${fmtTex(datos.tFin)}$ es $${fmtTex(r.exactaFinal)}$, ¿cuál es el error absoluto $|y_{\\text{aprox}} - y_{\\text{exacta}}|$?`,
          r.errorFinal,
          [r.errorFinal * 2, r.errorFinal * 0.5, r.errorFinal + 0.05, Math.abs(r.yFinal)],
          `El error absoluto es $|${fmtTex(r.yFinal)} - ${fmtTex(r.exactaFinal)}| = ${fmtTex(r.errorFinal)}$.`,
        )
      : (() => {
          const rMitad = ejecutarEuler({ ...datos, h: datos.h / 2 });
          const correcta = `${rMitad.pasos} pasos y $y(${fmtTex(datos.tFin)}) \\approx ${fmtTex(rMitad.yFinal)}$`;
          const cands = [
            `${pasos} pasos y $y(${fmtTex(datos.tFin)}) \\approx ${fmtTex(r.yFinal)}$`,
            `${rMitad.pasos} pasos y $y(${fmtTex(datos.tFin)}) \\approx ${fmtTex(rMitad.yFinal + datos.h)}$`,
            `${Math.max(1, rMitad.pasos * 2)} pasos y $y(${fmtTex(datos.tFin)}) \\approx ${fmtTex(rMitad.yFinal * 0.9)}$`,
            `${rMitad.pasos + 1} pasos y $y(${fmtTex(datos.tFin)}) \\approx ${fmtTex(rMitad.yFinal - datos.h)}$`,
          ];
          return crearPregunta(
            'b-error',
            `Si se repite el cálculo en $[${fmtTex(datos.t0)}, ${fmtTex(datos.tFin)}]$ reduciendo el paso a la mitad ($h = ${fmtTex(datos.h / 2)}$), ¿cuántos pasos ejecuta Euler y qué valor final obtiene?`,
            correcta,
            cands,
            `Al dividir $h$ entre $2$ se duplican los pasos a ${rMitad.pasos} y Euler obtiene $y(${fmtTex(datos.tFin)}) \\approx ${fmtTex(rMitad.yFinal)}$.`,
          );
        })();

  return [
    preguntaNumerica(
      'b-pasos',
      `¿Cuántos pasos de tamaño $h = ${fmtTex(datos.h)}$ se necesitan para avanzar desde $t_0 = ${fmtTex(datos.t0)}$ hasta $t_{\\text{fin}} = ${fmtTex(datos.tFin)}$?`,
      pasos,
      [pasos + 1, Math.max(1, pasos - 1), pasos * 2, pasos + 2],
      `La cantidad de pasos es $\\lceil (${fmtTex(datos.tFin)} - ${fmtTex(datos.t0)}) / ${fmtTex(datos.h)} \\rceil = ${pasos}$.`,
      true,
    ),
    preguntaNumerica(
      'b-t1',
      `¿Cuál es el valor del primer instante $t_1 = t_0 + h$ al avanzar desde $t_0 = ${fmtTex(datos.t0)}$?`,
      t1,
      [datos.t0, datos.t0 + 2 * hPaso0, datos.t0 - hPaso0, datos.tFin],
      `El primer instante es $t_1 = ${fmtTex(datos.t0)} + ${fmtTex(hPaso0)} = ${fmtTex(t1)}$.`,
    ),
    preguntaNumerica(
      'b-k1',
      `Para $f(t, y) = ${fTex}$ en el punto inicial $(${fmtTex(datos.t0)}, ${fmtTex(datos.y0)})$, ¿cuánto vale la pendiente inicial $k_1 = f(t_0, y_0)$?`,
      k1,
      [k1 * 2, -k1, k1 + datos.h, datos.y0, y1],
      `Al evaluar la derivada en el punto inicial se obtiene $k_1 = f(${fmtTex(datos.t0)}, ${fmtTex(datos.y0)}) = ${fmtTex(k1)}$.`,
    ),
    preguntaNumerica(
      'b-y1',
      `Al aplicar el primer paso de Euler explícito, ¿qué valor toma $y_1 = y_0 + h \\cdot k_1$?`,
      y1,
      [datos.y0, datos.y0 + k1, datos.y0 - hPaso0 * k1, y1 + hPaso0, k1],
      `Con $y_0 = ${fmtTex(datos.y0)}$, $h = ${fmtTex(hPaso0)}$ y $k_1 = ${fmtTex(k1)}$, resulta $y_1 = ${fmtTex(datos.y0)} + ${fmtTex(hPaso0)}(${fmtTex(k1)}) = ${fmtTex(y1)}$.`,
    ),
    preguntaNumerica(
      'b-yfinal',
      `Tras completar los ${pasos} ${pasos === 1 ? 'paso' : 'pasos'} con Euler explícito, ¿cuál es la aproximación final de $y(${fmtTex(datos.tFin)})$?`,
      r.yFinal,
      [
        y1,
        r.yFinal * 1.15,
        r.yFinal * 0.85,
        r.yFinal + datos.h,
        r.exactaFinal ?? r.yFinal - datos.h,
      ],
      `Al finalizar los ${pasos} ${pasos === 1 ? 'paso' : 'pasos'}, Euler entrega $y(${fmtTex(datos.tFin)}) \\approx ${fmtTex(r.yFinal)}$.`,
    ),
    crearPregunta(
      'b-formula',
      '¿Cuál es la fórmula de avance de Euler explícito para pasar de $y_n$ a $y_{n+1}$?',
      '$y_{n+1} = y_n + h \\cdot f(t_n, y_n)$',
      [
        '$y_{n+1} = y_n + f(t_n, y_n)$',
        '$y_{n+1} = y_n + \\frac{h}{2} f(t_n, y_n)$',
        '$y_{n+1} = y_n + h \\cdot f(t_{n+1}, y_{n+1})$',
      ],
      'Euler explícito avanza multiplicando el paso $h$ por la pendiente conocida $f(t_n, y_n)$ al inicio del intervalo.',
    ),
    crearPregunta(
      'b-orden',
      'Si se divide el paso $h$ por $2$ en Euler explícito, ¿cómo cambia aproximadamente el error global?',
      'Se reduce aproximadamente a la mitad, porque su orden global es $O(h)$.',
      [
        'Se reduce a la cuarta parte, porque su orden global es $O(h^2)$.',
        'Se reduce a la dieciseisava parte, porque su orden global es $O(h^4)$.',
        'Permanece invariante independientemente del tamaño de $h$.',
      ],
      'Como Euler explícito tiene error global de orden $O(h)$, reducir $h$ a la mitad disminuye el error global aproximadamente a la mitad.',
    ),
    crearPregunta(
      'b-local-global',
      'En el método de Euler explícito, ¿cuál es el orden del error local frente al del error global?',
      'Error local $O(h^2)$ y error global $O(h)$.',
      [
        'Error local $O(h)$ y error global $O(h^2)$.',
        'Error local $O(h^5)$ y error global $O(h^4)$.',
        'Error local $O(h^3)$ y error global $O(h^2)$.',
      ],
      'En cada paso se comete un error local $O(h^2)$, y al acumularse sobre $O(1/h)$ pasos resulta un error global $O(h)$.',
    ),
    crearPregunta(
      'b-evals',
      '¿Cuántas evaluaciones de $f(t, y)$ realiza Euler explícito por cada paso de integración?',
      '$1$ evaluación por paso, en $(t_n, y_n)$.',
      [
        '$2$ evaluaciones por paso, al inicio y en el punto medio.',
        '$4$ evaluaciones por paso, con pesos $1$-$2$-$2$-$1$.',
        '$6$ evaluaciones por paso para corregir la pendiente.',
      ],
      'Euler explícito solo evalúa la función $f$ una vez por paso, en el punto actual $(t_n, y_n)$.',
    ),
    crearPregunta(
      'b-estabilidad',
      'Para la ecuación de prueba $y\' = \\lambda y$ con $\\lambda < 0$, ¿qué condición garantiza que Euler explícito sea estable?',
      '$|1 + h\\lambda| \\le 1$, equivalente a $h \\le \\frac{2}{|\\lambda|}$.',
      [
        '$|1 + h\\lambda| \\ge 1$, equivalente a $h \\ge \\frac{2}{|\\lambda|}$.',
        '$|h\\lambda| \\le 2.78$ sin restricción adicional.',
        'Euler explícito es incondicionalmente estable para todo $h > 0$.',
      ],
      'Cada paso multiplica por $(1 + h\\lambda)$; para que no crezca sin control se requiere $|1 + h\\lambda| \\le 1$.',
    ),
    crearPregunta(
      'b-tangente',
      'Geométricamente, ¿cómo construye Euler explícito cada tramo de la solución aproximada?',
      'Sigue la recta tangente en $(t_n, y_n)$ con pendiente $f(t_n, y_n)$ durante un paso $h$.',
      [
        'Interpola una parábola con tres puntos consecutivos del intervalo.',
        'Promedia cuatro pendientes con pesos $1$-$2$-$2$-$1$ en el intervalo.',
        'Evalúa la pendiente únicamente en el extremo final $(t_{n+1}, y_{n+1})$.',
      ],
      'Euler traza una poligonal formada por segmentos tangentes en cada punto calculado $(t_n, y_n)$.',
    ),
    q12,
  ];
}

function preguntasRk4(datos: DatosModulo5, r: ResultadoRk4): PreguntaCuestionarioM5[] {
  const fTex = funcionATex(datos.funcion);
  const fila0 = r.filas[0];
  const fila1 = r.filas[1];
  const hPaso0 = Math.min(datos.h, datos.tFin - datos.t0);
  const tMedio = datos.t0 + hPaso0 / 2;
  const k1 = Number(fila0.k1);
  const k2 = Number(fila0.k2);
  const k3 = Number(fila0.k3);
  const k4 = Number(fila0.k4);
  const y1 = Number(fila1.y);
  const pasos = r.pasos;

  const q12 =
    r.exactaFinal !== undefined && r.errorFinal !== undefined
      ? preguntaNumerica(
          'b-error',
          `Comparando con la solución exacta $y(${fmtTex(datos.tFin)}) = ${fmtTex(r.exactaFinal)}$, ¿cuál es el error absoluto final de RK4?`,
          r.errorFinal,
          [r.errorFinal * 16, r.errorFinal * 4, r.errorFinal * 0.5, Math.abs(r.yFinal)],
          `El error absoluto es $|${fmtTex(r.yFinal)} - ${fmtTex(r.exactaFinal)}| = ${fmtTex(r.errorFinal)}$.`,
        )
      : (() => {
          const rMitad = ejecutarRk4({ ...datos, h: datos.h / 2 });
          const correcta = `${rMitad.pasos} pasos y $y(${fmtTex(datos.tFin)}) \\approx ${fmtTex(rMitad.yFinal)}$`;
          const cands = [
            `${pasos} pasos y $y(${fmtTex(datos.tFin)}) \\approx ${fmtTex(r.yFinal)}$`,
            `${rMitad.pasos} pasos y $y(${fmtTex(datos.tFin)}) \\approx ${fmtTex(rMitad.yFinal + datos.h)}$`,
            `${rMitad.pasos * 2} pasos y $y(${fmtTex(datos.tFin)}) \\approx ${fmtTex(rMitad.yFinal * 0.9)}$`,
            `${rMitad.pasos + 1} pasos y $y(${fmtTex(datos.tFin)}) \\approx ${fmtTex(rMitad.yFinal - datos.h)}$`,
          ];
          return crearPregunta(
            'b-error',
            `Si se repite el cálculo en $[${fmtTex(datos.t0)}, ${fmtTex(datos.tFin)}]$ dividiendo $h$ a la mitad ($h = ${fmtTex(datos.h / 2)}$), ¿cuántos pasos ejecuta RK4 y qué $y(${fmtTex(datos.tFin)})$ obtiene?`,
            correcta,
            cands,
            `Con $h = ${fmtTex(datos.h / 2)}$ se ejecutan ${rMitad.pasos} pasos y se obtiene $y(${fmtTex(datos.tFin)}) \\approx ${fmtTex(rMitad.yFinal)}$.`,
          );
        })();

  return [
    preguntaNumerica(
      'b-pasos',
      `¿Cuántos pasos de tamaño $h = ${fmtTex(datos.h)}$ ejecuta RK4 para cubrir el intervalo $[${fmtTex(datos.t0)}, ${fmtTex(datos.tFin)}]$?`,
      pasos,
      [pasos + 1, Math.max(1, pasos - 1), pasos * 2, pasos * 4],
      `El número de pasos es $\\lceil (${fmtTex(datos.tFin)} - ${fmtTex(datos.t0)}) / ${fmtTex(datos.h)} \\rceil = ${pasos}$.`,
      true,
    ),
    preguntaNumerica(
      'b-tmedio',
      `En el primer paso con $t_0 = ${fmtTex(datos.t0)}$ y $h = ${fmtTex(datos.h)}$, ¿en qué instante intermedio $t_0 + h/2$ se evalúan $k_2$ y $k_3$?`,
      tMedio,
      [datos.t0, datos.t0 + hPaso0, datos.t0 + hPaso0 / 4, datos.tFin],
      `El punto medio temporal del primer paso es $t_0 + h/2 = ${fmtTex(datos.t0)} + ${fmtTex(hPaso0 / 2)} = ${fmtTex(tMedio)}$.`,
    ),
    preguntaNumerica(
      'b-k1',
      `Para $f(t, y) = ${fTex}$ desde $(${fmtTex(datos.t0)}, ${fmtTex(datos.y0)})$, ¿cuánto vale la primera pendiente $k_1 = f(t_0, y_0)$?`,
      k1,
      [k2, k3, k4, k1 * 2, -k1],
      `La primera pendiente se evalúa en el inicio del paso: $k_1 = f(${fmtTex(datos.t0)}, ${fmtTex(datos.y0)}) = ${fmtTex(k1)}$.`,
    ),
    preguntaNumerica(
      'b-k2',
      `En el primer paso de RK4, ¿cuánto vale la segunda pendiente $k_2 = f(t_0 + h/2, y_0 + \\frac{h}{2}k_1)$?`,
      k2,
      [k1, k3, k4, k2 + datos.h, k2 * 1.2],
      `Evaluando en $(${fmtTex(tMedio)}, ${fmtTex(datos.y0 + (hPaso0 / 2) * k1)})$ se obtiene $k_2 = ${fmtTex(k2)}$.`,
    ),
    preguntaNumerica(
      'b-k3',
      `Usando $k_2 = ${fmtTex(k2)}$ en el punto medio, ¿cuánto vale la tercera pendiente $k_3 = f(t_0 + h/2, y_0 + \\frac{h}{2}k_2)$?`,
      k3,
      [k1, k2, k4, k3 - datos.h, k3 * 1.15],
      `Con el estado corregido $(${fmtTex(tMedio)}, ${fmtTex(datos.y0 + (hPaso0 / 2) * k2)})$ resulta $k_3 = ${fmtTex(k3)}$.`,
    ),
    preguntaNumerica(
      'b-k4',
      `Al evaluar en el extremo del primer paso usando $k_3 = ${fmtTex(k3)}$, ¿cuánto vale $k_4 = f(t_0 + h, y_0 + h k_3)$?`,
      k4,
      [k1, k2, k3, k4 + datos.h, k4 * 0.85],
      `En $(${fmtTex(datos.t0 + hPaso0)}, ${fmtTex(datos.y0 + hPaso0 * k3)})$ se obtiene $k_4 = ${fmtTex(k4)}$.`,
    ),
    preguntaNumerica(
      'b-y1',
      'Al combinar las cuatro pendientes del primer paso con RK4, ¿cuánto vale $y_1$?',
      y1,
      [datos.y0 + hPaso0 * k1, datos.y0 + hPaso0 * k2, datos.y0, y1 + datos.h, y1 * 1.1],
      `Aplicando $y_1 = y_0 + \\frac{h}{6}(k_1 + 2k_2 + 2k_3 + k_4)$ se obtiene $y_1 = ${fmtTex(y1)}$.`,
    ),
    preguntaNumerica(
      'b-yfinal',
      `Al completar los ${pasos} ${pasos === 1 ? 'paso' : 'pasos'} de RK4, ¿cuál es la aproximación final de $y(${fmtTex(datos.tFin)})$?`,
      r.yFinal,
      [y1, r.yFinal * 1.1, r.yFinal * 0.9, r.yFinal + datos.h, r.yFinal - datos.h],
      `Después de ${pasos} ${pasos === 1 ? 'paso' : 'pasos'}, RK4 entrega $y(${fmtTex(datos.tFin)}) \\approx ${fmtTex(r.yFinal)}$.`,
    ),
    crearPregunta(
      'b-pesos',
      '¿Cómo pondera RK4 las cuatro pendientes $k_1, k_2, k_3, k_4$ para avanzar de $y_n$ a $y_{n+1}$?',
      '$y_{n+1} = y_n + \\frac{h}{6}(k_1 + 2k_2 + 2k_3 + k_4)$',
      [
        '$y_{n+1} = y_n + \\frac{h}{4}(k_1 + k_2 + k_3 + k_4)$',
        '$y_{n+1} = y_n + \\frac{h}{6}(k_1 + k_2 + k_3 + k_4)$',
        '$y_{n+1} = y_n + \\frac{h}{3}(k_1 + 2k_2 + 2k_3 + k_4)$',
      ],
      'RK4 usa pesos $1$-$2$-$2$-$1$ divididos entre $6$, dando doble peso a las dos pendientes centrales.',
    ),
    crearPregunta(
      'b-orden',
      'Dado que el error global de RK4 es $O(h^4)$, ¿en qué factor se reduce aproximadamente el error al dividir $h$ por $2$?',
      'En un factor de $16$ (baja a la dieciseisava parte).',
      [
        'En un factor de $2$ (baja a la mitad).',
        'En un factor de $4$ (baja a la cuarta parte).',
        'En un factor de $8$ (baja a la octava parte).',
      ],
      'Como $(1/2)^4 = 1/16$, reducir $h$ a la mitad reduce el error global de RK4 aproximadamente dieciséis veces.',
    ),
    crearPregunta(
      'b-evals',
      '¿Cuántas evaluaciones de $f(t, y)$ requiere RK4 en cada paso de integración?',
      '$4$ evaluaciones por paso ($k_1, k_2, k_3, k_4$).',
      [
        '$1$ evaluación por paso, igual que Euler.',
        '$2$ evaluaciones por paso, solo en los extremos.',
        '$6$ evaluaciones por paso debido al divisor $6$.',
      ],
      'En cada paso RK4 calcula cuatro pendientes ($k_1, k_2, k_3, k_4$), por lo que cuesta $4$ evaluaciones de $f$ por paso.',
    ),
    q12,
  ];
}

/* ------------------------------------------------------------------ */
/* Construcción de ejercicios desde casos curados                     */
/* ------------------------------------------------------------------ */

function construirEjercicioEuler(caso: CasoCuradoM5): EjercicioModulo5 {
  const r = ejecutarEuler(caso.calculo);
  const v = caso.variableSimbolo ?? 'y';
  const fila0 = r.filas[0];
  const fila1 = r.filas[1];
  const k1 = Number(fila0.k1);
  const y1 = Number(fila1.y);
  const hPaso0 = Math.min(caso.calculo.h, caso.calculo.tFin - caso.calculo.t0);

  const pasos: string[] = [
    `Paso 0: $${v}_0 = ${fmtTex(caso.calculo.y0)}$ y $k_1 = f(${fmtTex(caso.calculo.t0)}, ${fmtTex(caso.calculo.y0)}) = ${fmtTex(k1)}$.`,
    `Paso 1: $${v}_1 = ${fmtTex(caso.calculo.y0)} + ${fmtTex(hPaso0)} \\cdot (${fmtTex(k1)}) = ${fmtTex(y1)}$ en $t_1 = ${fmtTex(Number(fila1.t))}$.`,
  ];
  if (r.filas.length > 2) {
    const k1Seg = Number(fila1.k1);
    const fila2 = r.filas[2];
    pasos.push(
      `Paso 2: $f(${fmtTex(Number(fila1.t))}, ${fmtTex(y1)}) = ${fmtTex(k1Seg)}$; $${v}_2 = ${fmtTex(Number(fila2.y))}$ en $t_2 = ${fmtTex(Number(fila2.t))}$.`,
    );
  }
  pasos.push(
    `Tras ${r.pasos} ${r.pasos === 1 ? 'paso' : 'pasos'}: $${v}(${fmtTex(caso.calculo.tFin)}) \\approx ${fmtTex(r.yFinal)}$.`,
  );
  if (r.exactaFinal !== undefined && r.errorFinal !== undefined) {
    const rel = r.errorRel !== undefined ? ` (${numeroCorto(r.errorRel, 2)}\\,\\%)` : '';
    pasos.push(
      `Exacta: $${fmtTex(r.exactaFinal)}$; error absoluto $|${fmtTex(r.yFinal)} - ${fmtTex(r.exactaFinal)}| = ${fmtTex(r.errorFinal)}$${rel}.`,
    );
  }

  const conclusion =
    `Con Euler explícito en ${r.pasos} ${r.pasos === 1 ? 'paso' : 'pasos'} de $h = ${fmtTex(caso.calculo.h)}$ se obtiene ` +
    `$${v}(${fmtTex(caso.calculo.tFin)}) \\approx ${fmtTex(r.yFinal)}$` +
    (r.exactaFinal !== undefined && r.errorFinal !== undefined
      ? ` frente a $${fmtTex(r.exactaFinal)}$ exacto (error absoluto $${fmtTex(r.errorFinal)}$).`
      : '.');

  return {
    id: caso.id,
    titulo: caso.titulo,
    tipo: caso.tipo,
    enunciado: caso.enunciado,
    extraccion: caso.extraccion,
    planteamiento: caso.planteamiento,
    parametros: [
      { etiqueta: 'Ecuación', valor: `$${v}' = ${caso.fTex}$` },
      { etiqueta: 'Punto inicial', valor: `$(${fmtTex(caso.calculo.t0)}, ${fmtTex(caso.calculo.y0)})$` },
      { etiqueta: 'Paso h', valor: `$${fmtTex(caso.calculo.h)}$` },
      { etiqueta: 'Intervalo', valor: `$[${fmtTex(caso.calculo.t0)}, ${fmtTex(caso.calculo.tFin)}]$` },
      ...(caso.exactaTex ? [{ etiqueta: 'Solución exacta', valor: `$${caso.exactaTex}$` }] : []),
      ...(caso.parametrosExtra ?? []),
    ],
    pista: caso.pista,
    interpretacion: caso.interpretacion,
    pasos,
    algoritmo: caso.algoritmo,
    criterio: caso.criterio,
    conclusion,
    calculo: caso.calculo,
    cuestionario: preguntasEuler(caso.calculo, r),
  };
}

function construirEjercicioRk4(caso: CasoCuradoM5): EjercicioModulo5 {
  const r = ejecutarRk4(caso.calculo);
  const v = caso.variableSimbolo ?? 'y';
  const fila0 = r.filas[0];
  const fila1 = r.filas[1];
  const k1 = Number(fila0.k1);
  const k2 = Number(fila0.k2);
  const k3 = Number(fila0.k3);
  const k4 = Number(fila0.k4);
  const y1 = Number(fila1.y);
  const hPaso0 = Math.min(caso.calculo.h, caso.calculo.tFin - caso.calculo.t0);

  const pasos: string[] = [
    `Paso 0: $k_1 = ${fmtTex(k1)}$, $k_2 = ${fmtTex(k2)}$, $k_3 = ${fmtTex(k3)}$, $k_4 = ${fmtTex(k4)}$.`,
    `Combinación: $${v}_1 = ${fmtTex(caso.calculo.y0)} + \\frac{${fmtTex(hPaso0)}}{6}(k_1 + 2k_2 + 2k_3 + k_4) = ${fmtTex(y1)}$ en $t_1 = ${fmtTex(Number(fila1.t))}$.`,
    `Tras ${r.pasos} ${r.pasos === 1 ? 'paso' : 'pasos'}: $${v}(${fmtTex(caso.calculo.tFin)}) \\approx ${fmtTex(r.yFinal)}$.`,
  ];
  if (r.exactaFinal !== undefined && r.errorFinal !== undefined) {
    const rel = r.errorRel !== undefined ? ` (${numeroCorto(r.errorRel, 4)}\\,\\%)` : '';
    pasos.push(
      `Exacta: $${fmtTex(r.exactaFinal)}$; error absoluto $= ${fmtTex(r.errorFinal)}$${rel}.`,
    );
  }

  const conclusion =
    `Con RK4 en ${r.pasos} ${r.pasos === 1 ? 'paso' : 'pasos'} de $h = ${fmtTex(caso.calculo.h)}$ se obtiene ` +
    `$${v}(${fmtTex(caso.calculo.tFin)}) \\approx ${fmtTex(r.yFinal)}$` +
    (r.exactaFinal !== undefined && r.errorFinal !== undefined
      ? ` frente a $${fmtTex(r.exactaFinal)}$ exacto (error absoluto $${fmtTex(r.errorFinal)}$).`
      : '.');

  return {
    id: caso.id,
    titulo: caso.titulo,
    tipo: caso.tipo,
    enunciado: caso.enunciado,
    extraccion: caso.extraccion,
    planteamiento: caso.planteamiento,
    parametros: [
      { etiqueta: 'Ecuación', valor: `$${v}' = ${caso.fTex}$` },
      { etiqueta: 'Punto inicial', valor: `$(${fmtTex(caso.calculo.t0)}, ${fmtTex(caso.calculo.y0)})$` },
      { etiqueta: 'Paso h', valor: `$${fmtTex(caso.calculo.h)}$` },
      { etiqueta: 'Intervalo', valor: `$[${fmtTex(caso.calculo.t0)}, ${fmtTex(caso.calculo.tFin)}]$` },
      ...(caso.exactaTex ? [{ etiqueta: 'Solución exacta', valor: `$${caso.exactaTex}$` }] : []),
      ...(caso.parametrosExtra ?? []),
    ],
    pista: caso.pista,
    interpretacion: caso.interpretacion,
    pasos,
    algoritmo: caso.algoritmo,
    criterio: caso.criterio,
    conclusion,
    calculo: caso.calculo,
    cuestionario: preguntasRk4(caso.calculo, r),
  };
}

/* ------------------------------------------------------------------ */
/* 18 casos curados de Euler (7 numéricos + 11 casuística)            */
/* ------------------------------------------------------------------ */

const CASOS_EULER: CasoCuradoM5[] = [
  {
    id: 'eu-banco-1',
    titulo: 'Decaimiento lineal homogéneo',
    tipo: 'numerico',
    planteamiento: 'Resolver $y\' = -y$ con $y(0) = 4$ en $[0, 1]$ usando Euler explícito y paso $h = 0.2$.',
    fTex: '-y',
    exactaTex: '4e^{-t}',
    pista: 'En cada paso la pendiente vale $-y_n$, por lo que $y_{n+1} = 0.8y_n$.',
    interpretacion: 'Como la solución es decreciente y convexa, las rectas tangentes quedan por debajo de la curva exacta.',
    algoritmo: 'Euler explícito con $f(t, y) = -y$ y $5$ pasos de longitud $h = 0.2$.',
    criterio: 'Estabilidad asegurada porque $|1 + 0.2(-1)| = 0.8 \\le 1$.',
    calculo: { funcion: '-y', t0: 0, y0: 4, h: 0.2, tFin: 1, exacta: '4*exp(-t)' },
  },
  {
    id: 'eu-banco-2',
    titulo: 'Ecuación afín con equilibrio',
    tipo: 'numerico',
    planteamiento: 'Aproximar $y(0.5)$ para $y\' = 2y - 4$, $y(0) = 3$ mediante Euler explícito con $h = 0.1$.',
    fTex: '2y - 4',
    exactaTex: '2 + e^{2t}',
    pista: 'Calculá primero $k_1 = 2(3) - 4 = 2$ y avanzá con $h = 0.1$.',
    interpretacion: 'Al alejarse del equilibrio $y = 2$, la pendiente crece rápido y Euler subestima la curva convexa.',
    algoritmo: 'Euler explícito en $5$ pasos iguales sobre $[0, 0.5]$.',
    criterio: 'Orden global $O(h)$: al reducir $h$ a $0.05$, el error baja cerca de la mitad.',
    calculo: { funcion: '2*y - 4', t0: 0, y0: 3, h: 0.1, tFin: 0.5, exacta: '2 + exp(2*t)' },
  },
  {
    id: 'eu-banco-3',
    titulo: 'Aproximación a estado estacionario',
    tipo: 'numerico',
    planteamiento: 'Resolver $y\' = -3y + 6$, $y(0) = 0$ en $[0, 0.5]$ con Euler explícito y $h = 0.1$.',
    fTex: '-3y + 6',
    exactaTex: '2(1 - e^{-3t})',
    pista: 'La solución crece hacia la asíntota $y = 2$ con concavidad hacia abajo.',
    interpretacion: 'Al ser una curva cóncava, la recta tangente queda por encima y Euler sobreestima el valor exacto.',
    algoritmo: 'Euler explícito evaluando $f(t_n, y_n) = -3y_n + 6$ en $5$ pasos.',
    criterio: 'Con $\\lambda = -3$, la condición de estabilidad pide $h \\le 2/3 \\approx 0.667$; $h = 0.1$ es estable.',
    calculo: { funcion: '-3*y + 6', t0: 0, y0: 0, h: 0.1, tFin: 0.5, exacta: '2*(1 - exp(-3*t))' },
  },
  {
    id: 'eu-banco-4',
    titulo: 'Problema polinomial con término exponencial',
    tipo: 'numerico',
    planteamiento: 'Estimar $y(1)$ para $y\' = y - t^2 + 1$, $y(0) = 0.5$ usando Euler con $h = 0.2$.',
    fTex: 'y - t^2 + 1',
    exactaTex: '(t + 1)^2 - 0.5e^t',
    pista: 'Recordá incluir tanto $y_n$ como $-t_n^2 + 1$ al calcular la pendiente.',
    interpretacion: 'La ecuación depende explícitamente de $t$ e $y$, ilustrando cómo cambia $f$ aunque $y$ varíe poco.',
    algoritmo: 'Euler explícito con $5$ pasos de $h = 0.2$ desde $(0, 0.5)$.',
    criterio: 'El error global sigue siendo de orden $O(h)$ frente a la solución exacta $(t+1)^2 - 0.5e^t$.',
    calculo: { funcion: 'y - t^2 + 1', t0: 0, y0: 0.5, h: 0.2, tFin: 1, exacta: '(t + 1)^2 - 0.5*exp(t)' },
  },
  {
    id: 'eu-banco-5',
    titulo: 'Campana gaussiana por Euler',
    tipo: 'numerico',
    planteamiento: 'Aproximar $y(1)$ para $y\' = -2ty$, $y(0) = 1$ con Euler explícito y $h = 0.25$.',
    fTex: '-2ty',
    exactaTex: 'e^{-t^2}',
    pista: 'En $t_0 = 0$ la pendiente inicial vale $0$, por lo que $y_1 = y_0 = 1$.',
    interpretacion: 'Como la pendiente arranca en cero, el primer paso horizontal deja a Euler por encima al comienzo.',
    algoritmo: 'Euler explícito en $4$ pasos con $h = 0.25$ sobre $[0, 1]$.',
    criterio: 'Un paso inicial nulo ilustra la limitación de usar solo la pendiente del extremo izquierdo.',
    calculo: { funcion: '-2*t*y', t0: 0, y0: 1, h: 0.25, tFin: 1, exacta: 'exp(-t^2)' },
  },
  {
    id: 'eu-banco-6',
    titulo: 'Crecimiento modulado por coseno',
    tipo: 'numerico',
    planteamiento: 'Resolver $y\' = y\\cos(t)$, $y(0) = 1$ en $[0, 1]$ con Euler explícito y $h = 0.2$.',
    fTex: 'y\\cos(t)',
    exactaTex: 'e^{\\sin(t)}',
    pista: 'Usá radianes al evaluar $\\cos(t)$ en cada paso.',
    interpretacion: 'Mientras $\\cos(t) > 0$, la solución crece; Euler actualiza la pendiente con el coseno en cada nodo.',
    algoritmo: 'Euler explícito en $5$ pasos de tamaño $h = 0.2$.',
    criterio: 'Comparar frente a $e^{\\sin(1)}$ para cuantificar el error de primer orden.',
    calculo: { funcion: 'y*cos(t)', t0: 0, y0: 1, h: 0.2, tFin: 1, exacta: 'exp(sin(t))' },
  },
  {
    id: 'eu-banco-7',
    titulo: 'Ecuación no lineal sin exacta elemental',
    tipo: 'numerico',
    planteamiento: 'Aproximar $y(1)$ para $y\' = \\sin(ty) + 0.5$, $y(0) = 0.5$ con Euler explícito y $h = 0.25$.',
    fTex: '\\sin(ty) + 0.5',
    pista: 'Cuando no hay solución exacta cerrada, se compara refinando el paso a $h/2$.',
    interpretacion: 'La función derecha mezcla $t$ e $y$ dentro de $\\sin(ty)$, un caso típico donde los métodos numéricos son indispensables.',
    algoritmo: 'Euler explícito en $4$ pasos de $h = 0.25$ en $[0, 1]$.',
    criterio: 'Al no contar con fórmula exacta, reducir $h$ a $0.125$ permite verificar la convergencia.',
    calculo: { funcion: 'sin(t*y) + 0.5', t0: 0, y0: 0.5, h: 0.25, tFin: 1 },
  },
  {
    id: 'eu-banco-8',
    titulo: 'Enfriamiento de una pieza metálica',
    tipo: 'casuistica',
    enunciado:
      'Una pieza sale de un horno a $80\\,^\\circ\\text{C}$ en un taller a $20\\,^\\circ\\text{C}$ y se enfría según ' +
      '$T\' = -0.25(T - 20)$. Estimar su temperatura a $t = 2$ min con Euler y $h = 0.5$ min.',
    extraccion: {
      busqueda: 'Estimar la temperatura de la pieza tras $2$ minutos de enfriamiento.',
      datos: [
        { simbolo: '$T$', valor: 'temperatura en $^\\circ\\text{C}$', queEs: 'Variable dependiente a estimar.' },
        { simbolo: '$T\'$', valor: '$-0.25(T - 20)$', queEs: 'Ley de enfriamiento de Newton.' },
        { simbolo: '$T(0)$', valor: '$80\\,^\\circ\\text{C}$', queEs: 'Temperatura inicial de la pieza.' },
      ],
      formulacion: 'PVI lineal $T\' = -0.25(T - 20)$ con $T(0) = 80$ en $[0, 2]$ y $h = 0.5$.',
    },
    planteamiento: 'Resolver $T\' = -0.25(T - 20)$, $T(0) = 80$ en $[0, 2]$ con Euler y $h = 0.5$.',
    fTex: '-0.25(T - 20)',
    exactaTex: '20 + 60e^{-0.25t}',
    variableSimbolo: 'T',
    pista: 'La diferencia $T - 20$ se reduce en cada paso multiplicándose por $1 - 0.25 \\cdot 0.5 = 0.875$.',
    interpretacion: 'Como el enfriamiento es más rápido al principio, Euler subestima ligeramente la temperatura restante.',
    algoritmo: 'Euler explícito con $4$ pasos de $0.5$ min.',
    criterio: 'Con $h = 0.5$ y $\\lambda = -0.25$, $|1 + h\\lambda| = 0.875 < 1$ garantiza estabilidad.',
    calculo: { funcion: '-0.25*(y - 20)', t0: 0, y0: 80, h: 0.5, tFin: 2, exacta: '20 + 60*exp(-0.25*t)' },
  },
  {
    id: 'eu-banco-9',
    titulo: 'Carga de un capacitor en circuito RC',
    tipo: 'casuistica',
    enunciado:
      'Un capacitor inicialmente descargado ($v(0) = 0$ V) se carga mediante una fuente de $5$ V según ' +
      '$v\' = 5 - v$. Estimar el voltaje a $t = 1$ s usando Euler con $h = 0.2$ s.',
    extraccion: {
      busqueda: 'Calcular el voltaje aproximado del capacitor al cabo de $1$ segundo.',
      datos: [
        { simbolo: '$v$', valor: 'voltaje en V', queEs: 'Diferencia de potencial en el capacitor.' },
        { simbolo: '$v\'$', valor: '$5 - v$', queEs: 'Tasa de carga en el circuito RC.' },
        { simbolo: '$v(0)$', valor: '$0$ V', queEs: 'Condición inicial descargada.' },
      ],
      formulacion: 'Modelo $v\' = 5 - v$, $v(0) = 0$ en $[0, 1]$ con $h = 0.2$.',
    },
    planteamiento: 'Resolver $v\' = 5 - v$, $v(0) = 0$ en $[0, 1]$ con Euler y $h = 0.2$.',
    fTex: '5 - v',
    exactaTex: '5(1 - e^{-t})',
    variableSimbolo: 'v',
    pista: 'La curva exacta es cóncava hacia abajo, así que Euler tiende a quedar por encima.',
    interpretacion: 'Al usar la pendiente inicial más alta de cada intervalo, Euler predice una carga ligeramente mayor que la real.',
    algoritmo: 'Euler explícito con $5$ pasos de $0.2$ s.',
    criterio: 'Comparar con $5(1 - e^{-1})$ para verificar el orden $O(h)$.',
    calculo: { funcion: '5 - y', t0: 0, y0: 0, h: 0.2, tFin: 1, exacta: '5*(1 - exp(-t))' },
  },
  {
    id: 'eu-banco-10',
    titulo: 'Crecimiento bacteriano en laboratorio',
    tipo: 'casuistica',
    enunciado:
      'Un cultivo inicia con $100$ mil bacterias y crece a razón $P\' = 0.4P$. Estimar la población ' +
      'a $t = 1$ h con Euler y paso $h = 0.25$ h.',
    extraccion: {
      busqueda: 'Estimar el tamaño del cultivo al cabo de $1$ hora.',
      datos: [
        { simbolo: '$P$', valor: 'bacterias (miles)', queEs: 'Tamaño de la población.' },
        { simbolo: '$P\'$', valor: '$0.4P$', queEs: 'Tasa de crecimiento exponencial.' },
        { simbolo: '$P(0)$', valor: '$100$', queEs: 'Población inicial.' },
      ],
      formulacion: 'Resolver $P\' = 0.4P$, $P(0) = 100$ en $[0, 1]$ con $h = 0.25$.',
    },
    planteamiento: 'Resolver $P\' = 0.4P$, $P(0) = 100$ en $[0, 1]$ con Euler y $h = 0.25$.',
    fTex: '0.4P',
    exactaTex: '100e^{0.4t}',
    variableSimbolo: 'P',
    pista: 'Cada paso equivale a multiplicar la población por $1 + 0.4 \\cdot 0.25 = 1.1$.',
    interpretacion: 'La capitalización discreta por pasos de $0.25$ h subestima el crecimiento continuo $100e^{0.4}$.',
    algoritmo: 'Euler explícito en $4$ pasos de $0.25$ h.',
    criterio: 'Con interés continuo, el factor discreto $1.1^4 = 1.4641$ queda por debajo de $e^{0.4} \\approx 1.4918$.',
    calculo: { funcion: '0.4*y', t0: 0, y0: 100, h: 0.25, tFin: 1, exacta: '100*exp(0.4*t)' },
  },
  {
    id: 'eu-banco-11',
    titulo: 'Eliminación de un fármaco en sangre',
    tipo: 'casuistica',
    enunciado:
      'La concentración plasmática de un fármaco decae según $C\' = -0.3C$ con $C(0) = 50$ mg/L. ' +
      'Estimar $C(2)$ mediante Euler con $h = 0.5$ h.',
    extraccion: {
      busqueda: 'Determinar la concentración residual a las $2$ horas.',
      datos: [
        { simbolo: '$C$', valor: 'concentración en mg/L', queEs: 'Nivel del fármaco en sangre.' },
        { simbolo: '$C\'$', valor: '$-0.3C$', queEs: 'Eliminación proporcional a la dosis presente.' },
        { simbolo: '$C(0)$', valor: '$50$ mg/L', queEs: 'Concentración inicial.' },
      ],
      formulacion: 'PVI $C\' = -0.3C$, $C(0) = 50$ en $[0, 2]$ con $h = 0.5$.',
    },
    planteamiento: 'Resolver $C\' = -0.3C$, $C(0) = 50$ en $[0, 2]$ con Euler y $h = 0.5$.',
    fTex: '-0.3C',
    exactaTex: '50e^{-0.3t}',
    variableSimbolo: 'C',
    pista: 'El factor por paso vale $1 - 0.3 \\cdot 0.5 = 0.85$.',
    interpretacion: 'Euler descuenta $15\\,\\%$ en cada tramo usando la pendiente inicial, quedando por debajo de la curva exacta.',
    algoritmo: 'Euler explícito en $4$ pasos de $0.5$ h.',
    criterio: 'El método es estable porque $|1 - 0.15| = 0.85 < 1$.',
    calculo: { funcion: '-0.3*y', t0: 0, y0: 50, h: 0.5, tFin: 2, exacta: '50*exp(-0.3*t)' },
  },
  {
    id: 'eu-banco-12',
    titulo: 'Mezcla salina en un reactor',
    tipo: 'casuistica',
    enunciado:
      'Un tanque tiene $5$ kg de sal y recibe salmuera de modo que la masa cumple $S\' = 2 - 0.1S$. ' +
      'Estimar $S(4)$ con Euler y paso $h = 1$ min.',
    extraccion: {
      busqueda: 'Calcular la masa de sal a los $4$ minutos de operación.',
      datos: [
        { simbolo: '$S$', valor: 'masa de sal en kg', queEs: 'Cantidad disuelta en el reactor.' },
        { simbolo: '$S\'$', valor: '$2 - 0.1S$', queEs: 'Balance entre entrada y salida.' },
        { simbolo: '$S(0)$', valor: '$5$ kg', queEs: 'Masa inicial en el tanque.' },
      ],
      formulacion: 'Resolver $S\' = 2 - 0.1S$, $S(0) = 5$ en $[0, 4]$ con $h = 1$.',
    },
    planteamiento: 'Resolver $S\' = 2 - 0.1S$, $S(0) = 5$ en $[0, 4]$ con Euler y $h = 1$.',
    fTex: '2 - 0.1S',
    exactaTex: '20 - 15e^{-0.1t}',
    variableSimbolo: 'S',
    pista: 'La concentración tiende al equilibrio $S = 20$ kg; en $t = 0$, $S\' = 1.5$.',
    interpretacion: 'Como la pendiente disminuye conforme $S$ sube, Euler sobreestima ligeramente la masa de sal.',
    algoritmo: 'Euler explícito con $4$ pasos unitarios $h = 1$.',
    criterio: 'Con $\\lambda = -0.1$ y $h = 1$, $|1 - 0.1| = 0.9 < 1$ asegura estabilidad.',
    calculo: { funcion: '2 - 0.1*y', t0: 0, y0: 5, h: 1, tFin: 4, exacta: '20 - 15*exp(-0.1*t)' },
  },
  {
    id: 'eu-banco-13',
    titulo: 'Caída libre con resistencia del aire',
    tipo: 'casuistica',
    enunciado:
      'Un objeto parte del reposo ($v(0) = 0$) y su velocidad cumple $v\' = 9.8 - 0.2v$ m/s$^2$. ' +
      'Estimar $v(2)$ con Euler y $h = 0.5$ s.',
    extraccion: {
      busqueda: 'Estimar la velocidad descendente a los $2$ segundos.',
      datos: [
        { simbolo: '$v$', valor: 'velocidad en m/s', queEs: 'Rapidez de caída del objeto.' },
        { simbolo: '$v\'$', valor: '$9.8 - 0.2v$', queEs: 'Aceleración neta con arrastre lineal.' },
        { simbolo: '$v(0)$', valor: '$0$ m/s', queEs: 'Parte del reposo.' },
      ],
      formulacion: 'PVI $v\' = 9.8 - 0.2v$, $v(0) = 0$ en $[0, 2]$ con $h = 0.5$.',
    },
    planteamiento: 'Resolver $v\' = 9.8 - 0.2v$, $v(0) = 0$ en $[0, 2]$ con Euler y $h = 0.5$.',
    fTex: '9.8 - 0.2v',
    exactaTex: '49(1 - e^{-0.2t})',
    variableSimbolo: 'v',
    pista: 'En el primer paso la aceleración es $9.8$, dando $v_1 = 4.9$ m/s.',
    interpretacion: 'Euler mantiene la aceleración del inicio del tramo, por lo que predice una velocidad algo superior a la exacta.',
    algoritmo: 'Euler explícito en $4$ pasos de $0.5$ s.',
    criterio: 'La velocidad terminal exacta es $49$ m/s; $h = 0.5$ cumple $h \\le 2/0.2 = 10$.',
    calculo: { funcion: '9.8 - 0.2*y', t0: 0, y0: 0, h: 0.5, tFin: 2, exacta: '49*(1 - exp(-0.2*t))' },
  },
  {
    id: 'eu-banco-14',
    titulo: 'Crecimiento logístico con capacidad límite',
    tipo: 'casuistica',
    enunciado:
      'Una reserva de capacidad $100$ ejemplares inicia con $P(0) = 10$ y crece según ' +
      '$P\' = 0.8P(1 - P/100)$. Estimar $P(2)$ con Euler y $h = 0.5$.',
    extraccion: {
      busqueda: 'Estimar la población en el año $t = 2$ bajo crecimiento logístico.',
      datos: [
        { simbolo: '$P$', valor: 'individuos', queEs: 'Tamaño de la población.' },
        { simbolo: '$P\'$', valor: '$0.8P(1 - P/100)$', queEs: 'Tasa logística con tope en $100$.' },
        { simbolo: '$P(0)$', valor: '$10$', queEs: 'Población inicial.' },
      ],
      formulacion: 'PVI no lineal $P\' = 0.8P(1 - P/100)$, $P(0) = 10$ en $[0, 2]$ con $h = 0.5$.',
    },
    planteamiento: 'Resolver $P\' = 0.8P(1 - P/100)$, $P(0) = 10$ en $[0, 2]$ con Euler y $h = 0.5$.',
    fTex: '0.8P(1 - P/100)',
    exactaTex: '\\frac{100}{1 + 9e^{-0.8t}}',
    variableSimbolo: 'P',
    pista: 'Calculá primero $P\'(0) = 0.8 \\cdot 10 \\cdot 0.9 = 7.2$.',
    interpretacion: 'Al inicio la curva logística es convexa, por lo que Euler queda por debajo mientras la población aún es baja.',
    algoritmo: 'Euler explícito en $4$ pasos de tamaño $0.5$.',
    criterio: 'En problemas no lineales, comparar contra la solución exacta muestra cuánto pesa el paso $h = 0.5$.',
    calculo: { funcion: '0.8*y*(1 - y/100)', t0: 0, y0: 10, h: 0.5, tFin: 2, exacta: '100/(1 + 9*exp(-0.8*t))' },
  },
  {
    id: 'eu-banco-15',
    titulo: 'Reacción química de segundo orden',
    tipo: 'casuistica',
    enunciado:
      'La concentración de un reactivo sigue la cinética $A\' = -0.5A^2$ con $A(0) = 2$ mol/L. ' +
      'Estimar $A(1)$ con Euler y paso $h = 0.25$ min.',
    extraccion: {
      busqueda: 'Estimar la concentración del reactivo tras $1$ minuto.',
      datos: [
        { simbolo: '$A$', valor: 'concentración en mol/L', queEs: 'Reactivo restante.' },
        { simbolo: '$A\'$', valor: '$-0.5A^2$', queEs: 'Rapidez de reacción de segundo orden.' },
        { simbolo: '$A(0)$', valor: '$2$ mol/L', queEs: 'Concentración inicial.' },
      ],
      formulacion: 'PVI $A\' = -0.5A^2$, $A(0) = 2$ en $[0, 1]$ con $h = 0.25$.',
    },
    planteamiento: 'Resolver $A\' = -0.5A^2$, $A(0) = 2$ en $[0, 1]$ con Euler y $h = 0.25$.',
    fTex: '-0.5A^2',
    exactaTex: '\\frac{2}{1 + t}',
    variableSimbolo: 'A',
    pista: 'En $t_0 = 0$, la pendiente inicial es $-0.5 \\cdot 2^2 = -2$.',
    interpretacion: 'Como la pendiente negativa se atenúa rápidamente al caer $A$, Euler sobreestima la caída y subestima $A(1)$.',
    algoritmo: 'Euler explícito en $4$ pasos de $0.25$ min.',
    criterio: 'La solución exacta es $2/(1 + t)$, que vale $1$ mol/L en $t = 1$.',
    calculo: { funcion: '-0.5*y^2', t0: 0, y0: 2, h: 0.25, tFin: 1, exacta: '2/(1 + t)' },
  },
  {
    id: 'eu-banco-16',
    titulo: 'Capitalización continua de un fondo',
    tipo: 'casuistica',
    enunciado:
      'Un fondo de inversión de $1000$ USD crece continuamente a tasa del $8\\,\\%$ anual según ' +
      '$M\' = 0.08M$. Estimar el monto a $t = 2$ años con Euler y $h = 0.5$ años.',
    extraccion: {
      busqueda: 'Estimar el saldo del fondo al cabo de $2$ años.',
      datos: [
        { simbolo: '$M$', valor: 'monto en USD', queEs: 'Capital acumulado.' },
        { simbolo: '$M\'$', valor: '$0.08M$', queEs: 'Tasa instantánea de rendimiento.' },
        { simbolo: '$M(0)$', valor: '$1000$ USD', queEs: 'Inversión inicial.' },
      ],
      formulacion: 'PVI $M\' = 0.08M$, $M(0) = 1000$ en $[0, 2]$ con $h = 0.5$.',
    },
    planteamiento: 'Resolver $M\' = 0.08M$, $M(0) = 1000$ en $[0, 2]$ con Euler y $h = 0.5$.',
    fTex: '0.08M',
    exactaTex: '1000e^{0.08t}',
    variableSimbolo: 'M',
    pista: 'Cada paso semestral aplica un factor $1 + 0.08 \\cdot 0.5 = 1.04$.',
    interpretacion: 'Euler equivale aquí a capitalización semestral al $4\\,\\%$, ligeramente menor que la capitalización continua.',
    algoritmo: 'Euler explícito con $4$ pasos de $0.5$ años.',
    criterio: 'Comparar $1000(1.04)^4$ frente a $1000e^{0.16}$.',
    calculo: { funcion: '0.08*y', t0: 0, y0: 1000, h: 0.5, tFin: 2, exacta: '1000*exp(0.08*t)' },
  },
  {
    id: 'eu-banco-17',
    titulo: 'Vaciado de depósito por ley de Torricelli',
    tipo: 'casuistica',
    enunciado:
      'La altura de agua en un depósito cilíndrico desciende según $H\' = -0.5\\sqrt{H}$ con $H(0) = 4$ m. ' +
      'Estimar $H(2)$ usando Euler con $h = 0.5$ min.',
    extraccion: {
      busqueda: 'Estimar la altura de agua tras $2$ minutos de drenaje.',
      datos: [
        { simbolo: '$H$', valor: 'altura en metros', queEs: 'Nivel del agua en el depósito.' },
        { simbolo: '$H\'$', valor: '$-0.5\\sqrt{H}$', queEs: 'Modelo no lineal de Torricelli.' },
        { simbolo: '$H(0)$', valor: '$4$ m', queEs: 'Nivel inicial.' },
      ],
      formulacion: 'PVI $H\' = -0.5\\sqrt{H}$, $H(0) = 4$ en $[0, 2]$ con $h = 0.5$.',
    },
    planteamiento: 'Resolver $H\' = -0.5\\sqrt{H}$, $H(0) = 4$ en $[0, 2]$ con Euler y $h = 0.5$.',
    fTex: '-0.5\\sqrt{H}',
    exactaTex: '(2 - 0.25t)^2',
    variableSimbolo: 'H',
    pista: 'En $t = 0$, $\\sqrt{4} = 2$, así que la pendiente inicial es $-1$.',
    interpretacion: 'Como la velocidad de descenso disminuye al bajar el nivel, Euler subestima el nivel restante.',
    algoritmo: 'Euler explícito en $4$ pasos de $0.5$ min.',
    criterio: 'La exacta es $(2 - 0.25t)^2$, que en $t = 2$ vale $2.25$ m.',
    calculo: { funcion: '-0.5*sqrt(y)', t0: 0, y0: 4, h: 0.5, tFin: 2, exacta: '(2 - 0.25*t)^2' },
  },
  {
    id: 'eu-banco-18',
    titulo: 'Respuesta térmica con oscilación ambiental',
    tipo: 'casuistica',
    enunciado:
      'La desviación térmica de un sensor sigue $T\' = -T + 2\\sin(t)$ con $T(0) = 1$. ' +
      'Estimar $T(1)$ mediante Euler explícito con $h = 0.25$ s.',
    extraccion: {
      busqueda: 'Estimar la desviación térmica del sensor en $t = 1$ s.',
      datos: [
        { simbolo: '$T$', valor: 'desviación térmica', queEs: 'Respuesta del sensor.' },
        { simbolo: '$T\'$', valor: '$-T + 2\\sin(t)$', queEs: 'Dinámica amortiguada con forzamiento senoidal.' },
        { simbolo: '$T(0)$', valor: '$1$', queEs: 'Estado inicial.' },
      ],
      formulacion: 'PVI $T\' = -T + 2\\sin(t)$, $T(0) = 1$ en $[0, 1]$ con $h = 0.25$.',
    },
    planteamiento: 'Resolver $T\' = -T + 2\\sin(t)$, $T(0) = 1$ en $[0, 1]$ con Euler y $h = 0.25$.',
    fTex: '-T + 2\\sin(t)',
    exactaTex: '2e^{-t} + \\sin(t) - \\cos(t)',
    variableSimbolo: 'T',
    pista: 'En el primer paso $\\sin(0) = 0$, por lo que $k_1 = -1$.',
    interpretacion: 'El término $2\\sin(t)$ introduce curvatura variable que Euler aproxima paso a paso.',
    algoritmo: 'Euler explícito con $4$ pasos de $0.25$ s.',
    criterio: 'Comparar contra $2e^{-1} + \\sin(1) - \\cos(1)$ para medir el error de Euler.',
    calculo: { funcion: '-y + 2*sin(t)', t0: 0, y0: 1, h: 0.25, tFin: 1, exacta: '2*exp(-t) + sin(t) - cos(t)' },
  },
];

/* ------------------------------------------------------------------ */
/* 18 casos curados de RK4 (7 numéricos + 11 casuística)              */
/* ------------------------------------------------------------------ */

const CASOS_RK4: CasoCuradoM5[] = [
  {
    id: 'rk-banco-1',
    titulo: 'Decaimiento exponencial con paso amplio',
    tipo: 'numerico',
    planteamiento: 'Resolver $y\' = -2y$ con $y(0) = 3$ en $[0, 1]$ usando RK4 y paso $h = 0.25$.',
    fTex: '-2y',
    exactaTex: '3e^{-2t}',
    pista: 'En el primer paso $k_1 = -6$, $k_2 = -2(3 - 0.125 \\cdot 6) = -4.5$.',
    interpretacion: 'Con solo $4$ pasos de $h = 0.25$, RK4 captura con alta precisión el decaimiento exponencial.',
    algoritmo: 'RK4 con ponderación $1$-$2$-$2$-$1$ en $4$ pasos.',
    criterio: 'Estabilidad holgada porque $|h\\lambda| = 0.5 \\ll 2.78$.',
    calculo: { funcion: '-2*y', t0: 0, y0: 3, h: 0.25, tFin: 1, exacta: '3*exp(-2*t)' },
  },
  {
    id: 'rk-banco-2',
    titulo: 'Crecimiento afín de cuarto orden',
    tipo: 'numerico',
    planteamiento: 'Estimar $y(0.8)$ para $y\' = 2y - 4$, $y(0) = 3$ mediante RK4 con $h = 0.2$.',
    fTex: '2y - 4',
    exactaTex: '2 + e^{2t}',
    pista: 'La primera pendiente es $k_1 = 2$, y $k_2$ se evalúa en $t_0 + 0.1$.',
    interpretacion: 'Aunque la exponencial crece rápidamente, las cuatro pendientes internas mantienen el error muy pequeño.',
    algoritmo: 'RK4 en $4$ pasos de tamaño $h = 0.2$ sobre $[0, 0.8]$.',
    criterio: 'Al dividir $h$ por $2$, el error global disminuye aproximadamente un factor de $16$.',
    calculo: { funcion: '2*y - 4', t0: 0, y0: 3, h: 0.2, tFin: 0.8, exacta: '2 + exp(2*t)' },
  },
  {
    id: 'rk-banco-3',
    titulo: 'Ecuación parabólica con paso grueso',
    tipo: 'numerico',
    planteamiento: 'Resolver $y\' = y - t^2 + 1$, $y(0) = 0.5$ en $[0, 2]$ con RK4 y $h = 0.5$.',
    fTex: 'y - t^2 + 1',
    exactaTex: '(t + 1)^2 - 0.5e^t',
    pista: 'Recordá evaluar $k_2$ y $k_3$ en $t_0 + 0.25$ y $k_4$ en $t_0 + 0.5$.',
    interpretacion: 'Incluso con $h = 0.5$, RK4 sigue la combinación de parábola y exponencial con mucha mayor exactitud que Euler.',
    algoritmo: 'RK4 en $4$ pasos sobre $[0, 2]$.',
    criterio: 'Error global $O(h^4)$ frente a la solución exacta $(t + 1)^2 - 0.5e^t$.',
    calculo: { funcion: 'y - t^2 + 1', t0: 0, y0: 0.5, h: 0.5, tFin: 2, exacta: '(t + 1)^2 - 0.5*exp(t)' },
  },
  {
    id: 'rk-banco-4',
    titulo: 'Curva gaussiana con RK4',
    tipo: 'numerico',
    planteamiento: 'Aproximar $y(1.5)$ para $y\' = -2ty$, $y(0) = 1$ usando RK4 y $h = 0.5$.',
    fTex: '-2ty',
    exactaTex: 'e^{-t^2}',
    pista: 'Aunque $k_1 = 0$ en $t = 0$, $k_2, k_3, k_4$ ya capturan la caída en el punto medio y final.',
    interpretacion: 'A diferencia de Euler, RK4 no se queda plano en el primer paso porque muestrea en $t = 0.25$ y $t = 0.5$.',
    algoritmo: 'RK4 en $3$ pasos de $h = 0.5$ sobre $[0, 1.5]$.',
    criterio: 'Excelente acuerdo con $e^{-2.25}$ usando apenas tres pasos.',
    calculo: { funcion: '-2*t*y', t0: 0, y0: 1, h: 0.5, tFin: 1.5, exacta: 'exp(-t^2)' },
  },
  {
    id: 'rk-banco-5',
    titulo: 'Pendiente oscilatoria multiplicativa',
    tipo: 'numerico',
    planteamiento: 'Resolver $y\' = y\\cos(t)$, $y(0) = 1$ en $[0, 1.5]$ con RK4 y $h = 0.5$.',
    fTex: 'y\\cos(t)',
    exactaTex: 'e^{\\sin(t)}',
    pista: 'Evaluá el coseno en radianes en $t = 0$, $0.25$ y $0.5$ durante el primer paso.',
    interpretacion: 'Las evaluaciones en el punto medio capturan el cambio de curvatura provocado por $\\cos(t)$.',
    algoritmo: 'RK4 en $3$ pasos de tamaño $h = 0.5$.',
    criterio: 'Cuatro evaluaciones por paso entregan precisión de orden $4$.',
    calculo: { funcion: 'y*cos(t)', t0: 0, y0: 1, h: 0.5, tFin: 1.5, exacta: 'exp(sin(t))' },
  },
  {
    id: 'rk-banco-6',
    titulo: 'Crecimiento algebraico de grado cinco',
    tipo: 'numerico',
    planteamiento: 'Aproximar $y(1)$ para $y\' = \\frac{5y}{1 + t}$, $y(0) = 1$ con RK4 y $h = 0.25$.',
    fTex: '\\frac{5y}{1 + t}',
    exactaTex: '(1 + t)^5',
    pista: 'En $t = 0$, $k_1 = 5$; luego el denominador $1 + t$ reduce la pendiente relativa.',
    interpretacion: 'Como la solución exacta es de grado $5$, supera el grado $4$ exacto de RK4 y deja un residuo cuantificable.',
    algoritmo: 'RK4 en $4$ pasos sobre $[0, 1]$.',
    criterio: 'Comparar contra $(1 + 1)^5 = 32$ permite observar el error de truncamiento de orden $O(h^4)$.',
    calculo: { funcion: '5*y/(1 + t)', t0: 0, y0: 1, h: 0.25, tFin: 1, exacta: '(1 + t)^5' },
  },
  {
    id: 'rk-banco-7',
    titulo: 'Ecuación no lineal sin exacta elemental',
    tipo: 'numerico',
    planteamiento: 'Estimar $y(1)$ para $y\' = \\cos(ty) + 0.2y$, $y(0) = 0.5$ mediante RK4 con $h = 0.25$.',
    fTex: '\\cos(ty) + 0.2y',
    pista: 'Sin solución cerrada, se valida refinando el paso a $h/2$ y comparando ambos resultados.',
    interpretacion: 'RK4 permite integrar con confianza modelos acoplados donde no existe antiderivada elemental.',
    algoritmo: 'RK4 en $4$ pasos de $h = 0.25$ en $[0, 1]$.',
    criterio: 'Si al pasar a $h = 0.125$ los primeros dígitos no cambian, el paso ya es suficientemente fino.',
    calculo: { funcion: 'cos(t*y) + 0.2*y', t0: 0, y0: 0.5, h: 0.25, tFin: 1 },
  },
  {
    id: 'rk-banco-8',
    titulo: 'Enfriamiento de un horno industrial',
    tipo: 'casuistica',
    enunciado:
      'Un horno se apaga a $100\\,^\\circ\\text{C}$ en una nave a $20\\,^\\circ\\text{C}$ y se enfría según ' +
      '$T\' = -0.25(T - 20)$. Estimar $T(4)$ con RK4 y paso $h = 1$ min.',
    extraccion: {
      busqueda: 'Estimar la temperatura del horno a los $4$ minutos con un paso amplio.',
      datos: [
        { simbolo: '$T$', valor: 'temperatura en $^\\circ\\text{C}$', queEs: 'Temperatura del horno.' },
        { simbolo: '$T\'$', valor: '$-0.25(T - 20)$', queEs: 'Enfriamiento newtoniano.' },
        { simbolo: '$T(0)$', valor: '$100\\,^\\circ\\text{C}$', queEs: 'Temperatura inicial.' },
      ],
      formulacion: 'PVI $T\' = -0.25(T - 20)$, $T(0) = 100$ en $[0, 4]$ con $h = 1$.',
    },
    planteamiento: 'Resolver $T\' = -0.25(T - 20)$, $T(0) = 100$ en $[0, 4]$ con RK4 y $h = 1$.',
    fTex: '-0.25(T - 20)',
    exactaTex: '20 + 80e^{-0.25t}',
    variableSimbolo: 'T',
    pista: 'Aunque $h = 1$ es grande para Euler, para RK4 $|h\\lambda| = 0.25$ sigue siendo muy preciso.',
    interpretacion: 'RK4 mantiene un error mínimo incluso tomando pasos de un minuto completo.',
    algoritmo: 'RK4 en $4$ pasos de $h = 1$ min.',
    criterio: 'Estabilidad y precisión de cuarto orden con $|h\\lambda| = 0.25 \\le 2.78$.',
    calculo: { funcion: '-0.25*(y - 20)', t0: 0, y0: 100, h: 1, tFin: 4, exacta: '20 + 80*exp(-0.25*t)' },
  },
  {
    id: 'rk-banco-9',
    titulo: 'Circuito RC con fuente de doce voltios',
    tipo: 'casuistica',
    enunciado:
      'Un capacitor parte de $v(0) = 0$ V y se carga según $v\' = 12 - 2v$. Estimar el voltaje en ' +
      '$t = 1$ s mediante RK4 con paso $h = 0.25$ s.',
    extraccion: {
      busqueda: 'Calcular el voltaje en el capacitor tras $1$ segundo.',
      datos: [
        { simbolo: '$v$', valor: 'voltaje en V', queEs: 'Voltaje en el capacitor.' },
        { simbolo: '$v\'$', valor: '$12 - 2v$', queEs: 'Ecuación del circuito RC.' },
        { simbolo: '$v(0)$', valor: '$0$ V', queEs: 'Descargado inicialmente.' },
      ],
      formulacion: 'PVI $v\' = 12 - 2v$, $v(0) = 0$ en $[0, 1]$ con $h = 0.25$.',
    },
    planteamiento: 'Resolver $v\' = 12 - 2v$, $v(0) = 0$ en $[0, 1]$ con RK4 y $h = 0.25$.',
    fTex: '12 - 2v',
    exactaTex: '6(1 - e^{-2t})',
    variableSimbolo: 'v',
    pista: 'El voltaje tiende a $6$ V; en el primer paso $k_1 = 12$.',
    interpretacion: 'Las pendientes corregidas siguen de cerca la curva exponencial hacia el equilibrio $v = 6$ V.',
    algoritmo: 'RK4 en $4$ pasos de $0.25$ s.',
    criterio: 'Comparar contra $6(1 - e^{-2})$ muestra el alto desempeño de RK4 con solo $4$ pasos.',
    calculo: { funcion: '12 - 2*y', t0: 0, y0: 0, h: 0.25, tFin: 1, exacta: '6*(1 - exp(-2*t))' },
  },
  {
    id: 'rk-banco-10',
    titulo: 'Propagación logística en cultivo celular',
    tipo: 'casuistica',
    enunciado:
      'Un cultivo celular inicia con $10$ unidades y sigue $P\' = 1.2P(1 - P/100)$. ' +
      'Estimar $P(2)$ con RK4 y paso $h = 0.5$ h.',
    extraccion: {
      busqueda: 'Estimar la densidad del cultivo a las $2$ horas.',
      datos: [
        { simbolo: '$P$', valor: 'unidades celulares', queEs: 'Población medida.' },
        { simbolo: '$P\'$', valor: '$1.2P(1 - P/100)$', queEs: 'Crecimiento logístico con tope $100$.' },
        { simbolo: '$P(0)$', valor: '$10$', queEs: 'Densidad inicial.' },
      ],
      formulacion: 'PVI $P\' = 1.2P(1 - P/100)$, $P(0) = 10$ en $[0, 2]$ con $h = 0.5$.',
    },
    planteamiento: 'Resolver $P\' = 1.2P(1 - P/100)$, $P(0) = 10$ en $[0, 2]$ con RK4 y $h = 0.5$.',
    fTex: '1.2P(1 - P/100)',
    exactaTex: '\\frac{100}{1 + 9e^{-1.2t}}',
    variableSimbolo: 'P',
    pista: 'En $t = 0$, $k_1 = 1.2 \\cdot 10 \\cdot 0.9 = 10.8$.',
    interpretacion: 'RK4 atraviesa el punto de inflexión de la curva logística sin perder precisión con pasos de $0.5$ h.',
    algoritmo: 'RK4 con $4$ pasos de $h = 0.5$ h.',
    criterio: 'Frente a Euler, RK4 reduce el error en varios órdenes de magnitud.',
    calculo: { funcion: '1.2*y*(1 - y/100)', t0: 0, y0: 10, h: 0.5, tFin: 2, exacta: '100/(1 + 9*exp(-1.2*t))' },
  },
  {
    id: 'rk-banco-11',
    titulo: 'Desintegración radiactiva de un isótopo',
    tipo: 'casuistica',
    enunciado:
      'Una muestra de $200$ mg de un isótopo decae según $N\' = -0.35N$. Estimar la masa restante ' +
      'a $t = 2$ días usando RK4 y paso $h = 0.5$ días.',
    extraccion: {
      busqueda: 'Calcular la masa restante del isótopo a los $2$ días.',
      datos: [
        { simbolo: '$N$', valor: 'masa en mg', queEs: 'Cantidad de isótopo activo.' },
        { simbolo: '$N\'$', valor: '$-0.35N$', queEs: 'Tasa de decaimiento radiactivo.' },
        { simbolo: '$N(0)$', valor: '$200$ mg', queEs: 'Masa inicial.' },
      ],
      formulacion: 'PVI $N\' = -0.35N$, $N(0) = 200$ en $[0, 2]$ con $h = 0.5$.',
    },
    planteamiento: 'Resolver $N\' = -0.35N$, $N(0) = 200$ en $[0, 2]$ con RK4 y $h = 0.5$.',
    fTex: '-0.35N',
    exactaTex: '200e^{-0.35t}',
    variableSimbolo: 'N',
    pista: 'En el primer paso $k_1 = -70$ y $k_2 = -0.35(200 + 0.25 \\cdot (-70))$.',
    interpretacion: 'El promedio ponderado 1-2-2-1 reproduce el decaimiento exponencial casi sin error visible.',
    algoritmo: 'RK4 en $4$ pasos de $0.5$ días.',
    criterio: 'Con $|h\\lambda| = 0.175$, RK4 alcanza precisión de miligramos sin afinar $h$.',
    calculo: { funcion: '-0.35*y', t0: 0, y0: 200, h: 0.5, tFin: 2, exacta: '200*exp(-0.35*t)' },
  },
  {
    id: 'rk-banco-12',
    titulo: 'Concentración en tanque de mezclado',
    tipo: 'casuistica',
    enunciado:
      'Un reactor con $5$ kg iniciales de soluto evoluciona según $S\' = 3 - 0.2S$. Estimar $S(4)$ ' +
      'con RK4 y paso $h = 1$ min.',
    extraccion: {
      busqueda: 'Determinar la cantidad de soluto en el tanque a los $4$ minutos.',
      datos: [
        { simbolo: '$S$', valor: 'masa en kg', queEs: 'Soluto disuelto.' },
        { simbolo: '$S\'$', valor: '$3 - 0.2S$', queEs: 'Balance neto en el reactor.' },
        { simbolo: '$S(0)$', valor: '$5$ kg', queEs: 'Masa inicial.' },
      ],
      formulacion: 'PVI $S\' = 3 - 0.2S$, $S(0) = 5$ en $[0, 4]$ con $h = 1$.',
    },
    planteamiento: 'Resolver $S\' = 3 - 0.2S$, $S(0) = 5$ en $[0, 4]$ con RK4 y $h = 1$.',
    fTex: '3 - 0.2S',
    exactaTex: '15 - 10e^{-0.2t}',
    variableSimbolo: 'S',
    pista: 'En $t = 0$, $k_1 = 3 - 0.2(5) = 2$ y $k_2$ se evalúa en $t = 0.5$.',
    interpretacion: 'Aunque el paso es $h = 1$, RK4 reproduce la aproximación hacia $15$ kg con error mínimo.',
    algoritmo: 'RK4 en $4$ pasos unitarios $h = 1$.',
    criterio: 'Orden $O(h^4)$ asegura alta fidelidad respecto de $15 - 10e^{-0.8}$.',
    calculo: { funcion: '3 - 0.2*y', t0: 0, y0: 5, h: 1, tFin: 4, exacta: '15 - 10*exp(-0.2*t)' },
  },
  {
    id: 'rk-banco-13',
    titulo: 'Velocidad terminal con fricción lineal',
    tipo: 'casuistica',
    enunciado:
      'Un paracaidista parte del reposo ($v(0) = 0$) bajo $v\' = 9.8 - 0.5v$. Estimar su velocidad ' +
      'a $t = 2$ s usando RK4 con $h = 0.5$ s.',
    extraccion: {
      busqueda: 'Estimar la velocidad a los $2$ segundos de caída.',
      datos: [
        { simbolo: '$v$', valor: 'velocidad en m/s', queEs: 'Rapidez vertical.' },
        { simbolo: '$v\'$', valor: '$9.8 - 0.5v$', queEs: 'Gravedad menos fricción lineal.' },
        { simbolo: '$v(0)$', valor: '$0$ m/s', queEs: 'Velocidad inicial nula.' },
      ],
      formulacion: 'PVI $v\' = 9.8 - 0.5v$, $v(0) = 0$ en $[0, 2]$ con $h = 0.5$.',
    },
    planteamiento: 'Resolver $v\' = 9.8 - 0.5v$, $v(0) = 0$ en $[0, 2]$ con RK4 y $h = 0.5$.',
    fTex: '9.8 - 0.5v',
    exactaTex: '19.6(1 - e^{-0.5t})',
    variableSimbolo: 'v',
    pista: 'En el primer paso $k_1 = 9.8$ y el punto medio temporal es $t = 0.25$ s.',
    interpretacion: 'RK4 sigue la transición hacia la velocidad límite $19.6$ m/s con gran exactitud.',
    algoritmo: 'RK4 en $4$ pasos de $0.5$ s.',
    criterio: 'Con $|h\\lambda| = 0.25$, el error relativo es despreciable.',
    calculo: { funcion: '9.8 - 0.5*y', t0: 0, y0: 0, h: 0.5, tFin: 2, exacta: '19.6*(1 - exp(-0.5*t))' },
  },
  {
    id: 'rk-banco-14',
    titulo: 'Cinética química de segundo orden',
    tipo: 'casuistica',
    enunciado:
      'En una reacción bimolecular, la concentración cumple $A\' = -0.25A^2$ con $A(0) = 4$ mol/L. ' +
      'Estimar $A(2)$ mediante RK4 y paso $h = 0.5$ min.',
    extraccion: {
      busqueda: 'Estimar la concentración remanente a los $2$ minutos.',
      datos: [
        { simbolo: '$A$', valor: 'concentración en mol/L', queEs: 'Reactivo disponible.' },
        { simbolo: '$A\'$', valor: '$-0.25A^2$', queEs: 'Tasa cuadrática de consumo.' },
        { simbolo: '$A(0)$', valor: '$4$ mol/L', queEs: 'Concentración inicial.' },
      ],
      formulacion: 'PVI $A\' = -0.25A^2$, $A(0) = 4$ en $[0, 2]$ con $h = 0.5$.',
    },
    planteamiento: 'Resolver $A\' = -0.25A^2$, $A(0) = 4$ en $[0, 2]$ con RK4 y $h = 0.5$.',
    fTex: '-0.25A^2',
    exactaTex: '\\frac{4}{1 + t}',
    variableSimbolo: 'A',
    pista: 'En $t = 0$, $k_1 = -0.25 \\cdot 16 = -4$; el valor exacto en $t = 2$ es $4/3$.',
    interpretacion: 'Aun con fuerte no linealidad inicial, RK4 se mantiene cerca de $4/(1 + t)$.',
    algoritmo: 'RK4 en $4$ pasos de $0.5$ min.',
    criterio: 'Comparar contra $4/3 \\approx 1.333333$ evidencia el beneficio del orden $4$.',
    calculo: { funcion: '-0.25*y^2', t0: 0, y0: 4, h: 0.5, tFin: 2, exacta: '4/(1 + t)' },
  },
  {
    id: 'rk-banco-15',
    titulo: 'Drenaje no lineal por orificio de Torricelli',
    tipo: 'casuistica',
    enunciado:
      'El nivel de un tanque desciende según $H\' = -0.5\\sqrt{H}$ con $H(0) = 9$ m. ' +
      'Estimar $H(2)$ con RK4 y paso $h = 0.5$ min.',
    extraccion: {
      busqueda: 'Estimar el nivel de agua tras $2$ minutos de vaciado.',
      datos: [
        { simbolo: '$H$', valor: 'altura en metros', queEs: 'Nivel del líquido.' },
        { simbolo: '$H\'$', valor: '$-0.5\\sqrt{H}$', queEs: 'Flujo proporcional a $\\sqrt{H}$.' },
        { simbolo: '$H(0)$', valor: '$9$ m', queEs: 'Altura inicial.' },
      ],
      formulacion: 'PVI $H\' = -0.5\\sqrt{H}$, $H(0) = 9$ en $[0, 2]$ con $h = 0.5$.',
    },
    planteamiento: 'Resolver $H\' = -0.5\\sqrt{H}$, $H(0) = 9$ en $[0, 2]$ con RK4 y $h = 0.5$.',
    fTex: '-0.5\\sqrt{H}',
    exactaTex: '(3 - 0.25t)^2',
    variableSimbolo: 'H',
    pista: 'En $t = 0$, $\\sqrt{9} = 3$, por lo que $k_1 = -1.5$.',
    interpretacion: 'Para una solución cuadrática en $t$, RK4 alcanza una exactitud sobresaliente en pocos pasos.',
    algoritmo: 'RK4 en $4$ pasos de $0.5$ min.',
    criterio: 'La solución exacta $(3 - 0.25t)^2$ vale $6.25$ m en $t = 2$.',
    calculo: { funcion: '-0.5*sqrt(y)', t0: 0, y0: 9, h: 0.5, tFin: 2, exacta: '(3 - 0.25*t)^2' },
  },
  {
    id: 'rk-banco-16',
    titulo: 'Ahorro con interés compuesto continuo',
    tipo: 'casuistica',
    enunciado:
      'Un capital de $500$ USD crece de forma continua al $12\\,\\%$ anual según $M\' = 0.12M$. ' +
      'Estimar $M(2)$ con RK4 y $h = 0.5$ años.',
    extraccion: {
      busqueda: 'Estimar el capital acumulado al cabo de $2$ años.',
      datos: [
        { simbolo: '$M$', valor: 'capital en USD', queEs: 'Valor del fondo.' },
        { simbolo: '$M\'$', valor: '$0.12M$', queEs: 'Rendimiento continuo del $12\\,\\%$.' },
        { simbolo: '$M(0)$', valor: '$500$ USD', queEs: 'Depósito inicial.' },
      ],
      formulacion: 'PVI $M\' = 0.12M$, $M(0) = 500$ en $[0, 2]$ con $h = 0.5$.',
    },
    planteamiento: 'Resolver $M\' = 0.12M$, $M(0) = 500$ en $[0, 2]$ con RK4 y $h = 0.5$.',
    fTex: '0.12M',
    exactaTex: '500e^{0.12t}',
    variableSimbolo: 'M',
    pista: 'La pendiente inicial vale $k_1 = 0.12 \\cdot 500 = 60$.',
    interpretacion: 'RK4 reproduce la capitalización continua hasta centavos con apenas cuatro pasos semestrales.',
    algoritmo: 'RK4 en $4$ pasos de $0.5$ años.',
    criterio: 'Comparar contra $500e^{0.24}$ muestra la ventaja de cuarto orden.',
    calculo: { funcion: '0.12*y', t0: 0, y0: 500, h: 0.5, tFin: 2, exacta: '500*exp(0.12*t)' },
  },
  {
    id: 'rk-banco-17',
    titulo: 'Oscilación amortiguada con forzamiento periódico',
    tipo: 'casuistica',
    enunciado:
      'La respuesta de un filtro eléctrico sigue $y\' = -y + \\sin(t) + \\cos(t)$ con $y(0) = 1$. ' +
      'Estimar $y(1)$ usando RK4 y paso $h = 0.25$ s.',
    extraccion: {
      busqueda: 'Estimar la salida del filtro en $t = 1$ s.',
      datos: [
        { simbolo: '$y$', valor: 'señal de salida', queEs: 'Voltaje normalizado del filtro.' },
        { simbolo: '$y\'$', valor: '$-y + \\sin(t) + \\cos(t)$', queEs: 'Dinámica amortiguada forzada.' },
        { simbolo: '$y(0)$', valor: '$1$', queEs: 'Condición inicial.' },
      ],
      formulacion: 'PVI $y\' = -y + \\sin(t) + \\cos(t)$, $y(0) = 1$ en $[0, 1]$ con $h = 0.25$.',
    },
    planteamiento: 'Resolver $y\' = -y + \\sin(t) + \\cos(t)$, $y(0) = 1$ en $[0, 1]$ con RK4 y $h = 0.25$.',
    fTex: '-y + \\sin(t) + \\cos(t)',
    exactaTex: '\\sin(t) + e^{-t}',
    pista: 'En $t = 0$, $\\sin(0) = 0$ y $\\cos(0) = 1$, por lo que $k_1 = 0$.',
    interpretacion: 'Aunque $k_1 = 0$ al inicio, las pendientes intermedias $k_2, k_3, k_4$ capturan el crecimiento de $\\sin(t)$.',
    algoritmo: 'RK4 en $4$ pasos de $0.25$ s.',
    criterio: 'La solución exacta en $t = 1$ es $\\sin(1) + e^{-1}$.',
    calculo: { funcion: '-y + sin(t) + cos(t)', t0: 0, y0: 1, h: 0.25, tFin: 1, exacta: 'sin(t) + exp(-t)' },
  },
  {
    id: 'rk-banco-18',
    titulo: 'Dinámica poblacional con cosecha estacional',
    tipo: 'casuistica',
    enunciado:
      'Una población de peces sigue $P\' = 0.5P(1 - P/50) - 2\\sin(t)$ con $P(0) = 20$ toneladas. ' +
      'Estimar $P(2)$ con RK4 y paso $h = 0.5$ años.',
    extraccion: {
      busqueda: 'Estimar la biomasa al cabo de $2$ años bajo cosecha variable.',
      datos: [
        { simbolo: '$P$', valor: 'biomasa en toneladas', queEs: 'Cantidad de peces.' },
        { simbolo: '$P\'$', valor: '$0.5P(1 - P/50) - 2\\sin(t)$', queEs: 'Crecimiento logístico menos cosecha estacional.' },
        { simbolo: '$P(0)$', valor: '$20$ t', queEs: 'Biomasa inicial.' },
      ],
      formulacion: 'PVI $P\' = 0.5P(1 - P/50) - 2\\sin(t)$, $P(0) = 20$ en $[0, 2]$ con $h = 0.5$.',
    },
    planteamiento: 'Resolver $P\' = 0.5P(1 - P/50) - 2\\sin(t)$, $P(0) = 20$ en $[0, 2]$ con RK4 y $h = 0.5$.',
    fTex: '0.5P(1 - P/50) - 2\\sin(t)',
    variableSimbolo: 'P',
    pista: 'Sin solución cerrada elemental, evaluá con cuidado las cuatro pendientes por paso.',
    interpretacion: 'La cosecha $-2\\sin(t)$ modula el crecimiento logístico y exige integrar numéricamente.',
    algoritmo: 'RK4 en $4$ pasos de $0.5$ años.',
    criterio: 'Para validar la precisión en ausencia de fórmula exacta, se compara contra el paso $h/2 = 0.25$.',
    calculo: { funcion: '0.5*y*(1 - y/50) - 2*sin(t)', t0: 0, y0: 20, h: 0.5, tFin: 2 },
  },
];

/* ------------------------------------------------------------------ */
/* API pública                                                        */
/* ------------------------------------------------------------------ */

/**
 * Construye el banco completo de 24 ejercicios (12 numéricos + 12 de
 * casuística) para Euler o RK4 a partir de los 6 ejercicios base.
 * No muta `base` ni sus elementos.
 */
export function crearBancoModulo5(
  base: readonly EjercicioModulo5[],
  metodo: MetodoModulo5Banco,
): EjercicioModulo5[] {
  const generarPreguntas =
    metodo === 'euler'
      ? (datos: DatosModulo5) => preguntasEuler(datos, ejecutarEuler(datos))
      : (datos: DatosModulo5) => preguntasRk4(datos, ejecutarRk4(datos));

  const enriquecidos: EjercicioModulo5[] = base.map((ej) => ({
    ...ej,
    parametros: ej.parametros.map((p) => ({ ...p })),
    pasos: [...ej.pasos],
    calculo: { ...ej.calculo },
    cuestionario: [
      ...(ej.cuestionario ?? []).map((q) => ({
        ...q,
        opciones: q.opciones.map((o) => ({ ...o })),
      })),
      ...generarPreguntas(ej.calculo),
    ],
  }));

  const nuevos =
    metodo === 'euler'
      ? CASOS_EULER.map(construirEjercicioEuler)
      : CASOS_RK4.map(construirEjercicioRk4);

  return [...enriquecidos, ...nuevos];
}
