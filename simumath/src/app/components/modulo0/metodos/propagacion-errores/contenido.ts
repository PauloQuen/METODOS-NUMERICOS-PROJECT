import type { Columna, PreguntaCuestionarioAuto } from '../../../../shared/models/metodo.model';
import type {
  CampoCalculadoraError,
  EjemploError,
  EjercicioError,
  RespuestaCalculadoraError,
  TeoriaError,
} from '../../modelos/modulo0.model';
import {
  numero,
  parsearNumero,
  porcentaje,
  relativoTexto,
} from '../../algoritmos/formato';
import {
  filaDeError,
  nombreOperacion,
  parsearOperacion,
  propagarError,
  type ResultadoPropagacion,
} from '../../algoritmos/errores.algoritmos';

/* ------------------------------------------------------------------ */
/* Tabla                                                               */
/* ------------------------------------------------------------------ */

export const COLUMNAS_PROPAGACION: Columna[] = [
  { key: 'magnitud', label: 'Magnitud', align: 'left' },
  { key: 'valor', label: 'Valor', align: 'right', monoespaciado: true },
  { key: 'errorAbs', label: 'Error absoluto', align: 'right', monoespaciado: true },
  { key: 'errorRel', label: 'Error relativo', align: 'right', monoespaciado: true },
];

function relativoDe(valor: number, error: number): number {
  return valor === 0 ? Number.NaN : error / Math.abs(valor);
}

function filasPropagacion(
  resultado: ResultadoPropagacion,
  unidad = '',
  nombreX = 'x',
  nombreY = 'y',
): Record<string, number | string>[] {
  return [
    filaDeError(nombreX, resultado.x, resultado.dx, relativoDe(resultado.x, resultado.dx), unidad),
    filaDeError(nombreY, resultado.y, resultado.dy, relativoDe(resultado.y, resultado.dy), unidad),
    filaDeError(
      `f (${nombreOperacion(resultado.operacion)})`,
      resultado.f,
      resultado.errorAbsoluto,
      resultado.errorRelativo,
      unidad,
    ),
  ];
}

function texNum(valor: number, decimales = 6): string {
  const t = numero(valor, decimales);
  if (t === 'No definido') return t;
  return `$${t.replace(/−/g, '-').replace(/×\s*10\^(-?\d+)/, '\\times 10^{$1}')}$`;
}

function texPct(relativo: number, decimales = 4): string {
  if (!Number.isFinite(relativo)) return 'No definido (referencia $0$)';
  const t = numero(relativo * 100, decimales);
  return `$${t.replace(/−/g, '-').replace(/×\s*10\^(-?\d+)/, '\\times 10^{$1}')}\\%$`;
}

/* ------------------------------------------------------------------ */
/* Teoría                                                              */
/* ------------------------------------------------------------------ */

const NORMAL = propagarError('producto', 12.5, 0.1, 4, 0.05);
const CASO = propagarError('producto', 12, 0.1, 0.5, 0.01);

const TEORIA_NORMAL: EjemploError = {
  id: 'propagacion-teoria-numerico',
  titulo: 'El área de un rectángulo de $12{,}5 \\times 4{,}0$',
  tipo: 'numerico',
  planteamiento:
    'Un rectángulo mide $12{,}5 \\pm 0{,}1$ en un lado y $4{,}0 \\pm 0{,}05$ en el otro. Se quiere estimar el área y la incertidumbre que llega al resultado.',
  parametros: [
    { etiqueta: '$x$', valor: '$12{,}5 \\pm 0{,}1$' },
    { etiqueta: '$y$', valor: '$4{,}0 \\pm 0{,}05$' },
  ],
  interpretacion:
    'El área central es $50$. Como es un producto, el error relativo del resultado se aproxima sumando los errores relativos de los factores: $0{,}008 + 0{,}0125 = 0{,}0205$, o $2{,}05\\%$.',
  pasos: [
    'Área central: $12{,}5 \\cdot 4{,}0 = 50$.',
    'Error absoluto: $|4{,}0| \\cdot 0{,}1 + |12{,}5| \\cdot 0{,}05 = 0{,}4 + 0{,}625 = 1{,}025$.',
    'Error relativo: $\\frac{1{,}025}{50} = 0{,}0205$.',
    'Error porcentual: $2{,}05\\%$.',
    'Lectura: el área queda en $50 \\pm 1{,}025$, aproximadamente.',
  ],
  algoritmo:
    'Para un producto $f = xy$, $\\Delta f \\approx |y|\\,\\Delta x + |x|\\,\\Delta y$. Es la suma de las contribuciones absolutas de cada factor.',
  criterio:
    'La fórmula es de primer orden: supone errores pequeños frente a los valores. Si los errores son grandes, la linealización puede quedarse corta.',
  conclusion: `El área es ${texNum(NORMAL.f)} $\\pm$ ${texNum(NORMAL.errorAbsoluto)}; el error relativo es ${texPct(NORMAL.errorRelativo)}.`,
  tabla: { columnas: COLUMNAS_PROPAGACION, filas: filasPropagacion(NORMAL) },
};

