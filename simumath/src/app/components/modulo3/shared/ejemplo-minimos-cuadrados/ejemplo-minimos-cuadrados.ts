import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { MathFormula } from '../../../../shared/math/math';
import { MathTexto } from '../../../../shared/math/math-texto';
import type { EjemploModulo3, Punto } from '../../modelos/modulo3.model';
import {
  minimosCuadrados,
  type ResultadoMinimosCuadrados,
} from '../../tipos/ajuste/minimos-cuadrados/minimos-cuadrados.algoritmo';
import {
  VIEW_M3,
  curvaFuncionPath,
  escalaDatosSvg,
  fmtM3,
  rectaATex,
  texNumM3,
  type EscalaDatosSvg,
} from '../datos-svg-escala';

export interface FilaPasoMc {
  readonly esTotales: boolean;
  readonly i: number | string;
  readonly xi: number;
  readonly yi: number;
  readonly x2: number;
  readonly xy: number;
  readonly yhat?: number;
  readonly residuo?: number;
}

export interface PuntoMcSvg {
  readonly i: number;
  readonly x: number;
  readonly y: number;
  readonly yhat: number;
  readonly residuo: number;
  readonly cx: number;
  readonly cy: number;
  readonly cyHat: number;
  readonly cuadradoX: number;
  readonly cuadradoY: number;
  readonly cuadradoLado: number;
}

export interface BarraResiduoSvg {
  readonly i: number;
  readonly residuo: number;
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
  readonly labelX: number;
  readonly positivo: boolean;
}

export interface ModeloGraficaMc {
  readonly resultado: ResultadoMinimosCuadrados;
  readonly escala: EscalaDatosSvg;
  readonly pathRecta: string;
  readonly puntosSvg: readonly PuntoMcSvg[];
  readonly centroidePx: { readonly x: number; readonly y: number };
  readonly prediccionPx: { readonly x: number; readonly y: number } | null;
  readonly ejeCeroX: number | null;
  readonly ejeCeroY: number | null;
  readonly barrasResiduo: readonly BarraResiduoSvg[];
  readonly maxAbsResiduo: number;
  readonly escalaResiduoMax: number;
  readonly filasDatos: readonly FilaPasoMc[];
  readonly filaTotales: FilaPasoMc;
}

export const VISTA_RESIDUOS_MC = {
  ancho: 600,
  alto: 135,
  izq: 54,
  der: 576,
  arriba: 18,
  abajo: 112,
  yCero: 65,
  maxAltura: 47,
} as const;

function parTex(v: number, decimales = 4): string {
  const t = texNumM3(v, decimales);
  return v < 0 ? `(${t})` : t;
}

/**
 * Construye toda la geometría SVG (recta, residuos, cuadrados rᵢ², centroide,
 * predicción y barras de residuos) garantizando coordenadas finitas.
 */
