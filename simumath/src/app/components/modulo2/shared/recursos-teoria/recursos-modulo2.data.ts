import type { RecursoAcademico } from './recursos-teoria';

export const RECURSOS_LU: readonly RecursoAcademico[] = [
  {
    titulo: 'LU Decomposition — Wolfram MathWorld',
    url: 'https://mathworld.wolfram.com/LUDecomposition.html',
    tipo: 'web',
    fuente: 'Wolfram MathWorld',
    descripcion:
      'Definición formal de la descomposición A = L·U, convenciones de Doolittle y Crout, y costo de las sustituciones.',
  },
  {
    titulo: 'Cholesky Decomposition — Wolfram MathWorld',
    url: 'https://mathworld.wolfram.com/CholeskyDecomposition.html',
    tipo: 'web',
    fuente: 'Wolfram MathWorld',
    descripcion:
      'Factorización A = L·Lᵀ para matrices simétricas definidas positivas, fórmulas recursivas y estabilidad.',
  },
  {
    titulo: 'Factorización LU y variantes — Wikipedia (español)',
    url: 'https://es.wikipedia.org/wiki/Factorizaci%C3%B3n_LU',
    tipo: 'web',
    fuente: 'Wikipedia',
    descripcion:
      'Algoritmos de Doolittle, Crout y Cholesky, existencia y factorización PA = LU.',
  },
  {
    titulo: 'MIT 18.06 — Lecture 4: Factorization into A = LU',
    url: 'https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/resources/lecture-4-factorization-into-a-lu/',
    tipo: 'documento',
    fuente: 'MIT OpenCourseWare',
    descripcion:
      'Notas de clase de Gilbert Strang sobre matrices de eliminación, multiplicadores y permutaciones.',
  },
  {
    titulo: 'Templates for the Solution of Linear Systems (SIAM / Netlib)',
    url: 'https://netlib.org/linalg/html_templates/Templates.html',
    tipo: 'documento',
    fuente: 'Netlib · SIAM',
    descripcion:
      'Referencia técnica de algoritmos matriciales; complementa con Burden & Faires (Análisis Numérico, cap. 6) y Chapra & Canale (cap. 10).',
  },
  {
    titulo: 'Factorización LU: Doolittle, Crout y Cholesky (ejercicios en YouTube)',
    url: 'https://www.youtube.com/results?search_query=factorizacion+LU+doolittle+crout+cholesky+metodos+numericos',
    tipo: 'video',
    fuente: 'YouTube',
    descripcion:
      'Clases en español con descomposiciones 2×2 y 3×3 resueltas paso a paso.',
  },
];

export const RECURSOS_GAUSS: readonly RecursoAcademico[] = [
  {
    titulo: 'Gaussian Elimination — Wolfram MathWorld',
    url: 'https://mathworld.wolfram.com/GaussianElimination.html',
    tipo: 'web',
    fuente: 'Wolfram MathWorld',
    descripcion:
      'Formulación matricial de la eliminación gaussiana, conteo de operaciones y pivoteo parcial.',
  },
  {
    titulo: 'Eliminación de Gauss-Jordan — Wikipedia (español)',
    url: 'https://es.wikipedia.org/wiki/Eliminaci%C3%B3n_de_Gauss-Jordan',
    tipo: 'web',
    fuente: 'Wikipedia',
    descripcion:
      'Operaciones elementales de fila, triangularización y sustitución hacia atrás en sistemas lineales.',
  },
  {
    titulo: 'MIT 18.06 Linear Algebra — Elimination with Matrices',
    url: 'https://ocw.mit.edu/courses/18-06-linear-algebra-spring-2010/',
    tipo: 'documento',
    fuente: 'MIT OpenCourseWare',
    descripcion:
      'Material de cátedra y apuntes descargables sobre eliminación matricial y condicionamiento.',
  },
  {
    titulo: 'Eliminación gaussiana con pivoteo parcial paso a paso',
    url: 'https://www.youtube.com/results?search_query=eliminacion+gaussiana+pivoteo+parcial+metodos+numericos',
    tipo: 'video',
    fuente: 'YouTube',
    descripcion:
      'Videotutoriales con matriz aumentada, intercambio de filas y verificación del residuo.',
  },
];

export const RECURSOS_JACOBI: readonly RecursoAcademico[] = [
  {
    titulo: 'Jacobi Method — Wolfram MathWorld',
    url: 'https://mathworld.wolfram.com/JacobiMethod.html',
    tipo: 'web',
    fuente: 'Wolfram MathWorld',
    descripcion:
      'Descomposición matricial A = D + R, matriz de iteración y condición de dominancia diagonal.',
  },
  {
    titulo: 'Templates for the Solution of Linear Systems — Jacobi Method',
    url: 'https://netlib.org/linalg/html_templates/node12.html',
    tipo: 'documento',
    fuente: 'Netlib · SIAM',
    descripcion:
      'Pseudocódigo estándar, actualización simultánea e interpretación algorítmica (cap. 2.2).',
  },
  {
    titulo: 'Stopping Criteria for Iterative Methods',
    url: 'https://netlib.org/linalg/html_templates/node83.html',
    tipo: 'documento',
    fuente: 'Netlib · SIAM',
    descripcion:
      'Análisis del residuo relativo, cambio entre iteraciones y criterios de parada.',
  },
  {
    titulo: 'Método iterativo de Jacobi (teoría y ejemplos en YouTube)',
    url: 'https://www.youtube.com/results?search_query=metodo+de+jacobi+sistemas+lineales+metodos+numericos',
    tipo: 'video',
    fuente: 'YouTube',
    descripcion:
      'Ejercicios resueltos tabla por tabla y análisis de convergencia.',
  },
];

export const RECURSOS_GAUSS_SEIDEL: readonly RecursoAcademico[] = [
  {
    titulo: 'Gauss-Seidel Method — Wolfram MathWorld',
    url: 'https://mathworld.wolfram.com/Gauss-SeidelMethod.html',
    tipo: 'web',
    fuente: 'Wolfram MathWorld',
    descripcion:
      'Actualización sucesiva, radio espectral y convergencia en matrices simétricas definidas positivas.',
  },
  {
    titulo: 'Templates for the Solution of Linear Systems — Gauss-Seidel Method',
    url: 'https://netlib.org/linalg/html_templates/node14.html',
    tipo: 'documento',
    fuente: 'Netlib · SIAM',
    descripcion:
      'Especificación formal de barrida secuencial y comparación de convergencia frente a Jacobi.',
  },
  {
    titulo: 'Stopping Criteria for Iterative Methods',
    url: 'https://netlib.org/linalg/html_templates/node83.html',
    tipo: 'documento',
    fuente: 'Netlib · SIAM',
    descripcion:
      'Evaluación del doble criterio con cambio escalado y residuo relativo.',
  },
  {
    titulo: 'Método de Gauss-Seidel y convergencia paso a paso',
    url: 'https://www.youtube.com/results?search_query=metodo+de+gauss+seidel+metodos+numericos+ejemplos',
    tipo: 'video',
    fuente: 'YouTube',
    descripcion:
      'Comparación práctica con Jacobi y verificación de dominancia diagonal.',
  },
];
