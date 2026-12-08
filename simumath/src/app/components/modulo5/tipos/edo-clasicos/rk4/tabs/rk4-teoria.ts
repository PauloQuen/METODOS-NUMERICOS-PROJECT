import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { MathFormula } from '../../../../../../shared/math/math';
import { MathTexto } from '../../../../../../shared/math/math-texto';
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
} from '../../../../shared/edo-svg-escala';
import { RECURSOS_RK4 } from '../../../../shared/recursos-teoria/recursos-modulo5.data';
import { RecursosTeoria } from '../../../../shared/recursos-teoria/recursos-teoria';
import { eulerExplicito, type FilaEuler } from '../../euler/euler.algoritmo';
import { rungeKutta4, type FilaRk4 } from '../rk4.algoritmo';
import { TEORIA_RK4 } from '../rk4.contenido';

interface PresetPviRk4 {
  readonly id: string;
  readonly etiqueta: string;
  readonly descripcion: string;
  readonly f: (t: number, y: number) => number;
  readonly t0: number;
  readonly y0: number;
  readonly tFin: number;
  readonly exacta: (t: number) => number;
  readonly pasosDisponibles: readonly number[];
  readonly hDefecto: number;
}

interface DetallePasoRk4 {
  readonly tPrev: number;
  readonly tMedio: number;
  readonly tCurr: number;
  readonly hPaso: number;
  readonly p1: PuntoEdo;
  readonly p2: PuntoEdo;
  readonly p3: PuntoEdo;
  readonly p4: PuntoEdo;
  readonly seg1: SegmentoSvg;
  readonly seg2: SegmentoSvg;
  readonly seg3: SegmentoSvg;
  readonly seg4: SegmentoSvg;
  readonly intervaloTex: string;
  readonly pendientesTex: string;
  readonly combinacionTex: string;
}

interface TarjetaPendiente {
  readonly modificador: 'k1' | 'k2' | 'k3' | 'k4';
  readonly tituloTex: string;
  readonly subtitulo: string;
  readonly formulaTex: string;
  readonly explicacion: string;
}

interface PasoAlgoritmoCard {
  readonly tipo: 'neutro' | 'acento' | 'error' | 'ok';
  readonly titulo: string;
  readonly detalle: string;
}

interface CriterioDetalle {
  readonly titulo: string;
  readonly chip: string;
  readonly chipTipo: 'ok' | 'primario' | 'error';
  readonly explicacion: string;
}

const PRESETS_RK4: readonly PresetPviRk4[] = [
  {
    id: 'exponencial',
    etiqueta: 'Exponencial (y′ = y)',
    descripcion:
      'Problema $y′ = y$, $y(0) = 1$ en $[0, 1]$ con solución exacta $y(t) = e^t$. Observá cómo las cuatro pendientes siguen la curvatura exponencial.',
    f: (_t, y) => y,
    t0: 0,
    y0: 1,
    tFin: 1,
    exacta: (t) => Math.exp(t),
    pasosDisponibles: [0.5, 0.25, 0.2],
    hDefecto: 0.5,
  },
  {
    id: 'enfriamiento',
    etiqueta: 'Enfriamiento (y′ = −2y)',
    descripcion:
      'Decaimiento rápido $y′ = -2y$, $y(0) = 1$ en $[0, 2]$ con solución exacta $y(t) = e^{-2t}$. Con paso grande, Euler se desvía mucho más que RK4.',
    f: (_t, y) => -2 * y,
    t0: 0,
    y0: 1,
    tFin: 2,
    exacta: (t) => Math.exp(-2 * t),
    pasosDisponibles: [0.5, 0.25, 0.2],
    hDefecto: 0.5,
  },
  {
    id: 'curvatura',
    etiqueta: 'Curvatura (y′ = y − t² + 1)',
    descripcion:
      'Ecuación no autónoma $y′ = y - t^2 + 1$, $y(0) = 0.5$ en $[0, 2]$ con exacta $y(t) = (t + 1)^2 - 0.5e^t$. Muestra la evaluación explícita de $t$ en el punto medio y el extremo.',
    f: (t, y) => y - t * t + 1,
    t0: 0,
    y0: 0.5,
    tFin: 2,
    exacta: (t) => (t + 1) * (t + 1) - 0.5 * Math.exp(t),
    pasosDisponibles: [0.5, 0.25, 0.2],
    hDefecto: 0.5,
  },
];