export function construirGraficaMinimosCuadrados(
  puntos: readonly Punto[],
  evaluarEn?: number,
): ModeloGraficaMc {
  const resultado = minimosCuadrados({ puntos, evaluarEn });
  const xs = puntos.map((p) => p.x);
  if (evaluarEn !== undefined && Number.isFinite(evaluarEn)) {
    xs.push(evaluarEn);
  }

  const rawMin = xs.length ? Math.min(...xs) : 0;
  const rawMax = xs.length ? Math.max(...xs) : 1;
  const spanX = rawMax - rawMin || 1;
  const padX = spanX * 0.08;
  const xMinGraf = rawMin - padX;
  const xMaxGraf = rawMax + padX;

  const valoresY: number[] = [];
  for (const p of puntos) {
    valoresY.push(p.y, resultado.a0 + resultado.a1 * p.x);
  }
  valoresY.push(
    resultado.a0 + resultado.a1 * xMinGraf,
    resultado.a0 + resultado.a1 * xMaxGraf,
    resultado.mediaY,
  );
  if (resultado.prediccion !== undefined && Number.isFinite(resultado.prediccion)) {
    valoresY.push(resultado.prediccion);
  }

  const escala = escalaDatosSvg(xMinGraf, xMaxGraf, valoresY, VIEW_M3);
  const pathRecta = resultado.mensaje
    ? ''
    : curvaFuncionPath((x) => resultado.a0 + resultado.a1 * x, xMinGraf, xMaxGraf, escala, 80);

  const puntosSvg: PuntoMcSvg[] = puntos.map((p, idx) => {
    const yhat = resultado.a0 + resultado.a1 * p.x;
    const residuo = p.y - yhat;
    const cx = escala.px(p.x);
    const cy = escala.py(p.y);
    const cyHat = escala.py(yhat);
    const lado = Math.max(0, Math.abs(cy - cyHat));
    const cuadradoY = Math.min(cy, cyHat);
    const cabeDerecha = cx + lado <= VIEW_M3.der;
    const cabeIzquierda = cx - lado >= VIEW_M3.izq;
    const cuadradoX = cabeDerecha
      ? cx
      : cabeIzquierda
        ? cx - lado
        : VIEW_M3.der - cx >= cx - VIEW_M3.izq
          ? cx
          : cx - lado;

    return {
      i: idx + 1,
      x: p.x,
      y: p.y,
      yhat,
      residuo,
      cx,
      cy,
      cyHat,
      cuadradoX,
      cuadradoY,
      cuadradoLado: lado,
    };
  });

  const centroidePx = {
    x: escala.px(resultado.mediaX),
    y: escala.py(resultado.mediaY),
  };

  const prediccionPx =
    resultado.evaluadoEn !== undefined &&
    resultado.prediccion !== undefined &&
    Number.isFinite(resultado.evaluadoEn) &&
    Number.isFinite(resultado.prediccion)
      ? {
          x: escala.px(resultado.evaluadoEn),
          y: escala.py(resultado.prediccion),
        }
      : null;

  const ejeCeroX = escala.xmin <= 0 && escala.xmax >= 0 ? escala.px(0) : null;
  const ejeCeroY = escala.ymin <= 0 && escala.ymax >= 0 ? escala.py(0) : null;

  const maxAbsResiduo = puntosSvg.reduce(
    (max, pt) => Math.max(max, Math.abs(pt.residuo)),
    0,
  );
  const escalaResiduoMax = maxAbsResiduo > 1e-12 ? maxAbsResiduo : 1;
  const n = Math.max(1, puntosSvg.length);
  const slot = (VISTA_RESIDUOS_MC.der - VISTA_RESIDUOS_MC.izq) / n;
  const ancho = Math.max(8, Math.min(52, slot * 0.56));

  const barrasResiduo: BarraResiduoSvg[] = puntosSvg.map((pt, idx) => {
    const labelX = VISTA_RESIDUOS_MC.izq + slot * (idx + 0.5);
    const alto = Math.max(0, (Math.abs(pt.residuo) / escalaResiduoMax) * VISTA_RESIDUOS_MC.maxAltura);
    const positivo = pt.residuo >= 0;
    return {
      i: pt.i,
      residuo: pt.residuo,
      x: labelX - ancho / 2,
      y: positivo ? VISTA_RESIDUOS_MC.yCero - alto : VISTA_RESIDUOS_MC.yCero,
      ancho,
      alto,
      labelX,
      positivo,
    };
  });

  const filasDatos: FilaPasoMc[] = puntosSvg.map((pt) => ({
    esTotales: false,
    i: pt.i,
    xi: pt.x,
    yi: pt.y,
    x2: pt.x * pt.x,
    xy: pt.x * pt.y,
    yhat: pt.yhat,
    residuo: pt.residuo,
  }));

  const filaTotales: FilaPasoMc = {
    esTotales: true,
    i: 'Σ',
    xi: resultado.sumX,
    yi: resultado.sumY,
    x2: resultado.sumX2,
    xy: resultado.sumXY,
  };

  return {
    resultado,
    escala,
    pathRecta,
    puntosSvg,
    centroidePx,
    prediccionPx,
    ejeCeroX,
    ejeCeroY,
    barrasResiduo,
    maxAbsResiduo,
    escalaResiduoMax,
    filasDatos,
    filaTotales,
  };
}

