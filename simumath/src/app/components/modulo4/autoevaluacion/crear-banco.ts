import type {
  DatosModulo4,
  EjercicioModulo4,
  ExtraccionDatosM4,
  OpcionCuestionarioM4,
  PreguntaCuestionarioM4,
} from '../modelos/modulo4.model';
import {
  trapecioCompuesto,
  type ResultadoTrapecio,
} from '../tipos/newton-cotes/trapecio/trapecio.algoritmo';
import {
  simpsonCompuesto,
  type ResultadoSimpson,
} from '../tipos/newton-cotes/simpson/simpson.algoritmo';
import { FuncionEvaluable } from '../../../shared/domain/numerico/evaluador-funciones';
import { porcentaje } from '../shared/formato';

/**
 * BANCO DE AUTOEVALUACIÓN DEL MÓDULO 4 (Integración numérica).
 *
 * Conserva los 4 ejercicios base de cada método (3 numéricos y 1 de
 * aplicación) y añade 20 casos curados (9 numéricos y 11 de aplicación)
 * hasta completar 24 ejercicios (12 + 12).
 *
 * Todas las respuestas numéricas, tablas intermedias, errores y
 * distractores se calculan directamente con `trapecioCompuesto` y
 * `simpsonCompuesto` para garantizar consistencia matemática exacta.
 * Las vistas de Módulo 4 renderizan texto plano, por lo que toda la
 * notación usa Unicode limpio sin delimitadores TeX `$...$`.
 */

export type MetodoModulo4Banco = 'trapecio' | 'simpson';

type ResultadoIntegracion = ResultadoTrapecio | ResultadoSimpson;

interface CasoCurado {
  titulo: string;
  tipo: 'numerico' | 'casuistica';
  funcionTexto: string;
  intervaloTexto: string;
  valorExactoTexto?: string;
  unidad?: string;
  enunciado?: string;
  extraccion?: ExtraccionDatosM4;
  planteamiento: string;
  pista: string;
  interpretacion: string;
  algoritmo: string;
  cierre: string;
  calculo: DatosModulo4;
}

/* ------------------------------------------------------------------ */
/* Formateo y utilidades numéricas                                     */
/* ------------------------------------------------------------------ */

function fmt(valor: number, decimales = 6): string {
  if (!Number.isFinite(valor)) return '—';
  const limpio = Math.abs(valor) < 1e-12 ? 0 : valor;
  if (Number.isInteger(limpio)) return String(limpio);
  const texto = limpio.toFixed(decimales).replace(/\.?0+$/, '');
  return texto === '-0' ? '0' : texto;
}

function ejecutarMetodo(
  metodo: MetodoModulo4Banco,
  datos: DatosModulo4,
): ResultadoIntegracion {
  const compilada = FuncionEvaluable.compilar(datos.funcion);
  const entrada = {
    f: (x: number) => compilada.evaluar(x),
    a: datos.a,
    b: datos.b,
    n: datos.n,
    valorExacto: datos.valorExacto,
  };
  const r =
    metodo === 'trapecio' ? trapecioCompuesto(entrada) : simpsonCompuesto(entrada);
  if (r.mensaje || !Number.isFinite(r.integral)) {
    throw new Error(
      `Caso inválido en banco (${metodo}, "${datos.funcion}", [${datos.a}, ${datos.b}], n=${datos.n}): ${r.mensaje ?? 'integral no finita'}`,
    );
  }
  return r;
}

function ejecutarOtroMetodoSiAplica(
  metodo: MetodoModulo4Banco,
  datos: DatosModulo4,
): ResultadoIntegracion | undefined {
  if (metodo === 'trapecio') {
    if (datos.n < 2 || datos.n % 2 !== 0) return undefined;
    return ejecutarMetodo('simpson', datos);
  }
  return ejecutarMetodo('trapecio', datos);
}

/* ------------------------------------------------------------------ */
/* Construcción segura de preguntas (sin opciones duplicadas)          */
/* ------------------------------------------------------------------ */

function armarPregunta(
  id: string,
  enunciado: string,
  correctaTexto: string,
  candidatosTexto: string[],
  explicacion: string,
  rotacion = 0,
): PreguntaCuestionarioM4 {
  const usados = new Set<string>([correctaTexto]);
  const distractores: string[] = [];
  for (const cand of candidatosTexto) {
    if (!cand || usados.has(cand)) continue;
    usados.add(cand);
    distractores.push(cand);
    if (distractores.length === 3) break;
  }

  if (distractores.length < 3) {
    throw new Error(`No se pudieron generar 3 distractores únicos para "${id}".`);
  }

  const textos = [correctaTexto, ...distractores];
  const shift = ((rotacion % 4) + 4) % 4;
  const ordenados = textos.map((_, idx) => textos[(idx - shift + 4) % 4]);
  const opciones: OpcionCuestionarioM4[] = ordenados.map((texto, idx) => ({
    id: String.fromCharCode(97 + idx),
    texto,
  }));
  const correctaId = opciones.find((o) => o.texto === correctaTexto)!.id;

  return {
    id,
    tipo: 'opcion-multiple',
    enunciado,
    opciones,
    correcta: correctaId,
    explicacion,
  };
}

function preguntaNumerica(
  id: string,
  enunciado: string,
  correcto: number,
  candidatos: number[],
  explicacion: string,
  rotacion: number,
  decimales = 6,
  esError = false,
): PreguntaCuestionarioM4 {
  const correctaTexto = fmt(correcto, decimales);
  const paso = esError
    ? Math.max(0.0025, Math.abs(correcto) * 0.35)
    : Math.max(0.1, Math.abs(correcto) * 0.18);

  const respaldos = esError
    ? [
        correcto + paso,
        correcto + 2 * paso,
        correcto + 4 * paso,
        0.001,
        0.01,
        0.05,
        0.1,
      ]
    : [
        correcto + paso,
        correcto - paso,
        correcto + 2 * paso,
        correcto - 2 * paso,
        correcto + 1,
        correcto + 2,
        correcto - 1,
      ];

  const textos = [...candidatos, ...respaldos]
    .filter((v) => Number.isFinite(v) && (!esError || v >= 0))
    .map((v) => fmt(v, decimales));

  return armarPregunta(id, enunciado, correctaTexto, textos, explicacion, rotacion);
}

function patronCoeficientes(metodo: MetodoModulo4Banco, n: number): string {
  return Array.from({ length: n + 1 }, (_, i) => {
    if (i === 0 || i === n) return '1';
    if (metodo === 'trapecio') return '2';
    return i % 2 === 1 ? '4' : '2';
  }).join('-');
}

