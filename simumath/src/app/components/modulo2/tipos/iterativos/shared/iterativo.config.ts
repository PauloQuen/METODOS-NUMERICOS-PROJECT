import { InjectionToken } from '@angular/core';
import type { CampoCalculadora, Columna } from '../../../../../shared/models/metodo.model';
import type { IteracionSistema, MetodoIterativo, ResultadoIterativo } from './iterativo.algoritmo';

export const METODO_ITERATIVO = new InjectionToken<MetodoIterativo>('Método iterativo del sistema');
export const CONFIG_ITERATIVOS = {
  jacobi: { key: 'jacobi' as const, nombre: 'Jacobi', ruta: 'jacobi', color: '#1b365d',
    resumen: 'Calcula cada componente con el vector de la iteración anterior. Actualiza todas las incógnitas sin reutilizar resultados de la misma barrida.',
    formula: 'xᵢ⁽ᵏ⁺¹⁾ = (bᵢ − Σⱼ≠ᵢ aᵢⱼ xⱼ⁽ᵏ⁾) / aᵢᵢ' },
  'gauss-seidel': { key: 'gaussSeidel' as const, nombre: 'Gauss-Seidel', ruta: 'gauss-seidel', color: '#146358',
    resumen: 'Actualiza las incógnitas en orden y usa inmediatamente los valores nuevos. Cada barrida combina componentes recién calculadas con las anteriores.',
    formula: 'xᵢ⁽ᵏ⁺¹⁾ = (bᵢ − Σⱼ<ᵢ aᵢⱼ xⱼ⁽ᵏ⁺¹⁾ − Σⱼ>ᵢ aᵢⱼ xⱼ⁽ᵏ⁾) / aᵢᵢ' },
};
export const CAMPOS_ITERATIVOS: CampoCalculadora[] = [
  { key: 'matriz', etiqueta: 'Matriz de coeficientes A', tipo: 'text', multilinea: true, filas: 4,
    valorInicial: '10 -1 2\n-1 11 -1\n2 -1 10', ayuda: 'Una ecuación por fila. Separa coeficientes con espacios o comas; las filas también pueden separarse con punto y coma.', requisito: 'Entre 1 y 20 ecuaciones, matriz cuadrada y diagonal sin ceros.' },
  { key: 'ladoDerecho', etiqueta: 'Vector b', tipo: 'text', valorInicial: '6 22 -10', ayuda: 'Un término independiente por ecuación, en el mismo orden.' },
  { key: 'x0', etiqueta: 'Vector inicial x⁽⁰⁾', tipo: 'text', valorInicial: '0 0 0', ayuda: 'Un valor por incógnita. Si dejas el campo vacío se usa el vector cero.' },
  { key: 'tol', etiqueta: 'Tolerancia', tipo: 'number', valorInicial: '0.00001', ayuda: 'Número finito mayor que cero. Se aplica al cambio escalado y al residuo relativo.' },
  { key: 'maxIter', etiqueta: 'Máximo de iteraciones', tipo: 'number', valorInicial: '200', ayuda: 'Entero entre 1 y 5000. Alcanzar el límite no significa haber encontrado la solución.' },
];

export const numero = (n: number): string => Number.isFinite(n) ? (n === 0 ? '0' : Number(n.toPrecision(8)).toString().replace('-', '−')) : '—';
export const vector = (x: readonly number[]): string => '(' + x.map(numero).join('; ') + ')';
export function columnasIterativas(n: number): Columna[] {
  return [{ key: 'k', label: 'k', align: 'right' }, ...Array.from({ length: n }, (_, i): Columna => ({ key: `x${i}`, label: `x${i + 1}`, align: 'right' })),
    { key: 'cambioRelativo', label: 'Cambio escalado δ', align: 'right' },
    { key: 'residuoRelativo', label: 'Residuo relativo η', align: 'right' }];
}
export function filasIterativas(r: ResultadoIterativo): Record<string, number | string>[] {
  return [...(r.inicial ? [r.inicial] : []), ...r.iteracionesDetalle].map(f => ({
    k: f.k, ...Object.fromEntries(f.x.map((v, i) => [`x${i}`, numero(v)])),
    cambioRelativo: f.k === 0 ? '—' : numero(f.cambioRelativo), residuoRelativo: numero(f.residuoRelativo),
  }));
}

