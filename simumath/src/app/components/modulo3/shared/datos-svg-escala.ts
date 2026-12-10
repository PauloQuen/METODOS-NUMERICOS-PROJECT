import type { Punto } from '../modelos/modulo3.model';

/**
 * Utilidades puras para las gráficas SVG y fórmulas KaTeX del Módulo 3
 * (Interpolación de Lagrange y Ajuste por Mínimos Cuadrados).
 */

export interface ViewM3 {
  readonly ancho: number;
  readonly alto: number;
  readonly izq: number;
  readonly der: number;
  readonly arriba: number;
  readonly abajo: number;
}

export const VIEW_M3: ViewM3 = {
  ancho: 600,
  alto: 300,
  izq: 54,
  der: 572,
  arriba: 20,
  abajo: 256,
};

export interface EscalaDatosSvg {
  xmin: number;
  xmax: number;
  ymin: number;
  ymax: number;
  px: (x: number) => number;
  py: (y: number) => number;
  marcasX: number[];
  marcasY: number[];
}

function marcasRedondas(min: number, max: number, objetivo = 5): number[] {
  const span = max - min;
  if (!Number.isFinite(span) || span <= 0) return [min];
  const base = 10 ** Math.floor(Math.log10(span / objetivo));
  const paso = ([1, 2, 5, 10].find((m) => m * base >= span / objetivo) ?? 10) * base;
  const inicio = Math.ceil(min / paso) * paso;
  const salida: number[] = [];
  for (let i = 0; i < 30; i++) {
    const val = inicio + i * paso;
    if (val > max + paso * 1e-6) break;
    salida.push(Math.abs(val) < paso * 1e-9 ? 0 : Number(val.toPrecision(10)));
  }
  return salida.length > 0 ? salida : [min, max];
}

/**
 * Construye una escala cartesiana segura para los puntos de la tabla, el valor
 * evaluado y los muestreos de la curva o recta.
 */
export function escalaDatosSvg(
  xMin: number,
  xMax: number,
  valoresY: readonly number[],
  vista: ViewM3 = VIEW_M3,
): EscalaDatosSvg {
  const xmin = Number.isFinite(xMin) ? xMin : 0;
  const xmax = Number.isFinite(xMax) && xMax > xmin ? xMax : xmin + 1;

  const finitos = valoresY.filter((v) => Number.isFinite(v) && Math.abs(v) < 1e7);
  let ymin = finitos.length ? Math.min(...finitos) : -1;
  let ymax = finitos.length ? Math.max(...finitos) : 1;

  if (Math.abs(ymax - ymin) < 1e-9) {
    ymin -= 1;
    ymax += 1;
  } else {
    const pad = (ymax - ymin) * 0.14;
    ymin -= pad;
    ymax += pad;
  }

  const dx = xmax - xmin || 1;
  const dy = ymax - ymin || 1;
  const ancho = vista.der - vista.izq;
  const alto = vista.abajo - vista.arriba;

  return {
    xmin,
    xmax,
    ymin,
    ymax,
    px: (x: number) =>
      Number.isFinite(x) ? vista.izq + ((x - xmin) / dx) * ancho : vista.izq,
    py: (y: number) =>
      Number.isFinite(y) ? vista.abajo - ((y - ymin) / dy) * alto : vista.abajo,
    marcasX: marcasRedondas(xmin, xmax, 6),
    marcasY: marcasRedondas(ymin, ymax, 5),
  };
}

/**
 * Muestrea una función continua f(x) y genera un atributo `d` SVG limpio,
 * cortando tramos fuera de un rango vertical seguro.
 */
export function curvaFuncionPath(
  fn: (x: number) => number,
  xMin: number,
  xMax: number,
  escala: EscalaDatosSvg,
  pasos = 180,
): string {
  if (!Number.isFinite(xMin) || !Number.isFinite(xMax) || xMax <= xMin) return '';
  const margenY = (escala.ymax - escala.ymin) * 0.65;
  const yBajo = escala.ymin - margenY;
  const yAlto = escala.ymax + margenY;

  const fragmentos: string[] = [];
  let trazando = false;

  for (let i = 0; i <= pasos; i++) {
    const x = xMin + ((xMax - xMin) * i) / pasos;
    let y: number;
    try {
      y = fn(x);
    } catch {
      trazando = false;
      continue;
    }

    if (!Number.isFinite(y) || y < yBajo || y > yAlto) {
      trazando = false;
      continue;
    }

    const px = escala.px(x);
    const py = escala.py(y);
    if (!Number.isFinite(px) || !Number.isFinite(py)) {
      trazando = false;
      continue;
    }

    fragmentos.push(`${trazando ? 'L' : 'M'}${px.toFixed(1)},${py.toFixed(1)}`);
    trazando = true;
  }

  return fragmentos.join(' ');
}

/** Formatea un número legible con signo menos tipográfico (`−`) para etiquetas visuales. */
export function fmtM3(v: number | undefined, decimales = 4): string {
  if (v === undefined || !Number.isFinite(v)) return '—';
  if (Math.abs(v) < 1e-12) return '0';
  if (Math.abs(v) >= 1e6 || (Math.abs(v) > 0 && Math.abs(v) < 1e-4)) {
    return v.toExponential(Math.min(3, decimales)).replace('-', '−');
  }
  const texto = Number(v.toFixed(decimales)).toString();
  return texto === '-0' ? '0' : texto.replace('-', '−');
}

