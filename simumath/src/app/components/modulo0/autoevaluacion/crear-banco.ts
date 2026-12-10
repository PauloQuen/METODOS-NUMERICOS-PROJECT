import {
  calcularErrores,
  filaDeError,
  nombreOperacion,
  propagarError,
  redondearCifrasSignificativas,
  taylorExp,
  type OperacionPropagacion,
  type ResultadoCifras,
  type ResultadoErrores,
  type ResultadoPropagacion,
  type ResultadoTaylor,
  type TerminoTaylor,
} from '../algoritmos/errores.algoritmos';
import { numero, porcentaje, relativoTexto } from '../algoritmos/formato';
import { COLUMNAS_CIFRAS } from '../metodos/cifras-significativas/contenido';
import { COLUMNAS_ERRORES } from '../metodos/error-absoluto-relativo/contenido';
import { COLUMNAS_PROPAGACION } from '../metodos/propagacion-errores/contenido';
import { COLUMNAS_TAYLOR } from '../metodos/taylor/contenido';
import type { EjercicioError, ExtraccionDatosError } from '../modelos/modulo0.model';
import type { MetodoModulo0Key } from '../registro-modulo0';
import {
  pregunta,
  preguntaNumero,
  type ConGuia,
  type CuentaPractica,
  type EtapaPractica,
  type PreguntaPractica,
} from '../../../shared/practica-guiada/modelos';

export type EjercicioModulo0Banco = ConGuia<EjercicioError & { ecuacion: string }>;

const cuenta = (etiqueta: string, expresion: string): CuentaPractica => ({ etiqueta, expresion });
const fraccion = (etiqueta: string, numerador: string, denominador: string): CuentaPractica => ({
  etiqueta,
  numerador,
  denominador,
});

function texNum(valor: number, decimales = 6): string {
  if (!Number.isFinite(valor)) return String.raw`\text{No definido}`;
  if (Object.is(valor, -0) || valor === 0) return '0';

  const absoluto = Math.abs(valor);
  if (absoluto < 1e-4 || absoluto >= 1e7) {
    const [mantisa, exponente] = valor.toExponential(Math.min(decimales, 10)).split('e');
    const limpia = mantisa.replace(/\.?0+$/, '');
    return `${limpia} \\times 10^{${Number(exponente)}}`;
  }

  return valor.toFixed(Math.min(decimales, 10)).replace(/\.?0+$/, '');
}

function preguntaEscalar(
  id: string,
  enunciado: string,
  valor: number,
  explicacion: string,
  unidad = '',
  decimales = 6,
): PreguntaPractica {
  const sufijo = unidad ? ` ${unidad}` : '';
  if (!unidad && Math.abs(valor) >= 0.5 && Math.abs(valor) < 1e6) {
    return preguntaNumero(id, enunciado, valor, explicacion);
  }

  const base = Math.abs(valor) > 1e-12 ? Math.abs(valor) : 1;
  const candidatos =
    valor >= 0
      ? [valor + base * 0.25, Math.max(0, valor - base * 0.2), valor + base * 0.6]
      : [valor - base * 0.25, valor + base * 0.2, valor - base * 0.6];

  const correcta = `$${texNum(valor, decimales)}$${sufijo}`;
  const usadas = new Set<string>([correcta]);
  const otras: string[] = [];

  for (let i = 0; i < candidatos.length || otras.length < 3; i += 1) {
    const candidato = i < candidatos.length ? candidatos[i] : valor + (i + 1) * base * 0.15;
    const texto = `$${texNum(candidato, decimales)}$${sufijo}`;
    if (!usadas.has(texto)) {
      usadas.add(texto);
      otras.push(texto);
    }
  }

  return pregunta(id, enunciado, correcta, otras.slice(0, 3), explicacion);
}

function pregunta4(
  id: string,
  enunciado: string,
  correcta: string,
  otras: [string, string, string],
  explicacion: string,
): PreguntaPractica {
  return pregunta(id, enunciado, correcta, otras, explicacion);
}

function mediaUnidad(redondeado: number, cifras: number): number {
  if (redondeado === 0) return Number.NaN;
  const exponente = Math.floor(Math.log10(Math.abs(redondeado))) - (cifras - 1);
  return Math.pow(10, exponente) / 2;
}

function primerDigitoNoNulo(valor: number): number {
  const s = Math.abs(valor).toExponential().split('e')[0].replace('.', '');
  return Number(s[0] ?? '0');
}

function toleranciaPara(valor: number, minimo = 1e-6): number {
  return Math.max(minimo, Math.abs(valor) * 1e-6);
}

/* ================================================================== */
/* 1. Cifras significativas y redondeo                                */
/* ================================================================== */

interface CasoCifras {
  id: string;
  titulo: string;
  tipo: 'numerico' | 'casuistica';
  valor: number;
  cifras: number;
  unidad?: string;
  simbolo?: string;
  instrumento?: string;
  magnitud?: string;
}

const CASOS_CIFRAS_BASE: Record<string, Omit<CasoCifras, 'id' | 'titulo' | 'tipo'>> = {
  'cifras-ejercicio-1': { valor: 45.6789, cifras: 4 },
  'cifras-ejercicio-2': { valor: 0.0045678, cifras: 2 },
  'cifras-ejercicio-3': {
    valor: 37.456,
    cifras: 3,
    unidad: '°C',
    simbolo: 'T',
    instrumento: 'termómetro digital',
    magnitud: 'temperatura',
  },
};

const CASOS_CIFRAS_NUEVOS: readonly CasoCifras[] = [
  { id: 'cifras-banco-1', titulo: 'Redondear $314.1592$ a tres cifras', tipo: 'numerico', valor: 314.1592, cifras: 3 },
  { id: 'cifras-banco-2', titulo: 'Cuatro cifras para $0.0087654$', tipo: 'numerico', valor: 0.0087654, cifras: 4 },
  { id: 'cifras-banco-3', titulo: 'Redondear $1842.6$ a tres cifras', tipo: 'numerico', valor: 1842.6, cifras: 3 },
  { id: 'cifras-banco-4', titulo: 'Tres cifras para $-27.384$', tipo: 'numerico', valor: -27.384, cifras: 3 },
  { id: 'cifras-banco-5', titulo: 'Dos cifras para $0.06491$', tipo: 'numerico', valor: 0.06491, cifras: 2 },
  { id: 'cifras-banco-6', titulo: 'Cinco cifras para $6.02214$', tipo: 'numerico', valor: 6.02214, cifras: 5 },
  { id: 'cifras-banco-7', titulo: 'Tres cifras para $98.0665$', tipo: 'numerico', valor: 98.0665, cifras: 3 },
  { id: 'cifras-banco-8', titulo: 'Cuatro cifras para $0.00049238$', tipo: 'numerico', valor: 0.00049238, cifras: 4 },
  { id: 'cifras-banco-9', titulo: 'Dos cifras para $549.8$', tipo: 'numerico', valor: 549.8, cifras: 2 },
  { id: 'cifras-banco-10', titulo: 'Cuatro cifras para $-0.12946$', tipo: 'numerico', valor: -0.12946, cifras: 4 },
  {
    id: 'cifras-banco-11',
    titulo: 'Balanza analítica: $14.2874$ g con cuatro cifras',
    tipo: 'casuistica',
    valor: 14.2874,
    cifras: 4,
    unidad: 'g',
    simbolo: 'm',
    instrumento: 'balanza analítica',
    magnitud: 'masa de la muestra',
  },
  {
    id: 'cifras-banco-12',
    titulo: 'Multímetro digital: $228.47$ V con tres cifras',
    tipo: 'casuistica',
    valor: 228.47,
    cifras: 3,
    unidad: 'V',
    simbolo: 'V',
    instrumento: 'multímetro digital',
    magnitud: 'tensión de línea',
  },
  {
    id: 'cifras-banco-13',
    titulo: 'Calibre micrométrico: $0.04286$ m con tres cifras',
    tipo: 'casuistica',
    valor: 0.04286,
    cifras: 3,
    unidad: 'm',
    simbolo: 'd',
    instrumento: 'calibre micrométrico',
    magnitud: 'espesor de la lámina',
  },
  {
    id: 'cifras-banco-14',
    titulo: 'Caudalímetro: $3.6749$ L/min con tres cifras',
    tipo: 'casuistica',
    valor: 3.6749,
    cifras: 3,
    unidad: 'L/min',
    simbolo: 'Q',
    instrumento: 'caudalímetro de turbina',
    magnitud: 'caudal volumétrico',
  },
  {
    id: 'cifras-banco-15',
    titulo: 'Barómetro de laboratorio: $101.325$ kPa con cuatro cifras',
    tipo: 'casuistica',
    valor: 101.325,
    cifras: 4,
    unidad: 'kPa',
    simbolo: 'P',
    instrumento: 'barómetro digital',
    magnitud: 'presión atmosférica',
  },
  {
    id: 'cifras-banco-16',
    titulo: 'Espectrofotómetro: $532.48$ nm con cuatro cifras',
    tipo: 'casuistica',
    valor: 532.48,
    cifras: 4,
    unidad: 'nm',
    simbolo: '\\lambda',
    instrumento: 'espectrofotómetro',
    magnitud: 'longitud de onda',
  },
  {
    id: 'cifras-banco-17',
    titulo: 'Celda de carga: $78.634$ N con tres cifras',
    tipo: 'casuistica',
    valor: 78.634,
    cifras: 3,
    unidad: 'N',
    simbolo: 'F',
    instrumento: 'celda de carga',
    magnitud: 'fuerza aplicada',
  },
  {
    id: 'cifras-banco-18',
    titulo: 'Cronómetro de laboratorio: $0.007452$ s con dos cifras',
    tipo: 'casuistica',
    valor: 0.007452,
    cifras: 2,
    unidad: 's',
    simbolo: 't',
    instrumento: 'sensor óptico',
    magnitud: 'tiempo de tránsito',
  },
  {
    id: 'cifras-banco-19',
    titulo: 'Tacómetro industrial: $1486.3$ rpm con tres cifras',
    tipo: 'casuistica',
    valor: 1486.3,
    cifras: 3,
    unidad: 'rpm',
    simbolo: '\\omega',
    instrumento: 'tacómetro láser',
    magnitud: 'velocidad angular',
  },
  {
    id: 'cifras-banco-20',
    titulo: 'Medidor de pH: $6.847$ con tres cifras',
    tipo: 'casuistica',
    valor: 6.847,
    cifras: 3,
    unidad: 'pH',
    simbolo: '\\text{pH}',
    instrumento: 'peachímetro calibrado',
    magnitud: 'acidez de la solución',
  },
  {
    id: 'cifras-banco-21',
    titulo: 'Termopar tipo K: $412.74$ °C con tres cifras',
    tipo: 'casuistica',
    valor: 412.74,
    cifras: 3,
    unidad: '°C',
    simbolo: 'T',
    instrumento: 'termopar tipo K',
    magnitud: 'temperatura del horno',
  },
];

function filaCifras(valor: number, r: ResultadoCifras): Record<string, number | string> {
  return {
    valor: numero(valor, 10),
    redondeado: numero(r.redondeado, 10),
    errorAbs: numero(r.errorAbsoluto, 10),
    errorRel: porcentaje(r.errorRelativo),
  };
}

