import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { MathFormula } from '../../../../../../shared/math/math';
import { MathTexto } from '../../../../../../shared/math/math-texto';
import type { Punto } from '../../../../modelos/modulo3.model';
import {
  VIEW_M3,
  fmtM3,
  rectaATex,
  texNumM3,
} from '../../../../shared/datos-svg-escala';
import {
  VISTA_RESIDUOS_MC,
  construirGraficaMinimosCuadrados,
  formulaNormalesMcTex,
  formulaObservacionMcTex,
  formulaVistaGeneralMcTex,
  type FilaPasoMc,
  type PuntoMcSvg,
} from '../../../../shared/ejemplo-minimos-cuadrados/ejemplo-minimos-cuadrados';
import { RECURSOS_MINIMOS_CUADRADOS } from '../../../../shared/recursos-teoria/recursos-modulo3.data';
import { RecursosTeoriaM3 } from '../../../../shared/recursos-teoria/recursos-teoria';
import { TEORIA_MINIMOS_CUADRADOS } from '../minimos-cuadrados.contenido';

interface CasoDemoMc {
  readonly id: 'lineal' | 'outlier' | 'curva';
  readonly etiqueta: string;
  readonly descripcion: string;
  readonly puntos: readonly Punto[];
  readonly evaluarEn: number;
}

const CASOS_DEMO_MC: readonly CasoDemoMc[] = [
  {
    id: 'lineal',
    etiqueta: 'Lineal con ruido (5 pts)',
    descripcion:
      'Datos experimentales con leve dispersión alrededor de una recta: los residuos alternan de signo sin formar patrón.',
    puntos: [
      { x: 2, y: 1.4 },
      { x: 4, y: 2.9 },
      { x: 6, y: 4.3 },
      { x: 8, y: 5.8 },
      { x: 10, y: 7.2 },
    ],
    evaluarEn: 7,
  },
  {
    id: 'outlier',
    etiqueta: 'Con dato atípico (outlier)',
    descripcion:
      'El punto $(5, 3.0)$ se aparta de la tendencia lineal: al elevarse al cuadrado su residuo, su enorme cuadrado $r_5^2$ jala toda la recta.',
    puntos: [
      { x: 1, y: 2.1 },
      { x: 2, y: 4.0 },
      { x: 3, y: 5.9 },
      { x: 4, y: 8.1 },
      { x: 5, y: 3.0 },
    ],
    evaluarEn: 4.5,
  },
  {
    id: 'curva',
    etiqueta: 'Patrón curvo (modelo inadecuado)',
    descripcion:
      'Aunque $r^2$ parezca alto, los datos siguen una curva cuadrática y los residuos dibujan una U clara: el modelo lineal no corresponde.',
    puntos: [
      { x: 0, y: 1 },
      { x: 1, y: 2.1 },
      { x: 2, y: 5.2 },
      { x: 3, y: 10.1 },
      { x: 4, y: 17.0 },
    ],
    evaluarEn: 2.5,
  },
];

interface CriterioAcordeonMc {
  readonly titulo: string;
  readonly etiqueta: string;
  readonly chipClase: string;
  readonly principal: boolean;
  readonly texto: string;
}

