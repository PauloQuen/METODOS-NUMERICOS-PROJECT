import katex from 'katex';

import {
  calcularErrores,
  propagarError,
  redondearCifrasSignificativas,
  taylorExp,
  type OperacionPropagacion,
} from '../algoritmos/errores.algoritmos';
import { numero } from '../algoritmos/formato';
import { COLUMNAS_CIFRAS, EJERCICIOS_CIFRAS } from '../metodos/cifras-significativas/contenido';
import {
  COLUMNAS_ERRORES,
  EJERCICIOS_ERRORES,
} from '../metodos/error-absoluto-relativo/contenido';
import {
  COLUMNAS_PROPAGACION,
  EJERCICIOS_PROPAGACION,
} from '../metodos/propagacion-errores/contenido';
import { COLUMNAS_TAYLOR, EJERCICIOS_TAYLOR } from '../metodos/taylor/contenido';
import type { EjercicioError } from '../modelos/modulo0.model';
import type { MetodoModulo0Key } from '../registro-modulo0';
import type { Columna } from '../../../shared/models/metodo.model';
import { segmentar } from '../../../shared/math/math-texto';
import { SesionPracticaService } from '../../../shared/practica-guiada/sesion-practica.service';
import { crearBancoModulo0, type EjercicioModulo0Banco } from './crear-banco';

interface ConfigBancoTest {
  metodo: MetodoModulo0Key;
  base: readonly EjercicioError[];
  columnas: readonly Columna[];
}

const METODOS: readonly ConfigBancoTest[] = [
  { metodo: 'cifras-significativas', base: EJERCICIOS_CIFRAS, columnas: COLUMNAS_CIFRAS },
  { metodo: 'error-absoluto-relativo', base: EJERCICIOS_ERRORES, columnas: COLUMNAS_ERRORES },
  { metodo: 'taylor', base: EJERCICIOS_TAYLOR, columnas: COLUMNAS_TAYLOR },
  { metodo: 'propagacion-errores', base: EJERCICIOS_PROPAGACION, columnas: COLUMNAS_PROPAGACION },
];

function parsearNumeroMostrado(texto: string | number): number {
  if (typeof texto === 'number') return texto;
  const limpio = texto.replace(/\$/g, '').replace(/\{,\}/g, '.').trim();
  const sinUnidad = limpio.split(/\s+/)[0];
  if (limpio.includes('× 10^')) {
    const [m, exp] = limpio.split('× 10^');
    const mantisa = Number(m.trim().replace('−', '-').replace(',', '.'));
    const potencia = Number(exp.trim().split(/\s+/)[0].replace('−', '-'));
    return mantisa * Math.pow(10, potencia);
  }
  return Number(sinUnidad.replace('−', '-').replace(',', '.'));
}

function validarKatexEnTexto(texto: string, contexto: string): void {
  const segmentos = segmentar(texto);
  for (const s of segmentos) {
    if (s.tipo !== 'formula') continue;
    const sinTexto = s.contenido.replace(/\\text\{[^}]*\}/g, '');
    expect(sinTexto.includes('/'))
      .withContext(`${contexto}: se encontró "/" en fórmula KaTeX "${s.contenido}"`)
      .toBeFalse();
    expect(() =>
      katex.renderToString(s.contenido, { displayMode: s.display, throwOnError: true }),
    )
      .withContext(`${contexto}: KaTeX falló con "${s.contenido}"`)
      .not.toThrow();
  }
}

