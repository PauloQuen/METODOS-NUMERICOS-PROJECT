import type {
  EjemploModulo4,
  EjercicioModulo4,
  TeoriaModulo4,
} from '../../../modelos/modulo4.model';

/**
 * CONTENIDO DE SIMPSON 1/3 COMPUESTO: teoría, ejemplos y ejercicios.
 *
 * ── Solo textos y datos ──────────────────────────────────────────────
 * Las tablas, las parábolas y los errores salen de correr
 * `simpson.algoritmo.ts`. Los números de los pasos están verificados
 * contra el algoritmo y contra su spec.
 *
 * ── Fórmulas ─────────────────────────────────────────────────────────
 * La teoría usa TeX con KaTeX. Los ejemplos conservan sus fórmulas de
 * respaldo en texto plano para las vistas que las usan.
 */

/* ------------------------------------------------------------------ */
/* Teoría                                                              */
/* ------------------------------------------------------------------ */

type EjemploSimpson = EjemploModulo4 & { valorExactoTex: string; limiteSuperiorTex?: string };

export const TEORIA_SIMPSON: TeoriaModulo4 & {
  ejemploNormal: EjemploSimpson;
  ejemploCasuistica: EjemploSimpson;
} = {
  concepto:
    'Simpson aproxima la curva por bloques de dos subintervalos. En cada bloque, ajusta un ' +
    'polinomio de grado a lo sumo dos a partir de tres puntos consecutivos e integra ese ' +
    'polinomio. La suma de las integrales de todos los bloques aproxima la integral original.',

  fundamento:
    'En cada bloque, el nodo central pesa cuatro veces más que uno de sus extremos. Al unir los ' +
    'bloques, los extremos compartidos suman dos aportes, mientras que los extremos de la partición ' +
    'solo aportan una vez. Al aplicar la regla a una cúbica, la diferencia entre la función y el ' +
    'interpolante cuadrático es impar respecto al centro del bloque: sus aportes se cancelan. ' +
    'Por eso Simpson integra exactamente polinomios de grado hasta tres con cualquier n par.',

  cuandoFalla: String.raw`Con un número impar de subintervalos queda uno sin pareja. Los picos y las oscilaciones pueden pasar desapercibidos si el muestreo es grueso, y en presencia de saltos ya no se garantiza el orden cuatro. Si conoces la ubicación de un salto, integra por separado a cada lado. La fórmula compuesta con un ancho común supone que los nodos de $[a,b]$ son equidistantes.`,

  precision: String.raw`Para una función con cuarta derivada continua, el error global es $O(h^4)$, frente al orden $O(h^2)$ de la regla del trapecio bajo sus propias condiciones de suavidad. Al reducir $h$ a la mitad, la cota de Simpson se divide por dieciséis.`,

  videoUrl: 'https://www.youtube.com/results?search_query=regla+de+simpson+1/3+compuesta+ejemplo',

  recursos: [
    {
      titulo: 'Regla de Simpson (Wikipedia, español)',
      url: 'https://es.wikipedia.org/wiki/Regla_de_Simpson',
      tipo: 'lectura',
      descripcion: 'La deducción por parábolas, la versión compuesta y el término de error.',
    },
    {
      titulo: 'Integración numérica (Wikipedia, español)',
      url: 'https://es.wikipedia.org/wiki/Integraci%C3%B3n_num%C3%A9rica',
      tipo: 'lectura',
      descripcion: 'Comparación entre trapecio, Simpson y cuadratura gaussiana.',
    },
    {
      titulo: 'Simpson’s Rule (MathWorld)',
      url: 'https://mathworld.wolfram.com/SimpsonsRule.html',
      tipo: 'lectura',
      descripcion: 'La fórmula, los coeficientes y la relación con la regla de los tres octavos.',
    },
    {
      titulo: 'Calculus Grapher (PhET, simulación)',
      url: 'https://phet.colorado.edu/es/simulations/calculus-grapher',
      tipo: 'interactivo',
      descripcion: 'Compará visualmente el área real con las aproximaciones por trozos.',
    },
    {
      titulo: 'Videos de repaso: Simpson 1/3',
      url: 'https://www.youtube.com/results?search_query=regla+de+simpson+1/3+compuesta+ejercicios+resueltos',
      tipo: 'video',
      descripcion: 'Ejemplos con la tabla 1-4-2-4-1 y comparación contra el valor exacto.',
    },
  ],

  algoritmo: {
    formula:
      'I ≈ (h/3) · [ f(x₀) + 4f(x₁) + 2f(x₂) + 4f(x₃) + … + f(xₙ) ]      h = (b − a)/n,  n par',
    formulaTex: String.raw`S_n=\frac{h}{3}\left[f(x_0)+f(x_n)+4\sum_{j=1}^{\frac{n}{2}}f(x_{2j-1})+2\sum_{j=1}^{\frac{n}{2}-1}f(x_{2j})\right]`,
    criterios: [
      {
        nombre: 'n par obligatorio',
        explicacion:
          'Cada parábola cubre dos subintervalos. Con n impar, el último trozo queda sin pareja y la fórmula no aplica.',
      },
      {
        nombre: 'Coeficientes 1, 4, 2, 4, …',
        explicacion:
          'Extremos 1, nodos impares 4, nodos pares interiores 2. Es la firma de Simpson y hay que verificarla en la tabla.',
      },
      {
        nombre: 'Error de orden h⁴',
        explicacion:
          'Para funciones suaves, al duplicar n la cota del error se divide por dieciséis.',
      },
      {
        nombre: 'Valor exacto (opcional)',
        explicacion:
          'Si se conoce, el error real es |I aproximada − I exacta|. Si no, se compara con n duplicado.',
      },
    ],
    pasos: [
      String.raw`Identifica $f(x)$ y el intervalo $[a,b]$. Elige un número par de subintervalos, $n\geq 2$.`,
      String.raw`Calcula $h=\frac{b-a}{n}$ y ubica los $n+1$ nodos $x_i=a+ih$, con $i=0,\ldots,n$.`,
      String.raw`Evalúa $f(x_i)$. Usa peso $1$ en los extremos, $4$ en los nodos impares y $2$ en los pares interiores.`,
      'Multiplica cada valor por su peso y suma los productos.',
      String.raw`Multiplica la suma ponderada por $\frac{h}{3}$ para obtener $S_n$.`,
      String.raw`Si conoces el valor exacto, calcula el error. Si no, compara $S_n$ con $S_{2n}$.`,
    ],
    ventajas: [
      String.raw`Para funciones suaves, el error disminuye como $O(h^4)$.`,
      'Integra exactamente polinomios de grado hasta tres.',
      'Usa solo las alturas en los nodos y se puede aplicar a datos tabulados equidistantes.',
      'Comparar dos particiones permite observar la mejora sin calcular derivadas.',
    ],
    limitaciones: [
      'Requiere un número par de subintervalos y nodos equidistantes.',
      'Una partición gruesa puede ocultar picos u oscilaciones entre los nodos.',
      'Sin suavidad suficiente, la cota habitual del error puede dejar de ser aplicable.',
    ],
    recomendaciones: [
      String.raw`Comprueba que $n$ sea par y que los nodos estén igualmente espaciados.`,
      String.raw`Si hay un valor de referencia, compara el error al duplicar $n$; si no, usa la diferencia entre aproximaciones como indicador de cambio.`,
      String.raw`Compara con el trapecio para el mismo $n$ y observa cómo influye la suavidad de la función.`,
    ],
  },

  /* ---------------------------------------------------------------- */
  /* Ejemplo numérico                                                 */
  /* ---------------------------------------------------------------- */
  ejemploNormal: {
    id: 'si-num-1',
    titulo: 'Integral de x² en [0, 1] con Simpson y cuatro subintervalos',
    tipo: 'numerico',
    planteamiento: String.raw`Aproxima $\int_0^1 x^2\,dx$ con $n=4$ y comprueba si el resultado coincide con el valor exacto.`,
    valorExactoTex: String.raw`\frac{1}{3}`,
    parametros: [
      { etiqueta: '$f(x)$', valor: '$x^2$' },
      { etiqueta: 'Intervalo', valor: '$[0,1]$' },
      { etiqueta: 'Subintervalos', valor: '$n=4$ (par)' },
      { etiqueta: 'Valor exacto', valor: String.raw`$\frac{1}{3}$` },
    ],
    formula: '∫₀¹ x² dx ≈ (0.25/3) · [0 + 4(0.0625) + 2(0.25) + 4(0.5625) + 1]',
    formulaTex:
      '\\int_0^1 x^2\\,dx \\approx \\frac{0.25}{3}\\left[0+4(0.0625)+2(0.25)+4(0.5625)+1\\right]',
    interpretacion: String.raw`La función $x^2$ es cuadrática, así que coincide con las parábolas de ambos bloques. En la gráfica se superponen: la integral debe dar $\frac{1}{3}$ sin error.`,
    pasos: [
      'h = (1 − 0)/4 = 0.25. Nodos: 0; 0.25; 0.5; 0.75; 1.',
      'f evaluada: 0; 0.0625; 0.25; 0.5625; 1.',
      'Coeficientes 1-4-2-4-1: suma = 0 + 0.25 + 0.5 + 2.25 + 1 = 4.',
      'Integral: I ≈ (0.25/3)·4 = 1/3 = 0.333333. Error: 0.',
    ],
    algoritmo:
      'Se aplican los coeficientes 1-4-2-4-1 a los cinco nodos y se multiplica la suma por h/3.',
    criterio:
      'El error es exactamente cero porque la función es un polinomio de grado 2 y Simpson es ' +
      'exacta hasta grado 3. Si se cambiara por x⁴, ya no sería exacta y habría que aumentar n.',
    conclusion: String.raw`Se obtiene $S_4=\frac{1}{3}$. No hay error de truncamiento porque el interpolante cuadrático coincide con la función en cada bloque.`,
    calculo: { funcion: 'x^2', a: 0, b: 1, n: 4, valorExacto: 1 / 3, etiqueta: 'x² en [0, 1]' },
  },

  /* ---------------------------------------------------------------- */
  /* Ejemplo de casuística: área bajo un seno                        */
  /* ---------------------------------------------------------------- */
  ejemploCasuistica: {
    id: 'si-cas-1',
    titulo: 'Área bajo un arco de seno',
    tipo: 'casuistica',
    enunciado: String.raw`El perfil de un techo curvo se modela con $y=\sin(x)$, con $x$ entre $0$ y $\pi$. Estima el área del perfil con seis subintervalos.`,
    valorExactoTex: '2',
    limiteSuperiorTex: String.raw`\pi`,
    extraccion: {
      busqueda: 'Se busca el área bajo el perfil del techo, integrando la altura en cada punto.',
      datos: [
        { simbolo: '$y$', valor: String.raw`$\sin(x)$`, queEs: 'Altura del perfil en cada punto del ancho.' },
        { simbolo: '$x$', valor: String.raw`$[0,\pi]$`, queEs: 'Coordenada del perfil en el modelo.' },
        { simbolo: '$A$', valor: String.raw`$\int_0^\pi \sin(x)\,dx$`, queEs: 'Área del perfil, en unidades cuadradas.' },
      ],
      formulacion:
        'El área es la integral de la altura. Como el seno es suave, Simpson con pocos bloques ya ' +
        'da una aproximación excelente: es el caso típico de aplicación en diseño.',
    },
    planteamiento: String.raw`Aproxima $A=\int_0^\pi \sin(x)\,dx$ con $n=6$ y compara con el valor exacto.`,
    parametros: [
      { etiqueta: '$f(x)$', valor: String.raw`$\sin(x)$` },
      { etiqueta: 'Intervalo', valor: String.raw`$[0,\pi]$` },
      { etiqueta: 'Subintervalos', valor: '$n=6$ (par)' },
      { etiqueta: 'Valor exacto', valor: '$2$' },
    ],
    formula: 'A ≈ (π/18) · [0 + 4(0.5) + 2(0.8660254) + 4(1) + 2(0.8660254) + 4(0.5) + 0]',
    formulaTex:
      'A \\approx \\frac{\\pi}{18}\\left[0+4(0.5)+2(0.8660254)+4(1)+2(0.8660254)+4(0.5)+0\\right]',
    interpretacion: String.raw`Con $h=\frac{\pi}{6}$ se forman tres bloques parabólicos. La suavidad del seno permite aproximar el área con poco error incluso con esta partición.`,
    pasos: [
      'h = π/6 ≈ 0.5235988. Nodos: 0; π/6; π/3; π/2; 2π/3; 5π/6; π.',
      'f evaluada: 0; 0.5; 0.8660254; 1; 0.8660254; 0.5; 0.',
      'Coeficientes 1-4-2-4-2-4-1: suma = 0 + 2 + 1.7320508 + 4 + 1.7320508 + 2 + 0 = 11.4641016.',
      'Área: A ≈ (0.5235988/3)·11.4641016 = 2.0008632. Error: 0.0008632 (0.043 %).',
    ],
    algoritmo:
      'Se evalúa el seno en los siete nodos, se aplican los coeficientes 1-4-2-4-2-4-1 y se ' +
      'multiplica por h/3.',
    criterio: String.raw`Con cuatro subintervalos, el error relativo es aproximadamente $0.228\,\%$. Al pasar a seis, baja a alrededor de $0.043\,\%$.`,
    conclusion: String.raw`Se obtiene $A\approx 2.0008632$ unidades cuadradas, frente al valor exacto $2$. El error absoluto es aproximadamente $0.0008632$.`,
    calculo: {
      funcion: 'sin(x)',
      a: 0,
      b: Math.PI,
      n: 6,
      valorExacto: 2,
      etiqueta: 'Área bajo sin(x) en [0, π]',
    },
  },
};

