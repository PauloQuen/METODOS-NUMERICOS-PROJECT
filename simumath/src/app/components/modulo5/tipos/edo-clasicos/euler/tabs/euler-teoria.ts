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
  texNum,
} from '../../../../shared/edo-svg-escala';
import { RECURSOS_EULER } from '../../../../shared/recursos-teoria/recursos-modulo5.data';
import { RecursosTeoria } from '../../../../shared/recursos-teoria/recursos-teoria';
import { eulerExplicito, type FilaEuler } from '../euler.algoritmo';
import { TEORIA_EULER } from '../euler.contenido';

interface CasoDemoEuler {
  readonly id: 'exponencial' | 'enfriamiento' | 'rigido';
  readonly etiqueta: string;
  readonly formulaEtiquetaTex: string;
  readonly ecuacionTex: string;
  readonly descripcion: string;
  readonly f: (t: number, y: number) => number;
  readonly exacta: (t: number) => number;
  readonly exactaTex: string;
  readonly t0: number;
  readonly y0: number;
  readonly tFin: number;
  readonly pasosDisponibles: readonly number[];
  readonly pasoDefecto: number;
  readonly lambda?: number;
}

interface PasoAlgoritmoEuler {
  readonly clase: string;
  readonly titulo: string;
  readonly texto: string;
}

interface CriterioEuler {
  readonly titulo: string;
  readonly etiqueta: string;
  readonly chipClase: 'chip-ok' | 'chip-error' | 'chip-primario';
  readonly principal: boolean;
  readonly texto: string;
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
}

const CASOS_DEMO: readonly CasoDemoEuler[] = [
  {
    id: 'exponencial',
    etiqueta: 'Exponencial',
    formulaEtiquetaTex: String.raw`y' = y`,
    ecuacionTex: String.raw`y' = y,\; y(0) = 1`,
    descripcion: String.raw`Crecimiento convexo ($y(t) = e^t$) en $[0, 1]$: la tangente queda por debajo de la curva y Euler subestima.`,
    f: (_t, y) => y,
    exacta: (t) => Math.exp(t),
    exactaTex: 'e^t',
    t0: 0,
    y0: 1,
    tFin: 1,
    pasosDisponibles: [0.5, 0.25, 0.1],
    pasoDefecto: 0.25,
  },
  {
    id: 'enfriamiento',
    etiqueta: 'Enfriamiento',
    formulaEtiquetaTex: String.raw`y' = -2y`,
    ecuacionTex: String.raw`y' = -2y,\; y(0) = 1`,
    descripcion: String.raw`Decaimiento exponencial ($y(t) = e^{-2t}$) en $[0, 2]$ con $\lambda = -2$; el límite de estabilidad es $h \le \frac{2}{2} = 1$.`,
    f: (_t, y) => -2 * y,
    exacta: (t) => Math.exp(-2 * t),
    exactaTex: 'e^{-2t}',
    t0: 0,
    y0: 1,
    tFin: 2,
    pasosDisponibles: [0.25, 0.5, 1.2],
    pasoDefecto: 0.5,
    lambda: -2,
  },
  {
    id: 'rigido',
    etiqueta: 'Rígido',
    formulaEtiquetaTex: String.raw`y' = -5y`,
    ecuacionTex: String.raw`y' = -5y,\; y(0) = 1`,
    descripcion: String.raw`Problema rígido ($y(t) = e^{-5t}$) en $[0, 1.2]$ con $\lambda = -5$: si $h > \frac{2}{5} = 0.4$, el método oscila y diverge.`,
    f: (_t, y) => -5 * y,
    exacta: (t) => Math.exp(-5 * t),
    exactaTex: 'e^{-5t}',
    t0: 0,
    y0: 1,
    tFin: 1.2,
    pasosDisponibles: [0.1, 0.25, 0.5],
    pasoDefecto: 0.5,
    lambda: -5,
  },
];

