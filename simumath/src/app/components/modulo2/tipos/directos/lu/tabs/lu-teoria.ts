import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { TEORIA_LU } from '../lu.contenido';
import { MathFormula } from '../../../../../../shared/math/math';
import { MathTexto } from '../../../../../../shared/math/math-texto';
import { GrupoMatrices } from '../../../../../../shared/domain/matriz-vista/grupo-matrices';
import { RecursosTeoria } from '../../../../shared/recursos-teoria/recursos-teoria';
import { RECURSOS_LU } from '../../../../shared/recursos-teoria/recursos-modulo2.data';
import {
  PRESETS_LU_POR_VARIANTE,
  simularLu,
  type FilaHistorialLu,
  type VarianteLu,
} from './lu-demo';

interface CriterioLu {
  titulo: string;
  chip: string;
  chipTipo: 'ok' | 'error' | 'primario';
  explicacion: string;
}

interface OpcionVarianteLu {
  id: VarianteLu;
  etiqueta: string;
}

interface FilaComparativaLu {
  metodo: string;
  factorizacion: string;
  diagonal: string;
  requisito: string;
  sustituciones: string;
  costo: string;
}

/**
 * Pestaña de TEORÍA de la factorización LU (Doolittle, Crout y Cholesky).
 *
 * Laboratorio matricial interactivo con KaTeX (`app-math`, `app-math-texto`,
 * `app-grupo-matrices`) y bloque final de recursos académicos (`app-recursos-teoria`).
 */
@Component({
  selector: 'app-lu-teoria',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MathFormula, MathTexto, GrupoMatrices, RecursosTeoria],
  templateUrl: './lu-teoria.html',
  styleUrl: './lu-teoria.scss',
})
export class LuTeoria {
  readonly teoria = TEORIA_LU;
  readonly recursos = RECURSOS_LU;

  readonly variantes: readonly OpcionVarianteLu[] = [
    { id: 'doolittle', etiqueta: 'Doolittle' },
    { id: 'crout', etiqueta: 'Crout' },
    { id: 'cholesky', etiqueta: 'Cholesky' },
  ];

  readonly variante = signal<VarianteLu>('doolittle');
  readonly presets = computed(() => PRESETS_LU_POR_VARIANTE[this.variante()]);
  readonly presetIndex = signal(0);
  readonly paso = signal(0);

  readonly simulacion = computed(() =>
    simularLu(this.presets()[this.presetIndex()] ?? this.presets()[0]),
  );
  readonly totalPasos = computed(() => this.simulacion().pasos.length - 1);
  readonly actual = computed(
    () => this.simulacion().pasos[this.paso()] ?? this.simulacion().pasos[0],
  );
  readonly terminado = computed(() => this.paso() >= this.totalPasos());
  readonly historial = computed<FilaHistorialLu[]>(() =>
    this.simulacion()
      .pasos.slice(1, this.paso() + 1)
      .flatMap((p) => (p.historial ? [p.historial] : [])),
  );

  // Fórmulas de cabecera y flujo general
  readonly formulaPrincipal = String.raw`A = L \cdot U \quad \bigl(A = L \cdot L^{\top}\text{ si es SDP}\bigr)`;
  readonly formulaSustituciones = String.raw`L\mathbf{y} = \mathbf{b} \;\longrightarrow\; U\mathbf{x} = \mathbf{y}`;
  readonly formulaAdelante = String.raw`y_i = \frac{b_i - \sum_{k=1}^{i-1} L_{ik}\,y_k}{L_{ii}}`;
  readonly formulaAtras = String.raw`x_i = \frac{y_i - \sum_{k=i+1}^{n} U_{ik}\,x_k}{U_{ii}}`;
  readonly formulaElementales = String.raw`E_i = I - m_{ik}\,\mathbf{e}_i \mathbf{e}_k^{\top}, \qquad L^{-1}A = U \;\Longrightarrow\; A = L \cdot U`;

