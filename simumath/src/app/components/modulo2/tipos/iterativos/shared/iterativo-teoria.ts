import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { MathFormula } from '../../../../../shared/math/math';
import { MathTexto } from '../../../../../shared/math/math-texto';
import { RECURSOS_GAUSS_SEIDEL, RECURSOS_JACOBI } from '../../../shared/recursos-teoria/recursos-modulo2.data';
import { RecursosTeoria } from '../../../shared/recursos-teoria/recursos-teoria';
import { GraficoIterativo } from './grafico-iterativo';
import {
  resolverIterativo,
  type EntradaIterativa,
  type IteracionSistema,
  type MetodoIterativo,
  type ResultadoIterativo,
} from './iterativo.algoritmo';
import { CONFIG_ITERATIVOS, METODO_ITERATIVO, numero } from './iterativo.config';
import { teoriaIterativa } from './iterativo.contenido';

interface SistemaDemo {
  etiqueta: string;
  descripcion: string;
  entrada: EntradaIterativa;
}

interface FilaBarrida {
  indice: number;
  origenTexto: string;
  formulaTex: string;
}

interface PasoTeoria {
  tono: 'neutro' | 'primario' | 'acento' | 'ok';
  titulo: string;
  texto: string;
  ancho?: boolean;
}

interface CriterioAcordeon {
  nombre: string;
  chip: string;
  chipClase: 'primario' | 'ok' | 'error';
  principal?: boolean;
  explicacion: string;
}

const SUBINDICES = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];
const SUPERINDICES: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '-': '⁻',
};

function subindice(n: number): string {
  return String(n)
    .split('')
    .map((c) => SUBINDICES[Number(c)] ?? c)
    .join('');
}

function superindicePaso(k: number): string {
  const digitos = String(k)
    .split('')
    .map((c) => SUPERINDICES[c] ?? c)
    .join('');
  return `⁽${digitos}⁾`;
}

function numeroLatex(n: number): string {
  if (!Number.isFinite(n)) return String.raw`\text{—}`;
  if (n === 0) return '0';
  const texto = Number(n.toPrecision(6)).toString();
  const [mantisa, exponente] = texto.split('e');
  return exponente === undefined ? mantisa : `${mantisa}\\times 10^{${Number(exponente)}}`;
}

function tuplaLatex(valores: readonly number[]): string {
  return `(${valores.map(numeroLatex).join(',\\;')})`;
}

@Component({
  selector: 'app-iterativo-teoria',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MathFormula, MathTexto, GraficoIterativo, RecursosTeoria],
  templateUrl: './iterativo-teoria.html',
  styleUrl: './iterativo-teoria.scss',
})
export class IterativoTeoria {
  readonly metodo: MetodoIterativo = inject(METODO_ITERATIVO, { optional: true }) ?? 'jacobi';
  readonly config = CONFIG_ITERATIVOS[this.metodo];
  readonly esJacobi = this.metodo === 'jacobi';
  readonly teoria = teoriaIterativa(this.metodo);
  readonly recursos = this.esJacobi ? RECURSOS_JACOBI : RECURSOS_GAUSS_SEIDEL;
  readonly formatear = numero;

  readonly formulaPrincipal = this.esJacobi
    ? String.raw`x_i^{(k+1)} = \frac{b_i - \sum_{j \neq i} a_{ij}\,x_j^{(k)}}{a_{ii}}`
    : String.raw`x_i^{(k+1)} = \frac{b_i - \sum_{j < i} a_{ij}\,x_j^{(k+1)} - \sum_{j > i} a_{ij}\,x_j^{(k)}}{a_{ii}}`;

  readonly sistemas: readonly SistemaDemo[] = [
    {
      etiqueta: '2×2 dominante',
      descripcion: String.raw`Sistema $2 \times 2$ con dominancia diagonal estricta por filas y solución exacta $\mathbf{x}^* = (1,\; 2)^\top$.`,
      entrada: { A: [[4, 1], [2, 3]], b: [6, 8], x0: [0, 0], maxIter: 60 },
    },
    {
      etiqueta: '3×3 dominante',
      descripcion: String.raw`Sistema $3 \times 3$ con dominancia diagonal estricta, coeficientes negativos y solución $\mathbf{x}^* = (1,\; 2,\; -1)^\top$.`,
      entrada: { A: [[10, -1, 2], [-1, 11, -1], [2, -1, 10]], b: [6, 22, -10], x0: [0, 0, 0], maxIter: 60 },
    },
    {
      etiqueta: '2×2 divergente',
      descripcion: String.raw`Sistema $2 \times 2$ sin dominancia diagonal; aquí $\rho(T) > 1$ y las barridas divergen (acotado a $15$ barridas).`,
      entrada: { A: [[1, 3], [4, 1]], b: [7, 9], x0: [0, 0], maxIter: 15 },
    },
  ];