const PASOS_ALGORITMO: readonly PasoAlgoritmoEuler[] = [
  {
    clase: 'paso-neutro',
    titulo: 'Definir el PVI y el paso',
    texto: String.raw`Identificar $f(t, y)$, el punto inicial $(t_0, y_0)$, el tamaño de paso $h$ y el instante final $t_f$.`,
  },
  {
    clase: 'paso-acento',
    titulo: 'Evaluar la pendiente local',
    texto: String.raw`En el punto actual $(t_n, y_n)$ se calcula la derivada $k_1 = f(t_n, y_n)$ con una única evaluación de $f$.`,
  },
  {
    clase: '',
    titulo: 'Dar el salto tangente',
    texto: String.raw`Avanzar en línea recta hasta $t_{n+1} = t_n + h$ mediante $y_{n+1} = y_n + h\,k_1$.`,
  },
  {
    clase: 'paso-error',
    titulo: 'Ajustar el tramo final',
    texto: String.raw`Repetir hasta llegar a $t_f$. Si el último paso sobrepasa $t_f$, se recorta a $h_{\text{último}} = t_f - t_n$.`,
  },
  {
    clase: 'paso-ok paso-ancho',
    titulo: 'Medir el error y vigilar estabilidad',
    texto: String.raw`Si se conoce la solución exacta $y(t)$, comparar $|y_n - y(t_n)|$ en cada nodo y verificar que $h$ respete la cota de estabilidad.`,
  },
];

const CRITERIOS_EULER: readonly CriterioEuler[] = [
  {
    titulo: 'Orden 1 de convergencia global',
    etiqueta: 'Error O(h)',
    chipClase: 'chip-ok',
    principal: true,
    texto: String.raw`El error local en un paso proviene del primer término truncado de Taylor, $\frac{h^2}{2}\,y''(\xi)$, por lo que es $O(h^2)$. Al recorrer $N = \frac{t_f - t_0}{h}$ pasos, el error acumulado baja a orden $O(h)$: reducir $h$ a la mitad reduce el error global aproximadamente a la mitad.`,
  },
  {
    titulo: 'Condición de estabilidad absoluta',
    etiqueta: 'Crítico en EDO rígidas',
    chipClase: 'chip-error',
    principal: false,
    texto: String.raw`Para la ecuación lineal de prueba $y' = \lambda y$ con $\lambda < 0$, cada iteración multiplica por $(1 + h\lambda)$. La solución numérica se mantiene acotada solo si $|1 + h\lambda| \le 1$, es decir $h \le \frac{2}{|\lambda|}$. Con un paso mayor, Euler oscila con signo alternado aunque la solución exacta decaiga hacia cero.`,
  },
  {
    titulo: 'Costo computacional mínimo por paso',
    etiqueta: '1 evaluación de f',
    chipClase: 'chip-primario',
    principal: false,
    texto: String.raw`Cada paso requiere únicamente evaluar $f(t_n, y_n)$ una vez. Sin embargo, para alcanzar alta precisión se necesitan pasos $h$ muy pequeños y el número total de evaluaciones termina siendo mayor que en métodos de orden superior como RK4.`,
  },
  {
    titulo: 'Recorte automático del último paso',
    etiqueta: 'Frontera exacta',
    chipClase: 'chip-primario',
    principal: false,
    texto: String.raw`Cuando el cociente $\frac{t_f - t_0}{h}$ no es entero, el último incremento se ajusta a $h_{\text{paso}} = \min(h,\, t_f - t_n)$ para aterrizar exactamente en $t_f$ sin rebasar el dominio.`,
  },
];

/**
 * Pestaña de Teoría de Euler explícito con diseño del Módulo 1,
 * laboratorio SVG interactivo y renderizado matemático completo con KaTeX.
 */
@Component({
  selector: 'app-euler-teoria',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MathFormula, MathTexto, RecursosTeoria],
  templateUrl: './euler-teoria.html',
  styleUrl: './euler-teoria.scss',
})
export class EulerTeoria {
  readonly teoria = TEORIA_EULER;
  readonly recursos = RECURSOS_EULER;
  readonly vista = VIEW_EDO;
  readonly casos = CASOS_DEMO;
  readonly pasosAlgoritmo = PASOS_ALGORITMO;
  readonly criterios = CRITERIOS_EULER;

  readonly texFormulaPrincipal = String.raw`y_{n+1} = y_n + h\,f(t_n, y_n), \qquad t_{n+1} = t_n + h`;
  readonly texTaylor = String.raw`y(t_n + h) = y(t_n) + h\,y'(t_n) + \frac{h^2}{2}\,y''(\xi), \qquad \xi \in (t_n, t_n + h)`;
  readonly texEstabilidad = String.raw`y_{n+1} = (1 + h\lambda)\,y_n \implies |1 + h\lambda| \le 1 \iff h \le \frac{2}{|\lambda|}`;

