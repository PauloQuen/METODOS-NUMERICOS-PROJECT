import {
  TOLERANCIA,
  copiarMatriz,
  formatearNumero,
  formatearResiduo,
  identidad,
  nula,
  residuo,
  type Matriz,
} from '../../../../../../shared/domain/numerico/matriz';
import type { MatrizPresentada } from '../../../../../../shared/domain/matriz-vista/grupo-matrices';

export type VarianteLu = 'doolittle' | 'crout' | 'cholesky';

export type EtapaDemoLu =
  | 'Inicio'
  | 'Descomposición'
  | 'Sustitución adelante'
  | 'Sustitución atrás'
  | 'Pivote nulo'
  | 'No definida positiva';

export interface PresetSistemaLu {
  id: string;
  variante: VarianteLu;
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

export const PRESETS_LU_POR_VARIANTE: Record<VarianteLu, readonly PresetSistemaLu[]> = {
  doolittle: [
    {
      id: 'lu-2x2',
      variante: 'doolittle',
      etiqueta: '2×2 (Doolittle)',
      titulo: 'Sistema 2×2 bien condicionado (Doolittle)',
      descripcion:
        'Doolittle fija $L_{ii} = 1$, guarda $m_{21}$ en $L$, deja $U$ triangular superior y resuelve $L\\mathbf{y}=\\mathbf{b}$ seguido de $U\\mathbf{x}=\\mathbf{y}$.',
      A: [
        [4, 1],
        [2, 2],
      ],
      b: [10, 8],
    },
    {
      id: 'lu-3x3',
      variante: 'doolittle',
      etiqueta: '3×3 completo',
      titulo: 'Sistema 3×3 con dos columnas de eliminación',
      descripcion:
        'Reproduce la factorización Doolittle completa de tres ecuaciones: tres multiplicadores almacenados en $L$, tres despejes adelante y tres hacia atrás.',
      A: [
        [2, 1, -1],
        [-3, -1, 2],
        [-2, 1, 2],
      ],
      b: [8, -11, -3],
    },
    {
      id: 'lu-pivote-nulo',
      variante: 'doolittle',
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
  ],
  crout: [
    {
      id: 'crout-2x2',
      variante: 'crout',
      etiqueta: '2×2 (Crout)',
      titulo: 'Sistema 2×2 bien condicionado (Crout)',
      descripcion:
        'Crout fija $U_{ii} = 1$, calcula alternadamente columnas de $L$ y filas de $U$, y resuelve $L\\mathbf{y}=\\mathbf{b}$ seguido de $U\\mathbf{x}=\\mathbf{y}$ sin divisiones atrás.',
      A: [
        [4, 1],
        [2, 2],
      ],
      b: [10, 8],
    },
    {
      id: 'crout-3x3',
      variante: 'crout',
      etiqueta: '3×3 completo',
      titulo: 'Sistema 3×3 completo por Crout',
      descripcion:
        'Construye $L$ columna a columna y $U$ fila a fila con diagonal unitaria ($U_{ii} = 1$), obteniendo la misma solución $(2, 3, -1)$ que Doolittle.',
      A: [
        [2, 1, -1],
        [-3, -1, 2],
        [-2, 1, 2],
      ],
      b: [8, -11, -3],
    },
    {
      id: 'crout-pivote-nulo',
      variante: 'crout',
      etiqueta: '2×2 pivote nulo',
      titulo: 'Pivote nulo en Crout (L₁₁ = 0)',
      descripcion:
        'Al calcular la primera columna de $L$ resulta $L_{11} = 0$. Sin permutación previa ($PA = LU$), no se puede dividir por $L_{11}$ para hallar la primera fila de $U$.',
      A: [
        [0, 1],
        [2, 3],
      ],
      b: [1, 5],
    },
  ],
  cholesky: [
    {
      id: 'cholesky-2x2',
      variante: 'cholesky',
      etiqueta: '2×2 SDP',
      titulo: 'Matriz 2×2 simétrica definida positiva',
      descripcion:
        'Al ser $A = A^{\\top}$ y definida positiva, Cholesky factoriza $A = L \\cdot L^{\\top}$ con $L_{ii} > 0$ usando raíces cuadradas y la mitad de operaciones.',
      A: [
        [4, 2],
        [2, 5],
      ],
      b: [8, 12],
    },
    {
      id: 'cholesky-3x3',
      variante: 'cholesky',
      etiqueta: '3×3 SDP',
      titulo: 'Matriz 3×3 simétrica definida positiva',
      descripcion:
        'Descompone $A = L \\cdot L^{\\top}$ fila por fila sin pivoteo: todos los radicandos son positivos y las dos sustituciones producen la solución exacta $(1, 2, -1)$.',
      A: [
        [4, 2, -4],
        [2, 10, 1],
        [-4, 1, 9],
      ],
      b: [12, 21, -11],
    },
    {
      id: 'cholesky-no-sdp',
      variante: 'cholesky',
      etiqueta: '2×2 no SDP',
      titulo: 'Matriz simétrica no definida positiva',
      descripcion:
        'Aunque $A$ es simétrica, no es definida positiva: en el segundo paso el radicando $5 - 3^2 = -4 \\le 0$ impide calcular $L_{22} \\in \\mathbb{R}$ y detiene Cholesky.',
      A: [
        [4, 6],
        [6, 5],
      ],
      b: [10, 11],
    },
  ],
};

export const PRESETS_LU: readonly PresetSistemaLu[] = PRESETS_LU_POR_VARIANTE.doolittle;

/**
 * Construye toda la secuencia de instantáneas (pasos 0..N) despachando
 * según la variante seleccionada: Doolittle, Crout o Cholesky.
 */
export function simularLu(preset: PresetSistemaLu): SimulacionLu {
  const A = copiarMatriz(preset.A);
  const b = [...preset.b];
  const sistemaTex = construirSistemaTex(A, b);

  switch (preset.variante) {
    case 'crout':
      return simularCrout(preset, A, b, sistemaTex);
    case 'cholesky':
      return simularCholesky(preset, A, b, sistemaTex);
    case 'doolittle':
    default:
      return simularDoolittle(preset, A, b, sistemaTex);
  }
}

function simularDoolittle(
  preset: PresetSistemaLu,
  A: Matriz,
  b: number[],
  sistemaTex: string,
): SimulacionLu {
  const n = A.length;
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
        'Estado inicial (Doolittle): L comienza como la identidad y U como una copia de A. Pulsa «Siguiente paso» para iniciar la descomposición.',
      completado: false,
      fallido: false,
      matrices: [
        { titulo: 'A (original)', valores: copiarMatriz(A) },
        { titulo: 'L (inicial)', valores: copiarMatriz(L), operador: '=' },
        { titulo: 'U (copia)', valores: copiarMatriz(U), operador: '·' },
      ],
    },
  ];

