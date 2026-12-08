import type { EjercicioBase } from '../../../../../shared/models/metodo.model';

/**
 * ACTIVIDADES DE AUTOEVALUACIÓN DE FACTORIZACIÓN LU.
 *
 * · Sistema 2×2 → (x₁, x₂) = (2, 2)
 * · Sistema 2×2 con m = 1/3 → (1.8, 2.6)
 * · Sistema 3×3 → (3.125, 0.375, 2.125)
 */
export type ActividadesAuto = Pick<
  EjercicioBase,
  'cuestionario' | 'resolucion' | 'formatoRespuesta' | 'desbloqueo'
>;

export const AUTOEVALUACION_LU: Record<string, ActividadesAuto> = {
  'lu-ex-1': {
    formatoRespuesta: 'vector',
    cuestionario: [
      {
        id: 'lu-e1-q1',
        tipo: 'opcion-multiple',
        enunciado: 'Para A = [[2, 1], [1, 1]], ¿cuánto vale el multiplicador m₂₁?',
        opciones: [
          { id: 'a', texto: '0.5' },
          { id: 'b', texto: '2' },
          { id: 'c', texto: '1' },
          { id: 'd', texto: '0.25' },
        ],
        correcta: 'a',
        explicacion: 'm₂₁ = a₂₁/a₁₁ = 1/2 = 0.5. Ese valor se guarda en L.',
      },
      {
        id: 'lu-e1-q2',
        tipo: 'opcion-multiple',
        enunciado: '¿Qué guarda la matriz L de la factorización A = L·U?',
        opciones: [
          { id: 'a', texto: 'Los multiplicadores usados durante la eliminación.' },
          { id: 'b', texto: 'Las soluciones del sistema.' },
          { id: 'c', texto: 'El lado derecho b.' },
          { id: 'd', texto: 'La inversa de A.' },
        ],
        correcta: 'a',
        explicacion:
          'L es triangular inferior con unos en la diagonal; debajo guarda los multiplicadores de cada eliminación.',
      },
      {
        id: 'lu-e1-q3',
        tipo: 'opcion-multiple',
        enunciado: 'La solución (2, 2) se verifica con…',
        opciones: [
          { id: 'a', texto: '2·2 + 2 = 6 y 2 + 2 = 4: satisface ambas ecuaciones.' },
          { id: 'b', texto: 'la suma de los coeficientes de L.' },
          { id: 'c', texto: 'el determinante de U solamente.' },
          { id: 'd', texto: 'el valor de m₂₁.' },
        ],
        correcta: 'a',
        explicacion:
          'Sustituir la solución en el sistema original es la comprobación directa; el residuo máximo es cero.',
      },
    ],
    resolucion: {
      valorCorrecto: [2, 2],
      tolerancia: 0.000000001,
      etiqueta: 'solución (x₁; x₂)',
      respuestaFinalTexto: 'x₁ = 2, x₂ = 2; residuo ‖Ax − b‖∞ = 0.',
    },
  },

  'lu-ex-2': {
    formatoRespuesta: 'vector',
    cuestionario: [
      {
        id: 'lu-e2-q1',
        tipo: 'opcion-multiple',
        enunciado: 'Para A = [[3, 1], [1, 2]], ¿cuánto vale m₂₁?',
        opciones: [
          { id: 'a', texto: '1/3 ≈ 0.3333' },
          { id: 'b', texto: '3' },
          { id: 'c', texto: '0.5' },
          { id: 'd', texto: '2' },
        ],
        correcta: 'a',
        explicacion: 'm₂₁ = 1/3. Conviene conservarlo como fracción o con suficientes decimales.',
      },
      {
        id: 'lu-e2-q2',
        tipo: 'opcion-multiple',
        enunciado: '¿Por qué no conviene redondear el multiplicador a 0.33?',
        opciones: [
          { id: 'a', texto: 'Porque el error se propaga en las sustituciones y desvía la solución.' },
          { id: 'b', texto: 'Porque L debe tener números enteros.' },
          { id: 'c', texto: 'Porque U dejaría de ser triangular.' },
          { id: 'd', texto: 'Porque el pivoteo fallaría.' },
        ],
        correcta: 'a',
        explicacion:
          'L y U se usan para resolver; un multiplicador redondeado contamina y y después x.',
      },
      {
        id: 'lu-e2-q3',
        tipo: 'opcion-multiple',
        enunciado: 'La solución (1.8, 2.6) es…',
        opciones: [
          { id: 'a', texto: 'la solución exacta del sistema; su residuo es cero.' },
          { id: 'b', texto: 'una aproximación con error apreciable.' },
          { id: 'c', texto: 'el resultado de redondear m₂₁ a 0.33.' },
          { id: 'd', texto: 'la solución de U·x = b, no del sistema original.' },
        ],
        correcta: 'a',
        explicacion:
          '3·1.8 + 2.6 = 8 y 1.8 + 2·2.6 = 7: satisface el sistema original.',
      },
    ],
    resolucion: {
      valorCorrecto: [1.8, 2.6],
      tolerancia: 0.000000001,
      etiqueta: 'solución (x₁; x₂)',
      respuestaFinalTexto: 'x₁ = 1.8, x₂ = 2.6; residuo ‖Ax − b‖∞ = 0.',
    },
  },

  'lu-ex-3': {
    formatoRespuesta: 'vector',
    cuestionario: [
      {
        id: 'lu-e3-q1',
        tipo: 'opcion-multiple',
        enunciado:
          'En la segunda columna, la fila 3 queda con −3 y el pivote es −5. ¿Cuánto vale m₃₂?',
        opciones: [
          { id: 'a', texto: '0.6' },
          { id: 'b', texto: '−0.6' },
          { id: 'c', texto: '1.6667' },
          { id: 'd', texto: '2' },
        ],
        correcta: 'a',
        explicacion: 'm₃₂ = −3/(−5) = 0.6. Se guarda en la posición (3,2) de L.',
      },
      {
        id: 'lu-e3-q2',
        tipo: 'opcion-multiple',
        enunciado: '¿Qué ventaja tiene LU frente a Gauss cuando se repite el mismo sistema?',
        opciones: [
          { id: 'a', texto: 'La descomposición se reutiliza para distintos lados derechos b.' },
          { id: 'b', texto: 'Nunca necesita sustitución hacia atrás.' },
          { id: 'c', texto: 'No requiere pivoteo.' },
          { id: 'd', texto: 'Siempre da enteros.' },
        ],
        correcta: 'a',
        explicacion:
          'A = L·U se calcula una vez; cada b nuevo solo pide dos sustituciones, no una nueva eliminación.',
      },
      {
        id: 'lu-e3-q3',
        tipo: 'opcion-multiple',
        enunciado: 'La solución (3.125, 0.375, 2.125) se comprueba…',
        opciones: [
          { id: 'a', texto: 'sustituyéndola en las tres ecuaciones del sistema original.' },
          { id: 'b', texto: 'multiplicando L por U.' },
          { id: 'c', texto: 'sumando las tres componentes.' },
          { id: 'd', texto: 'calculando el determinante de U.' },
        ],
        correcta: 'a',
        explicacion:
          'Cada ecuación debe satisfacerse; el residuo máximo quedó en cero.',
      },
    ],
    resolucion: {
      valorCorrecto: [3.125, 0.375, 2.125],
      tolerancia: 0.000000001,
      etiqueta: 'solución (x₁; x₂; x₃)',
      respuestaFinalTexto: 'x₁ = 3.125, x₂ = 0.375, x₃ = 2.125; residuo ‖Ax − b‖∞ = 0.',
    },
  },

  'lu-ex-4': {
    formatoRespuesta: 'vector',
    cuestionario: [
      {
        id: 'lu-e4-q1',
        tipo: 'opcion-multiple',
        enunciado: 'En la variante de Crout, ¿qué matriz tiene unos en su diagonal principal?',
        opciones: [
          { id: 'a', texto: 'La matriz triangular superior U (Uᵢᵢ = 1).' },
          { id: 'b', texto: 'La matriz triangular inferior L (Lᵢᵢ = 1).' },
          { id: 'c', texto: 'Ambas matrices L y U tienen unos en la diagonal.' },
          { id: 'd', texto: 'Ninguna; ambas tienen ceros en la diagonal.' },
        ],
        correcta: 'a',
        explicacion:
          'Crout fija Uᵢᵢ = 1 y concentra los pivotes en la diagonal de L, al revés que Doolittle.',
      },
      {
        id: 'lu-e4-q2',
        tipo: 'opcion-multiple',
        enunciado: 'Para A = [[4, 1], [2, 2]] por Crout, ¿cuánto vale U₁₂?',
        opciones: [
          { id: 'a', texto: '0.25' },
          { id: 'b', texto: '0.5' },
          { id: 'c', texto: '1.5' },
          { id: 'd', texto: '4' },
        ],
        correcta: 'a',
        explicacion: 'En Crout L₁₁ = A₁₁ = 4, por lo que U₁₂ = A₁₂ / L₁₁ = 1 / 4 = 0.25.',
      },
      {
        id: 'lu-e4-q3',
        tipo: 'opcion-multiple',
        enunciado: '¿En qué etapa de Crout NO es necesario dividir por elementos diagonales?',
        opciones: [
          { id: 'a', texto: 'En la sustitución hacia atrás U·x = y, porque Uᵢᵢ = 1.' },
          { id: 'b', texto: 'En la sustitución hacia adelante L·y = b.' },
          { id: 'c', texto: 'Al calcular las filas de U.' },
          { id: 'd', texto: 'En ninguna de las dos sustituciones.' },
        ],
        correcta: 'a',
        explicacion:
          'Como la diagonal de U es unitaria, U·x = y se resuelve solo con multiplicaciones y restas.',
      },
    ],
    resolucion: {
      valorCorrecto: [2, 2],
      tolerancia: 0.000000001,
      etiqueta: 'solución (x₁; x₂)',
      respuestaFinalTexto: 'x₁ = 2, x₂ = 2; residuo ‖Ax − b‖∞ = 0.',
    },
  },

  'lu-ex-5': {
    formatoRespuesta: 'vector',
    cuestionario: [
      {
        id: 'lu-e5-q1',
        tipo: 'opcion-multiple',
        enunciado: 'En el paso 1 de Crout para A = [[2, 4, 2], [2, 7, 8], [4, 11, 12]], ¿qué valores forman la primera columna de L?',
        opciones: [
          { id: 'a', texto: 'L₁₁ = 2, L₂₁ = 2, L₃₁ = 4.' },
          { id: 'b', texto: 'L₁₁ = 1, L₂₁ = 1, L₃₁ = 2.' },
          { id: 'c', texto: 'L₁₁ = 2, L₂₁ = 4, L₃₁ = 2.' },
          { id: 'd', texto: 'L₁₁ = 1, L₂₁ = 2, L₃₁ = 4.' },
        ],
        correcta: 'a',
        explicacion: 'En Crout la primera columna de L coincide exactamente con la primera columna de A.',
      },
      {
        id: 'lu-e5-q2',
        tipo: 'opcion-multiple',
        enunciado: 'Tras hallar U₁₂ = 2 y U₁₃ = 1, ¿cuánto vale L₂₂ = A₂₂ − L₂₁·U₁₂?',
        opciones: [
          { id: 'a', texto: '3' },
          { id: 'b', texto: '5' },
          { id: 'c', texto: '7' },
          { id: 'd', texto: '2' },
        ],
        correcta: 'a',
        explicacion: 'L₂₂ = 7 − 2·2 = 3. Ese valor actúa como divisor para hallar U₂₃ = 2.',
      },
      {
        id: 'lu-e5-q3',
        tipo: 'opcion-multiple',
        enunciado: 'Al resolver L·y = [14, 35, 55] con L = [[2, 0, 0], [2, 3, 0], [4, 3, 2]], ¿cuánto vale el vector y?',
        opciones: [
          { id: 'a', texto: '[7, 7, 3]' },
          { id: 'b', texto: '[14, 21, 6]' },
          { id: 'c', texto: '[2, 1, 3]' },
          { id: 'd', texto: '[7, 3, 2]' },
        ],
        correcta: 'a',
        explicacion: 'y₁ = 14/2 = 7, y₂ = (35 − 2·7)/3 = 7, y₃ = (55 − 4·7 − 3·7)/2 = 3.',
      },
      {
        id: 'lu-e5-q4',
        tipo: 'opcion-multiple',
        enunciado: '¿Qué condición debe cumplirse en cada paso k de Crout sin permutaciones?',
        opciones: [
          { id: 'a', texto: 'El pivote Lₖₖ debe ser distinto de cero.' },
          { id: 'b', texto: 'La matriz A debe ser simétrica.' },
          { id: 'c', texto: 'El vector b debe tener todos sus componentes positivos.' },
          { id: 'd', texto: 'L debe tener unos en la diagonal.' },
        ],
        correcta: 'a',
        explicacion: 'Cada fila k de U y la sustitución hacia adelante dividen entre Lₖₖ.',
      },
    ],
    resolucion: {
      valorCorrecto: [2, 1, 3],
      tolerancia: 0.000000001,
      etiqueta: 'solución (x₁; x₂; x₃)',
      respuestaFinalTexto: 'x₁ = 2, x₂ = 1, x₃ = 3; residuo ‖Ax − b‖∞ = 0.',
    },
  },

  'lu-ex-6': {
    formatoRespuesta: 'vector',
    cuestionario: [
      {
        id: 'lu-e6-q1',
        tipo: 'opcion-multiple',
        enunciado: '¿Qué requisito estructural exige la factorización de Cholesky A = L·Lᵀ?',
        opciones: [
          { id: 'a', texto: 'Que A sea simétrica y definida positiva (SDP).' },
          { id: 'b', texto: 'Que A tenga unos en toda su diagonal.' },
          { id: 'c', texto: 'Que A sea antisimétrica (Aᵀ = −A).' },
          { id: 'd', texto: 'Que todos los elementos fuera de la diagonal sean cero.' },
        ],
        correcta: 'a',
        explicacion:
          'Solo las matrices simétricas definidas positivas garantizan A = L·Lᵀ con Lᵢᵢ > 0 real.',
      },
      {
        id: 'lu-e6-q2',
        tipo: 'opcion-multiple',
        enunciado: 'Para A = [[9, 3], [3, 5]] por Cholesky, ¿cuánto vale L₂₂?',
        opciones: [
          { id: 'a', texto: '2' },
          { id: 'b', texto: '4' },
          { id: 'c', texto: '3' },
          { id: 'd', texto: '5' },
        ],
        correcta: 'a',
        explicacion: 'L₁₁ = √9 = 3, L₂₁ = 3/3 = 1 y L₂₂ = √(5 − 1²) = √4 = 2.',
      },
      {
        id: 'lu-e6-q3',
        tipo: 'opcion-multiple',
        enunciado: '¿Qué ventaja computacional ofrece Cholesky frente a Doolittle o Crout?',
        opciones: [
          { id: 'a', texto: 'Reduce a la mitad las operaciones y solo requiere almacenar L.' },
          { id: 'b', texto: 'Evita calcular raíces cuadradas y divisiones.' },
          { id: 'c', texto: 'Funciona incluso si la matriz no es cuadrada.' },
          { id: 'd', texto: 'No necesita las dos sustituciones triangulares.' },
        ],
        correcta: 'a',
        explicacion:
          'Al usar U = Lᵀ, el costo baja de n³/3 a n³/6 operaciones y se ahorra la mitad de la memoria.',
      },
    ],
    resolucion: {
      valorCorrecto: [1, 2],
      tolerancia: 0.000000001,
      etiqueta: 'solución (x₁; x₂)',
      respuestaFinalTexto: 'x₁ = 1, x₂ = 2; residuo ‖Ax − b‖∞ = 0.',
    },
  },

  'lu-ex-7': {
    formatoRespuesta: 'vector',
    cuestionario: [
      {
        id: 'lu-e7-q1',
        tipo: 'opcion-multiple',
        enunciado: 'En A = [[4, 2, 2], [2, 5, 3], [2, 3, 11]], ya calculados L₁₁ = 2, L₂₁ = 1, L₂₂ = 2 y L₃₁ = 1, ¿cuánto vale L₃₂?',
        opciones: [
          { id: 'a', texto: '1' },
          { id: 'b', texto: '2' },
          { id: 'c', texto: '3' },
          { id: 'd', texto: '0.5' },
        ],
        correcta: 'a',
        explicacion: 'L₃₂ = (A₃₂ − L₃₁·L₂₁) / L₂₂ = (3 − 1·1) / 2 = 1.',
      },
      {
        id: 'lu-e7-q2',
        tipo: 'opcion-multiple',
        enunciado: '¿Cuánto vale el elemento diagonal L₃₃ = √(A₃₃ − L₃₁² − L₃₂²)?',
        opciones: [
          { id: 'a', texto: '3' },
          { id: 'b', texto: '9' },
          { id: 'c', texto: '2' },
          { id: 'd', texto: '11' },
        ],
        correcta: 'a',
        explicacion: 'El radicando es 11 − 1² − 1² = 9 > 0, por lo que L₃₃ = √9 = 3.',
      },
      {
        id: 'lu-e7-q3',
        tipo: 'opcion-multiple',
        enunciado: '¿Qué ocurriría si en una matriz simétrica algún radicando Aᵢᵢ − Σ Lᵢₛ² resultara ≤ 0?',
        opciones: [
          { id: 'a', texto: 'La matriz no es definida positiva y Cholesky real se detiene.' },
          { id: 'b', texto: 'Se reemplaza la raíz por cero y se divide por cero.' },
          { id: 'c', texto: 'Se cambia de signo el vector b.' },
          { id: 'd', texto: 'Se convierte automáticamente en Crout sin pivotes.' },
        ],
        correcta: 'a',
        explicacion:
          'Un radicando ≤ 0 indica que la matriz no es definida positiva y no tiene factor real L con Lᵢᵢ > 0.',
      },
      {
        id: 'lu-e7-q4',
        tipo: 'opcion-multiple',
        enunciado: 'Después de resolver L·y = b en Cholesky, ¿qué sistema triangular resuelve el vector x?',
        opciones: [
          { id: 'a', texto: 'Lᵀ·x = y' },
          { id: 'b', texto: 'L·x = y' },
          { id: 'c', texto: 'A·x = y' },
          { id: 'd', texto: 'Lᵀ·x = b' },
        ],
        correcta: 'a',
        explicacion: 'Como A = L·Lᵀ y L·y = b, queda Lᵀ·x = y por sustitución hacia atrás.',
      },
    ],
    resolucion: {
      valorCorrecto: [2, 1, 1],
      tolerancia: 0.000000001,
      etiqueta: 'solución (x₁; x₂; x₃)',
      respuestaFinalTexto: 'x₁ = 2, x₂ = 1, x₃ = 1; residuo ‖Ax − b‖∞ = 0.',
    },
  },
};
