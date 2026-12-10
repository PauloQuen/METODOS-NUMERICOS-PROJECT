import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { crearBancoModulo4, type MetodoModulo4Banco } from './crear-banco';
import { PracticaM4Service } from './practica.service';
import type { EjercicioModulo4 } from '../modelos/modulo4.model';
import { EJERCICIOS_TRAPECIO } from '../tipos/newton-cotes/trapecio/trapecio.contenido';
import { EJERCICIOS_SIMPSON } from '../tipos/newton-cotes/simpson/simpson.contenido';
import { trapecioCompuesto } from '../tipos/newton-cotes/trapecio/trapecio.algoritmo';
import { simpsonCompuesto } from '../tipos/newton-cotes/simpson/simpson.algoritmo';
import { FuncionEvaluable } from '../../../shared/domain/numerico/evaluador-funciones';
import { TrapecioAutoevaluacion } from '../tipos/newton-cotes/trapecio/tabs/trapecio-autoevaluacion';
import { SimpsonAutoevaluacion } from '../tipos/newton-cotes/simpson/tabs/simpson-autoevaluacion';

const BANCO_TRAPECIO = crearBancoModulo4(EJERCICIOS_TRAPECIO, 'trapecio');
const BANCO_SIMPSON = crearBancoModulo4(EJERCICIOS_SIMPSON, 'simpson');

function recolectarTextos(valor: unknown, salida: string[] = []): string[] {
  if (typeof valor === 'string') {
    salida.push(valor);
    return salida;
  }
  if (Array.isArray(valor)) {
    valor.forEach((v) => recolectarTextos(v, salida));
    return salida;
  }
  if (valor && typeof valor === 'object') {
    for (const [clave, v] of Object.entries(valor)) {
      if (clave === 'funcion') continue;
      recolectarTextos(v, salida);
    }
  }
  return salida;
}