  // Fórmulas dedicadas para Doolittle, Crout y Cholesky
  readonly doolittleMatriz = String.raw`A = \begin{bmatrix} 1 & 0 & 0 \\ L_{21} & 1 & 0 \\ L_{31} & L_{32} & 1 \end{bmatrix} \cdot \begin{bmatrix} U_{11} & U_{12} & U_{13} \\ 0 & U_{22} & U_{23} \\ 0 & 0 & U_{33} \end{bmatrix}`;
  readonly doolittleU = String.raw`U_{kj} = A_{kj} - \sum_{s=1}^{k-1} L_{ks}\,U_{sj} \;\; (j \ge k)`;
  readonly doolittleL = String.raw`L_{ik} = \frac{A_{ik} - \sum_{s=1}^{k-1} L_{is}\,U_{sk}}{U_{kk}} \;\; (i > k), \qquad L_{ii} = 1`;
  readonly doolittleSust = String.raw`y_i = b_i - \sum_{k=1}^{i-1} L_{ik}\,y_k, \qquad x_i = \frac{y_i - \sum_{k=i+1}^{n} U_{ik}\,x_k}{U_{ii}}`;

  readonly croutMatriz = String.raw`A = \begin{bmatrix} L_{11} & 0 & 0 \\ L_{21} & L_{22} & 0 \\ L_{31} & L_{32} & L_{33} \end{bmatrix} \cdot \begin{bmatrix} 1 & U_{12} & U_{13} \\ 0 & 1 & U_{23} \\ 0 & 0 & 1 \end{bmatrix}`;
  readonly croutL = String.raw`L_{ik} = A_{ik} - \sum_{s=1}^{k-1} L_{is}\,U_{sk} \;\; (i \ge k)`;
  readonly croutU = String.raw`U_{kj} = \frac{A_{kj} - \sum_{s=1}^{k-1} L_{ks}\,U_{sj}}{L_{kk}} \;\; (j > k), \qquad U_{ii} = 1`;
  readonly croutSust = String.raw`y_i = \frac{b_i - \sum_{k=1}^{i-1} L_{ik}\,y_k}{L_{ii}}, \qquad x_i = y_i - \sum_{k=i+1}^{n} U_{ik}\,x_k`;

  readonly choleskyRequisito = String.raw`A = A^{\top} \quad \text{y} \quad \mathbf{v}^{\top}A\mathbf{v} > 0 \;\; (\forall\,\mathbf{v} \neq \mathbf{0})`;
  readonly choleskyMatriz = String.raw`A = \begin{bmatrix} L_{11} & 0 & 0 \\ L_{21} & L_{22} & 0 \\ L_{31} & L_{32} & L_{33} \end{bmatrix} \cdot \begin{bmatrix} L_{11} & L_{21} & L_{31} \\ 0 & L_{22} & L_{32} \\ 0 & 0 & L_{33} \end{bmatrix}`;
  readonly choleskyDiag = String.raw`L_{ii} = \sqrt{A_{ii} - \sum_{s=1}^{i-1} L_{is}^{2}} \;\; (L_{ii} > 0)`;
  readonly choleskySub = String.raw`L_{ij} = \frac{A_{ij} - \sum_{s=1}^{j-1} L_{is}\,L_{js}}{L_{jj}} \;\; (i > j)`;
  readonly choleskySust = String.raw`y_i = \frac{b_i - \sum_{k=1}^{i-1} L_{ik}\,y_k}{L_{ii}}, \qquad x_i = \frac{y_i - \sum_{k=i+1}^{n} L_{ki}\,x_k}{L_{ii}}`;

  readonly textoDiferencia =
    'La eliminación gaussiana descarta los multiplicadores al terminar: si cambia el vector $\\mathbf{b}$, hay que triangularizar de nuevo. ' +
    'En cambio, factorizar $A = L \\cdot U$ cuesta $O(n^3)$ una sola vez y cada resolución posterior cuesta solo $O(n^2)$ mediante dos sustituciones triangulares. ' +
    'Para $m$ sistemas con la misma matriz $A$, Gauss cuesta $O(m \\cdot n^3)$ mientras que LU reduce el trabajo a $O(n^3 + m \\cdot n^2)$.';