function guiaYCuestionarioCifras(
  caso: CasoCifras,
  r: ResultadoCifras,
): { guia: EtapaPractica[]; cuestionario: PreguntaPractica[] } {
  const u = caso.unidad ? ` ${caso.unidad}` : '';
  const lim = mediaUnidad(r.redondeado, caso.cifras);
  const primero = primerDigitoNoNulo(caso.valor);
  const exp = Math.floor(Math.log10(Math.abs(r.redondeado))) - (caso.cifras - 1);

  const qCifras = pregunta4(
    'b-cifras-n',
    `¿Cuántas cifras significativas se conservan al redondear $${texNum(caso.valor, 8)}$?`,
    `$${caso.cifras}$`,
    [`$${caso.cifras + 1}$`, `$${Math.max(1, caso.cifras - 1)}$`, `$${caso.cifras + 2}$`],
    `Se cuentan exactamente $n = ${caso.cifras}$ cifras significativas desde el primer dígito no nulo.`,
  );

  const qPrimero = pregunta4(
    'b-cifras-primero',
    `¿Cuál es la primera cifra significativa de $${texNum(caso.valor, 8)}$?`,
    `$${primero}$`,
    [
      `$${(primero % 9) + 1}$`,
      `$${((primero + 2) % 9) + 1}$`,
      `$0$`,
    ],
    `Los ceros a la izquierda solo ubican el punto decimal; la primera cifra significativa es $${primero}$.`,
  );

  const qRedondeado = preguntaEscalar(
    'b-cifras-redondeado',
    `¿Cuál es el valor redondeado a $${caso.cifras}$ cifras significativas?`,
    r.redondeado,
    `Al conservar $${caso.cifras}$ cifras significativas se obtiene $${texNum(r.redondeado, 10)}$${u}.`,
    caso.unidad ?? '',
    10,
  );

  const qErrAbs = preguntaEscalar(
    'b-cifras-abs',
    `¿Cuánto vale el error absoluto $E_a = |x - \\tilde{x}|$ del redondeo?`,
    r.errorAbsoluto,
    `Se calcula $E_a = |${texNum(caso.valor, 8)} - ${texNum(r.redondeado, 10)}| = ${texNum(r.errorAbsoluto, 10)}$${u}.`,
    caso.unidad ?? '',
    10,
  );

  const qErrRel = preguntaEscalar(
    'b-cifras-rel',
    `¿Cuál es el error relativo $E_r = \\frac{|x - \\tilde{x}|}{|x|}$?`,
    r.errorRelativo,
    `Al dividir el error absoluto entre $|x| = ${texNum(Math.abs(caso.valor), 8)}$ resulta $E_r = \\frac{${texNum(r.errorAbsoluto, 8)}}{${texNum(Math.abs(caso.valor), 8)}} \\approx ${texNum(r.errorRelativo, 8)}$.`,
    '',
    8,
  );

  const qErrPct = preguntaEscalar(
    'b-cifras-pct',
    `¿Cuál es el error porcentual $E_{\\%} = 100 \\cdot E_r$?`,
    r.errorPorcentual,
    `Se multiplica $E_r$ por $100$: $E_{\\%} \\approx ${texNum(r.errorPorcentual, 4)}\\%$.`,
    '%',
    4,
  );

  const qCota = preguntaEscalar(
    'b-cifras-cota',
    `¿Cuál es la cota de media unidad $\\frac{1}{2} \\cdot 10^{e - n + 1}$ para la última cifra conservada?`,
    lim,
    `La última cifra ocupa la posición $10^{${exp}}$, así que media unidad vale $\\frac{1}{2} \\cdot 10^{${exp}} = ${texNum(lim, 10)}$${u}.`,
    caso.unidad ?? '',
    10,
  );

  const qCeros = pregunta4(
    'b-cifras-ceros',
    '¿Qué ocurre con los ceros a la izquierda al contar cifras significativas?',
    'No cuentan como cifras significativas; solo ubican el punto decimal.',
    [
      'Cuentan todos excepto el primero.',
      'Duplican la precisión del instrumento.',
      'Se eliminan siempre aunque cambie el orden de magnitud.',
    ],
    'Los ceros iniciales indican la escala decimal, no dígitos medidos.',
  );

  const qRedondeoVsTrunc = pregunta4(
    'b-cifras-trunc',
    '¿Cuál es la diferencia entre redondear y truncar a $n$ cifras?',
    'Redondear inspecciona la cifra $(n+1)$-ésima para acercarse al valor; truncar corta sin mirar.',
    [
      'Truncar siempre produce menor error absoluto que redondear.',
      'Redondear cambia las unidades físicas y truncar no.',
      'No existe diferencia cuando hay decimales.',
    ],
    'El redondeo acota el error por media unidad de la última cifra; el truncamiento puede acercarse a una unidad completa.',
  );

  const qCadena = pregunta4(
    'b-cifras-cadena',
    'En una cadena de cálculos numéricos, ¿cuándo conviene redondear?',
    'Conservar cifras internas y redondear únicamente el resultado final.',
    [
      'Redondear a dos cifras después de cada suma o multiplicación.',
      'Truncar cada valor intermedio a entero.',
      'Redondear antes de identificar el primer dígito no nulo.',
    ],
    'Redondear en pasos intermedios acumula errores y puede invalidar las cifras finales.',
  );

  const qCriterioFinal = pregunta4(
    'b-cifras-criterio',
    '¿Qué verifica la desigualdad $|x - \\tilde{x}| \\le \\frac{1}{2} \\cdot 10^{e - n + 1}$?',
    'Que el error absoluto de redondeo no supera media unidad de la última cifra conservada.',
    [
      'Que el valor original era exacto sin error de medición.',
      'Que el error relativo es exactamente igual a cero.',
      'Que el número tiene infinitas cifras significativas.',
    ],
    'La cota de media unidad valida la convención de redondeo a $n$ cifras.',
  );

  const guia: EtapaPractica[] = [
    {
      titulo: 'Identificar la primera cifra significativa',
      explicacion: `Ubica el primer dígito no nulo de $x = ${texNum(caso.valor, 8)}$ y cuenta $n = ${caso.cifras}$ cifras significativas desde ahí.`,
      cuentas: [
        cuenta('Valor original', `x = ${numero(caso.valor, 10)}${u}`),
        cuenta('Cifras pedidas', `n = ${caso.cifras}`),
      ],
      resultado: `Primera cifra = ${primero}`,
      pregunta: qPrimero,
    },
    {
      titulo: 'Aplicar el redondeo a n cifras',
      explicacion: `Observa el dígito siguiente a la cifra número $${caso.cifras}$ para obtener $\\tilde{x} = \\operatorname{fl}_{${caso.cifras}}(x)$.`,
      cuentas: [cuenta('Valor redondeado', `x̃ = ${numero(r.redondeado, 10)}${u}`)],
      resultado: `x̃ = ${numero(r.redondeado, 10)}${u}`,
      pregunta: qRedondeado,
    },
    {
      titulo: 'Calcular el error absoluto',
      explicacion: 'Mide la separación directa respecto al valor original mediante $E_a = |x - \\tilde{x}|$.',
      cuentas: [cuenta('Error absoluto', `Ea = |${numero(caso.valor, 10)} − ${numero(r.redondeado, 10)}|`)],
      resultado: `Ea = ${numero(r.errorAbsoluto, 10)}${u}`,
      pregunta: qErrAbs,
    },
    {
      titulo: 'Normalizar con el error relativo',
      explicacion: 'Divide el error absoluto entre la magnitud original: $E_r = \\frac{E_a}{|x|}$ y $E_{\\%} = 100 \\cdot E_r$.',
      cuentas: [
        fraccion('Error relativo', numero(r.errorAbsoluto, 10), numero(Math.abs(caso.valor), 10)),
        cuenta('Porcentual', `E% = ${porcentaje(r.errorRelativo)}`),
      ],
      resultado: `Er = ${relativoTexto(r.errorRelativo, 8)}`,
      pregunta: qErrRel,
    },
    {
      titulo: 'Comprobar media unidad de la última cifra',
      explicacion: `Compara $E_a$ con la cota teórica $\\frac{1}{2} \\cdot 10^{${exp}} = ${texNum(lim, 10)}$${u}.`,
      cuentas: [fraccion('Cota de media unidad', `10^(${exp})`, '2')],
      resultado: `Ea ≤ ${numero(lim, 10)}${u}`,
      pregunta: qCriterioFinal,
    },
  ];

  const cuestionario: PreguntaPractica[] = [
    qCifras,
    qPrimero,
    qRedondeado,
    qErrAbs,
    qErrRel,
    qErrPct,
    qCota,
    qCeros,
    qRedondeoVsTrunc,
    qCadena,
    qCriterioFinal,
  ];

  return { guia, cuestionario };
}

function construirCasoCifras(caso: CasoCifras): EjercicioModulo0Banco {
  const r = redondearCifrasSignificativas(caso.valor, caso.cifras);
  const u = caso.unidad ? ` ${caso.unidad}` : '';
  const lim = mediaUnidad(r.redondeado, caso.cifras);
  const exp = Math.floor(Math.log10(Math.abs(r.redondeado))) - (caso.cifras - 1);
  const { guia, cuestionario } = guiaYCuestionarioCifras(caso, r);

  const planteamiento = `Redondea $${texNum(caso.valor, 8)}$${u} a $${caso.cifras}$ cifras significativas y determina el error absoluto $E_a = |x - \\tilde{x}|$.`;

  const extraccion: ExtraccionDatosError | undefined =
    caso.tipo === 'casuistica'
      ? {
          busqueda: `La lectura del ${caso.instrumento ?? 'instrumento'} y las cifras confiables garantizadas.`,
          datos: [
            { simbolo: `$${caso.simbolo ?? 'x'}$`, valor: `$${texNum(caso.valor, 8)}$${u}`, queEs: caso.magnitud ?? 'lectura directa' },
            { simbolo: '$n$', valor: `$${caso.cifras}$`, queEs: 'cifras significativas confiables' },
          ],
          formulacion: `Redondear $${caso.simbolo ?? 'x'}$ a $n = ${caso.cifras}$ cifras y evaluar $E_a = |x - \\tilde{x}|$ y $E_r = \\frac{E_a}{|x|}$.`,
        }
      : undefined;

  const enunciado =
    caso.tipo === 'casuistica'
      ? `Un ${caso.instrumento ?? 'instrumento'} registra una ${caso.magnitud ?? 'magnitud'} de $${texNum(caso.valor, 8)}$${u}, pero su especificación solo respalda $${caso.cifras}$ cifras significativas. Reporta la lectura redondeada sin aparentar precisión extra.`
      : undefined;

  return {
    id: caso.id,
    titulo: caso.titulo,
    tipo: caso.tipo,
    enunciado,
    planteamiento,
    ecuacion: planteamiento,
    parametros: [
      { etiqueta: 'Valor original', valor: `$${texNum(caso.valor, 8)}$${u}` },
      { etiqueta: 'Cifras significativas', valor: `$${caso.cifras}$` },
    ],
    extraccion,
    interpretacion: `Se conservan exactamente $n = ${caso.cifras}$ dígitos desde la primera cifra no nula; el error mide cuánto se desplaza $\\tilde{x}$ respecto de $x$.`,
    pasos: [
      `Contar $${caso.cifras}$ cifras significativas desde el primer dígito no nulo de $${texNum(caso.valor, 8)}$.`,
      `Evaluar la cifra siguiente para obtener el valor redondeado $\\tilde{x} = ${texNum(r.redondeado, 10)}$${u}.`,
      `Calcular el error absoluto $E_a = |${texNum(caso.valor, 8)} - ${texNum(r.redondeado, 10)}| = ${texNum(r.errorAbsoluto, 10)}$${u}.`,
      `Calcular el error relativo $E_r = \\frac{${texNum(r.errorAbsoluto, 8)}}{${texNum(Math.abs(caso.valor), 8)}} \\approx ${texNum(r.errorRelativo, 8)}$ ($${texNum(r.errorPorcentual, 4)}\\%$).`,
    ],
    algoritmo: `Se escala $x$ a la potencia $10^{${exp}}$, se redondea a $${caso.cifras}$ cifras significativas y se evalúa $E_r = \\frac{|x - \\tilde{x}|}{|x|}$.`,
    criterio: `El error absoluto $E_a = ${texNum(r.errorAbsoluto, 10)}$${u} no supera media unidad de la última cifra: $\\frac{1}{2} \\cdot 10^{${exp}} = ${texNum(lim, 10)}$${u}.`,
    conclusion: `El valor redondeado es $\\tilde{x} = ${texNum(r.redondeado, 10)}$${u}, con $E_a = ${texNum(r.errorAbsoluto, 10)}$${u} y $E_{\\%} \\approx ${texNum(r.errorPorcentual, 4)}\\%$.`,
    tabla: { columnas: COLUMNAS_CIFRAS, filas: [filaCifras(caso.valor, r)] },
    pista: `Empieza a contar desde el primer dígito distinto de cero de $${texNum(caso.valor, 8)}$ y observa la cifra número $${caso.cifras + 1}$.`,
    cuestionario,
    resolucion: {
      valorCorrecto: r.redondeado,
      tolerancia: toleranciaPara(r.redondeado, 1e-9),
      etiqueta: 'Valor redondeado',
      ...(caso.unidad ? { unidad: caso.unidad } : {}),
      respuestaFinalTexto: `$${texNum(r.redondeado, 10)}$${u}`,
    },
    formatoRespuesta: 'escalar',
    guia,
  };
}

/* ================================================================== */
/* 2. Error absoluto, relativo y porcentual                           */
/* ================================================================== */

type ObjetivoError = 'errorAbsoluto' | 'errorRelativo' | 'errorPorcentual';

interface CasoErrores {
  id: string;
  titulo: string;
  tipo: 'numerico' | 'casuistica';
  verdadero: number;
  aproximado: number;
  objetivo: ObjetivoError;
  unidad?: string;
  simbolo?: string;
  contexto?: string;
}

const CASOS_ERRORES_BASE: Record<string, Omit<CasoErrores, 'id' | 'titulo' | 'tipo'>> = {
  'errores-ejercicio-1': { verdadero: 5, aproximado: 4.9, objetivo: 'errorAbsoluto' },
  'errores-ejercicio-2': { verdadero: 0.008, aproximado: 0.0082, objetivo: 'errorPorcentual' },
  'errores-ejercicio-3': {
    verdadero: 343,
    aproximado: 340,
    objetivo: 'errorAbsoluto',
    unidad: 'm/s',
    simbolo: 'v',
    contexto: 'velocidad del sonido',
  },
};