  readonly sistemaIdx = signal(0);
  readonly tolerancia = signal(0.001);
  readonly paso = signal(0);

  readonly sistemaActual = computed(() => this.sistemas[this.sistemaIdx()]);

  readonly resultado = computed<ResultadoIterativo>(() =>
    resolverIterativo({ ...this.sistemaActual().entrada, tol: this.tolerancia() }, this.metodo),
  );

  readonly estados = computed<IteracionSistema[]>(() => {
    const r = this.resultado();
    return [...(r.inicial ? [r.inicial] : []), ...r.iteracionesDetalle];
  });

  readonly totalBarridas = computed(() => Math.max(0, this.estados().length - 1));

  readonly estadoActual = computed<IteracionSistema>(() => this.estados()[this.paso()] ?? this.estados()[0]);

  readonly estadoAnterior = computed<IteracionSistema | undefined>(() => {
    const p = this.paso();
    return p > 0 ? this.estados()[p - 1] : undefined;
  });

  readonly resultadoVisible = computed<ResultadoIterativo>(() => {
    const r = this.resultado();
    return { ...r, iteracionesDetalle: r.iteracionesDetalle.slice(0, this.paso()) };
  });

  readonly historialVisible = computed(() => this.estados().slice(0, this.paso() + 1));

  readonly indicesComponentes = computed(() =>
    Array.from({ length: this.sistemaActual().entrada.A.length }, (_, i) => i),
  );

  readonly sistemaEcuacionesTex = computed<string>(() => {
    const { A, b } = this.sistemaActual().entrada;
    const ecuaciones = A.map((fila, i) => {
      const terminos: string[] = [];
      for (let j = 0; j < fila.length; j++) {
        const coef = fila[j];
        if (coef === 0) continue;
        const absCoef = Math.abs(coef);
        const factor = absCoef === 1 ? '' : `${numeroLatex(absCoef)}\\,`;
        if (terminos.length === 0) {
          const signo = coef < 0 ? '-' : '';
          terminos.push(`${signo}${factor}x_${j + 1}`);
        } else {
          const signo = coef > 0 ? ' + ' : ' - ';
          terminos.push(`${signo}${factor}x_${j + 1}`);
        }
      }
      const lhs = terminos.length > 0 ? terminos.join('') : '0';
      return `${lhs} = ${numeroLatex(b[i])}`;
    });
    return `\\begin{cases}${ecuaciones.join(String.raw` \\ `)} \\end{cases}`;
  });

  readonly resumenVectorPaso = computed<string>(() => {
    const actual = this.estadoActual();
    const anterior = this.estadoAnterior();
    if (!anterior) {
      return `\\mathbf{x}^{(0)} = ${tuplaLatex(actual.x)}`;
    }
    return `\\mathbf{x}^{(${anterior.k})} = ${tuplaLatex(anterior.x)} \\longrightarrow \\mathbf{x}^{(${actual.k})} = ${tuplaLatex(actual.x)}`;
  });