const TARJETAS_PENDIENTES: readonly TarjetaPendiente[] = [
  {
    modificador: 'k1',
    tituloTex: 'k_1',
    subtitulo: 'Inicio del paso · peso 1',
    formulaTex: String.raw`k_1 = f(t_n, y_n)`,
    explicacion:
      'Mide la pendiente tangente exacta en el extremo izquierdo $(t_n, y_n)$, igual que el método de Euler.',
  },
  {
    modificador: 'k2',
    tituloTex: 'k_2',
    subtitulo: 'Punto medio 1 · peso 2',
    formulaTex: String.raw`k_2 = f\!\left(t_n + \frac{h}{2},\; y_n + \frac{h}{2}\,k_1\right)`,
    explicacion:
      'Estima la pendiente en $t_n + \\frac{h}{2}$ avanzando medio paso a lo largo de la tangente inicial $k_1$.',
  },
  {
    modificador: 'k3',
    tituloTex: 'k_3',
    subtitulo: 'Punto medio 2 · peso 2',
    formulaTex: String.raw`k_3 = f\!\left(t_n + \frac{h}{2},\; y_n + \frac{h}{2}\,k_2\right)`,
    explicacion:
      'Refina la pendiente en el punto medio $t_n + \\frac{h}{2}$ usando la estimación corregida $k_2$.',
  },
  {
    modificador: 'k4',
    tituloTex: 'k_4',
    subtitulo: 'Extremo final · peso 1',
    formulaTex: String.raw`k_4 = f(t_n + h,\; y_n + h\,k_3)`,
    explicacion:
      'Predice la pendiente en el borde derecho $t_n + h$ proyectando todo el paso con la pendiente central $k_3$.',
  },
];

const PASOS_ALGORITMO: readonly PasoAlgoritmoCard[] = [
  {
    tipo: 'neutro',
    titulo: 'Evaluar $k_1$ en el inicio',
    detalle: 'Calculá la pendiente en el punto actual: $k_1 = f(t_n, y_n)$.',
  },
  {
    tipo: 'acento',
    titulo: 'Evaluar $k_2$ en el punto medio',
    detalle:
      'Proyectá hasta la mitad del intervalo con $k_1$: $k_2 = f\\!\\left(t_n + \\frac{h}{2},\\; y_n + \\frac{h}{2}\\,k_1\\right)$.',
  },
  {
    tipo: 'acento',
    titulo: 'Corregir $k_3$ en el punto medio',
    detalle:
      'Reevaluá el punto medio con la nueva pendiente: $k_3 = f\\!\\left(t_n + \\frac{h}{2},\\; y_n + \\frac{h}{2}\\,k_2\\right)$.',
  },
  {
    tipo: 'error',
    titulo: 'Proyectar $k_4$ al extremo final',
    detalle: 'Estimá la pendiente en el extremo derecho del paso: $k_4 = f(t_n + h,\\; y_n + h\\,k_3)$.',
  },
  {
    tipo: 'ok',
    titulo: 'Combinar con pesos 1-2-2-1',
    detalle:
      'Actualizá el estado mediante $y_{n+1} = y_n + \\frac{h}{6}\\left(k_1 + 2k_2 + 2k_3 + k_4\\right)$.',
  },
  {
    tipo: 'neutro',
    titulo: 'Avanzar hasta $t_{\\text{fin}}$',
    detalle:
      'Hacé $t_{n+1} = t_n + h$ y repetí el ciclo hasta cubrir todo el intervalo de integración.',
  },
];

