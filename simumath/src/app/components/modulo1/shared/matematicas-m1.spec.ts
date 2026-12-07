import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { NavigationEnd, Router } from '@angular/router';
import { Subject } from 'rxjs';
import katex from 'katex';
import { MatematicasM1 } from './matematicas-m1';
import { separarFormulas, texDeExpresion } from './formulas-m1';

@Component({
  standalone: true, hostDirectives: [MatematicasM1],
  template: `<p>{{ texto() }}</p>@if (visible()) { <section><span>{{ texto() }}</span></section> }
    <input [value]="texto()" /><svg><text>x₀ = 1</text></svg><button>Siguiente paso</button>`,
})
class Prueba {
  readonly texto = signal('La aproximación es xₙ₊₁ = g(xₙ).');
  readonly visible = signal(true);
}

describe('Matemáticas del Módulo 1', () => {
  const esperar = () => new Promise<void>(r => setTimeout(r, 0));
  it('convierte índices, potencias y radicales válidos', () => {
    for (const expr of [
      'xₙ₊₁ = g(xₙ)', 'x³ − 4x + 2 = 0', '√(4x − 2)', 'g′(x) = −1/x',
      'p = log(eₙ/eₙ₋₁) / log(eₙ₋₁/eₙ₋₂) ≈ 1.6206',
    ]) {
      expect(() => katex.renderToString(texDeExpresion(expr), { throwOnError: true })).not.toThrow();
    }
    expect(texDeExpresion('xₙ₊₁')).toBe('x_{n+1}');
    expect(texDeExpresion('³√u³')).toBe(String.raw`\sqrt[3]{u^{3}}`);
    expect(texDeExpresion('(b − a)/2')).toBe(String.raw`\dfrac{b - a}{2}`);
    const completa = separarFormulas('Definimos g(x) = (3x + cos(x))/4.');
    expect(completa.filter(t => t.tex).length).toBe(1);
    expect(() => katex.renderToString(completa.find(t => t.tex)!.tex!, { throwOnError: true })).not.toThrow();
    const orden = separarFormulas('p = log(eₙ/eₙ₋₁) / log(eₙ₋₁/eₙ₋₂) ≈ 1.6206').find(t => t.tex)!.tex!;
    expect(orden).toContain(String.raw`\dfrac{\log(e_{n}/e_{n-1})}{\log(e_{n-1}/e_{n-2})}`);
    expect(() => katex.renderToString(orden, { throwOnError: true })).not.toThrow();
  });
  it('conserva prosa y números aislados, y admite TeX explícito', () => {
    expect(separarFormulas('Se realizaron 20 pasos.').some(t => t.tex)).toBeFalse();
    expect(separarFormulas(String.raw`Error: $\frac{b-a}{2}$`)[1].tex).toBe(String.raw`\frac{b-a}{2}`);
  });
  it('actualiza fórmulas sin duplicarlas y no modifica formularios ni SVG', async () => {
    const eventos = new Subject<NavigationEnd>();
    TestBed.configureTestingModule({ providers: [
      provideZonelessChangeDetection(),
      { provide: Router, useValue: { events: eventos.asObservable() } },
    ] });
    const fixture = TestBed.createComponent(Prueba);
    fixture.detectChanges(); await esperar();
    const host: HTMLElement = fixture.nativeElement;
    expect(host.querySelectorAll('p .katex').length).toBeGreaterThan(0);
    const directiva = fixture.debugElement.injector.get(MatematicasM1);
    const recorrer = spyOn(directiva as any, 'recorrer').and.callThrough();
    eventos.next(new NavigationEnd(1, '/modulo1/antes', '/modulo1/despues'));
    await new Promise<void>(resolve => requestAnimationFrame(() => resolve()));
    expect(recorrer).toHaveBeenCalledWith(host, true);
    expect(host.querySelectorAll('p .katex').length).toBeGreaterThan(0);
    fixture.componentInstance.texto.set('Ahora xₙ₊₁ = 2.');
    fixture.detectChanges(); await esperar();
    expect(host.querySelector('p')?.textContent).toContain('Ahora');
    expect(host.querySelector('p')?.textContent).not.toContain('aproximación');
    expect(host.querySelector('input')?.value).toBe('Ahora xₙ₊₁ = 2.');
    expect(host.querySelector('svg text')?.textContent).toBe('x₀ = 1');
    expect(host.querySelector('svg .katex')).toBeNull();
    expect(host.querySelector('button')?.textContent).toBe('Siguiente paso');
    fixture.componentInstance.visible.set(false);
    fixture.detectChanges(); await esperar();
    expect(host.querySelector('section')).toBeNull();
    fixture.componentInstance.texto.set('Sin fórmulas.');
    fixture.detectChanges(); await esperar();
    expect(host.querySelector('p .katex')).toBeNull();
    expect(host.querySelector('p')?.textContent).toBe('Sin fórmulas.');
    fixture.destroy();
  });
});