function generarPreguntasBanco(
  metodo: MetodoModulo4Banco,
  datos: DatosModulo4,
  r: ResultadoIntegracion,
  r2n: ResultadoIntegracion,
  indiceEjercicio: number,
): PreguntaCuestionarioM4[] {
  const rOtro = ejecutarOtroMetodoSiAplica(metodo, datos);
  const n = r.n;
  const h = r.h;
  const x1 = Number(r.filas[1].xi);
  const usarExtremoB = indiceEjercicio % 2 === 1;
  const xExt = usarExtremoB ? datos.b : datos.a;
  const fxExt = Number(r.filas[usarExtremoB ? n : 0].fxi);
  const subExt = usarExtremoB ? 'ₙ' : '₀';
  const patron = patronCoeficientes(metodo, n);
  const sumaSinPesos = r.filas
    .slice(0, n + 1)
    .reduce((acc, fila) => acc + Number(fila.fxi), 0);
  const factorNombre = metodo === 'trapecio' ? 'h/2' : 'h/3';
  const factorValor = metodo === 'trapecio' ? h / 2 : h / 3;

  const qH = preguntaNumerica(
    'b-h',
    `En este problema sobre [${fmt(datos.a)}, ${fmt(datos.b)}] con n = ${n}, ¿cuánto vale el ancho h de cada subintervalo?`,
    h,
    [
      (datos.b - datos.a) / (n + 1),
      (datos.b - datos.a) / (2 * n),
      (datos.b - datos.a) / Math.max(1, n - 1),
      h * 2,
    ],
    `El ancho se calcula como h = (b − a) / n = (${fmt(datos.b)} − ${fmt(datos.a)}) / ${n} = ${fmt(h)}.`,
    indiceEjercicio,
  );

  const qNodos = armarPregunta(
    'b-nodos',
    `Al dividir [${fmt(datos.a)}, ${fmt(datos.b)}] en n = ${n} subintervalos, ¿cuántos nodos xᵢ en total se evalúan en la tabla?`,
    `${n + 1} nodos`,
    [`${n} nodos`, `${Math.max(1, n - 1)} nodos`, `${2 * n} nodos`, `${n + 2} nodos`],
    `Con n = ${n} subintervalos hay n + 1 = ${n + 1} nodos desde x₀ = ${fmt(datos.a)} hasta xₙ = ${fmt(datos.b)}.`,
    indiceEjercicio + 1,
  );

  const qX1 = preguntaNumerica(
    'b-x1',
    `¿Cuál es el valor del nodo x₁ = a + h en esta partición?`,
    x1,
    [datos.a, datos.a + 2 * h, datos.b - h, (datos.a + datos.b) / 2],
    `Partiendo de x₀ = ${fmt(datos.a)} con paso h = ${fmt(h)}, resulta x₁ = ${fmt(datos.a)} + ${fmt(h)} = ${fmt(x1)}.`,
    indiceEjercicio + 2,
  );

  const qExtremo = preguntaNumerica(
    'b-extremo',
    `¿Cuánto vale la función en el extremo x${subExt} = ${fmt(xExt)}?`,
    fxExt,
    [
      Number(r.filas[usarExtremoB ? 0 : n].fxi),
      Number(r.filas[1].fxi),
      fxExt + 1,
      fxExt - 1,
      2 * fxExt,
    ],
    `Al evaluar f(x) = ${datos.funcion} en x${subExt} = ${fmt(xExt)} se obtiene f(${fmt(xExt)}) = ${fmt(fxExt)}.`,
    indiceEjercicio + 3,
  );

  const distractoresPatron =
    metodo === 'trapecio'
      ? [
          patronCoeficientes('simpson', n),
          Array.from({ length: n + 1 }, () => '2').join('-'),
          Array.from({ length: n + 1 }, (_, i) => (i === 0 || i === n ? '2' : '1')).join('-'),
          Array.from({ length: n + 1 }, (_, i) => (i === 0 || i === n ? '1' : '4')).join('-'),
          Array.from({ length: n + 1 }, (_, i) => (i === 0 || i === n ? '1' : '3')).join('-'),
        ]
      : [
          patronCoeficientes('trapecio', n),
          Array.from({ length: n + 1 }, (_, i) =>
            i === 0 || i === n ? '1' : i % 2 === 1 ? '2' : '4',
          ).join('-'),
          Array.from({ length: n + 1 }, (_, i) => (i === 0 || i === n ? '1' : '4')).join('-'),
          Array.from({ length: n + 1 }, (_, i) =>
            i === 0 || i === n ? '2' : i % 2 === 1 ? '4' : '2',
          ).join('-'),
          Array.from({ length: n + 1 }, (_, i) => (i === 0 || i === n ? '1' : '3')).join('-'),
        ];

  const qPatron = armarPregunta(
    'b-patron',
    `¿Cuál es la secuencia exacta de coeficientes que multiplica a f(x₀), …, f(xₙ) para n = ${n}?`,
    patron,
    distractoresPatron,
    metodo === 'trapecio'
      ? `La regla del trapecio compuesta asigna peso 1 a los extremos y 2 a cada nodo interior: ${patron}.`
      : `Simpson 1/3 compuesto asigna peso 1 a los extremos, 4 a los nodos impares y 2 a los pares interiores: ${patron}.`,
    indiceEjercicio,
  );

  const qSuma = preguntaNumerica(
    'b-suma',
    `¿Cuánto vale la suma ponderada Σ (coeficiente · f(xᵢ)) antes de multiplicar por ${factorNombre}?`,
    r.suma,
    [sumaSinPesos, r.integral, rOtro?.suma ?? r.suma * 1.25, r.suma * 0.5, r.suma * 2],
    `Sumando cada f(xᵢ) por su peso correspondiente se obtiene Σ = ${fmt(r.suma)}.`,
    indiceEjercicio + 1,
  );

  const opcionesFactor =
    metodo === 'trapecio'
      ? {
          correcta: `h/2 = ${fmt(h / 2)}`,
          distractores: [
            `h/3 = ${fmt(h / 3)}`,
            `h = ${fmt(h)}`,
            `2h/3 = ${fmt((2 * h) / 3)}`,
          ],
        }
      : {
          correcta: `h/3 = ${fmt(h / 3)}`,
          distractores: [
            `h/2 = ${fmt(h / 2)}`,
            `h = ${fmt(h)}`,
            `2h/3 = ${fmt((2 * h) / 3)}`,
          ],
        };

  const qFactor = armarPregunta(
    'b-factor',
    `¿Por qué factor externo se multiplica la suma ponderada Σ = ${fmt(r.suma)} para obtener I?`,
    opcionesFactor.correcta,
    opcionesFactor.distractores,
    `Con h = ${fmt(h)}, este método multiplica la suma ponderada por ${factorNombre} = ${fmt(factorValor)}.`,
    indiceEjercicio + 2,
  );

  const qIntegral = preguntaNumerica(
    'b-integral',
    `¿Cuál es la aproximación de la integral I con n = ${n}?`,
    r.integral,
    [r.suma, h * r.suma, rOtro?.integral ?? r.integral + h, r.integral * 0.5, r.integral + h],
    `Multiplicando la suma ponderada ${fmt(r.suma)} por ${factorNombre} = ${fmt(factorValor)} resulta I ≈ ${fmt(r.integral)}.`,
    indiceEjercicio + 3,
  );

  const qOrden = armarPregunta(
    'b-orden',
    `Para una función suave en este intervalo, al duplicar de n = ${n} a n = ${2 * n}, ¿cómo cambia teóricamente la cota del error?`,
    metodo === 'trapecio'
      ? 'Se reduce aproximadamente a la cuarta parte (orden O(h²)).'
      : 'Se reduce aproximadamente a la dieciseisava parte (orden O(h⁴)).',
    metodo === 'trapecio'
      ? [
          'Se reduce aproximadamente a la dieciseisava parte (orden O(h⁴)).',
          'Se reduce exactamente a la mitad (orden O(h)).',
          'No cambia porque los extremos a y b son fijos.',
        ]
      : [
          'Se reduce aproximadamente a la cuarta parte (orden O(h²)).',
          'Se reduce exactamente a la mitad (orden O(h)).',
          'No cambia porque cada parábola cubre dos tramos.',
        ],
    metodo === 'trapecio'
      ? 'El trapecio compuesto tiene error global O(h²): al partir h a la mitad, (1/2)² = 1/4.'
      : 'Simpson 1/3 compuesto tiene error global O(h⁴): al partir h a la mitad, (1/2)⁴ = 1/16.',
    indiceEjercicio,
  );

  const qGrado = armarPregunta(
    'b-grado',
    `¿Hasta qué grado de polinomios integra de manera exacta la regla ${metodo === 'trapecio' ? 'del trapecio compuesta' : 'de Simpson 1/3 compuesta'}?`,
    metodo === 'trapecio'
      ? 'Polinomios de grado ≤ 1 (constantes y lineales).'
      : 'Polinomios de grado ≤ 3 (hasta funciones cúbicas).',
    metodo === 'trapecio'
      ? [
          'Polinomios de grado ≤ 3 (hasta cúbicas).',
          'Polinomios de grado ≤ 2 (hasta cuadráticas).',
          'Solo funciones constantes de grado 0.',
        ]
      : [
          'Polinomios de grado ≤ 1 (solo lineales).',
          'Polinomios de grado ≤ 2 (únicamente hasta cuadráticas).',
          'Polinomios de grado ≤ 5 (hasta quínticas).',
        ],
    metodo === 'trapecio'
      ? 'Al unir nodos consecutivos mediante rectas, solo reproduce exactamente funciones lineales (grado ≤ 1).'
      : 'Por cancelación simétrica del término cúbico en cada bloque parabólico, Simpson 1/3 es exacta hasta grado ≤ 3.',
    indiceEjercicio + 1,
  );

  const qParidad = armarPregunta(
    'b-paridad',
    `¿Qué condición sobre n y qué construcción geométrica caracterizan a la regla ${metodo === 'trapecio' ? 'del trapecio compuesta' : 'de Simpson 1/3 compuesta'}?`,
    metodo === 'trapecio'
      ? 'Acepta cualquier entero n ≥ 1 y une pares de nodos consecutivos con rectas.'
      : 'Exige n par ≥ 2 y ajusta una parábola por cada dos subintervalos consecutivos.',
    metodo === 'trapecio'
      ? [
          'Exige n par ≥ 2 porque cada bloque usa tres nodos y una parábola.',
          'Exige n múltiplo de 3 para ajustar curvas cúbicas en cada tramo.',
          'Usa rectángulos de altura fija igual al extremo izquierdo.',
        ]
      : [
          'Acepta cualquier entero n ≥ 1 y une pares de nodos consecutivos con rectas.',
          'Exige n impar para que exista un único nodo central.',
          'Exige n múltiplo de 3 porque ajusta un polinomio cúbico por tramo.',
        ],
    metodo === 'trapecio'
      ? 'Cada subintervalo aporta un trapecio independiente, por eso sirve cualquier n entero ≥ 1.'
      : 'Cada parábola requiere tres nodos (dos subintervalos), de modo que n debe ser par y ≥ 2.',
    indiceEjercicio + 2,
  );

  const qError =
    r.errorAbs !== undefined && datos.valorExacto !== undefined
      ? preguntaNumerica(
          'b-error',
          `Si el valor exacto es ${fmt(datos.valorExacto)}, ¿cuál es el error absoluto |I − I_exacto| con n = ${n}?`,
          r.errorAbs,
          [
            r.errorAbs * 4,
            r.errorAbs * 0.25,
            r.errorAbs * 2,
            Math.abs(r.integral - r2n.integral),
          ],
          r.errorAbs < 1e-10
            ? `|${fmt(r.integral)} − ${fmt(datos.valorExacto)}| = 0: no hay error de truncamiento para este integrando.`
            : `El error absoluto es |${fmt(r.integral)} − ${fmt(datos.valorExacto)}| = ${fmt(r.errorAbs)} (${porcentaje(r.errorRel ?? 0)}).`,
          indiceEjercicio + 3,
          6,
          true,
        )
      : preguntaNumerica(
          'b-error',
          `Al duplicar de n = ${n} a n = ${2 * n}, ¿cuál es la diferencia |I_${2 * n} − I_${n}| entre ambas aproximaciones?`,
          Math.abs(r2n.integral - r.integral),
          [
            Math.abs(r2n.integral - r.integral) * 4,
            Math.abs(r2n.integral - r.integral) * 0.25,
            r.h,
            r2n.integral,
          ],
          `Con n = ${2 * n} se obtiene I_${2 * n} ≈ ${fmt(r2n.integral)}, por lo que |I_${2 * n} − I_${n}| = ${fmt(Math.abs(r2n.integral - r.integral))}.`,
          indiceEjercicio + 3,
          6,
          true,
        );

  return [
    qH,
    qNodos,
    qX1,
    qExtremo,
    qPatron,
    qSuma,
    qFactor,
    qIntegral,
    qOrden,
    qGrado,
    qParidad,
    qError,
  ];
}

/* ------------------------------------------------------------------ */
/* Construcción de ejercicios nuevos desde casos curados               */
/* ------------------------------------------------------------------ */

