/**
 * Utilidades puras para las gráficas SVG interactivas del Módulo 5 (EDO).
 * Calculan escalas, curvas exactas, poligonales, campos de direcciones y
 * segmentos de pendiente sin depender de `<canvas>`.
 */

export interface ViewEdo {
  readonly ancho: number;
  readonly alto: number;
  readonly izq: number;
  readonly der: number;
  readonly arriba: number;
  readonly abajo: number;
}

export const VIEW_EDO: ViewEdo = {
  ancho: 600,
  alto: 300,
  izq: 54,
  der: 572,
  arriba: 20,
  abajo: 256,
};

export interface EscalaEdoSvg {
  tmin: number;
  tmax: number;
  ymin: number;
  ymax: number;
  pt: (t: number) => number;
  py: (y: number) => number;
  marcasT: number[];
  marcasY: number[];
}

export interface PuntoEdo {
  t: number;
  y: number;
}

export interface SegmentoSvg {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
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
  return salida;
}

/**
 * Construye una escala cartesiana segura a partir del intervalo [tMin, tMax]
 * y todos los valores Y visibles (exactos + aproximados), acotando extremos
 * muy grandes para evitar coordenadas `NaN` o infinitas.
 */
export function escalaEdoSvg(
  tMin: number,
  tMax: number,
  valoresY: readonly number[],
  vista: ViewEdo = VIEW_EDO,
): EscalaEdoSvg {
  const tmin = Number.isFinite(tMin) ? tMin : 0;
  const tmax = Number.isFinite(tMax) && tMax > tmin ? tMax : tmin + 1;

  const finitos = valoresY.filter((v) => Number.isFinite(v) && Math.abs(v) < 1e6);
  let ymin = finitos.length ? Math.min(...finitos) : -1;
  let ymax = finitos.length ? Math.max(...finitos) : 1;

  if (Math.abs(ymax - ymin) < 1e-6) {
    ymin -= 1;
    ymax += 1;
  } else {
    const margen = (ymax - ymin) * 0.12;
    ymin -= margen;
    ymax += margen;
  }

  // Asegura que el eje t (y = 0) sea visible si está cerca del rango
  if (ymin > 0 && ymin < (ymax - ymin) * 0.4) ymin = 0;
  if (ymax < 0 && -ymax < (ymax - ymin) * 0.4) ymax = 0;

  const anchoPlot = vista.der - vista.izq;
  const altoPlot = vista.abajo - vista.arriba;

  const pt = (t: number): number => {
    const seguro = Number.isFinite(t) ? t : tmin;
    return vista.izq + ((seguro - tmin) / (tmax - tmin)) * anchoPlot;
  };

  const py = (y: number): number => {
    const seguro = Number.isFinite(y) ? Math.max(ymin - (ymax - ymin), Math.min(ymax + (ymax - ymin), y)) : ymin;
    return vista.abajo - ((seguro - ymin) / (ymax - ymin)) * altoPlot;
  };

  return {
    tmin,
    tmax,
    ymin,
    ymax,
    pt,
    py,
    marcasT: marcasRedondas(tmin, tmax, 5),
    marcasY: marcasRedondas(ymin, ymax, 5),
  };
}

/** Genera el `d` SVG de la curva exacta `y(t)`. */
export function curvaExactaPath(
  exacta: (t: number) => number,
  escala: EscalaEdoSvg,
  muestras = 120,
): string {
  const partes: string[] = [];
  for (let i = 0; i <= muestras; i++) {
    const t = escala.tmin + ((escala.tmax - escala.tmin) * i) / muestras;
    const y = exacta(t);
    if (!Number.isFinite(y)) continue;
    const cmd = partes.length === 0 ? 'M' : 'L';
    partes.push(`${cmd}${escala.pt(t).toFixed(2)},${escala.py(y).toFixed(2)}`);
  }
  return partes.join(' ');
}

