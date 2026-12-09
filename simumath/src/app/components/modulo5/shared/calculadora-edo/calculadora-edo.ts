import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { MathFormula } from '../../../../shared/math/math';
import { MathTexto } from '../../../../shared/math/math-texto';
import type { Columna } from '../../../../shared/models/metodo.model';
import type { CampoCalculadoraM5, DatosModulo5 } from '../../modelos/modulo5.model';
import { eulerExplicito, type ResultadoEuler } from '../../tipos/edo-clasicos/euler/euler.algoritmo';
import { rungeKutta4, type ResultadoRk4 } from '../../tipos/edo-clasicos/rk4/rk4.algoritmo';
import {
  armarRespuestaEdo,
  compilarExacta,
  compilarF,
  filasDeEuler,
  filasDeRk4,
  numero,
} from '../edo';
import {
  VIEW_EDO,
  campoDireccionesSvg,
  curvaExactaPath,
  escalaEdoSvg,
  fmtEdo,
  poligonalPath,
  segmentoPendienteSvg,
  texNum,
  type PuntoEdo,
  type SegmentoSvg,
} from '../edo-svg-escala';
import {
  EdoCalculadoraStore,
  type EstadoCalculadoraEdo,
  type MetodoCalculadora,
} from '../edo-calculadora.store';
import { PanelCalculadoraEdo } from '../panel-calculadora-edo/panel-calculadora-edo';

const TAMANO_PAGINA = 50;
const MAX_NODOS_CIRCULOS = 80;
const UMBRAL_BARRAS_MUESTRA = 60;
const BARRAS_MUESTRA = 50;

export interface FilaPasoCalcEdo {
  readonly n: number;
  readonly t: number;
  readonly y: number;
  readonly k1?: number;
  readonly k2?: number;
  readonly k3?: number;
  readonly k4?: number;
  readonly exacta?: number;
  readonly error?: number;
}

interface SaltoEulerSvg {
  readonly x1: number;
  readonly y1: number;
  readonly x2: number;
  readonly y2: number;
  readonly yExactaPx: number | null;
  readonly tangente: SegmentoSvg;
  readonly trianguloPoints: string;
}

interface DetallePasoRk4 {
  readonly tPrev: number;
  readonly tMedio: number;
  readonly tCurr: number;
  readonly p1: PuntoEdo;
  readonly p2: PuntoEdo;
  readonly p3: PuntoEdo;
  readonly p4: PuntoEdo;
  readonly seg1: SegmentoSvg;
  readonly seg2: SegmentoSvg;
  readonly seg3: SegmentoSvg;
  readonly seg4: SegmentoSvg;
  readonly pendientesTex: string;
  readonly combinacionTex: string;
}

interface BarraErrorSvg {
  readonly n: number;
  readonly x: number;
  readonly y: number;
  readonly ancho: number;
  readonly alto: number;
  readonly labelX: number;
  readonly error: number;
  readonly activa: boolean;
  readonly mostrarEtiqueta: boolean;
}

interface NodoVisibleSvg {
  readonly n: number;
  readonly t: number;
  readonly y: number;
  readonly cx: number;
  readonly cy: number;
  readonly esActivo: boolean;
}

function aNumeroOpcional(v: number | string | undefined): number | undefined {
  if (v === undefined || v === '') return undefined;
  const num = Number(v);
  return Number.isFinite(num) ? num : undefined;
}

function pendienteSegura(m: number | undefined): number {
  if (m === undefined || !Number.isFinite(m)) return 0;
  return Math.max(-1e6, Math.min(1e6, m));
}