const CRITERIOS_ACORDEON_MC: readonly CriterioAcordeonMc[] = [
  {
    titulo: 'Coeficiente de determinación r²',
    etiqueta: 'Bondad global',
    chipClase: 'chip-ok',
    principal: true,
    texto:
      'Mide la proporción de la variación total de $y$ que explica la recta ajustada ($0 \\le r^2 \\le 1$). Por ejemplo, $r^2 = 0.96$ indica que el $96\\%$ de la variabilidad lineal queda explicada, aunque nunca sustituye a la revisión gráfica de los residuos.',
  },
  {
    titulo: 'Coeficiente de correlación r',
    etiqueta: 'Dirección e intensidad',
    chipClase: 'chip-primario',
    principal: false,
    texto:
      'Varía entre $-1$ y $1$. Su signo coincide con la pendiente $a_1$: positivo si $y$ crece con $x$ y negativo si decrece. Valores cercanos a $\\pm 1$ indican fuerte asociación lineal, pero no demuestran causalidad.',
  },
  {
    titulo: 'Error estándar de la estimación s_{y|x}',
    etiqueta: 'Mismas unidades que y',
    chipClase: 'chip-primario',
    principal: false,
    texto:
      'Para $n > 2$, $s_{y\\mid x} = \\sqrt{\\frac{\\sum_{i=1}^{n} r_i^2}{n - 2}}$ cuantifica la dispersión típica de las observaciones alrededor de la recta en las mismas unidades de $y$, lo que permite juzgar si el margen de error es aceptable.',
  },
  {
    titulo: 'Análisis de residuos: detectar curvatura',
    etiqueta: 'Diagnóstico clave',
    chipClase: 'chip-error',
    principal: false,
    texto:
      'Los residuos $r_i = y_i - \\hat{y}_i$ deben distribuirse sin estructura alrededor de cero. Si forman una U, un arco o un abanico, la relación no es lineal o la varianza cambia, incluso cuando $r^2$ supere $0.90$.',
  },
  {
    titulo: 'Sensibilidad a datos atípicos (outliers)',
    etiqueta: 'Cuidado al cuadrado',
    chipClase: 'chip-error',
    principal: false,
    texto:
      'Como la función objetivo $S = \\sum_{i=1}^{n} r_i^2$ eleva cada residuo al cuadrado, una sola medición anómala pesa desproporcionadamente y puede inclinar la recta completa, inflando $s_{y\\mid x}$ y distorsionando las predicciones.',
  },
];

interface PasoAlgoritmoMc {
  readonly titulo: string;
  readonly clase: string;
  readonly texto: string;
}

const PASOS_ALGORITMO_MC: readonly PasoAlgoritmoMc[] = [
  {
    titulo: 'Inspeccionar la nube de puntos',
    clase: 'paso-acento',
    texto:
      'Graficar los pares $(x_i, y_i)$ para verificar que una tendencia lineal sea razonable y detectar posibles valores atípicos antes de ajustar.',
  },
  {
    titulo: 'Construir las columnas auxiliares',
    clase: '',
    texto:
      'Calcular $x_i^2$ y $x_i y_i$ para cada observación y obtener las cuatro sumatorias: $\\sum x_i$, $\\sum y_i$, $\\sum x_i^2$ y $\\sum x_i y_i$.',
  },
  {
    titulo: 'Resolver las ecuaciones normales',
    clase: '',
    texto:
      'Sustituir las sumatorias en las expresiones cerradas para hallar la pendiente $a_1$ y la ordenada al origen $a_0 = \\bar{y} - a_1\\bar{x}$.',
  },
  {
    titulo: 'Calcular residuos y métricas de bondad',
    clase: 'paso-neutro',
    texto:
      'Evaluar $\\hat{y}_i = a_0 + a_1 x_i$ y $r_i = y_i - \\hat{y}_i$ en cada dato para obtener $r$, $r^2$ y el error estándar $s_{y\\mid x}$.',
  },
  {
    titulo: 'Validar residuos antes de predecir',
    clase: 'paso-ok paso-ancho',
    texto:
      'Confirmar que los residuos no dibujen una curva y evitar extrapolar $\\hat{y}(x^*)$ lejos del rango experimental $[x_{\\min}, x_{\\max}]$.',
  },
];

/**
 * Pestaña de teoría interactiva de Mínimos Cuadrados con derivación KaTeX,
 * laboratorio paso a paso en SVG puro (recta, residuos, cuadrados rᵢ²,
 * centroide, predicción y barras de residuos) y recursos académicos.
 */