/** Formatea un número en TeX para KaTeX (sin signo menos Unicode). */
export function texNumM3(v: number | undefined, decimales = 4): string {
  if (v === undefined || !Number.isFinite(v)) return String.raw`\text{—}`;
  if (Math.abs(v) < 1e-12) return '0';
  if (Math.abs(v) >= 1e6 || (Math.abs(v) > 0 && Math.abs(v) < 1e-4)) {
    const [m, exp] = v.toExponential(Math.min(3, decimales)).split('e');
    return `${m}\\times 10^{${Number(exp)}}`;
  }
  const texto = Number(v.toFixed(decimales)).toString();
  return texto === '-0' ? '0' : texto;
}

/** Formatea coeficientes polinomiales (mayor a menor grado) como expresión LaTeX `P(x) = ...`. */
export function polinomioATex(coeficientes: readonly number[] | undefined): string {
  if (!coeficientes || coeficientes.length === 0) return String.raw`P(x) = 0`;
  const grado = coeficientes.length - 1;
  const partes: string[] = [];

  coeficientes.forEach((c, idx) => {
    const pot = grado - idx;
    if (!Number.isFinite(c) || Math.abs(c) < 1e-12) return;
    const absC = Math.abs(c);
    const mag = texNumM3(absC, 4);
    const signo = c < 0 ? (partes.length > 0 ? ' - ' : '-') : partes.length > 0 ? ' + ' : '';

    let termino: string;
    if (pot === 0) {
      termino = mag;
    } else if (pot === 1) {
      termino = `${mag === '1' ? '' : `${mag}\\,`}x`;
    } else {
      termino = `${mag === '1' ? '' : `${mag}\\,`}x^{${pot}}`;
    }
    partes.push(`${signo}${termino}`);
  });

  if (partes.length === 0) return String.raw`P(x) = 0`;
  return `P(x) = ${partes.join('')}`;
}

/** Formatea la recta de mínimos cuadrados `ŷ = a₀ + a₁ x` en LaTeX. */
export function rectaATex(a0: number, a1: number): string {
  const signo = a1 < 0 ? '-' : '+';
  return String.raw`\hat{y} = ${texNumM3(a0, 4)} ${signo} ${texNumM3(Math.abs(a1), 4)}\,x`;
}

/** Construye la fórmula simbólica LaTeX de la base `L_i(x)` con fracciones reales. */
export function baseLagrangeTex(puntos: readonly Punto[], i: number): string {
  if (puntos.length < 2 || i < 0 || i >= puntos.length) return String.raw`L_i(x)`;
  const xi = texNumM3(puntos[i].x, 4);

  if (puntos.length > 7) {
    return String.raw`L_{${i}}(x) = \prod_{\substack{j=0 \\ j\ne ${i}}}^{${puntos.length - 1}} \frac{x - x_j}{${xi} - x_j}`;
  }

  const factores: string[] = [];
  for (let j = 0; j < puntos.length; j++) {
    if (j === i) continue;
    const xj = puntos[j].x;
    const num = xj === 0 ? 'x' : xj > 0 ? `x - ${texNumM3(xj, 4)}` : `x + ${texNumM3(Math.abs(xj), 4)}`;
    const den = xj >= 0 ? `${xi} - ${texNumM3(xj, 4)}` : `${xi} + ${texNumM3(Math.abs(xj), 4)}`;
    factores.push(String.raw`\frac{${num}}{${den}}`);
  }

  return `L_{${i}}(x) = ${factores.join(String.raw` \cdot `)}`;
}

/** Construye la evaluación numérica LaTeX de `L_i(x*)` con fracciones reales y su valor final. */
export function baseLagrangeNumericaTex(
  puntos: readonly Punto[],
  i: number,
  xEval: number,
  liValor: number,
): string {
  if (puntos.length < 2 || i < 0 || i >= puntos.length) return '';
  const xStr = texNumM3(xEval, 4);
  const xiStr = texNumM3(puntos[i].x, 4);

  if (puntos.length > 6) {
    return String.raw`L_{${i}}(${xStr}) = \prod_{j \ne ${i}} \frac{${xStr} - x_j}{${xiStr} - x_j} = ${texNumM3(liValor, 5)}`;
  }

  const factores: string[] = [];
  for (let j = 0; j < puntos.length; j++) {
    if (j === i) continue;
    const xj = puntos[j].x;
    const num =
      xj === 0
        ? xStr
        : xj > 0
          ? `${xStr} - ${texNumM3(xj, 4)}`
          : `${xStr} + ${texNumM3(Math.abs(xj), 4)}`;
    const den = xj >= 0 ? `${xiStr} - ${texNumM3(xj, 4)}` : `${xiStr} + ${texNumM3(Math.abs(xj), 4)}`;
    factores.push(String.raw`\frac{${num}}{${den}}`);
  }

  return `L_{${i}}(${xStr}) = ${factores.join(String.raw` \cdot `)} = ${texNumM3(liValor, 5)}`;
}