  readonly desgloseBarrida = computed<FilaBarrida[]>(() => {
    const { A, b } = this.sistemaActual().entrada;
    const actual = this.estadoActual();
    const anterior = this.estadoAnterior();
    const esJacobi = this.esJacobi;

    return A.map((fila, i) => {
      const diag = numeroLatex(fila[i]);
      let num = numeroLatex(b[i]);

      if (!anterior) {
        for (let j = 0; j < fila.length; j++) {
          if (i === j || fila[j] === 0) continue;
          const coef = -fila[j];
          const absCoef = Math.abs(coef);
          const signo = coef > 0 ? ' + ' : ' - ';
          const factor = absCoef === 1 ? '' : `${numeroLatex(absCoef)}\\,`;
          const superIdx = !esJacobi && j < i ? 'k+1' : 'k';
          num += `${signo}${factor}x_${j + 1}^{(${superIdx})}`;
        }
        const origenTexto = esJacobi
          ? 'Usa únicamente valores de x⁽ᵏ⁾'
          : i === 0
            ? 'Usa componentes de x⁽ᵏ⁾'
            : i === 1
              ? 'Reutiliza x₁⁽ᵏ⁺¹⁾ con x⁽ᵏ⁾ restante'
              : `Reutiliza x₁…x${subindice(i)}⁽ᵏ⁺¹⁾ con x⁽ᵏ⁾ restante`;
        return {
          indice: i + 1,
          origenTexto,
          formulaTex: `x_${i + 1}^{(k+1)} = \\frac{${num}}{${diag}}`,
        };
      }

      for (let j = 0; j < fila.length; j++) {
        if (i === j || fila[j] === 0) continue;
        const coef = -fila[j];
        const absCoef = Math.abs(coef);
        const signo = coef > 0 ? ' + ' : ' - ';
        const valorUsado = !esJacobi && j < i ? actual.x[j] : anterior.x[j];
        const factor = absCoef === 1 ? '' : `${numeroLatex(absCoef)}\\cdot`;
        num += `${signo}${factor}(${numeroLatex(valorUsado)})`;
      }
      const supAnterior = superindicePaso(anterior.k);
      const supActual = superindicePaso(actual.k);
      const origenTexto = esJacobi
        ? `Usa únicamente valores de x${supAnterior}`
        : i === 0
          ? `Usa componentes de x${supAnterior}`
          : i === 1
            ? `Reutiliza x₁${supActual} con x${supAnterior} restante`
            : `Reutiliza x₁…x${subindice(i)}${supActual} con x${supAnterior} restante`;
      return {
        indice: i + 1,
        origenTexto,
        formulaTex: `x_${i + 1}^{(${actual.k})} = \\frac{${num}}{${diag}} = ${numeroLatex(actual.x[i])}`,
      };
    });
  });

  readonly mensajeEstado = computed(() => {
    const p = this.paso();
    const r = this.resultado();
    const actual = this.estadoActual();
    if (p === 0) {
      return `Vector inicial $\\mathbf{x}^{(0)}$ preparado con residuo relativo inicial $\\eta = ${numeroLatex(actual.residuoRelativo)}$. Pulsa «Siguiente barrida» para avanzar.`;
    }
    if (p < this.totalBarridas()) {
      return `Barrida $${actual.k}$ completada: cambio escalado $\\delta = ${numeroLatex(actual.cambioRelativo)}$ y residuo relativo $\\eta = ${numeroLatex(actual.residuoRelativo)}$.`;
    }
    return r.mensaje;
  });

  readonly notaSdp = this.esJacobi
    ? String.raw`Nota para matriz simétrica definida positiva (SDP): que $A$ sea simétrica definida positiva, por sí solo, no garantiza la convergencia de Jacobi.`
    : String.raw`Nota para matriz simétrica definida positiva (SDP): Gauss-Seidel sí garantiza convergencia si $A$ es simétrica definida positiva, incluso sin dominancia diagonal estricta.`;

  readonly criteriosAcordeon: readonly CriterioAcordeon[] = [
    {
      nombre: 'Dominancia diagonal estricta',
      chip: 'Condición suficiente',
      chipClase: 'primario',
      explicacion: String.raw`Si en cada fila se cumple $|a_{ii}| > \sum_{j \neq i} |a_{ij}|$, ambos métodos convergen desde cualquier $\mathbf{x}^{(0)}$. Sin embargo, su ausencia no prueba divergencia: hay sistemas no dominantes que aun así cumplen $\rho(T) < 1$.`,
    },
    {
      nombre: 'Cambio y residuo',
      chip: 'Criterio de aceptación',
      chipClase: 'ok',
      principal: true,
      explicacion: String.raw`Una sucesión lenta puede tener un cambio escalado $\delta$ pequeño aunque aún no resuelva $A\,\mathbf{x} = \mathbf{b}$. Exigir simultáneamente $\delta \le \text{tol}$ y $\eta \le \text{tol}$ evita dar por válida una falsa convergencia.`,
    },
    {
      nombre: 'Límite y estancamiento',
      chip: 'Detención segura',
      chipClase: 'error',
      explicacion: String.raw`Si se alcanza el límite de barridas, aparece un valor no finito o $\mathbf{x}^{(k+1)} = \mathbf{x}^{(k)}$ sin satisfacer $\eta \le \text{tol}$, el algoritmo se detiene y conserva la última aproximación sin etiquetarla como solución validada.`,
    },
  ];

