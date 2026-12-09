import {
  TOLERANCIA,
  copiarMatriz,
  formatearNumero,
  residuo,
  type SistemaLineal,
} from '../../../../../../shared/domain/numerico/matriz';

/** Etapas posibles en la demostración interactiva de Gauss. */
export type EtapaDemoGauss =
  | 'Inicio'
  | 'Pivoteo'
  | 'Eliminación'
  | 'Sustitución'
  | 'Singular';

/** Caso preconfigurado para el laboratorio interactivo de Gauss. */
export interface CasoDemoGauss {
  id: string;
  etiqueta: string;
  titulo: string;
  descripcion: string;
  sistema: SistemaLineal;
}

/** Instantánea completa de un paso de eliminación gaussiana con pivoteo parcial. */
export interface InstantaneaGauss {
  paso: number;
  etapa: EtapaDemoGauss;
  matriz: number[][];
  filaActiva?: number;
  columnaActiva?: number;
  pivote?: number;
  factor?: number;
  intercambios: number;
  residuo?: number;
  solucionParcial?: number[][];
  filaVectorActiva?: number;
  ecuacionTex: string;
  explicacion: string;
  resumenTex: string;
  mensaje: string;
  completado: boolean;
  esSingular: boolean;
}

/** Tres sistemas didácticos para explorar pivoteo, pivote cero y singularidad. */
export const CASOS_DEMO_GAUSS: readonly CasoDemoGauss[] = [
  {
    id: 'gauss-3x3-pivoteo',
    etiqueta: '3×3 con pivoteo',
    titulo: 'Sistema 3×3 con dos pivoteos parciales',
    descripcion:
      'En cada columna intercambia filas para tomar el mayor valor absoluto como pivote y evitar divisores pequeños.',
    sistema: {
      A: [
        [2, 1, -1],
        [-3, -1, 2],
        [-2, 1, 2],
      ],
      b: [8, -11, -3],
    },
  },
  {
    id: 'gauss-2x2-pivote-cero',
    etiqueta: '2×2 pivote cero',
    titulo: 'Sistema 2×2 con pivote inicial nulo',
    descripcion:
      'El coeficiente inicial es cero; el pivoteo parcial reordena las ecuaciones antes de intentar dividir.',
    sistema: {
      A: [
        [0, 1],
        [2, -3],
      ],
      b: [1, 8],
    },
  },
  {
    id: 'gauss-2x2-singular',
    etiqueta: '2×2 singular',
    titulo: 'Sistema 2×2 singular sin solución única',
    descripcion:
      'La segunda fila es múltiplo de la primera en A, pero no en b: aparece un pivote nulo y el método se detiene.',
    sistema: {
      A: [
        [1, 2],
        [2, 4],
      ],
      b: [3, 7],
    },
  },
];

/** Formatea un número para mostrarlo dentro de expresiones KaTeX (máx. 4 decimales). */
export function texNumero(v: number): string {
  if (!Number.isFinite(v)) return String.raw`\text{—}`;
  if (Math.abs(v) < TOLERANCIA) return '0';
  const redondeado = Number(v.toFixed(4));
  return Object.is(redondeado, -0) || redondeado === 0 ? '0' : String(redondeado);
}

/** Envuelve un número negativo entre paréntesis para evitar signos seguidos en KaTeX. */
function texParen(v: number): string {
  const texto = texNumero(v);
  return Number(texto) < 0 ? `(${texto})` : texto;
}

/** Formatea el sistema inicial A·x = b como llaves de ecuaciones en LaTeX (o forma compacta si n > 6). */
function sistemaCasesTex(sistema: SistemaLineal): string {
  const n = sistema.A.length;
  if (n === 0) return String.raw`\text{Sistema vacío}`;
  if (n > 6) {
    return String.raw`A\mathbf{x} = \mathbf{b} \quad (${n} \times ${n})`;
  }
  const filas = sistema.A.map((fila, i) => {
    const terminos: string[] = [];
    for (let j = 0; j < fila.length; j++) {
      const coef = fila[j];
      if (Math.abs(coef) < TOLERANCIA) continue;
      const idx = j + 1;
      const absCoef = Math.abs(coef);
      const coefTex = Math.abs(absCoef - 1) < TOLERANCIA ? '' : `${texNumero(absCoef)}\\,`;
      if (terminos.length === 0) {
        const signo = coef < 0 ? '-' : '';
        terminos.push(`${signo}${coefTex}x_${idx}`);
      } else {
        const signo = coef < 0 ? ' - ' : ' + ';
        terminos.push(`${signo}${coefTex}x_${idx}`);
      }
    }
    const izq = terminos.length > 0 ? terminos.join('') : '0';
    return `${izq} = ${texNumero(sistema.b[i] ?? 0)}`;
  });
  return String.raw`\begin{cases}${filas.join(String.raw` \\ `)}\end{cases}`;
}