const CASOS_ERRORES_NUEVOS: readonly CasoErrores[] = [
  { id: 'errores-banco-1', titulo: 'Error absoluto de $2.7183$ frente a $2.72$', tipo: 'numerico', verdadero: 2.7183, aproximado: 2.72, objetivo: 'errorAbsoluto' },
  { id: 'errores-banco-2', titulo: 'Error porcentual de $1.4142$ frente a $1.41$', tipo: 'numerico', verdadero: 1.4142, aproximado: 1.41, objetivo: 'errorPorcentual' },
  { id: 'errores-banco-3', titulo: 'Error relativo de $250$ frente a $247.5$', tipo: 'numerico', verdadero: 250, aproximado: 247.5, objetivo: 'errorRelativo' },
  { id: 'errores-banco-4', titulo: 'Error absoluto con referencia negativa: $-12.5$ y $-12.2$', tipo: 'numerico', verdadero: -12.5, aproximado: -12.2, objetivo: 'errorAbsoluto' },
  { id: 'errores-banco-5', titulo: 'Error porcentual de $0.04$ frente a $0.041$', tipo: 'numerico', verdadero: 0.04, aproximado: 0.041, objetivo: 'errorPorcentual' },
  { id: 'errores-banco-6', titulo: 'Error relativo de $1200$ frente a $1194$', tipo: 'numerico', verdadero: 1200, aproximado: 1194, objetivo: 'errorRelativo' },
  { id: 'errores-banco-7', titulo: 'Error absoluto de $\\frac{22}{7}$ frente a $3.1416$', tipo: 'numerico', verdadero: 3.1416, aproximado: 3.1429, objetivo: 'errorAbsoluto' },
  { id: 'errores-banco-8', titulo: 'Error porcentual de $0.6931$ frente a $0.7$', tipo: 'numerico', verdadero: 0.6931, aproximado: 0.7, objetivo: 'errorPorcentual' },
  { id: 'errores-banco-9', titulo: 'Error relativo de $-8.0$ frente a $-8.2$', tipo: 'numerico', verdadero: -8.0, aproximado: -8.2, objetivo: 'errorRelativo' },
  { id: 'errores-banco-10', titulo: 'Error absoluto de $0.0025$ frente a $0.00245$', tipo: 'numerico', verdadero: 0.0025, aproximado: 0.00245, objetivo: 'errorAbsoluto' },
  {
    id: 'errores-banco-11',
    titulo: 'Manómetro industrial: $101.2$ frente a $101.325$ kPa',
    tipo: 'casuistica',
    verdadero: 101.325,
    aproximado: 101.2,
    objetivo: 'errorAbsoluto',
    unidad: 'kPa',
    simbolo: 'P',
    contexto: 'presión barométrica calibrada',
  },
  {
    id: 'errores-banco-12',
    titulo: 'Amperímetro: $0.495$ frente a $0.500$ A',
    tipo: 'casuistica',
    verdadero: 0.5,
    aproximado: 0.495,
    objetivo: 'errorPorcentual',
    unidad: 'A',
    simbolo: 'I',
    contexto: 'corriente eléctrica de referencia',
  },
  {
    id: 'errores-banco-13',
    titulo: 'Densidad del aluminio: $2.68$ frente a $2.70$ g/cm³',
    tipo: 'casuistica',
    verdadero: 2.7,
    aproximado: 2.68,
    objetivo: 'errorRelativo',
    unidad: 'g/cm³',
    simbolo: '\\rho',
    contexto: 'densidad de referencia del material',
  },
  {
    id: 'errores-banco-14',
    titulo: 'Aceleración gravitacional: $9.81$ frente a $9.80665$ m/s²',
    tipo: 'casuistica',
    verdadero: 9.80665,
    aproximado: 9.81,
    objetivo: 'errorPorcentual',
    unidad: 'm/s²',
    simbolo: 'g',
    contexto: 'gravedad estándar',
  },
  {
    id: 'errores-banco-15',
    titulo: 'Resistencia patrón: $472$ frente a $470$ $\\Omega$',
    tipo: 'casuistica',
    verdadero: 470,
    aproximado: 472,
    objetivo: 'errorAbsoluto',
    unidad: 'Ω',
    simbolo: 'R',
    contexto: 'resistencia nominal de laboratorio',
  },
  {
    id: 'errores-banco-16',
    titulo: 'Caudal de bomba: $12.3$ frente a $12.5$ L/min',
    tipo: 'casuistica',
    verdadero: 12.5,
    aproximado: 12.3,
    objetivo: 'errorPorcentual',
    unidad: 'L/min',
    simbolo: 'Q',
    contexto: 'caudal nominal del banco hidráulico',
  },
  {
    id: 'errores-banco-17',
    titulo: 'Masa patrón: $199.7$ frente a $200.0$ g',
    tipo: 'casuistica',
    verdadero: 200,
    aproximado: 199.7,
    objetivo: 'errorRelativo',
    unidad: 'g',
    simbolo: 'm',
    contexto: 'masa certificada',
  },
  {
    id: 'errores-banco-18',
    titulo: 'Concentración molar: $0.246$ frente a $0.250$ mol/L',
    tipo: 'casuistica',
    verdadero: 0.25,
    aproximado: 0.246,
    objetivo: 'errorPorcentual',
    unidad: 'mol/L',
    simbolo: 'c',
    contexto: 'concentración de titulación patrón',
  },
  {
    id: 'errores-banco-19',
    titulo: 'Longitud mecanizada: $84.85$ frente a $85.00$ mm',
    tipo: 'casuistica',
    verdadero: 85,
    aproximado: 84.85,
    objetivo: 'errorAbsoluto',
    unidad: 'mm',
    simbolo: 'L',
    contexto: 'cota nominal de diseño',
  },
  {
    id: 'errores-banco-20',
    titulo: 'Frecuencia de oscilador: $59.88$ frente a $60.00$ Hz',
    tipo: 'casuistica',
    verdadero: 60,
    aproximado: 59.88,
    objetivo: 'errorPorcentual',
    unidad: 'Hz',
    simbolo: 'f',
    contexto: 'frecuencia nominal de red',
  },
  {
    id: 'errores-banco-21',
    titulo: 'Energía específica: $4180$ frente a $4184$ J/(kg·K)',
    tipo: 'casuistica',
    verdadero: 4184,
    aproximado: 4180,
    objetivo: 'errorRelativo',
    unidad: 'J/(kg·K)',
    simbolo: 'c_p',
    contexto: 'calor específico tabulado',
  },
];

function filaErrores(r: ResultadoErrores): Record<string, number | string> {
  return {
    verdadero: numero(r.verdadero, 10),
    aproximado: numero(r.aproximado, 10),
    errorAbs: numero(r.errorAbsoluto, 10),
    errorRel: relativoTexto(r.errorRelativo, 8),
    errorPct: porcentaje(r.errorRelativo),
  };
}

function guiaYCuestionarioErrores(
  caso: CasoErrores,
  r: ResultadoErrores,
): { guia: EtapaPractica[]; cuestionario: PreguntaPractica[] } {
  const u = caso.unidad ? ` ${caso.unidad}` : '';

  const qRef = preguntaEscalar(
    'b-err-ref',
    '¿Cuál es el valor de referencia $\\bar{x}$ en este problema?',
    r.verdadero,
    `El valor de referencia declarado es $\\bar{x} = ${texNum(r.verdadero, 8)}$${u}.`,
    caso.unidad ?? '',
    8,
  );

  const qAprox = preguntaEscalar(
    'b-err-aprox',
    '¿Cuál es el valor aproximado o medido $x$?',
    r.aproximado,
    `La aproximación evaluada es $x = ${texNum(r.aproximado, 8)}$${u}.`,
    caso.unidad ?? '',
    8,
  );

  const qAbs = preguntaEscalar(
    'b-err-abs',
    '¿Cuánto vale el error absoluto $E_a = |x - \\bar{x}|$?',
    r.errorAbsoluto,
    `Se calcula $E_a = |${texNum(r.aproximado, 8)} - ${texNum(r.verdadero, 8)}| = ${texNum(r.errorAbsoluto, 10)}$${u}.`,
    caso.unidad ?? '',
    10,
  );

  const qRel = preguntaEscalar(
    'b-err-rel',
    '¿Cuánto vale el error relativo $E_r = \\frac{E_a}{|\\bar{x}|}$ en forma decimal?',
    r.errorRelativo,
    `Dividiendo entre $|\\bar{x}|$: $E_r = \\frac{${texNum(r.errorAbsoluto, 8)}}{${texNum(Math.abs(r.verdadero), 8)}} \\approx ${texNum(r.errorRelativo, 8)}$.`,
    '',
    8,
  );

  const qPct = preguntaEscalar(
    'b-err-pct',
    '¿Cuánto vale el error porcentual $E_{\\%} = 100 \\cdot E_r$?',
    r.errorPorcentual,
    `Multiplicando por $100$: $E_{\\%} = 100 \\cdot \\frac{E_a}{|\\bar{x}|} \\approx ${texNum(r.errorPorcentual, 4)}\\%$.`,
    '%',
    4,
  );

  const qDenominador = pregunta4(
    'b-err-denom',
    '¿Por cuál magnitud se divide al calcular el error relativo $E_r$?',
    'Por $|\\bar{x}|$, el valor absoluto de la referencia.',
    [
      'Por $|x|$, el valor absoluto de la aproximación.',
      'Por $E_a$, el error absoluto.',
      'Por $100$, independientemente de la escala.',
    ],
    'El error relativo normaliza la diferencia respecto a la magnitud de referencia: $E_r = \\frac{|x - \\bar{x}|}{|\\bar{x}|}$.',
  );

  const qSigno = pregunta4(
    'b-err-signo',
    '¿Puede resultar negativo el error absoluto $E_a = |x - \\bar{x}|$?',
    'No; el valor absoluto garantiza $E_a \\ge 0$ sin importar si $x < \\bar{x}$ o $x > \\bar{x}$.',
    [
      'Sí, siempre que la aproximación sea menor que la referencia.',
      'Sí, cuando la referencia es negativa.',
      'Solo cuando se multiplica por $100$.',
    ],
    'El signo indica si la aproximación subestima o sobreestima, pero $E_a$ mide la distancia y es no negativo.',
  );

  const qCero = pregunta4(
    'b-err-cero',
    '¿Qué sucede con el error relativo si la referencia es $\\bar{x} = 0$?',
    'Queda indeterminado porque no existe escala distinta de cero para dividir.',
    [
      'Siempre vale $0$.',
      'Se reemplaza $\\bar{x}$ por $1$.',
      'Coincide exactamente con el error porcentual.',
    ],
    'La expresión $\\frac{E_a}{|\\bar{x}|}$ exige $\\bar{x} \\ne 0$.',
  );

  const qUnidades = pregunta4(
    'b-err-unidades',
    '¿Qué unidades tiene el error relativo $E_r$ comparado con $E_a$?',
    '$E_r$ es adimensional; $E_a$ conserva las unidades físicas del dato.',
    [
      'Ambos tienen las unidades del cuadrado de $\\bar{x}$.',
      '$E_a$ es adimensional y $E_r$ conserva la unidad.',
      'Ninguno tiene significado en mediciones físicas.',
    ],
    'Al dividir $\\frac{E_a}{|\\bar{x}|}$, las unidades del numerador y del denominador se cancelan.',
  );

  const qComparacion = pregunta4(
    'b-err-comparar',
    '¿Qué medida permite comparar la precisión entre dos escalas muy distintas (por ejemplo gramos frente a toneladas)?',
    'El error relativo $E_r$ (o porcentual $E_{\\%}$).',
    [
      'Únicamente el error absoluto $E_a$.',
      'La suma $\\bar{x} + x$.',
      'El producto $E_a \\cdot \\bar{x}$.',
    ],
    'El mismo error absoluto de $1\\text{ g}$ pesa mucho en $10\\text{ g}$ ($10\\%$) y muy poco en $1000\\text{ g}$ ($0.1\\%$).',
  );

  const qOrden = pregunta4(
    'b-err-orden',
    '¿Qué relación existe entre $E_r$ y $E_{\\%}$?',
    '$E_{\\%} = 100 \\cdot E_r$.',
    [
      '$E_{\\%} = \\frac{E_r}{100}$.',
      '$E_{\\%} = E_a \\cdot |\\bar{x}|$.',
      '$E_{\\%} = \\frac{|\\bar{x}|}{E_a}$.',
    ],
    'El error porcentual expresa el cociente relativo por cada $100$ unidades.',
  );

  const guia: EtapaPractica[] = [
    {
      titulo: 'Declarar referencia y aproximación',
      explicacion: `Identifica el valor verdadero o patrón $\\bar{x} = ${texNum(r.verdadero, 8)}$${u} y la aproximación $x = ${texNum(r.aproximado, 8)}$${u}.`,
      cuentas: [
        cuenta('Referencia', `x̄ = ${numero(r.verdadero, 10)}${u}`),
        cuenta('Aproximación', `x = ${numero(r.aproximado, 10)}${u}`),
      ],
      resultado: `x̄ = ${numero(r.verdadero, 10)}${u}`,
      pregunta: qRef,
    },
    {
      titulo: 'Calcular el error absoluto',
      explicacion: 'Evalúa la distancia entre ambos valores mediante $E_a = |x - \\bar{x}|$.',
      cuentas: [cuenta('Diferencia absoluta', `Ea = |${numero(r.aproximado, 10)} − ${numero(r.verdadero, 10)}|`)],
      resultado: `Ea = ${numero(r.errorAbsoluto, 10)}${u}`,
      pregunta: qAbs,
    },
    {
      titulo: 'Calcular el error relativo',
      explicacion: 'Normaliza el error absoluto dividiendo entre $|\\bar{x}|$: $E_r = \\frac{E_a}{|\\bar{x}|}$.',
      cuentas: [fraccion('Error relativo', numero(r.errorAbsoluto, 10), numero(Math.abs(r.verdadero), 10))],
      resultado: `Er = ${relativoTexto(r.errorRelativo, 8)}`,
      pregunta: qDenominador,
    },
    {
      titulo: 'Expresar el error porcentual',
      explicacion: 'Multiplica el cociente relativo por $100$ para leerlo en porcentaje: $E_{\\%} = 100 \\cdot E_r$.',
      cuentas: [cuenta('Error porcentual', `E% = 100 · ${relativoTexto(r.errorRelativo, 8)}`)],
      resultado: `E% = ${porcentaje(r.errorRelativo)}`,
      pregunta: qPct,
    },
    {
      titulo: 'Interpretar escala y unidades',
      explicacion: `El error absoluto $E_a$ conserva la unidad física, mientras que $E_r = \\frac{E_a}{|\\bar{x}|}$ es adimensional y permite comparar magnitudes distintas.`,
      cuentas: [cuenta('Comparación', `Ea = ${numero(r.errorAbsoluto, 8)}${u} · E% = ${porcentaje(r.errorRelativo)}`)],
      resultado: `E% = ${porcentaje(r.errorRelativo)}`,
      pregunta: qUnidades,
    },
  ];

  const cuestionario: PreguntaPractica[] = [
    qRef,
    qAprox,
    qAbs,
    qRel,
    qPct,
    qDenominador,
    qSigno,
    qCero,
    qUnidades,
    qComparacion,
    qOrden,
  ];

  return { guia, cuestionario };
}

