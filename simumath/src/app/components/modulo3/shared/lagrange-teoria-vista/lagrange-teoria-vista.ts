import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { MathFormula } from '../../../../shared/math/math';
import { MathTexto } from '../../../../shared/math/math-texto';
import type { Punto } from '../../modelos/modulo3.model';
import {
  baseLagrange,
  lagrange,
  polinomioLagrange,
  type ResultadoLagrange,
} from '../../tipos/interpolacion/lagrange/lagrange.algoritmo';
import {
  VIEW_M3,
  baseLagrangeNumericaTex,
  baseLagrangeTex,
  curvaFuncionPath,
  escalaDatosSvg,
  fmtM3,
  polinomioATex,
  texNumM3,
} from '../datos-svg-escala';
import { RECURSOS_LAGRANGE } from '../recursos-teoria/recursos-modulo3.data';
import { RecursosTeoriaM3 } from '../recursos-teoria/recursos-teoria';

export interface CasoDidacticoLagrange {
  readonly id: string;
  readonly etiqueta: string;
  readonly descripcion: string;
  readonly puntos: readonly Punto[];
  readonly evaluarEn: number;
  readonly exacta: (x: number) => number;
  readonly exactaTex: string;
  readonly esRunge: boolean;
}

export interface FilaTablaLagrangeVista {
  readonly i: number;
  readonly xi: number;
  readonly yi: number;
  readonly li: number;
  readonly aporte: number;
  readonly calculado: boolean;
  readonly activo: boolean;
}

export interface PasoAlgoritmoLagrange {
  readonly titulo: string;
  readonly texto: string;
  readonly clase: string;
}

export interface CriterioDiagnosticoLagrange {
  readonly titulo: string;
  readonly tex?: string;
  readonly etiqueta: string;
  readonly chipClase: string;
  readonly principal: boolean;
  readonly texto: string;
}

function crearPuntosRunge(cantidad = 7): Punto[] {
  return Array.from({ length: cantidad }, (_, k) => {
    const x = -1 + (2 * k) / (cantidad - 1);
    const y = 1 / (1 + 25 * x * x);
    return { x, y };
  });
}

const CASOS_LAGRANGE: readonly CasoDidacticoLagrange[] = [
  {
    id: 'ln',
    etiqueta: 'ln(x) (3 nodos)',
    descripcion:
      'Aproximación cuadrática de $f(x) = \\ln(x)$ con tres nodos en $[1, 3]$ y evaluación en $x^* = 2.5$.',
    puntos: [
      { x: 1, y: 0 },
      { x: 2, y: 0.6931 },
      { x: 3, y: 1.0986 },
    ],
    evaluarEn: 2.5,
    exacta: (x: number) => Math.log(x),
    exactaTex: String.raw`\ln(x)`,
    esRunge: false,
  },
  {
    id: 'cuadratica',
    etiqueta: 'Cuadrática exacta (3 nodos)',
    descripcion:
      'Tres puntos sobre $f(x) = x^2 + x + 1$: como el grado del polinomio coincide, Lagrange lo reproduce exactamente en todo el intervalo.',
    puntos: [
      { x: 0, y: 1 },
      { x: 1, y: 3 },
      { x: 3, y: 13 },
    ],
    evaluarEn: 2,
    exacta: (x: number) => x * x + x + 1,
    exactaTex: String.raw`x^2 + x + 1`,
    esRunge: false,
  },
  {
    id: 'runge',
    etiqueta: 'Fenómeno de Runge (7 nodos)',
    descripcion:
      'Siete nodos equidistantes en $[-1, 1]$ de $f(x) = \\frac{1}{1 + 25x^2}$: el polinomio coincide en los nodos, pero oscila con fuerza cerca de los extremos.',
    puntos: crearPuntosRunge(7),
    evaluarEn: 0.85,
    exacta: (x: number) => 1 / (1 + 25 * x * x),
    exactaTex: String.raw`\frac{1}{1 + 25x^2}`,
    esRunge: true,
  },
];

function sumaParcialLagrange(puntos: readonly Punto[], cantidad: number, x: number): number {
  let suma = 0;
  for (let m = 0; m < cantidad; m++) {
    suma += puntos[m].y * baseLagrange(puntos, m, x);
  }
  return suma;
}

/**
 * Vista interactiva de teoría para la interpolación polinómica de Lagrange
 * con fórmulas en KaTeX y gráfica SVG pura.
 */