const TEORIA_CASO: EjemploError = {
  id: 'propagacion-teoria-casuistica',
  titulo: 'La potencia de un circuito: $12\\text{ V}$ y $0{,}50\\text{ A}$',
  tipo: 'casuistica',
  enunciado:
    'Una fuente entrega $12{,}0 \\pm 0{,}1\\text{ V}$ y el circuito consume $0{,}50 \\pm 0{,}01\\text{ A}$. Se quiere estimar la potencia $P = V \\cdot I$ y su incertidumbre.',
  planteamiento: 'Propagar los errores de tensión y corriente al producto $P = V \\cdot I$.',
  parametros: [
    { etiqueta: '$V$', valor: '$12{,}0 \\pm 0{,}1\\text{ V}$' },
    { etiqueta: '$I$', valor: '$0{,}50 \\pm 0{,}01\\text{ A}$' },
  ],
  extraccion: {
    busqueda: 'La tensión, la corriente y sus errores absolutos.',
    datos: [
      { simbolo: '$V$', valor: '$12{,}0 \\pm 0{,}1\\text{ V}$', queEs: 'tensión medida' },
      { simbolo: '$I$', valor: '$0{,}50 \\pm 0{,}01\\text{ A}$', queEs: 'corriente medida' },
    ],
    formulacion: '$P = V \\cdot I$; $\\Delta P \\approx |I|\\,\\Delta V + |V|\\,\\Delta I$.',
  },
  interpretacion:
    'La potencia central es $6{,}0\\text{ W}$. La corriente aporta $0{,}12\\text{ W}$ de incertidumbre y la tensión $0{,}05\\text{ W}$; la suma es $0{,}17\\text{ W}$, un $2{,}83\\%$ del resultado.',
  pasos: [
    '$P = 12{,}0 \\cdot 0{,}50 = 6{,}0\\text{ W}$.',
    'Contribución de $V$: $|0{,}50| \\cdot 0{,}1 = 0{,}05\\text{ W}$.',
    'Contribución de $I$: $|12{,}0| \\cdot 0{,}01 = 0{,}12\\text{ W}$.',
    '$\\Delta P \\approx 0{,}05 + 0{,}12 = 0{,}17\\text{ W}$.',
    'Error relativo: $\\frac{0{,}17}{6{,}0} \\approx 0{,}02833$, o $2{,}83\\%$.',
  ],
  algoritmo: 'Se aplica la regla del producto y se conservan las unidades de potencia.',
  criterio:
    'La corriente relativa ($\\frac{0{,}01}{0{,}50} = 2\\%$) domina frente a la tensión relativa ($\\frac{0{,}1}{12} \\approx 0{,}83\\%$).',
  conclusion: `La potencia es ${texNum(CASO.f)} $\\pm$ ${texNum(CASO.errorAbsoluto)} W, con un error relativo de ${texPct(CASO.errorRelativo)}.`,
  tabla: {
    columnas: COLUMNAS_PROPAGACION,
    filas: filasPropagacion(CASO, 'W', 'V', 'I'),
  },
};

