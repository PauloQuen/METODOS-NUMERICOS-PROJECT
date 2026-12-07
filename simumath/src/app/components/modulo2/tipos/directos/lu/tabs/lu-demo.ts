import {
  TOLERANCIA,
  formatearNumero,
  formatearResiduo,
  identidad,
  residuo,
  type Matriz,
} from '../../../../../../shared/domain/numerico/matriz';
import type { MatrizPresentada } from '../../../../../../shared/domain/matriz-vista/grupo-matrices';

export type EtapaDemoLu =
  | 'Inicio'
  | 'Descomposición'
  | 'Sustitución adelante'
  | 'Sustitución atrás'
  | 'Pivote nulo';

export interface PresetSistemaLu {
  id: string;
  etiqueta: string;
  titulo: string;
  descripcion: string;
  A: Matriz;
  b: number[];
}

export interface FilaHistorialLu {
  paso: number;
  etapa: EtapaDemoLu;
  ecuacionTex: string;
  resultadoTex: string;
  detalle: string;
}

export interface PasoDemoLu {
  paso: number;
  etapa: EtapaDemoLu;
  L: Matriz;
  U: Matriz;
  y: number[];
  x: number[];
  filaActiva?: number;
  columnaActiva?: number;
  ecuacionTex: string;
  apoyoTex?: string;
  pivoteOVariableTex: string;
  residuoTexto: string;
  mensaje: string;
  completado: boolean;
  fallido: boolean;
  matrices: MatrizPresentada[];
  historial?: FilaHistorialLu;
}

export interface SimulacionLu {
  preset: PresetSistemaLu;
  sistemaTex: string;
  pasos: PasoDemoLu[];
}

export const PRESETS_LU: readonly PresetSistemaLu[] = [
  {
    id: 'lu-2x2',
    etiqueta: '2×2 (Doolittle)',
    titulo: 'Sistema 2×2 bien condicionado',
    descripcion:
      'Una sola eliminación guarda $m_{21}$ en $L$, deja $U$ triangular superior y resuelve $L\\mathbf{y}=\\mathbf{b}$ seguido de $U\\mathbf{x}=\\mathbf{y}$.',
    A: [
      [4, 1],
      [2, 2],
    ],
    b: [10, 8],
  },
  {
    id: 'lu-3x3',
    etiqueta: '3×3 completo',
    titulo: 'Sistema 3×3 con dos columnas de eliminación',
    descripcion:
      'Reproduce la factorización completa de tres ecuaciones: tres multiplicadores almacenados en $L$, tres despejes adelante y tres hacia atrás.',
    A: [
      [2, 1, -1],
      [-3, -1, 2],
      [-2, 1, 2],
    ],
    b: [8, -11, -3],
  },
  {
    id: 'lu-pivote-nulo',
    etiqueta: '2×2 pivote nulo',
    titulo: 'Pivote nulo: necesidad de permutación PA = LU',
    descripcion:
      'El primer coeficiente diagonal es cero ($a_{11} = 0$). Sin intercambiar filas, la división por el pivote es imposible aunque la matriz no sea singular.',
    A: [
      [0, 1],
      [2, 3],
    ],
    b: [1, 5],
  },
];

/**
 * Construye toda la secuencia de instantáneas (pasos 0..N) reproduciendo
 * exactamente la lógica de `ejecutarLu` (variante Doolittle sin pivoteo).
 */