  readonly introTexto = String.raw`Para resolver el problema de valor inicial $y' = f(t, y),\; y(t_0) = y_0$, se parte del punto conocido y se avanza en línea recta siguiendo la pendiente local en tramos de tamaño $h$.`;
  readonly formulaDescripcion = String.raw`La nueva ordenada suma el incremento $h\,k_1$ usando la tangente en $(t_n, y_n)$.`;
  readonly formulaNota = String.raw`Orden $1$ global · estabilidad lineal: $h \le \frac{2}{|\lambda|}$`;

  readonly flujoTexto1 = String.raw`Estado conocido al inicio del paso $n$, partiendo de $(t_0, y_0)$.`;
  readonly flujoTexto2 = String.raw`La EDO entrega la derivada instantánea en ese mismo punto.`;
  readonly flujoTexto3 = String.raw`Se avanza por la recta tangente hasta $t_{n+1} = t_n + h$.`;

  readonly fundamentoTaylorTexto = String.raw`Al truncar el desarrollo de Taylor tras el término lineal se obtiene un error local de orden $O(h^2)$ en cada paso. Al acumular $N = \frac{t_f - t_0}{h}$ pasos sobre el intervalo $[t_0, t_f]$, el error global queda de orden $O(h)$: si $h$ se reduce a la mitad, el error final también se reduce cerca de la mitad.`;
  readonly fundamentoEstabilidadTexto = String.raw`En problemas rígidos como $y' = \lambda y$ ($\lambda < 0$), el tamaño de paso no solo controla la precisión, sino la estabilidad del método:`;
  readonly convergenciaTexto = String.raw`Euler explícito conviene para comprender la idea geométrica de integración paso a paso y en ecuaciones suaves sobre intervalos cortos. Cuando necesites alta precisión o enfrentes un problema rígido donde $\frac{2}{|\lambda|}$ obliga a usar un $h$ diminuto, conviene comparar contra Runge-Kutta de orden $4$ o emplear un método implícito.`;

  readonly casoId = signal<CasoDemoEuler['id']>('exponencial');
  readonly pasoH = signal<number>(CASOS_DEMO[0].pasoDefecto);
  readonly paso = signal<number>(0);

  readonly casoActivo = computed<CasoDemoEuler>(
    () => this.casos.find((c) => c.id === this.casoId()) ?? this.casos[0],
  );

  readonly resultado = computed(() => {
    const c = this.casoActivo();
    return eulerExplicito({
      f: c.f,
      t0: c.t0,
      y0: c.y0,
      h: this.pasoH(),
      tFin: c.tFin,
      exacta: c.exacta,
    });
  });

  readonly filas = computed<readonly FilaEuler[]>(() => this.resultado().filas);
  readonly totalPasos = computed(() => Math.max(0, this.filas().length - 1));
  readonly terminado = computed(() => this.paso() >= this.totalPasos());

  readonly filasVisibles = computed<readonly FilaEuler[]>(() =>
    this.filas().slice(0, this.paso() + 1),
  );

  readonly actual = computed<FilaEuler | undefined>(() => this.filasVisibles().at(-1));
  readonly filaAnterior = computed<FilaEuler | undefined>(() => {
    const idx = this.paso();
    return idx > 0 ? this.filas()[idx - 1] : undefined;
  });

  readonly factorEstabilidad = computed<number | null>(() => {
    const lambda = this.casoActivo().lambda;
    if (lambda === undefined) return null;
    return Math.abs(1 + this.pasoH() * lambda);
  });

  readonly esEstable = computed<boolean>(() => {
    const factor = this.factorEstabilidad();
    return factor === null ? true : factor <= 1 + 1e-12;
  });

  readonly estabilidadChipTexto = computed<string>(() => {
    const lambda = this.casoActivo().lambda;
    const factor = this.factorEstabilidad();
    if (lambda === undefined || factor === null) return '';
    const hMax = 2 / Math.abs(lambda);
    return this.esEstable()
      ? String.raw`Estable: $|1 + h\lambda| = ${texNum(factor, 3)} \le 1$ ($h \le ${texNum(hMax, 2)}$)`
      : String.raw`Inestable: $|1 + h\lambda| = ${texNum(factor, 3)} > 1$ ($h > ${texNum(hMax, 2)}$)`;
  });