@Component({
  selector: 'app-minimos-cuadrados-teoria',
  standalone: true,
  imports: [MathFormula, MathTexto, RecursosTeoriaM3],
  templateUrl: './minimos-cuadrados-teoria.html',
  styleUrl: './minimos-cuadrados-teoria.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MinimosCuadradosTeoria {
  readonly teoria = TEORIA_MINIMOS_CUADRADOS;
  readonly recursos = RECURSOS_MINIMOS_CUADRADOS;
  readonly casos = CASOS_DEMO_MC;
  readonly criterios = CRITERIOS_ACORDEON_MC;
  readonly pasosAlgoritmo = PASOS_ALGORITMO_MC;
  readonly vista = VIEW_M3;
  readonly vistaResiduos = VISTA_RESIDUOS_MC;

  readonly texFormulaPrincipal = String.raw`\hat{y} = a_0 + a_1\,x \qquad \min S = \sum_{i=1}^{n}(y_i - \hat{y}_i)^2`;
  readonly texFormulasCerradas = String.raw`a_1 = \frac{n\sum_{i=1}^{n} x_i y_i - \left(\sum_{i=1}^{n} x_i\right)\left(\sum_{i=1}^{n} y_i\right)}{n\sum_{i=1}^{n} x_i^2 - \left(\sum_{i=1}^{n} x_i\right)^2}, \qquad a_0 = \bar{y} - a_1\bar{x}`;
  readonly texDerivadas = String.raw`\frac{\partial S}{\partial a_0} = -2\sum_{i=1}^{n}(y_i - a_0 - a_1 x_i) = 0, \qquad \frac{\partial S}{\partial a_1} = -2\sum_{i=1}^{n} x_i(y_i - a_0 - a_1 x_i) = 0`;
  readonly texSistemaNormal = String.raw`\begin{aligned} n\,a_0 + a_1\sum_{i=1}^{n} x_i &= \sum_{i=1}^{n} y_i \\ a_0\sum_{i=1}^{n} x_i + a_1\sum_{i=1}^{n} x_i^2 &= \sum_{i=1}^{n} x_i y_i \end{aligned}`;
  readonly texMetricas = String.raw`r^2 = \frac{\left(n\sum x_i y_i - \sum x_i \sum y_i\right)^2}{\left(n\sum x_i^2 - (\sum x_i)^2\right)\left(n\sum y_i^2 - (\sum y_i)^2\right)}, \qquad s_{y\mid x} = \sqrt{\frac{\sum_{i=1}^{n} r_i^2}{n - 2}}`;

  readonly casoId = signal<CasoDemoMc['id']>('lineal');
  readonly paso = signal(0);
  readonly mostrarCuadrados = signal(true);

  readonly casoActivo = computed(
    () => this.casos.find((c) => c.id === this.casoId()) ?? this.casos[0],
  );

  readonly modelo = computed(() => {
    const c = this.casoActivo();
    return construirGraficaMinimosCuadrados(c.puntos, c.evaluarEn);
  });

  readonly totalPasos = computed(() => this.modelo().puntosSvg.length + 1);
  readonly terminado = computed(() => this.paso() >= this.totalPasos());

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
    const fNormales = formulaNormalesMcTex(m.resultado);
    if (this.paso() >= this.totalPasos()) {
      return { primaria: fNormales.pendiente, secundaria: fNormales.ordenada };
    }
    return {
      primaria: formulaVistaGeneralMcTex(m.resultado),
      secundaria: fNormales.pendiente,
    };
  });

  readonly mensaje = computed(() => {
    const m = this.modelo();
    const p = this.paso();
    const n = m.puntosSvg.length;
    if (p === 0) {
      return `Vista global (${this.casoActivo().etiqueta}): observa la recta ajustada, el centroide $(\\bar{x}, \\bar{y})$ y los residuos $r_i$. Pulsa «Siguiente paso» para recorrer las $${n}$ observaciones hasta $\\Sigma$.`;
    }
    const activo = this.puntoActivo();
    if (activo) {
      return `Observación $i = ${activo.i}$: $\\hat{y}_{${activo.i}} = ${texNumM3(activo.yhat, 4)}$ frente a $y_{${activo.i}} = ${texNumM3(activo.y, 4)}$, residuo $r_{${activo.i}} = ${texNumM3(activo.residuo, 4)}$ y cuadrado $r_{${activo.i}}^2 = ${texNumM3(activo.residuo * activo.residuo, 4)}$.`;
    }
    const r = m.resultado;
    return `Paso $\\Sigma$ completado: ecuaciones normales resueltas con $${rectaATex(r.a0, r.a1)}$, $r^2 = ${texNumM3(r.r2, 4)}$ y $s_{y\\mid x} = ${texNumM3(r.errorEstandar, 4)}$.`;
  });

  protected fmt(v: number | undefined, dec = 4): string {
    return fmtM3(v, dec);
  }

  seleccionarCaso(id: CasoDemoMc['id']): void {
    this.casoId.set(id);
    this.paso.set(0);
  }

  cambiarMostrarCuadrados(evento: Event): void {
    const input = evento.target as HTMLInputElement | null;
    this.mostrarCuadrados.set(Boolean(input?.checked));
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