function construirEjercicioCurado(
  metodo: MetodoModulo4Banco,
  caso: CasoCurado,
  indice: number,
): EjercicioModulo4 {
  const prefijo = metodo === 'trapecio' ? 'tr' : 'si';
  const id = `${prefijo}-banco-${indice}`;
  const datos = caso.calculo;

  const r = ejecutarMetodo(metodo, datos);
  const r2n = ejecutarMetodo(metodo, { ...datos, n: datos.n * 2 });
  const patron = patronCoeficientes(metodo, datos.n);
  const factorTexto = metodo === 'trapecio' ? 'h/2' : 'h/3';
  const factorDiv = metodo === 'trapecio' ? 2 : 3;

  const nodosLista = r.filas.slice(0, datos.n + 1).map((f) => fmt(Number(f.xi)));
  const evalLista = r.filas.slice(0, datos.n + 1).map((f) => fmt(Number(f.fxi)));
  const nodosTexto =
    nodosLista.length <= 7
      ? nodosLista.join('; ')
      : `${nodosLista.slice(0, 3).join('; ')}; …; ${nodosLista[nodosLista.length - 1]}`;
  const evalTexto =
    evalLista.length <= 7
      ? evalLista.join('; ')
      : `${evalLista.slice(0, 3).join('; ')}; …; ${evalLista[evalLista.length - 1]}`;

  const tieneExacto = datos.valorExacto !== undefined && r.errorAbs !== undefined;
  const unidad = caso.unidad ? ` ${caso.unidad}` : '';
  const pasos: string[] = [
    `h = (${fmt(datos.b)} − ${fmt(datos.a)}) / ${datos.n} = ${fmt(r.h)}. Nodos (${datos.n + 1}): ${nodosTexto}.`,
    `f evaluada: ${evalTexto}.`,
    `Suma ponderada (${patron}): Σ = ${fmt(r.suma)}.`,
    `Integral: I ≈ (${fmt(r.h)}/${factorDiv}) · ${fmt(r.suma)} = ${fmt(r.integral)}${unidad}.` +
      (tieneExacto
        ? ` Exacto: ${fmt(datos.valorExacto!)}${unidad}. Error absoluto: ${fmt(r.errorAbs!)} (${porcentaje(r.errorRel ?? 0)}).`
        : ''),
  ];

  const ordenTexto = metodo === 'trapecio' ? 'h²' : 'h⁴';
  const exactoCero = tieneExacto && r.errorAbs! < 1e-10;
  const criterio = tieneExacto
    ? exactoCero
      ? `El error absoluto es 0: ${metodo === 'trapecio' ? 'una función lineal (grado ≤ 1)' : 'un polinomio de grado ≤ 3'} se integra de forma exacta sin depender del tamaño de h.`
      : `El valor exacto es ${fmt(datos.valorExacto!)}${unidad}. Con n = ${datos.n} el error es ${fmt(r.errorAbs!)} (${porcentaje(r.errorRel ?? 0)}). Al duplicar a n = ${2 * datos.n}, pasa a ${fmt(r2n.integral)} con error ${fmt(r2n.errorAbs!)} (${porcentaje(r2n.errorRel ?? 0)}), acorde al orden ${ordenTexto}.`
    : `Con n = ${datos.n} da ${fmt(r.integral)}${unidad} y con n = ${2 * datos.n} da ${fmt(r2n.integral)}${unidad} (orden ${ordenTexto}).`;

  const conclusion = tieneExacto
    ? `La aproximación es ${fmt(r.integral)}${unidad}, frente a ${fmt(datos.valorExacto!)}${unidad} exactos (error absoluto ${fmt(r.errorAbs!)}, ${porcentaje(r.errorRel ?? 0)}). ${caso.cierre}`
    : `La integral aproximada es ${fmt(r.integral)}${unidad} con ${factorTexto} · Σ. ${caso.cierre}`;

  const parametros: { etiqueta: string; valor: string }[] = [
    { etiqueta: 'f(x)', valor: caso.funcionTexto },
    { etiqueta: 'Intervalo', valor: caso.intervaloTexto },
    {
      etiqueta: 'Subintervalos',
      valor: metodo === 'simpson' ? `n = ${datos.n} (par)` : `n = ${datos.n}`,
    },
  ];
  if (caso.valorExactoTexto) {
    parametros.push({ etiqueta: 'Valor exacto', valor: caso.valorExactoTexto });
  }

  return {
    id,
    titulo: caso.titulo,
    tipo: caso.tipo,
    enunciado: caso.enunciado,
    extraccion: caso.extraccion,
    planteamiento: caso.planteamiento,
    parametros,
    pista: caso.pista,
    interpretacion: caso.interpretacion,
    pasos,
    algoritmo: caso.algoritmo,
    criterio,
    conclusion,
    calculo: { ...datos },
    cuestionario: generarPreguntasBanco(metodo, datos, r, r2n, indice),
  };
}

/* ------------------------------------------------------------------ */
/* 20 casos curados para Trapecio (9 numéricos + 11 casuísticas)       */
/* ------------------------------------------------------------------ */