export function simularLu(preset: PresetSistemaLu): SimulacionLu {
  const A = copiarMatriz(preset.A);
  const b = [...preset.b];
  const n = A.length;
  const sistemaTex = construirSistemaTex(A, b);

  const L = identidad(n);
  const U = copiarMatriz(A);
  const y = Array<number>(n).fill(Number.NaN);
  const x = Array<number>(n).fill(Number.NaN);

  const pasos: PasoDemoLu[] = [
    {
      paso: 0,
      etapa: 'Inicio',
      L: copiarMatriz(L),
      U: copiarMatriz(U),
      y: [...y],
      x: [...x],
      ecuacionTex: sistemaTex,
      apoyoTex: String.raw`L = I_${n}, \qquad U = A`,
      pivoteOVariableTex: String.raw`\text{—}`,
      residuoTexto: 'Pendiente',
      mensaje:
        'Estado inicial: L comienza como la identidad y U como una copia de A. Pulsa «Siguiente paso» para iniciar la descomposición.',
      completado: false,
      fallido: false,
      matrices: [
        { titulo: 'A (original)', valores: copiarMatriz(A) },
        { titulo: 'L (inicial)', valores: copiarMatriz(L), operador: '=' },
        { titulo: 'U (copia)', valores: copiarMatriz(U), operador: '·' },
      ],
    },
  ];

  let indicePaso = 0;

  // Etapa 1: Descomposición Doolittle
  for (let k = 0; k < n - 1; k++) {
    const pivote = U[k][k];

    if (Math.abs(pivote) < TOLERANCIA) {
      indicePaso++;
      const filaPermutable = encontrarFilaNoNula(U, k);
      const valorDebajo = filaPermutable >= 0 ? U[filaPermutable][k] : 0;
      const ecuacionTex =
        filaPermutable >= 0
          ? `U_{${k + 1}${k + 1}} = 0 \\implies m_{${filaPermutable + 1}${k + 1}} = \\frac{${num(valorDebajo)}}{0}\\text{ (indefinido)}`
          : `U_{${k + 1}${k + 1}} = 0 \\quad (\\text{columna } ${k + 1} \\text{ nula debajo de la diagonal})`;
      const apoyoTex =
        filaPermutable >= 0
          ? `\\text{Solución: permutar } R_{${k + 1}} \\leftrightarrow R_{${filaPermutable + 1}} \\text{ para obtener } PA = LU`
          : String.raw`\text{La matriz es singular y no admite solución única.}`;
      const mensaje =
        filaPermutable >= 0
          ? `Pivote nulo en la columna ${k + 1} (U${sub(k + 1, k + 1)} = 0). No se puede dividir por cero: hay que permutar la fila ${k + 1} con la fila ${filaPermutable + 1} (PA = LU).`
          : `Pivote nulo en la columna ${k + 1} sin coeficientes no nulos debajo: la matriz es singular.`;

      pasos.push({
        paso: indicePaso,
        etapa: 'Pivote nulo',
        L: copiarMatriz(L),
        U: copiarMatriz(U),
        y: [...y],
        x: [...x],
        filaActiva: k,
        columnaActiva: k,
        ecuacionTex,
        apoyoTex,
        pivoteOVariableTex: `U_{${k + 1}${k + 1}} = 0`,
        residuoTexto: 'No resuelto',
        mensaje,
        completado: false,
        fallido: true,
        matrices: [
          { titulo: 'L (detenida)', valores: copiarMatriz(L), fila: k, columna: k },
          { titulo: 'U (pivote nulo)', valores: copiarMatriz(U), operador: '·', fila: k, columna: k },
        ],
        historial: {
          paso: indicePaso,
          etapa: 'Pivote nulo',
          ecuacionTex: `U_{${k + 1}${k + 1}} = 0`,
          resultadoTex: filaPermutable >= 0 ? `R_{${k + 1}} \\leftrightarrow R_{${filaPermutable + 1}}` : String.raw`\text{Singular}`,
          detalle: mensaje,
        },
      });
      return { preset, sistemaTex, pasos };
    }

    for (let i = k + 1; i < n; i++) {
      const valor = U[i][k];
      if (Math.abs(valor) < TOLERANCIA) continue;

      const multiplicador = valor / pivote;
      L[i][k] = multiplicador;

      for (let j = k; j < n; j++) {
        U[i][j] -= multiplicador * U[k][j];
        if (Math.abs(U[i][j]) < TOLERANCIA) {
          U[i][j] = 0;
        }
      }

      indicePaso++;
      const multTex = num(multiplicador);
      const multParen = multiplicador < 0 ? `(${multTex})` : multTex;
      const ecuacionTex = `m_{${i + 1}${k + 1}} = \\frac{${num(valor)}}{${num(pivote)}} = ${multTex}, \\qquad L_{${i + 1}${k + 1}} = ${multTex}`;
      const apoyoTex = `R_{${i + 1}} \\leftarrow R_{${i + 1}} - ${multParen}\\,R_{${k + 1}} \\implies ${filaVectorTex(U[i])}`;
      const mensaje = `Descomposición (columna ${k + 1}): el multiplicador m${sub(i + 1, k + 1)} = ${formatearNumero(multiplicador)} se guarda en L y la fila ${i + 1} de U se reduce debajo del pivote.`;

      pasos.push({
        paso: indicePaso,
        etapa: 'Descomposición',
        L: copiarMatriz(L),
        U: copiarMatriz(U),
        y: [...y],
        x: [...x],
        filaActiva: i,
        columnaActiva: k,
        ecuacionTex,
        apoyoTex,
        pivoteOVariableTex: `U_{${k + 1}${k + 1}} = ${num(pivote)},\\; m_{${i + 1}${k + 1}} = ${multTex}`,
        residuoTexto: 'Pendiente',
        mensaje,
        completado: false,
        fallido: false,
        matrices: [
          { titulo: 'L (multiplicadores)', valores: copiarMatriz(L), fila: i, columna: k },
          { titulo: 'U (triangularización)', valores: copiarMatriz(U), operador: '·', fila: i, columna: k },
        ],
        historial: {
          paso: indicePaso,
          etapa: 'Descomposición',
          ecuacionTex: `m_{${i + 1}${k + 1}} = \\frac{${num(valor)}}{${num(pivote)}} = ${multTex}`,
          resultadoTex: filaVectorTex(U[i]),
          detalle: `Se guarda L${sub(i + 1, k + 1)} = ${formatearNumero(multiplicador)} y se elimina la posición (${i + 1}, ${k + 1}) en U.`,
        },
      });
    }
  }

  // Verificar último pivote
  if (Math.abs(U[n - 1][n - 1]) < TOLERANCIA) {
    indicePaso++;
    const mensaje = `El último pivote U${sub(n, n)} es cero: la matriz es singular y no tiene solución única.`;
    pasos.push({
      paso: indicePaso,
      etapa: 'Pivote nulo',
      L: copiarMatriz(L),
      U: copiarMatriz(U),
      y: [...y],
      x: [...x],
      filaActiva: n - 1,
      columnaActiva: n - 1,
      ecuacionTex: `U_{${n}${n}} = 0`,
      pivoteOVariableTex: `U_{${n}${n}} = 0`,
      residuoTexto: 'No resuelto',
      mensaje,
      completado: false,
      fallido: true,
      matrices: [
        { titulo: 'L', valores: copiarMatriz(L), fila: n - 1, columna: n - 1 },
        { titulo: 'U (singular)', valores: copiarMatriz(U), operador: '·', fila: n - 1, columna: n - 1 },
      ],
      historial: {
        paso: indicePaso,
        etapa: 'Pivote nulo',
        ecuacionTex: `U_{${n}${n}} = 0`,
        resultadoTex: String.raw`\text{Singular}`,
        detalle: mensaje,
      },
    });
    return { preset, sistemaTex, pasos };
  }

  // Etapa 2: Sustitución hacia adelante (L·y = b)
  for (let i = 0; i < n; i++) {
    let acumulado = b[i];
    const productosTex: string[] = [];

    for (let k = 0; k < i; k++) {
      if (Math.abs(L[i][k]) < TOLERANCIA) continue;
      acumulado -= L[i][k] * y[k];
      productosTex.push(`${factorTex(L[i][k])} \\cdot ${factorTex(y[k])}`);
    }

    y[i] = acumulado;
    indicePaso++;

    const ecuacionTex =
      productosTex.length > 0
        ? `y_{${i + 1}} = ${num(b[i])} - ${productosTex.join(' - ')} = ${num(y[i])}`
        : `y_{${i + 1}} = b_{${i + 1}} = ${num(y[i])}`;

    pasos.push({
      paso: indicePaso,
      etapa: 'Sustitución adelante',
      L: copiarMatriz(L),
      U: copiarMatriz(U),
      y: [...y],
      x: [...x],
      filaActiva: i,
      ecuacionTex,
      apoyoTex: String.raw`L\mathbf{y} = \mathbf{b}\quad(\text{diagonal de } L \text{ unitaria})`,
      pivoteOVariableTex: `y_{${i + 1}} = ${num(y[i])}`,
      residuoTexto: 'Pendiente',
      mensaje: `Sustitución hacia adelante: se despeja y${subIndice(i + 1)} = ${formatearNumero(y[i])} usando la fila ${i + 1} de L.`,
      completado: false,
      fallido: false,
      matrices: [
        { titulo: 'L', valores: copiarMatriz(L), fila: i },
        { titulo: 'y', valores: vectorColumna(y), operador: '·', fila: i },
        { titulo: 'b', valores: vectorColumna(b), operador: '=', fila: i },
      ],
      historial: {
        paso: indicePaso,
        etapa: 'Sustitución adelante',
        ecuacionTex,
        resultadoTex: `y_{${i + 1}} = ${num(y[i])}`,
        detalle: `Se calcula y${subIndice(i + 1)} desde L·y = b sin divisiones.`,
      },
    });
  }

  // Etapa 3: Sustitución hacia atrás (U·x = y)
  for (let i = n - 1; i >= 0; i--) {
    let acumulado = y[i];
    const productosTex: string[] = [];

    for (let k = i + 1; k < n; k++) {
      if (Math.abs(U[i][k]) < TOLERANCIA) continue;
      acumulado -= U[i][k] * x[k];
      productosTex.push(`${factorTex(U[i][k])} \\cdot ${factorTex(x[k])}`);
    }

    x[i] = acumulado / U[i][i];
    indicePaso++;

    const numeradorTex =
      productosTex.length > 0
        ? `${num(y[i])} - ${productosTex.join(' - ')}`
        : `${num(y[i])}`;
    const ecuacionTex = `x_{${i + 1}} = \\frac{${numeradorTex}}{${num(U[i][i])}} = ${num(x[i])}`;

    const esUltimo = i === 0;
    const res = esUltimo ? residuo(A, x, b) : undefined;
    const residuoTexto = esUltimo ? formatearResiduo(res) : 'Pendiente';
    const mensaje = esUltimo
      ? `¡Sistema resuelto! Se despeja x₁ = ${formatearNumero(x[0])}. Solución: (${x.map((v) => formatearNumero(v)).join(', ')}) con residuo ‖Ax − b‖∞ = ${residuoTexto}.`
      : `Sustitución hacia atrás: se despeja x${subIndice(i + 1)} = ${formatearNumero(x[i])} dividiendo por el pivote U${sub(i + 1, i + 1)} = ${formatearNumero(U[i][i])}.`;

    pasos.push({
      paso: indicePaso,
      etapa: 'Sustitución atrás',
      L: copiarMatriz(L),
      U: copiarMatriz(U),
      y: [...y],
      x: [...x],
      filaActiva: i,
      ecuacionTex,
      apoyoTex: esUltimo
        ? `\\mathbf{x} = ${vectorTextoTex(x)}, \\qquad \\|A\\mathbf{x} - \\mathbf{b}\\|_{\\infty} = ${residuoTexto}`
        : String.raw`U\mathbf{x} = \mathbf{y}`,
      pivoteOVariableTex: `U_{${i + 1}${i + 1}} = ${num(U[i][i])},\\; x_{${i + 1}} = ${num(x[i])}`,
      residuoTexto,
      mensaje,
      completado: esUltimo,
      fallido: false,
      matrices: [
        { titulo: 'U', valores: copiarMatriz(U), fila: i },
        { titulo: 'x', valores: vectorColumna(x), operador: '·', fila: i },
        { titulo: 'y', valores: vectorColumna(y), operador: '=', fila: i },
      ],
      historial: {
        paso: indicePaso,
        etapa: 'Sustitución atrás',
        ecuacionTex,
        resultadoTex: `x_{${i + 1}} = ${num(x[i])}`,
        detalle: esUltimo
          ? `Última incógnita despejada; residuo ‖Ax − b‖∞ = ${residuoTexto}.`
          : `Se despeja x${subIndice(i + 1)} dividiendo por U${sub(i + 1, i + 1)}.`,
      },
    });
  }

  return { preset, sistemaTex, pasos };
}