  if (n === 0) {
    return { preset, sistemaTex, pasos };
  }

  let indicePaso = 0;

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
          resultadoTex:
            filaPermutable >= 0 ? `R_{${k + 1}} \\leftrightarrow R_{${filaPermutable + 1}}` : String.raw`\text{Singular}`,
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

  indicePaso = agregarSustituciones({
    A,
    L,
    U,
    b,
    y,
    x,
    pasos,
    indicePaso,
    esUnitariaL: true,
    esUnitariaU: false,
    esCholesky: false,
  });

  return { preset, sistemaTex, pasos };
}

function simularCrout(
  preset: PresetSistemaLu,
  A: Matriz,
  b: number[],
  sistemaTex: string,
): SimulacionLu {
  const n = A.length;
  const L = nula(n);
  const U = identidad(n);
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
      apoyoTex: String.raw`L = 0_{${n}\times ${n}}, \qquad U = I_${n}\;\;(U_{ii} = 1)`,
      pivoteOVariableTex: String.raw`\text{—}`,
      residuoTexto: 'Pendiente',
      mensaje:
        'Estado inicial (Crout): L comienza en cero y U como la identidad (Uᵢᵢ = 1). Pulsa «Siguiente paso» para calcular columnas de L y filas de U.',
      completado: false,
      fallido: false,
      matrices: [
        { titulo: 'A (original)', valores: copiarMatriz(A) },
        { titulo: 'L (inicial)', valores: copiarMatriz(L), operador: '=' },
        { titulo: 'U (identidad)', valores: copiarMatriz(U), operador: '·' },
      ],
    },
  ];

  let indicePaso = 0;

  for (let k = 0; k < n; k++) {
    // Columna k de L: L[i][k] = A[i][k] - sum_{s < k} L[i][s] * U[s][k]
    for (let i = k; i < n; i++) {
      let acumulado = A[i][k];
      const productosTex: string[] = [];

      for (let s = 0; s < k; s++) {
        if (Math.abs(L[i][s]) < TOLERANCIA || Math.abs(U[s][k]) < TOLERANCIA) continue;
        acumulado -= L[i][s] * U[s][k];
        productosTex.push(`${factorTex(L[i][s])} \\cdot ${factorTex(U[s][k])}`);
      }

      const valor = Math.abs(acumulado) < TOLERANCIA ? 0 : acumulado;
      const cambio = Math.abs(valor - L[i][k]) >= TOLERANCIA;
      L[i][k] = valor;

      if (cambio) {
        indicePaso++;
        const ecuacionTex =
          productosTex.length > 0
            ? `L_{${i + 1}${k + 1}} = ${num(A[i][k])} - ${productosTex.join(' - ')} = ${num(valor)}`
            : `L_{${i + 1}${k + 1}} = A_{${i + 1}${k + 1}} = ${num(valor)}`;
        const apoyoTex =
          k > 0
            ? `L_{ik} = A_{ik} - \\sum_{s=1}^{${k}} L_{is}\\,U_{sk}, \\qquad U_{${k + 1}${k + 1}} = 1`
            : String.raw`L_{i1} = A_{i1}, \qquad U_{11} = 1`;
        const mensaje = `Crout (columna ${k + 1} de L): se calcula L${sub(i + 1, k + 1)} = ${formatearNumero(valor)}.`;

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
          pivoteOVariableTex: `L_{${i + 1}${k + 1}} = ${num(valor)}`,
          residuoTexto: 'Pendiente',
          mensaje,
          completado: false,
          fallido: false,
          matrices: [
            { titulo: 'L (columna activa)', valores: copiarMatriz(L), fila: i, columna: k },
            { titulo: 'U (diagonal unitaria)', valores: copiarMatriz(U), operador: '·', fila: k, columna: k },
          ],
          historial: {
            paso: indicePaso,
            etapa: 'Descomposición',
            ecuacionTex,
            resultadoTex: `L_{${i + 1}${k + 1}} = ${num(valor)}`,
            detalle: `Se calcula el elemento L${sub(i + 1, k + 1)} de la columna ${k + 1}.`,
          },
        });
      }
    }

    // Verificar pivote L[k][k]
    if (Math.abs(L[k][k]) < TOLERANCIA) {
      indicePaso++;
      const filaPermutable = encontrarFilaNoNula(A, k);
      const ecuacionTex =
        k + 1 < n
          ? `L_{${k + 1}${k + 1}} = 0 \\implies U_{${k + 1}${k + 2}} = \\frac{${num(A[k][k + 1])}}{0}\\text{ (indefinido)}`
          : `L_{${k + 1}${k + 1}} = 0`;
      const apoyoTex =
        filaPermutable >= 0
          ? `\\text{Solución: permutar } R_{${k + 1}} \\leftrightarrow R_{${filaPermutable + 1}} \\text{ para obtener } PA = LU`
          : String.raw`\text{La matriz es singular y no admite factorización Crout pura.}`;
      const mensaje =
        filaPermutable >= 0
          ? `Pivote nulo en Crout: L${sub(k + 1, k + 1)} = 0. No se puede dividir por L${sub(k + 1, k + 1)} para hallar la fila ${k + 1} de U; se requiere permutar filas (PA = LU).`
          : `Pivote nulo en Crout (L${sub(k + 1, k + 1)} = 0): la matriz es singular.`;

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
        pivoteOVariableTex: `L_{${k + 1}${k + 1}} = 0`,
        residuoTexto: 'No resuelto',
        mensaje,
        completado: false,
        fallido: true,
        matrices: [
          { titulo: 'L (pivote nulo)', valores: copiarMatriz(L), fila: k, columna: k },
          { titulo: 'U (detenida)', valores: copiarMatriz(U), operador: '·', fila: k, columna: k },
        ],
        historial: {
          paso: indicePaso,
          etapa: 'Pivote nulo',
          ecuacionTex: `L_{${k + 1}${k + 1}} = 0`,
          resultadoTex:
            filaPermutable >= 0 ? `R_{${k + 1}} \\leftrightarrow R_{${filaPermutable + 1}}` : String.raw`\text{Singular}`,
          detalle: mensaje,
        },
      });
      return { preset, sistemaTex, pasos };
    }

    // Fila k de U: U[k][j] = (A[k][j] - sum_{s < k} L[k][s] * U[s][j]) / L[k][k]
    for (let j = k + 1; j < n; j++) {
      let acumulado = A[k][j];
      const productosTex: string[] = [];

      for (let s = 0; s < k; s++) {
        if (Math.abs(L[k][s]) < TOLERANCIA || Math.abs(U[s][j]) < TOLERANCIA) continue;
        acumulado -= L[k][s] * U[s][j];
        productosTex.push(`${factorTex(L[k][s])} \\cdot ${factorTex(U[s][j])}`);
      }

      const cociente = acumulado / L[k][k];
      const valor = Math.abs(cociente) < TOLERANCIA ? 0 : cociente;
      U[k][j] = valor;

      indicePaso++;
      const numeradorTex =
        productosTex.length > 0 ? `${num(A[k][j])} - ${productosTex.join(' - ')}` : num(A[k][j]);
      const ecuacionTex = `U_{${k + 1}${j + 1}} = \\frac{${numeradorTex}}{${num(L[k][k])}} = ${num(valor)}`;
      const apoyoTex = `L_{${k + 1}${k + 1}} = ${num(L[k][k])}, \\qquad U_{${k + 1}${k + 1}} = 1`;
      const mensaje = `Crout (fila ${k + 1} de U): se divide por L${sub(k + 1, k + 1)} = ${formatearNumero(L[k][k])} y se obtiene U${sub(k + 1, j + 1)} = ${formatearNumero(valor)}.`;

      pasos.push({
        paso: indicePaso,
        etapa: 'Descomposición',
        L: copiarMatriz(L),
        U: copiarMatriz(U),
        y: [...y],
        x: [...x],
        filaActiva: k,
        columnaActiva: j,
        ecuacionTex,
        apoyoTex,
        pivoteOVariableTex: `L_{${k + 1}${k + 1}} = ${num(L[k][k])},\\; U_{${k + 1}${j + 1}} = ${num(valor)}`,
        residuoTexto: 'Pendiente',
        mensaje,
        completado: false,
        fallido: false,
        matrices: [
          { titulo: 'L (triangular inferior)', valores: copiarMatriz(L), fila: k, columna: k },
          { titulo: 'U (fila activa)', valores: copiarMatriz(U), operador: '·', fila: k, columna: j },
        ],
        historial: {
          paso: indicePaso,
          etapa: 'Descomposición',
          ecuacionTex,
          resultadoTex: `U_{${k + 1}${j + 1}} = ${num(valor)}`,
          detalle: `Se calcula U${sub(k + 1, j + 1)} dividiendo entre L${sub(k + 1, k + 1)}.`,
        },
      });
    }
  }

  indicePaso = agregarSustituciones({
    A,
    L,
    U,
    b,
    y,
    x,
    pasos,
    indicePaso,
    esUnitariaL: false,
    esUnitariaU: true,
    esCholesky: false,
  });

  return { preset, sistemaTex, pasos };
}