export const TEORIA_PROPAGACION: TeoriaError = {
  concepto:
    'Propagar errores es estimar cómo se transforman las incertidumbres de las entradas cuando se opera con ellas. Si un lado de un rectángulo tiene $\\pm 0{,}1$ y el otro $\\pm 0{,}05$, el área no tiene el mismo error absoluto: la multiplicación mezcla las dos escalas. La fórmula de primer orden usa derivadas parciales para pesar cada entrada según cuánto influye en el resultado.',
  fundamento:
    'Para una función $f(x, y)$, una variación pequeña de las entradas se aproxima con la diferencial: $df \\approx \\frac{\\partial f}{\\partial x}\\,dx + \\frac{\\partial f}{\\partial y}\\,dy$. Como los errores pueden ir en cualquier dirección, se toma el peor caso y se suman los valores absolutos: $\\Delta f \\approx |f_x|\\,\\Delta x + |f_y|\\,\\Delta y$. En un producto, eso se simplifica a la suma de los errores relativos; en una suma, a la suma de los absolutos. La regla no es magia: es la linealización de la función alrededor del punto de trabajo.',
  cuandoFalla:
    'La fórmula supone errores pequeños y entradas independientes. Si los errores están correlacionados, sumar los valores absolutos puede ser demasiado pesimista. En una resta de números cercanos, el resultado es chico y el error relativo se dispara: hay cancelación. En un cociente, si el denominador se acerca a cero, la derivada explota. Para errores grandes, la linealización deja de ser confiable y conviene evaluar los extremos o simular.',
  precision:
    'La propagación de primer orden es una cota aproximada, no una distribución de probabilidad. Si se conocen las desviaciones estándar y las entradas son independientes, la varianza se combina en cuadratura: $\\sigma_f^2 \\approx \\sum_i \\left(\\frac{\\partial f}{\\partial x_i}\\right)^2 \\sigma_i^2$. Este módulo trabaja con cotas absolutas y suma de valores absolutos, que es el caso conservador.',
  recursos: [
    {
      titulo: 'Propagación de la incertidumbre (Wikipedia, español)',
      url: 'https://es.wikipedia.org/wiki/Propagaci%C3%B3n_de_la_incertidumbre',
      tipo: 'lectura',
      descripcion: 'La fórmula general, la combinación en cuadratura y los casos de suma y producto.',
    },
    {
      titulo: 'Número de condición (Wikipedia, español)',
      url: 'https://es.wikipedia.org/wiki/N%C3%BAmero_de_condici%C3%B3n',
      tipo: 'lectura',
      descripcion: 'Por qué algunos problemas amplifican el error de entrada y otros lo amortiguan.',
    },
  ],
  algoritmo: {
    formula: 'Δf ≈ Σᵢ |∂f/∂xᵢ| · Δxᵢ',
    formulaTex: String.raw`\Delta f \approx \sum_i \left|\frac{\partial f}{\partial x_i}\right| \Delta x_i`,
    criterios: [
      {
        nombre: 'Suma o resta',
        explicacion:
          'Los errores absolutos se suman: $\\Delta(x \\pm y) = \\Delta x + \\Delta y$. La resta no los resta.',
      },
      {
        nombre: 'Producto o cociente',
        explicacion:
          'Los errores relativos se suman: $\\frac{\\Delta(xy)}{|xy|} \\approx \\frac{\\Delta x}{|x|} + \\frac{\\Delta y}{|y|}$. Para el cociente, lo mismo.',
      },
      {
        nombre: 'Tamaño del error',
        explicacion:
          'La regla es de primer orden. Con errores grandes hay que comparar con los extremos o simular.',
      },
    ],
    pasos: [
      'Escribir la función que relaciona el resultado con las entradas.',
      'Identificar las derivadas parciales o la regla particular de la operación.',
      'Multiplicar cada derivada por el error absoluto de su entrada.',
      'Sumar los valores absolutos de las contribuciones.',
      'Dividir por el resultado para obtener el error relativo.',
    ],
    ventajas: [
      'Convierte una pregunta de incertidumbre en una cuenta explícita.',
      'Muestra qué entrada domina el error del resultado.',
      'Se aplica a sumas, productos, cocientes y funciones más generales.',
    ],
    limitaciones: [
      'Es una aproximación de primer orden.',
      'El peor caso puede ser demasiado conservador.',
      'No modela correlaciones entre entradas.',
    ],
    recomendaciones: [
      'Compara las contribuciones relativas para saber dónde invertir en mejor instrumentación.',
      'No uses la regla si el denominador puede acercarse a cero.',
      'Para errores grandes, verifica con los valores extremos del intervalo.',
    ],
  },
  ejemploNormal: TEORIA_NORMAL,
  ejemploCasuistica: TEORIA_CASO,
};

/* ------------------------------------------------------------------ */
/* Ejemplos                                                            */
/* ------------------------------------------------------------------ */

const EJ1 = propagarError('suma', 100, 2, 220, 5);
const EJ2 = propagarError('producto', 8, 0.1, 5, 0.1);
const EJ3 = propagarError('cociente', 25, 0.1, 10, 0.1);
const EJ4 = propagarError('cociente', 150, 0.5, 9.7, 0.1);