@Component({
  selector: 'app-lagrange-teoria-vista',
  standalone: true,
  imports: [MathFormula, MathTexto, RecursosTeoriaM3],
  templateUrl: './lagrange-teoria-vista.html',
  styleUrl: './lagrange-teoria-vista.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LagrangeTeoriaVista {
  readonly vista = VIEW_M3;
  readonly casos = CASOS_LAGRANGE;
  readonly recursos = RECURSOS_LAGRANGE;

  readonly casoId = signal<string>(CASOS_LAGRANGE[0].id);
  readonly paso = signal(0);
  readonly mostrarAporte = signal(true);

  readonly texFormulaPrincipal = String.raw`P(x) = \sum_{i=0}^{n} y_i\,L_i(x)`;
  readonly texBaseGeneral = String.raw`L_i(x) = \prod_{\substack{0 \le j \le n \\ j \ne i}} \frac{x - x_j}{x_i - x_j}`;
  readonly texErrorInterpolacion = String.raw`f(x) - P(x) = \frac{f^{(n+1)}(\xi)}{(n+1)!}\prod_{i=0}^{n}(x - x_i)`;

  readonly introTexto =
    'Dados $n+1$ puntos $(x_0, y_0), \\dots, (x_n, y_n)$ con abscisas distintas, existe un único polinomio $P(x)$ de grado $\\le n$ que pasa exactamente por todos ellos. Lagrange lo construye directamente mediante bases cardinales $L_i(x)$ sin necesidad de plantear ni resolver un sistema lineal.';

  readonly formulaBaseTexto =
    'Cada base cardinal cumple $L_i(x) = \\prod_{\\substack{0 \\le j \\le n \\\\ j \\ne i}} \\frac{x - x_j}{x_i - x_j}$.';

  readonly fundamentoUnicidadTexto =
    'Si existieran dos polinomios $P(x)$ y $Q(x)$ de grado $\\le n$ que interpolan los mismos $n+1$ nodos, su diferencia $D(x) = P(x) - Q(x)$ tendría grado $\\le n$ y al menos $n+1$ raíces en $x_0, \\dots, x_n$. Por el teorema fundamental del álgebra, $D(x) \\equiv 0$ y el polinomio es único. Además, cada base verifica la propiedad cardinal $L_i(x_j) = \\delta_{ij}$ ($1$ si $i=j$, $0$ si $i\\ne j$), garantizando $P(x_j) = y_j$.';

  readonly fundamentoErrorTexto =
    'Si $f$ posee $n+1$ derivadas continuas en el intervalo que contiene a los nodos y a $x$, existe $\\xi$ en dicho intervalo tal que el residuo de interpolación es:';

  readonly fundamentoAdvertenciaTexto =
    'Precaución: fuera del intervalo $[x_0, x_n]$ (extrapolación) el producto $\\prod (x - x_i)$ crece con rapidez y las estimaciones pierden confiabilidad. Asimismo, al aumentar el grado sobre nodos equidistantes puede aparecer el fenómeno de Runge: oscilaciones severas cerca de los extremos aunque el error en los nodos siga siendo cero.';

  readonly criteriosDiagnostico: readonly CriterioDiagnosticoLagrange[] = [
    {
      titulo: 'Propiedad cardinal',
      tex: String.raw`\delta_{ij}`,
      etiqueta: 'Base exacta',
      chipClase: 'chip-ok',
      principal: true,
      texto:
        'Cada polinomio base satisface $L_i(x_i) = 1$ y $L_i(x_j) = 0$ para todo $j \\ne i$. Así el aporte de $y_i$ se activa únicamente en su nodo.',
    },
    {
      titulo: 'Grado del polinomio',
      etiqueta: 'Grado ≤ n',
      chipClase: 'chip-primario',
      principal: false,
      texto:
        'Con $n+1$ puntos distintos se obtiene un polinomio de grado a lo sumo $n$. Si los datos provienen de un polinomio de grado $\\le n$, la coincidencia es exacta en todo punto.',
    },
    {
      titulo: 'Error en los nodos',
      etiqueta: 'Control = 0',
      chipClase: 'chip-ok',
      principal: false,
      texto:
        'Por construcción, $P(x_i) - y_i = 0$ en cada nodo (salvo redondeo numérico del orden de $10^{-14}$). Sirve como verificación inmediata de cálculo.',
    },
    {
      titulo: 'Fenómeno de Runge y extrapolación',
      etiqueta: 'Alerta',
      chipClase: 'chip-error',
      principal: false,
      texto:
        'Interpolar con muchos nodos equidistantes puede provocar oscilaciones fuertes en los bordes, y extrapolar lejos de $[x_{\\min}, x_{\\max}]$ amplifica el error polinómico.',
    },
  ];

  readonly pasosAlgoritmo: readonly PasoAlgoritmoLagrange[] = [
    {
      titulo: 'Verificar nodos distintos',
      texto:
        'Confirmar que existen al menos dos puntos y que todas las abscisas $x_i$ son distintas ($x_i \\ne x_j$) para evitar divisiones entre cero.',
      clase: '',
    },
    {
      titulo: 'Armar las bases cardinales',
      texto:
        'Para cada índice $i = 0, \\dots, n$, formar $L_i(x) = \\prod_{j \\ne i} \\frac{x - x_j}{x_i - x_j}$ con los $n$ factores lineales restantes.',
      clase: 'paso-acento',
    },
    {
      titulo: 'Ponderar por las ordenadas',
      texto:
        'Evaluar cada base en $x^*$ y calcular el aporte individual $y_i\\,L_i(x^*)$ correspondiente a cada dato medido.',
      clase: '',
    },
    {
      titulo: 'Sumar los aportes',
      texto:
        'Acumular todos los términos para obtener $P(x^*) = \\sum_{i=0}^{n} y_i\\,L_i(x^*)$ o su forma polinómica expandida.',
      clase: 'paso-ok',
    },
    {
      titulo: 'Validar en los nodos y revisar el trazo',
      texto:
        'Comprobar que $P(x_i) = y_i$ en todos los nodos y graficar el polinomio completo para descartar oscilaciones de Runge o extrapolaciones riesgosas.',
      clase: 'paso-error paso-ancho',
    },
  ];

  readonly ventajas: readonly string[] = [
    'Fórmula cerrada y directa: no requiere plantear ni resolver sistemas de ecuaciones lineales.',
    'Garantiza exactitud en todos los nodos conocidos cuando los datos son confiables.',
    'Permite aislar e interpretar fácilmente el peso relativo $L_i(x^*)$ de cada dato.',
    'Simple de implementar y verificar mediante la propiedad cardinal $\\delta_{ij}$.',
  ];

  readonly limitaciones: readonly string[] = [
    'Agregar o quitar un punto obliga a recalcular todas las bases $L_i(x)$ desde cero.',
    'Con muchos nodos equidistantes surge el fenómeno de Runge en los extremos del intervalo.',
    'No admite abscisas repetidas ($x_i = x_j$) ni es adecuado para extrapolar lejos de los datos.',
    'Si los datos tienen ruido experimental, forzar el paso por cada punto sobreajusta el error.',
  ];

  readonly recomendaciones: readonly string[] = [
    'Emplear Lagrange con conjuntos pequeños y precisos ($3$ a $6$ puntos) dentro del rango observado.',
    'Si necesitas añadir nodos incrementalmente, considerar diferencias divididas de Newton.',
    'Para evitar el fenómeno de Runge con grados altos, usar nodos de Chebyshev o splines por tramos.',
    'Cuando los datos provienen de mediciones con incertidumbre, preferir ajuste por mínimos cuadrados.',
  ];

  readonly casoActivo = computed<CasoDidacticoLagrange>(
    () => this.casos.find((c) => c.id === this.casoId()) ?? this.casos[0],
  );

  readonly puntos = computed(() => this.casoActivo().puntos);
  readonly totalPasos = computed(() => this.puntos().length);
  readonly terminado = computed(() => this.paso() >= this.totalPasos());

  readonly resultado = computed<ResultadoLagrange>(() =>
    lagrange({ puntos: this.puntos(), evaluarEn: this.casoActivo().evaluarEn }),
  );

  readonly polinomioFn = computed(() => polinomioLagrange(this.puntos()));
  readonly polinomioTex = computed(() => polinomioATex(this.resultado().coeficientes));

  readonly dominio = computed(() => {
    const pts = this.puntos();
    const xs = pts.map((p) => p.x);
    const xEval = this.casoActivo().evaluarEn;
    const minDatos = Math.min(...xs, xEval);
    const maxDatos = Math.max(...xs, xEval);
    const span = Math.max(maxDatos - minDatos, 1);
    const margen = this.casoActivo().esRunge ? span * 0.05 : span * 0.08;
    return {
      minDatos,
      maxDatos,
      xMin: minDatos - margen,
      xMax: maxDatos + margen,
    };
  });

  readonly escala = computed(() => {
    const caso = this.casoActivo();
    const { minDatos, maxDatos, xMin, xMax } = this.dominio();
    const pFn = this.polinomioFn();
    const valoresY: number[] = caso.puntos.map((p) => p.y);

    const valEval = this.resultado().valor;
    if (valEval !== undefined && Number.isFinite(valEval)) {
      valoresY.push(valEval);
    }

    const muestras = 80;
    for (let k = 0; k <= muestras; k++) {
      const x = minDatos + ((maxDatos - minDatos) * k) / muestras;
      const yp = pFn(x);
      if (Number.isFinite(yp)) valoresY.push(yp);
      const ye = caso.exacta(x);
      if (Number.isFinite(ye)) valoresY.push(ye);
    }

    return escalaDatosSvg(xMin, xMax, valoresY, this.vista);
  });

  readonly ejeCeroX = computed<number | null>(() => {
    const esc = this.escala();
    return esc.xmin <= 0 && esc.xmax >= 0 ? Number(esc.px(0).toFixed(2)) : null;
  });

  readonly ejeCeroY = computed<number | null>(() => {
    const esc = this.escala();
    return esc.ymin <= 0 && esc.ymax >= 0 ? Number(esc.py(0).toFixed(2)) : null;
  });

  readonly curvaExactaPath = computed(() => {
    const { xMin, xMax } = this.dominio();
    return curvaFuncionPath(this.casoActivo().exacta, xMin, xMax, this.escala(), 220);
  });

  readonly curvaPolinomioPath = computed(() => {
    const { xMin, xMax } = this.dominio();
    return curvaFuncionPath(this.polinomioFn(), xMin, xMax, this.escala(), 220);
  });

  readonly curvaParcialPath = computed(() => {
    const k = this.paso();
    if (k < 1 || k >= this.totalPasos()) return '';
    const pts = this.puntos();
    const { xMin, xMax } = this.dominio();
    return curvaFuncionPath((x) => sumaParcialLagrange(pts, k, x), xMin, xMax, this.escala(), 220);
  });

  readonly curvaAportePath = computed(() => {
    const k = this.paso();
    if (k < 1 || !this.mostrarAporte()) return '';
    const idx = k - 1;
    const pts = this.puntos();
    const { xMin, xMax } = this.dominio();
    const yi = pts[idx].y;
    return curvaFuncionPath((x) => yi * baseLagrange(pts, idx, x), xMin, xMax, this.escala(), 220);
  });

  readonly nodosSvg = computed(() => {
    const esc = this.escala();
    const k = this.paso();
    return this.puntos().map((p, idx) => ({
      i: idx,
      x: p.x,
      y: p.y,
      cx: Number(esc.px(p.x).toFixed(2)),
      cy: Number(esc.py(p.y).toFixed(2)),
      sumado: idx < k,
      activo: idx === k - 1,
    }));
  });

  readonly evalSvg = computed(() => {
    const val = this.resultado().valor;
    const xEval = this.casoActivo().evaluarEn;
    if (val === undefined || !Number.isFinite(val)) return null;
    const esc = this.escala();
    const k = this.paso();
    const parcial =
      k >= 1 && k < this.totalPasos()
        ? sumaParcialLagrange(this.puntos(), k, xEval)
        : null;
    return {
      x: xEval,
      y: val,
      cx: Number(esc.px(xEval).toFixed(2)),
      cy: Number(esc.py(val).toFixed(2)),
      parcialY: parcial,
      parcialCy:
        parcial !== null && Number.isFinite(parcial) ? Number(esc.py(parcial).toFixed(2)) : null,
    };
  });

  readonly filasTabla = computed<readonly FilaTablaLagrangeVista[]>(() => {
    const k = this.paso();
    const filas = this.resultado().filas;
    return this.puntos().map((p, idx) => ({
      i: idx,
      xi: p.x,
      yi: p.y,
      li: filas[idx]?.li ?? Number.NaN,
      aporte: filas[idx]?.aporte ?? Number.NaN,
      calculado: idx < k,
      activo: idx === k - 1,
    }));
  });

  readonly filaActiva = computed<FilaTablaLagrangeVista | null>(() => {
    const k = this.paso();
    if (k < 1) return null;
    return this.filasTabla()[k - 1] ?? null;
  });

  readonly sumaAcumulada = computed<number | undefined>(() => {
    const k = this.paso();
    if (k < 1) return undefined;
    const filas = this.filasTabla().slice(0, k);
    return filas.reduce((acc, f) => acc + (Number.isFinite(f.aporte) ? f.aporte : 0), 0);
  });

  readonly baseSimbolicaTex = computed(() => {
    const k = this.paso();
    if (k < 1) return '';
    return baseLagrangeTex(this.puntos(), k - 1);
  });

  readonly baseNumericaTex = computed(() => {
    const k = this.paso();
    const activa = this.filaActiva();
    if (k < 1 || !activa) return '';
    return baseLagrangeNumericaTex(
      this.puntos(),
      k - 1,
      this.casoActivo().evaluarEn,
      activa.li,
    );
  });

  readonly aporteTex = computed(() => {
    const activa = this.filaActiva();
    if (!activa) return '';
    const xStr = texNumM3(this.casoActivo().evaluarEn, 4);
    const yiStr = texNumM3(activa.yi, 4);
    const liStr = texNumM3(activa.li, 5);
    const apStr = texNumM3(activa.aporte, 5);
    return String.raw`y_{${activa.i}}\,L_{${activa.i}}(${xStr}) = ${yiStr} \cdot \left(${liStr}\right) = ${apStr}`;
  });

  readonly acumuladoTex = computed(() => {
    const k = this.paso();
    const suma = this.sumaAcumulada();
    if (k < 1 || suma === undefined) return '';
    const xStr = texNumM3(this.casoActivo().evaluarEn, 4);
    const prefix = k === this.totalPasos() ? `P(${xStr})` : `S_{${k}}(${xStr})`;
    return String.raw`${prefix} = \sum_{m=0}^{${k - 1}} y_m\,L_m(${xStr}) = ${texNumM3(suma, 5)}`;
  });

  readonly listaNodosTex = computed(() => {
    const pts = this.puntos();
    const pares = pts.map((p, idx) => `(${texNumM3(p.x, 3)},\\,${texNumM3(p.y, 4)})_${idx}`);
    return String.raw`\text{Nodos: } ${pares.join(',\\; ')}`;
  });

  readonly mensaje = computed(() => {
    const caso = this.casoActivo();
    const k = this.paso();
    const total = this.totalPasos();
    const xEval = caso.evaluarEn;

    if (k === 0) {
      return `Planteamiento listo: $${total}$ nodos distintos generan un polinomio de grado $\\le ${total - 1}$ para estimar en $x^* = ${texNumM3(xEval, 4)}$. Pulsa «Siguiente paso» para sumar el aporte de cada base.`;
    }

    const activa = this.filaActiva()!;
    const suma = this.sumaAcumulada() ?? 0;

    if (k < total) {
      return `Nodo $i = ${activa.i}$ ($x_{${activa.i}} = ${texNumM3(activa.xi, 3)}$): la base vale $L_{${activa.i}}(${texNumM3(xEval, 4)}) = ${texNumM3(activa.li, 5)}$ y aporta $${texNumM3(activa.aporte, 5)}$. La suma parcial acumulada es $S_{${k}}(${texNumM3(xEval, 4)}) = ${texNumM3(suma, 5)}$.`;
    }

    const exactVal = caso.exacta(xEval);
    const errEval = Math.abs(suma - exactVal);
    if (caso.esRunge) {
      return `Completado ($P(${texNumM3(xEval, 4)}) = ${texNumM3(suma, 5)}$ frente al valor real $f(${texNumM3(xEval, 4)}) = ${texNumM3(exactVal, 5)}$). Aunque pasa por los $7$ nodos, la diferencia cerca del extremo es $${texNumM3(errEval, 4)}$ debido al fenómeno de Runge.`;
    }

    return `Completado: $P(${texNumM3(xEval, 4)}) = ${texNumM3(suma, 5)}$ (valor exacto $${texNumM3(exactVal, 5)}$, diferencia $${texNumM3(errEval, 5)}$; error máximo en los nodos $${texNumM3(this.resultado().errorEnNodos, 2)}$).`;
  });

  protected fmt(v: number | undefined, dec = 4): string {
    return fmtM3(v, dec);
  }

  protected seleccionarCaso(id: string): void {
    this.casoId.set(id);
    this.paso.set(0);
  }

  protected cambiarMostrarAporte(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    this.mostrarAporte.set(Boolean(target?.checked));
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