function construirCasoErrores(caso: CasoErrores): EjercicioModulo0Banco {
  const r = calcularErrores(caso.verdadero, caso.aproximado);
  const u = caso.unidad ? ` ${caso.unidad}` : '';
  const { guia, cuestionario } = guiaYCuestionarioErrores(caso, r);

  const valorObjetivo =
    caso.objetivo === 'errorAbsoluto'
      ? r.errorAbsoluto
      : caso.objetivo === 'errorRelativo'
        ? r.errorRelativo
        : r.errorPorcentual;

  const etiquetaObjetivo =
    caso.objetivo === 'errorAbsoluto'
      ? 'Error absoluto'
      : caso.objetivo === 'errorRelativo'
        ? 'Error relativo'
        : 'Error porcentual';

  const unidadObjetivo =
    caso.objetivo === 'errorAbsoluto' ? caso.unidad : caso.objetivo === 'errorPorcentual' ? '%' : undefined;

  const textoFinal =
    caso.objetivo === 'errorAbsoluto'
      ? `$E_a = ${texNum(r.errorAbsoluto, 10)}$${u}`
      : caso.objetivo === 'errorRelativo'
        ? `$E_r = ${texNum(r.errorRelativo, 8)}$`
        : `$E_{\\%} = ${texNum(r.errorPorcentual, 4)}\\%$`;

  const planteamiento = `Con referencia $\\bar{x} = ${texNum(r.verdadero, 8)}$${u} y aproximación $x = ${texNum(r.aproximado, 8)}$${u}, calcula el ${etiquetaObjetivo.toLowerCase()} usando $E_a = |x - \\bar{x}|$, $E_r = \\frac{E_a}{|\\bar{x}|}$ y $E_{\\%} = 100 \\cdot E_r$.`;

  const extraccion: ExtraccionDatosError | undefined =
    caso.tipo === 'casuistica'
      ? {
          busqueda: `La ${caso.contexto ?? 'referencia patrón'} y la lectura obtenida en el ensayo.`,
          datos: [
            { simbolo: `$\\bar{${caso.simbolo ?? 'x'}}$`, valor: `$${texNum(r.verdadero, 8)}$${u}`, queEs: 'valor de referencia' },
            { simbolo: `$${caso.simbolo ?? 'x'}$`, valor: `$${texNum(r.aproximado, 8)}$${u}`, queEs: 'medición o aproximación' },
          ],
          formulacion: `Calcular $E_a = |x - \\bar{x}|$, $E_r = \\frac{E_a}{|\\bar{x}|}$ y $E_{\\%} = 100 \\cdot \\frac{E_a}{|\\bar{x}|}$.`,
        }
      : undefined;

  const enunciado =
    caso.tipo === 'casuistica'
      ? `En una medición de ${caso.contexto ?? 'laboratorio'}, el valor de referencia es $${texNum(r.verdadero, 8)}$${u} y el instrumento marca $${texNum(r.aproximado, 8)}$${u}. Determina el ${etiquetaObjetivo.toLowerCase()} de la lectura.`
      : undefined;

  return {
    id: caso.id,
    titulo: caso.titulo,
    tipo: caso.tipo,
    enunciado,
    planteamiento,
    ecuacion: planteamiento,
    parametros: [
      { etiqueta: 'Valor de referencia', valor: `$${texNum(r.verdadero, 8)}$${u}` },
      { etiqueta: 'Aproximación', valor: `$${texNum(r.aproximado, 8)}$${u}` },
    ],
    extraccion,
    interpretacion: `El error absoluto $E_a = ${texNum(r.errorAbsoluto, 10)}$${u} mide la desviación en unidades del problema; el relativo $E_r = \\frac{E_a}{|\\bar{x}|}$ la expresa respecto a la magnitud de referencia.`,
    pasos: [
      `Calcular $E_a = |${texNum(r.aproximado, 8)} - ${texNum(r.verdadero, 8)}| = ${texNum(r.errorAbsoluto, 10)}$${u}.`,
      `Normalizar: $E_r = \\frac{${texNum(r.errorAbsoluto, 8)}}{${texNum(Math.abs(r.verdadero), 8)}} \\approx ${texNum(r.errorRelativo, 8)}$.`,
      `Multiplicar por $100$: $E_{\\%} \\approx ${texNum(r.errorPorcentual, 4)}\\%$.`,
    ],
    algoritmo: '$E_a = |x - \\bar{x}|$, $E_r = \\frac{E_a}{|\\bar{x}|}$ y $E_{\\%} = 100 \\cdot E_r$.',
    criterio: `La aproximación difiere en $${texNum(r.errorPorcentual, 4)}\\%$ respecto de la referencia $\\bar{x}$.`,
    conclusion: `Se obtiene $E_a = ${texNum(r.errorAbsoluto, 10)}$${u}, $E_r \\approx ${texNum(r.errorRelativo, 8)}$ y $E_{\\%} \\approx ${texNum(r.errorPorcentual, 4)}\\%$.`,
    tabla: { columnas: COLUMNAS_ERRORES, filas: [filaErrores(r)] },
    pista: `Recuerda dividir siempre entre $|\\bar{x}| = ${texNum(Math.abs(r.verdadero), 8)}$ y no entre la aproximación.`,
    cuestionario,
    resolucion: {
      valorCorrecto: valorObjetivo,
      tolerancia: toleranciaPara(valorObjetivo, 1e-7),
      etiqueta: etiquetaObjetivo,
      ...(unidadObjetivo ? { unidad: unidadObjetivo } : {}),
      respuestaFinalTexto: textoFinal,
    },
    formatoRespuesta: 'escalar',
    guia,
  };
}

/* ================================================================== */
/* 3. Series de Taylor de e^x                                         */
/* ================================================================== */

type ObjetivoTaylor = 'suma' | 'errorAbsoluto' | 'cotaResto';

interface CasoTaylor {
  id: string;
  titulo: string;
  tipo: 'numerico' | 'casuistica';
  x: number;
  centro: number;
  grado: number;
  objetivo: ObjetivoTaylor;
  contexto?: string;
}

const CASOS_TAYLOR_BASE: Record<string, Omit<CasoTaylor, 'id' | 'titulo' | 'tipo'>> = {
  'taylor-ejercicio-1': { x: 0.5, centro: 0, grado: 3, objetivo: 'suma' },
  'taylor-ejercicio-2': { x: -1, centro: 0, grado: 4, objetivo: 'suma' },
  'taylor-ejercicio-3': {
    x: 2,
    centro: 0,
    grado: 4,
    objetivo: 'cotaResto',
    contexto: 'acotación del resto de Lagrange',
  },
};

const CASOS_TAYLOR_NUEVOS: readonly CasoTaylor[] = [
  { id: 'taylor-banco-1', titulo: 'Aproximar $e^{0.2}$ con grado $2$', tipo: 'numerico', x: 0.2, centro: 0, grado: 2, objetivo: 'suma' },
  { id: 'taylor-banco-2', titulo: 'Aproximar $e^{0.4}$ con grado $3$', tipo: 'numerico', x: 0.4, centro: 0, grado: 3, objetivo: 'suma' },
  { id: 'taylor-banco-3', titulo: 'Aproximar $e^{-0.4}$ con grado $3$', tipo: 'numerico', x: -0.4, centro: 0, grado: 3, objetivo: 'suma' },
  { id: 'taylor-banco-4', titulo: 'Error absoluto de $e^{0.8}$ en grado $4$', tipo: 'numerico', x: 0.8, centro: 0, grado: 4, objetivo: 'errorAbsoluto' },
  { id: 'taylor-banco-5', titulo: 'Cota del resto para $e^{1.2}$ con grado $4$', tipo: 'numerico', x: 1.2, centro: 0, grado: 4, objetivo: 'cotaResto' },
  { id: 'taylor-banco-6', titulo: 'Aproximar $e^{-0.8}$ con grado $4$', tipo: 'numerico', x: -0.8, centro: 0, grado: 4, objetivo: 'suma' },
  { id: 'taylor-banco-7', titulo: 'Aproximar $e^{1.0}$ con grado $5$', tipo: 'numerico', x: 1.0, centro: 0, grado: 5, objetivo: 'suma' },
  { id: 'taylor-banco-8', titulo: 'Cota del resto para $e^{-0.5}$ con grado $3$', tipo: 'numerico', x: -0.5, centro: 0, grado: 3, objetivo: 'cotaResto' },
  { id: 'taylor-banco-9', titulo: 'Error absoluto de $e^{0.3}$ en grado $2$', tipo: 'numerico', x: 0.3, centro: 0, grado: 2, objetivo: 'errorAbsoluto' },
  { id: 'taylor-banco-10', titulo: 'Aproximar $e^{-1.2}$ con grado $5$', tipo: 'numerico', x: -1.2, centro: 0, grado: 5, objetivo: 'suma' },
  {
    id: 'taylor-banco-11',
    titulo: 'Interés continuo: estimar $e^{0.15}$ con grado $2$',
    tipo: 'casuistica',
    x: 0.15,
    centro: 0,
    grado: 2,
    objetivo: 'suma',
    contexto: 'capitalización continua a corto plazo',
  },
  {
    id: 'taylor-banco-12',
    titulo: 'Decaimiento radiactivo: $e^{-0.25}$ con grado $3$',
    tipo: 'casuistica',
    x: -0.25,
    centro: 0,
    grado: 3,
    objetivo: 'suma',
    contexto: 'fracción de masa remanente',
  },
  {
    id: 'taylor-banco-13',
    titulo: 'Descarga RC: error en $e^{-0.6}$ con grado $4$',
    tipo: 'casuistica',
    x: -0.6,
    centro: 0,
    grado: 4,
    objetivo: 'errorAbsoluto',
    contexto: 'respuesta transitoria de un circuito RC',
  },
  {
    id: 'taylor-banco-14',
    titulo: 'Crecimiento bacteriano: cota para $e^{0.9}$ en grado $4$',
    tipo: 'casuistica',
    x: 0.9,
    centro: 0,
    grado: 4,
    objetivo: 'cotaResto',
    contexto: 'factor de crecimiento poblacional',
  },
  {
    id: 'taylor-banco-15',
    titulo: 'Atenuación óptica: $e^{-0.3}$ con grado $3$',
    tipo: 'casuistica',
    x: -0.3,
    centro: 0,
    grado: 3,
    objetivo: 'suma',
    contexto: 'transmisión en un medio absorbente',
  },
  {
    id: 'taylor-banco-16',
    titulo: 'Enfriamiento de Newton: cota para $e^{-0.7}$ en grado $3$',
    tipo: 'casuistica',
    x: -0.7,
    centro: 0,
    grado: 3,
    objetivo: 'cotaResto',
    contexto: 'enfriamiento térmico en laboratorio',
  },
  {
    id: 'taylor-banco-17',
    titulo: 'Amplificación exponencial: $e^{1.4}$ con grado $5$',
    tipo: 'casuistica',
    x: 1.4,
    centro: 0,
    grado: 5,
    objetivo: 'suma',
    contexto: 'ganancia de una etapa exponencial',
  },
  {
    id: 'taylor-banco-18',
    titulo: 'Probabilidad de Poisson: $e^{-1.5}$ con grado $5$',
    tipo: 'casuistica',
    x: -1.5,
    centro: 0,
    grado: 5,
    objetivo: 'suma',
    contexto: 'probabilidad de cero eventos',
  },
  {
    id: 'taylor-banco-19',
    titulo: 'Presión barométrica: error en $e^{-0.2}$ con grado $2$',
    tipo: 'casuistica',
    x: -0.2,
    centro: 0,
    grado: 2,
    objetivo: 'errorAbsoluto',
    contexto: 'modelo exponencial de atmósfera',
  },
  {
    id: 'taylor-banco-20',
    titulo: 'Demanda térmica: cota para $e^{1.6}$ en grado $6$',
    tipo: 'casuistica',
    x: 1.6,
    centro: 0,
    grado: 6,
    objetivo: 'cotaResto',
    contexto: 'factor de demanda energética',
  },
  {
    id: 'taylor-banco-21',
    titulo: 'Cinética de reacción: $e^{0.75}$ con grado $4$',
    tipo: 'casuistica',
    x: 0.75,
    centro: 0,
    grado: 4,
    objetivo: 'suma',
    contexto: 'factor cinético de Arrhenius normalizado',
  },
];

function filaTermino(t: TerminoTaylor): Record<string, number | string> {
  return {
    k: String(t.k),
    termino: numero(t.termino, 10),
    suma: numero(t.acumulado, 10),
    errorAbs: numero(t.errorAbsoluto, 8),
  };
}

