# Métodos Numéricos — Portal educativo

Portal educativo de Métodos Numéricos para la Escuela Profesional de Ingeniería de Sistemas de la UNSA. Reúne teoría, ejemplos, autoevaluaciones y calculadoras interactivas para acompañar el curso.

El repositorio contiene dos piezas:

- **`simumath/`**: aplicación Angular 20 con el portal completo (módulos, buscador global, calculadoras y autoevaluaciones).
- **`portal/`**: portal estático complementario. El `index.html` de la raíz redirige allí.

## Módulos

| Módulo | Tema | Contenido principal |
| --- | --- | --- |
| Módulo 0 | Errores numéricos | Cifras significativas, error absoluto/relativo, series de Taylor y propagación de errores |
| Módulo 1 | Ecuaciones no lineales | Bisección, regla falsa, Newton-Raphson, secante, punto fijo y fórmula de Cardano |
| Módulo 2 | Sistemas de ecuaciones lineales | Eliminación gaussiana, factorización LU, Jacobi y Gauss-Seidel |
| Módulo 3 | Interpolación y ajuste | Lagrange, Lagrange mejorado y mínimos cuadrados |
| Módulo 4 | Integración numérica | Regla del trapecio compuesta y regla de Simpson 1/3 compuesta |
| Módulo 5 | Ecuaciones diferenciales ordinarias | Euler explícito y Runge-Kutta de orden 4 (RK4) |

Cada método incluye su teoría, ejemplos resueltos, autoevaluación y, cuando corresponde, una calculadora con tabla de iteraciones y criterios de parada.

## Puesta en marcha

La aplicación Angular vive en `simumath/`:

```bash
cd simumath
npm install
npm start
```

El servidor de desarrollo queda disponible en `http://localhost:4200/`.

## Compilación

```bash
cd simumath
npm run build
```

El resultado se genera en `simumath/dist/simumath`. La configuración de producción usa la base `/METODOS-NUMERICOS-PROJECT/`; si el sitio se publica en otra ruta, hay que ajustar `baseHref` en `simumath/angular.json`.

## Pruebas

Las pruebas unitarias usan Karma y Jasmine:

```bash
cd simumath
npm test -- --watch=false --browsers=ChromeHeadless
```

## Estructura

```text
.
├── index.html          # Redirección al portal estático
├── portal/             # Portal estático complementario
├── LICENSE             # Apache License 2.0
└── simumath/           # Aplicación Angular
    ├── src/app/
    │   ├── components/ # Módulos 0 a 5
    │   └── shared/     # Componentes compartidos, layout, búsqueda y UI
    ├── src/styles/     # Tokens de diseño
    └── angular.json
```

## Licencia

Este proyecto se distribuye bajo la [Apache License 2.0](LICENSE).