/** Genera el `d` SVG de una poligonal que une puntos `(t, y)`. */
export function poligonalPath(puntos: readonly PuntoEdo[], escala: EscalaEdoSvg): string {
  return puntos
    .filter((p) => Number.isFinite(p.t) && Number.isFinite(p.y))
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${escala.pt(p.t).toFixed(2)},${escala.py(p.y).toFixed(2)}`)
    .join(' ');
}

/**
 * Construye una grilla de segmentos cortos orientados según la pendiente
 * real en coordenadas de pantalla del campo de direcciones `y' = f(t, y)`.
 */
export function campoDireccionesSvg(
  f: (t: number, y: number) => number,
  escala: EscalaEdoSvg,
  cols = 13,
  filas = 8,
  vista: ViewEdo = VIEW_EDO,
): SegmentoSvg[] {
  const sx = (vista.der - vista.izq) / (escala.tmax - escala.tmin);
  const sy = (vista.abajo - vista.arriba) / (escala.ymax - escala.ymin);
  const semilongitud = 8.5;
  const segmentos: SegmentoSvg[] = [];

  for (let c = 0; c < cols; c++) {
    const t = escala.tmin + ((c + 0.5) / cols) * (escala.tmax - escala.tmin);
    for (let r = 0; r < filas; r++) {
      const y = escala.ymin + ((r + 0.5) / filas) * (escala.ymax - escala.ymin);
      const m = f(t, y);
      if (!Number.isFinite(m)) continue;

      const cx = escala.pt(t);
      const cy = escala.py(y);
      // En pantalla y crece hacia abajo, por eso dy_px = -m * sy
      const dx = sx;
      const dy = -m * sy;
      const norm = Math.hypot(dx, dy) || 1;
      const ux = (dx / norm) * semilongitud;
      const uy = (dy / norm) * semilongitud;

      segmentos.push({
        x1: Number((cx - ux).toFixed(2)),
        y1: Number((cy - uy).toFixed(2)),
        x2: Number((cx + ux).toFixed(2)),
        y2: Number((cy + uy).toFixed(2)),
      });
    }
  }
  return segmentos;
}

/**
 * Construye un segmento centrado en `(t, y)` con la pendiente `m = dy/dt`
 * en píxeles, útil para representar las pendientes `k₁..k₄` o la tangente.
 */
export function segmentoPendienteSvg(
  t: number,
  y: number,
  pendiente: number,
  semilongitudPx: number,
  escala: EscalaEdoSvg,
  vista: ViewEdo = VIEW_EDO,
): SegmentoSvg {
  const sx = (vista.der - vista.izq) / (escala.tmax - escala.tmin);
  const sy = (vista.abajo - vista.arriba) / (escala.ymax - escala.ymin);
  const cx = escala.pt(t);
  const cy = escala.py(y);
  const dx = sx;
  const dy = -(Number.isFinite(pendiente) ? pendiente : 0) * sy;
  const norm = Math.hypot(dx, dy) || 1;
  const ux = (dx / norm) * semilongitudPx;
  const uy = (dy / norm) * semilongitudPx;

  return {
    x1: Number((cx - ux).toFixed(2)),
    y1: Number((cy - uy).toFixed(2)),
    x2: Number((cx + ux).toFixed(2)),
    y2: Number((cy + uy).toFixed(2)),
  };
}

/** Formatea números finitos para expresiones KaTeX sin `NaN` ni `-0`. */
export function texNum(v: number, decimales = 5): string {
  if (!Number.isFinite(v)) return String.raw`\text{—}`;
  const redondeado = Number(v.toFixed(decimales));
  if (Object.is(redondeado, -0) || Math.abs(redondeado) < 1e-12) return '0';
  return String(redondeado);
}

/** Formatea números en texto español o tabla con signo menos tipográfico. */
export function fmtEdo(v: number | string | undefined, decimales = 5): string {
  if (v === undefined || v === '') return '—';
  const num = Number(v);
  if (!Number.isFinite(num)) return '—';
  const redondeado = Number(num.toFixed(decimales));
  const limpio = Object.is(redondeado, -0) || Math.abs(redondeado) < 1e-12 ? 0 : redondeado;
  return String(limpio).replace('-', '−');
}