function guiaYCuestionarioTaylor(
  caso: CasoTaylor,
  r: ResultadoTaylor,
): { guia: EtapaPractica[]; cuestionario: PreguntaPractica[] } {
  const ultimo = r.terminos[r.terminos.length - 1];
  const extMax = Math.max(caso.x, caso.centro);
  const h = caso.x - caso.centro;

  const qCantTerminos = pregunta4(
    'b-tay-cant',
    `Si el polinomio de Taylor tiene grado $n = ${caso.grado}$, ¿cuántos términos se suman desde $k = 0$?`,
    `$${caso.grado + 1}$ términos.`,
    [`$${caso.grado}$ términos.`, `$${caso.grado + 2}$ términos.`, `$${Math.max(1, caso.grado - 1)}$ términos.`],
    `La suma va de $k = 0$ a $k = ${caso.grado}$, por lo que incluye $n + 1 = ${caso.grado + 1}$ términos.`,
  );

  const qUltimoTermino = preguntaEscalar(
    'b-tay-ultimo',
    `¿Cuál es el aporte del último término $k = ${caso.grado}$, $\\frac{(x - a)^{${caso.grado}}}{${caso.grado}!}$?`,
    ultimo.termino,
    `Para $k = ${caso.grado}$, $\\frac{(${texNum(h, 4)})^{${caso.grado}}}{${caso.grado}!} \\approx ${texNum(ultimo.termino, 8)}$.`,
    '',
    8,
  );

  const qSuma = preguntaEscalar(
    'b-tay-suma',
    `¿Cuál es la suma acumulada $P_{${caso.grado}}(${texNum(caso.x, 4)})$ hasta grado $${caso.grado}$?`,
    r.suma,
    `Sumando los $${caso.grado + 1}$ términos desde $k = 0$ hasta $k = ${caso.grado}$ se obtiene $P_{${caso.grado}}(${texNum(caso.x, 4)}) \\approx ${texNum(r.suma, 8)}$.`,
    '',
    8,
  );

  const qErrAbs = preguntaEscalar(
    'b-tay-abs',
    `¿Cuál es el error absoluto observado $|e^{${texNum(caso.x, 4)}} - P_{${caso.grado}}(${texNum(caso.x, 4)})|$?`,
    r.errorAbsoluto,
    `Con $e^{${texNum(caso.x, 4)}} \\approx ${texNum(r.real, 8)}$, el error observado es $${texNum(r.errorAbsoluto, 8)}$.`,
    '',
    8,
  );

  const qCota = preguntaEscalar(
    'b-tay-cota',
    `¿Cuál es la cota de Lagrange $|R_{${caso.grado}}| \\le \\frac{e^{\\max(a, x)} |x - a|^{${caso.grado + 1}}}{(${caso.grado + 1})!}$?`,
    r.cotaResto,
    `Evaluando $\\frac{e^{${texNum(extMax, 4)}} \\cdot |${texNum(h, 4)}|^{${caso.grado + 1}}}{(${caso.grado + 1})!}$ se obtiene $${texNum(r.cotaResto, 8)}$.`,
    '',
    8,
  );

  const qExtremo = pregunta4(
    'b-tay-extremo',
    `¿En qué punto del intervalo entre $a = ${texNum(caso.centro, 4)}$ y $x = ${texNum(caso.x, 4)}$ alcanza su máximo la derivada $e^{\\xi}$?`,
    `En $\\xi = ${texNum(extMax, 4)}$, el extremo derecho del intervalo.`,
    [
      `En $\\xi = ${texNum(Math.min(caso.x, caso.centro) - 1, 4)}$, fuera del intervalo.`,
      'Siempre en $\\xi = -1$ por ser función par.',
      'En el punto donde la derivada se anula.',
    ],
    `Como $e^{\\xi}$ es estrictamente creciente, su máximo en $[\\min(a,x), \\max(a,x)]$ está en $\\max(a,x) = ${texNum(extMax, 4)}$.`,
  );

  const qOrden = pregunta4(
    'b-tay-orden',
    `En la cota de Lagrange de grado $n = ${caso.grado}$, ¿qué factorial aparece en el denominador?`,
    `$(${caso.grado + 1})!$`,
    [`$${caso.grado}!$`, `$(${caso.grado + 2})!$`, `$${Math.max(1, caso.grado - 1)}!$`],
    `El resto $R_n(x) = \\frac{f^{(n+1)}(\\xi)(x-a)^{n+1}}{(n+1)!}$ usa la derivada de orden $n + 1 = ${caso.grado + 1}$.`,
  );

  const qSignos = pregunta4(
    'b-tay-signos',
    caso.x < caso.centro
      ? `Con $x - a = ${texNum(h, 4)} < 0$, ¿cómo se comportan los signos de los términos?`
      : `Con $x - a = ${texNum(h, 4)} > 0$, ¿qué signo tienen todos los términos?`,
    caso.x < caso.centro
      ? 'Alternan entre positivo para $k$ par y negativo para $k$ impar.'
      : 'Todos los términos son positivos.',
    [
      caso.x < caso.centro
        ? 'Todos los términos son negativos desde $k = 0$.'
        : 'Alternan de signo en cada término impar.',
      'Son nulos a partir de $k = 2$.',
      'Cambian de signo según el factorial $k!$.',
    ],
    'El signo depende exclusivamente de la potencia $(x - a)^k$, ya que $k! > 0$.',
  );

  const qCotaVsReal = pregunta4(
    'b-tay-cota-real',
    '¿Qué relación debe cumplirse siempre entre el error de truncamiento observado $|R_n|$ y la cota de Lagrange?',
    '$|e^x - P_n(x)| \\le \\text{Cota de Lagrange}$.',
    [
      '$|e^x - P_n(x)|$ siempre supera la cota de Lagrange.',
      'La cota de Lagrange es igual a cero cuando $n \\ge 2$.',
      'El error observado debe ser igual al último término sumado.',
    ],
    'El teorema de Taylor garantiza que la cota es un techo superior del error de truncamiento.',
  );

  const qFuente = pregunta4(
    'b-tay-fuente',
    '¿Qué tipo de error introduce cortar la serie de Taylor en un grado finito $n$?',
    'Error de truncamiento.',
    [
      'Error de desbordamiento por división entre cero.',
      'Error sistemático de calibración instrumental.',
      'Error aleatorio de muestreo.',
    ],
    'Al reemplazar una suma infinita por un polinomio finito queda un resto $R_n(x)$ denominado error de truncamiento.',
  );

  const qDistancia = pregunta4(
    'b-tay-dist',
    '¿Qué pasa con el error de truncamiento si se evalúa $x$ mucho más lejos del centro $a$ manteniendo el mismo grado $n$?',
    'Crece rápidamente porque $|x - a|^{n+1}$ aumenta con la distancia.',
    [
      'Disminuye proporcionalmente a $\\frac{1}{|x - a|}$.',
      'Permanece constante porque solo depende de $n!$.',
      'Desaparece automáticamente al aumentar $x$.',
    ],
    'El polinomio de Taylor es una aproximación local alrededor de $a$; el término $|x - a|^{n+1}$ penaliza alejarse del centro.',
  );

  const guia: EtapaPractica[] = [
    {
      titulo: 'Identificar centro, punto y grado',
      explicacion: `Desarrollamos $e^x$ alrededor de $a = ${texNum(caso.centro, 4)}$ hasta grado $n = ${caso.grado}$ en $x = ${texNum(caso.x, 4)}$, sumando $\\sum_{k=0}^{${caso.grado}} \\frac{(x - a)^k}{k!}$.`,
      cuentas: [
        cuenta('Parámetros', `x = ${numero(caso.x, 6)}, a = ${numero(caso.centro, 6)}, n = ${caso.grado}`),
        cuenta('Paso', `h = x − a = ${numero(h, 6)}`),
      ],
      resultado: `${caso.grado + 1} términos (k = 0..${caso.grado})`,
      pregunta: qCantTerminos,
    },
    {
      titulo: 'Calcular los términos del polinomio',
      explicacion: `Calcula cada aporte $t_k = \\frac{(x - a)^k}{k!}$ desde $k = 0$ hasta $k = ${caso.grado}$.`,
      cuentas: r.terminos.map((t) =>
        fraccion(`Término k = ${t.k}`, `(${numero(h, 6)})^${t.k}`, `${t.k}!`),
      ),
      resultado: `t_${caso.grado} = ${numero(ultimo.termino, 8)}`,
      pregunta: qUltimoTermino,
    },
    {
      titulo: 'Acumular la suma de Taylor',
      explicacion: `Suma los $${caso.grado + 1}$ términos para obtener $P_{${caso.grado}}(${texNum(caso.x, 4)})$.`,
      cuentas: [cuenta('Polinomio de Taylor', `P_${caso.grado}(${numero(caso.x, 6)}) = ${numero(r.suma, 10)}`)],
      resultado: `P_${caso.grado} = ${numero(r.suma, 10)}`,
      pregunta: qSuma,
    },
    {
      titulo: 'Medir el error observado',
      explicacion: `Compara contra la referencia $e^{${texNum(caso.x, 4)}} \\approx ${texNum(r.real, 8)}$ mediante $E_a = |e^x - P_n(x)|$.`,
      cuentas: [cuenta('Error observado', `Ea = |${numero(r.real, 8)} − ${numero(r.suma, 8)}|`)],
      resultado: `Ea = ${numero(r.errorAbsoluto, 8)}`,
      pregunta: qErrAbs,
    },
    {
      titulo: 'Acotar el resto de Lagrange',
      explicacion: `Aplica $|R_{${caso.grado}}| \\le \\frac{e^{\\max(a, x)} |x - a|^{${caso.grado + 1}}}{(${caso.grado + 1})!}$ usando el máximo en el intervalo.`,
      cuentas: [
        fraccion(
          'Cota de Lagrange',
          `e^(${numero(extMax, 4)}) · |${numero(h, 4)}|^${caso.grado + 1}`,
          `(${caso.grado + 1})!`,
        ),
      ],
      resultado: `Cota = ${numero(r.cotaResto, 8)}`,
      pregunta: qCota,
    },
  ];

  const cuestionario: PreguntaPractica[] = [
    qCantTerminos,
    qUltimoTermino,
    qSuma,
    qErrAbs,
    qCota,
    qExtremo,
    qOrden,
    qSignos,
    qCotaVsReal,
    qFuente,
    qDistancia,
  ];

  return { guia, cuestionario };
}