  readonly pasosMetodo: readonly PasoTeoria[] = [
    {
      tono: 'neutro',
      titulo: 'Validar dimensiones y diagonal',
      texto: String.raw`Comprueba que $A$ sea cuadrada, que $\mathbf{b}$ y $\mathbf{x}^{(0)}$ tengan longitud $n$ y que ninguna entrada diagonal sea nula ($a_{ii} \neq 0$).`,
    },
    {
      tono: 'primario',
      titulo: 'Fijar semilla, tolerancia y límite',
      texto: String.raw`Elige el vector inicial $\mathbf{x}^{(0)}$, una tolerancia positiva $\text{tol} > 0$ y un máximo entero de barridas.`,
    },
    {
      tono: 'acento',
      titulo: this.esJacobi ? 'Calcular todas las filas con el vector anterior' : 'Actualizar filas en orden sucesivo',
      texto: this.esJacobi
        ? String.raw`Conserva fija una copia de $\mathbf{x}^{(k)}$ y calcula cada componente $x_i^{(k+1)}$ usando únicamente valores de esa copia.`
        : String.raw`Recorre de $i = 1$ a $n$: sustituye de inmediato las componentes nuevas $x_j^{(k+1)}$ ($j < i$) y toma de $\mathbf{x}^{(k)}$ solo los índices $j > i$.`,
    },
    {
      tono: 'primario',
      titulo: 'Evaluar cambio escalado y residuo',
      texto: String.raw`Calcula el cambio escalado $\delta$ entre $\mathbf{x}^{(k+1)}$ y $\mathbf{x}^{(k)}$, junto al residuo relativo $\eta$ sobre el sistema original $A\,\mathbf{x} = \mathbf{b}$.`,
    },
    {
      tono: 'ok',
      titulo: 'Aceptar o repetir sin redondear',
      texto: String.raw`Acepta $\mathbf{x}^{(k+1)}$ únicamente cuando se cumplen $\delta \le \text{tol}$ y $\eta \le \text{tol}$. En caso contrario, continúa la siguiente barrida conservando toda la precisión interna.`,
      ancho: true,
    },
  ];

  readonly ventajas: readonly string[] = [
    this.esJacobi
      ? String.raw`Las $n$ componentes de cada barrida son independientes entre sí y pueden evaluarse en paralelo.`
      : String.raw`Reutiliza de inmediato cada componente nueva en la misma barrida y suele reducir a la mitad el número de iteraciones frente a Jacobi en sistemas dominantes o SDP.`,
    String.raw`No factoriza la matriz $A$: cada barrida tiene costo $O(n^2)$ en formato denso y aprovecha la dispersión si la mayoría de los coeficientes son cero.`,
    String.raw`Requiere muy poca memoria adicional: solo conserva los vectores de trabajo y los coeficientes originales de $A$ y $\mathbf{b}$.`,
  ];

  readonly limitaciones: readonly string[] = [
    String.raw`Exige pivotes diagonales no nulos ($a_{ii} \neq 0$); si falta alguno, es necesario reordenar ecuaciones o cambiar de método.`,
    this.esJacobi
      ? String.raw`Cuando la matriz tiene acoplamiento fuerte fuera de la diagonal, su convergencia puede ser lenta o divergir si $\rho(T) \ge 1$.`
      : String.raw`Al depender del orden secuencial de las filas, no se paraleliza directamente y el orden de las ecuaciones cambia su velocidad de convergencia.`,
    String.raw`Un residuo relativo pequeño $\eta$ no equivale al error real $\|\mathbf{x} - \mathbf{x}^*\|_\infty$: en sistemas mal condicionados el error puede seguir siendo mayor que $\eta$.`,
  ];

  readonly recomendaciones: readonly string[] = [
    String.raw`Antes de iterar, reordena las ecuaciones si es posible para reforzar la diagonal principal y verificar $|a_{ii}| > \sum_{j \neq i} |a_{ij}|$.`,
    String.raw`Conserva la precisión completa durante todas las barridas y redondea solo al presentar el vector final.`,
    String.raw`Compara Jacobi y Gauss-Seidel con exactamente los mismos $A$, $\mathbf{b}$, $\mathbf{x}^{(0)}$, tolerancia y límite de barridas.`,
    String.raw`Verifica siempre el residuo con el sistema original y distingue una aproximación detenida por límite de una solución validada.`,
  ];

  elegirSistema(indice: number): void {
    this.sistemaIdx.set(indice);
    this.paso.set(0);
  }

  cambiarTolerancia(evento: Event): void {
    const valor = Number((evento.target as HTMLSelectElement).value);
    if (Number.isFinite(valor) && valor > 0) {
      this.tolerancia.set(valor);
      this.paso.set(0);
    }
  }

  anterior(): void {
    this.paso.update((p) => Math.max(0, p - 1));
  }

  siguiente(): void {
    this.paso.update((p) => Math.min(this.totalBarridas(), p + 1));
  }

  reiniciar(): void {
    this.paso.set(0);
  }
}