const CRITERIOS_DETALLE: readonly CriterioDetalle[] = [
  {
    titulo: 'Orden de precisión global $O(h^4)$',
    chip: 'Orden 4',
    chipTipo: 'ok',
    explicacion:
      'El error local de truncamiento en un paso es $O(h^5)$ y el error global acumulado es $O(h^4)$. Al reducir el paso $h$ a $\\frac{h}{2}$, el error global disminuye aproximadamente a $\\frac{1}{16} = \\left(\\frac{1}{2}\\right)^4$.',
  },
  {
    titulo: 'Costo computacional: 4 evaluaciones por paso',
    chip: '4× por paso',
    chipTipo: 'primario',
    explicacion:
      'Cada paso requiere evaluar $f(t, y)$ cuatro veces ($k_1, k_2, k_3, k_4$) frente a una de Euler. Aun así, para lograr la misma precisión RK4 permite usar un $h$ mucho mayor y termina siendo mucho más eficiente.',
  },
  {
    titulo: 'Estabilidad en problemas rígidos',
    chip: '|hλ| ≲ 2.78',
    chipTipo: 'error',
    explicacion:
      'En la ecuación de prueba $y′ = \\lambda y$ con $\\lambda < 0$, el factor de amplificación es $1 + h\\lambda + \\frac{(h\\lambda)^2}{2} + \\frac{(h\\lambda)^3}{6} + \\frac{(h\\lambda)^4}{24}$. La aproximación permanece acotada solo si $|h\\lambda| \\lesssim 2.78$; si se supera, hace falta achicar $h$ o pasar a un método implícito.',
  },
];

