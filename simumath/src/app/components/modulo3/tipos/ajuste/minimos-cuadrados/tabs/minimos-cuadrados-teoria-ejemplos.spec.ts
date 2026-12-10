import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MinimosCuadradosEjemplos } from './minimos-cuadrados-ejemplos';
import { MinimosCuadradosTeoria } from './minimos-cuadrados-teoria';

describe('Mínimos Cuadrados — Teoría y Ejemplos interactivos (SVG + KaTeX)', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection()],
    }),
  );

  it('MinimosCuadradosTeoria renderiza teoría completa, SVG sin NaN/Infinity, KaTeX sin errores y recursos al final', async () => {
    const fixture = TestBed.createComponent(MinimosCuadradosTeoria);
    fixture.detectChanges();
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('canvas')).toBeNull();
    expect(host.querySelector('app-grafico-metodo')).toBeNull();

    const svgPrincipal = host.querySelector('svg.grafica');
    const svgResiduos = host.querySelector('.grafica-error svg');
    expect(svgPrincipal).not.toBeNull();
    expect(svgResiduos).not.toBeNull();
    expect(svgPrincipal!.innerHTML).not.toMatch(/NaN|Infinity/);
    expect(svgResiduos!.innerHTML).not.toMatch(/NaN|Infinity/);

    expect(host.querySelectorAll('app-math .katex').length).toBeGreaterThan(10);
    expect(host.querySelector('.katex-error')).toBeNull();
    expect(host.querySelector('.formula')?.textContent).not.toContain('/');
    expect(host.querySelector('.fundamento')?.textContent).not.toContain('/');
    expect(host.querySelector('.operacion-actual')?.textContent).not.toContain('/');

    expect(host.querySelectorAll('.pasos > li').length).toBe(5);
    expect(host.querySelectorAll('details').length).toBe(5);
    expect(host.querySelector('.balance .ventajas')).not.toBeNull();
    expect(host.querySelector('.balance .limitaciones')).not.toBeNull();
    expect(host.querySelector('.consejos')).not.toBeNull();

    expect(host.querySelector('article.teoria > :last-child')?.tagName.toLowerCase()).toBe(
      'app-recursos-teoria-m3',
    );
    expect(host.querySelectorAll('app-recursos-teoria-m3 a.recurso').length).toBeGreaterThanOrEqual(4);
  });

  it('MinimosCuadradosTeoria cambia entre los 3 casos didácticos y controla el checkbox de cuadrados rᵢ²', async () => {
    const fixture = TestBed.createComponent(MinimosCuadradosTeoria);
    fixture.detectChanges();
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    const comp = fixture.componentInstance;

    expect(comp.mostrarCuadrados()).toBeTrue();
    expect(host.querySelectorAll('rect.residuo-cuadrado').length).toBe(5);

    const chk = host.querySelector<HTMLInputElement>('.comparar-toggle input')!;
    chk.checked = false;
    chk.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(comp.mostrarCuadrados()).toBeFalse();
    expect(host.querySelectorAll('rect.residuo-cuadrado').length).toBe(0);

    chk.checked = true;
    chk.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    await fixture.whenStable();

    const botonesCaso = Array.from(host.querySelectorAll<HTMLButtonElement>('.segmentos button'));
    expect(botonesCaso.length).toBe(3);

    botonesCaso[1].click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(comp.casoId()).toBe('outlier');
    expect(comp.paso()).toBe(0);
    expect(host.querySelector('svg.grafica')?.innerHTML).not.toMatch(/NaN|Infinity/);
    expect(host.querySelector('.grafica-error svg')?.innerHTML).not.toMatch(/NaN|Infinity/);

    botonesCaso[2].click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(comp.casoId()).toBe('curva');
    expect(host.querySelector('svg.grafica')?.innerHTML).not.toMatch(/NaN|Infinity/);
    expect(host.querySelector('.grafica-error svg')?.innerHTML).not.toMatch(/NaN|Infinity/);
    expect(host.querySelector('.katex-error')).toBeNull();
  });

  it('MinimosCuadradosTeoria avanza paso a paso hasta Σ, soporta Paso anterior, Ver todo y Reiniciar', async () => {
    const fixture = TestBed.createComponent(MinimosCuadradosTeoria);
    fixture.detectChanges();
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    const comp = fixture.componentInstance;
    const boton = (texto: string) =>
      Array.from(host.querySelectorAll<HTMLButtonElement>('.acciones button')).find(
        (b) => b.textContent?.trim() === texto,
      )!;

    expect(host.querySelectorAll('tbody tr').length).toBe(0);

    boton('Siguiente paso').click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(comp.paso()).toBe(1);
    expect(host.querySelectorAll('tbody tr').length).toBe(1);
    expect(host.querySelector('tbody tr.ultima')).not.toBeNull();
    expect(host.querySelectorAll('rect.residuo-cuadrado--activo').length).toBe(1);
    expect(host.querySelector('.operacion-actual')?.textContent).not.toContain('/');
    expect(host.querySelector('.katex-error')).toBeNull();

    boton('Paso anterior').click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(comp.paso()).toBe(0);

    boton('Ver todo').click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(comp.paso()).toBe(6);
    expect(comp.terminado()).toBeTrue();
    expect(host.querySelectorAll('tbody tr').length).toBe(6);
    expect(host.querySelector('tbody tr.fila-totales')).not.toBeNull();
    expect(host.querySelector('.mensaje.completado')).not.toBeNull();
    expect(host.querySelector('.operacion-actual')?.textContent).not.toContain('/');
    expect(host.querySelector('.katex-error')).toBeNull();

    boton('Reiniciar').click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(comp.paso()).toBe(0);
    expect(host.querySelectorAll('tbody tr').length).toBe(0);
  });

  it('MinimosCuadradosEjemplos renderiza 4 ejemplos con doble SVG sin NaN, casuísticas y KaTeX sin /', async () => {
    const fixture = TestBed.createComponent(MinimosCuadradosEjemplos);
    fixture.detectChanges();
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    const bloques = Array.from(host.querySelectorAll('.ejemplos__bloque'));
    expect(bloques.length).toBe(4);
    expect(host.querySelector('canvas')).toBeNull();
    expect(host.querySelector('app-grafico-metodo')).toBeNull();

    const graficasPrincipales = Array.from(host.querySelectorAll('svg.grafica'));
    const graficasResiduos = Array.from(host.querySelectorAll('.grafica-error svg'));
    expect(graficasPrincipales.length).toBe(4);
    expect(graficasResiduos.length).toBe(4);

    for (const svg of [...graficasPrincipales, ...graficasResiduos]) {
      expect(svg.innerHTML).not.toMatch(/NaN|Infinity/);
    }

    expect(host.querySelectorAll('.extraccion').length).toBe(2);
    expect(host.querySelector('.katex-error')).toBeNull();

    for (const formula of Array.from(host.querySelectorAll('.contexto__formula, .operacion-actual'))) {
      expect(formula.textContent).not.toContain('/');
    }

    const primerBloque = bloques[0];
    const btnSiguiente = Array.from(primerBloque.querySelectorAll<HTMLButtonElement>('button')).find(
      (b) => b.textContent?.trim() === 'Siguiente paso',
    )!;
    const btnVerTodo = Array.from(primerBloque.querySelectorAll<HTMLButtonElement>('button')).find(
      (b) => b.textContent?.trim() === 'Ver todo',
    )!;

    btnSiguiente.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(primerBloque.querySelectorAll('.demo tbody tr').length).toBe(1);
    expect(primerBloque.querySelector('.operacion-actual')?.textContent).not.toContain('/');
    expect(primerBloque.querySelector('.katex-error')).toBeNull();

    btnVerTodo.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(primerBloque.querySelectorAll('.demo tbody tr').length).toBe(6);
    expect(primerBloque.querySelector('.demo tbody tr.fila-totales')).not.toBeNull();
    expect(primerBloque.querySelector('.mensaje.completado')).not.toBeNull();
    expect(primerBloque.querySelector('.operacion-actual')?.textContent).not.toContain('/');
    expect(primerBloque.querySelector('.katex-error')).toBeNull();
  });
});