export interface FilaBarrida {
  indice: number;
  origenTexto: string;
  formulaTex: string;
}

const SUBINDICES = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];
const SUPERINDICES: Record<string, string> = {
  '0': '⁰', '1': '¹', '2': '²', '3': '³', '4': '⁴',
  '5': '⁵', '6': '⁶', '7': '⁷', '8': '⁸', '9': '⁹', '-': '⁻',
};

function subindice(n: number): string {
  return String(n).split('').map((c) => SUBINDICES[Number(c)] ?? c).join('');
}

function superindicePaso(k: number): string {
  const digitos = String(k).split('').map((c) => SUPERINDICES[c] ?? c).join('');
  return `⁽${digitos}⁾`;
}

/** Formatea un número real para KaTeX usando notación científica limpia si hace falta. */
export function numeroLatex(n: number): string {
  if (!Number.isFinite(n)) return String.raw`\text{—}`;
  if (n === 0) return '0';
  const texto = Number(n.toPrecision(6)).toString();
  const [mantisa, exponente] = texto.split('e');
  return exponente === undefined ? mantisa : `${mantisa}\\times 10^{${Number(exponente)}}`;
}

/** Formatea un vector numérico como tupla en KaTeX. */
export function tuplaLatex(valores: readonly number[]): string {
  return `(${valores.map(numeroLatex).join(',\\;')})`;
}

/** Construye la expresión LaTeX `\begin{cases}...\end{cases}` del sistema Ax = b. */
export function sistemaEcuacionesLatex(A: readonly (readonly number[])[], b: readonly number[]): string {
  const ecuaciones = A.map((fila, i) => {
    const terminos: string[] = [];
    for (let j = 0; j < fila.length; j++) {
      const coef = fila[j];
      if (coef === 0) continue;
      const absCoef = Math.abs(coef);
      const factor = absCoef === 1 ? '' : `${numeroLatex(absCoef)}\\,`;
      if (terminos.length === 0) {
        terminos.push(`${coef < 0 ? '-' : ''}${factor}x_${j + 1}`);
      } else {
        terminos.push(`${coef > 0 ? ' + ' : ' - '}${factor}x_${j + 1}`);
      }
    }
    const lhs = terminos.length > 0 ? terminos.join('') : '0';
    return `${lhs} = ${numeroLatex(b[i])}`;
  });
  return `\\begin{cases}${ecuaciones.join(String.raw` \\ `)} \\end{cases}`;
}

/** Genera las ecuaciones despejadas (k = 0) o sustituciones numéricas (k >= 1) en KaTeX. */
export function desgloseBarridaLatex(
  A: readonly (readonly number[])[],
  b: readonly number[],
  metodo: MetodoIterativo,
  actual: IteracionSistema,
  anterior?: IteracionSistema,
  maxFilas?: number,
): FilaBarrida[] {
  const esJacobi = metodo === 'jacobi';
  const limite = maxFilas !== undefined ? Math.min(A.length, maxFilas) : A.length;
  const filas: FilaBarrida[] = [];

  for (let i = 0; i < limite; i++) {
    const fila = A[i];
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
      filas.push({
        indice: i + 1,
        origenTexto,
        formulaTex: `x_${i + 1}^{(k+1)} = \\frac{${num}}{${diag}}`,
      });
      continue;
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
    filas.push({
      indice: i + 1,
      origenTexto,
      formulaTex: `x_${i + 1}^{(${actual.k})} = \\frac{${num}}{${diag}} = ${numeroLatex(actual.x[i])}`,
    });
  }

  return filas;
}