const CASOS_TRAPECIO: CasoCurado[] = [
  // ── 9 numéricos ──────────────────────────────────────────────────
  {
    titulo: 'Cúbica en [0, 2] con cuatro trapecios',
    tipo: 'numerico',
    funcionTexto: 'x³',
    intervaloTexto: '[0, 2]',
    valorExactoTexto: '4',
    planteamiento: 'Aproximar ∫₀² x³ dx con n = 4 y comparar con el valor exacto 4.',
    pista: 'h = 0.5 y nodos 0; 0.5; 1; 1.5; 2. Como x³ es convexa en [0, 2], el trapecio sobreestima.',
    interpretacion: 'La curva crece con concavidad hacia arriba en todo [0, 2], así que las rectas quedan por encima.',
    algoritmo: 'Cuatro trapecios con coeficientes 1-2-2-2-1 y factor h/2.',
    cierre: 'Al duplicar n, el error se reduce aproximadamente a la cuarta parte por el orden h².',
    calculo: { funcion: 'x^3', a: 0, b: 2, n: 4, valorExacto: 4, etiqueta: 'x³ en [0, 2]' },
  },
  {
    titulo: 'Coseno en [0, π/2] con n impar',
    tipo: 'numerico',
    funcionTexto: 'cos(x)',
    intervaloTexto: '[0, π/2]',
    valorExactoTexto: '1',
    planteamiento: 'Aproximar ∫ de 0 a π/2 de cos(x) dx con n = 3 y comparar con 1.',
    pista: 'El trapecio acepta n = 3 impar. En [0, π/2] el coseno es cóncavo: el resultado será menor que 1.',
    interpretacion: 'Entre 0 y π/2, cos(x) decrece de 1 a 0 con curvatura negativa; las cuerdas quedan debajo.',
    algoritmo: 'Tres trapecios (n = 3) de ancho π/6 con coeficientes 1-2-2-1.',
    cierre: 'La subestimación refleja la concavidad de cos(x) en el primer cuadrante.',
    calculo: { funcion: 'cos(x)', a: 0, b: Math.PI / 2, n: 3, valorExacto: 1, etiqueta: 'cos(x) en [0, π/2]' },
  },
  {
    titulo: 'Raíz cuadrada en [1, 4] con tres trapecios',
    tipo: 'numerico',
    funcionTexto: 'sqrt(x)',
    intervaloTexto: '[1, 4]',
    valorExactoTexto: '14/3 ≈ 4.666667',
    planteamiento: 'Aproximar ∫₁⁴ √x dx con n = 3 y comparar con 14/3.',
    pista: 'Con n = 3 en [1, 4], h = 1 y los nodos enteros son 1, 2, 3 y 4.',
    interpretacion: 'La función √x es cóncava hacia abajo, por lo que los trapecios subestiman la integral.',
    algoritmo: 'Tres trapecios de ancho h = 1 con coeficientes 1-2-2-1.',
    cierre: 'Aumentar n corrige la curvatura cerca de x = 1 donde la pendiente cambia más rápido.',
    calculo: { funcion: 'sqrt(x)', a: 1, b: 4, n: 3, valorExacto: 14 / 3, etiqueta: '√x en [1, 4]' },
  },
  {
    titulo: 'Exponencial decreciente en [0, 2]',
    tipo: 'numerico',
    funcionTexto: 'e^(−x) (exp(-x))',
    intervaloTexto: '[0, 2]',
    valorExactoTexto: '1 − e^(−2) ≈ 0.864665',
    planteamiento: 'Aproximar ∫₀² e^(−x) dx con n = 4 y comparar con 1 − e^(−2).',
    pista: 'h = 0.5. Aunque e^(−x) decrece, su segunda derivada es positiva (convexa).',
    interpretacion: 'Una función decreciente y convexa deja los trapecios por encima de la curva.',
    algoritmo: 'Cuatro trapecios con coeficientes 1-2-2-2-1.',
    cierre: 'El exceso respecto al valor exacto confirma que la curvatura es convexa.',
    calculo: { funcion: 'exp(-x)', a: 0, b: 2, n: 4, valorExacto: 1 - Math.exp(-2), etiqueta: 'exp(−x) en [0, 2]' },
  },
  {
    titulo: 'Aproximación de π/4 con 1/(1 + x²) y n = 5',
    tipo: 'numerico',
    funcionTexto: '1/(1 + x²)',
    intervaloTexto: '[0, 1]',
    valorExactoTexto: 'π/4 ≈ 0.785398',
    planteamiento: 'Aproximar ∫₀¹ 1/(1 + x²) dx con n = 5 y comparar con π/4.',
    pista: 'h = 0.2. Los nodos son 0; 0.2; 0.4; 0.6; 0.8; 1.',
    interpretacion: 'La curva cambia de concavidad en x = 1/√3 ≈ 0.577, produciendo cancelación parcial del error.',
    algoritmo: 'Cinco trapecios con coeficientes 1-2-2-2-2-1.',
    cierre: 'El cambio de inflexión dentro del intervalo hace que el error sea menor de lo esperado.',
    calculo: { funcion: '1/(1 + x^2)', a: 0, b: 1, n: 5, valorExacto: Math.PI / 4, etiqueta: '1/(1+x²) en [0, 1]' },
  },
  {
    titulo: 'Logaritmo natural en [1, 3]',
    tipo: 'numerico',
    funcionTexto: 'ln(x)',
    intervaloTexto: '[1, 3]',
    valorExactoTexto: '3·ln(3) − 2 ≈ 1.295837',
    planteamiento: 'Aproximar ∫₁³ ln(x) dx con n = 4 y comparar con 3·ln(3) − 2.',
    pista: 'h = 0.5 y f(1) = 0. Como ln(x) es cóncava, la aproximación queda debajo del exacto.',
    interpretacion: 'El logaritmo crece cada vez más lento; cada cuerda secante queda por debajo.',
    algoritmo: 'Cuatro trapecios con coeficientes 1-2-2-2-1.',
    cierre: 'Para reducir el error debajo de 0.5 % basta con duplicar n a 8.',
    calculo: { funcion: 'ln(x)', a: 1, b: 3, n: 4, valorExacto: 3 * Math.log(3) - 2, etiqueta: 'ln(x) en [1, 3]' },
  },
  {
    titulo: 'Polinomio cuadrático en [0, 3] con seis trapecios',
    tipo: 'numerico',
    funcionTexto: '3x² − 2x + 1',
    intervaloTexto: '[0, 3]',
    valorExactoTexto: '21',
    planteamiento: 'Aproximar ∫₀³ (3x² − 2x + 1) dx con n = 6 y comparar con 21.',
    pista: 'h = 0.5. La segunda derivada es constante positiva (f″ = 6): siempre sobreestima.',
    interpretacion: 'Como la parábola abre hacia arriba, cada trapecio agrega un pequeño exceso positivo.',
    algoritmo: 'Seis trapecios de ancho 0.5 con coeficientes 1-2-2-2-2-2-1.',
    cierre: 'La diferencia observada coincide con la fórmula teórica −(b−a)·h²·f″/12.',
    calculo: { funcion: '3*x^2 - 2*x + 1', a: 0, b: 3, n: 6, valorExacto: 21, etiqueta: '3x²−2x+1 en [0, 3]' },
  },
  {
    titulo: 'Función lineal exacta en [1, 5] con n = 3',
    tipo: 'numerico',
    funcionTexto: '2x + 3',
    intervaloTexto: '[1, 5]',
    valorExactoTexto: '36',
    planteamiento: 'Aproximar ∫₁⁵ (2x + 3) dx con n = 3 y verificar el error.',
    pista: 'La regla del trapecio une puntos con rectas: si f ya es una recta, el error debe ser cero.',
    interpretacion: 'Cada segmento recto coincide exactamente con la gráfica de f(x) = 2x + 3.',
    algoritmo: 'Tres trapecios de ancho 4/3 con coeficientes 1-2-2-1.',
    cierre: 'Comprueba que el grado de exactitud del trapecio es al menos 1, incluso con n impar.',
    calculo: { funcion: '2*x + 3', a: 1, b: 5, n: 3, valorExacto: 36, etiqueta: '2x+3 en [1, 5]' },
  },
  {
    titulo: 'Seno de frecuencia doble en [0, π/2]',
    tipo: 'numerico',
    funcionTexto: 'sin(2x)',
    intervaloTexto: '[0, π/2]',
    valorExactoTexto: '1',
    planteamiento: 'Aproximar ∫ de 0 a π/2 de sin(2x) dx con n = 6 y comparar con 1.',
    pista: 'h = π/12. Ambos extremos valen 0 y la curva es cóncava en todo el tramo.',
    interpretacion: 'El arco completo de sin(2x) en [0, π/2] queda por encima de los segmentos rectos.',
    algoritmo: 'Seis trapecios con coeficientes 1-2-2-2-2-2-1.',
    cierre: 'Con 6 trozos en un arco suave, el error ya cae por debajo del 2.5 %.',
    calculo: { funcion: 'sin(2*x)', a: 0, b: Math.PI / 2, n: 6, valorExacto: 1, etiqueta: 'sin(2x) en [0, π/2]' },
  },

  // ── 11 casuísticas ───────────────────────────────────────────────
  {
    titulo: 'Distancia recorrida con aceleración constante',
    tipo: 'casuistica',
    funcionTexto: '4t + 2',
    intervaloTexto: '[0, 5] s',
    valorExactoTexto: '60 m',
    unidad: 'm',
    enunciado: 'Un móvil parte con v(t) = 4t + 2 (m/s) durante 5 segundos. Estima la distancia recorrida con n = 5 trapecios.',
    extraccion: {
      busqueda: 'Se busca el desplazamiento total integrando la velocidad respecto al tiempo.',
      datos: [
        { simbolo: 'v(t)', valor: '4t + 2 m/s', queEs: 'Velocidad instantánea del móvil.' },
        { simbolo: 't', valor: 'de 0 a 5 s', queEs: 'Intervalo de movimiento.' },
        { simbolo: 'd', valor: '∫₀⁵ v(t) dt', queEs: 'Distancia recorrida en metros.' },
      ],
      formulacion: 'Al ser v(t) lineal, los trapecios reproducen exactamente el área bajo la recta.',
    },
    planteamiento: 'Estimar d = ∫₀⁵ (4t + 2) dt con n = 5 y comparar con 60 m.',
    pista: 'h = 1 s. Como la velocidad varía linealmente, el trapecio no comete error.',
    interpretacion: 'El área bajo la gráfica velocidad-tiempo representa la distancia recorrida.',
    algoritmo: 'Cinco trapecios de ancho 1 s con coeficientes 1-2-2-2-2-1.',
    cierre: 'Para aceleración constante, el trapecio entrega la distancia exacta con cualquier n.',
    calculo: { funcion: '4*x + 2', a: 0, b: 5, n: 5, valorExacto: 60, etiqueta: 'Distancia con v(t)=4t+2' },
  },
  {
    titulo: 'Consumo eléctrico diurno de una planta',
    tipo: 'casuistica',
    funcionTexto: '10 + 4·sin(πt/6)',
    intervaloTexto: '[0, 6] h',
    valorExactoTexto: '60 + 48/π ≈ 75.278875 kWh',
    unidad: 'kWh',
    enunciado: 'La demanda de potencia de un taller sigue P(t) = 10 + 4·sin(πt/6) kW durante 6 horas. Estima la energía consumida con n = 6.',
    extraccion: {
      busqueda: 'Se busca la energía total consumida integrando la potencia en el tiempo.',
      datos: [
        { simbolo: 'P(t)', valor: '10 + 4·sin(πt/6) kW', queEs: 'Potencia eléctrica instantánea.' },
        { simbolo: 't', valor: 'de 0 a 6 h', queEs: 'Turno de operación.' },
        { simbolo: 'E', valor: '∫₀⁶ P(t) dt', queEs: 'Energía total en kWh.' },
      ],
      formulacion: 'La integral de la potencia respecto a las horas da la energía facturable en kWh.',
    },
    planteamiento: 'Aproximar E = ∫₀⁶ (10 + 4·sin(πt/6)) dt con n = 6.',
    pista: 'h = 1 h. La parte sinusoidal es cóncava en [0, 6], así que el trapecio subestima levemente.',
    interpretacion: 'La potencia parte en 10 kW, alcanza un pico de 14 kW a las 3 h y vuelve a 10 kW.',
    algoritmo: 'Seis trapecios horarios con coeficientes 1-2-2-2-2-2-1.',
    cierre: 'La precisión con mediciones cada hora ya es suficiente para estimación energética preliminar.',
    calculo: {
      funcion: '10 + 4*sin(pi*x/6)',
      a: 0,
      b: 6,
      n: 6,
      valorExacto: 60 + 48 / Math.PI,
      etiqueta: 'Consumo energético P(t)',
    },
  },
  {
    titulo: 'Trabajo de un resorte no lineal',
    tipo: 'casuistica',
    funcionTexto: '50x + 12x²',
    intervaloTexto: '[0, 1] m',
    valorExactoTexto: '29 J',
    unidad: 'J',
    enunciado: 'Un amortiguador ejerce fuerza F(x) = 50x + 12x² N al comprimirse de 0 a 1 m. Calcula el trabajo con n = 5.',
    extraccion: {
      busqueda: 'Se busca el trabajo mecánico realizado al comprimir el amortiguador.',
      datos: [
        { simbolo: 'F(x)', valor: '50x + 12x² N', queEs: 'Fuerza elástica no lineal.' },
        { simbolo: 'x', valor: 'de 0 a 1 m', queEs: 'Compresión del resorte.' },
        { simbolo: 'W', valor: '∫₀¹ F(x) dx', queEs: 'Trabajo acumulado en joules.' },
      ],
      formulacion: 'El término cuadrático vuelve convexa la curva fuerza-deformación.',
    },
    planteamiento: 'Aproximar W = ∫₀¹ (50x + 12x²) dx con n = 5 y comparar con 29 J.',
    pista: 'h = 0.2 m. La componente 12x² es convexa, por lo que el resultado superará 29 J.',
    interpretacion: 'A mayor compresión la fuerza crece más rápido que en un resorte ideal de Hooke.',
    algoritmo: 'Cinco trapecios de paso 0.2 m con coeficientes 1-2-2-2-2-1.',
    cierre: 'El exceso es pequeño frente al total de 29 J y disminuye cuadráticamente al refinar.',
    calculo: { funcion: '50*x + 12*x^2', a: 0, b: 1, n: 5, valorExacto: 29, etiqueta: 'Trabajo de resorte no lineal' },
  },
  {
    titulo: 'Masa de una varilla de densidad variable',
    tipo: 'casuistica',
    funcionTexto: '2 + 0.5x²',
    intervaloTexto: '[0, 3] m',
    valorExactoTexto: '10.5 kg',
    unidad: 'kg',
    enunciado: 'Una barra de 3 m tiene densidad lineal ρ(x) = 2 + 0.5x² kg/m. Estima su masa total con n = 6 subintervalos.',
    extraccion: {
      busqueda: 'Se busca la masa total integrando la densidad a lo largo de la barra.',
      datos: [
        { simbolo: 'ρ(x)', valor: '2 + 0.5x² kg/m', queEs: 'Densidad lineal según la posición.' },
        { simbolo: 'x', valor: 'de 0 a 3 m', queEs: 'Posición a lo largo de la barra.' },
        { simbolo: 'M', valor: '∫₀³ ρ(x) dx', queEs: 'Masa total en kilogramos.' },
      ],
      formulacion: 'Integrar masa por unidad de longitud sobre la longitud entrega la masa total.',
    },
    planteamiento: 'Aproximar M = ∫₀³ (2 + 0.5x²) dx con n = 6 y comparar con 10.5 kg.',
    pista: 'h = 0.5 m. La densidad crece en forma parabólica convexa.',
    interpretacion: 'El extremo derecho es más denso (6.5 kg/m) que el izquierdo (2 kg/m).',
    algoritmo: 'Seis trapecios de 0.5 m con coeficientes 1-2-2-2-2-2-1.',
    cierre: 'Con seis tramos, el error sobre 10.5 kg es menor al 0.6 %.',
    calculo: { funcion: '2 + 0.5*x^2', a: 0, b: 3, n: 6, valorExacto: 10.5, etiqueta: 'Masa de varilla ρ(x)' },
  },
  {
    titulo: 'Volumen vertido por un canal con caudal decreciente',
    tipo: 'casuistica',
    funcionTexto: '12·e^(−0.2t)',
    intervaloTexto: '[0, 5] h',
    valorExactoTexto: '60·(1 − e^(−1)) ≈ 37.927233 m³',
    unidad: 'm³',
    enunciado: 'Un canal descarga agua a razón Q(t) = 12·e^(−0.2t) m³/h durante 5 horas. Estima el volumen vertido con n = 5.',
    extraccion: {
      busqueda: 'Se busca el volumen total descargado durante 5 horas.',
      datos: [
        { simbolo: 'Q(t)', valor: '12·e^(−0.2t) m³/h', queEs: 'Caudal de descarga decreciente.' },
        { simbolo: 't', valor: 'de 0 a 5 h', queEs: 'Duración de la descarga.' },
        { simbolo: 'V', valor: '∫₀⁵ Q(t) dt', queEs: 'Volumen acumulado en m³.' },
      ],
      formulacion: 'El decaimiento exponencial es convexo, así que el trapecio sobreestima ligeramente.',
    },
    planteamiento: 'Aproximar V = ∫₀⁵ 12·e^(−0.2t) dt con n = 5.',
    pista: 'h = 1 h con nodos enteros 0, 1, 2, 3, 4 y 5.',
    interpretacion: 'El caudal cae de 12 m³/h al inicio a unos 4.41 m³/h al final de la quinta hora.',
    algoritmo: 'Cinco trapecios horarios con coeficientes 1-2-2-2-2-1.',
    cierre: 'Un muestreo horario aproxima el volumen dentro del 1 % de precisión.',
    calculo: {
      funcion: '12*exp(-0.2*x)',
      a: 0,
      b: 5,
      n: 5,
      valorExacto: 60 * (1 - Math.exp(-1)),
      etiqueta: 'Volumen vertido Q(t)',
    },
  },
  {
    titulo: 'Ingreso acumulado a partir del ingreso marginal',
    tipo: 'casuistica',
    funcionTexto: '100 − 2q²',
    intervaloTexto: '[0, 4] lotes',
    valorExactoTexto: '357.333333 miles',
    unidad: 'miles',
    enunciado: 'El ingreso marginal por lote es R′(q) = 100 − 2q² (miles de pesos/lote). Estima el ingreso de los primeros 4 lotes con n = 4.',
    extraccion: {
      busqueda: 'Se busca el ingreso total acumulado entre q = 0 y q = 4 lotes.',
      datos: [
        { simbolo: 'R′(q)', valor: '100 − 2q² miles/lote', queEs: 'Ingreso marginal por lote adicional.' },
        { simbolo: 'q', valor: 'de 0 a 4 lotes', queEs: 'Cantidad producida y vendida.' },
        { simbolo: 'R', valor: '∫₀⁴ R′(q) dq', queEs: 'Ingreso total en miles de pesos.' },
      ],
      formulacion: 'Como −2q² tiene curvatura negativa (cóncava), el trapecio subestima el ingreso.',
    },
    planteamiento: 'Aproximar R = ∫₀⁴ (100 − 2q²) dq con n = 4.',
    pista: 'h = 1 lote, con nodos 0, 1, 2, 3 y 4.',
    interpretacion: 'Cada lote adicional aporta menos ingreso marginal que el anterior.',
    algoritmo: 'Cuatro trapecios unitarios con coeficientes 1-2-2-2-1.',
    cierre: 'La concavidad explica por qué el resultado queda ligeramente debajo del valor exacto.',
    calculo: {
      funcion: '100 - 2*x^2',
      a: 0,
      b: 4,
      n: 4,
      valorExacto: 400 - 128 / 3,
      etiqueta: 'Ingreso acumulado R′(q)',
    },
  },
  {
    titulo: 'Carga eléctrica acumulada en un conductor',
    tipo: 'casuistica',
    funcionTexto: '3t² + 2t',
    intervaloTexto: '[0, 4] s',
    valorExactoTexto: '80 C',
    unidad: 'C',
    enunciado: 'Una corriente i(t) = 3t² + 2t amperios circula durante 4 segundos. Estima la carga total con n = 8 subintervalos.',
    extraccion: {
      busqueda: 'Se busca la carga eléctrica total en coulombs integrando la corriente.',
      datos: [
        { simbolo: 'i(t)', valor: '3t² + 2t A', queEs: 'Intensidad de corriente en amperios.' },
        { simbolo: 't', valor: 'de 0 a 4 s', queEs: 'Intervalo de conducción.' },
        { simbolo: 'q', valor: '∫₀⁴ i(t) dt', queEs: 'Carga acumulada en coulombs.' },
      ],
      formulacion: 'Integrar amperios sobre segundos produce coulombs de carga neta.',
    },
    planteamiento: 'Aproximar q = ∫₀⁴ (3t² + 2t) dt con n = 8 y comparar con 80 C.',
    pista: 'h = 0.5 s. Con 8 tramos el error debería ser pequeño respecto a 80 C.',
    interpretacion: 'La corriente crece aceleradamente de 0 A hasta 56 A a los 4 segundos.',
    algoritmo: 'Ocho trapecios de paso 0.5 s con coeficientes 1-2-…-2-1.',
    cierre: 'Con n = 8 el error relativo es menor al 0.7 %.',
    calculo: { funcion: '3*x^2 + 2*x', a: 0, b: 4, n: 8, valorExacto: 80, etiqueta: 'Carga eléctrica i(t)' },
  },
  {
    titulo: 'Sección transversal de un canal parabólico',
    tipo: 'casuistica',
    funcionTexto: '4 − x²',
    intervaloTexto: '[−2, 2] m',
    valorExactoTexto: '32/3 ≈ 10.666667 m²',
    unidad: 'm²',
    enunciado: 'La profundidad de un canal simétrico sigue y(x) = 4 − x² m entre x = −2 y x = 2 m. Estima el área mojada con n = 8.',
    extraccion: {
      busqueda: 'Se busca el área de la sección transversal del canal.',
      datos: [
        { simbolo: 'y(x)', valor: '4 − x² m', queEs: 'Profundidad del agua en cada coordenada.' },
        { simbolo: 'x', valor: 'de −2 a 2 m', queEs: 'Ancho superficial del canal.' },
        { simbolo: 'A', valor: '∫ de −2 a 2 de y(x) dx', queEs: 'Área de flujo en m².' },
      ],
      formulacion: 'La parábola invertida es cóncava hacia abajo, por lo que el trapecio subestima.',
    },
    planteamiento: 'Aproximar A = ∫ de −2 a 2 de (4 − x²) dx con n = 8.',
    pista: 'h = 0.5 m. Ambos extremos se anulan: y(−2) = y(2) = 0.',
    interpretacion: 'El canal tiene su profundidad máxima de 4 m en el centro x = 0.',
    algoritmo: 'Ocho trapecios simétricos de paso 0.5 m.',
    cierre: 'Con ocho tramos el área queda dentro del 1.6 % del valor real.',
    calculo: { funcion: '4 - x^2', a: -2, b: 2, n: 8, valorExacto: 32 / 3, etiqueta: 'Sección de canal 4−x²' },
  },
  {
    titulo: 'Energía térmica disipada por un disipador',
    tipo: 'casuistica',
    funcionTexto: '80/(t + 2)',
    intervaloTexto: '[0, 6] s',
    valorExactoTexto: '80·ln(4) ≈ 110.903549 J',
    unidad: 'J',
    enunciado: 'Un componente disipa calor a tasa q(t) = 80/(t + 2) W durante 6 segundos. Estima la energía disipada con n = 6.',
    extraccion: {
      busqueda: 'Se busca la energía térmica total disipada en joules.',
      datos: [
        { simbolo: 'q(t)', valor: '80/(t + 2) W', queEs: 'Flujo de calor por segundo.' },
        { simbolo: 't', valor: 'de 0 a 6 s', queEs: 'Tiempo de enfriamiento.' },
        { simbolo: 'Q', valor: '∫₀⁶ q(t) dt', queEs: 'Energía térmica en joules.' },
      ],
      formulacion: 'La curva 80/(t + 2) es convexa, así que los trapecios quedan levemente por encima.',
    },
    planteamiento: 'Aproximar Q = ∫₀⁶ 80/(t + 2) dt con n = 6.',
    pista: 'h = 1 s con nodos enteros 0, 1, 2, 3, 4, 5 y 6.',
    interpretacion: 'La disipación empieza en 40 W y desciende hasta 10 W a los 6 segundos.',
    algoritmo: 'Seis trapecios de 1 s con coeficientes 1-2-2-2-2-2-1.',
    cierre: 'La estimación horaria en segundos capta la caída hiperbólica con error inferior al 2 %.',
    calculo: {
      funcion: '80/(x + 2)',
      a: 0,
      b: 6,
      n: 6,
      valorExacto: 80 * Math.log(4),
      etiqueta: 'Calor disipado 80/(t+2)',
    },
  },
  {
    titulo: 'Crecimiento acumulado de un cultivo bacteriano',
    tipo: 'casuistica',
    funcionTexto: '5·√(t + 1)',
    intervaloTexto: '[0, 3] h',
    valorExactoTexto: '70/3 ≈ 23.333333 miles',
    unidad: 'miles',
    enunciado: 'La tasa de crecimiento de una población es r(t) = 5·√(t + 1) miles de células/h entre 0 y 3 h. Estima el incremento neto con n = 3.',
    extraccion: {
      busqueda: 'Se busca el incremento total de población integrando la tasa de crecimiento.',
      datos: [
        { simbolo: 'r(t)', valor: '5·√(t + 1) miles/h', queEs: 'Tasa instantánea de crecimiento.' },
        { simbolo: 't', valor: 'de 0 a 3 h', queEs: 'Periodo de observación.' },
        { simbolo: 'ΔP', valor: '∫₀³ r(t) dt', queEs: 'Incremento neto en miles de células.' },
      ],
      formulacion: 'La raíz cuadrada es cóncava hacia abajo, por lo que el trapecio subestima.',
    },
    planteamiento: 'Aproximar ΔP = ∫₀³ 5·√(t + 1) dt con n = 3.',
    pista: 'h = 1 h. En t = 0 y t = 3 se obtienen raíces exactas: √1 = 1 y √4 = 2.',
    interpretacion: 'La tasa se duplica de 5 a 10 miles de células por hora a lo largo del ensayo.',
    algoritmo: 'Tres trapecios (n = 3) con coeficientes 1-2-2-1.',
    cierre: 'Con solo tres tramos ya se logra un error inferior al 1 % sobre la población acumulada.',
    calculo: {
      funcion: '5*sqrt(x + 1)',
      a: 0,
      b: 3,
      n: 3,
      valorExacto: 70 / 3,
      etiqueta: 'Crecimiento 5·√(t+1)',
    },
  },
  {
    titulo: 'Impulso mecánico de una fuerza de impacto',
    tipo: 'casuistica',
    funcionTexto: '100·sin(πt/2)',
    intervaloTexto: '[0, 2] s',
    valorExactoTexto: '400/π ≈ 127.323954 N·s',
    unidad: 'N·s',
    enunciado: 'Un pulso de fuerza sigue F(t) = 100·sin(πt/2) N durante 2 segundos. Estima el impulso total con n = 4 subintervalos.',
    extraccion: {
      busqueda: 'Se busca el impulso total integrando la fuerza en el intervalo de contacto.',
      datos: [
        { simbolo: 'F(t)', valor: '100·sin(πt/2) N', queEs: 'Fuerza aplicada durante el pulso.' },
        { simbolo: 't', valor: 'de 0 a 2 s', queEs: 'Duración del impacto.' },
        { simbolo: 'J', valor: '∫₀² F(t) dt', queEs: 'Impulso total en N·s.' },
      ],
      formulacion: 'El pulso sinusoidal es cóncavo en [0, 2], así que el trapecio subestima el impulso.',
    },
    planteamiento: 'Aproximar J = ∫₀² 100·sin(πt/2) dt con n = 4.',
    pista: 'h = 0.5 s. El pico de 100 N ocurre en el nodo central t = 1 s.',
    interpretacion: 'La fuerza arranca en 0, sube hasta 100 N en t = 1 s y regresa a 0 en t = 2 s.',
    algoritmo: 'Cuatro trapecios de 0.5 s con coeficientes 1-2-2-2-1.',
    cierre: 'Duplicar n a 8 reduce el error de subestimación alrededor de cuatro veces.',
    calculo: {
      funcion: '100*sin(pi*x/2)',
      a: 0,
      b: 2,
      n: 4,
      valorExacto: 400 / Math.PI,
      etiqueta: 'Impulso de pulso F(t)',
    },
  },
];