/* ------------------------------------------------------------------ */
/* Ejemplos resueltos (2 numéricos + 2 casuísticas)                    */
/* ------------------------------------------------------------------ */

export const EJEMPLOS_SIMPSON: EjemploSimpson[] = [
  {
    id: 'si-num-2',
    titulo: 'Integral de la función recíproca en [1, 2]',
    tipo: 'numerico',
    planteamiento: String.raw`Aproxima $\int_1^2 \frac{1}{x}\,dx$ con $n=4$ y compara con el valor exacto.`,
    valorExactoTex: String.raw`\ln(2)`,
    parametros: [
      { etiqueta: '$f(x)$', valor: String.raw`$\frac{1}{x}$` },
      { etiqueta: 'Intervalo', valor: '$[1,2]$' },
      { etiqueta: 'Subintervalos', valor: '$n=4$ (par)' },
      { etiqueta: 'Valor exacto', valor: String.raw`$\ln(2)$` },
    ],
    formula: '∫₁² (1/x) dx ≈ (0.25/3) · [1 + 4(0.8) + 2(0.6666667) + 4(0.5714286) + 0.5]',
    formulaTex:
      '\\int_1^2 \\frac{1}{x}\\,dx \\approx \\frac{0.25}{3}\\left[1+4(0.8)+2(0.6666667)+4(0.5714286)+0.5\\right]',
    interpretacion: String.raw`Es el mismo problema que en Trapecio, con $n=4$. Las parábolas de Simpson siguen más de cerca la curva que las rectas de aquel método.`,
    pasos: [
      'h = 0.25. Nodos: 1; 1.25; 1.5; 1.75; 2.',
      'f evaluada: 1; 0.8; 0.6666667; 0.5714286; 0.5.',
      'Suma con coeficientes 1-4-2-4-1: 1 + 3.2 + 1.3333333 + 2.2857143 + 0.5 = 8.3190476.',
      'I ≈ (0.25/3)·8.3190476 = 0.6932540. Error: 0.0001068 (0.015 %).',
    ],
    algoritmo: 'Coeficientes 1-4-2-4-1 sobre cuatro subintervalos.',
    criterio: String.raw`El error relativo de Simpson es de aproximadamente $0.015\,\%$, frente a cerca de $0.56\,\%$ en Trapecio con la misma partición.`,
    conclusion: String.raw`Se obtiene $S_4\approx 0.6932540$, con un error absoluto de aproximadamente $0.0001068$. En este caso, el error es unas 36 veces menor que con Trapecio.`,
    calculo: { funcion: '1/x', a: 1, b: 2, n: 4, valorExacto: Math.LN2, etiqueta: '1/x en [1, 2]' },
  },
  {
    id: 'si-cas-2',
    titulo: 'Volumen de un tanque de perfil cúbico',
    tipo: 'casuistica',
    enunciado: String.raw`Un tanque tiene sección transversal $A(z)=z^3+1$, en metros cuadrados, a una altura $z$ entre 0 y 2 metros. Calcula el volumen con cuatro subintervalos y compara con el valor exacto.`,
    valorExactoTex: '6',
    extraccion: {
      busqueda: 'Se busca el volumen acumulado integrando el área de la sección transversal.',
      datos: [
        { simbolo: '$A(z)$', valor: '$z^3+1$ metros cuadrados', queEs: 'Área de la sección a cada altura.' },
        { simbolo: '$z$', valor: 'de 0 a 2 m', queEs: 'Altura del tanque.' },
        { simbolo: '$V$', valor: String.raw`$\int_0^2 A(z)\,dz$`, queEs: 'Volumen total, en metros cúbicos.' },
      ],
      formulacion:
        'El volumen es la integral del área respecto a la altura. Como la función es cúbica, ' +
        'Simpson obtiene su integral exacta aunque los tramos interpolantes sean cuadráticos.',
    },
    planteamiento: String.raw`Aproxima $V=\int_0^2 (z^3+1)\,dz$ con $n=4$ y compara con el valor exacto.`,
    parametros: [
      { etiqueta: '$A(z)$', valor: '$z^3+1$' },
      { etiqueta: 'Intervalo', valor: '$[0,2]$ metros' },
      { etiqueta: 'Subintervalos', valor: '$n=4$ (par)' },
      { etiqueta: 'Valor exacto', valor: String.raw`$6\,\mathrm{m}^3$` },
    ],
    formula: 'V ≈ (0.5/3) · [1 + 4(1.125) + 2(2) + 4(4.375) + 9]',
    formulaTex:
      'V \\approx \\frac{0.5}{3}\\left[1+4(1.125)+2(2)+4(4.375)+9\\right]',
    interpretacion:
      'El área crece con la altura. La regla del trapecio sobreestima el volumen por la convexidad ' +
      'del perfil; con Simpson, las diferencias de área dentro de cada bloque se compensan.',
    pasos: [
      'h = (2 − 0)/4 = 0.5. Nodos: 0; 0.5; 1; 1.5; 2.',
      'A evaluada: 1; 1.125; 2; 4.375; 9.',
      'Suma con coeficientes 1-4-2-4-1: 1 + 4.5 + 4 + 17.5 + 9 = 36.',
      'V ≈ (0.5/3)·36 = 6 m³ exactos. Error: 0.',
    ],
    algoritmo: 'Cuatro subintervalos y dos parábolas cubren todo el perfil.',
    criterio:
      'El exacto es 6 y Simpson da 6: error cero, porque el integrando es de grado 3. Con el ' +
      'trapecio, en cambio, el resultado sería 6.25, un 4.17 % alto.',
    conclusion: String.raw`El volumen es $6\,\mathrm{m}^3$, exactamente el valor analítico. Aunque las parábolas no coinciden con la función cúbica, sus integrales sobre los bloques sí coinciden.`,
    calculo: {
      funcion: 'x^3 + 1',
      a: 0,
      b: 2,
      n: 4,
      valorExacto: 6,
      etiqueta: 'Volumen de perfil cúbico',
    },
  },
];

