import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  formatearResiduo,
} from '../../../../../../shared/domain/numerico/matriz';
import {
  GrupoMatrices,
  type MatrizPresentada,
} from '../../../../../../shared/domain/matriz-vista/grupo-matrices';
import { MatrizVista } from '../../../../../../shared/domain/matriz-vista/matriz-vista';
import { MathFormula } from '../../../../../../shared/math/math';
import { MathTexto } from '../../../../../../shared/math/math-texto';
import { RecursosTeoria } from '../../../../shared/recursos-teoria/recursos-teoria';
import { RECURSOS_GAUSS } from '../../../../shared/recursos-teoria/recursos-modulo2.data';
import { TEORIA_GAUSS } from '../gauss.contenido';
import {
  CASOS_DEMO_GAUSS,
  generarInstantaneasGauss,
  texNumero,
} from './gauss-demo';

interface PasoAlgoritmoGauss {
  variante: 'primario' | 'error' | 'ok' | 'neutro';
  titulo: string;
  detalle: string;
}

interface CriterioGauss {
  titulo: string;
  chip: string;
  varianteChip: 'ok' | 'primario' | 'error';
  principal: boolean;
  texto: string;
}

/**
 * Pestaña de TEORÍA de la eliminación gaussiana con pivoteo parcial.
 * Laboratorio interactivo matricial con KaTeX y verificación paso a paso.
 */