export const EJEMPLOS_PROPAGACION: EjemploError[] = [
  {
    id: 'propagacion-ejemplo-1',
    titulo: 'Dos resistencias en serie: $100 \\pm 2$ y $220 \\pm 5\\ \\Omega$',
    tipo: 'numerico',
    planteamiento: 'Calcular la resistencia equivalente $R = R_1 + R_2$ y su error absoluto.',
    parametros: [
      { etiqueta: '$R_1$', valor: '$100 \\pm 2\\ \\Omega$' },
      { etiqueta: '$R_2$', valor: '$220 \\pm 5\\ \\Omega$' },
    ],
    interpretacion:
      'En una suma, los errores absolutos se suman. La resistencia equivalente queda en $320\\ \\Omega$ con una incertidumbre de $7\\ \\Omega$.',
    pasos: [
      '$R = 100 + 220 = 320\\ \\Omega$.',
      '$\\Delta R = 2 + 5 = 7\\ \\Omega$.',
      'Error relativo: $\\frac{7}{320} \\approx 0{,}02188$.',
      'Error porcentual: $2{,}19\\%$.',
    ],
    algoritmo: 'Para una suma, $\\Delta(x + y) = \\Delta x + \\Delta y$.',
    criterio: 'La incertidumbre absoluta se conserva en ohmios; el relativo baja porque la suma es mayor que cada parte.',
    conclusion: `$R =$ ${texNum(EJ1.f)} $\\pm$ ${texNum(EJ1.errorAbsoluto)} $\\Omega$; error relativo ${texPct(EJ1.errorRelativo)}.`,
    tabla: {
      columnas: COLUMNAS_PROPAGACION,
      filas: filasPropagacion(EJ1, 'Ω', 'R₁', 'R₂'),
    },
  },
  {
    id: 'propagacion-ejemplo-2',
    titulo: 'El área de $8{,}0 \\pm 0{,}1$ por $5{,}0 \\pm 0{,}1$',
    tipo: 'numerico',
    planteamiento: 'Calcular el área y su error absoluto para un producto de dos medidas.',
    parametros: [
      { etiqueta: '$x$', valor: '$8{,}0 \\pm 0{,}1$' },
      { etiqueta: '$y$', valor: '$5{,}0 \\pm 0{,}1$' },
    ],
    interpretacion:
      'Cada factor aporta su error relativo ($1{,}25\\%$ y $2\\%$). En un producto, esos porcentajes se suman: $3{,}25\\%$.',
    pasos: [
      'Área: $8{,}0 \\cdot 5{,}0 = 40$.',
      '$\\Delta A = 5{,}0 \\cdot 0{,}1 + 8{,}0 \\cdot 0{,}1 = 0{,}5 + 0{,}8 = 1{,}3$.',
      'Error relativo: $\\frac{1{,}3}{40} = 0{,}0325$.',
      'Error porcentual: $3{,}25\\%$.',
    ],
    algoritmo: 'Para un producto, $\\Delta(xy) \\approx |y|\\,\\Delta x + |x|\\,\\Delta y$.',
    criterio: 'La suma de errores relativos coincide con el cociente $\\frac{1{,}3}{40}$.',
    conclusion: `El área es ${texNum(EJ2.f)} $\\pm$ ${texNum(EJ2.errorAbsoluto)}; error relativo ${texPct(EJ2.errorRelativo)}.`,
    tabla: { columnas: COLUMNAS_PROPAGACION, filas: filasPropagacion(EJ2) },
  },
  {
    id: 'propagacion-ejemplo-3',
    titulo: 'Densidad: $25{,}0 \\pm 0{,}1\\text{ g}$ en $10{,}0 \\pm 0{,}1\\text{ cm}^3$',
    tipo: 'casuistica',
    enunciado:
      'Una muestra tiene masa $25{,}0 \\pm 0{,}1\\text{ g}$ y volumen $10{,}0 \\pm 0{,}1\\text{ cm}^3$. Se calcula la densidad y se quiere saber cuánto pesa cada error en el resultado.',
    planteamiento: 'Calcular $\\rho = \\frac{m}{V}$ y propagar los errores absolutos de masa y volumen.',
    parametros: [
      { etiqueta: '$m$', valor: '$25{,}0 \\pm 0{,}1\\text{ g}$' },
      { etiqueta: '$V$', valor: '$10{,}0 \\pm 0{,}1\\text{ cm}^3$' },
    ],
    extraccion: {
      busqueda: 'La masa, el volumen y sus incertidumbres.',
      datos: [
        { simbolo: '$m$', valor: '$25{,}0 \\pm 0{,}1\\text{ g}$', queEs: 'masa' },
        { simbolo: '$V$', valor: '$10{,}0 \\pm 0{,}1\\text{ cm}^3$', queEs: 'volumen' },
      ],
      formulacion: '$\\rho = \\frac{m}{V}$; $\\Delta \\rho \\approx \\frac{\\Delta m}{|V|} + \\frac{|m|\\,\\Delta V}{V^2}$.',
    },
    interpretacion:
      'La densidad central es $2{,}5\\text{ g/cm}^3$. La masa aporta $0{,}01$ y el volumen $0{,}025$; el volumen pesa más porque su error relativo es mayor.',
    pasos: [
      '$\\rho = \\frac{25{,}0}{10{,}0} = 2{,}5$ g/cm³.',
      'Contribución de $m$: $\\frac{0{,}1}{10{,}0} = 0{,}01$.',
      'Contribución de $V$: $\\frac{25{,}0 \\cdot 0{,}1}{100} = 0{,}025$.',
      '$\\Delta \\rho \\approx 0{,}035$ g/cm³.',
      'Error relativo: $1{,}4\\%$.',
    ],
    algoritmo: 'Para un cociente, $\\Delta\\left(\\frac{x}{y}\\right) \\approx \\frac{\\Delta x}{|y|} + \\frac{|x|\\,\\Delta y}{y^2}$.',
    criterio: 'La contribución del volumen es $2{,}5$ veces la de la masa; ahí está la mayor fuente de error.',
    conclusion: `La densidad es ${texNum(EJ3.f)} $\\pm$ ${texNum(EJ3.errorAbsoluto)} g/cm³; error relativo ${texPct(EJ3.errorRelativo)}.`,
    tabla: {
      columnas: COLUMNAS_PROPAGACION,
      filas: filasPropagacion(EJ3, 'g/cm³', 'm', 'V'),
    },
  },
  {
    id: 'propagacion-ejemplo-4',
    titulo: 'Velocidad: $150 \\pm 0{,}5\\text{ m}$ en $9{,}7 \\pm 0{,}1\\text{ s}$',
    tipo: 'casuistica',
    enunciado:
      'Una medición de distancia y tiempo da $150 \\pm 0{,}5\\text{ m}$ y $9{,}7 \\pm 0{,}1\\text{ s}$. ¿Cuál es la velocidad y qué incertidumbre tiene?',
    planteamiento: 'Calcular $v = \\frac{d}{t}$ y propagar los errores de distancia y tiempo.',
    parametros: [
      { etiqueta: '$d$', valor: '$150 \\pm 0{,}5\\text{ m}$' },
      { etiqueta: '$t$', valor: '$9{,}7 \\pm 0{,}1\\text{ s}$' },
    ],
    extraccion: {
      busqueda: 'La distancia, el tiempo y sus errores absolutos.',
      datos: [
        { simbolo: '$d$', valor: '$150 \\pm 0{,}5\\text{ m}$', queEs: 'distancia' },
        { simbolo: '$t$', valor: '$9{,}7 \\pm 0{,}1\\text{ s}$', queEs: 'tiempo' },
      ],
      formulacion: '$v = \\frac{d}{t}$; $\\Delta v \\approx \\frac{\\Delta d}{|t|} + \\frac{|d|\\,\\Delta t}{t^2}$.',
    },
    interpretacion:
      'La velocidad central es $15{,}464$ m/s. El tiempo aporta más incertidumbre que la distancia porque su error relativo es mayor.',
    pasos: [
      '$v = \\frac{150}{9{,}7} \\approx 15{,}464$ m/s.',
      'Contribución de $d$: $\\frac{0{,}5}{9{,}7} \\approx 0{,}05155$.',
      'Contribución de $t$: $\\frac{150 \\cdot 0{,}1}{9{,}7^2} \\approx 0{,}15942$.',
      '$\\Delta v \\approx 0{,}21097$ m/s.',
      'Error relativo: $1{,}36\\%$.',
    ],
    algoritmo: 'Regla del cociente con los valores centrales.',
    criterio: 'La incertidumbre del tiempo domina; mejorar el cronómetro reduciría más el error que mejorar la cinta.',
    conclusion: `La velocidad es ${texNum(EJ4.f)} $\\pm$ ${texNum(EJ4.errorAbsoluto)} m/s; error relativo ${texPct(EJ4.errorRelativo)}.`,
    tabla: {
      columnas: COLUMNAS_PROPAGACION,
      filas: filasPropagacion(EJ4, 'm/s', 'd', 't'),
    },
  },
];