/* ------------------------------------------------------------------ */
/* Autoevaluación (2 numéricos + 2 casuísticas)                        */
/* ------------------------------------------------------------------ */

export const EJERCICIOS_SIMPSON: EjercicioModulo4[] = [
  {
    id: 'si-ej-num-1',
    titulo: 'Ejercicio 1 · Exponencial en [0, 1]',
    tipo: 'numerico',
    planteamiento: 'Aproximar ∫₀¹ eˣ dx con Simpson y n = 4, y comparar con e − 1 = 1.7182818.',
    parametros: [
      { etiqueta: 'f(x)', valor: 'eˣ (escribila como exp(x))' },
      { etiqueta: 'Intervalo', valor: '[0, 1]' },
      { etiqueta: 'n', valor: '4 (par)' },
      { etiqueta: 'Valor exacto', valor: 'e − 1 = 1.7182818' },
    ],
    pista: 'Coeficientes 1-4-2-4-1. El error debe ser del orden de 10⁻⁵, no de 10⁻³.',
    interpretacion:
      'La exponencial es suave y muy bien comportada: es el caso donde Simpson luce su orden 4.',
    pasos: [
      'h = 0.25. f evaluada: 1; 1.2840254; 1.6487213; 2.1170000; 2.7182818.',
      'Suma: 1 + 5.1361017 + 3.2974425 + 8.4680001 + 2.7182818 = 20.6198261.',
      'I ≈ (0.25/3)·20.6198261 = 1.7183188.',
      'Error absoluto: 0.0000371; error relativo: 0.0022 %.',
    ],
    algoritmo: 'Dos parábolas (n = 4) con coeficientes 1-4-2-4-1.',
    criterio:
      'El error es 0.0000371, unas 240 veces menor que el del trapecio con el mismo n (0.0089401).',
    conclusion:
      'La integral es 1.7183188, frente a 1.7182818 exacta: 0.0022 % de error. Con tan pocos ' +
      'puntos, el resultado ya es de cuatro cifras significativas.',
    calculo: { funcion: 'exp(x)', a: 0, b: 1, n: 4, valorExacto: Math.E - 1 },
    cuestionario: [
      {
        id: 'q1',
        tipo: 'opcion-multiple',
        enunciado: '¿Qué ventaja tiene Simpson frente al trapecio con el mismo n?',
        opciones: [
          { id: 'a', texto: 'Usa menos evaluaciones de f.' },
          { id: 'b', texto: 'El error baja como h⁴ en vez de h².' },
          { id: 'c', texto: 'No necesita que f sea continua.' },
          { id: 'd', texto: 'Funciona con n impar.' },
        ],
        correcta: 'b',
        explicacion:
          'Ambos usan los mismos n + 1 nodos. La diferencia es el orden: Simpson ajusta parábolas y su error es proporcional a h⁴.',
      },
      {
        id: 'q2',
        tipo: 'opcion-multiple',
        enunciado: '¿De dónde sale el factor 0.25/3 en I ≈ (0.25/3)·20.6198261?',
        opciones: [
          { id: 'a', texto: 'De h/3 con h = 0.25.' },
          { id: 'b', texto: 'De h/2 con h = 0.25.' },
          { id: 'c', texto: 'De dividir la suma entre n = 4.' },
          { id: 'd', texto: 'De multiplicar 20.6198261 por 0.25.' },
        ],
        correcta: 'a',
        explicacion: 'Simpson compuesto multiplica la suma ponderada por h/3; con h = 0.25 da 0.25/3.',
      },
      {
        id: 'q3',
        tipo: 'verdadero-falso',
        enunciado:
          'Con los coeficientes 1-4-2-4-1, el valor central 1.6487213 entra multiplicado por 2.',
        opciones: [
          { id: 'v', texto: 'Verdadero' },
          { id: 'f', texto: 'Falso' },
        ],
        correcta: 'v',
        explicacion:
          'El patrón 1-4-2-4-1 pone 2 en el nodo central; 1.2840254 y 2.1170000 entran con 4.',
      },
    ],
  },
  {
    id: 'si-ej-num-2',
    titulo: 'Ejercicio 2 · Logaritmo con seis subintervalos',
    tipo: 'numerico',
    planteamiento: 'Aproximar ∫₁² (1/x) dx con Simpson y n = 6, y comparar con ln(2) = 0.6931472.',
    parametros: [
      { etiqueta: 'f(x)', valor: '1/x' },
      { etiqueta: 'Intervalo', valor: '[1, 2]' },
      { etiqueta: 'n', valor: '6 (par)' },
      { etiqueta: 'Valor exacto', valor: '0.6931472' },
    ],
    pista: 'Con n = 6 hay tres parábolas y los coeficientes son 1-4-2-4-2-4-1.',
    interpretacion:
      'La función decrece con curvatura. Simpson ya dio 0.015 % de error con n = 4; ahora debería ' +
      'mejorar todavía más.',
    pasos: [
      'h = 1/6. Nodos: 1; 1.1666667; 1.3333333; 1.5; 1.6666667; 1.8333333; 2.',
      'f evaluada: 1; 0.8571429; 0.75; 0.6666667; 0.6; 0.5454545; 0.5.',
      'Suma 1-4-2-4-2-4-1: 1 + 3.4285714 + 1.5 + 2.6666667 + 1.2 + 2.1818182 + 0.5 = 12.4770563.',
      'I ≈ (1/18)·12.4770563 = 0.6931698. Error: 0.0000226 (0.0033 %).',
    ],
    algoritmo: 'Tres parábolas, coeficientes 1-4-2-4-2-4-1.',
    criterio:
      'Error 0.0000226, casi cinco veces menor que con n = 4 (0.0001068), consistente con el orden ' +
      'h⁴ al pasar de 4 a 6.',
    conclusion:
      'El resultado es 0.6931698, con 0.0033 % de error. Para obtener algo parecido con el trapecio ' +
      'haría falta un n mucho mayor: esa es la diferencia práctica entre orden 2 y orden 4.',
    calculo: { funcion: '1/x', a: 1, b: 2, n: 6, valorExacto: Math.LN2 },
    cuestionario: [
      {
        id: 'q1',
        tipo: 'verdadero-falso',
        enunciado: 'Simpson también daría ln(2) exacto si 1/x fuera un polinomio de grado 2.',
        opciones: [
          { id: 'v', texto: 'Verdadero' },
          { id: 'f', texto: 'Falso' },
        ],
        correcta: 'v',
        explicacion:
          'Simpson es exacta para todo polinomio de grado ≤ 3. Si el integrando fuera cuadrático, el resultado sería exacto con cualquier n par.',
      },
      {
        id: 'q2',
        tipo: 'opcion-multiple',
        enunciado: 'Los pasos evalúan f en 1; 1.1666667; …; 2. ¿Por qué se incluyen los extremos?',
        opciones: [
          { id: 'a', texto: 'Porque la suma ponderada usa los extremos y los nodos interiores.' },
          { id: 'b', texto: 'Porque el valor exacto 0.6931472 es uno de los nodos.' },
          { id: 'c', texto: 'Porque h = 1/6 solo se aplica a los extremos.' },
          { id: 'd', texto: 'Porque Simpson promedia extremos en vez de integrar.' },
        ],
        correcta: 'a',
        explicacion:
          'Los coeficientes 1-4-2-4-2-4-1 empiezan y terminan en 1: los extremos 1 y 2 también entran en la suma.',
      },
      {
        id: 'q3',
        tipo: 'opcion-multiple',
        enunciado:
          'El error pasó de 0.0001068 (n = 4) a 0.0000226 (n = 6). ¿Cómo se explica esa caída?',
        opciones: [
          { id: 'a', texto: 'Por el orden h⁴: al pasar de 4 a 6 el error baja más de lo proporcional.' },
          { id: 'b', texto: 'Porque 1/x se volvió un polinomio.' },
          { id: 'c', texto: 'Porque el valor exacto cambió.' },
          { id: 'd', texto: 'Porque con n = 6 Simpson no tiene error.' },
        ],
        correcta: 'a',
        explicacion:
          'El criterio lo dice: es consistente con el orden h⁴ al pasar de 4 a 6.',
      },
    ],
  },
  {
    id: 'si-ej-cas-1',
    titulo: 'Ejercicio 3 · Área de un arco de seno con cuatro trozos',
    tipo: 'numerico',
    planteamiento: 'Aproximar ∫ de 0 a π sin(x) dx con Simpson y n = 4, y comparar con 2.',
    parametros: [
      { etiqueta: 'f(x)', valor: 'sin(x)' },
      { etiqueta: 'Intervalo', valor: '[0, π]' },
      { etiqueta: 'n', valor: '4 (par)' },
      { etiqueta: 'Valor exacto', valor: '2' },
    ],
    pista: 'h = π/4. Con solo dos parábolas, el resultado debe quedar a menos de 0.5 %.',
    interpretacion:
      'El seno es suave pero muy curvado. Comparar con el trapecio (que con n = 4 da 5.19 % de ' +
      'error) muestra el efecto de ajustar parábolas.',
    pasos: [
      'h = π/4 ≈ 0.7853982. Nodos: 0; π/4; π/2; 3π/4; π.',
      'f evaluada: 0; 0.7071068; 1; 0.7071068; 0.',
      'Suma 1-4-2-4-1: 0 + 2.8284271 + 2 + 2.8284271 + 0 = 7.6568542.',
      'I ≈ (π/12)·7.6568542 = 2.0045598. Error: 0.0045598 (0.228 %).',
    ],
    algoritmo: 'Dos parábolas sobre [0, π/2] y [π/2, π].',
    criterio:
      'El error es 0.228 %, unas 23 veces menor que el del trapecio con el mismo n (5.19 %).',
    conclusion:
      'El área aproximada es 2.0045598, frente a 2 exacta: 0.228 % de error. Con n = 4 el trapecio ' +
      'daba 1.8961; la parábola corrige casi todo el defecto de la recta.',
    calculo: { funcion: 'sin(x)', a: 0, b: Math.PI, n: 4, valorExacto: 2 },
    cuestionario: [
      {
        id: 'q1',
        tipo: 'opcion-multiple',
        enunciado: '¿Cuántas parábolas distintos usa Simpson con n = 4?',
        opciones: [
          { id: 'a', texto: 'Una.' },
          { id: 'b', texto: 'Dos: cada una cubre dos subintervalos.' },
          { id: 'c', texto: 'Cuatro: una por subintervalo.' },
          { id: 'd', texto: 'Ninguna: usa rectas.' },
        ],
        correcta: 'b',
        explicacion:
          'Cada parábola pasa por tres nodos consecutivos, es decir, cubre dos subintervalos. Con n = 4 hay dos parábolas.',
      },
      {
        id: 'q2',
        tipo: 'opcion-multiple',
        enunciado: 'En la suma 0 + 2.8284271 + 2 + 2.8284271 + 0, ¿de dónde sale 2.8284271?',
        opciones: [
          { id: 'a', texto: 'De 4·0.7071068, el nodo π/4 con coeficiente 4.' },
          { id: 'b', texto: 'De 2·0.7071068, el nodo π/4 con coeficiente 2.' },
          { id: 'c', texto: 'De sumar los extremos 0 y π.' },
          { id: 'd', texto: 'De multiplicar h = π/4 por el valor exacto 2.' },
        ],
        correcta: 'a',
        explicacion:
          'El patrón 1-4-2-4-1 da coeficiente 4 a los nodos π/4 y 3π/4, donde f vale 0.7071068.',
      },
      {
        id: 'q3',
        tipo: 'verdadero-falso',
        enunciado:
          'Con n = 4 el error de Simpson es 0.228 %, unas 23 veces menor que el 5.19 % del trapecio.',
        opciones: [
          { id: 'v', texto: 'Verdadero' },
          { id: 'f', texto: 'Falso' },
        ],
        correcta: 'v',
        explicacion:
          'El criterio lo afirma: con los mismos nodos, la parábola corrige casi todo el defecto de la recta.',
      },
    ],
  },
  {
    id: 'si-ej-cas-2',
    titulo: 'Ejercicio 4 · Volumen de un tanque con perfil cúbico',
    tipo: 'casuistica',
    enunciado:
      'La sección de un tanque es A(h) = 0.5h³ + 2 m² a la altura h, de 0 a 2 m. El volumen es ' +
      'V = ∫₀² (0.5h³ + 2) dh. Estimarlo con Simpson y n = 6, sabiendo que el valor exacto es 6 m³.',
    extraccion: {
      busqueda: 'Se busca el volumen total integrando el área de la sección transversal.',
      datos: [
        { simbolo: 'A(h)', valor: '0.5h³ + 2 m²', queEs: 'Área de la sección a cada altura.' },
        { simbolo: 'h', valor: 'de 0 a 2 m', queEs: 'Altura del tanque.' },
        { simbolo: 'V', valor: '∫₀² A(h) dh', queEs: 'Volumen total, en m³.' },
      ],
      formulacion:
        'El volumen es la integral del área. El integrando es un polinomio cúbico, así que Simpson ' +
        'debería dar el valor exacto.',
    },
    planteamiento: 'Aproximar V = ∫₀² (0.5h³ + 2) dh con Simpson y n = 6, y comparar con 6 m³.',
    parametros: [
      { etiqueta: 'A(h)', valor: '0.5h³ + 2' },
      { etiqueta: 'Intervalo', valor: '[0, 2] m' },
      { etiqueta: 'n', valor: '6 (par)' },
      { etiqueta: 'Valor exacto', valor: '6 m³' },
    ],
    pista: 'Es un polinomio de grado 3: Simpson lo integra sin error, incluso con n = 4.',
    interpretacion:
      'El área crece con el cubo de la altura. La parábola de Simpson reproduce exactamente ese ' +
      'crecimiento en cada bloque.',
    pasos: [
      'h = 2/6 = 1/3 ≈ 0.3333333. Nodos: 0; 1/3; 2/3; 1; 4/3; 5/3; 2.',
      'A evaluada: 2; 2.0185185; 2.1481481; 2.5; 3.1851852; 4.3148148; 6.',
      'Suma 1-4-2-4-2-4-1: 2 + 8.0740741 + 4.2962963 + 10 + 6.3703704 + 17.2592593 + 6 = 54.',
      'V ≈ (1/9)·54 = 6 m³ exactos. Error: 0.',
    ],
    algoritmo: 'Tres parábolas sobre el perfil; coeficientes 1-4-2-4-2-4-1.',
    criterio:
      'El resultado es exactamente 6 porque el integrando es cúbico. Es la comprobación práctica de ' +
      'que Simpson es exacta hasta grado 3.',
    conclusion:
      'El volumen es 6 m³, sin error de truncamiento. Para perfiles polinómicos de grado ≤ 3 no hace ' +
      'falta refinar n: el método acierta con cualquier n par. Para perfiles reales, en cambio, ' +
      'conviene duplicar n y verificar.',
    calculo: {
      funcion: '0.5*x^3 + 2',
      a: 0,
      b: 2,
      n: 6,
      valorExacto: 6,
      etiqueta: 'Volumen de tanque cúbico',
    },
    cuestionario: [
      {
        id: 'q1',
        tipo: 'opcion-multiple',
        enunciado: '¿Por qué el resultado es exacto?',
        opciones: [
          { id: 'a', texto: 'Porque n = 6 es grande.' },
          { id: 'b', texto: 'Porque el integrando es un polinomio de grado ≤ 3.' },
          { id: 'c', texto: 'Porque el volumen siempre es exacto.' },
          { id: 'd', texto: 'Porque h es pequeño.' },
        ],
        correcta: 'b',
        explicacion:
          'Simpson integra exactamente polinomios hasta grado 3, sin importar el tamaño de h.',
      },
      {
        id: 'q2',
        tipo: 'opcion-multiple',
        enunciado: 'Según los datos del problema, ¿qué se integra para obtener el volumen del tanque?',
        opciones: [
          { id: 'a', texto: 'El área de la sección A(h) a lo largo de la altura, entre 0 y 2 m.' },
          { id: 'b', texto: 'La altura h respecto del área de la sección.' },
          { id: 'c', texto: 'El caudal de entrada en el tiempo.' },
          { id: 'd', texto: 'La derivada del área respecto de la altura.' },
        ],
        correcta: 'a',
        explicacion:
          'Los datos muestran A(h) en m² integrada entre 0 y 2 m: el resultado es un volumen en m³.',
      },
      {
        id: 'q3',
        tipo: 'opcion-multiple',
        enunciado: 'La pista dice que funciona incluso con n = 4, pero el ejercicio usa n = 6. ¿Por qué sirven ambos?',
        opciones: [
          { id: 'a', texto: 'Porque ambos son pares y el integrando es de grado 3.' },
          { id: 'b', texto: 'Porque 4 y 6 son múltiplos de 3.' },
          { id: 'c', texto: 'Porque el volumen exacto es 6 m³.' },
          { id: 'd', texto: 'Porque con n = 4 el error es 0, pero con n = 6 no.' },
        ],
        correcta: 'a',
        explicacion:
          'La conclusión dice que el método acierta con cualquier n par y que no hace falta refinar un polinomio de grado ≤ 3.',
      },
    ],
  },
];