@Component({
  selector: 'app-gauss-teoria',
  standalone: true,
  imports: [MathFormula, MathTexto, MatrizVista, GrupoMatrices, RecursosTeoria],
  templateUrl: './gauss-teoria.html',
  styleUrl: './gauss-teoria.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GaussTeoria {
  readonly teoria = TEORIA_GAUSS;
  readonly recursos = RECURSOS_GAUSS;

  readonly formulaEliminacion = String.raw`m_{ik} = \frac{a_{ik}}{a_{kk}}, \quad R_i \leftarrow R_i - m_{ik}\,R_k`;
  readonly formulaSustitucion = String.raw`x_i = \frac{c_i - \sum_{j=i+1}^{n} u_{ij}\,x_j}{u_{ii}}`;
  readonly texAumentada = String.raw`[A \mid \mathbf{b}]`;
  readonly texMultiplicador = String.raw`m_{ik} = \frac{a_{ik}}{a_{kk}}`;
  readonly texTriangular = String.raw`U\mathbf{x} = \mathbf{c} \implies \mathbf{x}`;

  readonly casos = CASOS_DEMO_GAUSS;
  readonly casoSeleccionado = signal(0);
  readonly paso = signal(0);

  readonly casoActual = computed(() => this.casos[this.casoSeleccionado()]);
  readonly instantaneas = computed(() =>
    generarInstantaneasGauss(this.casoActual().sistema),
  );
  readonly totalPasos = computed(() => Math.max(0, this.instantaneas().length - 1));
  readonly actual = computed(
    () => this.instantaneas()[this.paso()] ?? this.instantaneas()[0],
  );
  readonly terminado = computed(() => this.paso() >= this.totalPasos());
  readonly historial = computed(() => this.instantaneas().slice(1, this.paso() + 1));

  readonly matricesConSolucion = computed<readonly MatrizPresentada[]>(() => {
    const inst = this.actual();
    const matrices: MatrizPresentada[] = [
      {
        titulo: 'Matriz aumentada [A | b]',
        valores: inst.matriz,
        aumentada: true,
        fila: inst.filaActiva,
        columna: inst.columnaActiva,
      },
    ];
    if (inst.solucionParcial) {
      matrices.push({
        titulo: 'Vector solución x',
        valores: inst.solucionParcial,
        fila: inst.filaVectorActiva,
        operador: '⇒',
      });
    }
    return matrices;
  });

  readonly pivoteTexto = computed(() => {
    const pivote = this.actual().pivote;
    return pivote === undefined ? '—' : texNumero(pivote).replace('-', '−');
  });

  readonly intercambiosResiduoTexto = computed(() => {
    const inst = this.actual();
    const res = inst.residuo !== undefined ? formatearResiduo(inst.residuo) : '—';
    return `${inst.intercambios} · ${res}`;
  });

  readonly pasosAlgoritmo: readonly PasoAlgoritmoGauss[] = [
    {
      variante: 'primario',
      titulo: 'Construir la matriz aumentada',
      detalle:
        'Se reúne la matriz de coeficientes $A$ y el vector $\\mathbf{b}$ en $[A \\mid \\mathbf{b}]$, de modo que cada operación de fila afecte ambos lados de la ecuación.',
    },
    {
      variante: 'primario',
      titulo: 'Pivoteo parcial en la columna $k$',
      detalle:
        'Para $k = 1, \\dots, n - 1$, se busca entre las filas $i \\ge k$ aquella con mayor $|a_{ik}|$ y se intercambia con la fila $k$ para que el denominador sea el mayor posible.',
    },
    {
      variante: 'error',
      titulo: 'Validar pivote no nulo',
      detalle:
        'Si tras el pivoteo $|a_{kk}| < 10^{-12}$, la matriz es singular: el sistema no tiene solución única y el algoritmo se detiene sin dividir por cero.',
    },
    {
      variante: 'primario',
      titulo: 'Eliminación hacia adelante',
      detalle:
        'Para cada fila $i = k + 1, \\dots, n$ con $a_{ik} \\neq 0$, se calcula $m_{ik} = \\frac{a_{ik}}{a_{kk}}$ y se actualiza $R_i \\leftarrow R_i - m_{ik}\\,R_k$ para anular la columna $k$ bajo la diagonal.',
    },
    {
      variante: 'ok',
      titulo: 'Sustitución hacia atrás',
      detalle:
        'Verificado $u_{nn} \\neq 0$, se despeja $x_n$ de la última fila de $U\\mathbf{x} = \\mathbf{c}$ y se sube hasta $x_1$ mediante $x_i = \\frac{c_i - \\sum_{j=i+1}^{n} u_{ij}\\,x_j}{u_{ii}}$.',
    },
    {
      variante: 'neutro',
      titulo: 'Comprobar el residuo',
      detalle:
        'Se evalúa $\\|A\\mathbf{x} - \\mathbf{b}\\|_\\infty$ con la matriz original $A$ y el vector $\\mathbf{b}$. Un residuo cercano a cero confirma que $\\mathbf{x}$ cumple todas las ecuaciones.',
    },
  ];

  readonly criterios: readonly CriterioGauss[] = [
    {
      titulo: 'Pivoteo parcial por columna',
      chip: 'Estabilidad numérica',
      varianteChip: 'ok',
      principal: true,
      texto:
        'Antes de eliminar debajo de la diagonal, se ubica la fila $p \\ge k$ que maximiza $|a_{pk}|$ y se intercambia con la fila $k$. Así se garantiza $|m_{ik}| \\le 1$ y se evita amplificar errores de redondeo.',
    },
    {
      titulo: 'Residuo ‖Ax − b‖∞',
      chip: 'Comprobación final',
      varianteChip: 'primario',
      principal: false,
      texto:
        'Se mide $\\|A\\mathbf{x} - \\mathbf{b}\\|_\\infty$ al terminar la sustitución hacia atrás. No exige conocer la solución exacta y permite verificar si el resultado satisface el sistema original.',
    },
    {
      titulo: 'Pivote nulo en diagonal',
      chip: 'Matriz singular',
      varianteChip: 'error',
      principal: false,
      texto:
        'Si en alguna columna $k$ todos los candidatos cumplen $|a_{ik}| < 10^{-12}$, o si al terminar queda $|u_{nn}| < 10^{-12}$, la matriz es singular y no existe solución única.',
    },
  ];

  readonly textoCondicionamiento =
    'A diferencia de los métodos iterativos, un método directo no genera una sucesión que converja: ejecuta un número fijo de operaciones. ' +
    'Para un sistema de $n$ ecuaciones requiere aproximadamente $\\frac{n^3}{3}$ operaciones en la fase de eliminación más $\\frac{n^2}{2}$ en la sustitución hacia atrás. ' +
    'La pérdida de precisión depende del número de condición $\\kappa(A)$: una perturbación o error de redondeo $\\varepsilon$ en los datos puede amplificarse hasta $\\varepsilon \\cdot \\kappa(A)$ en la solución $\\mathbf{x}$.';

  readonly ventajas: readonly string[] = [
    'Es el método directo de propósito general más utilizado para resolver $A\\mathbf{x} = \\mathbf{b}$.',
    'En aritmética exacta entrega la solución en un número finito y predecible de pasos, sin requerir semilla inicial.',
    'El pivoteo parcial mantiene acotados los multiplicadores $|m_{ik}| \\le 1$ y estabiliza el redondeo en punto flotante.',
    'Detecta sistemas singulares en cuanto aparece un pivote nulo tras el pivoteo.',
  ];

  readonly limitaciones: readonly string[] = [
    'Tiene costo $O(n^3)$: en sistemas dispersos muy grandes resulta costoso frente a métodos iterativos.',
    'Se detiene ante matrices singulares ($\\det(A) = 0$) porque no existe solución única.',
    'Si el sistema está mal condicionado ($\\kappa(A)$ muy grande), el error crece como $\\varepsilon \\cdot \\kappa(A)$ aunque el pivoteo funcione bien.',
    'Si cambia el vector $\\mathbf{b}$ manteniendo $A$, obliga a repetir la eliminación completa (para múltiples $\\mathbf{b}$ conviene factorización $LU$).',
  ];

  readonly recomendaciones: readonly string[] = [
    'Aplica siempre pivoteo parcial: comparar $n$ valores por columna cuesta muy poco y protege contra divisiones por números diminutos.',
    'Si resolverás el mismo $A$ con varios vectores $\\mathbf{b}$, utiliza descomposición $LU$ para reutilizar los multiplicadores.',
    'Verifica siempre el residuo $\\|A\\mathbf{x} - \\mathbf{b}\\|_\\infty$ al concluir para detectar mal condicionamiento.',
    'Evita redondear resultados intermedios durante el cálculo manual; redondea únicamente la solución final.',
  ];

  seleccionarCaso(indice: number): void {
    this.casoSeleccionado.set(indice);
    this.paso.set(0);
  }

  anterior(): void {
    this.paso.update((p) => Math.max(0, p - 1));
  }

  siguiente(): void {
    const max = this.totalPasos();
    this.paso.update((p) => Math.min(max, p + 1));
  }

  reiniciar(): void {
    this.paso.set(0);
  }

  formatearCelda(v: number | undefined): string {
    if (v === undefined) return '—';
    return texNumero(v).replace('-', '−');
  }
}