/* ------------------------------------------------------------------ */
/* Ejercicios                                                          */
/* ------------------------------------------------------------------ */

function pregunta(
  id: string,
  enunciado: string,
  opciones: { id: string; texto: string }[],
  correcta: string,
  explicacion: string,
): PreguntaCuestionarioAuto {
  return { id, tipo: 'opcion-multiple', enunciado, opciones, correcta, explicacion };
}

const E1 = propagarError('suma', 12.5, 0.1, 7.3, 0.05);
const E2 = propagarError('producto', 2.5, 0.02, 4, 0.05);
const E3 = propagarError('cociente', 0.5, 0.002, 2, 0.01);

export const EJERCICIOS_PROPAGACION: EjercicioError[] = [
  {
    id: 'propagacion-ejercicio-1',
    titulo: 'Sumar $12{,}5 \\pm 0{,}1$ y $7{,}3 \\pm 0{,}05$',
    tipo: 'numerico',
    planteamiento: 'Calcula el error absoluto del resultado de la suma.',
    parametros: [
      { etiqueta: '$x$', valor: '$12{,}5 \\pm 0{,}1$' },
      { etiqueta: '$y$', valor: '$7{,}3 \\pm 0{,}05$' },
    ],
    interpretacion: 'En una suma, los errores absolutos se suman; no se restan.',
    pasos: ['$\\Delta(x + y) = 0{,}1 + 0{,}05$.', 'Resultado: $0{,}15$.'],
    algoritmo: 'Regla de la suma: $\\Delta(x + y) = \\Delta x + \\Delta y$.',
    criterio: 'El resultado central es $19{,}8$ y el error absoluto $0{,}15$.',
    conclusion: `La suma es ${texNum(E1.f)} $\\pm$ ${texNum(E1.errorAbsoluto)}.`,
    tabla: { columnas: COLUMNAS_PROPAGACION, filas: filasPropagacion(E1) },
    pista: 'No importa que sea una suma: los errores absolutos siempre se suman.',
    cuestionario: [
      pregunta(
        'propagacion-e1-q1',
        '¿Cómo se combinan los errores absolutos en una suma?',
        [
          { id: 'a', texto: 'Se suman.' },
          { id: 'b', texto: 'Se restan.' },
          { id: 'c', texto: 'Se multiplican.' },
        ],
        'a',
        '$\\Delta(x + y) = \\Delta x + \\Delta y$: el peor caso es que ambos se equivoquen hacia el mismo lado.',
      ),
      pregunta(
        'propagacion-e1-q2',
        '¿Cuál es el error absoluto de la suma?',
        [
          { id: 'a', texto: '$0{,}05$' },
          { id: 'b', texto: '$0{,}1$' },
          { id: 'c', texto: '$0{,}15$' },
        ],
        'c',
        '$0{,}1 + 0{,}05 = 0{,}15$.',
      ),
    ],
    resolucion: {
      valorCorrecto: E1.errorAbsoluto,
      tolerancia: 1e-9,
      etiqueta: 'Error absoluto de la suma',
      respuestaFinalTexto: texNum(E1.errorAbsoluto),
    },
    formatoRespuesta: 'escalar',
  },
  {
    id: 'propagacion-ejercicio-2',
    titulo: 'Fuerza: $2{,}50 \\pm 0{,}02\\text{ kg}$ por $4{,}00 \\pm 0{,}05\\text{ m/s}^2$',
    tipo: 'numerico',
    planteamiento: 'Calcula la fuerza central $F = m \\cdot a$.',
    parametros: [
      { etiqueta: '$m$', valor: '$2{,}50 \\pm 0{,}02\\text{ kg}$' },
      { etiqueta: '$a$', valor: '$4{,}00 \\pm 0{,}05\\text{ m/s}^2$' },
    ],
    interpretacion: 'El producto de $2{,}50$ por $4{,}00$ da $10{,}0\\text{ N}$.',
    pasos: [
      '$F = 2{,}50 \\cdot 4{,}00 = 10{,}0\\text{ N}$.',
      'El error absoluto se calcula con la regla del producto.',
    ],
    algoritmo: '$F = m \\cdot a$; $\\Delta F \\approx |a|\\,\\Delta m + |m|\\,\\Delta a$.',
    criterio: 'La fuerza central es $10{,}0\\text{ N}$; su error absoluto es $0{,}205\\text{ N}$.',
    conclusion: `La fuerza central es ${texNum(E2.f)} N y su error absoluto es ${texNum(E2.errorAbsoluto)} N.`,
    tabla: { columnas: COLUMNAS_PROPAGACION, filas: filasPropagacion(E2, 'N', 'm', 'a') },
    pista: 'Primero multiplica los valores centrales; el error se propaga aparte.',
    cuestionario: [
      pregunta(
        'propagacion-e2-q1',
        '¿Cuál es la fuerza central?',
        [
          { id: 'a', texto: '$6{,}50\\text{ N}$' },
          { id: 'b', texto: '$10{,}0\\text{ N}$' },
          { id: 'c', texto: '$0{,}205\\text{ N}$' },
        ],
        'b',
        '$2{,}50\\text{ kg} \\cdot 4{,}00\\text{ m/s}^2 = 10{,}0\\text{ N}$.',
      ),
      pregunta(
        'propagacion-e2-q2',
        '¿Cómo se calcula el error absoluto de un producto?',
        [
          { id: 'a', texto: '$|a|\\,\\Delta m + |m|\\,\\Delta a$' },
          { id: 'b', texto: '$\\Delta m + \\Delta a$' },
          { id: 'c', texto: '$\\Delta m \\cdot \\Delta a$' },
        ],
        'a',
        'Cada error absoluto se multiplica por el otro factor y luego se suman las contribuciones.',
      ),
    ],
    resolucion: {
      valorCorrecto: E2.f,
      tolerancia: 1e-9,
      etiqueta: 'Fuerza central',
      unidad: 'N',
      respuestaFinalTexto: `${texNum(E2.f)} N`,
    },
    formatoRespuesta: 'escalar',
  },
  {
    id: 'propagacion-ejercicio-3',
    titulo: 'Concentración: $0{,}500 \\pm 0{,}002\\text{ mol}$ en $2{,}00 \\pm 0{,}01\\text{ L}$',
    tipo: 'casuistica',
    enunciado:
      'Se disuelven $0{,}500 \\pm 0{,}002\\text{ mol}$ de soluto en $2{,}00 \\pm 0{,}01\\text{ L}$ de disolución. Calcula la concentración central y su error absoluto.',
    planteamiento: 'Calcular $c = \\frac{n}{V}$ y propagar los errores de cantidad y volumen.',
    parametros: [
      { etiqueta: '$n$', valor: '$0{,}500 \\pm 0{,}002\\text{ mol}$' },
      { etiqueta: '$V$', valor: '$2{,}00 \\pm 0{,}01\\text{ L}$' },
    ],
    extraccion: {
      busqueda: 'La cantidad de sustancia, el volumen y sus errores.',
      datos: [
        { simbolo: '$n$', valor: '$0{,}500 \\pm 0{,}002\\text{ mol}$', queEs: 'cantidad de soluto' },
        { simbolo: '$V$', valor: '$2{,}00 \\pm 0{,}01\\text{ L}$', queEs: 'volumen de disolución' },
      ],
      formulacion: '$c = \\frac{n}{V}$; $\\Delta c \\approx \\frac{\\Delta n}{|V|} + \\frac{|n|\\,\\Delta V}{V^2}$.',
    },
    interpretacion:
      'La concentración central es $0{,}250$ mol/L. El volumen aporta $0{,}00125$ y la cantidad $0{,}001$; el volumen domina apenas.',
    pasos: [
      '$c = \\frac{0{,}500}{2{,}00} = 0{,}250$ mol/L.',
      'Contribución de $n$: $\\frac{0{,}002}{2{,}00} = 0{,}001$.',
      'Contribución de $V$: $\\frac{0{,}500 \\cdot 0{,}01}{4{,}00} = 0{,}00125$.',
      '$\\Delta c \\approx 0{,}00225$ mol/L.',
      'Error relativo: $0{,}9\\%$.',
    ],
    algoritmo: 'Regla del cociente con los valores centrales.',
    criterio: 'La concentración se informa como $0{,}250 \\pm 0{,}00225$ mol/L; el error relativo es $0{,}9\\%$.',
    conclusion: `$c =$ ${texNum(E3.f)} $\\pm$ ${texNum(E3.errorAbsoluto)} mol/L.`,
    tabla: {
      columnas: COLUMNAS_PROPAGACION,
      filas: filasPropagacion(E3, 'mol/L', 'n', 'V'),
    },
    pista: 'En un cociente, el error absoluto combina $\\frac{\\Delta n}{V}$ y $\\frac{n\\,\\Delta V}{V^2}$.',
    cuestionario: [
      pregunta(
        'propagacion-e3-q1',
        '¿Cuál es la concentración central?',
        [
          { id: 'a', texto: '$0{,}250$ mol/L' },
          { id: 'b', texto: '$0{,}500$ mol/L' },
          { id: 'c', texto: '$2{,}00$ mol/L' },
        ],
        'a',
        '$\\frac{0{,}500\\text{ mol}}{2{,}00\\text{ L}} = 0{,}250$ mol/L.',
      ),
      pregunta(
        'propagacion-e3-q2',
        '¿Qué término corresponde a la contribución del volumen?',
        [
          { id: 'a', texto: '$\\frac{\\Delta n}{|V|}$' },
          { id: 'b', texto: '$\\frac{|n|\\,\\Delta V}{V^2}$' },
          { id: 'c', texto: '$\\Delta n + \\Delta V$' },
        ],
        'b',
        'La derivada de $\\frac{n}{V}$ respecto de $V$ es $-\\frac{n}{V^2}$; en valor absoluto, la contribución es $\\frac{n\\,\\Delta V}{V^2}$.',
      ),
    ],
    resolucion: {
      valorCorrecto: E3.f,
      tolerancia: 1e-9,
      etiqueta: 'Concentración central',
      unidad: 'mol/L',
      respuestaFinalTexto: `${texNum(E3.f)} mol/L`,
    },
    formatoRespuesta: 'escalar',
  },
];