  readonly escala = computed(() => {
    const c = this.casoActivo();
    const ys: number[] = [];
    for (let i = 0; i <= 40; i++) {
      const t = c.t0 + ((c.tFin - c.t0) * i) / 40;
      const ye = c.exacta(t);
      if (Number.isFinite(ye)) ys.push(ye);
    }
    for (const fila of this.filas()) {
      const yNum = Number(fila.y);
      if (Number.isFinite(yNum)) ys.push(yNum);
    }
    return escalaEdoSvg(c.t0, c.tFin, ys);
  });

  readonly campo = computed(() => campoDireccionesSvg(this.casoActivo().f, this.escala()));

  readonly curvaExacta = computed(() =>
    curvaExactaPath(this.casoActivo().exacta, this.escala()),
  );

  readonly poligonal = computed(() =>
    poligonalPath(
      this.filasVisibles().map((f) => ({ t: Number(f.t), y: Number(f.y) })),
      this.escala(),
    ),
  );

  readonly nodosVisibles = computed(() => {
    const esc = this.escala();
    return this.filasVisibles().map((f) => ({
      n: Number(f.n),
      cx: Number(esc.pt(Number(f.t)).toFixed(2)),
      cy: Number(esc.py(Number(f.y)).toFixed(2)),
    }));
  });

  readonly saltoGeometria = computed(() => {
    const n = this.paso();
    const ant = this.filaAnterior();
    const act = this.actual();
    if (n <= 0 || !ant || !act) return null;

    const esc = this.escala();
    const x1 = esc.pt(Number(ant.t));
    const y1 = esc.py(Number(ant.y));
    const x2 = esc.pt(Number(act.t));
    const y2 = esc.py(Number(act.y));
    const yExactaPx = esc.py(Number(act.exacta));

    return {
      x1: Number(x1.toFixed(2)),
      y1: Number(y1.toFixed(2)),
      x2: Number(x2.toFixed(2)),
      y2: Number(y2.toFixed(2)),
      yExactaPx: Number(yExactaPx.toFixed(2)),
      trianguloPoints: `${x1.toFixed(2)},${y1.toFixed(2)} ${x2.toFixed(2)},${y1.toFixed(2)} ${x2.toFixed(2)},${y2.toFixed(2)}`,
    };
  });

  readonly formulaPasoTex = computed<string>(() => {
    const c = this.casoActivo();
    const n = this.paso();
    const act = this.actual();
    const ant = this.filaAnterior();
    if (!act) return this.texFormulaPrincipal;

    if (n === 0 || !ant) {
      const t0 = Number(act.t);
      const y0 = Number(act.y);
      const k1 = Number(act.k1);
      return String.raw`(t_0, y_0) = (${texNum(t0, 3)}, ${texNum(y0, 4)}), \qquad k_1 = f(t_0, y_0) = ${texNum(k1, 4)}`;
    }

    const tAnt = Number(ant.t);
    const yAnt = Number(ant.y);
    const k1 = Number(ant.k1);
    const tAct = Number(act.t);
    const yAct = Number(act.y);
    const hEfectivo = tAct - tAnt;

    return String.raw`k_1 = f(${texNum(tAnt, 3)}, ${texNum(yAnt, 4)}) = ${texNum(k1, 4)}, \qquad y_{${n}} = ${texNum(yAnt, 4)} + ${texNum(hEfectivo, 3)} \cdot (${texNum(k1, 4)}) = ${texNum(yAct, 5)}`;
  });

  readonly pendienteIndicador = computed<string>(() => {
    const act = this.actual();
    const ant = this.filaAnterior();
    if (this.paso() === 0) return fmtEdo(act?.k1, 4);
    return fmtEdo(ant?.k1, 4);
  });