  readonly criterios: readonly CriterioLu[] = [
    {
      titulo: 'Pivote no nulo ($U_{kk} \\neq 0$ o $L_{kk} \\neq 0$)',
      chip: 'Obligatorio',
      chipTipo: 'ok',
      explicacion:
        'En Doolittle se divide por $U_{kk}$ y en Crout por $L_{kk}$. Si algún pivote resulta cero, la descomposición pura se detiene: si debajo hay coeficientes no nulos basta permutar filas ($PA = LU$); si toda la columna inferior es nula, $A$ es singular.',
    },
    {
      titulo: 'Convención diagonal: Doolittle ($L_{ii} = 1$) vs. Crout ($U_{ii} = 1$)',
      chip: 'Convención',
      chipTipo: 'primario',
      explicacion:
        'Para que $A = L \\cdot U$ sea única con $n^2$ incógnitas, se fija una diagonal unitaria. Doolittle asigna $L_{ii} = 1$ y guarda los multiplicadores en $L$; Crout fija $U_{ii} = 1$ y concentra la escala en $L$. Ambas devuelven la misma solución $\\mathbf{x}$.',
    },
    {
      titulo: 'Requisito simétrica definida positiva en Cholesky',
      chip: 'Cholesky',
      chipTipo: 'error',
      explicacion:
        'Cholesky exige que $A = A^{\\top}$ y $\\mathbf{v}^{\\top}A\\mathbf{v} > 0$ para todo $\\mathbf{v} \\neq \\mathbf{0}$ (menores principales positivos). Si un radicando $A_{ii} - \\sum_{s=1}^{i-1} L_{is}^2$ es menor o igual que cero, no existe $L_{ii} \\in \\mathbb{R}$ positivo y el método se detiene.',
    },
    {
      titulo: 'Reutilización de factores para múltiples lados derechos',
      chip: 'Ahorro clave',
      chipTipo: 'ok',
      explicacion:
        'La factorización depende únicamente de $A$. Una vez calculados $(L, U)$ o $(L, L^{\\top})$, resolver cada nuevo vector $\\mathbf{b}$ solo requiere dos sustituciones triangulares en $O(n^2)$.',
    },
    {
      titulo: 'Residuo $\\|A\\mathbf{x} - \\mathbf{b}\\|_{\\infty}$',
      chip: 'Verificación',
      chipTipo: 'error',
      explicacion:
        'Al finalizar, se evalúa $\\|A\\mathbf{x} - \\mathbf{b}\\|_{\\infty}$ con la matriz original. Un residuo pequeño confirma la validez de $\\mathbf{x}$; si crece en matrices mal condicionadas o con pivotes pequeños, delata pérdida de cifras por redondeo.',
    },
  ];

  readonly comparativaMetodos: readonly FilaComparativaLu[] = [
    {
      metodo: 'Doolittle',
      factorizacion: '$A = L \\cdot U$',
      diagonal: '$L_{ii} = 1$',
      requisito: 'Pivotes $U_{kk} \\neq 0$ (o $PA = LU$)',
      sustituciones: 'Solo en $U\\mathbf{x} = \\mathbf{y}$',
      costo: '$\\approx \\frac{n^3}{3}$',
    },
    {
      metodo: 'Crout',
      factorizacion: '$A = L \\cdot U$',
      diagonal: '$U_{ii} = 1$',
      requisito: 'Pivotes $L_{kk} \\neq 0$ (o $PA = LU$)',
      sustituciones: 'Solo en $L\\mathbf{y} = \\mathbf{b}$',
      costo: '$\\approx \\frac{n^3}{3}$',
    },
    {
      metodo: 'Cholesky',
      factorizacion: '$A = L \\cdot L^{\\top}$',
      diagonal: '$L_{ii} > 0$',
      requisito: '$A$ simétrica definida positiva (SDP)',
      sustituciones: 'En ambas (por $L_{ii}$)',
      costo: '$\\approx \\frac{n^3}{6}$',
    },
  ];

  readonly pasosDoolittle: readonly string[] = [
    'Inicializa $L = I$ ($L_{ii} = 1$) y $U = A$.',
    'Para cada columna $k = 1, \\dots, n-1$, comprueba que $U_{kk} \\neq 0$ y calcula $m_{ik} = \\frac{U_{ik}}{U_{kk}}$ para $i > k$.',
    'Guarda $L_{ik} = m_{ik}$ debajo de la diagonal y reduce $R_i \\leftarrow R_i - m_{ik}\\,R_k$ en $U$.',
    'Resuelve $L\\mathbf{y} = \\mathbf{b}$ hacia adelante sin divisiones y luego $U\\mathbf{x} = \\mathbf{y}$ hacia atrás dividiendo por $U_{ii}$.',
  ];

