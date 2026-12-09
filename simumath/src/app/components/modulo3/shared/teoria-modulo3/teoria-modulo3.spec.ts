import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TEORIA_LAGRANGE } from '../../tipos/interpolacion/lagrange/lagrange.contenido';
import { TEORIA_LAGRANGE as TEORIA_LAGRANGE_MEJORADO } from '../../tipos/interpolacion/lagrange-nuevo/lagrange.contenido';
import { TEORIA_MINIMOS_CUADRADOS } from '../../tipos/ajuste/minimos-cuadrados/minimos-cuadrados.contenido';
import { TeoriaModulo3Vista } from './teoria-modulo3';

describe('Teoría del Módulo 3', () => {
  const metodos = [
    ['Lagrange', TEORIA_LAGRANGE, String.raw`P(x)=\sum_{i=0}^n y_iL_i(x)`],
    ['Lagrange mejorado', TEORIA_LAGRANGE_MEJORADO, String.raw`P(x)=\sum_{i=0}^n y_iL_i(x)`],
    ['Mínimos cuadrados', TEORIA_MINIMOS_CUADRADOS, String.raw`\hat y=a_0+a_1x`],
  ] as const;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [TeoriaModulo3Vista],
      providers: [provideZonelessChangeDetection()],
    });
  });

  for (const [titulo, teoria, modelo] of metodos) {
    it(`presenta las ecuaciones y conserva al final todos los enlaces de ${titulo}`, () => {
      const fixture = TestBed.createComponent(TeoriaModulo3Vista);
      fixture.componentRef.setInput('teoria', teoria);
      fixture.componentRef.setInput('titulo', titulo);
      fixture.componentRef.setInput('modelo', modelo);
      fixture.componentRef.setInput('lecturaEjemplo', 'Lectura del gráfico');
      fixture.componentRef.setInput('videoTitulo', 'Video original');
      fixture.componentRef.setInput('videoDescripcion', 'Descripción del video');
      fixture.detectChanges();

      const host: HTMLElement = fixture.nativeElement;
      expect(host.querySelector('article > section:last-child h3')?.textContent)
        .toBe('Recursos para ampliar');
      expect(Array.from(host.querySelectorAll<HTMLAnchorElement>('a'), (link) =>
        link.getAttribute('href'),
      )).toEqual([teoria.videoUrl!, ...teoria.recursos.map(({ url }) => url)]);
      expect(host.querySelector('.katex-error')).toBeNull();
      expect(host.querySelectorAll('.katex-display').length).toBeGreaterThan(2);
      expect(host.querySelector('.katex-display .mfrac')).not.toBeNull();
    });
  }
});
