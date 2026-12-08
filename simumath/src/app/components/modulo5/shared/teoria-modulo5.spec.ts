import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { EulerTeoria } from '../tipos/edo-clasicos/euler/tabs/euler-teoria';
import { Rk4Teoria } from '../tipos/edo-clasicos/rk4/tabs/rk4-teoria';
import { EulerEjemplos } from '../tipos/edo-clasicos/euler/tabs/euler-ejemplos';
import { Rk4Ejemplos } from '../tipos/edo-clasicos/rk4/tabs/rk4-ejemplos';

describe('Teoría interactiva del Módulo 5 (SVG + KaTeX)', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection()],
    }),
  );

  for (const tipo of [EulerTeoria, Rk4Teoria]) {
    it(`${tipo.name} usa SVG sin canvas, renderiza KaTeX sin errores ni '/' y avanza pasos`, async () => {
      const fixture = TestBed.createComponent<unknown>(tipo);
      fixture.detectChanges();
      await fixture.whenStable();

      const host = fixture.nativeElement as HTMLElement;
      expect(host.querySelector('canvas')).toBeNull();

      const svg = host.querySelector('svg.grafica');
      expect(svg).not.toBeNull();
      expect(svg!.innerHTML).not.toMatch(/NaN|Infinity/);

      expect(host.querySelectorAll('app-math .katex').length).toBeGreaterThan(5);
      expect(host.querySelector('.katex-error')).toBeNull();
      expect(host.querySelector('.formula')?.textContent).not.toContain('/');

      const siguiente = Array.from(host.querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === 'Siguiente paso',
      )!;
      expect(siguiente).toBeTruthy();
      siguiente.click();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(host.querySelector('.katex-error')).toBeNull();
      expect(host.querySelector('.operacion-actual')?.textContent).not.toContain('/');
      expect(svg!.innerHTML).not.toMatch(/NaN|Infinity/);
      expect(host.querySelectorAll('tbody tr').length).toBe(2);
      expect(host.querySelectorAll('app-recursos-teoria a.recurso').length).toBeGreaterThanOrEqual(4);
      expect(host.querySelector('article.teoria > :last-child')?.tagName.toLowerCase()).toBe(
        'app-recursos-teoria',
      );
    });
  }

  for (const tipo of [EulerEjemplos, Rk4Ejemplos]) {
    it(`${tipo.name} presenta 4 ejemplos estilo Módulo 1 con SVG sin canvas y KaTeX sin '/'`, async () => {
      const fixture = TestBed.createComponent<unknown>(tipo);
      fixture.detectChanges();
      await fixture.whenStable();

      const host = fixture.nativeElement as HTMLElement;
      expect(host.querySelectorAll('.ejemplos__bloque').length).toBe(4);
      expect(host.querySelector('canvas')).toBeNull();

      const graficas = Array.from(host.querySelectorAll('svg.grafica'));
      expect(graficas.length).toBe(4);
      for (const svg of graficas) {
        expect(svg.innerHTML).not.toMatch(/NaN|Infinity/);
      }

      expect(host.querySelector('.katex-error')).toBeNull();

      const btnSiguiente = Array.from(host.querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === 'Siguiente paso',
      )!;
      expect(btnSiguiente).toBeTruthy();
      btnSiguiente.click();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(host.querySelector('.katex-error')).toBeNull();
      expect(host.querySelector('.operacion-actual')?.textContent).not.toContain('/');

      if (tipo === Rk4Ejemplos) {
        const tarjetas = Array.from(host.querySelectorAll('.ejemplos__bloque'));
        expect(tarjetas[0].querySelector('.poligonal-euler-comp')).not.toBeNull();
        const chk = tarjetas[0].querySelector<HTMLInputElement>('.comparar-toggle input')!;
        chk.checked = false;
        chk.dispatchEvent(new Event('change'));
        fixture.detectChanges();
        await fixture.whenStable();
        expect(tarjetas[0].querySelector('.poligonal-euler-comp')).toBeNull();
        const btnVerTodo2 = Array.from(tarjetas[1].querySelectorAll('button')).find(
          (b) => b.textContent?.trim() === 'Ver todo',
        )!;
        btnVerTodo2.click();
        fixture.detectChanges();
        await fixture.whenStable();
        expect(tarjetas[1].querySelector('.poligonal-euler-comp')).not.toBeNull();
      }
    });
  }

  it('EulerTeoria muestra inestabilidad en el caso rígido con h = 0.5 y se estabiliza con h = 0.1', async () => {
    const fixture = TestBed.createComponent(EulerTeoria);
    fixture.detectChanges();
    await fixture.whenStable();

    const comp = fixture.componentInstance;
    comp.seleccionarCaso('rigido');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(comp.esEstable()).toBeFalse();
    expect((fixture.nativeElement as HTMLElement).querySelector('.chip-error')).not.toBeNull();

    comp.pasoH.set(0.1);
    comp.paso.set(0);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(comp.esEstable()).toBeTrue();
    comp.verTodo();
    fixture.detectChanges();
    await fixture.whenStable();
    expect((fixture.nativeElement as HTMLElement).querySelector('svg.grafica')?.innerHTML).not.toMatch(/NaN|Infinity/);
  });

  it('Rk4Teoria muestra las cuatro pendientes y el toggle de comparación con Euler', async () => {
    const fixture = TestBed.createComponent(Rk4Teoria);
    fixture.detectChanges();
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    const comp = fixture.componentInstance;
    expect(comp.compararEuler()).toBeTrue();
    expect(host.querySelector('.poligonal-euler-comp')).not.toBeNull();

    comp.siguiente();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(host.querySelector('.pendiente-k1')).not.toBeNull();
    expect(host.querySelector('.pendiente-k2')).not.toBeNull();
    expect(host.querySelector('.pendiente-k3')).not.toBeNull();
    expect(host.querySelector('.pendiente-k4')).not.toBeNull();

    const checkbox = host.querySelector<HTMLInputElement>('.comparar-toggle input')!;
    checkbox.checked = false;
    checkbox.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(comp.compararEuler()).toBeFalse();
    expect(host.querySelector('.poligonal-euler-comp')).toBeNull();
  });
});