describe('Banco y selección de autoevaluación del Módulo 4', () => {
  const bancos: [MetodoModulo4Banco, readonly EjercicioModulo4[], EjercicioModulo4[]][] = [
    ['trapecio', EJERCICIOS_TRAPECIO, BANCO_TRAPECIO],
    ['simpson', EJERCICIOS_SIMPSON, BANCO_SIMPSON],
  ];

  for (const [metodo, base, banco] of bancos) {
    describe(`banco de ${metodo}`, () => {
      it('tiene 24 ejercicios únicos (12 numéricos y 12 casuísticas) y conserva los base', () => {
        expect(banco.length).toBe(24);
        expect(new Set(banco.map((e) => e.id)).size).toBe(24);
        expect(banco.filter((e) => e.tipo === 'numerico').length).toBe(12);
        expect(banco.filter((e) => e.tipo === 'casuistica').length).toBe(12);

        for (const e of banco) {
          expect(e.id.includes(':')).withContext(e.id).toBeFalse();
        }

        for (const original of base) {
          const encontrado = banco.find((e) => e.id === original.id);
          expect(encontrado).withContext(original.id).toBeDefined();
          expect(encontrado!.titulo).toBe(original.titulo);
          expect(original.cuestionario!.length).toBe(3);
          for (const q of original.cuestionario!) {
            expect(encontrado!.cuestionario!.some((p) => p.id === q.id)).toBeTrue();
          }
          expect(encontrado!.cuestionario!.length).toBe(15);
        }
      });

      it('compila todas las funciones y las resuelve sin errores con el algoritmo puro', () => {
        for (const e of banco) {
          const f = FuncionEvaluable.compilar(e.calculo.funcion);
          const entrada = {
            f: (x: number) => f.evaluar(x),
            a: e.calculo.a,
            b: e.calculo.b,
            n: e.calculo.n,
            valorExacto: e.calculo.valorExacto,
          };
          const r =
            metodo === 'trapecio' ? trapecioCompuesto(entrada) : simpsonCompuesto(entrada);
          expect(r.mensaje).withContext(e.id).toBeUndefined();
          expect(Number.isFinite(r.integral)).withContext(e.id).toBeTrue();

          if (metodo === 'simpson') {
            expect(e.calculo.n).toBeGreaterThanOrEqual(2);
            expect(e.calculo.n % 2).toBe(0);
          }
        }

        if (metodo === 'trapecio') {
          expect(banco.some((e) => e.calculo.n % 2 === 1)).toBeTrue();
          expect(banco.some((e) => e.calculo.n % 2 === 0)).toBeTrue();
        }
      });

      it('tiene >= 12 preguntas válidas por ejercicio, opciones únicas y solo texto plano', () => {
        for (const e of banco) {
          const cuestionario = e.cuestionario ?? [];
          expect(cuestionario.length).withContext(e.id).toBeGreaterThanOrEqual(12);
          expect(new Set(cuestionario.map((p) => p.id)).size)
            .withContext(`${e.id}: ids de pregunta repetidos`)
            .toBe(cuestionario.length);

          for (const p of cuestionario) {
            expect(p.enunciado.trim().length).toBeGreaterThan(0);
            expect(p.explicacion.trim().length).toBeGreaterThan(0);
            expect(p.opciones.filter((o) => o.id === p.correcta).length)
              .withContext(`${e.id}/${p.id}`)
              .toBe(1);
            expect(new Set(p.opciones.map((o) => o.id)).size)
              .withContext(`${e.id}/${p.id}: ids de opción`)
              .toBe(p.opciones.length);
            expect(new Set(p.opciones.map((o) => o.texto)).size)
              .withContext(`${e.id}/${p.id}: textos de opción duplicados`)
              .toBe(p.opciones.length);
          }

          for (const texto of recolectarTextos(e)) {
            expect(texto.includes('$')).withContext(`${e.id}: contiene $ -> ${texto}`).toBeFalse();
            expect(texto.includes('∫₀^π')).withContext(`${e.id}: contiene ∫₀^π`).toBeFalse();
          }
        }
      });
    });
  }

  describe('PracticaM4Service', () => {
    it('elige 6 ejercicios (3+3), 4 preguntas por ejercicio y tandas disjuntas en 10 renovaciones', () => {
      const servicio = new PracticaM4Service();
      const tanda = servicio.tanda('trapecio', BANCO_TRAPECIO);

      for (let i = 0; i < 10; i++) {
        const actual = tanda();
        expect(actual.length).toBe(6);
        expect(actual.filter((e) => e.tipo === 'numerico').length).toBe(3);
        expect(actual.filter((e) => e.tipo === 'casuistica').length).toBe(3);
        expect(new Set(actual.map((e) => e.id)).size).toBe(6);

        for (const e of actual) {
          expect(e.cuestionario!.length).toBe(4);
          expect(new Set(e.cuestionario!.map((p) => p.id)).size).toBe(4);
          for (const p of e.cuestionario!) {
            expect(p.opciones.some((o) => o.id === p.correcta)).toBeTrue();
            if (p.tipo === 'verdadero-falso') {
              expect(p.opciones.map((o) => o.id)).toEqual(['v', 'f']);
            }
          }
        }

        servicio.nuevaTanda('trapecio', BANCO_TRAPECIO);
        const siguiente = tanda();
        expect(siguiente.some((e) => actual.some((a) => a.id === e.id))).toBeFalse();
      }

      // Nunca muta el banco original
      expect(BANCO_TRAPECIO[0].cuestionario!.length).toBe(15);
      expect(BANCO_TRAPECIO[4].cuestionario!.length).toBe(12);
    });

    it('mantiene aisladas las sesiones de trapecio y simpson', () => {
      const servicio = new PracticaM4Service();
      const tTrap = servicio.tanda('trapecio', BANCO_TRAPECIO);
      const tSimp = servicio.tanda('simpson', BANCO_SIMPSON);

      const idsTrapInicial = tTrap().map((e) => e.id);
      const idsSimpInicial = tSimp().map((e) => e.id);

      expect(idsTrapInicial.every((id) => id.startsWith('tr-'))).toBeTrue();
      expect(idsSimpInicial.every((id) => id.startsWith('si-'))).toBeTrue();

      servicio.nuevaTanda('trapecio', BANCO_TRAPECIO);
      expect(tSimp().map((e) => e.id)).toEqual(idsSimpInicial);
      expect(tTrap().map((e) => e.id)).not.toEqual(idsTrapInicial);
    });
  });

  describe('Componentes de autoevaluación de Trapecio y Simpson', () => {
    beforeEach(() => {
      TestBed.configureTestingModule({
        imports: [TrapecioAutoevaluacion, SimpsonAutoevaluacion],
        providers: [provideZonelessChangeDetection()],
      });
    });

    it('TrapecioAutoevaluacion muestra encabezado, botón "Generar otra tanda", 6 bloques y renueva sin repetir', () => {
      const fixture = TestBed.createComponent(TrapecioAutoevaluacion);
      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      expect(el.textContent).toContain('Banco de 24 ejercicios');
      const boton = el.querySelector<HTMLButtonElement>('.lista-m4-tab__nueva-tanda');
      expect(boton).not.toBeNull();
      expect(boton!.textContent!.trim()).toBe('Generar otra tanda');

      const bloquesIniciales = el.querySelectorAll('app-bloque-ejercicio-integracion');
      expect(bloquesIniciales.length).toBe(6);
      const idsIniciales = fixture.componentInstance.ejercicios().map((e) => e.id);

      boton!.click();
      fixture.detectChanges();

      const bloquesNuevos = el.querySelectorAll('app-bloque-ejercicio-integracion');
      expect(bloquesNuevos.length).toBe(6);
      const idsNuevos = fixture.componentInstance.ejercicios().map((e) => e.id);
      expect(idsNuevos.some((id) => idsIniciales.includes(id))).toBeFalse();
    });

    it('SimpsonAutoevaluacion muestra encabezado, botón "Generar otra tanda", 6 bloques y renueva sin repetir', () => {
      const fixture = TestBed.createComponent(SimpsonAutoevaluacion);
      fixture.detectChanges();

      const el: HTMLElement = fixture.nativeElement;
      expect(el.textContent).toContain('Banco de 24 ejercicios');
      const boton = el.querySelector<HTMLButtonElement>('.lista-m4-tab__nueva-tanda');
      expect(boton).not.toBeNull();
      expect(boton!.textContent!.trim()).toBe('Generar otra tanda');

      const bloquesIniciales = el.querySelectorAll('app-bloque-ejercicio-integracion');
      expect(bloquesIniciales.length).toBe(6);
      const idsIniciales = fixture.componentInstance.ejercicios().map((e) => e.id);

      boton!.click();
      fixture.detectChanges();

      const bloquesNuevos = el.querySelectorAll('app-bloque-ejercicio-integracion');
      expect(bloquesNuevos.length).toBe(6);
      const idsNuevos = fixture.componentInstance.ejercicios().map((e) => e.id);
      expect(idsNuevos.some((id) => idsIniciales.includes(id))).toBeFalse();
    });
  });
});