function simularCholesky(
  preset: PresetSistemaLu,
  A: Matriz,
  b: number[],
  sistemaTex: string,
): SimulacionLu {
  const n = A.length;
  const L = nula(n);
  const LT = nula(n);
  const y = Array<number>(n).fill(Number.NaN);
  const x = Array<number>(n).fill(Number.NaN);

  const pasos: PasoDemoLu[] = [
    {
      paso: 0,
      etapa: 'Inicio',
      L: copiarMatriz(L),
      U: copiarMatriz(LT),
      y: [...y],
      x: [...x],
      ecuacionTex: sistemaTex,
      apoyoTex: String.raw`A = L \cdot L^{\top}, \qquad A = A^{\top}\text{ y }\mathbf{v}^{\top}A\mathbf{v} > 0`,
      pivoteOVariableTex: String.raw`\text{—}`,
      residuoTexto: 'Pendiente',
      mensaje:
        'Estado inicial (Cholesky): se busca L triangular inferior con Lᵢᵢ > 0 tal que A = L·Lᵀ. Pulsa «Siguiente paso» para verificar simetría y calcular L.',
      completado: false,
      fallido: false,
      matrices: [
        { titulo: 'A (original)', valores: copiarMatriz(A) },
        { titulo: 'L (inicial)', valores: copiarMatriz(L), operador: '=' },
        { titulo: 'Lᵀ (inicial)', valores: copiarMatriz(LT), operador: '·' },
      ],
    },
  ];

  let indicePaso = 0;

  // Verificar simetría A = Aᵀ
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      if (Math.abs(A[i][j] - A[j][i]) >= TOLERANCIA) {
        indicePaso++;
        const ecuacionTex = `A_{${i + 1}${j + 1}} = ${num(A[i][j])} \\neq A_{${j + 1}${i + 1}} = ${num(A[j][i])}`;
        const apoyoTex = String.raw`\text{Cholesky exige } A = A^{\top} \text{ y } \mathbf{v}^{\top}A\mathbf{v} > 0\;\forall\mathbf{v}\neq \mathbf{0}`;
        const mensaje = `La matriz no es simétrica (A${sub(i + 1, j + 1)} ≠ A${sub(j + 1, i + 1)}). Cholesky solo se aplica a matrices simétricas definidas positivas.`;

        pasos.push({
          paso: indicePaso,
          etapa: 'No definida positiva',
          L: copiarMatriz(L),
          U: copiarMatriz(LT),
          y: [...y],
          x: [...x],
          filaActiva: i,
          columnaActiva: j,
          ecuacionTex,
          apoyoTex,
          pivoteOVariableTex: String.raw`A \neq A^{\top}`,
          residuoTexto: 'No resuelto',
          mensaje,
          completado: false,
          fallido: true,
          matrices: [
            { titulo: 'A (no simétrica)', valores: copiarMatriz(A), fila: i, columna: j },
            { titulo: 'L (detenida)', valores: copiarMatriz(L), operador: '=' },
          ],
          historial: {
            paso: indicePaso,
            etapa: 'No definida positiva',
            ecuacionTex,
            resultadoTex: String.raw`A \neq A^{\top}`,
            detalle: mensaje,
          },
        });
        return { preset, sistemaTex, pasos };
      }
    }
  }

  // Factorización A = L · Lᵀ
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < i; j++) {
      let acumulado = A[i][j];
      const productosTex: string[] = [];

      for (let s = 0; s < j; s++) {
        if (Math.abs(L[i][s]) < TOLERANCIA || Math.abs(L[j][s]) < TOLERANCIA) continue;
        acumulado -= L[i][s] * L[j][s];
        productosTex.push(`${factorTex(L[i][s])} \\cdot ${factorTex(L[j][s])}`);
      }

      const cociente = acumulado / L[j][j];
      const valor = Math.abs(cociente) < TOLERANCIA ? 0 : cociente;
      L[i][j] = valor;
      LT[j][i] = valor;

      indicePaso++;
      const numeradorTex =
        productosTex.length > 0 ? `${num(A[i][j])} - ${productosTex.join(' - ')}` : num(A[i][j]);
      const ecuacionTex = `L_{${i + 1}${j + 1}} = \\frac{${numeradorTex}}{${num(L[j][j])}} = ${num(valor)}`;
      const apoyoTex = `(L^{\\top})_{${j + 1}${i + 1}} = L_{${i + 1}${j + 1}} = ${num(valor)}`;
      const mensaje = `Cholesky (debajo de la diagonal): se calcula L${sub(i + 1, j + 1)} = ${formatearNumero(valor)} y se refleja en Lᵀ.`;

      pasos.push({
        paso: indicePaso,
        etapa: 'Descomposición',
        L: copiarMatriz(L),
        U: copiarMatriz(LT),
        y: [...y],
        x: [...x],
        filaActiva: i,
        columnaActiva: j,
        ecuacionTex,
        apoyoTex,
        pivoteOVariableTex: `L_{${i + 1}${j + 1}} = ${num(valor)}`,
        residuoTexto: 'Pendiente',
        mensaje,
        completado: false,
        fallido: false,
        matrices: [
          { titulo: 'L (triangular inferior)', valores: copiarMatriz(L), fila: i, columna: j },
          { titulo: 'Lᵀ (traspuesta)', valores: copiarMatriz(LT), operador: '·', fila: j, columna: i },
        ],
        historial: {
          paso: indicePaso,
          etapa: 'Descomposición',
          ecuacionTex,
          resultadoTex: `L_{${i + 1}${j + 1}} = ${num(valor)}`,
          detalle: `Se calcula L${sub(i + 1, j + 1)} y se copia en (Lᵀ)${sub(j + 1, i + 1)}.`,
        },
      });
    }

    // Elemento diagonal L[i][i]
    let d = A[i][i];
    const cuadradosTex: string[] = [];

    for (let s = 0; s < i; s++) {
      if (Math.abs(L[i][s]) < TOLERANCIA) continue;
      d -= L[i][s] * L[i][s];
      cuadradosTex.push(`${factorTex(L[i][s])}^{2}`);
    }

    const radicandoTex =
      cuadradosTex.length > 0 ? `${num(A[i][i])} - ${cuadradosTex.join(' - ')}` : num(A[i][i]);

    if (d <= TOLERANCIA) {
      indicePaso++;
      const dRedondeado = Math.abs(d) < TOLERANCIA ? 0 : d;
      const ecuacionTex =
        cuadradosTex.length > 0
          ? `d_{${i + 1}} = ${radicandoTex} = ${num(dRedondeado)} \\le 0`
          : `d_{${i + 1}} = ${num(dRedondeado)} \\le 0`;
      const apoyoTex = `L_{${i + 1}${i + 1}} = \\sqrt{${num(dRedondeado)}} \\notin \\mathbb{R} \\quad (\\text{A no es definida positiva})`;
      const mensaje = `El radicando para L${sub(i + 1, i + 1)} es ${formatearNumero(dRedondeado)} ≤ 0. No existe raíz real positiva: la matriz no es simétrica definida positiva (SDP) y Cholesky no puede aplicarse.`;

      pasos.push({
        paso: indicePaso,
        etapa: 'No definida positiva',
        L: copiarMatriz(L),
        U: copiarMatriz(LT),
        y: [...y],
        x: [...x],
        filaActiva: i,
        columnaActiva: i,
        ecuacionTex,
        apoyoTex,
        pivoteOVariableTex: `d_{${i + 1}} = ${num(dRedondeado)} \\le 0`,
        residuoTexto: 'No resuelto',
        mensaje,
        completado: false,
        fallido: true,
        matrices: [
          { titulo: 'L (detenida)', valores: copiarMatriz(L), fila: i, columna: i },
          { titulo: 'Lᵀ (detenida)', valores: copiarMatriz(LT), operador: '·', fila: i, columna: i },
        ],
        historial: {
          paso: indicePaso,
          etapa: 'No definida positiva',
          ecuacionTex,
          resultadoTex: String.raw`\text{No es SDP}`,
          detalle: mensaje,
        },
      });
      return { preset, sistemaTex, pasos };
    }

    const raiz = Math.sqrt(d);
    L[i][i] = raiz;
    LT[i][i] = raiz;

    indicePaso++;
    const ecuacionTex =
      cuadradosTex.length > 0
        ? `L_{${i + 1}${i + 1}} = \\sqrt{${radicandoTex}} = \\sqrt{${num(d)}} = ${num(raiz)}`
        : `L_{${i + 1}${i + 1}} = \\sqrt{${num(d)}} = ${num(raiz)}`;
    const apoyoTex = `(L^{\\top})_{${i + 1}${i + 1}} = L_{${i + 1}${i + 1}} = ${num(raiz)} > 0`;
    const mensaje = `Cholesky (diagonal): el radicando es ${formatearNumero(d)} > 0, por lo que L${sub(i + 1, i + 1)} = √${formatearNumero(d)} = ${formatearNumero(raiz)}.`;

    pasos.push({
      paso: indicePaso,
      etapa: 'Descomposición',
      L: copiarMatriz(L),
      U: copiarMatriz(LT),
      y: [...y],
      x: [...x],
      filaActiva: i,
      columnaActiva: i,
      ecuacionTex,
      apoyoTex,
      pivoteOVariableTex: `L_{${i + 1}${i + 1}} = ${num(raiz)}`,
      residuoTexto: 'Pendiente',
      mensaje,
      completado: false,
      fallido: false,
      matrices: [
        { titulo: 'L (triangular inferior)', valores: copiarMatriz(L), fila: i, columna: i },
        { titulo: 'Lᵀ (traspuesta)', valores: copiarMatriz(LT), operador: '·', fila: i, columna: i },
      ],
      historial: {
        paso: indicePaso,
        etapa: 'Descomposición',
        ecuacionTex,
        resultadoTex: `L_{${i + 1}${i + 1}} = ${num(raiz)}`,
        detalle: `Se calcula la raíz diagonal L${sub(i + 1, i + 1)} > 0 y se refleja en Lᵀ.`,
      },
    });
  }

  indicePaso = agregarSustituciones({
    A,
    L,
    U: LT,
    b,
    y,
    x,
    pasos,
    indicePaso,
    esUnitariaL: false,
    esUnitariaU: false,
    esCholesky: true,
  });

  return { preset, sistemaTex, pasos };
}

