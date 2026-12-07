import { Component, computed, signal } from '@angular/core';
import { TEORIA_LU } from '../lu.contenido';
import { MathFormula } from '../../../../../../shared/math/math';
import { MathTexto } from '../../../../../../shared/math/math-texto';
import { GrupoMatrices } from '../../../../../../shared/domain/matriz-vista/grupo-matrices';
import { PRESETS_LU, simularLu, type FilaHistorialLu } from './lu-demo';

interface PasoAlgoritmoLu {
  tipo: 'primario' | 'error' | 'ok' | 'neutro';
  titulo: string;
  detalle: string;
  ancho?: boolean;
}

interface CriterioLu {
  titulo: string;
  chip: string;
  chipTipo: 'ok' | 'error' | 'primario';
  explicacion: string;
}

/**
 * Pestaña de TEORÍA de la factorización LU (Doolittle).
 *
 * Estructura pedagógica heredada del Módulo 1 y adaptada a un laboratorio
 * matricial interactivo con KaTeX (`app-math`, `app-math-texto` y
 * `app-grupo-matrices`).
 */
@Component({
  selector: 'app-lu-teoria',
  standalone: true,
  imports: [MathFormula, MathTexto, GrupoMatrices],
  templateUrl: './lu-teoria.html',
  styleUrl: './lu-teoria.scss',
})
export class LuTeoria {
  readonly teoria = TEORIA_LU;
  readonly presets = PRESETS_LU;

  readonly presetIndex = signal(0);
  readonly paso = signal(0);

  readonly simulacion = computed(() => simularLu(this.presets[this.presetIndex()]));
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

  readonly formulaPrincipal = String.raw`A = L \cdot U, \qquad m_{ik} = \frac{a_{ik}}{a_{kk}} = L_{ik}`;
  readonly formulaSustituciones = String.raw`L\mathbf{y} = \mathbf{b} \;\longrightarrow\; U\mathbf{x} = \mathbf{y}`;
  readonly formulaAdelante = String.raw`y_i = b_i - \sum_{k=1}^{i-1} L_{ik}\,y_k`;
  readonly formulaAtras = String.raw`x_i = \frac{y_i - \sum_{k=i+1}^{n} U_{ik}\,x_k}{U_{ii}}`;
  readonly formulaElementales = String.raw`E_i = I - m_{ik}\,\mathbf{e}_i \mathbf{e}_k^{\top}, \qquad L^{-1}A = U \;\Longrightarrow\; A = L \cdot U`;

  readonly textoDiferencia =
    'La eliminación gaussiana descarta los multiplicadores al terminar: si cambia el vector $\\mathbf{b}$, hay que triangularizar de nuevo. ' +
    'En cambio, factorizar $A = L \\cdot U$ cuesta $O(n^3)$ una sola vez y cada resolución posterior cuesta solo $O(n^2)$ mediante dos sustituciones triangulares. ' +
    'Para $m$ sistemas con la misma matriz $A$, Gauss cuesta $O(m \\cdot n^3)$ mientras que LU reduce el trabajo a $O(n^3 + m \\cdot n^2)$.';

  readonly pasosAlgoritmo: readonly PasoAlgoritmoLu[] = [
    {
      tipo: 'primario',
      titulo: 'Inicializar $L$ y $U$',
      detalle:
        'Partir de $L = I$ (diagonal unitaria en Doolittle) y $U = A$ para ir triangularizando $U$ sin perder los multiplicadores.',
    },
    {
      tipo: 'error',
      titulo: 'Verificar el pivote $U_{kk}$',
      detalle:
        'Antes de eliminar en la columna $k = 1, \\dots, n-1$, comprobar que $U_{kk} \\neq 0$. Si es cero, sin pivoteo el método se detiene y requiere permutar filas ($PA = LU$).',
    },
    {
      tipo: 'primario',
      titulo: 'Calcular y guardar el multiplicador',
      detalle:
        'Para cada fila $i = k+1, \\dots, n$, calcular $m_{ik} = \\frac{U_{ik}}{U_{kk}}$ y almacenarlo en la parte inferior de $L$: $L_{ik} = m_{ik}$.',
    },
    {
      tipo: 'neutro',
      titulo: 'Eliminar debajo del pivote',
      detalle:
        'Actualizar la fila $i$ de $U$ con $R_i \\leftarrow R_i - m_{ik}\\,R_k$ para anular los coeficientes debajo de $U_{kk}$.',
    },
    {
      tipo: 'primario',
      titulo: 'Sustitución hacia adelante ($L\\mathbf{y} = \\mathbf{b}$)',
      detalle:
        'Despejar $y_1, y_2, \\dots, y_n$ de arriba abajo con $y_i = b_i - \\sum_{k=1}^{i-1} L_{ik}\\,y_k$, sin divisiones porque $L_{ii} = 1$.',
    },
    {
      tipo: 'primario',
      titulo: 'Sustitución hacia atrás ($U\\mathbf{x} = \\mathbf{y}$)',
      detalle:
        'Despejar $x_n, \\dots, x_1$ de abajo arriba con $x_i = \\frac{y_i - \\sum_{k=i+1}^{n} U_{ik}\\,x_k}{U_{ii}}$.',
    },
    {
      tipo: 'ok',
      titulo: 'Comprobar el residuo',
      detalle:
        'Evaluar $\\|A\\mathbf{x} - \\mathbf{b}\\|_{\\infty}$ para confirmar que la solución satisface el sistema original dentro de la precisión esperada.',
      ancho: true,
    },
  ];