function construirCasoTaylor(caso: CasoTaylor): EjercicioModulo0Banco {
  const r = taylorExp(caso.x, caso.centro, caso.grado);
  const { guia, cuestionario } = guiaYCuestionarioTaylor(caso, r);
  const extMax = Math.max(caso.x, caso.centro);
  const h = caso.x - caso.centro;

  const valorObjetivo =
    caso.objetivo === 'suma'
      ? r.suma
      : caso.objetivo === 'errorAbsoluto'
        ? r.errorAbsoluto
        : r.cotaResto;

  const etiquetaObjetivo =
    caso.objetivo === 'suma'
      ? `Aproximación de $e^{${texNum(caso.x, 4)}}$`
      : caso.objetivo === 'errorAbsoluto'
        ? 'Error absoluto observado'
        : 'Cota del resto de Lagrange';

  const etiquetaResolucion =
    caso.objetivo === 'suma'
      ? `Aproximación P_${caso.grado}(${numero(caso.x, 4)})`
      : caso.objetivo === 'errorAbsoluto'
        ? 'Error absoluto observado'
        : 'Cota del resto';

  const textoFinal =
    caso.objetivo === 'suma'
      ? `$P_{${caso.grado}}(${texNum(caso.x, 4)}) = ${texNum(r.suma, 8)}$`
      : caso.objetivo === 'errorAbsoluto'
        ? `$E_a = ${texNum(r.errorAbsoluto, 8)}$`
        : `$|R_{${caso.grado}}| \\le ${texNum(r.cotaResto, 8)}$`;

  const planteamiento =
    caso.objetivo === 'cotaResto'
      ? `Calcula la cota del resto de Lagrange $|R_{${caso.grado}}| \\le \\frac{e^{\\max(a, x)} |x - a|^{${caso.grado + 1}}}{(${caso.grado + 1})!}$ para $e^{${texNum(caso.x, 4)}}$ centrado en $a = ${texNum(caso.centro, 4)}$ con grado $n = ${caso.grado}$.`
      : caso.objetivo === 'errorAbsoluto'
        ? `Aproxima $e^{${texNum(caso.x, 4)}}$ mediante $P_{${caso.grado}}(x) = \\sum_{k=0}^{${caso.grado}} \\frac{(x - ${texNum(caso.centro, 4)})^k}{k!}$ y calcula el error absoluto observado $E_a = |e^{${texNum(caso.x, 4)}} - P_{${caso.grado}}(${texNum(caso.x, 4)})|$.`
        : `Aproxima $e^{${texNum(caso.x, 4)}}$ sumando los términos de Taylor $P_{${caso.grado}}(x) = \\sum_{k=0}^{${caso.grado}} \\frac{x^k}{k!}$ centrados en $a = ${texNum(caso.centro, 4)}$ hasta grado $n = ${caso.grado}$.`;

  const extraccion: ExtraccionDatosError | undefined =
    caso.tipo === 'casuistica'
      ? {
          busqueda: `El punto de evaluación y el grado de corte en el modelo de ${caso.contexto ?? 'aproximación exponencial'}.`,
          datos: [
            { simbolo: '$x$', valor: `$${texNum(caso.x, 4)}$`, queEs: 'punto de evaluación' },
            { simbolo: '$a$', valor: `$${texNum(caso.centro, 4)}$`, queEs: 'centro del desarrollo' },
            { simbolo: '$n$', valor: `$${caso.grado}$`, queEs: 'grado máximo del polinomio' },
          ],
          formulacion: `$P_{${caso.grado}}(x) = \\sum_{k=0}^{${caso.grado}} \\frac{(x - a)^k}{k!}$ y $|R_{${caso.grado}}| \\le \\frac{e^{\\max(a, x)} |x - a|^{${caso.grado + 1}}}{(${caso.grado + 1})!}$.`,
        }
      : undefined;

  const enunciado =
    caso.tipo === 'casuistica'
      ? `En un estudio de ${caso.contexto ?? 'crecimiento continuo'}, se necesita evaluar $e^{${texNum(caso.x, 4)}}$ mediante un polinomio de Taylor centrado en $a = ${texNum(caso.centro, 4)}$ cortado en grado $n = ${caso.grado}$. Determina ${etiquetaObjetivo.toLowerCase()}.`
      : undefined;

  return {
    id: caso.id,
    titulo: caso.titulo,
    tipo: caso.tipo,
    enunciado,
    planteamiento,
    ecuacion: planteamiento,
    parametros: [
      { etiqueta: 'Valor de $x$', valor: `$${texNum(caso.x, 4)}$` },
      { etiqueta: 'Centro $a$', valor: `$${texNum(caso.centro, 4)}$` },
      { etiqueta: 'Grado $n$', valor: `$${caso.grado}$` },
    ],
    extraccion,
    interpretacion: `El polinomio suma $n + 1 = ${caso.grado + 1}$ términos desde $k = 0$ hasta $k = ${caso.grado}$; al truncar queda un resto acotado por la derivada $(${caso.grado + 1})$-ésima.`,
    pasos: [
      `Evaluar los términos $t_k = \\frac{(${texNum(h, 4)})^k}{k!}$ para $k = 0, \\dots, ${caso.grado}$.`,
      `Sumar los términos para obtener $P_{${caso.grado}}(${texNum(caso.x, 4)}) \\approx ${texNum(r.suma, 8)}$.`,
      `Comparar con $e^{${texNum(caso.x, 4)}} \\approx ${texNum(r.real, 8)}$: $E_a \\approx ${texNum(r.errorAbsoluto, 8)}$.`,
      `Calcular la cota de Lagrange: $\\frac{e^{${texNum(extMax, 4)}} \\cdot |${texNum(h, 4)}|^{${caso.grado + 1}}}{(${caso.grado + 1})!} \\approx ${texNum(r.cotaResto, 8)}$.`,
    ],
    algoritmo: `Acumular $\\sum_{k=0}^{${caso.grado}} \\frac{(x - a)^k}{k!}$ y acotar $|R_{${caso.grado}}|$ con $\\frac{e^{\\max(a, x)} |x - a|^{${caso.grado + 1}}}{(${caso.grado + 1})!}$.`,
    criterio: `Se cumple que el error observado ($${texNum(r.errorAbsoluto, 8)}$) no supera la cota de Lagrange ($${texNum(r.cotaResto, 8)}$).`,
    conclusion: `Se obtiene $P_{${caso.grado}}(${texNum(caso.x, 4)}) \\approx ${texNum(r.suma, 8)}$, con error observado $E_a \\approx ${texNum(r.errorAbsoluto, 8)}$ y cota $|R_{${caso.grado}}| \\le ${texNum(r.cotaResto, 8)}$.`,
    tabla: { columnas: COLUMNAS_TAYLOR, filas: r.terminos.map(filaTermino) },
    pista: `Incluye el término $k = 0$ (que vale $1$) y recuerda que la cota usa el factorial $(n + 1)! = (${caso.grado + 1})!$.`,
    cuestionario,
    resolucion: {
      valorCorrecto: valorObjetivo,
      tolerancia: toleranciaPara(valorObjetivo, 1e-4),
      etiqueta: etiquetaResolucion,
      respuestaFinalTexto: textoFinal,
    },
    formatoRespuesta: 'escalar',
    guia,
  };
}

/* ================================================================== */
/* 4. Propagación de errores                                          */
/* ================================================================== */

type ObjetivoPropagacion = 'f' | 'errorAbsoluto' | 'errorPorcentual';

interface CasoPropagacion {
  id: string;
  titulo: string;
  tipo: 'numerico' | 'casuistica';
  operacion: OperacionPropagacion;
  x: number;
  dx: number;
  y: number;
  dy: number;
  objetivo: ObjetivoPropagacion;
  unidad?: string;
  nombreX?: string;
  nombreY?: string;
  contexto?: string;
}

const CASOS_PROPAGACION_BASE: Record<string, Omit<CasoPropagacion, 'id' | 'titulo' | 'tipo'>> = {
  'propagacion-ejercicio-1': {
    operacion: 'suma',
    x: 12.5,
    dx: 0.1,
    y: 7.3,
    dy: 0.05,
    objetivo: 'errorAbsoluto',
  },
  'propagacion-ejercicio-2': {
    operacion: 'producto',
    x: 2.5,
    dx: 0.02,
    y: 4,
    dy: 0.05,
    objetivo: 'f',
    unidad: 'N',
    nombreX: 'm',
    nombreY: 'a',
  },
  'propagacion-ejercicio-3': {
    operacion: 'cociente',
    x: 0.5,
    dx: 0.002,
    y: 2,
    dy: 0.01,
    objetivo: 'f',
    unidad: 'mol/L',
    nombreX: 'n',
    nombreY: 'V',
    contexto: 'concentración molar',
  },
};

const CASOS_PROPAGACION_NUEVOS: readonly CasoPropagacion[] = [
  { id: 'propagacion-banco-1', titulo: 'Sumar $42.0 \\pm 0.2$ y $18.5 \\pm 0.15$', tipo: 'numerico', operacion: 'suma', x: 42, dx: 0.2, y: 18.5, dy: 0.15, objetivo: 'errorAbsoluto' },
  { id: 'propagacion-banco-2', titulo: 'Producto $(6.0 \\pm 0.1)(3.5 \\pm 0.05)$', tipo: 'numerico', operacion: 'producto', x: 6, dx: 0.1, y: 3.5, dy: 0.05, objetivo: 'errorAbsoluto' },
  { id: 'propagacion-banco-3', titulo: 'Cociente $\\frac{48.0 \\pm 0.2}{12.0 \\pm 0.1}$', tipo: 'numerico', operacion: 'cociente', x: 48, dx: 0.2, y: 12, dy: 0.1, objetivo: 'errorAbsoluto' },
  { id: 'propagacion-banco-4', titulo: 'Error porcentual de $(10.0 \\pm 0.1)(5.0 \\pm 0.1)$', tipo: 'numerico', operacion: 'producto', x: 10, dx: 0.1, y: 5, dy: 0.1, objetivo: 'errorPorcentual' },
  { id: 'propagacion-banco-5', titulo: 'Resultado central de $15.4 \\pm 0.2 + 9.6 \\pm 0.1$', tipo: 'numerico', operacion: 'suma', x: 15.4, dx: 0.2, y: 9.6, dy: 0.1, objetivo: 'f' },
  { id: 'propagacion-banco-6', titulo: 'Cociente $\\frac{84.0 \\pm 0.4}{7.0 \\pm 0.05}$', tipo: 'numerico', operacion: 'cociente', x: 84, dx: 0.4, y: 7, dy: 0.05, objetivo: 'f' },
  { id: 'propagacion-banco-7', titulo: 'Producto $(3.2 \\pm 0.04)(2.5 \\pm 0.05)$', tipo: 'numerico', operacion: 'producto', x: 3.2, dx: 0.04, y: 2.5, dy: 0.05, objetivo: 'errorAbsoluto' },
  { id: 'propagacion-banco-8', titulo: 'Error porcentual de $\\frac{20.0 \\pm 0.1}{4.0 \\pm 0.04}$', tipo: 'numerico', operacion: 'cociente', x: 20, dx: 0.1, y: 4, dy: 0.04, objetivo: 'errorPorcentual' },
  { id: 'propagacion-banco-9', titulo: 'Sumar $110.0 \\pm 0.5$ y $89.5 \\pm 0.4$', tipo: 'numerico', operacion: 'suma', x: 110, dx: 0.5, y: 89.5, dy: 0.4, objetivo: 'errorAbsoluto' },
  { id: 'propagacion-banco-10', titulo: 'Producto $(14.0 \\pm 0.07)(2.0 \\pm 0.02)$', tipo: 'numerico', operacion: 'producto', x: 14, dx: 0.07, y: 2, dy: 0.02, objetivo: 'f' },
  {
    id: 'propagacion-banco-11',
    titulo: 'Área de placa: $15.0 \\pm 0.1$ cm por $8.0 \\pm 0.05$ cm',
    tipo: 'casuistica',
    operacion: 'producto',
    x: 15,
    dx: 0.1,
    y: 8,
    dy: 0.05,
    objetivo: 'errorAbsoluto',
    unidad: 'cm²',
    nombreX: 'L',
    nombreY: 'a',
    contexto: 'área de una placa metálica',
  },
  {
    id: 'propagacion-banco-12',
    titulo: 'Densidad de bloque: $120 \\pm 0.6$ g en $40.0 \\pm 0.2$ cm³',
    tipo: 'casuistica',
    operacion: 'cociente',
    x: 120,
    dx: 0.6,
    y: 40,
    dy: 0.2,
    objetivo: 'errorAbsoluto',
    unidad: 'g/cm³',
    nombreX: 'm',
    nombreY: 'V',
    contexto: 'densidad de un cilindro',
  },
  {
    id: 'propagacion-banco-13',
    titulo: 'Resistencias en serie: $150 \\pm 1.5$ $\\Omega$ y $250 \\pm 2.0$ $\\Omega$',
    tipo: 'casuistica',
    operacion: 'suma',
    x: 150,
    dx: 1.5,
    y: 250,
    dy: 2,
    objetivo: 'errorAbsoluto',
    unidad: 'Ω',
    nombreX: 'R_1',
    nombreY: 'R_2',
    contexto: 'resistencia equivalente en serie',
  },
  {
    id: 'propagacion-banco-14',
    titulo: 'Potencia eléctrica: $24.0 \\pm 0.2$ V y $1.50 \\pm 0.03$ A',
    tipo: 'casuistica',
    operacion: 'producto',
    x: 24,
    dx: 0.2,
    y: 1.5,
    dy: 0.03,
    objetivo: 'errorAbsoluto',
    unidad: 'W',
    nombreX: 'V',
    nombreY: 'I',
    contexto: 'potencia disipada en una carga',
  },
  {
    id: 'propagacion-banco-15',
    titulo: 'Velocidad media: $200 \\pm 0.5$ m en $10.0 \\pm 0.05$ s',
    tipo: 'casuistica',
    operacion: 'cociente',
    x: 200,
    dx: 0.5,
    y: 10,
    dy: 0.05,
    objetivo: 'f',
    unidad: 'm/s',
    nombreX: 'd',
    nombreY: 't',
    contexto: 'velocidad media en pista',
  },
  {
    id: 'propagacion-banco-16',
    titulo: 'Caudal acumulado: $6.4 \\pm 0.05$ L/s y $3.6 \\pm 0.04$ L/s',
    tipo: 'casuistica',
    operacion: 'suma',
    x: 6.4,
    dx: 0.05,
    y: 3.6,
    dy: 0.04,
    objetivo: 'errorPorcentual',
    unidad: 'L/s',
    nombreX: 'Q_1',
    nombreY: 'Q_2',
    contexto: 'caudal total de dos tuberías',
  },
  {
    id: 'propagacion-banco-17',
    titulo: 'Presión hidráulica: $360 \\pm 1.8$ N sobre $12.0 \\pm 0.12$ m²',
    tipo: 'casuistica',
    operacion: 'cociente',
    x: 360,
    dx: 1.8,
    y: 12,
    dy: 0.12,
    objetivo: 'errorPorcentual',
    unidad: 'Pa',
    nombreX: 'F',
    nombreY: 'A',
    contexto: 'presión uniforme sobre una compuerta',
  },
  {
    id: 'propagacion-banco-18',
    titulo: 'Trabajo mecánico: $45.0 \\pm 0.3$ N por $6.0 \\pm 0.03$ m',
    tipo: 'casuistica',
    operacion: 'producto',
    x: 45,
    dx: 0.3,
    y: 6,
    dy: 0.03,
    objetivo: 'f',
    unidad: 'J',
    nombreX: 'F',
    nombreY: 'd',
    contexto: 'trabajo mecánico de traslación',
  },
  {
    id: 'propagacion-banco-19',
    titulo: 'Ley de Ohm: $18.0 \\pm 0.09$ V y $3.0 \\pm 0.03$ $\\Omega$',
    tipo: 'casuistica',
    operacion: 'cociente',
    x: 18,
    dx: 0.09,
    y: 3,
    dy: 0.03,
    objetivo: 'errorAbsoluto',
    unidad: 'A',
    nombreX: 'V',
    nombreY: 'R',
    contexto: 'corriente eléctrica en un resistor',
  },
  {
    id: 'propagacion-banco-20',
    titulo: 'Longitud total de tramos: $18.2 \\pm 0.08$ m y $11.8 \\pm 0.07$ m',
    tipo: 'casuistica',
    operacion: 'suma',
    x: 18.2,
    dx: 0.08,
    y: 11.8,
    dy: 0.07,
    objetivo: 'f',
    unidad: 'm',
    nombreX: 'L_1',
    nombreY: 'L_2',
    contexto: 'longitud total de un tendido',
  },
  {
    id: 'propagacion-banco-21',
    titulo: 'Masa de solución: $1.25 \\pm 0.01$ g/mL en $80.0 \\pm 0.4$ mL',
    tipo: 'casuistica',
    operacion: 'producto',
    x: 1.25,
    dx: 0.01,
    y: 80,
    dy: 0.4,
    objetivo: 'errorAbsoluto',
    unidad: 'g',
    nombreX: '\\rho',
    nombreY: 'V',
    contexto: 'masa total de una disolución',
  },
];