interface ConfigSustituciones {
  A: Matriz;
  L: Matriz;
  U: Matriz;
  b: number[];
  y: number[];
  x: number[];
  pasos: PasoDemoLu[];
  indicePaso: number;
  esUnitariaL: boolean;
  esUnitariaU: boolean;
  esCholesky: boolean;
}

function agregarSustituciones(cfg: ConfigSustituciones): number {
  const { A, L, U, b, y, x, pasos, esUnitariaL, esUnitariaU, esCholesky } = cfg;
  const n = A.length;
  let indicePaso = cfg.indicePaso;

  // Sustitución hacia adelante: L·y = b
  for (let i = 0; i < n; i++) {
    let acumulado = b[i];
    const productosTex: string[] = [];

    for (let k = 0; k < i; k++) {
      if (Math.abs(L[i][k]) < TOLERANCIA) continue;
      acumulado -= L[i][k] * y[k];
      productosTex.push(`${factorTex(L[i][k])} \\cdot ${factorTex(y[k])}`);
    }

    const bruto = esUnitariaL ? acumulado : acumulado / L[i][i];
    y[i] = Math.abs(bruto) < TOLERANCIA ? 0 : bruto;
    indicePaso++;

    const numeradorTex =
      productosTex.length > 0 ? `${num(b[i])} - ${productosTex.join(' - ')}` : num(b[i]);
    const ecuacionTex = esUnitariaL
      ? productosTex.length > 0
        ? `y_{${i + 1}} = ${numeradorTex} = ${num(y[i])}`
        : `y_{${i + 1}} = b_{${i + 1}} = ${num(y[i])}`
      : `y_{${i + 1}} = \\frac{${numeradorTex}}{${num(L[i][i])}} = ${num(y[i])}`;

    const apoyoTex = esUnitariaL
      ? String.raw`L\mathbf{y} = \mathbf{b}\quad(\text{diagonal de } L \text{ unitaria})`
      : String.raw`L\mathbf{y} = \mathbf{b}\quad(\text{se divide por } L_{ii})`;

    const pivoteTex = esUnitariaL
      ? `y_{${i + 1}} = ${num(y[i])}`
      : `L_{${i + 1}${i + 1}} = ${num(L[i][i])},\\; y_{${i + 1}} = ${num(y[i])}`;

    pasos.push({
      paso: indicePaso,
      etapa: 'Sustitución adelante',
      L: copiarMatriz(L),
      U: copiarMatriz(U),
      y: [...y],
      x: [...x],
      filaActiva: i,
      ecuacionTex,
      apoyoTex,
      pivoteOVariableTex: pivoteTex,
      residuoTexto: 'Pendiente',
      mensaje: esUnitariaL
        ? `Sustitución hacia adelante: se despeja y${subIndice(i + 1)} = ${formatearNumero(y[i])} usando la fila ${i + 1} de L sin divisiones.`
        : `Sustitución hacia adelante: se despeja y${subIndice(i + 1)} = ${formatearNumero(y[i])} dividiendo por L${sub(i + 1, i + 1)} = ${formatearNumero(L[i][i])}.`,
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
        detalle: esUnitariaL
          ? `Se calcula y${subIndice(i + 1)} desde L·y = b sin divisiones.`
          : `Se calcula y${subIndice(i + 1)} dividiendo por L${sub(i + 1, i + 1)}.`,
      },
    });
  }

  // Sustitución hacia atrás: U·x = y (o Lᵀ·x = y en Cholesky)
  const tituloSuperior = esCholesky ? 'Lᵀ' : 'U';
  const simboloPivote = esCholesky ? '(L^{\\top})' : 'U';

  for (let i = n - 1; i >= 0; i--) {
    let acumulado = y[i];
    const productosTex: string[] = [];

    for (let k = i + 1; k < n; k++) {
      if (Math.abs(U[i][k]) < TOLERANCIA) continue;
      acumulado -= U[i][k] * x[k];
      productosTex.push(`${factorTex(U[i][k])} \\cdot ${factorTex(x[k])}`);
    }

    const bruto = esUnitariaU ? acumulado : acumulado / U[i][i];
    x[i] = Math.abs(bruto) < TOLERANCIA ? 0 : bruto;
    indicePaso++;

    const numeradorTex =
      productosTex.length > 0 ? `${num(y[i])} - ${productosTex.join(' - ')}` : num(y[i]);
    const ecuacionTex = esUnitariaU
      ? productosTex.length > 0
        ? `x_{${i + 1}} = ${numeradorTex} = ${num(x[i])}`
        : `x_{${i + 1}} = y_{${i + 1}} = ${num(x[i])}`
      : `x_{${i + 1}} = \\frac{${numeradorTex}}{${num(U[i][i])}} = ${num(x[i])}`;

    const esUltimo = i === 0;
    const res = esUltimo ? residuo(A, x, b) : undefined;
    const residuoTexto = esUltimo ? formatearResiduo(res) : 'Pendiente';

    const apoyoNoUltimo = esCholesky
      ? String.raw`L^{\top}\mathbf{x} = \mathbf{y}`
      : esUnitariaU
        ? String.raw`U\mathbf{x} = \mathbf{y}\quad(\text{diagonal de } U \text{ unitaria})`
        : String.raw`U\mathbf{x} = \mathbf{y}`;

    const mensaje = esUltimo
      ? `¡Sistema resuelto! Se despeja x₁ = ${formatearNumero(x[0])}. Solución: (${x.map((v) => formatearNumero(v)).join(', ')}) con residuo ‖Ax − b‖∞ = ${residuoTexto}.`
      : esUnitariaU
        ? `Sustitución hacia atrás: se despeja x${subIndice(i + 1)} = ${formatearNumero(x[i])} usando la fila ${i + 1} de U sin divisiones.`
        : `Sustitución hacia atrás: se despeja x${subIndice(i + 1)} = ${formatearNumero(x[i])} dividiendo por ${tituloSuperior}${sub(i + 1, i + 1)} = ${formatearNumero(U[i][i])}.`;

    const pivoteTex = esUnitariaU
      ? `x_{${i + 1}} = ${num(x[i])}`
      : `${simboloPivote}_{${i + 1}${i + 1}} = ${num(U[i][i])},\\; x_{${i + 1}} = ${num(x[i])}`;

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
        : apoyoNoUltimo,
      pivoteOVariableTex: pivoteTex,
      residuoTexto,
      mensaje,
      completado: esUltimo,
      fallido: false,
      matrices: [
        { titulo: tituloSuperior, valores: copiarMatriz(U), fila: i },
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
          : esUnitariaU
            ? `Se despeja x${subIndice(i + 1)} desde U·x = y sin divisiones.`
            : `Se despeja x${subIndice(i + 1)} dividiendo por ${tituloSuperior}${sub(i + 1, i + 1)}.`,
      },
    });
  }

  return indicePaso;
}

function vectorColumna(v: number[]): Matriz {
  return v.map((valor) => [valor]);
}

function encontrarFilaNoNula(m: Matriz, k: number): number {
  for (let i = k + 1; i < m.length; i++) {
    if (Math.abs(m[i][k]) >= TOLERANCIA) return i;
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
  const n = A.length;
  if (n === 0) return String.raw`\text{Sistema vacío}`;
  if (n > 6) {
    return String.raw`A\mathbf{x} = \mathbf{b} \quad (${n} \times ${n})`;
  }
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