/** Construye la expresión del numerador en sustitución hacia atrás sin usar '/'. */
function numeradorSustitucionTex(
  fila: number[],
  x: number[],
  i: number,
  n: number,
): { tex: string; tieneTerminos: boolean } {
  const partes: string[] = [texNumero(fila[n])];
  let tieneTerminos = false;

  for (let j = i + 1; j < n; j++) {
    const coef = fila[j];
    if (Math.abs(coef) < TOLERANCIA) continue;
    tieneTerminos = true;
    const signo = coef < 0 ? '+' : '-';
    partes.push(`${signo} ${texNumero(Math.abs(coef))}\\cdot ${texParen(x[j])}`);
  }

  return { tex: partes.join(' '), tieneTerminos };
}

/**
 * Genera la secuencia completa de instantáneas de eliminación gaussiana con
 * pivoteo parcial, reproduciendo exactamente la lógica de `ejecutarGauss`.
 */
export function generarInstantaneasGauss(sistema: SistemaLineal): InstantaneaGauss[] {
  const n = sistema.A.length;
  const M: number[][] = sistema.A.map((fila, i) => [...fila, sistema.b[i] ?? 0]);
  const instantaneas: InstantaneaGauss[] = [];
  let paso = 0;
  let intercambios = 0;

  instantaneas.push({
    paso: 0,
    etapa: 'Inicio',
    matriz: copiarMatriz(M),
    intercambios: 0,
    ecuacionTex: sistemaCasesTex(sistema),
    explicacion:
      'Se parte de la matriz aumentada $[A \\mid \\mathbf{b}]$. En cada columna $k$ se elige el pivote de mayor valor absoluto.',
    resumenTex: String.raw`[A \mid \mathbf{b}]`,
    mensaje: 'Pulsa «Siguiente paso» para iniciar la eliminación gaussiana.',
    completado: false,
    esSingular: false,
  });

  if (n === 0) {
    return instantaneas;
  }

  for (let k = 0; k < n - 1; k++) {
    let p = k;
    for (let i = k + 1; i < n; i++) {
      if (Math.abs(M[i][k]) > Math.abs(M[p][k])) {
        p = i;
      }
    }

    if (p !== k) {
      const valorAnterior = M[k][k];
      const temp = M[k];
      M[k] = M[p];
      M[p] = temp;
      intercambios++;
      paso++;

      instantaneas.push({
        paso,
        etapa: 'Pivoteo',
        matriz: copiarMatriz(M),
        filaActiva: k,
        columnaActiva: k,
        pivote: M[k][k],
        intercambios,
        ecuacionTex: String.raw`R_${k + 1} \leftrightarrow R_${p + 1}, \qquad |${texNumero(M[k][k])}| > |${texNumero(valorAnterior)}|`,
        explicacion: `En la columna $${k + 1}$, la fila $${p + 1}$ tiene mayor magnitud ($|${texNumero(M[k][k])}|$); se intercambia con la fila $${k + 1}$.`,
        resumenTex: String.raw`R_${k + 1} \leftrightarrow R_${p + 1}`,
        mensaje: `Paso ${paso}: pivoteo parcial en la columna ${k + 1}. El pivote pasa a ser ${formatearNumero(M[k][k])}.`,
        completado: false,
        esSingular: false,
      });
    }

    if (Math.abs(M[k][k]) < TOLERANCIA) {
      paso++;
      instantaneas.push({
        paso,
        etapa: 'Singular',
        matriz: copiarMatriz(M),
        filaActiva: k,
        columnaActiva: k,
        pivote: M[k][k],
        intercambios,
        ecuacionTex: String.raw`a_{${k + 1}${k + 1}} = 0 \implies \text{matriz singular}`,
        explicacion: `Todos los coeficientes desde la fila $${k + 1}$ hacia abajo en la columna $${k + 1}$ son nulos.`,
        resumenTex: String.raw`a_{${k + 1}${k + 1}} = 0 \;\text{(singular)}`,
        mensaje: `Matriz singular: el pivote de la columna ${k + 1} es cero. El sistema no tiene solución única.`,
        completado: true,
        esSingular: true,
      });
      return instantaneas;
    }

    for (let i = k + 1; i < n; i++) {
      if (Math.abs(M[i][k]) < TOLERANCIA) {
        continue;
      }

      const aik = M[i][k];
      const akk = M[k][k];
      const factor = aik / akk;

      for (let j = k; j <= n; j++) {
        M[i][j] -= factor * M[k][j];
      }
      for (let j = k; j <= n; j++) {
        if (Math.abs(M[i][j]) < TOLERANCIA) {
          M[i][j] = 0;
        }
      }

      paso++;
      instantaneas.push({
        paso,
        etapa: 'Eliminación',
        matriz: copiarMatriz(M),
        filaActiva: i,
        columnaActiva: k,
        pivote: akk,
        factor,
        intercambios,
        ecuacionTex: String.raw`\begin{gathered} m_{${i + 1}${k + 1}} = \frac{${texNumero(aik)}}{${texNumero(akk)}} = ${texNumero(factor)} \\ R_${i + 1} \leftarrow R_${i + 1} - ${texParen(factor)}\,R_${k + 1} \end{gathered}`,
        explicacion: `Se anula $a_{${i + 1}${k + 1}}$ restando $m_{${i + 1}${k + 1}}\\,R_${k + 1}$ a la fila $${i + 1}$.`,
        resumenTex: String.raw`R_${i + 1} \leftarrow R_${i + 1} - ${texParen(factor)}\,R_${k + 1}`,
        mensaje: `Paso ${paso}: se eliminó el coeficiente de x${subscriptUnicode(k + 1)} en la fila ${i + 1} con factor ${texNumero(factor)}.`,
        completado: false,
        esSingular: false,
      });
    }
  }

  if (Math.abs(M[n - 1][n - 1]) < TOLERANCIA) {
    paso++;
    instantaneas.push({
      paso,
      etapa: 'Singular',
      matriz: copiarMatriz(M),
      filaActiva: n - 1,
      columnaActiva: n - 1,
      pivote: 0,
      intercambios,
      ecuacionTex: String.raw`u_{${n}${n}} = 0 \implies 0\,x_${n} = ${texNumero(M[n - 1][n])} \;\text{(singular)}`,
      explicacion: `El último pivote $u_{${n}${n}}$ es cero tras la triangularización: no es posible despejar $x_${n}$ de forma única.`,
      resumenTex: String.raw`u_{${n}${n}} = 0 \;\text{(singular)}`,
      mensaje:
        'Matriz singular: el último pivote es cero. El sistema no tiene solución única y el método se detiene.',
      completado: true,
      esSingular: true,
    });
    return instantaneas;
  }

  const x: number[] = new Array(n).fill(0);
  const resueltas: boolean[] = new Array(n).fill(false);

  for (let i = n - 1; i >= 0; i--) {
    const { tex: numTex, tieneTerminos } = numeradorSustitucionTex(M[i], x, i, n);
    let acumulado = M[i][n];
    for (let j = i + 1; j < n; j++) {
      acumulado -= M[i][j] * x[j];
    }
    x[i] = acumulado / M[i][i];
    resueltas[i] = true;

    const vectorParcial = x.map((valor, idx) => [resueltas[idx] ? valor : Number.NaN]);
    const esUltimoPaso = i === 0;
    const res = esUltimoPaso ? residuo(sistema.A, x, sistema.b) : undefined;

    const ecuacionTex = tieneTerminos
      ? String.raw`x_${i + 1} = \frac{${numTex}}{${texNumero(M[i][i])}} = \frac{${texNumero(acumulado)}}{${texNumero(M[i][i])}} = ${texNumero(x[i])}`
      : String.raw`x_${i + 1} = \frac{${texNumero(M[i][n])}}{${texNumero(M[i][i])}} = ${texNumero(x[i])}`;

    paso++;
    instantaneas.push({
      paso,
      etapa: 'Sustitución',
      matriz: copiarMatriz(M),
      filaActiva: i,
      columnaActiva: i,
      pivote: M[i][i],
      intercambios,
      residuo: res,
      solucionParcial: vectorParcial,
      filaVectorActiva: i,
      ecuacionTex,
      explicacion: `Se despeja $x_${i + 1}$ desde la fila $${i + 1}$ usando las incógnitas ya calculadas.`,
      resumenTex: String.raw`x_${i + 1} = ${texNumero(x[i])}`,
      mensaje: esUltimoPaso
        ? `Sistema resuelto: (${x.map((v) => texNumero(v)).join(', ')}). Residuo ‖Ax − b‖∞ = ${res !== undefined && Math.abs(res) < TOLERANCIA ? '0' : res?.toExponential(2)}.`
        : `Paso ${paso}: se despejó x${subscriptUnicode(i + 1)} = ${texNumero(x[i])}.`,
      completado: esUltimoPaso,
      esSingular: false,
    });
  }

  return instantaneas;
}

function subscriptUnicode(n: number): string {
  const mapa: Record<string, string> = {
    '0': '₀',
    '1': '₁',
    '2': '₂',
    '3': '₃',
    '4': '₄',
    '5': '₅',
    '6': '₆',
    '7': '₇',
    '8': '₈',
    '9': '₉',
  };
  return String(n)
    .split('')
    .map((d) => mapa[d] ?? d)
    .join('');
}