function copiarMatriz(m: Matriz): Matriz {
  return m.map((fila) => [...fila]);
}

function vectorColumna(v: number[]): Matriz {
  return v.map((valor) => [valor]);
}

function encontrarFilaNoNula(U: Matriz, k: number): number {
  for (let i = k + 1; i < U.length; i++) {
    if (Math.abs(U[i][k]) >= TOLERANCIA) return i;
  }
  return -1;
}

function num(v: number): string {
  if (!Number.isFinite(v)) return String.raw`\text{—}`;
  return formatearNumero(v);
}

function factorTex(v: number): string {
  const texto = num(v);
  return v < 0 ? `(${texto})` : texto;
}

function filaVectorTex(fila: number[]): string {
  return `\\begin{bmatrix} ${fila.map((v) => num(v)).join(' & ')} \\end{bmatrix}`;
}

function vectorTextoTex(v: number[]): string {
  return `\\begin{bmatrix} ${v.map((x) => num(x)).join(' & ')} \\end{bmatrix}^{\\top}`;
}

function construirSistemaTex(A: Matriz, b: number[]): string {
  const ecuaciones = A.map((fila, i) => {
    const terminos: string[] = [];
    fila.forEach((coef, j) => {
      if (Math.abs(coef) < TOLERANCIA) return;
      const absCoef = Math.abs(coef);
      const coefTex = Math.abs(absCoef - 1) < TOLERANCIA ? '' : num(absCoef);
      const varTex = `${coefTex}x_{${j + 1}}`;
      if (terminos.length === 0) {
        terminos.push(coef < 0 ? `-${varTex}` : varTex);
      } else {
        terminos.push(coef < 0 ? `- ${varTex}` : `+ ${varTex}`);
      }
    });
    const izq = terminos.length > 0 ? terminos.join(' ') : '0';
    return `${izq} = ${num(b[i] ?? 0)}`;
  });
  return `\\begin{cases} ${ecuaciones.join(String.raw` \\ `)} \\end{cases}`;
}

function sub(i: number, j: number): string {
  return `${subIndice(i)}${subIndice(j)}`;
}

function subIndice(n: number): string {
  const digitos = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];
  return String(n)
    .split('')
    .map((d) => digitos[Number(d)] ?? d)
    .join('');
}