function filasPropagacion(
  r: ResultadoPropagacion,
  unidad = '',
  nx = 'x',
  ny = 'y',
): Record<string, number | string>[] {
  const rx = r.x === 0 ? Number.NaN : r.dx / Math.abs(r.x);
  const ry = r.y === 0 ? Number.NaN : r.dy / Math.abs(r.y);
  return [
    filaDeError(nx, r.x, r.dx, rx, unidad),
    filaDeError(ny, r.y, r.dy, ry, unidad),
    filaDeError(`f (${nombreOperacion(r.operacion)})`, r.f, r.errorAbsoluto, r.errorRelativo, unidad),
  ];
}

function guiaYCuestionarioPropagacion(
  caso: CasoPropagacion,
  r: ResultadoPropagacion,
): { guia: EtapaPractica[]; cuestionario: PreguntaPractica[] } {
  const u = caso.unidad ? ` ${caso.unidad}` : '';
  const nx = caso.nombreX ?? 'x';
  const ny = caso.nombreY ?? 'y';

  const contribX =
    r.operacion === 'suma'
      ? r.dx
      : r.operacion === 'producto'
        ? Math.abs(r.y) * r.dx
        : r.dx / Math.abs(r.y);

  const contribY =
    r.operacion === 'suma'
      ? r.dy
      : r.operacion === 'producto'
        ? Math.abs(r.x) * r.dy
        : (Math.abs(r.x) / (r.y * r.y)) * r.dy;

  const formulaDerivadas =
    r.operacion === 'suma'
      ? `\\Delta f = \\Delta ${nx} + \\Delta ${ny}`
      : r.operacion === 'producto'
        ? `\\Delta f \\approx |${ny}| \\Delta ${nx} + |${nx}| \\Delta ${ny}`
        : `\\Delta f \\approx \\frac{\\Delta ${nx}}{|${ny}|} + \\frac{|${nx}| \\Delta ${ny}}{${ny}^2}`;

  const qCentral = preguntaEscalar(
    'b-prop-f',
    `¿Cuál es el valor central de la ${nombreOperacion(r.operacion)}?`,
    r.f,
    `Operando con los valores centrales se obtiene $f = ${texNum(r.f, 8)}$${u}.`,
    caso.unidad ?? '',
    8,
  );

  const qContribX = preguntaEscalar(
    'b-prop-cx',
    `¿Cuál es la contribución absoluta $\\left|\\frac{\\partial f}{\\partial ${nx}}\\right| \\Delta ${nx}$ de la primera entrada?`,
    contribX,
    `La contribución de $${nx}$ es $${texNum(contribX, 8)}$${u}.`,
    caso.unidad ?? '',
    8,
  );

  const qContribY = preguntaEscalar(
    'b-prop-cy',
    `¿Cuál es la contribución absoluta $\\left|\\frac{\\partial f}{\\partial ${ny}}\\right| \\Delta ${ny}$ de la segunda entrada?`,
    contribY,
    `La contribución de $${ny}$ es $${texNum(contribY, 8)}$${u}.`,
    caso.unidad ?? '',
    8,
  );

  const qErrAbs = preguntaEscalar(
    'b-prop-abs',
    '¿Cuál es el error absoluto propagado $\\Delta f$?',
    r.errorAbsoluto,
    `Sumando ambas contribuciones resulta $\\Delta f \\approx ${texNum(contribX, 8)} + ${texNum(contribY, 8)} = ${texNum(r.errorAbsoluto, 8)}$${u}.`,
    caso.unidad ?? '',
    8,
  );

  const qErrRel = preguntaEscalar(
    'b-prop-rel',
    '¿Cuál es el error relativo propagado $\\frac{\\Delta f}{|f|}$?',
    r.errorRelativo,
    `Dividiendo $\\Delta f$ entre $|f|$: $\\frac{${texNum(r.errorAbsoluto, 8)}}{${texNum(Math.abs(r.f), 8)}} \\approx ${texNum(r.errorRelativo, 8)}$.`,
    '',
    8,
  );

  const qErrPct = preguntaEscalar(
    'b-prop-pct',
    '¿Cuál es el error porcentual propagado del resultado?',
    r.errorPorcentual,
    `Multiplicando por $100$: $E_{\\%} \\approx ${texNum(r.errorPorcentual, 4)}\\%$.`,
    '%',
    4,
  );

  const qFormula = pregunta4(
    'b-prop-formula',
    `¿Qué fórmula de primer orden corresponde a esta ${nombreOperacion(r.operacion)}?`,
    `$${formulaDerivadas}$`,
    r.operacion === 'suma'
      ? [
          `$\\Delta f = |${ny}| \\Delta ${nx} + |${nx}| \\Delta ${ny}$`,
          `$\\Delta f = \\Delta ${nx} - \\Delta ${ny}$`,
          `$\\Delta f = \\frac{\\Delta ${nx}}{\\Delta ${ny}}$`,
        ]
      : r.operacion === 'producto'
        ? [
            `$\\Delta f = \\Delta ${nx} + \\Delta ${ny}$`,
            `$\\Delta f = \\Delta ${nx} \\cdot \\Delta ${ny}$`,
            `$\\Delta f = \\frac{\\Delta ${nx}}{|${ny}|} - \\frac{|${nx}| \\Delta ${ny}}{${ny}^2}$`,
          ]
        : [
            `$\\Delta f = \\Delta ${nx} + \\Delta ${ny}$`,
            `$\\Delta f = \\frac{\\Delta ${nx}}{\\Delta ${ny}}$`,
            `$\\Delta f = |${ny}| \\Delta ${nx} + |${nx}| \\Delta ${ny}$`,
          ],
    `Se obtiene aplicando $\\Delta f \\approx \\sum_i \\left|\\frac{\\partial f}{\\partial x_i}\\right| \\Delta x_i$.`,
  );

  const qResta = pregunta4(
    'b-prop-resta',
    'En una resta $f = x - y$, ¿cómo se propagan los errores absolutos $\\Delta x$ y $\\Delta y$?',
    'Se suman: $\\Delta(x - y) = \\Delta x + \\Delta y$.',
    [
      'Se restan: $\\Delta x - \\Delta y$.',
      'Se multiplican: $\\Delta x \\cdot \\Delta y$.',
      'Se anulan cuando $\\Delta x = \\Delta y$.',
    ],
    'Las derivadas parciales tienen valor absoluto $1$, y los errores de peor caso se acumulan sumándose.',
  );

  const qReglaRelativa = pregunta4(
    'b-prop-regla-rel',
    'En productos y cocientes de primer orden, ¿cómo se relacionan los errores relativos?',
    'El error relativo del resultado se aproxima sumando los errores relativos de las entradas.',
    [
      'Los errores absolutos se suman directamente sin multiplicar por las derivadas.',
      'El error relativo del cociente es el cociente de los errores relativos.',
      'El error relativo del resultado siempre es menor que cero.',
    ],
    '$\\frac{\\Delta f}{|f|} \\approx \\frac{\\Delta x}{|x|} + \\frac{\\Delta y}{|y|}$.',
  );

  const qDominante = pregunta4(
    'b-prop-dom',
    '¿Qué entrada aporta más incertidumbre absoluta al resultado?',
    contribX >= contribY
      ? `La primera entrada ($${nx}$), con contribución $${texNum(contribX, 8)}$${u}.`
      : `La segunda entrada ($${ny}$), con contribución $${texNum(contribY, 8)}$${u}.`,
    [
      contribX >= contribY
        ? `La segunda entrada ($${ny}$), porque su valor central es siempre menor.`
        : `La primera entrada ($${nx}$), porque siempre aparece en el numerador.`,
      'Ninguna contribuye si la función es lineal.',
      'Las derivadas parciales valen cero en el punto de trabajo.',
    ],
    `Comparando las contribuciones $|\\partial_{${nx}} f|\\Delta ${nx} = ${texNum(contribX, 8)}$ y $|\\partial_{${ny}} f|\\Delta ${ny} = ${texNum(contribY, 8)}$ se identifica la fuente dominante.`,
  );

  const qLineal = pregunta4(
    'b-prop-lineal',
    '¿Qué hipótesis asume la fórmula general $\\Delta f \\approx \\sum_i \\left|\\frac{\\partial f}{\\partial x_i}\\right| \\Delta x_i$?',
    'Errores pequeños respecto de los valores centrales y derivadas acotadas en la vecindad.',
    [
      'Errores infinitamente grandes y funciones discontinuas.',
      'Que el denominador de un cociente sea igual a cero.',
      'Que todas las entradas tengan exactamente el mismo valor.',
    ],
    'Es una linealización de primer orden válida cuando las perturbaciones son pequeñas.',
  );

  const guia: EtapaPractica[] = [
    {
      titulo: 'Identificar la operación y el valor central',
      explicacion: `Aplica la ${nombreOperacion(r.operacion)} sobre los valores centrales $${nx} = ${texNum(r.x, 6)}$ y $${ny} = ${texNum(r.y, 6)}$.`,
      cuentas: [
        cuenta(
          'Valor central',
          r.operacion === 'suma'
            ? `f = ${numero(r.x, 6)} + ${numero(r.y, 6)}`
            : r.operacion === 'producto'
              ? `f = ${numero(r.x, 6)} · ${numero(r.y, 6)}`
              : `f = (${numero(r.x, 6)})/(${numero(r.y, 6)})`,
        ),
      ],
      resultado: `f = ${numero(r.f, 8)}${u}`,
      pregunta: qCentral,
    },
    {
      titulo: 'Elegir la regla de derivadas parciales',
      explicacion: `Para esta ${nombreOperacion(r.operacion)}, la fórmula de primer orden es $${formulaDerivadas}$.`,
      cuentas: [
        cuenta('Regla de propagación', `Δf ≈ |∂f/∂${nx}|·Δ${nx} + |∂f/∂${ny}|·Δ${ny}`),
      ],
      resultado: `Regla de ${nombreOperacion(r.operacion)}`,
      pregunta: qFormula,
    },
    {
      titulo: 'Evaluar la contribución de cada entrada',
      explicacion: `Multiplica cada derivada parcial por su incertidumbre: $${texNum(contribX, 8)}$${u} por $${nx}$ y $${texNum(contribY, 8)}$${u} por $${ny}$.`,
      cuentas: [
        cuenta(`Aporte de ${nx}`, `${numero(contribX, 8)}${u}`),
        cuenta(`Aporte de ${ny}`, `${numero(contribY, 8)}${u}`),
      ],
      resultado: `Aportes: ${numero(contribX, 6)} y ${numero(contribY, 6)}`,
      pregunta: qDominante,
    },
    {
      titulo: 'Sumar las contribuciones absolutas',
      explicacion: 'En el peor caso los errores se acumulan en el mismo sentido: $\\Delta f = c_1 + c_2$.',
      cuentas: [cuenta('Error absoluto propagado', `Δf = ${numero(contribX, 8)} + ${numero(contribY, 8)}`)],
      resultado: `Δf = ${numero(r.errorAbsoluto, 8)}${u}`,
      pregunta: qErrAbs,
    },
    {
      titulo: 'Calcular el error relativo y porcentual',
      explicacion: 'Normaliza dividiendo entre el resultado central: $E_r = \\frac{\\Delta f}{|f|}$ y $E_{\\%} = 100 \\cdot E_r$.',
      cuentas: [
        fraccion('Error relativo', numero(r.errorAbsoluto, 8), numero(Math.abs(r.f), 8)),
        cuenta('Porcentual', `E% = ${porcentaje(r.errorRelativo)}`),
      ],
      resultado: `E% = ${porcentaje(r.errorRelativo)}`,
      pregunta: qErrPct,
    },
  ];

  const cuestionario: PreguntaPractica[] = [
    qCentral,
    qContribX,
    qContribY,
    qErrAbs,
    qErrRel,
    qErrPct,
    qFormula,
    qResta,
    qReglaRelativa,
    qDominante,
    qLineal,
  ];

  return { guia, cuestionario };
}