/** Fórmula KaTeX para la vista general (paso 0). */
export function formulaVistaGeneralMcTex(r: ResultadoMinimosCuadrados): string {
  const recta = rectaATex(r.a0, r.a1);
  if (r.evaluadoEn !== undefined && r.prediccion !== undefined) {
    return String.raw`${recta}, \qquad \hat{y}(${texNumM3(r.evaluadoEn, 4)}) = ${texNumM3(r.prediccion, 4)}, \qquad r^2 = ${texNumM3(r.r2, 4)}`;
  }
  return String.raw`${recta}, \qquad r = ${texNumM3(r.r, 4)}, \qquad r^2 = ${texNumM3(r.r2, 4)}`;
}

/** Fórmulas KaTeX para la observación activa `i` (paso 1..n). */
export function formulaObservacionMcTex(
  pt: PuntoMcSvg,
  r: ResultadoMinimosCuadrados,
): { readonly sumatorias: string; readonly residuo: string } {
  const xTex = texNumM3(pt.x, 4);
  const yTex = texNumM3(pt.y, 4);
  const x2Tex = texNumM3(pt.x * pt.x, 4);
  const xyTex = texNumM3(pt.x * pt.y, 4);
  const signoA1 = r.a1 < 0 ? '-' : '+';

  const sumatorias = String.raw`x_{${pt.i}} = ${xTex}, \quad y_{${pt.i}} = ${yTex}, \quad x_{${pt.i}}^2 = ${x2Tex}, \quad x_{${pt.i}} y_{${pt.i}} = ${xyTex}`;
  const residuo = String.raw`\hat{y}_{${pt.i}} = ${texNumM3(r.a0, 4)} ${signoA1} ${texNumM3(Math.abs(r.a1), 4)}\cdot ${parTex(pt.x, 4)} = ${texNumM3(pt.yhat, 4)}, \qquad r_{${pt.i}} = ${yTex} - ${parTex(pt.yhat, 4)} = ${texNumM3(pt.residuo, 4)}`;

  return { sumatorias, residuo };
}

/** Fórmulas KaTeX para el paso final Σ: ecuaciones normales sustituidas para a₁, a₀ y predicción. */
export function formulaNormalesMcTex(r: ResultadoMinimosCuadrados): {
  readonly pendiente: string;
  readonly ordenada: string;
} {
  const numA1 = r.n * r.sumXY - r.sumX * r.sumY;
  const denA1 = r.n * r.sumX2 - r.sumX * r.sumX;

  const pendiente = String.raw`a_1 = \frac{${r.n}\cdot ${parTex(r.sumXY, 4)} - ${parTex(r.sumX, 4)}\cdot ${parTex(r.sumY, 4)}}{${r.n}\cdot ${parTex(r.sumX2, 4)} - ${parTex(r.sumX, 4)}^2} = \frac{${texNumM3(numA1, 4)}}{${texNumM3(denA1, 4)}} = ${texNumM3(r.a1, 5)}`;

  let ordenada = String.raw`a_0 = \bar{y} - a_1\bar{x} = ${texNumM3(r.mediaY, 4)} - ${parTex(r.a1, 5)}\cdot ${parTex(r.mediaX, 4)} = ${texNumM3(r.a0, 4)}`;
  if (r.evaluadoEn !== undefined && r.prediccion !== undefined) {
    const signoA1 = r.a1 < 0 ? '-' : '+';
    ordenada += String.raw`, \qquad \hat{y}(${texNumM3(r.evaluadoEn, 4)}) = ${texNumM3(r.a0, 4)} ${signoA1} ${texNumM3(Math.abs(r.a1), 4)}\cdot ${parTex(r.evaluadoEn, 4)} = ${texNumM3(r.prediccion, 4)}`;
  }

  return { pendiente, ordenada };
}

/**
 * Tarjeta interactiva paso a paso para ejemplos resueltos de Mínimos Cuadrados
 * con gráfica SVG pura (nube de puntos, recta, residuos, centroide y barras de residuos).
 */