describe('Banco de autoevaluación del Módulo 0', () => {
  const bancos = METODOS.map((cfg) => ({
    ...cfg,
    banco: crearBancoModulo0(cfg.base, cfg.metodo),
  }));

  it('ofrece 24 ejercicios por método con al menos 12 numéricos y 12 casuísticas e IDs únicos', () => {
    for (const { metodo, banco } of bancos) {
      expect(banco.length).withContext(metodo).toBeGreaterThanOrEqual(24);
      expect(new Set(banco.map((e) => e.id)).size).withContext(metodo).toBe(banco.length);
      expect(banco.filter((e) => e.tipo === 'numerico').length)
        .withContext(`${metodo} numéricos`)
        .toBeGreaterThanOrEqual(12);
      expect(banco.filter((e) => e.tipo === 'casuistica').length)
        .withContext(`${metodo} casuísticas`)
        .toBeGreaterThanOrEqual(12);

      for (const e of banco) {
        if (e.tipo === 'casuistica') {
          expect(e.enunciado).withContext(e.id).toBeTruthy();
        }
      }
    }
  });

  it('cada ejercicio tiene guía >= 4, cuestionario >= 11 sin IDs repetidos, opciones únicas y resolución finita', () => {
    for (const { metodo, banco, columnas } of bancos) {
      for (const e of banco) {
        expect(e.guia.length).withContext(`${metodo}/${e.id} guía`).toBeGreaterThanOrEqual(4);
        expect(e.cuestionario?.length ?? 0)
          .withContext(`${metodo}/${e.id} cuestionario`)
          .toBeGreaterThanOrEqual(11);

        const idsPreguntas = (e.cuestionario ?? []).map((p) => p.id);
        expect(new Set(idsPreguntas).size)
          .withContext(`${metodo}/${e.id} IDs repetidos`)
          .toBe(idsPreguntas.length);

        for (const p of e.cuestionario ?? []) {
          expect(p.opciones.filter((o) => o.id === p.correcta).length)
            .withContext(`${e.id}/${p.id}`)
            .toBe(1);
          expect(new Set(p.opciones.map((o) => o.texto)).size)
            .withContext(`${e.id}/${p.id} opciones repetidas`)
            .toBe(p.opciones.length);
          expect(p.explicacion.length).withContext(`${e.id}/${p.id}`).toBeGreaterThan(5);
        }

        const valor = e.resolucion?.valorCorrecto;
        expect(typeof valor).withContext(`${e.id} valorCorrecto`).toBe('number');
        expect(Number.isFinite(valor as number)).withContext(`${e.id} finito`).toBeTrue();

        expect(e.tabla.columnas).toEqual([...columnas]);
        expect(e.tabla.filas.length).withContext(`${e.id} filas`).toBeGreaterThan(0);
        for (const fila of e.tabla.filas) {
          for (const col of columnas) {
            expect(Object.prototype.hasOwnProperty.call(fila, col.key))
              .withContext(`${e.id} falta columna ${col.key}`)
              .toBeTrue();
          }
        }
      }
    }
  });

  it('verifica que valorCorrecto y tabla coinciden exactamente con errores.algoritmos.ts', () => {
    for (const { metodo, banco } of bancos) {
      for (const e of banco) {
        const valorCorrecto = e.resolucion!.valorCorrecto as number;
        if (metodo === 'cifras-significativas') {
          const val = parsearNumeroMostrado(e.tabla.filas[0]['valor']);
          const cifras = parsearNumeroMostrado(e.parametros[1].valor);
          const r = redondearCifrasSignificativas(val, cifras);
          expect(valorCorrecto).withContext(e.id).toBeCloseTo(r.redondeado, 10);
          expect(e.tabla.filas[0]['redondeado']).toBe(numero(r.redondeado, 10));
          expect(e.tabla.filas[0]['errorAbs']).toBe(numero(r.errorAbsoluto, 10));
        } else if (metodo === 'error-absoluto-relativo') {
          const verdadero = parsearNumeroMostrado(e.tabla.filas[0]['verdadero']);
          const aproximado = parsearNumeroMostrado(e.tabla.filas[0]['aproximado']);
          const r = calcularErrores(verdadero, aproximado);
          const etiqueta = (e.resolucion?.etiqueta ?? '').toLowerCase();
          const esperado = etiqueta.includes('porcentual')
            ? r.errorPorcentual
            : etiqueta.includes('relativo')
              ? r.errorRelativo
              : r.errorAbsoluto;
          expect(valorCorrecto).withContext(e.id).toBeCloseTo(esperado, 8);
          expect(e.tabla.filas[0]['errorAbs']).toBe(numero(r.errorAbsoluto, 10));
        } else if (metodo === 'taylor') {
          const x = parsearNumeroMostrado(e.parametros[0].valor);
          const centro = parsearNumeroMostrado(e.parametros[1].valor);
          const grado = parsearNumeroMostrado(e.parametros[2].valor);
          const r = taylorExp(x, centro, grado);
          const etiqueta = (e.resolucion?.etiqueta ?? '').toLowerCase();
          const esperado = etiqueta.includes('cota')
            ? r.cotaResto
            : etiqueta.includes('error')
              ? r.errorAbsoluto
              : r.suma;
          expect(valorCorrecto).withContext(e.id).toBeCloseTo(esperado, 6);
          expect(e.tabla.filas.length).toBe(grado + 1);
          expect(e.tabla.filas[grado]['suma']).toBe(numero(r.suma, 10));
        } else {
          const x = parsearNumeroMostrado(e.tabla.filas[0]['valor']);
          const dx = parsearNumeroMostrado(e.tabla.filas[0]['errorAbs']);
          const y = parsearNumeroMostrado(e.tabla.filas[1]['valor']);
          const dy = parsearNumeroMostrado(e.tabla.filas[1]['errorAbs']);
          const magF = String(e.tabla.filas[2]['magnitud']);
          const op: OperacionPropagacion = magF.includes('suma')
            ? 'suma'
            : magF.includes('producto')
              ? 'producto'
              : 'cociente';
          const r = propagarError(op, x, dx, y, dy);
          const etiqueta = (e.resolucion?.etiqueta ?? '').toLowerCase();
          const esperado = etiqueta.includes('porcentual')
            ? r.errorPorcentual
            : etiqueta.includes('error absoluto')
              ? r.errorAbsoluto
              : r.f;
          expect(valorCorrecto).withContext(e.id).toBeCloseTo(esperado, 8);
        }
      }
    }
  });

  it('todas las fórmulas KaTeX del banco se compilan sin errores y sin "/" dentro de $...$', () => {
    for (const { metodo, banco } of bancos) {
      for (const e of banco) {
        const textos: [string, string | undefined][] = [
          ['titulo', e.titulo],
          ['enunciado', e.enunciado],
          ['planteamiento', e.planteamiento],
          ['interpretacion', e.interpretacion],
          ['algoritmo', e.algoritmo],
          ['criterio', e.criterio],
          ['conclusion', e.conclusion],
          ['pista', e.pista],
          ['respuestaFinalTexto', e.resolucion?.respuestaFinalTexto],
          ...e.pasos.map((p, idx): [string, string] => [`paso[${idx}]`, p]),
          ...e.guia.map((g, idx): [string, string] => [`guia[${idx}].explicacion`, g.explicacion]),
          ...(e.cuestionario ?? []).flatMap((q): [string, string][] => [
            [`${q.id}.enunciado`, q.enunciado],
            [`${q.id}.explicacion`, q.explicacion],
            ...q.opciones.map((o): [string, string] => [`${q.id}.op(${o.id})`, o.texto]),
          ]),
        ];

        for (const [campo, valor] of textos) {
          if (valor) validarKatexEnTexto(valor, `${metodo}/${e.id}/${campo}`);
        }
      }
    }
  });

  it('SesionPracticaService genera tandas de 6 (3 numéricos + 3 casuísticas) con 4 preguntas y renueva tandas disjuntas sin mutar el banco', () => {
    for (const { metodo, banco } of bancos) {
      const sesion = new SesionPracticaService();
      const clave = `modulo0:${metodo}`;
      const longitudesOriginales = banco.map((e: EjercicioModulo0Banco) => e.cuestionario!.length);

      const tanda = sesion.tanda(clave, banco);
      const primera = tanda();

      expect(primera.length).withContext(metodo).toBe(6);
      expect(primera.filter((e) => e.tipo === 'numerico').length).withContext(metodo).toBe(3);
      expect(primera.filter((e) => e.tipo === 'casuistica').length).withContext(metodo).toBe(3);
      for (const e of primera) {
        expect(e.cuestionario?.length).withContext(e.id).toBe(4);
      }

      sesion.renovar(clave, banco);
      const segunda = tanda();

      expect(segunda.length).withContext(metodo).toBe(6);
      expect(segunda.filter((e) => e.tipo === 'numerico').length).withContext(metodo).toBe(3);
      expect(segunda.filter((e) => e.tipo === 'casuistica').length).withContext(metodo).toBe(3);

      const idsPrimera = new Set(primera.map((e) => e.id));
      expect(segunda.some((e) => idsPrimera.has(e.id)))
        .withContext(`${metodo}: la renovación debe ser disjunta`)
        .toBeFalse();

      expect(banco.map((e) => e.cuestionario!.length)).toEqual(longitudesOriginales);
    }
  });
});