/* ------------------------------------------------------------------ */
/* Calculadora                                                         */
/* ------------------------------------------------------------------ */

export const CAMPOS_PROPAGACION: CampoCalculadoraError[] = [
  {
    key: 'operacion',
    etiqueta: 'Operación',
    ayuda: 'Escribe suma, producto o cociente. También se aceptan +, × y ÷.',
    requisito: 'suma, producto o cociente.',
    valorInicial: 'producto',
    tipo: 'text',
    placeholder: 'producto',
  },
  {
    key: 'x',
    etiqueta: 'Valor x',
    ayuda: 'Primer valor central, en las unidades que estés usando.',
    requisito: 'Número finito.',
    valorInicial: '12.5',
    tipo: 'text',
    placeholder: '12.5',
  },
  {
    key: 'dx',
    etiqueta: 'Error de x',
    ayuda: 'Error absoluto de x. Tiene que ser positivo o cero.',
    requisito: 'Número mayor o igual que 0.',
    valorInicial: '0.1',
    tipo: 'text',
    placeholder: '0.1',
  },
  {
    key: 'y',
    etiqueta: 'Valor y',
    ayuda: 'Segundo valor central. En un cociente, y no puede ser 0.',
    requisito: 'Número finito.',
    valorInicial: '4',
    tipo: 'text',
    placeholder: '4',
  },
  {
    key: 'dy',
    etiqueta: 'Error de y',
    ayuda: 'Error absoluto de y. Tiene que ser positivo o cero.',
    requisito: 'Número mayor o igual que 0.',
    valorInicial: '0.05',
    tipo: 'text',
    placeholder: '0.05',
  },
];