function expresionATex(expr: string): string {
  const limpio = expr
    .trim()
    .replace(/\bexp\(([^)]+)\)/g, String.raw`e^{$1}`)
    .replace(/\bsqrt\(([^)]+)\)/g, String.raw`\sqrt{$1}`)
    .replace(/\bln\(([^)]+)\)/g, String.raw`\ln($1)`)
    .replace(/\bsin\(([^)]+)\)/g, String.raw`\sin($1)`)
    .replace(/\bcos\(([^)]+)\)/g, String.raw`\cos($1)`)
    .replace(/\btan\(([^)]+)\)/g, String.raw`\tan($1)`)
    .replace(/(\d)\s*\*\s*([a-zA-Z(])/g, '$1$2')
    .replace(/([a-zA-Z0-9)])\s*\*\s*([a-zA-Z(])/g, String.raw`$1\,$2`)
    .replace(/\*/g, String.raw`\cdot `);

  if (!limpio.includes('/')) return limpio;
  const conFraccion = limpio.replace(
    /((?:\([^()]+\)|[a-zA-Z0-9.^])+)\s*\/\s*((?:\([^()]+\)|[a-zA-Z0-9.^])+)/g,
    String.raw`\frac{$1}{$2}`,
  );
  return conFraccion.replace(/\//g, String.raw`\div `);
}

function seleccionarIndicesVisibles(longitud: number): number[] {
  if (longitud <= 0) return [];
  if (longitud <= MAX_NODOS_CIRCULOS) {
    return Array.from({ length: longitud }, (_, i) => i);
  }
  return Array.from(new Set([0, Math.max(0, longitud - 2), longitud - 1]));
}

/**
 * Calculadora interactiva compartida de Euler y RK4.
 *
 * Mantiene `<app-panel-calculadora-edo>`, la persistencia en `EdoCalculadoraStore`,
 * la exportación CSV y las tablas de comparación y convergencia, presentando
 * la simulación SVG pura y el paso a paso KaTeX al estilo de `EjemploEdo`.
 */
@Component({
  selector: 'app-calculadora-edo',
  standalone: true,
  imports: [PanelCalculadoraEdo, MathFormula, MathTexto],
  templateUrl: './calculadora-edo.html',
  styleUrl: './calculadora-edo.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CalculadoraEdo {
  readonly metodo = input.required<MetodoCalculadora>();
  readonly campos = input<CampoCalculadoraM5[]>([]);
  readonly columnas = input<Columna[]>([]);
  readonly titulo = input('Calculadora');
  readonly intro = input('');

  private readonly store = inject(EdoCalculadoraStore);

  protected readonly estado = computed<EstadoCalculadoraEdo | null>(
    () => this.store.estados()[this.metodo()],
  );

  protected readonly valores = computed<Record<string, string>>(
    () => this.store.valores()[this.metodo()],
  );

  readonly vista = VIEW_EDO;
  readonly paso = signal(0);
  readonly paginaTabla = signal(0);
  readonly compararEuler = signal(true);
  protected readonly copiado = signal(false);

  readonly esRk4 = computed(() => this.metodo() === 'rk4');
  readonly baseId = computed(() => `calc-edo-${this.metodo()}`);
  readonly clipId = computed(() => `${this.baseId()}-clip`);

  readonly hayCalculo = computed(() => (this.estado()?.filas.length ?? 0) > 0);

  readonly funcionCompilada = computed(() => {
    const e = this.estado();
    if (!e) return (_t: number, _y: number) => 0;
    return compilarF(e.datos.funcion).f ?? ((_t: number, _y: number) => 0);
  });

  readonly funcionSegura = computed(() => {
    const f = this.funcionCompilada();
    return (t: number, y: number): number => {
      try {
        const v = f(t, y);
        return Number.isFinite(v) && Math.abs(v) < 1e6 ? v : NaN;
      } catch {
        return NaN;
      }
    };
  });

  readonly exactaCompilada = computed(() => {
    const e = this.estado();
    return e ? compilarExacta(e.datos.exacta) : undefined;
  });

  readonly exactaSegura = computed(() => {
    const ex = this.exactaCompilada();
    if (!ex) return undefined;
    return (t: number): number => {
      try {
        const v = ex(t);
        return Number.isFinite(v) && Math.abs(v) < 1e6 ? v : NaN;
      } catch {
        return NaN;
      }
    };
  });

  readonly tieneExacta = computed(() => this.exactaCompilada() !== undefined);

  readonly pviTex = computed<string>(() => {
    const e = this.estado();
    if (!e) return '';
    const d = e.datos;
    return String.raw`y'(t, y) = ${expresionATex(d.funcion)}, \quad y(${texNum(d.t0, 4)}) = ${texNum(d.y0, 5)}, \quad h = ${texNum(d.h, 4)}`;
  });

  readonly exactaTex = computed<string | null>(() => {
    const ex = this.estado()?.datos.exacta;
    if (!ex) return null;
    return String.raw`y(t) = ${expresionATex(ex)}`;
  });

  readonly filasPrincipal = computed<readonly FilaPasoCalcEdo[]>(() => {
    const e = this.estado();
    if (!e || e.filas.length === 0) return [];

    if (e.filasOcultas === 0) {
      const comp = compilarF(e.datos.funcion);
      if (comp.f) {
        const datos = {
          f: comp.f,
          t0: e.datos.t0,
          y0: e.datos.y0,
          h: e.datos.h,
          tFin: e.datos.tFin,
          exacta: this.exactaCompilada(),
        };
        const r: ResultadoEuler | ResultadoRk4 = this.esRk4()
          ? rungeKutta4(datos)
          : eulerExplicito(datos);
        if (!r.mensaje && r.filas.length === e.filas.length) {
          return r.filas.map((f) => {
            const rk = f as Partial<{ k2: number | string; k3: number | string; k4: number | string }>;
            return {
              n: Number(f.n),
              t: Number(f.t),
              y: Number(f.y),
              k1: aNumeroOpcional(f.k1),
              k2: aNumeroOpcional(rk.k2),
              k3: aNumeroOpcional(rk.k3),
              k4: aNumeroOpcional(rk.k4),
              exacta: aNumeroOpcional(f.exacta),
              error: aNumeroOpcional(f.error),
            };
          });
        }
      }
    }

    return e.filas.map((f) => ({
      n: Number(f['n']),
      t: Number(f['t']),
      y: Number(f['y']),
      k1: aNumeroOpcional(f['k1']),
      k2: aNumeroOpcional(f['k2']),
      k3: aNumeroOpcional(f['k3']),
      k4: aNumeroOpcional(f['k4']),
      exacta: aNumeroOpcional(f['exacta']),
      error: aNumeroOpcional(f['error']),
    }));
  });

  readonly resultadoEulerComparacion = computed<ResultadoEuler | null>(() => {
    const e = this.estado();
    const filas = this.filasPrincipal();
    if (!this.esRk4() || !e || filas.length === 0) return null;
    const tFinComp = e.filasOcultas > 0 ? filas[filas.length - 1].t : e.datos.tFin;
    if (tFinComp <= e.datos.t0) return null;

    const res = eulerExplicito({
      f: this.funcionCompilada(),
      t0: e.datos.t0,
      y0: e.datos.y0,
      h: e.datos.h,
      tFin: tFinComp,
      exacta: this.exactaCompilada(),
    });
    return res.mensaje || res.filas.length === 0 ? null : res;
  });

  readonly totalPasos = computed(() => Math.max(0, this.filasPrincipal().length - 1));
  readonly terminado = computed(() => this.paso() >= this.totalPasos());

  readonly filasVisibles = computed<readonly FilaPasoCalcEdo[]>(() =>
    this.filasPrincipal().slice(0, this.paso() + 1),
  );

  readonly actual = computed<FilaPasoCalcEdo | undefined>(() => this.filasVisibles().at(-1));
  readonly filaAnterior = computed<FilaPasoCalcEdo | undefined>(() => {
    const idx = this.paso();
    return idx > 0 ? this.filasPrincipal()[idx - 1] : undefined;
  });

  readonly escala = computed(() => {
    const e = this.estado();
    const filas = this.filasPrincipal();
    if (!e || filas.length === 0) {
      return escalaEdoSvg(0, 1, [0, 1], VIEW_EDO);
    }

    const tMin = filas[0].t;
    const tMax = filas[filas.length - 1].t;
    const exacta = this.exactaSegura();
    const ys: number[] = [];

    if (exacta) {
      for (let i = 0; i <= 40; i++) {
        const t = tMin + ((tMax - tMin) * i) / 40;
        const ye = exacta(t);
        if (Number.isFinite(ye)) ys.push(ye);
      }
    }

    for (let i = 0; i < filas.length; i++) {
      const fila = filas[i];
      if (Number.isFinite(fila.y)) ys.push(fila.y);
      if (this.esRk4() && i < filas.length - 1) {
        const hPaso = filas[i + 1].t - fila.t;
        const k1 = fila.k1 ?? 0;
        const k2 = fila.k2 ?? 0;
        const k3 = fila.k3 ?? 0;
        for (const yInter of [
          fila.y + (hPaso / 2) * k1,
          fila.y + (hPaso / 2) * k2,
          fila.y + hPaso * k3,
        ]) {
          if (Number.isFinite(yInter)) ys.push(yInter);
        }
      }
    }

    const eulerComp = this.resultadoEulerComparacion();
    if (this.esRk4() && this.compararEuler() && eulerComp) {
      for (const f of eulerComp.filas) {
        const yNum = Number(f.y);
        if (Number.isFinite(yNum)) ys.push(yNum);
      }
    }

    return escalaEdoSvg(tMin, tMax, ys, VIEW_EDO);
  });

  readonly ejeCeroY = computed<number | null>(() => {
    const esc = this.escala();
    return esc.ymin <= 0 && esc.ymax >= 0 ? Number(esc.py(0).toFixed(2)) : null;
  });

  readonly campo = computed(() =>
    campoDireccionesSvg(this.funcionSegura(), this.escala(), 13, 8, VIEW_EDO),
  );

  readonly curvaExacta = computed<string | null>(() => {
    const exacta = this.exactaSegura();
    return exacta ? curvaExactaPath(exacta, this.escala(), 120) : null;
  });

  readonly poligonalPrincipal = computed(() =>
    poligonalPath(
      this.filasVisibles().map((f) => ({ t: f.t, y: f.y })),
      this.escala(),
    ),
  );

  readonly nodosVisibles = computed<readonly NodoVisibleSvg[]>(() => {
    const esc = this.escala();
    const visibles = this.filasVisibles();
    const indices = seleccionarIndicesVisibles(visibles.length);

    return indices.map((idx) => {
      const f = visibles[idx];
      return {
        n: f.n,
        t: f.t,
        y: f.y,
        cx: Number(esc.pt(f.t).toFixed(2)),
        cy: Number(esc.py(f.y).toFixed(2)),
        esActivo: idx === visibles.length - 1,
      };
    });
  });

  readonly etiquetaFinal = computed(() => {
    if (!this.terminado() || this.totalPasos() === 0) return null;
    const act = this.actual();
    if (!act) return null;
    const esc = this.escala();
    const cx = esc.pt(act.t);
    const cy = esc.py(act.y);
    const x = Math.min(VIEW_EDO.der - 6, Math.max(VIEW_EDO.izq + 6, cx - 8));
    const y = cy > VIEW_EDO.arriba + 24 ? cy - 10 : cy + 16;
    return {
      x: Number(x.toFixed(2)),
      y: Number(y.toFixed(2)),
      anchor: cx > VIEW_EDO.izq + 110 ? 'end' : 'start',
      texto: `y(${fmtEdo(act.t, 3)}) = ${fmtEdo(act.y, 4)}`,
      titulo: `Valor final en paso ${act.n}: t = ${fmtEdo(act.t, 4)}, y = ${fmtEdo(act.y, 6)}`,
    };
  });

  readonly puntosEulerCompVisibles = computed<readonly PuntoEdo[]>(() => {
    const comp = this.resultadoEulerComparacion();
    if (!this.esRk4() || !this.compararEuler() || !comp) return [];
    return comp.filas
      .slice(0, this.paso() + 1)
      .map((f) => ({ t: Number(f.t), y: Number(f.y) }));
  });

  readonly poligonalEulerComp = computed(() =>
    poligonalPath(this.puntosEulerCompVisibles(), this.escala()),
  );

  readonly nodosEulerCompVisibles = computed(() => {
    const esc = this.escala();
    const pts = this.puntosEulerCompVisibles();
    return seleccionarIndicesVisibles(pts.length).map((idx) => {
      const p = pts[idx];
      return {
        idx,
        cx: Number(esc.pt(p.t).toFixed(2)),
        cy: Number(esc.py(p.y).toFixed(2)),
      };
    });
  });

  readonly saltoEuler = computed<SaltoEulerSvg | null>(() => {
    if (this.esRk4() || this.paso() <= 0) return null;
    const ant = this.filaAnterior();
    const act = this.actual();
    if (!ant || !act) return null;

    const esc = this.escala();
    const x1 = esc.pt(ant.t);
    const y1 = esc.py(ant.y);
    const x2 = esc.pt(act.t);
    const y2 = esc.py(act.y);
    const yExactaPx =
      act.exacta !== undefined && Number.isFinite(act.exacta)
        ? Number(esc.py(act.exacta).toFixed(2))
        : null;

    return {
      x1: Number(x1.toFixed(2)),
      y1: Number(y1.toFixed(2)),
      x2: Number(x2.toFixed(2)),
      y2: Number(y2.toFixed(2)),
      yExactaPx,
      tangente: segmentoPendienteSvg(ant.t, ant.y, pendienteSegura(ant.k1), 24, esc, VIEW_EDO),
      trianguloPoints: `${x1.toFixed(2)},${y1.toFixed(2)} ${x2.toFixed(2)},${y1.toFixed(2)} ${x2.toFixed(2)},${y2.toFixed(2)}`,
    };
  });

  readonly detalleRk4 = computed<DetallePasoRk4 | null>(() => {
    const n = this.paso();
    if (!this.esRk4() || n <= 0) return null;
    const prev = this.filaAnterior();
    const curr = this.actual();
    if (!prev || !curr) return null;

    const hPaso = curr.t - prev.t;
    const tMedio = prev.t + hPaso / 2;
    const k1 = prev.k1 ?? 0;
    const k2 = prev.k2 ?? 0;
    const k3 = prev.k3 ?? 0;
    const k4 = prev.k4 ?? 0;

    const p1: PuntoEdo = { t: prev.t, y: prev.y };
    const p2: PuntoEdo = { t: tMedio, y: prev.y + (hPaso / 2) * k1 };
    const p3: PuntoEdo = { t: tMedio, y: prev.y + (hPaso / 2) * k2 };
    const p4: PuntoEdo = { t: curr.t, y: prev.y + hPaso * k3 };

    const esc = this.escala();
    const largo = 18;

    const pendientesTex = String.raw`\begin{aligned}
k_1 &= f(${texNum(p1.t, 4)}, ${texNum(p1.y, 5)}) = ${texNum(k1, 5)}, &
k_2 &= f(${texNum(p2.t, 4)}, ${texNum(p2.y, 5)}) = ${texNum(k2, 5)} \\
k_3 &= f(${texNum(p3.t, 4)}, ${texNum(p3.y, 5)}) = ${texNum(k3, 5)}, &
k_4 &= f(${texNum(p4.t, 4)}, ${texNum(p4.y, 5)}) = ${texNum(k4, 5)}
\end{aligned}`;

    const combinacionTex = String.raw`y_{${n}} = y_{${n - 1}} + \frac{h}{6}(k_1 + 2k_2 + 2k_3 + k_4) = ${texNum(prev.y, 5)} + \frac{${texNum(hPaso, 4)}}{6}\left(${texNum(k1, 5)} + 2(${texNum(k2, 5)}) + 2(${texNum(k3, 5)}) + ${texNum(k4, 5)}\right) = ${texNum(curr.y, 5)}`;

    return {
      tPrev: prev.t,
      tMedio,
      tCurr: curr.t,
      p1,
      p2,
      p3,
      p4,
      seg1: segmentoPendienteSvg(p1.t, p1.y, pendienteSegura(k1), largo, esc, VIEW_EDO),
      seg2: segmentoPendienteSvg(p2.t, p2.y, pendienteSegura(k2), largo, esc, VIEW_EDO),
      seg3: segmentoPendienteSvg(p3.t, p3.y, pendienteSegura(k3), largo, esc, VIEW_EDO),
      seg4: segmentoPendienteSvg(p4.t, p4.y, pendienteSegura(k4), largo, esc, VIEW_EDO),
      pendientesTex,
      combinacionTex,
    };
  });

  readonly formulaInicialTex = computed<string>(() => {
    const e = this.estado();
    if (!e) return '';
    const d = e.datos;
    const primera = this.filasPrincipal()[0];
    const k1 = primera?.k1 ?? this.funcionCompilada()(d.t0, d.y0);
    const tSig = this.filasPrincipal()[1]?.t ?? Math.min(d.tFin, d.t0 + d.h);
    return String.raw`(t_0, y_0) = (${texNum(d.t0, 4)}, ${texNum(d.y0, 5)}), \quad k_1 = f(t_0, y_0) = ${texNum(k1, 5)}, \quad t_1 = ${texNum(tSig, 4)}`;
  });

  readonly formulaGeneralMetodoTex = computed<string>(() =>
    this.esRk4()
      ? String.raw`y_{n} = y_{n-1} + \frac{h}{6}\left(k_1 + 2k_2 + 2k_3 + k_4\right)`
      : String.raw`y_{n} = y_{n-1} + h \cdot f(t_{n-1}, y_{n-1})`,
  );

  readonly formulaPasoEulerTex = computed<string>(() => {
    const n = this.paso();
    const ant = this.filaAnterior();
    const act = this.actual();
    if (n <= 0 || !ant || !act) return this.formulaInicialTex();
    const hPaso = act.t - ant.t;
    const k1 = ant.k1 ?? 0;
    return String.raw`y_{${n}} = y_{${n - 1}} + h \cdot f(t_{${n - 1}}, y_{${n - 1}}) = ${texNum(ant.y, 5)} + ${texNum(hPaso, 4)} \cdot (${texNum(k1, 5)}) = ${texNum(act.y, 5)}`;
  });

  readonly formulaPendienteEulerTex = computed<string>(() => {
    const n = this.paso();
    const ant = this.filaAnterior();
    if (n <= 0 || !ant) return '';
    const k1 = ant.k1 ?? 0;
    return String.raw`k_1 = f(${texNum(ant.t, 4)}, ${texNum(ant.y, 5)}) = ${texNum(k1, 5)}`;
  });

  readonly pendienteIndicador = computed<string>(() => {
    const n = this.paso();
    const ant = this.filaAnterior();
    const act = this.actual();
    if (!this.esRk4()) {
      return n === 0 ? fmtEdo(act?.k1, 5) : fmtEdo(ant?.k1, 5);
    }
    if (n === 0 || !ant) return '—';
    const media = ((ant.k1 ?? 0) + 2 * (ant.k2 ?? 0) + 2 * (ant.k3 ?? 0) + (ant.k4 ?? 0)) / 6;
    return fmtEdo(media, 5);
  });

  readonly maxErrorSerie = computed<number>(() => {
    let maximo = 0;
    for (const f of this.filasPrincipal()) {
      if (f.error !== undefined && Number.isFinite(f.error) && f.error > maximo) {
        maximo = f.error;
      }
    }
    return maximo > 1e-15 ? maximo : 1;
  });

  readonly barrasError = computed<readonly BarraErrorSvg[]>(() => {
    if (!this.tieneExacta()) return [];
    const todas = this.filasPrincipal();
    const totalN = todas.length;
    if (totalN === 0) return [];

    const pasoActual = this.paso();
    let indicesMuestra: number[];
    if (totalN <= UMBRAL_BARRAS_MUESTRA) {
      indicesMuestra = Array.from({ length: totalN }, (_, i) => i);
    } else {
      const conjunto = new Set<number>([0, Math.min(pasoActual, totalN - 1), totalN - 1]);
      for (let k = 0; k < BARRAS_MUESTRA; k++) {
        conjunto.add(Math.round((k * (totalN - 1)) / (BARRAS_MUESTRA - 1)));
      }
      indicesMuestra = Array.from(conjunto).sort((a, b) => a - b);
    }

    const totalSlots = Math.max(1, indicesMuestra.length);
    const izq = 54;
    const der = 580;
    const baseY = 104;
    const alturaMax = 84;
    const anchoSlot = (der - izq) / totalSlots;
    const anchoBarra = Math.min(34, Math.max(4, anchoSlot * 0.62));
    const maxErr = this.maxErrorSerie();
    const saltoEtiqueta = totalSlots <= 14 ? 2 : Math.max(2, Math.ceil(totalSlots / 10));

    const barras: BarraErrorSvg[] = [];
    for (let slotIdx = 0; slotIdx < indicesMuestra.length; slotIdx++) {
      const idx = indicesMuestra[slotIdx];
      if (idx > pasoActual) continue;
      const f = todas[idx];
      const err = f.error ?? 0;
      const seguro = Number.isFinite(err) ? Math.max(0, err) : 0;
      const alto = Number(((seguro / maxErr) * alturaMax).toFixed(2));
      const centroX = izq + (slotIdx + 0.5) * anchoSlot;

      barras.push({
        n: f.n,
        x: Number((centroX - anchoBarra / 2).toFixed(2)),
        y: Number((baseY - alto).toFixed(2)),
        ancho: Number(anchoBarra.toFixed(2)),
        alto,
        labelX: Number(centroX.toFixed(2)),
        error: seguro,
        activa: idx === pasoActual,
        mostrarEtiqueta:
          totalSlots <= 14
            ? f.n === 0 || idx === pasoActual || slotIdx % 2 === 0
            : f.n === 0 || idx === pasoActual || idx === totalN - 1 || slotIdx % saltoEtiqueta === 0,
      });
    }

    return barras;
  });

  readonly mensaje = computed<string>(() => {
    const e = this.estado();
    const act = this.actual();
    if (!e || !act) return 'Pulsa «Calcular» para iniciar la simulación.';

    const n = this.paso();
    const total = this.totalPasos();
    const d = e.datos;

    if (n === 0) {
      return this.esRk4()
        ? String.raw`Inicio en $(t_0, y_0) = (${texNum(d.t0, 4)}, ${texNum(d.y0, 5)})$ con $h = ${texNum(d.h, 4)}$. Pulsa «Siguiente paso» para evaluar $k_1, k_2, k_3, k_4$.`
        : String.raw`Inicio en $(t_0, y_0) = (${texNum(d.t0, 4)}, ${texNum(d.y0, 5)})$ con $h = ${texNum(d.h, 4)}$. Pulsa «Siguiente paso» para trazar la primera tangente.`;
    }

    const euComp = this.resultadoEulerComparacion()?.filas[n];
    const tieneErr = this.tieneExacta() && act.exacta !== undefined && act.error !== undefined;

    if (this.terminado()) {
      if (tieneErr && this.esRk4() && euComp?.error !== undefined) {
        return String.raw`Completado en $t_f = ${texNum(act.t, 4)}$: RK4 obtiene $y_{${n}} = ${texNum(act.y, 6)}$ (exacto $${texNum(act.exacta!, 6)}$, error $${texNum(act.error!, 6)}$) frente a error $${texNum(Number(euComp.error), 5)}$ de Euler.`;
      }
      if (tieneErr) {
        return String.raw`Completado en $t_f = ${texNum(act.t, 4)}$: $y_{${n}} = ${texNum(act.y, 6)}$, solución exacta $${texNum(act.exacta!, 6)}$, error absoluto $|y_{${n}} - y(t_{${n}})| = ${texNum(act.error!, 6)}$.`;
      }
      return String.raw`Completado en $t_f = ${texNum(act.t, 4)}$ con resultado final $y_{${n}} = ${texNum(act.y, 6)}$.`;
    }

    if (tieneErr) {
      return String.raw`Paso ${n} de ${total}: en $t_{${n}} = ${texNum(act.t, 4)}$ se alcanza $y_{${n}} = ${texNum(act.y, 5)}$ con error absoluto $${texNum(act.error!, 5)}$.`;
    }
    return String.raw`Paso ${n} de ${total}: en $t_{${n}} = ${texNum(act.t, 4)}$ se obtiene $y_{${n}} = ${texNum(act.y, 5)}$.`;
  });

  /* ---------------------------------------------------------------- */
  /* Paginación de tabla de pasos                                      */
  /* ---------------------------------------------------------------- */

  readonly totalFilas = computed(() => this.filasPrincipal().length);
  readonly necesitaPaginacion = computed(() => this.totalFilas() > TAMANO_PAGINA);
  readonly totalPaginas = computed(() => Math.max(1, Math.ceil(this.totalFilas() / TAMANO_PAGINA)));

  readonly rangoPagina = computed(() => {
    const total = this.totalFilas();
    if (total === 0) return { inicio: 0, fin: 0, total: 0 };
    const pagina = Math.min(this.paginaTabla(), this.totalPaginas() - 1);
    const inicio = pagina * TAMANO_PAGINA;
    const fin = Math.min(total, inicio + TAMANO_PAGINA);
    return { inicio, fin, total };
  });

  readonly filasPagina = computed<readonly FilaPasoCalcEdo[]>(() => {
    const { inicio, fin } = this.rangoPagina();
    return this.filasPrincipal().slice(inicio, fin);
  });

  /* ---------------------------------------------------------------- */
  /* Controles paso a paso y panel                                     */
  /* ---------------------------------------------------------------- */

  irAPaso(nuevoPaso: number): void {
    const seguro = Math.max(0, Math.min(this.totalPasos(), Math.round(nuevoPaso)));
    this.paso.set(seguro);
    this.paginaTabla.set(Math.floor(seguro / TAMANO_PAGINA));
  }

  anterior(): void {
    this.irAPaso(this.paso() - 1);
  }

  siguiente(): void {
    this.irAPaso(this.paso() + 1);
  }

  verTodo(): void {
    this.irAPaso(this.totalPasos());
  }

  reiniciar(): void {
    this.irAPaso(0);
  }

  alDeslizarPaso(event: Event): void {
    const valor = Number((event.target as HTMLInputElement).value);
    if (Number.isFinite(valor)) this.irAPaso(valor);
  }

  cambiarCompararEuler(event: Event): void {
    this.compararEuler.set((event.target as HTMLInputElement).checked);
  }

  paginaAnterior(): void {
    this.paginaTabla.update((p) => Math.max(0, p - 1));
  }

  paginaSiguiente(): void {
    this.paginaTabla.update((p) => Math.min(this.totalPaginas() - 1, p + 1));
  }

  fmt(v: number | string | undefined, decimales = 5): string {
    return fmtEdo(v, decimales);
  }

  esFilaActiva(n: number): boolean {
    return n === this.paso();
  }

  protected alCalcular(escrito: Record<string, string>): void {
    this.store.guardarValores(this.metodo(), escrito);
    const estado = this.calcular(this.metodo(), escrito);
    this.store.guardar(this.metodo(), estado);
    this.irAPaso(0);
  }

  protected alCambiarValores(valores: Record<string, string>): void {
    this.store.guardarValores(this.metodo(), valores);
  }

  protected alLimpiar(): void {
    this.store.limpiar(this.metodo());
    this.irAPaso(0);
  }

  /* ---------------------------------------------------------------- */
  /* Comparación y convergencia                                        */
  /* ---------------------------------------------------------------- */

  /** Comparación Euler vs RK4 con los mismos datos, si hay un cálculo. */
  protected readonly comparacion = computed(() => {
    const e = this.estado();
    if (!e || e.filas.length === 0) return null;
    const compilada = compilarF(e.datos.funcion);
    if (!compilada.f) return null;
    const exacta = compilarExacta(e.datos.exacta);

    const comun = {
      f: compilada.f,
      t0: e.datos.t0,
      y0: e.datos.y0,
      h: e.datos.h,
      tFin: e.datos.tFin,
      exacta,
    };
    const eu = eulerExplicito(comun);
    const rk = rungeKutta4(comun);
    if (eu.mensaje || rk.mensaje) return null;

    return [
      { metodo: 'Euler', valor: eu.yFinal, error: eu.errorFinal },
      { metodo: 'RK4', valor: rk.yFinal, error: rk.errorFinal },
    ];
  });

  /** Error vs h para h, h/2 y h/4. Solo si hay solución exacta. */
  protected readonly convergencia = computed(() => {
    const e = this.estado();
    if (!e || e.filas.length === 0) return [];
    if (!e.datos.exacta) return [];
    const compilada = compilarF(e.datos.funcion);
    const exacta = compilarExacta(e.datos.exacta);
    if (!compilada.f || !exacta) return [];

    const metodo = this.metodo();
    const filas: { h: string; pasos: number; yFinal: string; error: string; razon: string }[] = [];
    let errorAnterior: number | undefined;

    for (let i = 0; i < 3; i++) {
      const h = e.datos.h / Math.pow(2, i);
      const r =
        metodo === 'euler'
          ? eulerExplicito({ f: compilada.f, t0: e.datos.t0, y0: e.datos.y0, h, tFin: e.datos.tFin, exacta })
          : rungeKutta4({ f: compilada.f, t0: e.datos.t0, y0: e.datos.y0, h, tFin: e.datos.tFin, exacta });

      if (r.mensaje || r.errorFinal === undefined) break;

      const razon =
        errorAnterior !== undefined && r.errorFinal > 0
          ? `×${numero(errorAnterior / r.errorFinal, 2)}`
          : '—';

      filas.push({
        h: numero(h, 8),
        pasos: r.pasos,
        yFinal: numero(r.yFinal, 8),
        error: numero(r.errorFinal, 10),
        razon,
      });
      errorAnterior = r.errorFinal;
    }

    return filas;
  });

  /* ---------------------------------------------------------------- */
  /* CSV                                                               */
  /* ---------------------------------------------------------------- */

  protected descargarCsv(): void {
    const e = this.estado();
    if (!e) return;
    const columnas = this.columnas();
    const encabezado = columnas.map((c) => c.label).join(',');
    const filas = e.filas.map((fila) => columnas.map((c) => fila[c.key] ?? '').join(','));
    descargar(`edo-${this.metodo()}.csv`, [encabezado, ...filas].join('\n'));
  }

  protected async copiarCsv(): Promise<void> {
    const e = this.estado();
    if (!e) return;
    const columnas = this.columnas();
    const encabezado = columnas.map((c) => c.label).join('\t');
    const filas = e.filas.map((fila) => columnas.map((c) => fila[c.key] ?? '').join('\t'));
    const texto = [encabezado, ...filas].join('\n');
    try {
      await navigator.clipboard.writeText(texto);
      this.copiado.set(true);
      setTimeout(() => this.copiado.set(false), 2000);
    } catch {
      this.copiado.set(false);
    }
  }

  /* ---------------------------------------------------------------- */
  /* Cálculo                                                           */
  /* ---------------------------------------------------------------- */

  private calcular(metodo: MetodoCalculadora, escrito: Record<string, string>): EstadoCalculadoraEdo {
    const t0 = Number(escrito['t0']);
    const y0 = Number(escrito['y0']);
    const h = Number(escrito['h']);
    const tFin = Number(escrito['tFin']);
    const funcion = escrito['funcion'] ?? '';
    const exactaTexto = (escrito['exacta'] ?? '').trim();

    const datos: DatosModulo5 = {
      funcion,
      t0,
      y0,
      h,
      tFin,
      exacta: exactaTexto === '' ? undefined : exactaTexto,
    };

    const fallo = (mensaje: string): EstadoCalculadoraEdo => ({
      datos,
      filas: [],
      filasOcultas: 0,
      pasos: 0,
      yFinal: 0,
      respuesta: { exito: false, conclusion: mensaje },
    });

    if (![t0, y0, h, tFin].every((v) => Number.isFinite(v))) {
      return fallo('t₀, y₀, h y t final tienen que ser números.');
    }
    if (h <= 0) return fallo('El paso h tiene que ser mayor que 0.');
    if (tFin <= t0) return fallo('El instante final tiene que ser mayor que t₀.');

    const compilada = compilarF(funcion);
    if (!compilada.f) return fallo(compilada.error ?? 'No se pudo interpretar f(t, y).');

    let exacta: ((t: number) => number) | undefined;
    if (exactaTexto !== '') {
      exacta = compilarExacta(exactaTexto);
      if (!exacta) {
        return fallo(
          'No se pudo interpretar la solución exacta. Dejala vacía o escribila con t, por ejemplo exp(t).',
        );
      }
    }

    const comun = { f: compilada.f, t0, y0, h, tFin, exacta };

    const r =
      metodo === 'euler'
        ? (() => {
            const res = eulerExplicito(comun);
            return {
              mensaje: res.mensaje,
              filas: filasDeEuler(res),
              pasos: res.pasos,
              yFinal: res.yFinal,
              exactaFinal: res.exactaFinal,
              errorFinal: res.errorFinal,
              errorRel: res.errorRel,
            };
          })()
        : (() => {
            const res = rungeKutta4(comun);
            return {
              mensaje: res.mensaje,
              filas: filasDeRk4(res),
              pasos: res.pasos,
              yFinal: res.yFinal,
              exactaFinal: res.exactaFinal,
              errorFinal: res.errorFinal,
              errorRel: res.errorRel,
            };
          })();

    if (r.mensaje) return fallo(r.mensaje);

    const filas = r.filas.slice(0, 1000);
    const filasOcultas = Math.max(0, r.filas.length - filas.length);

    return {
      datos,
      filas,
      filasOcultas,
      pasos: r.pasos,
      yFinal: r.yFinal,
      exactaFinal: r.exactaFinal,
      errorFinal: r.errorFinal,
      errorRel: r.errorRel,
      respuesta: armarRespuestaEdo(metodo === 'euler' ? 'Euler' : 'RK4', datos, r),
    };
  }
}

/* ------------------------------------------------------------------ */
/* Utilidades                                                          */
/* ------------------------------------------------------------------ */

function descargar(nombre: string, contenido: string): void {
  const blob = new Blob([contenido], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nombre;
  a.click();
  URL.revokeObjectURL(url);
}