/* ------------------------------------------------------------------ */
/* 20 casos curados para Simpson 1/3 (9 numéricos + 11 casuísticas)    */
/* Todos con n par >= 2                                                */
/* ------------------------------------------------------------------ */

const CASOS_SIMPSON: CasoCurado[] = [
  // ── 9 numéricos ──────────────────────────────────────────────────
  {
    titulo: 'Cúbica exacta en [0, 2] con una parábola (n = 2)',
    tipo: 'numerico',
    funcionTexto: 'x³',
    intervaloTexto: '[0, 2]',
    valorExactoTexto: '4',
    planteamiento: 'Aproximar ∫₀² x³ dx con Simpson y n = 2, y verificar el error.',
    pista: 'n = 2 es el mínimo par posible. Como el grado es 3, Simpson debe dar 4 exacto.',
    interpretacion: 'Aunque la parábola interpolante difiere de x³, las áreas extra y faltante se cancelan.',
    algoritmo: 'Un bloque parabólico (n = 2) con coeficientes 1-4-1 y factor h/3.',
    cierre: 'Confirma que Simpson 1/3 integra exactamente polinomios hasta grado 3 con cualquier n par.',
    calculo: { funcion: 'x^3', a: 0, b: 2, n: 2, valorExacto: 4, etiqueta: 'x³ en [0, 2]' },
  },
  {
    titulo: 'Polinomio de cuarto grado en [0, 1]',
    tipo: 'numerico',
    funcionTexto: 'x⁴',
    intervaloTexto: '[0, 1]',
    valorExactoTexto: '0.2',
    planteamiento: 'Aproximar ∫₀¹ x⁴ dx con Simpson y n = 4, y observar el error residual.',
    pista: 'Aquí el grado es 4 (> 3): ya aparece un error de truncamiento proporcional a h⁴.',
    interpretacion: 'x⁴ supera el grado de exactitud cúbico de Simpson, aunque con n = 4 el error sigue siendo muy chico.',
    algoritmo: 'Dos parábolas (n = 4) con coeficientes 1-4-2-4-1 y factor h/3.',
    cierre: 'Al pasar a n = 8, el error de un polinomio de grado 4 se divide por 16 exacto.',
    calculo: { funcion: 'x^4', a: 0, b: 1, n: 4, valorExacto: 0.2, etiqueta: 'x⁴ en [0, 1]' },
  },
  {
    titulo: 'Coseno en [0, π/2] con cuatro subintervalos',
    tipo: 'numerico',
    funcionTexto: 'cos(x)',
    intervaloTexto: '[0, π/2]',
    valorExactoTexto: '1',
    planteamiento: 'Aproximar ∫ de 0 a π/2 de cos(x) dx con Simpson y n = 4.',
    pista: 'h = π/8 y coeficientes 1-4-2-4-1. Con solo dos parábolas el resultado roza 1.',
    interpretacion: 'La suavidad del coseno permite aprovechar al máximo el orden h⁴ de Simpson.',
    algoritmo: 'Dos parábolas sobre [0, π/4] y [π/4, π/2].',
    cierre: 'El error es decenas de veces inferior al del trapecio con el mismo n = 4.',
    calculo: { funcion: 'cos(x)', a: 0, b: Math.PI / 2, n: 4, valorExacto: 1, etiqueta: 'cos(x) en [0, π/2]' },
  },
  {
    titulo: 'Aproximación de π/4 con 1/(1 + x²) y n = 4',
    tipo: 'numerico',
    funcionTexto: '1/(1 + x²)',
    intervaloTexto: '[0, 1]',
    valorExactoTexto: 'π/4 ≈ 0.785398',
    planteamiento: 'Aproximar ∫₀¹ 1/(1 + x²) dx con Simpson y n = 4, y comparar con π/4.',
    pista: 'h = 0.25 y coeficientes 1-4-2-4-1.',
    interpretacion: 'Con solo cinco evaluaciones se logra aproximar π/4 con cuatro decimales exactos.',
    algoritmo: 'Dos bloques parabólicos con n = 4 y factor 0.25/3.',
    cierre: 'Muestra por qué Simpson es tan eficaz para funciones racionales suaves.',
    calculo: { funcion: '1/(1 + x^2)', a: 0, b: 1, n: 4, valorExacto: Math.PI / 4, etiqueta: '1/(1+x²) en [0, 1]' },
  },
  {
    titulo: 'Exponencial decreciente e^(−2x) en [0, 1]',
    tipo: 'numerico',
    funcionTexto: 'e^(−2x) (exp(-2*x))',
    intervaloTexto: '[0, 1]',
    valorExactoTexto: '(1 − e^(−2))/2 ≈ 0.432332',
    planteamiento: 'Aproximar ∫₀¹ e^(−2x) dx con Simpson y n = 6.',
    pista: 'h = 1/6 y coeficientes 1-4-2-4-2-4-1.',
    interpretacion: 'Aunque la exponencial cae rápido, tres parábolas siguen fielmente la curvatura.',
    algoritmo: 'Tres bloques parabólicos (n = 6) con factor h/3 = 1/18.',
    cierre: 'El error relativo es inferior al 0.02 % usando apenas siete puntos.',
    calculo: {
      funcion: 'exp(-2*x)',
      a: 0,
      b: 1,
      n: 6,
      valorExacto: (1 - Math.exp(-2)) / 2,
      etiqueta: 'exp(−2x) en [0, 1]',
    },
  },
  {
    titulo: 'Raíz desplazada √(x + 1) en [0, 3]',
    tipo: 'numerico',
    funcionTexto: 'sqrt(x + 1)',
    intervaloTexto: '[0, 3]',
    valorExactoTexto: '14/3 ≈ 4.666667',
    planteamiento: 'Aproximar ∫₀³ √(x + 1) dx con Simpson y n = 6.',
    pista: 'h = 0.5 y coeficientes 1-4-2-4-2-4-1 sobre siete nodos.',
    interpretacion: 'La función es suave en [0, 3] porque el argumento x + 1 se mantiene ≥ 1.',
    algoritmo: 'Tres parábolas de ancho h = 0.5.',
    cierre: 'Con seis subintervalos la aproximación ya acierta más de cuatro cifras.',
    calculo: { funcion: 'sqrt(x + 1)', a: 0, b: 3, n: 6, valorExacto: 14 / 3, etiqueta: '√(x+1) en [0, 3]' },
  },
  {
    titulo: 'Logaritmo natural en [1, 3] con Simpson',
    tipo: 'numerico',
    funcionTexto: 'ln(x)',
    intervaloTexto: '[1, 3]',
    valorExactoTexto: '3·ln(3) − 2 ≈ 1.295837',
    planteamiento: 'Aproximar ∫₁³ ln(x) dx con Simpson y n = 4.',
    pista: 'h = 0.5, n = 4 (par) y coeficientes 1-4-2-4-1.',
    interpretacion: 'Comparado con el trapecio en el mismo intervalo, las parábolas reducen el error drásticamente.',
    algoritmo: 'Dos bloques parabólicos sobre [1, 2] y [2, 3].',
    cierre: 'Incluso con n = 4, el error relativo cae por debajo del 0.1 %.',
    calculo: { funcion: 'ln(x)', a: 1, b: 3, n: 4, valorExacto: 3 * Math.log(3) - 2, etiqueta: 'ln(x) en [1, 3]' },
  },
  {
    titulo: 'Polinomio cúbico general con n = 2',
    tipo: 'numerico',
    funcionTexto: '2x³ − 3x² + 4',
    intervaloTexto: '[0, 2]',
    valorExactoTexto: '8',
    planteamiento: 'Aproximar ∫₀² (2x³ − 3x² + 4) dx con Simpson y n = 2.',
    pista: 'Con n = 2 solo se evalúa en 0, 1 y 2, y el grado 3 se integra exactamente.',
    interpretacion: 'El nodo medio x = 1 pesa 4 y los extremos pesan 1: la suma ponderada da el resultado exacto.',
    algoritmo: 'Una sola parábola (n = 2) con coeficientes 1-4-1.',
    cierre: 'Demuestra que para grado ≤ 3 no hace falta subdividir más allá de n = 2.',
    calculo: { funcion: '2*x^3 - 3*x^2 + 4', a: 0, b: 2, n: 2, valorExacto: 8, etiqueta: '2x³−3x²+4 en [0, 2]' },
  },
  {
    titulo: 'Recíproca desplazada 1/(x + 2) en [0, 2]',
    tipo: 'numerico',
    funcionTexto: '1/(x + 2)',
    intervaloTexto: '[0, 2]',
    valorExactoTexto: 'ln(2) ≈ 0.693147',
    planteamiento: 'Aproximar ∫₀² 1/(x + 2) dx con Simpson y n = 8.',
    pista: 'h = 0.25 y coeficientes 1-4-2-4-2-4-2-4-1.',
    interpretacion: 'Con ocho subintervalos y orden h⁴, el error cae a la escala de las millonésimas.',
    algoritmo: 'Cuatro bloques parabólicos con n = 8.',
    cierre: 'Es una alternativa muy precisa para obtener ln(2) numéricamente.',
    calculo: { funcion: '1/(x + 2)', a: 0, b: 2, n: 8, valorExacto: Math.LN2, etiqueta: '1/(x+2) en [0, 2]' },
  },

  // ── 11 casuísticas ───────────────────────────────────────────────
  {
    titulo: 'Trabajo de fuerza variable con Simpson',
    tipo: 'casuistica',
    funcionTexto: '200/(x + 1)',
    intervaloTexto: '[0, 4] m',
    valorExactoTexto: '200·ln(5) ≈ 321.887582 J',
    unidad: 'J',
    enunciado: 'Una fuerza F(x) = 200/(x + 1) N mueve una carga a lo largo de 4 m. Estima el trabajo con Simpson y n = 4.',
    extraccion: {
      busqueda: 'Se busca el trabajo mecánico realizado a lo largo del desplazamiento.',
      datos: [
        { simbolo: 'F(x)', valor: '200/(x + 1) N', queEs: 'Fuerza aplicada en cada posición.' },
        { simbolo: 'x', valor: 'de 0 a 4 m', queEs: 'Distancia recorrida.' },
        { simbolo: 'W', valor: '∫₀⁴ F(x) dx', queEs: 'Trabajo total en joules.' },
      ],
      formulacion: 'Con n = 4, Simpson aproxima la curva mediante dos parábolas.',
    },
    planteamiento: 'Aproximar W = ∫₀⁴ 200/(x + 1) dx con Simpson y n = 4.',
    pista: 'h = 1 m y nodos enteros 0, 1, 2, 3 y 4 con pesos 1-4-2-4-1.',
    interpretacion: 'Aun con la mitad de tramos que el ejemplo del trapecio (n = 8), Simpson acerca más el valor exacto.',
    algoritmo: 'Dos parábolas sobre [0, 2] y [2, 4].',
    cierre: 'Las parábolas capturan la fuerte caída inicial de la fuerza mucho mejor que las rectas.',
    calculo: {
      funcion: '200/(x + 1)',
      a: 0,
      b: 4,
      n: 4,
      valorExacto: 200 * Math.log(5),
      etiqueta: 'Trabajo F(x)=200/(x+1)',
    },
  },
  {
    titulo: 'Volumen entregado por una bomba cúbica',
    tipo: 'casuistica',
    funcionTexto: '2t³ + 3t',
    intervaloTexto: '[0, 2] min',
    valorExactoTexto: '14 L',
    unidad: 'L',
    enunciado: 'El caudal de llenado de una bomba sigue Q(t) = 2t³ + 3t L/min durante 2 minutos. Calcula el volumen con Simpson y n = 4.',
    extraccion: {
      busqueda: 'Se busca el volumen total bombeado integrando el caudal.',
      datos: [
        { simbolo: 'Q(t)', valor: '2t³ + 3t L/min', queEs: 'Caudal instantáneo en litros por minuto.' },
        { simbolo: 't', valor: 'de 0 a 2 min', queEs: 'Tiempo de bombeo.' },
        { simbolo: 'V', valor: '∫₀² Q(t) dt', queEs: 'Volumen acumulado en litros.' },
      ],
      formulacion: 'El caudal es cúbico, por lo que Simpson entrega el volumen exacto.',
    },
    planteamiento: 'Aproximar V = ∫₀² (2t³ + 3t) dt con Simpson y n = 4.',
    pista: 'h = 0.5 min. Al ser un polinomio de grado 3, el error debe ser cero.',
    interpretacion: 'El caudal sube desde 0 hasta 22 L/min al cabo de los 2 minutos.',
    algoritmo: 'Dos bloques parabólicos con pesos 1-4-2-4-1.',
    cierre: 'Cualquier n par obtiene los 14 L exactos sin error de truncamiento.',
    calculo: { funcion: '2*x^3 + 3*x', a: 0, b: 2, n: 4, valorExacto: 14, etiqueta: 'Volumen bombeado Q(t)' },
  },
  {
    titulo: 'Energía eléctrica en un ciclo de potencia',
    tipo: 'casuistica',
    funcionTexto: '12 + 6·sin(πt/4)',
    intervaloTexto: '[0, 4] h',
    valorExactoTexto: '48 + 48/π ≈ 63.278875 kWh',
    unidad: 'kWh',
    enunciado: 'La potencia de un sistema solar sigue P(t) = 12 + 6·sin(πt/4) kW entre 0 y 4 h. Estima la energía generada con Simpson y n = 4.',
    extraccion: {
      busqueda: 'Se busca la energía total generada durante las 4 horas.',
      datos: [
        { simbolo: 'P(t)', valor: '12 + 6·sin(πt/4) kW', queEs: 'Potencia generada.' },
        { simbolo: 't', valor: 'de 0 a 4 h', queEs: 'Ventana de generación.' },
        { simbolo: 'E', valor: '∫₀⁴ P(t) dt', queEs: 'Energía total en kWh.' },
      ],
      formulacion: 'La suavidad sinusoidal hace ideal la regla de Simpson con pocos nodos.',
    },
    planteamiento: 'Aproximar E = ∫₀⁴ (12 + 6·sin(πt/4)) dt con Simpson y n = 4.',
    pista: 'h = 1 h y nodos 0, 1, 2, 3, 4 con pesos 1-4-2-4-1.',
    interpretacion: 'La potencia alcanza su máximo de 18 kW en t = 2 h.',
    algoritmo: 'Dos parábolas horarias con factor 1/3.',
    cierre: 'Con mediciones cada hora, el error relativo es menor al 0.1 %.',
    calculo: {
      funcion: '12 + 6*sin(pi*x/4)',
      a: 0,
      b: 4,
      n: 4,
      valorExacto: 48 + 48 / Math.PI,
      etiqueta: 'Generación solar P(t)',
    },
  },
  {
    titulo: 'Energía elástica de un resorte cúbico',
    tipo: 'casuistica',
    funcionTexto: '40x + 15x³',
    intervaloTexto: '[0, 2] m',
    valorExactoTexto: '140 J',
    unidad: 'J',
    enunciado: 'Un resorte endurecido presenta fuerza F(x) = 40x + 15x³ N hasta x = 2 m. Calcula la energía almacenada con Simpson y n = 2.',
    extraccion: {
      busqueda: 'Se busca el trabajo elástico almacenado al estirar el resorte.',
      datos: [
        { simbolo: 'F(x)', valor: '40x + 15x³ N', queEs: 'Fuerza restauradora cúbica.' },
        { simbolo: 'x', valor: 'de 0 a 2 m', queEs: 'Elongación del resorte.' },
        { simbolo: 'U', valor: '∫₀² F(x) dx', queEs: 'Energía potencial elástica en joules.' },
      ],
      formulacion: 'Al ser un polinomio de grado 3, bastan n = 2 subintervalos para un valor exacto.',
    },
    planteamiento: 'Aproximar U = ∫₀² (40x + 15x³) dx con Simpson y n = 2.',
    pista: 'h = 1 m y tres nodos (0, 1, 2) con pesos 1-4-1.',
    interpretacion: 'El término cúbico hace crecer la fuerza muy rápido cerca de x = 2 m.',
    algoritmo: 'Un bloque parabólico con n = 2 y factor 1/3.',
    cierre: 'Incluso con solo tres evaluaciones, Simpson acierta los 140 J exactos.',
    calculo: { funcion: '40*x + 15*x^3', a: 0, b: 2, n: 2, valorExacto: 140, etiqueta: 'Energía elástica 40x+15x³' },
  },
  {
    titulo: 'Dosis acumulada en un tratamiento exponencial',
    tipo: 'casuistica',
    funcionTexto: '20·e^(−0.5t)',
    intervaloTexto: '[0, 4] h',
    valorExactoTexto: '40·(1 − e^(−2)) ≈ 34.586589 mSv',
    unidad: 'mSv',
    enunciado: 'La tasa de exposición decae según D(t) = 20·e^(−0.5t) mSv/h durante 4 horas. Estima la dosis acumulada con Simpson y n = 6.',
    extraccion: {
      busqueda: 'Se busca la dosis total acumulada en 4 horas.',
      datos: [
        { simbolo: 'D(t)', valor: '20·e^(−0.5t) mSv/h', queEs: 'Tasa instantánea de dosis.' },
        { simbolo: 't', valor: 'de 0 a 4 h', queEs: 'Tiempo de exposición.' },
        { simbolo: 'D_total', valor: '∫₀⁴ D(t) dt', queEs: 'Dosis acumulada en mSv.' },
      ],
      formulacion: 'Se aplica Simpson 1/3 con seis subintervalos de igual duración.',
    },
    planteamiento: 'Aproximar D_total = ∫₀⁴ 20·e^(−0.5t) dt con Simpson y n = 6.',
    pista: 'h = 4/6 = 2/3 h y siete nodos con pesos 1-4-2-4-2-4-1.',
    interpretacion: 'La tasa cae de 20 mSv/h al inicio a unos 2.71 mSv/h a las 4 horas.',
    algoritmo: 'Tres parábolas de ancho 2/3 h.',
    cierre: 'El error relativo es apenas de unas centésimas por ciento.',
    calculo: {
      funcion: '20*exp(-0.5*x)',
      a: 0,
      b: 4,
      n: 6,
      valorExacto: 40 * (1 - Math.exp(-2)),
      etiqueta: 'Dosis acumulada D(t)',
    },
  },
  {
    titulo: 'Área de un perfil cuártico en [−2, 2]',
    tipo: 'casuistica',
    funcionTexto: '16 − x⁴',
    intervaloTexto: '[−2, 2] m',
    valorExactoTexto: '51.2 m²',
    unidad: 'm²',
    enunciado: 'El arco de un túnel sigue y(x) = 16 − x⁴ m entre −2 y 2 m. Estima el área de paso con Simpson y n = 4.',
    extraccion: {
      busqueda: 'Se busca el área de la sección del túnel bajo la curva de grado 4.',
      datos: [
        { simbolo: 'y(x)', valor: '16 − x⁴ m', queEs: 'Altura del arco respecto al suelo.' },
        { simbolo: 'x', valor: 'de −2 a 2 m', queEs: 'Ancho del túnel.' },
        { simbolo: 'A', valor: '∫ de −2 a 2 de y(x) dx', queEs: 'Área de paso en m².' },
      ],
      formulacion: 'Como el perfil es de grado 4, Simpson tendrá un error no nulo que disminuye al aumentar n.',
    },
    planteamiento: 'Aproximar A = ∫ de −2 a 2 de (16 − x⁴) dx con Simpson y n = 4.',
    pista: 'h = 1 m con nodos enteros −2, −1, 0, 1 y 2. Recuerda que grado 4 ya no es exacto.',
    interpretacion: 'La bóveda es casi plana en el centro (16 m) y cae bruscamente hacia los bordes.',
    algoritmo: 'Dos bloques parabólicos sobre [−2, 0] y [0, 2].',
    cierre: 'Muestra el límite de exactitud de Simpson: grado 3 es exacto, grado 4 ya presenta error.',
    calculo: { funcion: '16 - x^4', a: -2, b: 2, n: 4, valorExacto: 51.2, etiqueta: 'Sección cuártica 16−x⁴' },
  },
  {
    titulo: 'Carga eléctrica en descarga exponencial',
    tipo: 'casuistica',
    funcionTexto: '8·e^(−t)',
    intervaloTexto: '[0, 3] s',
    valorExactoTexto: '8·(1 − e^(−3)) ≈ 7.601703 C',
    unidad: 'C',
    enunciado: 'Un capacitor se descarga con corriente i(t) = 8·e^(−t) A entre 0 y 3 s. Estima la carga transferida con Simpson y n = 6.',
    extraccion: {
      busqueda: 'Se busca la carga total transferida durante los primeros 3 segundos.',
      datos: [
        { simbolo: 'i(t)', valor: '8·e^(−t) A', queEs: 'Corriente de descarga.' },
        { simbolo: 't', valor: 'de 0 a 3 s', queEs: 'Tiempo de descarga.' },
        { simbolo: 'q', valor: '∫₀³ i(t) dt', queEs: 'Carga en coulombs.' },
      ],
      formulacion: 'La corriente decae exponencialmente desde 8 A hacia 0.',
    },
    planteamiento: 'Aproximar q = ∫₀³ 8·e^(−t) dt con Simpson y n = 6.',
    pista: 'h = 0.5 s y coeficientes 1-4-2-4-2-4-1.',
    interpretacion: 'La mayor parte de la carga sale durante el primer segundo.',
    algoritmo: 'Tres parábolas de paso 0.5 s.',
    cierre: 'Con h = 0.5 s la aproximación coincide con el valor real en más de cuatro cifras.',
    calculo: {
      funcion: '8*exp(-x)',
      a: 0,
      b: 3,
      n: 6,
      valorExacto: 8 * (1 - Math.exp(-3)),
      etiqueta: 'Descarga RC 8·e^(−t)',
    },
  },
  {
    titulo: 'Desplazamiento con velocidad radical',
    tipo: 'casuistica',
    funcionTexto: '4·√(t + 1)',
    intervaloTexto: '[0, 3] s',
    valorExactoTexto: '56/3 ≈ 18.666667 m',
    unidad: 'm',
    enunciado: 'La velocidad de una banda transportadora es v(t) = 4·√(t + 1) m/s entre 0 y 3 s. Estima el avance con Simpson y n = 6.',
    extraccion: {
      busqueda: 'Se busca el desplazamiento total de la banda en 3 segundos.',
      datos: [
        { simbolo: 'v(t)', valor: '4·√(t + 1) m/s', queEs: 'Velocidad de la banda.' },
        { simbolo: 't', valor: 'de 0 a 3 s', queEs: 'Tiempo de arranque.' },
        { simbolo: 'd', valor: '∫₀³ v(t) dt', queEs: 'Distancia recorrida en metros.' },
      ],
      formulacion: 'La función es suave en [0, 3] y adecuada para tres bloques parabólicos.',
    },
    planteamiento: 'Aproximar d = ∫₀³ 4·√(t + 1) dt con Simpson y n = 6.',
    pista: 'h = 0.5 s y pesos 1-4-2-4-2-4-1.',
    interpretacion: 'La banda acelera suavemente de 4 m/s hasta 8 m/s.',
    algoritmo: 'Tres parábolas sobre [0, 3] con n = 6.',
    cierre: 'Simpson logra precisión de diezmilésimas con apenas siete lecturas de velocidad.',
    calculo: { funcion: '4*sqrt(x + 1)', a: 0, b: 3, n: 6, valorExacto: 56 / 3, etiqueta: 'Avance 4·√(t+1)' },
  },
  {
    titulo: 'Costo total con tasa marginal cuadrática',
    tipo: 'casuistica',
    funcionTexto: '1.5q² + 4',
    intervaloTexto: '[0, 4] unidades',
    valorExactoTexto: '48 miles',
    unidad: 'miles',
    enunciado: 'El costo marginal de fabricación es C′(q) = 1.5q² + 4 miles de soles por unidad. Calcula el costo de producir 4 unidades con Simpson y n = 4.',
    extraccion: {
      busqueda: 'Se busca el costo acumulado de pasar de 0 a 4 unidades.',
      datos: [
        { simbolo: 'C′(q)', valor: '1.5q² + 4 miles/u', queEs: 'Costo marginal por unidad.' },
        { simbolo: 'q', valor: 'de 0 a 4 unidades', queEs: 'Volumen de producción.' },
        { simbolo: 'C', valor: '∫₀⁴ C′(q) dq', queEs: 'Costo acumulado en miles de soles.' },
      ],
      formulacion: 'Como C′(q) es cuadrática, las parábolas de Simpson coinciden exactamente con ella.',
    },
    planteamiento: 'Aproximar C = ∫₀⁴ (1.5q² + 4) dq con Simpson y n = 4.',
    pista: 'h = 1 unidad. Al ser grado 2, el error es exactamente cero.',
    interpretacion: 'El costo por unidad adicional pasa de 4 a 28 mil soles.',
    algoritmo: 'Dos parábolas con nodos 0, 1, 2, 3 y 4.',
    cierre: 'Para costos marginales cuadráticos o cúbicos, Simpson reemplaza sin error al cálculo analítico.',
    calculo: { funcion: '1.5*x^2 + 4', a: 0, b: 4, n: 4, valorExacto: 48, etiqueta: 'Costo marginal 1.5q²+4' },
  },
  {
    titulo: 'Masa de una placa con densidad hiperbólica',
    tipo: 'casuistica',
    funcionTexto: '6/(x + 1)',
    intervaloTexto: '[0, 3] m',
    valorExactoTexto: '6·ln(4) ≈ 8.317766 kg',
    unidad: 'kg',
    enunciado: 'Una tira metálica de 3 m tiene densidad lineal ρ(x) = 6/(x + 1) kg/m. Estima su masa con Simpson y n = 6.',
    extraccion: {
      busqueda: 'Se busca la masa total de la tira integrando la densidad lineal.',
      datos: [
        { simbolo: 'ρ(x)', valor: '6/(x + 1) kg/m', queEs: 'Densidad lineal según la posición.' },
        { simbolo: 'x', valor: 'de 0 a 3 m', queEs: 'Longitud de la tira.' },
        { simbolo: 'M', valor: '∫₀³ ρ(x) dx', queEs: 'Masa total en kilogramos.' },
      ],
      formulacion: 'Tres parábolas siguen la curva hiperbólica entre x = 0 y x = 3 m.',
    },
    planteamiento: 'Aproximar M = ∫₀³ 6/(x + 1) dx con Simpson y n = 6.',
    pista: 'h = 0.5 m y pesos 1-4-2-4-2-4-1.',
    interpretacion: 'La densidad cae de 6 kg/m en un extremo a 1.5 kg/m en el otro.',
    algoritmo: 'Tres bloques parabólicos de ancho 0.5 m.',
    cierre: 'El error frente a 6·ln(4) resulta menor al 0.01 %.',
    calculo: { funcion: '6/(x + 1)', a: 0, b: 3, n: 6, valorExacto: 6 * Math.log(4), etiqueta: 'Masa 6/(x+1)' },
  },
  {
    titulo: 'Impulso de una onda de presión cosenoidal',
    tipo: 'casuistica',
    funcionTexto: '50·(1 + cos(πt/2))',
    intervaloTexto: '[0, 2] s',
    valorExactoTexto: '100 N·s',
    unidad: 'N·s',
    enunciado: 'Una válvula recibe una fuerza F(t) = 50·(1 + cos(πt/2)) N durante 2 segundos. Estima el impulso con Simpson y n = 8.',
    extraccion: {
      busqueda: 'Se busca el impulso total transmitido por la onda de presión.',
      datos: [
        { simbolo: 'F(t)', valor: '50·(1 + cos(πt/2)) N', queEs: 'Fuerza de la onda en el tiempo.' },
        { simbolo: 't', valor: 'de 0 a 2 s', queEs: 'Duración de apertura.' },
        { simbolo: 'J', valor: '∫₀² F(t) dt', queEs: 'Impulso total en N·s.' },
      ],
      formulacion: 'La función es suave y simétrica respecto a t = 1 s.',
    },
    planteamiento: 'Aproximar J = ∫₀² 50·(1 + cos(πt/2)) dt con Simpson y n = 8.',
    pista: 'h = 0.25 s. Con ocho subintervalos, el error es prácticamente imperceptible.',
    interpretacion: 'La fuerza desciende suavemente desde 100 N en t = 0 hasta 0 N en t = 2 s.',
    algoritmo: 'Cuatro bloques parabólicos (n = 8) con factor 0.25/3.',
    cierre: 'La simetría respecto a t = 1 s junto al orden h⁴ acercan el valor a 100 N·s con altísima precisión.',
    calculo: {
      funcion: '50*(1 + cos(pi*x/2))',
      a: 0,
      b: 2,
      n: 8,
      valorExacto: 100,
      etiqueta: 'Impulso de onda F(t)',
    },
  },
];