  readonly pasosCrout: readonly string[] = [
    'Inicializa $L = 0$ y $U = I$ ($U_{ii} = 1$).',
    'Para cada $k = 1, \\dots, n$, calcula primero la columna $k$ de $L$: $L_{ik} = A_{ik} - \\sum_{s=1}^{k-1} L_{is}\\,U_{sk}$ ($i \\ge k$).',
    'Verifica que $L_{kk} \\neq 0$ y calcula la fila $k$ de $U$: $U_{kj} = \\frac{A_{kj} - \\sum_{s=1}^{k-1} L_{ks}\\,U_{sj}}{L_{kk}}$ ($j > k$).',
    'Resuelve $L\\mathbf{y} = \\mathbf{b}$ hacia adelante dividiendo por $L_{ii}$ y $U\\mathbf{x} = \\mathbf{y}$ hacia atrás sin divisiones.',
  ];

  readonly pasosCholesky: readonly string[] = [
    'Verifica que $A$ sea simétrica ($A = A^{\\top}$) y prepara $L$ triangular inferior nula.',
    'Para cada fila $i = 1, \\dots, n$, calcula primero los elementos fuera de la diagonal ($j < i$): $L_{ij} = \\frac{A_{ij} - \\sum_{s=1}^{j-1} L_{is}\\,L_{js}}{L_{jj}}$.',
    'Evalúa el radicando $d_i = A_{ii} - \\sum_{s=1}^{i-1} L_{is}^2$; si $d_i > 0$, asigna $L_{ii} = \\sqrt{d_i}$ (si $d_i \\le 0$, $A$ no es SDP).',
    'Resuelve $L\\mathbf{y} = \\mathbf{b}$ hacia adelante y $L^{\\top}\\mathbf{x} = \\mathbf{y}$ hacia atrás dividiendo por $L_{ii}$.',
  ];

  readonly ventajas: readonly string[] = [
    'Una sola descomposición ($O(n^3)$) permite resolver múltiples vectores $\\mathbf{b}$ en $O(n^2)$ cada uno.',
    'Doolittle y Crout conservan los multiplicadores y producen la misma solución exacta que Gauss en aritmética exacta.',
    'Doolittle evita divisiones en $L\\mathbf{y} = \\mathbf{b}$ ($L_{ii} = 1$), mientras que Crout las evita en $U\\mathbf{x} = \\mathbf{y}$ ($U_{ii} = 1$).',
    'Cholesky reduce a la mitad el costo ($\\approx \\frac{n^3}{6}$) y la memoria (solo almacena $L$), siendo numéricamente estable sin pivoteo para matrices SDP.',
  ];

  readonly limitaciones: readonly string[] = [
    'Para un único vector $\\mathbf{b}$, Doolittle y Crout no ahorran operaciones frente a la eliminación gaussiana directa.',
    'Sin pivoteo ($PA = LU$), Doolittle y Crout fallan ante pivotes nulos ($U_{kk} = 0$ o $L_{kk} = 0$) y amplifican redondeo con pivotes pequeños.',
    'Cholesky es exclusivo para matrices simétricas definidas positivas; falla con radicandos $\\le 0$ y requiere calcular $n$ raíces cuadradas.',
    'Las matrices grandes mal condicionadas ($\\kappa(A)$ elevado) siguen sufriendo pérdida de precisión por redondeo.',
  ];

  readonly recomendaciones: readonly string[] = [
    'Usa Cholesky siempre que $A$ sea simétrica definida positiva: es el método más rápido, estable y económico en memoria.',
    'Elige Doolittle como estándar general cuando quieras reutilizar directamente los multiplicadores de la eliminación gaussiana ($L_{ii} = 1$).',
    'Elige Crout cuando prefieras construir la matriz por columnas de $L$ y filas de $U$ con sustitución hacia atrás libre de divisiones ($U_{ii} = 1$).',
    'Ante pivotes nulos o muy pequeños en matrices no SDP, aplica pivoteo parcial ($PA = LU$) permutando también el vector $\\mathbf{b}$.',
    'Comprueba siempre el residuo $\\|A\\mathbf{x} - \\mathbf{b}\\|_{\\infty}$ al finalizar y evita redondear resultados intermedios.',
  ];

  elegirVariante(variante: VarianteLu): void {
    this.variante.set(variante);
    this.presetIndex.set(0);
    this.paso.set(0);
  }

  elegirPreset(indice: number): void {
    this.presetIndex.set(indice);
    this.paso.set(0);
  }

  siguiente(): void {
    if (!this.terminado()) {
      this.paso.update((p) => p + 1);
    }
  }

  anterior(): void {
    if (this.paso() > 0) {
      this.paso.update((p) => p - 1);
    }
  }

  reiniciar(): void {
    this.paso.set(0);
  }
}