function construirCasoPropagacion(caso: CasoPropagacion): EjercicioModulo0Banco {
  const r = propagarError(caso.operacion, caso.x, caso.dx, caso.y, caso.dy);
  const u = caso.unidad ? ` ${caso.unidad}` : '';
  const nx = caso.nombreX ?? 'x';
  const ny = caso.nombreY ?? 'y';
  const { guia, cuestionario } = guiaYCuestionarioPropagacion(caso, r);

  const valorObjetivo =
    caso.objetivo === 'f'
      ? r.f
      : caso.objetivo === 'errorAbsoluto'
        ? r.errorAbsoluto
        : r.errorPorcentual;

  const etiquetaObjetivo =
    caso.objetivo === 'f'
      ? 'Resultado central'
      : caso.objetivo === 'errorAbsoluto'
        ? 'Error absoluto propagado'
        : 'Error porcentual propagado';

  const unidadObjetivo = caso.objetivo === 'errorPorcentual' ? '%' : caso.unidad;

  const textoFinal =
    caso.objetivo === 'f'
      ? `$f = ${texNum(r.f, 8)}$${u}`
      : caso.objetivo === 'errorAbsoluto'
        ? `$\\Delta f \\approx ${texNum(r.errorAbsoluto, 8)}$${u}`
        : `$E_{\\%} \\approx ${texNum(r.errorPorcentual, 4)}\\%$`;

  const formulaSimbolica =
    caso.operacion === 'suma'
      ? `f = ${nx} + ${ny};\\; \\Delta f = \\Delta ${nx} + \\Delta ${ny}`
      : caso.operacion === 'producto'
        ? `f = ${nx} \\cdot ${ny};\\; \\Delta f \\approx |${ny}|\\Delta ${nx} + |${nx}|\\Delta ${ny}`
        : `f = \\frac{${nx}}{${ny}};\\; \\Delta f \\approx \\frac{\\Delta ${nx}}{|${ny}|} + \\frac{|${nx}|\\Delta ${ny}}{${ny}^2}`;

  const planteamiento = `Con $${nx} = ${texNum(r.x, 6)} \\pm ${texNum(r.dx, 6)}$ y $${ny} = ${texNum(r.y, 6)} \\pm ${texNum(r.dy, 6)}$, aplica $${formulaSimbolica}$ para determinar el ${etiquetaObjetivo.toLowerCase()}.`;

  const extraccion: ExtraccionDatosError | undefined =
    caso.tipo === 'casuistica'
      ? {
          busqueda: `Las dos magnitudes medidas y sus cotas de error absoluto en el ensayo de ${caso.contexto ?? 'laboratorio'}.`,
          datos: [
            { simbolo: `$${nx}$`, valor: `$${texNum(r.x, 6)} \\pm ${texNum(r.dx, 6)}$`, queEs: 'primera magnitud medida' },
            { simbolo: `$${ny}$`, valor: `$${texNum(r.y, 6)} \\pm ${texNum(r.dy, 6)}$`, queEs: 'segunda magnitud medida' },
          ],
          formulacion: `$${formulaSimbolica}$.`,
        }
      : undefined;

  const enunciado =
    caso.tipo === 'casuistica'
      ? `En un ensayo de ${caso.contexto ?? 'ingeniería'}, se registran $${nx} = ${texNum(r.x, 6)} \\pm ${texNum(r.dx, 6)}$ y $${ny} = ${texNum(r.y, 6)} \\pm ${texNum(r.dy, 6)}$. Propaga las incertidumbres en la ${nombreOperacion(caso.operacion)} para hallar el ${etiquetaObjetivo.toLowerCase()}.`
      : undefined;

  return {
    id: caso.id,
    titulo: caso.titulo,
    tipo: caso.tipo,
    enunciado,
    planteamiento,
    ecuacion: planteamiento,
    parametros: [
      { etiqueta: `$${nx}$`, valor: `$${texNum(r.x, 6)} \\pm ${texNum(r.dx, 6)}$` },
      { etiqueta: `$${ny}$`, valor: `$${texNum(r.y, 6)} \\pm ${texNum(r.dy, 6)}$` },
    ],
    extraccion,
    interpretacion: `El valor central es $f = ${texNum(r.f, 8)}$${u}. La propagación de primer orden combina cada incertidumbre pesada por su derivada parcial.`,
    pasos: [
      `Calcular el valor central: $f = ${texNum(r.f, 8)}$${u}.`,
      `Aplicar la fórmula de ${nombreOperacion(r.operacion)}: $${formulaSimbolica}$.`,
      `Obtener $\\Delta f \\approx ${texNum(r.errorAbsoluto, 8)}$${u}.`,
      `Calcular el error relativo $E_r = \\frac{\\Delta f}{|f|} \\approx ${texNum(r.errorRelativo, 8)}$ ($${texNum(r.errorPorcentual, 4)}\\%$).`,
    ],
    algoritmo: `$\\Delta f \\approx \\sum_i \\left|\\frac{\\partial f}{\\partial x_i}\\right| \\Delta x_i$ y $E_r = \\frac{\\Delta f}{|f|}$.`,
    criterio: `La propagación de primer orden estima $f = ${texNum(r.f, 8)} \\pm ${texNum(r.errorAbsoluto, 8)}$${u} ($${texNum(r.errorPorcentual, 4)}\\%$).`,
    conclusion: `El resultado central es $f = ${texNum(r.f, 8)}$${u}, con error absoluto $\\Delta f \\approx ${texNum(r.errorAbsoluto, 8)}$${u} y error porcentual $${texNum(r.errorPorcentual, 4)}\\%$.`,
    tabla: {
      columnas: COLUMNAS_PROPAGACION,
      filas: filasPropagacion(r, caso.unidad ?? '', nx, ny),
    },
    pista: `Usa $${formulaSimbolica}$ y recuerda que las contribuciones siempre se suman en valor absoluto.`,
    cuestionario,
    resolucion: {
      valorCorrecto: valorObjetivo,
      tolerancia: toleranciaPara(valorObjetivo, 1e-7),
      etiqueta: etiquetaObjetivo,
      ...(unidadObjetivo ? { unidad: unidadObjetivo } : {}),
      respuestaFinalTexto: textoFinal,
    },
    formatoRespuesta: 'escalar',
    guia,
  };
}

/* ================================================================== */
/* Enriquecimiento de ejercicios base y constructor público           */
/* ================================================================== */

function enriquecerBaseCifras(e: EjercicioError): EjercicioModulo0Banco {
  const datos = CASOS_CIFRAS_BASE[e.id];
  if (!datos) {
    throw new Error(`Ejercicio base desconocido para cifras-significativas: "${e.id}"`);
  }
  const r = redondearCifrasSignificativas(datos.valor, datos.cifras);
  const caso: CasoCifras = { id: e.id, titulo: e.titulo, tipo: e.tipo, ...datos };
  const { guia, cuestionario } = guiaYCuestionarioCifras(caso, r);
  const u = datos.unidad ? ` ${datos.unidad}` : '';

  return {
    ...e,
    ecuacion: e.planteamiento,
    tabla: { columnas: COLUMNAS_CIFRAS, filas: [filaCifras(datos.valor, r)] },
    resolucion: {
      ...(e.resolucion ?? {}),
      valorCorrecto: r.redondeado,
      tolerancia: e.resolucion?.tolerancia ?? toleranciaPara(r.redondeado, 1e-9),
      etiqueta: e.resolucion?.etiqueta ?? 'Valor redondeado',
      respuestaFinalTexto: `$${texNum(r.redondeado, 10)}$${u}`,
    },
    formatoRespuesta: 'escalar',
    guia,
    cuestionario: [...(e.cuestionario ?? []), ...cuestionario],
  };
}

function enriquecerBaseErrores(e: EjercicioError): EjercicioModulo0Banco {
  const datos = CASOS_ERRORES_BASE[e.id];
  if (!datos) {
    throw new Error(`Ejercicio base desconocido para error-absoluto-relativo: "${e.id}"`);
  }
  const r = calcularErrores(datos.verdadero, datos.aproximado);
  const caso: CasoErrores = { id: e.id, titulo: e.titulo, tipo: e.tipo, ...datos };
  const { guia, cuestionario } = guiaYCuestionarioErrores(caso, r);
  const u = datos.unidad ? ` ${datos.unidad}` : '';

  const valorObjetivo =
    datos.objetivo === 'errorAbsoluto'
      ? r.errorAbsoluto
      : datos.objetivo === 'errorRelativo'
        ? r.errorRelativo
        : r.errorPorcentual;

  const textoFinal =
    datos.objetivo === 'errorAbsoluto'
      ? `$E_a = ${texNum(r.errorAbsoluto, 10)}$${u}`
      : datos.objetivo === 'errorRelativo'
        ? `$E_r = ${texNum(r.errorRelativo, 8)}$`
        : `$E_{\\%} = ${texNum(r.errorPorcentual, 4)}\\%$`;

  return {
    ...e,
    ecuacion: e.planteamiento,
    tabla: { columnas: COLUMNAS_ERRORES, filas: [filaErrores(r)] },
    resolucion: {
      ...(e.resolucion ?? {}),
      valorCorrecto: valorObjetivo,
      tolerancia: e.resolucion?.tolerancia ?? toleranciaPara(valorObjetivo, 1e-7),
      etiqueta: e.resolucion?.etiqueta ?? 'Error',
      respuestaFinalTexto: textoFinal,
    },
    formatoRespuesta: 'escalar',
    guia,
    cuestionario: [...(e.cuestionario ?? []), ...cuestionario],
  };
}

function enriquecerBaseTaylor(e: EjercicioError): EjercicioModulo0Banco {
  const datos = CASOS_TAYLOR_BASE[e.id];
  if (!datos) {
    throw new Error(`Ejercicio base desconocido para taylor: "${e.id}"`);
  }
  const r = taylorExp(datos.x, datos.centro, datos.grado);
  const caso: CasoTaylor = { id: e.id, titulo: e.titulo, tipo: e.tipo, ...datos };
  const { guia, cuestionario } = guiaYCuestionarioTaylor(caso, r);

  const valorObjetivo =
    datos.objetivo === 'suma'
      ? r.suma
      : datos.objetivo === 'errorAbsoluto'
        ? r.errorAbsoluto
        : r.cotaResto;

  const textoFinal =
    datos.objetivo === 'suma'
      ? `$P_{${datos.grado}}(${texNum(datos.x, 4)}) = ${texNum(r.suma, 8)}$`
      : datos.objetivo === 'errorAbsoluto'
        ? `$E_a = ${texNum(r.errorAbsoluto, 8)}$`
        : `$|R_{${datos.grado}}| \\le ${texNum(r.cotaResto, 8)}$`;

  return {
    ...e,
    ecuacion: e.planteamiento,
    tabla: { columnas: COLUMNAS_TAYLOR, filas: r.terminos.map(filaTermino) },
    resolucion: {
      ...(e.resolucion ?? {}),
      valorCorrecto: valorObjetivo,
      tolerancia: e.resolucion?.tolerancia ?? toleranciaPara(valorObjetivo, 1e-4),
      etiqueta: e.resolucion?.etiqueta ?? 'Resultado',
      respuestaFinalTexto: textoFinal,
    },
    formatoRespuesta: 'escalar',
    guia,
    cuestionario: [...(e.cuestionario ?? []), ...cuestionario],
  };
}

function enriquecerBasePropagacion(e: EjercicioError): EjercicioModulo0Banco {
  const datos = CASOS_PROPAGACION_BASE[e.id];
  if (!datos) {
    throw new Error(`Ejercicio base desconocido para propagacion-errores: "${e.id}"`);
  }
  const r = propagarError(datos.operacion, datos.x, datos.dx, datos.y, datos.dy);
  const caso: CasoPropagacion = { id: e.id, titulo: e.titulo, tipo: e.tipo, ...datos };
  const { guia, cuestionario } = guiaYCuestionarioPropagacion(caso, r);
  const u = datos.unidad ? ` ${datos.unidad}` : '';

  const valorObjetivo =
    datos.objetivo === 'f'
      ? r.f
      : datos.objetivo === 'errorAbsoluto'
        ? r.errorAbsoluto
        : r.errorPorcentual;

  const textoFinal =
    datos.objetivo === 'f'
      ? `$f = ${texNum(r.f, 8)}$${u}`
      : datos.objetivo === 'errorAbsoluto'
        ? `$\\Delta f \\approx ${texNum(r.errorAbsoluto, 8)}$${u}`
        : `$E_{\\%} \\approx ${texNum(r.errorPorcentual, 4)}\\%$`;

  return {
    ...e,
    ecuacion: e.planteamiento,
    tabla: {
      columnas: COLUMNAS_PROPAGACION,
      filas: filasPropagacion(r, datos.unidad ?? '', datos.nombreX ?? 'x', datos.nombreY ?? 'y'),
    },
    resolucion: {
      ...(e.resolucion ?? {}),
      valorCorrecto: valorObjetivo,
      tolerancia: e.resolucion?.tolerancia ?? toleranciaPara(valorObjetivo, 1e-7),
      etiqueta: e.resolucion?.etiqueta ?? 'Resultado',
      respuestaFinalTexto: textoFinal,
    },
    formatoRespuesta: 'escalar',
    guia,
    cuestionario: [...(e.cuestionario ?? []), ...cuestionario],
  };
}

/** Construye el banco completo de 24 ejercicios guiados y verificables para cada método del Módulo 0. */
export function crearBancoModulo0(
  base: readonly EjercicioError[],
  metodo: MetodoModulo0Key,
): EjercicioModulo0Banco[] {
  if (metodo === 'cifras-significativas') {
    return [
      ...base.map(enriquecerBaseCifras),
      ...CASOS_CIFRAS_NUEVOS.map(construirCasoCifras),
    ];
  }
  if (metodo === 'error-absoluto-relativo') {
    return [
      ...base.map(enriquecerBaseErrores),
      ...CASOS_ERRORES_NUEVOS.map(construirCasoErrores),
    ];
  }
  if (metodo === 'taylor') {
    return [
      ...base.map(enriquecerBaseTaylor),
      ...CASOS_TAYLOR_NUEVOS.map(construirCasoTaylor),
    ];
  }
  return [
    ...base.map(enriquecerBasePropagacion),
    ...CASOS_PROPAGACION_NUEVOS.map(construirCasoPropagacion),
  ];
}
