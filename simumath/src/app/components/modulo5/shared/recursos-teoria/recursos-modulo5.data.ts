import type { RecursoAcademico } from './recursos-teoria';

export const RECURSOS_EULER: readonly RecursoAcademico[] = [
  {
    titulo: 'Euler Forward Method — Wolfram MathWorld',
    url: 'https://mathworld.wolfram.com/EulerForwardMethod.html',
    tipo: 'web',
    fuente: 'Wolfram MathWorld',
    descripcion:
      'Fórmula explícita, análisis del error local O(h²) y global O(h), y condición de estabilidad.',
  },
  {
    titulo: 'Método de Euler — Wikipedia (español)',
    url: 'https://es.wikipedia.org/wiki/M%C3%A9todo_de_Euler',
    tipo: 'web',
    fuente: 'Wikipedia',
    descripcion:
      'Interpretación geométrica mediante la tangente, deducción por serie de Taylor y ejemplos.',
  },
  {
    titulo: 'Paul’s Online Math Notes — Euler’s Method',
    url: 'https://tutorial.math.lamar.edu/Classes/DE/EulersMethod.aspx',
    tipo: 'documento',
    fuente: 'Lamar University',
    descripcion:
      'Apuntes universitarios con tablas paso a paso, análisis del tamaño de paso h y problemas resueltos.',
  },
  {
    titulo: 'MIT 18.03SC Differential Equations — Numerical Methods',
    url: 'https://ocw.mit.edu/courses/18-03sc-differential-equations-fall-2011/',
    tipo: 'documento',
    fuente: 'MIT OpenCourseWare',
    descripcion:
      'Material de cátedra sobre PVI numéricos; complementa con Burden & Faires (Análisis Numérico, cap. 5) y Chapra & Canale (cap. 25).',
  },
  {
    titulo: 'Método de Euler para EDO (teoría y ejercicios en YouTube)',
    url: 'https://www.youtube.com/results?search_query=metodo+de+euler+ecuaciones+diferenciales+metodos+numericos',
    tipo: 'video',
    fuente: 'YouTube',
    descripcion:
      'Clases en español con ejercicios resueltos tabla por tabla y comparación frente a la solución exacta.',
  },
];

export const RECURSOS_RK4: readonly RecursoAcademico[] = [
  {
    titulo: 'Runge-Kutta Method — Wolfram MathWorld',
    url: 'https://mathworld.wolfram.com/Runge-KuttaMethod.html',
    tipo: 'web',
    fuente: 'Wolfram MathWorld',
    descripcion:
      'Definición clásica de RK4, tablero de Butcher, pesos 1-2-2-1 y error global de orden O(h⁴).',
  },
  {
    titulo: 'Método de Runge-Kutta — Wikipedia (español)',
    url: 'https://es.wikipedia.org/wiki/M%C3%A9todo_de_Runge-Kutta',
    tipo: 'web',
    fuente: 'Wikipedia',
    descripcion:
      'Deducción de las pendientes intermedias k₁..k₄ y comparación frente a Euler.',
  },
  {
    titulo: 'MIT 18.03SC Differential Equations — Runge-Kutta & PVI',
    url: 'https://ocw.mit.edu/courses/18-03sc-differential-equations-fall-2011/',
    tipo: 'documento',
    fuente: 'MIT OpenCourseWare',
    descripcion:
      'Apuntes y ejercicios de problemas de valor inicial; complementa con Burden & Faires (cap. 5.4) y Chapra & Canale (cap. 25.3).',
  },
  {
    titulo: 'Ecuación diferencial ordinaria — Marco de PVI',
    url: 'https://es.wikipedia.org/wiki/Ecuaci%C3%B3n_diferencial_ordinaria',
    tipo: 'documento',
    fuente: 'Wikipedia',
    descripcion:
      'Existencia, unicidad y estabilidad en problemas de valor inicial de primer orden.',
  },
  {
    titulo: 'Método de Runge-Kutta de orden 4 (RK4) paso a paso',
    url: 'https://www.youtube.com/results?search_query=runge+kutta+orden+4+rk4+ecuaciones+diferenciales+ejercicios',
    tipo: 'video',
    fuente: 'YouTube',
    descripcion:
      'Videotutoriales en español con cálculo completo de k₁, k₂, k₃ y k₄ y comparación de precisión.',
  },
];