@Component({
  selector: 'app-ejemplo-minimos-cuadrados',
  standalone: true,
  imports: [MathFormula, MathTexto],
  templateUrl: './ejemplo-minimos-cuadrados.html',
  styleUrl: './ejemplo-minimos-cuadrados.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EjemploMinimosCuadrados {
  readonly ejemplo = input.required<EjemploModulo3>();
  readonly indice = input(0);
  readonly total = input(4);

  readonly vista = VIEW_M3;
  readonly vistaResiduos = VISTA_RESIDUOS_MC;
  readonly paso = signal(0);

  readonly esCasuistica = computed(() => this.ejemplo().tipo === 'casuistica');
  readonly baseId = computed(() => `mc-ej-${this.ejemplo().id}-${this.indice()}`);
  readonly clipId = computed(() => `${this.baseId()}-clip`);

  readonly modelo = computed(() => {
    const calc = this.ejemplo().calculo;
    return construirGraficaMinimosCuadrados(calc.puntos, calc.evaluarEn);
  });

  readonly totalPasos = computed(() => this.modelo().puntosSvg.length + 1);
  readonly terminado = computed(() => this.paso() >= this.totalPasos());
  readonly mostrarTotales = computed(() => this.paso() >= this.totalPasos());

  readonly puntoActivo = computed<PuntoMcSvg | null>(() => {
    const p = this.paso();
    const pts = this.modelo().puntosSvg;
    return p >= 1 && p <= pts.length ? pts[p - 1] : null;
  });

  readonly filasVisibles = computed<readonly FilaPasoMc[]>(() => {
    const m = this.modelo();
    const p = this.paso();
    if (p <= 0) return [];
    const datos = m.filasDatos.slice(0, Math.min(p, m.filasDatos.length));
    return p >= this.totalPasos() ? [...datos, m.filaTotales] : datos;
  });

  readonly contextoFormulaTex = computed(() => {
    const r = this.modelo().resultado;
    return formulaVistaGeneralMcTex(r);
  });

  readonly rectaTex = computed(() => {
    const r = this.modelo().resultado;
    return rectaATex(r.a0, r.a1);
  });

  readonly formulasOperacion = computed(() => {
    const m = this.modelo();
    const activo = this.puntoActivo();
    if (activo) {
      const f = formulaObservacionMcTex(activo, m.resultado);
      return { primaria: f.sumatorias, secundaria: f.residuo };
    }
    if (this.paso() >= this.totalPasos()) {
      const f = formulaNormalesMcTex(m.resultado);
      return { primaria: f.pendiente, secundaria: f.ordenada };
    }
    return {
      primaria: formulaVistaGeneralMcTex(m.resultado),
      secundaria: '',
    };
  });

  readonly mensaje = computed(() => {
    const m = this.modelo();
    const p = this.paso();
    const n = m.puntosSvg.length;
    if (p === 0) {
      return `Vista global de los $${n}$ datos, la recta ajustada y sus residuos verticales. Pulsa «Siguiente paso» para construir la tabla de sumatorias punto por punto.`;
    }
    const activo = this.puntoActivo();
    if (activo) {
      return `Observación $i = ${activo.i}$: en $x_{${activo.i}} = ${texNumM3(activo.x, 4)}$, la recta predice $\\hat{y}_{${activo.i}} = ${texNumM3(activo.yhat, 4)}$ frente al dato $y_{${activo.i}} = ${texNumM3(activo.y, 4)}$, con residuo $r_{${activo.i}} = ${texNumM3(activo.residuo, 4)}$.`;
    }
    const r = m.resultado;
    const base = `Tabla completa con totales $\\Sigma$: se resuelven las ecuaciones normales obteniendo $${rectaATex(r.a0, r.a1)}$ con $r^2 = ${texNumM3(r.r2, 4)}$.`;
    return r.evaluadoEn !== undefined && r.prediccion !== undefined
      ? `${base} Predicción: $\\hat{y}(${texNumM3(r.evaluadoEn, 4)}) = ${texNumM3(r.prediccion, 4)}$.`
      : base;
  });

  protected fmt(v: number | undefined, dec = 4): string {
    return fmtM3(v, dec);
  }

  protected anterior(): void {
    this.paso.update((p) => Math.max(0, p - 1));
  }

  protected siguiente(): void {
    this.paso.update((p) => Math.min(this.totalPasos(), p + 1));
  }

  protected verTodo(): void {
    this.paso.set(this.totalPasos());
  }

  protected reiniciar(): void {
    this.paso.set(0);
  }
}