  readonly mensaje = computed<string>(() => {
    const n = this.paso();
    const total = this.totalPasos();
    const act = this.actual();
    const estable = this.esEstable();
    const c = this.casoActivo();

    if (!act) return 'Pulsa «Siguiente paso» para iniciar la integración.';

    if (n === 0) {
      if (!estable && c.lambda !== undefined) {
        return String.raw`Advertencia de inestabilidad: con $h = ${texNum(this.pasoH(), 2)}$ y $\lambda = ${texNum(c.lambda, 1)}$, $|1 + h\lambda| > 1$. Pulsa «Siguiente paso» para observar cómo oscila la poligonal.`;
      }
      return String.raw`Inicio en $(t_0, y_0) = (${texNum(c.t0, 2)}, ${texNum(c.y0, 2)})$ con $h = ${texNum(this.pasoH(), 2)}$. Pulsa «Siguiente paso» para trazar la primera tangente.`;
    }

    if (!estable) {
      return this.terminado()
        ? String.raw`Integración finalizada con paso inestable: en $t = ${texNum(Number(act.t), 3)}$, la aproximación osciló hasta $y_{${n}} = ${texNum(Number(act.y), 4)}$ frente al valor exacto $${texNum(Number(act.exacta), 4)}$.`
        : String.raw`Paso ${n} de ${total}: el factor de amplificación supera $1$ y la poligonal alterna de signo alejándose de la solución exacta.`;
    }

    if (this.terminado()) {
      return String.raw`Completado en $t_f = ${texNum(Number(act.t), 3)}$: $y_{${n}} = ${texNum(Number(act.y), 5)}$, exacto $${texNum(Number(act.exacta), 5)}$, error absoluto $|y_{${n}} - y(t_{${n}})| = ${texNum(Number(act.error), 5)}$.`;
    }

    return String.raw`Paso ${n} de ${total}: en $t_{${n}} = ${texNum(Number(act.t), 3)}$, la tangente lleva a $y_{${n}} = ${texNum(Number(act.y), 4)}$ con error $${texNum(Number(act.error), 5)}$.`;
  });

  readonly maxErrorSerie = computed<number>(() => {
    let maximo = 0;
    for (const f of this.filas()) {
      const err = Number(f.error);
      if (Number.isFinite(err) && err > maximo) maximo = err;
    }
    return maximo > 1e-12 ? maximo : 1;
  });

  readonly barrasError = computed<readonly BarraErrorSvg[]>(() => {
    const totalNodos = Math.max(1, this.filas().length);
    const izq = 54;
    const der = 580;
    const baseY = 104;
    const alturaMax = 84;
    const anchoSlot = (der - izq) / totalNodos;
    const anchoBarra = Math.min(34, Math.max(10, anchoSlot * 0.62));
    const maxErr = this.maxErrorSerie();
    const pasoActual = this.paso();

    return this.filasVisibles().map((f, idx) => {
      const err = Number(f.error);
      const seguro = Number.isFinite(err) ? Math.max(0, err) : 0;
      const alto = Number(((seguro / maxErr) * alturaMax).toFixed(2));
      const centroX = izq + (idx + 0.5) * anchoSlot;
      return {
        n: Number(f.n),
        x: Number((centroX - anchoBarra / 2).toFixed(2)),
        y: Number((baseY - alto).toFixed(2)),
        ancho: Number(anchoBarra.toFixed(2)),
        alto,
        labelX: Number(centroX.toFixed(2)),
        error: seguro,
        activa: idx === pasoActual,
      };
    });
  });

  readonly etiquetaEjeY = computed<number | null>(() => {
    const esc = this.escala();
    return esc.ymin <= 0 && esc.ymax >= 0 ? esc.py(0) : null;
  });

  seleccionarCaso(id: CasoDemoEuler['id']): void {
    const encontrado = this.casos.find((c) => c.id === id);
    if (!encontrado) return;
    this.casoId.set(id);
    this.pasoH.set(encontrado.pasoDefecto);
    this.paso.set(0);
  }

  cambiarH(event: Event): void {
    const valor = Number((event.target as HTMLSelectElement).value);
    if (!Number.isFinite(valor) || valor <= 0) return;
    this.pasoH.set(valor);
    this.paso.set(0);
  }

  anterior(): void {
    this.paso.update((p) => Math.max(0, p - 1));
  }

  siguiente(): void {
    const max = this.totalPasos();
    this.paso.update((p) => Math.min(max, p + 1));
  }

  verTodo(): void {
    this.paso.set(this.totalPasos());
  }

  reiniciar(): void {
    this.paso.set(0);
  }

  fmt(v: number | string | undefined, decimales = 4): string {
    return fmtEdo(v, decimales);
  }

  esFilaActiva(n: number | string): boolean {
    return Number(n) === this.paso();
  }
}
