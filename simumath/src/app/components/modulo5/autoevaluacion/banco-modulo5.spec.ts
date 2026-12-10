import { provideZonelessChangeDetection, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import katex from 'katex';
import type { EjercicioModulo5 } from '../modelos/modulo5.model';
import { compilarExacta, compilarF } from '../shared/edo';
import { eulerExplicito } from '../tipos/edo-clasicos/euler/euler.algoritmo';
import { EJERCICIOS_EULER } from '../tipos/edo-clasicos/euler/euler.contenido';
import { EulerAutoevaluacion } from '../tipos/edo-clasicos/euler/tabs/euler-autoevaluacion';
import { rungeKutta4 } from '../tipos/edo-clasicos/rk4/rk4.algoritmo';
import { EJERCICIOS_RK4 } from '../tipos/edo-clasicos/rk4/rk4.contenido';
import { Rk4Autoevaluacion } from '../tipos/edo-clasicos/rk4/tabs/rk4-autoevaluacion';
import { crearBancoModulo5, type MetodoModulo5Banco } from './crear-banco';
import { PracticaM5Service } from './practica.service';

const BANCO_EULER = crearBancoModulo5(EJERCICIOS_EULER, 'euler');
const BANCO_RK4 = crearBancoModulo5(EJERCICIOS_RK4, 'rk4');

const OMITIR_TEXTO = new Set([
  'id',
  'titulo',
  'tipo',
  'url',
  'videoUrl',
  'descripcion',
  'etiqueta',
  'funcion',
  'formula',
  'exacta',
  'nombre',
  'correcta',
  'key',
  'valorInicial',
]);

function textosDe(fuente: unknown, rutaBase: string): [string, string][] {
  const resultado: [string, string][] = [];
  const recorrer = (valor: unknown, ruta: string): void => {
    if (typeof valor === 'string') {
      const clave = ruta.split('.').at(-1)!;
      if (!OMITIR_TEXTO.has(clave)) {
        resultado.push([ruta, valor]);
      }
      return;
    }
    if (Array.isArray(valor)) {
      valor.forEach((v, i) => recorrer(v, `${ruta}[${i}]`));
      return;
    }
    if (valor && typeof valor === 'object') {
      for (const [k, v] of Object.entries(valor)) {
        recorrer(v, `${ruta}.${k}`);
      }
    }
  };
  recorrer(fuente, rutaBase);
  return resultado;
}

function extraerFormulas(texto: string): [string, boolean][] {
  const formulas: [string, boolean][] = [];
  const patron = /\$\$([\s\S]+?)\$\$|\$([^$\n]+?)\$/g;
  let m: RegExpExecArray | null;
  while ((m = patron.exec(texto)) !== null) {
    formulas.push([(m[1] ?? m[2]).trim(), Boolean(m[1])]);
  }
  return formulas;
}

describe('Banco y autoevaluación aleatoria del Módulo 5', () => {
  const bancos: { metodo: MetodoModulo5Banco; banco: EjercicioModulo5[]; base: readonly EjercicioModulo5[] }[] = [
    { metodo: 'euler', banco: BANCO_EULER, base: EJERCICIOS_EULER },
    { metodo: 'rk4', banco: BANCO_RK4, base: EJERCICIOS_RK4 },
  ];

  it('genera 24 ejercicios únicos (12 numéricos + 12 casuística) conservando los 6 base', () => {
    for (const { metodo, banco, base } of bancos) {
      expect(banco.length).withContext(metodo).toBe(24);
      expect(banco.filter((e) => e.tipo === 'numerico').length).withContext(metodo).toBe(12);
      expect(banco.filter((e) => e.tipo === 'casuistica').length).withContext(metodo).toBe(12);

      const ids = banco.map((e) => e.id);
      expect(new Set(ids).size).withContext(metodo).toBe(24);
      expect(ids.some((id) => id.includes(':'))).withContext(metodo).toBeFalse();

      // Conserva los 6 base sin mutar los arreglos exportados originales.
      expect(base.length).toBe(6);
      for (let i = 0; i < base.length; i++) {
        expect(banco[i].id).toBe(base[i].id);
        expect(base[i].cuestionario!.length).toBe(3);
        expect(banco[i].cuestionario!.length).toBe(15);
      }
    }
  });

  it('compila todas las funciones, verifica soluciones exactas y ejecuta los motores sin error', () => {
    for (const { metodo, banco } of bancos) {
      for (const e of banco) {
        const comp = compilarF(e.calculo.funcion);
        expect(comp.f).withContext(`${metodo}/${e.id}: ${comp.error ?? ''}`).toBeDefined();
        const exacta = compilarExacta(e.calculo.exacta);
        if (e.calculo.exacta) {
          expect(exacta).withContext(`${metodo}/${e.id}: exacta no compila`).toBeDefined();
          expect(exacta!(e.calculo.t0)).withContext(`${metodo}/${e.id}: y(t0)=y0`).toBeCloseTo(e.calculo.y0, 6);
          const tPrueba = (e.calculo.t0 + e.calculo.tFin) / 2;
          const eps = 1e-6;
          const dyDt = (exacta!(tPrueba + eps) - exacta!(tPrueba - eps)) / (2 * eps);
          const fEval = comp.f!(tPrueba, exacta!(tPrueba));
          expect(dyDt).withContext(`${metodo}/${e.id}: EDO no coincide con exacta`).toBeCloseTo(fEval, 4);
        }

        const entrada = {
          f: comp.f!,
          t0: e.calculo.t0,
          y0: e.calculo.y0,
          h: e.calculo.h,
          tFin: e.calculo.tFin,
          exacta,
        };
        const r = metodo === 'euler' ? eulerExplicito(entrada) : rungeKutta4(entrada);
        expect(r.mensaje).withContext(`${metodo}/${e.id}`).toBeUndefined();
        expect(Number.isFinite(r.yFinal)).withContext(`${metodo}/${e.id}`).toBeTrue();
      }
    }
  });

  it('cada ejercicio tiene >= 12 preguntas válidas con opciones de texto único', () => {
    for (const { metodo, banco } of bancos) {
      for (const e of banco) {
        const qs = e.cuestionario ?? [];
        expect(qs.length).withContext(`${metodo}/${e.id}`).toBeGreaterThanOrEqual(12);
        expect(new Set(qs.map((q) => q.id)).size).withContext(`${metodo}/${e.id}`).toBe(qs.length);

        for (const q of qs) {
          const opcionIds = q.opciones.map((o) => o.id);
          expect(opcionIds).withContext(`${metodo}/${e.id}/${q.id}`).toContain(q.correcta);
          expect(new Set(opcionIds).size).withContext(`${metodo}/${e.id}/${q.id}`).toBe(opcionIds.length);
          const textos = q.opciones.map((o) => o.texto.trim());
          expect(textos.every((t) => t.length > 0)).withContext(`${metodo}/${e.id}/${q.id}`).toBeTrue();
          expect(new Set(textos).size).withContext(`${metodo}/${e.id}/${q.id}`).toBe(textos.length);
          if (q.tipo === 'verdadero-falso') {
            expect(opcionIds).toEqual(['v', 'f']);
          }
        }
      }
    }
  });

  it('compila todas las fórmulas KaTeX y no deja matemática Unicode sin delimitar', () => {
    const unicodeMath = /[₁₂₃₄₅ₙ₊ᵗ′λ≤≥≈⁴⁵]/;
    const errores: string[] = [];
    const sinDelimitar: string[] = [];

    for (const { metodo, banco } of bancos) {
      for (const e of banco) {
        for (const [ruta, texto] of textosDe(e, `${metodo}/${e.id}`)) {
          const formulas = extraerFormulas(texto);
          for (const [tex, display] of formulas) {
            try {
              katex.renderToString(tex, {
                displayMode: display,
                throwOnError: true,
                strict: 'ignore',
                trust: false,
              });
            } catch (err) {
              errores.push(`${ruta}: ${tex} -> ${(err as Error).message}`);
            }
          }
          const prosa = texto.replace(/\$\$[\s\S]+?\$\$/g, '').replace(/\$[^$\n]+?\$/g, '');
          if (prosa.includes('$')) {
            errores.push(`${ruta}: delimitador $ desbalanceado en "${texto}"`);
          }
          if (unicodeMath.test(prosa)) {
            sinDelimitar.push(`${ruta}: ${prosa}`);
          }
        }
      }
    }

    expect(errores).toEqual([]);
    expect(sinDelimitar).toEqual([]);
  });

  it('PracticaM5Service elige 6 ejercicios (3+3), 4 preguntas, renueva sin repetir y aísla métodos', () => {
    const practica = new PracticaM5Service();
    const tandaEuler = practica.tanda('euler', BANCO_EULER);
    const tandaRk4 = practica.tanda('rk4', BANCO_RK4);

    expect(tandaEuler().some((e) => tandaRk4().some((r) => r.id === e.id))).toBeFalse();

    for (let i = 0; i < 10; i++) {
      const actual = tandaEuler();
      expect(actual.length).toBe(6);
      expect(actual.filter((e) => e.tipo === 'numerico').length).toBe(3);
      expect(actual.filter((e) => e.tipo === 'casuistica').length).toBe(3);
      expect(new Set(actual.map((e) => e.id)).size).toBe(6);

      for (const e of actual) {
        expect(e.id.includes(':')).toBeFalse();
        expect(e.cuestionario!.length).toBe(4);
        for (const p of e.cuestionario!) {
          expect(p.opciones.some((o) => o.id === p.correcta)).toBeTrue();
          if (p.tipo === 'verdadero-falso') {
            expect(p.opciones.map((o) => o.id)).toEqual(['v', 'f']);
          }
        }
      }

      practica.nuevaTanda('euler', BANCO_EULER);
      const siguiente = tandaEuler();
      const repetidos = siguiente.filter((e) => actual.some((a) => a.id === e.id));
      expect(repetidos.length).toBe(0);
    }

    // Nunca muta el banco original.
    expect(BANCO_EULER[0].cuestionario!.length).toBe(15);
    expect(BANCO_EULER[6].cuestionario!.length).toBe(12);
    expect(BANCO_RK4[0].cuestionario!.length).toBe(15);
    expect(BANCO_RK4[6].cuestionario!.length).toBe(12);
  });

  it('EulerAutoevaluacion y Rk4Autoevaluacion renderizan 6 bloques sin errores KaTeX y renuevan tanda al hacer clic', () => {
    TestBed.configureTestingModule({
      imports: [EulerAutoevaluacion, Rk4Autoevaluacion],
      providers: [provideZonelessChangeDetection()],
    });

    const verificar = <T extends { ejercicios: () => EjercicioModulo5[] }>(
      Componente: Type<T>,
    ): void => {
      const fixture = TestBed.createComponent(Componente);
      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      expect(el.textContent).toContain('Banco de 24 ejercicios');
      const boton = el.querySelector<HTMLButtonElement>('button.lista-m4-tab__nueva-tanda');
      expect(boton).not.toBeNull();
      expect(boton!.textContent!.trim()).toBe('Generar otra tanda');

      const bloquesAntes = el.querySelectorAll('app-bloque-ejercicio-edo');
      expect(bloquesAntes.length).toBe(6);
      expect(el.querySelectorAll('.katex-error').length).toBe(0);

      const idsAntes = fixture.componentInstance.ejercicios().map((e) => e.id);
      boton!.click();
      fixture.detectChanges();

      const bloquesDespues = el.querySelectorAll('app-bloque-ejercicio-edo');
      expect(bloquesDespues.length).toBe(6);
      expect(el.querySelectorAll('.katex-error').length).toBe(0);

      const idsDespues = fixture.componentInstance.ejercicios().map((e) => e.id);
      expect(idsDespues.some((id) => idsAntes.includes(id))).toBeFalse();
    };

    verificar(EulerAutoevaluacion);
    verificar(Rk4Autoevaluacion);
  });
});