/** TEORÍA DE RK4: diseño visual estilo Módulo 1 con laboratorio SVG interactivo y KaTeX. */
@Component({
  selector: 'app-rk4-teoria',
  standalone: true,
  imports: [MathFormula, MathTexto, RecursosTeoria],
  templateUrl: './rk4-teoria.html',
  styleUrl: './rk4-teoria.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Rk4Teoria {
  readonly teoria = TEORIA_RK4;
  readonly recursos = RECURSOS_RK4;
  readonly view = VIEW_EDO;
  readonly presets = PRESETS_RK4;
  readonly tarjetasPendientes = TARJETAS_PENDIENTES;
  readonly pasosAlgoritmo = PASOS_ALGORITMO;
  readonly criteriosDetalle = CRITERIOS_DETALLE;

  readonly formulaPrincipalTex = String.raw`y_{n+1} = y_n + \frac{h}{6}\left(k_1 + 2k_2 + 2k_3 + k_4\right)`;
  readonly formulaIntegralTex = String.raw`y(t_{n+1}) = y(t_n) + \int_{t_n}^{t_{n+1}} f\bigl(t, y(t)\bigr)\,dt`;
  readonly formulaSimpsonTex = String.raw`\int_{t_n}^{t_{n+1}} f(t)\,dt \approx \frac{h}{6}\left[f(t_n) + 4f\!\left(t_n + \frac{h}{2}\right) + f(t_{n+1})\right]`;

  readonly presetIndex = signal(0);
  readonly h = signal(PRESETS_RK4[0].hDefecto);
  readonly compararEuler = signal(true);
  readonly paso = signal(0);

  readonly presetActual = computed(() => this.presets[this.presetIndex()]);

  readonly resultadoRk4 = computed(() => {
    const p = this.presetActual();
    return rungeKutta4({
      f: p.f,
      t0: p.t0,
      y0: p.y0,
      h: this.h(),
      tFin: p.tFin,
      exacta: p.exacta,
    });
  });

  readonly resultadoEuler = computed(() => {
    const p = this.presetActual();
    return eulerExplicito({
      f: p.f,
      t0: p.t0,
      y0: p.y0,
      h: this.h(),
      tFin: p.tFin,
      exacta: p.exacta,
    });
  });

  readonly totalPasos = computed(() => this.resultadoRk4().pasos);
  readonly terminado = computed(() => this.paso() >= this.totalPasos());

  readonly escala = computed(() => {
    const p = this.presetActual();
    const rk = this.resultadoRk4();
    const eu = this.resultadoEuler();
    const valoresY: number[] = [];

    for (let i = 0; i <= 40; i++) {
      const t = p.t0 + ((p.tFin - p.t0) * i) / 40;
      valoresY.push(p.exacta(t));
    }

    for (let i = 0; i < rk.filas.length; i++) {
      const fila = rk.filas[i];
      const y = Number(fila.y);
      valoresY.push(y);
      if (i < rk.filas.length - 1) {
        const hPaso = Number(rk.filas[i + 1].t) - Number(fila.t);
        const k1 = Number(fila.k1);
        const k2 = Number(fila.k2);
        const k3 = Number(fila.k3);
        valoresY.push(y + (hPaso / 2) * k1, y + (hPaso / 2) * k2, y + hPaso * k3);
      }
    }

    if (this.compararEuler()) {
      for (const fila of eu.filas) {
        valoresY.push(Number(fila.y));
      }
    }

    return escalaEdoSvg(p.t0, p.tFin, valoresY, VIEW_EDO);
  });

  readonly campoDirecciones = computed(() =>
    campoDireccionesSvg(this.presetActual().f, this.escala(), 13, 8, VIEW_EDO),
  );

  readonly curvaExacta = computed(() =>
    curvaExactaPath(this.presetActual().exacta, this.escala(), 120),
  );

  readonly puntosRk4Visibles = computed<PuntoEdo[]>(() =>
    this.resultadoRk4()
      .filas.slice(0, this.paso() + 1)
      .map((f) => ({ t: Number(f.t), y: Number(f.y) })),
  );

  readonly poligonalRk4 = computed(() => poligonalPath(this.puntosRk4Visibles(), this.escala()));

  readonly puntosEulerVisibles = computed<PuntoEdo[]>(() =>
    this.resultadoEuler()
      .filas.slice(0, this.paso() + 1)
      .map((f) => ({ t: Number(f.t), y: Number(f.y) })),
  );

  readonly poligonalEuler = computed(() => poligonalPath(this.puntosEulerVisibles(), this.escala()));

  readonly detallePasoActivo = computed<DetallePasoRk4 | null>(() => {
    const k = this.paso();
    if (k <= 0) return null;
    const filas = this.resultadoRk4().filas;
    const prev = filas[k - 1];
    const curr = filas[k];
    if (!prev || !curr) return null;

    const tPrev = Number(prev.t);
    const yPrev = Number(prev.y);
    const tCurr = Number(curr.t);
    const yCurr = Number(curr.y);
    const hPaso = tCurr - tPrev;
    const tMedio = tPrev + hPaso / 2;

    const k1 = Number(prev.k1);
    const k2 = Number(prev.k2);
    const k3 = Number(prev.k3);
    const k4 = Number(prev.k4);

    const p1: PuntoEdo = { t: tPrev, y: yPrev };
    const p2: PuntoEdo = { t: tMedio, y: yPrev + (hPaso / 2) * k1 };
    const p3: PuntoEdo = { t: tMedio, y: yPrev + (hPaso / 2) * k2 };
    const p4: PuntoEdo = { t: tCurr, y: yPrev + hPaso * k3 };

    const esc = this.escala();
    const largoSeg = 18;

    return {
      tPrev,
      tMedio,
      tCurr,
      hPaso,
      p1,
      p2,
      p3,
      p4,
      seg1: segmentoPendienteSvg(p1.t, p1.y, k1, largoSeg, esc, VIEW_EDO),
      seg2: segmentoPendienteSvg(p2.t, p2.y, k2, largoSeg, esc, VIEW_EDO),
      seg3: segmentoPendienteSvg(p3.t, p3.y, k3, largoSeg, esc, VIEW_EDO),
      seg4: segmentoPendienteSvg(p4.t, p4.y, k4, largoSeg, esc, VIEW_EDO),
      intervaloTex: String.raw`[${texNum(tPrev, 3)},\; ${texNum(tCurr, 3)}]`,
      pendientesTex: String.raw`k_1 = ${texNum(k1, 5)}, \quad k_2 = ${texNum(k2, 5)}, \quad k_3 = ${texNum(k3, 5)}, \quad k_4 = ${texNum(k4, 5)}`,
      combinacionTex: String.raw`y_{${k}} = ${texNum(yPrev, 5)} + \frac{${texNum(hPaso, 4)}}{6}\left(${texNum(k1, 5)} + 2(${texNum(k2, 5)}) + 2(${texNum(k3, 5)}) + ${texNum(k4, 5)}\right) = ${texNum(yCurr, 5)}`,
    };
  });

  readonly formulaInicialTex = computed(() => {
    const p = this.presetActual();
    const primera = this.resultadoRk4().filas[0];
    const k1 = primera ? Number(primera.k1) : p.f(p.t0, p.y0);
    return String.raw`t_0 = ${texNum(p.t0, 4)}, \quad y_0 = ${texNum(p.y0, 5)}, \quad h = ${texNum(this.h(), 4)}, \quad k_1 = f(t_0, y_0) = ${texNum(k1, 5)}`;
  });

  readonly filaActualRk4 = computed<FilaRk4 | undefined>(() => this.resultadoRk4().filas[this.paso()]);
  readonly filaActualEuler = computed<FilaEuler | undefined>(() => this.resultadoEuler().filas[this.paso()]);
  readonly filasVisibles = computed(() => this.resultadoRk4().filas.slice(0, this.paso() + 1));

  readonly mensajeEstado = computed(() => {
    const k = this.paso();
    const total = this.totalPasos();
    const rk = this.filaActualRk4();
    const eu = this.filaActualEuler();

    if (k === 0) {
      const p = this.presetActual();
      return `Inicio en (t₀ = ${fmtEdo(p.t0, 2)}, y₀ = ${fmtEdo(p.y0, 4)}) con h = ${fmtEdo(this.h(), 2)}. Pulsá «Siguiente paso» para visualizar k₁, k₂, k₃ y k₄ sobre el campo de direcciones.`;
    }

    const tTxt = fmtEdo(rk?.t, 4);
    const yTxt = fmtEdo(rk?.y, 5);
    const errRkTxt = fmtEdo(rk?.error, 6);
    const errEuTxt = fmtEdo(eu?.error, 6);

    if (this.terminado()) {
      return `Completado en ${total} pasos (t = ${tTxt}): RK4 obtuvo y = ${yTxt} con error absoluto ${errRkTxt}, frente a ${errEuTxt} de Euler con el mismo paso h.`;
    }

    return `Paso ${k} de ${total} en t = ${tTxt}: RK4 estima y = ${yTxt} (error ${errRkTxt} frente a ${errEuTxt} de Euler).`;
  });

  readonly fmtEdo = fmtEdo;

  elegirPreset(indice: number): void {
    const preset = this.presets[indice];
    if (!preset) return;
    this.presetIndex.set(indice);
    this.h.set(preset.hDefecto);
    this.paso.set(0);
  }

  cambiarH(evento: Event): void {
    const valor = Number((evento.target as HTMLSelectElement).value);
    if (!Number.isFinite(valor) || valor <= 0) return;
    this.h.set(valor);
    this.paso.set(0);
  }

  toggleCompararEuler(evento: Event): void {
    this.compararEuler.set((evento.target as HTMLInputElement).checked);
  }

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
}
