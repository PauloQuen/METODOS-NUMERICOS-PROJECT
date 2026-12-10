import type { RecursoAcademicoM3 } from './recursos-teoria';

export const RECURSOS_LAGRANGE: readonly RecursoAcademicoM3[] = [
  {
    titulo: 'Polinomio de Lagrange — Wikipedia (español)',
    url: 'https://es.wikipedia.org/wiki/Polinomio_de_Lagrange',
    tipo: 'web',
    fuente: 'Wikipedia',
    descripcion:
      'Definición formal del polinomio interpolante, construcción de las bases Lᵢ(x) y demostración de unicidad.',
  },
  {
    titulo: 'Lagrange Interpolating Polynomial — Wolfram MathWorld',
    url: 'https://mathworld.wolfram.com/LagrangeInterpolatingPolynomial.html',
    tipo: 'web',
    fuente: 'Wolfram MathWorld',
    descripcion:
      'Formulación compacta, término de error de interpolación y relación con diferencias divididas.',
  },
  {
    titulo: 'Fenómeno de Runge — Wikipedia (español)',
    url: 'https://es.wikipedia.org/wiki/Fen%C3%B3meno_de_Runge',
    tipo: 'web',
    fuente: 'Wikipedia',
    descripcion:
      'Análisis de por qué aumentar el grado en nodos equidistantes provoca oscilaciones cerca de los extremos.',
  },
  {
    titulo: 'Numerical Methods — Lagrange Interpolation (LibreTexts / Chapra & Burden)',
    url: 'https://math.libretexts.org/Bookshelves/Applied_Mathematics/Numerical_Methods_(Chasnov)',
    tipo: 'documento',
    fuente: 'LibreTexts',
    descripcion:
      'Capítulos universitarios con deducción de bases, estimación de error y contraste con Burden & Faires (cap. 3) y Chapra & Canale (cap. 18).',
  },
  {
    titulo: 'Interpolación de Lagrange paso a paso (Ejemplo resuelto)',
    url: 'https://www.youtube.com/watch?v=CeYKhxfmneI',
    tipo: 'video',
    fuente: 'YouTube',
    descripcion:
      'Explicación en video sobre el armado de cada base Lᵢ(x) y la suma ponderada yᵢ·Lᵢ(x).',
  },
  {
    titulo: 'Ejercicios de interpolación polinómica de Lagrange',
    url: 'https://www.youtube.com/results?search_query=interpolacion+de+lagrange+ejercicios+resueltos',
    tipo: 'video',
    fuente: 'YouTube',
    descripcion:
      'Lista de problemas guiados en pizarra para seguir cada término paso a paso.',
  },
];

export const RECURSOS_MINIMOS_CUADRADOS: readonly RecursoAcademicoM3[] = [
  {
    titulo: 'Mínimos cuadrados — Wikipedia (español)',
    url: 'https://es.wikipedia.org/wiki/M%C3%ADnimos_cuadrados',
    tipo: 'web',
    fuente: 'Wikipedia',
    descripcion:
      'Planteamiento del criterio de mínimos cuadrados, ecuaciones normales y generalización matricial.',
  },
  {
    titulo: 'Least Squares Fitting — Wolfram MathWorld',
    url: 'https://mathworld.wolfram.com/LeastSquaresFitting.html',
    tipo: 'web',
    fuente: 'Wolfram MathWorld',
    descripcion:
      'Fórmulas analíticas para pendiente, ordenada al origen, correlación de Pearson r y error estándar.',
  },
  {
    titulo: 'Simulación interactiva: Least-Squares Regression',
    url: 'https://phet.colorado.edu/es/simulations/least-squares-regression',
    tipo: 'web',
    fuente: 'PhET Colorado',
    descripcion:
      'Manipula puntos y valores atípicos en vivo para observar cómo cambian los cuadrados de los residuos y r².',
  },
  {
    titulo: 'Regresión lineal y ajuste por mínimos cuadrados — Chapra & Burden',
    url: 'https://math.libretexts.org/Bookshelves/Applied_Mathematics/Numerical_Methods_(Chasnov)',
    tipo: 'documento',
    fuente: 'LibreTexts',
    descripcion:
      'Deducción por derivadas parciales, cuantificación de residuos y lectura crítica de Chapra & Canale (cap. 17) y Burden & Faires (cap. 8).',
  },
  {
    titulo: 'Regresión lineal por mínimos cuadrados (Ejemplo en video)',
    url: 'https://www.youtube.com/watch?v=S0J8yZ9-Ydg',
    tipo: 'video',
    fuente: 'YouTube',
    descripcion:
      'Armado completo de la tabla de sumatorias y cálculo de a₀, a₁, r y r² con datos experimentales.',
  },
  {
    titulo: 'Videos de repaso: mínimos cuadrados y análisis de residuos',
    url: 'https://www.youtube.com/results?search_query=regresion+lineal+minimos+cuadrados+ejercicios',
    tipo: 'video',
    fuente: 'YouTube',
    descripcion:
      'Tutoriales en español para practicar ecuaciones normales y detección de patrones no lineales.',
  },
];