  readonly criterios: readonly CriterioLu[] = [
    {
      titulo: 'Pivote no nulo $U_{kk} \\neq 0$',
      chip: 'Obligatorio',
      chipTipo: 'ok',
      explicacion:
        'Antes de calcular $m_{ik} = \\frac{U_{ik}}{U_{kk}}$ se verifica que $U_{kk} \\neq 0$. Si todos los coeficientes debajo de la diagonal en la columna $k$ son cero, $A$ es singular; si hay elementos no nulos debajo, basta permutar filas y usar $PA = LU$.',
    },
    {
      titulo: 'Diagonal unitaria en $L$ (Doolittle vs. Crout)',
      chip: 'Convención',
      chipTipo: 'primario',
      explicacion:
        'Doolittle fija $L_{ii} = 1$ y guarda los multiplicadores debajo de la diagonal de $L$. Crout es la variante espejo: fija $U_{ii} = 1$. Ambas producen exactamente la misma solución $\\mathbf{x}$, cambiando únicamente qué matriz concentra la diagonal unitaria.',
    },
    {
      titulo: 'Reutilización de $L$ y $U$',
      chip: 'Ahorro clave',
      chipTipo: 'ok',
      explicacion:
        'La factorización $A = L \\cdot U$ depende exclusivamente de $A$. Cuando cambia $\\mathbf{b}$, se conservan $L$ y $U$ intactas y solo se repiten las dos sustituciones triangulares en $O(n^2)$.',
    },
    {
      titulo: 'Residuo $\\|A\\mathbf{x} - \\mathbf{b}\\|_{\\infty}$',
      chip: 'Verificación',
      chipTipo: 'error',
      explicacion:
        'Al finalizar, se sustituye $\\mathbf{x}$ en el sistema original y se mide $\\|A\\mathbf{x} - \\mathbf{b}\\|_{\\infty}$. En matrices mal condicionadas o con pivotes muy pequeños respecto a los coeficientes, el redondeo se amplifica y el residuo delata la pérdida de precisión.',
    },
  ];

  readonly ventajas: readonly string[] = [
    'Resuelve múltiples sistemas con la misma matriz $A$ mucho más rápido: una sola descomposición $O(n^3)$ y luego $O(n^2)$ por cada nuevo $\\mathbf{b}$.',
    'Conserva en $L$ la información de las operaciones elementales que la eliminación gaussiana descarta.',
    'Produce la misma solución exacta que Gauss en aritmética exacta, sin aproximaciones iterativas ni tolerancias de parada.',
    'En la variante de Doolittle ($L_{ii} = 1$), la sustitución hacia adelante no realiza divisiones.',
  ];

  readonly limitaciones: readonly string[] = [
    'Para un único lado derecho $\\mathbf{b}$, no ahorra operaciones frente a Gauss porque también requiere triangularizar.',
    'Sin pivoteo falla ante un pivote nulo ($U_{kk} = 0$), aunque la matriz sea invertible; en ese caso hace falta $PA = LU$.',
    'La factorización cuesta $\\approx \\frac{n^3}{3}$ operaciones, por lo que no escala a mano para sistemas grandes.',
    'Si $A$ está mal condicionada o aparecen pivotes muy pequeños, los errores de redondeo se amplifican.',
  ];

  readonly recomendaciones: readonly string[] = [
    'Elige LU cuando debas resolver varios sistemas $A\\mathbf{x} = \\mathbf{b}_1, \\mathbf{b}_2, \\dots, \\mathbf{b}_m$ con la misma matriz $A$.',
    'Si detectas un pivote nulo o muy pequeño, reordena ecuaciones aplicando pivoteo parcial ($PA = LU$) y permuta también $\\mathbf{b}$.',
    'Conserva las matrices $L$ y $U$ después de factorizar: representan casi todo el costo computacional.',
    'Verifica siempre el residuo $\\|A\\mathbf{x} - \\mathbf{b}\\|_{\\infty}$ al terminar, sin depender de conocer la solución exacta.',
    'Evita redondear en pasos intermedios durante la descomposición para no propagar errores hacia atrás en $U\\mathbf{x} = \\mathbf{y}$.',
  ];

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
