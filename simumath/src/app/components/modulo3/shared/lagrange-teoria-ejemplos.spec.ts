import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { LagrangeEjemplos as LagrangeEjemplosLegacy } from '../tipos/interpolacion/lagrange/tabs/lagrange-ejemplos';
import { LagrangeTeoria as LagrangeTeoriaLegacy } from '../tipos/interpolacion/lagrange/tabs/lagrange-teoria';
import { LagrangeEjemplos as LagrangeEjemplosNuevo } from '../tipos/interpolacion/lagrange-nuevo/tabs/lagrange-ejemplos';
import { LagrangeTeoria as LagrangeTeoriaNuevo } from '../tipos/interpolacion/lagrange-nuevo/tabs/lagrange-teoria';
import { LagrangeTeoriaVista } from './lagrange-teoria-vista/lagrange-teoria-vista';

function verificarSvgSinNaN(host: HTMLElement): void {
  expect(host.querySelector('canvas')).toBeNull();
  expect(host.querySelector('app-grafico-metodo')).toBeNull();

  const svgs = host.querySelectorAll('svg.grafica');
  expect(svgs.length).toBeGreaterThan(0);

  svgs.forEach((svg) => {
    expect(svg.getAttribute('viewBox')).toBe('0 0 600 300');
    const paths = svg.querySelectorAll('path');
    expect(paths.length).toBeGreaterThan(0);
    paths.forEach((p) => {
      const d = p.getAttribute('d') ?? '';
      expect(d.length).toBeGreaterThan(0);
      expect(d).not.toMatch(/NaN|Infinity/);
    });

    svg.querySelectorAll('circle').forEach((c) => {
      for (const attr of ['cx', 'cy', 'r']) {
        const val = c.getAttribute(attr);
        if (val !== null) {
          expect(Number.isFinite(Number(val))).withContext(`circle ${attr}=${val}`).toBeTrue();
        }
      }
    });

    svg.querySelectorAll('line').forEach((l) => {
      for (const attr of ['x1', 'x2', 'y1', 'y2']) {
        const val = l.getAttribute(attr);
        if (val !== null) {
          expect(Number.isFinite(Number(val))).withContext(`line ${attr}=${val}`).toBeTrue();
        }
      }
    });
  });
}

function verificarKatexLimpio(host: HTMLElement): void {
  expect(host.querySelectorAll('.katex-error').length).toBe(0);
  const formulas = host.querySelectorAll('.katex');
  expect(formulas.length).toBeGreaterThan(0);

  host.querySelectorAll('app-math').forEach((mathEl) => {
    const label = mathEl.getAttribute('aria-label') ?? '';
    expect(label).not.toContain('/');
  });

  host.querySelectorAll('.operacion-actual, .contexto__formula, .formula').forEach((bloque) => {
    const texto = bloque.textContent ?? '';
    expect(texto).not.toContain('/');
  });
}

function botonPorTexto(host: HTMLElement, texto: string): HTMLButtonElement {
  const btn = Array.from(host.querySelectorAll('button')).find((b) =>
    b.textContent?.includes(texto),
  );
  expect(btn).withContext(`Botón "${texto}" no encontrado`).toBeDefined();
  return btn as HTMLButtonElement;
}

