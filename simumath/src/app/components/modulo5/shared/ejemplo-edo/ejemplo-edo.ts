import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { MathFormula } from '../../../../shared/math/math';
import { MathTexto } from '../../../../shared/math/math-texto';
import type { EjemploModulo5 } from '../../modelos/modulo5.model';
import { eulerExplicito, type ResultadoEuler } from '../../tipos/edo-clasicos/euler/euler.algoritmo';
import { rungeKutta4, type ResultadoRk4 } from '../../tipos/edo-clasicos/rk4/rk4.algoritmo';
import { compilarExacta, compilarF } from '../edo';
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

export interface FilaPasoEdo {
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

function aNumeroOpcional(v: number | string | undefined): number | undefined {
  if (v === undefined || v === '') return undefined;
  const num = Number(v);
  return Number.isFinite(num) ? num : undefined;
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
  return limpio.replace(/([a-zA-Z0-9.^()]+)\s*\/\s*([a-zA-Z0-9.^()]+)/g, String.raw`\frac{$1}{$2}`);
}

/**
 * Tarjeta interactiva paso a paso para ejemplos resueltos de Euler y RK4
 * con gráfica SVG pura (campo de direcciones, poligonal, pendientes y barras de error).
 */
@Component({
  selector: 'app-ejemplo-edo',
  standalone: true,
  imports: [MathFormula, MathTexto],
  templateUrl: './ejemplo-edo.html',
  styleUrl: './ejemplo-edo.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EjemploEdo {
  readonly ejemplo = input.required<EjemploModulo5>();
  readonly metodo = input.required<'euler' | 'rk4'>();
  readonly indice = input(0);
  readonly total = input(4);

  readonly vista = VIEW_EDO;
  readonly paso = signal(0);
  readonly compararEuler = signal(true);

  readonly esRk4 = computed(() => this.metodo() === 'rk4');
  readonly esCasuistica = computed(() => this.ejemplo().tipo === 'casuistica');
  readonly baseId = computed(() => `edo-${this.metodo()}-${this.ejemplo().id}-${this.indice()}`);
  readonly clipId = computed(() => `${this.baseId()}-clip`);

  readonly funcionCompilada = computed(() => {
    const res = compilarF(this.ejemplo().calculo.funcion);
    return res.f ?? ((_t: number, _y: number) => 0);
  });

  readonly exactaCompilada = computed(() => compilarExacta(this.ejemplo().calculo.exacta));
  readonly tieneExacta = computed(() => this.exactaCompilada() !== undefined);

  readonly pviTex = computed<string>(() => {
    const c = this.ejemplo().calculo;
    return String.raw`y'(t, y) = ${expresionATex(c.funcion)}, \quad y(${texNum(c.t0, 3)}) = ${texNum(c.y0, 4)}, \quad h = ${texNum(c.h, 4)}`;
  });

  readonly resultadoPrincipal = computed<ResultadoEuler | ResultadoRk4>(() => {
    const c = this.ejemplo().calculo;
    const datos = {
      f: this.funcionCompilada(),
      t0: c.t0,
      y0: c.y0,
      h: c.h,
      tFin: c.tFin,
      exacta: this.exactaCompilada(),
    };
    return this.esRk4() ? rungeKutta4(datos) : eulerExplicito(datos);
  });

  readonly resultadoEulerComparacion = computed<ResultadoEuler | null>(() => {
    if (!this.esRk4()) return null;
    const c = this.ejemplo().calculo;
    return eulerExplicito({
      f: this.funcionCompilada(),
      t0: c.t0,
      y0: c.y0,
      h: c.h,
      tFin: c.tFin,
      exacta: this.exactaCompilada(),
    });
  });

  readonly filasPrincipal = computed<readonly FilaPasoEdo[]>(() =>
    this.resultadoPrincipal().filas.map((f) => {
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
    }),
  );

  readonly totalPasos = computed(() => Math.max(0, this.filasPrincipal().length - 1));
  readonly terminado = computed(() => this.paso() >= this.totalPasos());

  readonly filasVisibles = computed<readonly FilaPasoEdo[]>(() =>
    this.filasPrincipal().slice(0, this.paso() + 1),
  );

  readonly actual = computed<FilaPasoEdo | undefined>(() => this.filasVisibles().at(-1));
  readonly filaAnterior = computed<FilaPasoEdo | undefined>(() => {
    const idx = this.paso();
    return idx > 0 ? this.filasPrincipal()[idx - 1] : undefined;
  });

  readonly escala = computed(() => {
    const c = this.ejemplo().calculo;
    const exacta = this.exactaCompilada();
    const ys: number[] = [];

    if (exacta) {
      for (let i = 0; i <= 40; i++) {
        const t = c.t0 + ((c.tFin - c.t0) * i) / 40;
        const ye = exacta(t);
        if (Number.isFinite(ye)) ys.push(ye);
      }
    }

    const filas = this.filasPrincipal();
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

    return escalaEdoSvg(c.t0, c.tFin, ys, VIEW_EDO);
  });

  readonly ejeCeroY = computed<number | null>(() => {
    const esc = this.escala();
    return esc.ymin <= 0 && esc.ymax >= 0 ? Number(esc.py(0).toFixed(2)) : null;
  });

  readonly campo = computed(() =>
    campoDireccionesSvg(this.funcionCompilada(), this.escala(), 13, 8, VIEW_EDO),
  );

  readonly curvaExacta = computed<string | null>(() => {
    const exacta = this.exactaCompilada();
    return exacta ? curvaExactaPath(exacta, this.escala(), 120) : null;
  });

  readonly poligonalPrincipal = computed(() =>
    poligonalPath(
      this.filasVisibles().map((f) => ({ t: f.t, y: f.y })),
      this.escala(),
    ),
  );

  readonly nodosVisibles = computed(() => {
    const esc = this.escala();
    return this.filasVisibles().map((f) => ({
      n: f.n,
      cx: Number(esc.pt(f.t).toFixed(2)),
      cy: Number(esc.py(f.y).toFixed(2)),
    }));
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
      tangente: segmentoPendienteSvg(ant.t, ant.y, ant.k1 ?? 0, 24, esc, VIEW_EDO),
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

    return {
      tPrev: prev.t,
      tMedio,
      tCurr: curr.t,
      p1,
      p2,
      p3,
      p4,
      seg1: segmentoPendienteSvg(p1.t, p1.y, k1, largo, esc, VIEW_EDO),
      seg2: segmentoPendienteSvg(p2.t, p2.y, k2, largo, esc, VIEW_EDO),
      seg3: segmentoPendienteSvg(p3.t, p3.y, k3, largo, esc, VIEW_EDO),
      seg4: segmentoPendienteSvg(p4.t, p4.y, k4, largo, esc, VIEW_EDO),
      pendientesTex: String.raw`k_1 = ${texNum(k1, 5)}, \quad k_2 = ${texNum(k2, 5)}, \quad k_3 = ${texNum(k3, 5)}, \quad k_4 = ${texNum(k4, 5)}`,
      combinacionTex: String.raw`y_{${n}} = ${texNum(prev.y, 5)} + \frac{${texNum(hPaso, 4)}}{6}\left(${texNum(k1, 5)} + 2(${texNum(k2, 5)}) + 2(${texNum(k3, 5)}) + ${texNum(k4, 5)}\right) = ${texNum(curr.y, 5)}`,
    };
  });

  readonly formulaInicialTex = computed<string>(() => {
    const c = this.ejemplo().calculo;
    const primera = this.filasPrincipal()[0];
    const k1 = primera?.k1 ?? this.funcionCompilada()(c.t0, c.y0);
    const tSig = Math.min(c.tFin, c.t0 + c.h);
    return String.raw`(t_0, y_0) = (${texNum(c.t0, 3)}, ${texNum(c.y0, 4)}), \quad k_1 = f(t_0, y_0) = ${texNum(k1, 5)}, \quad t_1 = ${texNum(tSig, 4)}`;
  });

  readonly formulaPasoEulerTex = computed<string>(() => {
    const n = this.paso();
    const ant = this.filaAnterior();
    const act = this.actual();
    if (n <= 0 || !ant || !act) return this.formulaInicialTex();
    const hPaso = act.t - ant.t;
    const k1 = ant.k1 ?? 0;
    return String.raw`k_1 = f(${texNum(ant.t, 3)}, ${texNum(ant.y, 4)}) = ${texNum(k1, 5)}, \qquad y_{${n}} = ${texNum(ant.y, 5)} + ${texNum(hPaso, 4)} \cdot (${texNum(k1, 5)}) = ${texNum(act.y, 5)}`;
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
    return maximo > 1e-12 ? maximo : 1;
  });

  readonly barrasError = computed<readonly BarraErrorSvg[]>(() => {
    if (!this.tieneExacta()) return [];
    const totalNodos = Math.max(1, this.filasPrincipal().length);
    const izq = 54;
    const der = 580;
    const baseY = 104;
    const alturaMax = 84;
    const anchoSlot = (der - izq) / totalNodos;
    const anchoBarra = Math.min(34, Math.max(6, anchoSlot * 0.62));
    const maxErr = this.maxErrorSerie();
    const pasoActual = this.paso();

    return this.filasVisibles().map((f, idx) => {
      const err = f.error ?? 0;
      const seguro = Number.isFinite(err) ? Math.max(0, err) : 0;
      const alto = Number(((seguro / maxErr) * alturaMax).toFixed(2));
      const centroX = izq + (idx + 0.5) * anchoSlot;
      return {
        n: f.n,
        x: Number((centroX - anchoBarra / 2).toFixed(2)),
        y: Number((baseY - alto).toFixed(2)),
        ancho: Number(anchoBarra.toFixed(2)),
        alto,
        labelX: Number(centroX.toFixed(2)),
        error: seguro,
        activa: idx === pasoActual,
        mostrarEtiqueta: totalNodos <= 14 || f.n === 0 || f.n === pasoActual || f.n % 2 === 0,
      };
    });
  });

  readonly mensaje = computed<string>(() => {
    const n = this.paso();
    const total = this.totalPasos();
    const act = this.actual();
    const c = this.ejemplo().calculo;

    if (!act) return 'Pulsa «Siguiente paso» para iniciar la simulación.';

    if (n === 0) {
      return this.esRk4()
        ? String.raw`Inicio en $(t_0, y_0) = (${texNum(c.t0, 3)}, ${texNum(c.y0, 4)})$ con $h = ${texNum(c.h, 3)}$. Pulsa «Siguiente paso» para evaluar $k_1, k_2, k_3, k_4$.`
        : String.raw`Inicio en $(t_0, y_0) = (${texNum(c.t0, 3)}, ${texNum(c.y0, 4)})$ con $h = ${texNum(c.h, 3)}$. Pulsa «Siguiente paso» para trazar la primera tangente.`;
    }

    const euComp = this.resultadoEulerComparacion()?.filas[n];
    const tieneErr = this.tieneExacta() && act.exacta !== undefined && act.error !== undefined;

    if (this.terminado()) {
      if (tieneErr && this.esRk4() && euComp?.error !== undefined) {
        return String.raw`Completado en $t_f = ${texNum(act.t, 3)}$: RK4 obtiene $y_{${n}} = ${texNum(act.y, 6)}$ (exacto $${texNum(act.exacta!, 6)}$, error $${texNum(act.error!, 6)}$) frente a error $${texNum(Number(euComp.error), 5)}$ de Euler.`;
      }
      if (tieneErr) {
        return String.raw`Completado en $t_f = ${texNum(act.t, 3)}$: $y_{${n}} = ${texNum(act.y, 6)}$, solución exacta $${texNum(act.exacta!, 6)}$, error absoluto $|y_{${n}} - y(t_{${n}})| = ${texNum(act.error!, 6)}$.`;
      }
      return String.raw`Completado en $t_f = ${texNum(act.t, 3)}$ con resultado final $y_{${n}} = ${texNum(act.y, 6)}$.`;
    }

    if (tieneErr) {
      return String.raw`Paso ${n} de ${total}: en $t_{${n}} = ${texNum(act.t, 3)}$ se alcanza $y_{${n}} = ${texNum(act.y, 5)}$ con error absoluto $${texNum(act.error!, 5)}$.`;
    }
    return String.raw`Paso ${n} de ${total}: en $t_{${n}} = ${texNum(act.t, 3)}$ se obtiene $y_{${n}} = ${texNum(act.y, 5)}$.`;
  });

  anterior(): void {
    this.paso.update((p) => Math.max(0, p - 1));
  }

  siguiente(): void {
    this.paso.update((p) => Math.min(this.totalPasos(), p + 1));
  }

  verTodo(): void {
    this.paso.set(this.totalPasos());
  }

  reiniciar(): void {
    this.paso.set(0);
  }

  cambiarCompararEuler(event: Event): void {
    this.compararEuler.set((event.target as HTMLInputElement).checked);
  }

  fmt(v: number | string | undefined, decimales = 5): string {
    return fmtEdo(v, decimales);
  }

  esFilaActiva(n: number): boolean {
    return n === this.paso();
  }
}