/* ------------------------------------------------------------------ */
/* Generador público del banco                                         */
/* ------------------------------------------------------------------ */

function clonarEjercicioBase(
  ejercicio: EjercicioModulo4,
  metodo: MetodoModulo4Banco,
  indice: number,
): EjercicioModulo4 {
  const r = ejecutarMetodo(metodo, ejercicio.calculo);
  const r2n = ejecutarMetodo(metodo, { ...ejercicio.calculo, n: ejercicio.calculo.n * 2 });
  const generadas = generarPreguntasBanco(metodo, ejercicio.calculo, r, r2n, indice);
  const basePreguntas = (ejercicio.cuestionario ?? []).map((p) => ({
    ...p,
    opciones: p.opciones.map((o) => ({ ...o })),
  }));

  return {
    ...ejercicio,
    parametros: ejercicio.parametros.map((p) => ({ ...p })),
    pasos: [...ejercicio.pasos],
    calculo: { ...ejercicio.calculo },
    extraccion: ejercicio.extraccion
      ? {
          ...ejercicio.extraccion,
          datos: ejercicio.extraccion.datos.map((d) => ({ ...d })),
        }
      : undefined,
    cuestionario: [...basePreguntas, ...generadas],
  };
}

/**
 * Construye el banco completo de 24 ejercicios (12 numéricos + 12 de
 * casuística) para Trapecio o Simpson, preservando los 4 ejercicios base
 * sin mutarlos y enriqueciendo cada ejercicio con 12 preguntas
 * calculadas desde el motor numérico.
 */
export function crearBancoModulo4(
  base: readonly EjercicioModulo4[],
  metodo: MetodoModulo4Banco,
): EjercicioModulo4[] {
  const baseEnriquecida = base.map((ejercicio, idx) =>
    clonarEjercicioBase(ejercicio, metodo, idx),
  );
  const casos = metodo === 'trapecio' ? CASOS_TRAPECIO : CASOS_SIMPSON;
  const nuevos = casos.map((caso, idx) =>
    construirEjercicioCurado(metodo, caso, idx + 1),
  );
  return [...baseEnriquecida, ...nuevos];
}