describe('Lagrange: teoría y ejemplos con SVG puro y KaTeX', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        LagrangeTeoriaVista,
        LagrangeTeoriaLegacy,
        LagrangeTeoriaNuevo,
        LagrangeEjemplosLegacy,
        LagrangeEjemplosNuevo,
      ],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();
  });

  describe('<app-lagrange-teoria-vista>', () => {
    let fixture: ComponentFixture<LagrangeTeoriaVista>;
    let host: HTMLElement;

    beforeEach(() => {
      fixture = TestBed.createComponent(LagrangeTeoriaVista);
      fixture.detectChanges();
      host = fixture.nativeElement;
    });

    it('renderiza las secciones teóricas, 5 pasos, diagnóstico, balance, consejos y recursos al final', () => {
      expect(host.querySelector('.introduccion h2')?.textContent).toContain(
        'Interpolación polinómica de Lagrange',
      );
      expect(host.querySelectorAll('.flujo .tarjeta').length).toBe(3);
      expect(host.querySelector('.fundamento')).not.toBeNull();
      expect(host.querySelectorAll('details').length).toBe(4);
      expect(host.querySelectorAll('.pasos li').length).toBe(5);
      expect(host.querySelector('.balance .ventajas')).not.toBeNull();
      expect(host.querySelector('.balance .limitaciones')).not.toBeNull();
      expect(host.querySelector('.consejos')).not.toBeNull();

      const recursosEl = host.querySelector('app-recursos-teoria-m3');
      expect(recursosEl).not.toBeNull();
      const enlaces = recursosEl?.querySelectorAll('a.recurso') ?? [];
      expect(enlaces.length).toBeGreaterThanOrEqual(4);
      enlaces.forEach((a) => {
        expect(a.getAttribute('href')?.startsWith('https://')).toBeTrue();
      });

      const ultimaSeccion = host.querySelector('article.teoria > :last-child');
      expect(ultimaSeccion?.tagName.toLowerCase()).toBe('app-recursos-teoria-m3');

      verificarSvgSinNaN(host);
      verificarKatexLimpio(host);
    });

    it('permite cambiar de caso didáctico incluyendo el Fenómeno de Runge (7 nodos)', () => {
      const btnRunge = botonPorTexto(host, 'Fenómeno de Runge (7 nodos)');
      btnRunge.click();
      fixture.detectChanges();

      expect(btnRunge.getAttribute('aria-pressed')).toBe('true');
      const filasNodos = host.querySelectorAll('.tabla-scroll tbody tr:not(.fila-totales)');
      expect(filasNodos.length).toBe(7);
      expect(host.textContent).toContain('0 de 7');

      verificarSvgSinNaN(host);
      verificarKatexLimpio(host);
    });

    it('avanza paso a paso, activa el aporte individual, completa con Ver todo y reinicia', () => {
      const btnSiguiente = botonPorTexto(host, 'Siguiente paso');
      const btnAnterior = botonPorTexto(host, 'Paso anterior');
      const btnVerTodo = botonPorTexto(host, 'Ver todo');
      const btnReiniciar = botonPorTexto(host, 'Reiniciar');

      expect(btnAnterior.disabled).toBeTrue();
      expect(btnReiniciar.disabled).toBeTrue();

      btnSiguiente.click();
      fixture.detectChanges();

      expect(host.textContent).toContain('1 de 3');
      expect(host.querySelector('.curva-aporte')).not.toBeNull();
      expect(host.querySelector('.curva-parcial')).not.toBeNull();
      expect(host.querySelectorAll('.tabla-scroll tbody tr.ultima').length).toBe(1);
      verificarSvgSinNaN(host);
      verificarKatexLimpio(host);

      const toggleAporte = host.querySelector('.comparar-toggle input') as HTMLInputElement;
      toggleAporte.click();
      fixture.detectChanges();
      expect(host.querySelector('.curva-aporte')).toBeNull();

      btnVerTodo.click();
      fixture.detectChanges();
      expect(host.textContent).toContain('3 de 3');
      expect(host.querySelector('.mensaje.completado')).not.toBeNull();
      expect(btnSiguiente.disabled).toBeTrue();
      expect(btnVerTodo.disabled).toBeTrue();
      verificarSvgSinNaN(host);
      verificarKatexLimpio(host);

      btnReiniciar.click();
      fixture.detectChanges();
      expect(host.textContent).toContain('0 de 3');
      expect(btnAnterior.disabled).toBeTrue();
    });
  });

  it('LagrangeTeoria de lagrange y lagrange-nuevo renderizan la vista de teoría compartida', () => {
    for (const Comp of [LagrangeTeoriaLegacy, LagrangeTeoriaNuevo]) {
      const fixture = TestBed.createComponent(Comp);
      fixture.detectChanges();
      const host: HTMLElement = fixture.nativeElement;

      expect(host.querySelector('app-lagrange-teoria-vista')).not.toBeNull();
      expect(host.querySelector('app-recursos-teoria-m3')).not.toBeNull();
      verificarSvgSinNaN(host);
      verificarKatexLimpio(host);
    }
  });

  it('LagrangeEjemplos de lagrange y lagrange-nuevo renderizan 4 ejemplos con SVG y KaTeX sin errores ni /', () => {
    for (const Comp of [LagrangeEjemplosLegacy, LagrangeEjemplosNuevo]) {
      const fixture = TestBed.createComponent(Comp);
      fixture.detectChanges();
      const host: HTMLElement = fixture.nativeElement;

      const bloques = host.querySelectorAll('.ejemplos > .ejemplos__bloque');
      expect(bloques.length).toBe(4);
      expect(host.querySelectorAll('app-ejemplo-lagrange').length).toBe(4);

      verificarSvgSinNaN(host);
      verificarKatexLimpio(host);

      const primerBloque = bloques[0] as HTMLElement;
      const btnSiguiente = botonPorTexto(primerBloque, 'Siguiente paso');
      const btnVerTodo = botonPorTexto(primerBloque, 'Ver todo');

      btnSiguiente.click();
      fixture.detectChanges();
      expect(primerBloque.querySelector('.curva-aporte')).not.toBeNull();
      verificarSvgSinNaN(primerBloque);
      verificarKatexLimpio(primerBloque);

      btnVerTodo.click();
      fixture.detectChanges();
      expect(primerBloque.querySelector('.mensaje.completado')).not.toBeNull();
      verificarSvgSinNaN(primerBloque);
      verificarKatexLimpio(primerBloque);
    }
  });
});