export function calcularPropagacion(
  valores: Record<string, string>,
): RespuestaCalculadoraError {
  const operacion = parsearOperacion(valores['operacion'] ?? '');
  const x = parsearNumero(valores['x'] ?? '');
  const dx = parsearNumero(valores['dx'] ?? '');
  const y = parsearNumero(valores['y'] ?? '');
  const dy = parsearNumero(valores['dy'] ?? '');

  if (!operacion) {
    return {
      exito: false,
      conclusion: 'La operación debe ser suma, producto o cociente.',
    };
  }
  if (x === null || dx === null || y === null || dy === null) {
    return {
      exito: false,
      conclusion: 'Escribe números válidos para los valores y sus errores.',
    };
  }

  try {
    const resultado = propagarError(operacion, x, dx, y, dy);
    const lectura = Number.isFinite(resultado.errorRelativo)
      ? `El error relativo del resultado es ${texPct(resultado.errorRelativo)}.`
      : 'El error relativo no está definido porque el resultado es $0$.';

    const regla =
      operacion === 'suma'
        ? 'En una suma, los errores absolutos se suman.'
        : operacion === 'producto'
          ? 'En un producto, los errores relativos se suman aproximadamente.'
          : 'En un cociente, los errores relativos se suman aproximadamente.';

    return {
      exito: true,
      resultado: numero(resultado.f, 10),
      etiquetaResultado: `Resultado de la ${nombreOperacion(operacion)}`,
      detalle: numero(resultado.errorAbsoluto, 10),
      etiquetaDetalle: 'Error absoluto',
      conclusion: `${regla} ${lectura}`,
      filas: filasPropagacion(resultado),
      columnas: COLUMNAS_PROPAGACION,
    };
  } catch (error) {
    return {
      exito: false,
      conclusion: error instanceof Error ? error.message : 'No se pudo propagar el error.',
    };
  }
}

/** Se exporta para las pruebas de contenido. */
export { relativoTexto };
