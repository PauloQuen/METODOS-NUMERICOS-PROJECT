import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { LuService } from '../lu.service';
import { LuCalculadora } from './lu-calculadora';

function botonPorTexto(host: HTMLElement, texto: string): HTMLButtonElement {
  const encontrado = Array.from(host.querySelectorAll<HTMLButtonElement>('button')).find(
    (b) => b.textContent?.trim() === texto,
  );
  if (!encontrado) {
    throw new Error(`No se encontró el botón "${texto}"`);
  }
  return encontrado;
}

describe('LuCalculadora', () => {
  let fixture: ComponentFixture<LuCalculadora>;
  let host: HTMLElement;
  let servicio: LuService;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection()],
    });
    fixture = TestBed.createComponent(LuCalculadora);
    host = fixture.nativeElement as HTMLElement;
    servicio = fixture.debugElement.injector.get(LuService);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('muestra la tarjeta guía inicial antes de calcular y no incluye gráficos', () => {
    expect(host.querySelector('.guia-card')).not.toBeNull();
    expect(host.querySelector('.demo')).toBeNull();
    expect(
      host.querySelector('canvas, svg:not(.katex svg), app-grafico-sistema, app-grafico-metodo'),
    ).toBeNull();
  });

  it('calcula el sistema inicial con Doolittle, muestra L/U en KaTeX sin errores ni gráficos', async () => {
    botonPorTexto(host, 'Calcular').click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(host.querySelector('.guia-card')).toBeNull();
    expect(host.querySelector('.resumen-card')).not.toBeNull();
    expect(host.querySelector('.demo')).not.toBeNull();
    expect(host.textContent).toContain('triangular inferior');
    expect(host.textContent).toContain('triangular superior');
    expect(host.textContent).toContain('Doolittle');
    expect(host.querySelectorAll('app-matriz-vista .katex').length).toBeGreaterThanOrEqual(2);
    expect(host.querySelectorAll('app-math .katex').length).toBeGreaterThan(3);
    expect(host.querySelector('.katex-error')).toBeNull();
    expect(host.querySelector('.operacion-actual__formula')?.textContent).not.toContain('/');
    expect(
      host.querySelector('canvas, svg:not(.katex svg), app-grafico-sistema, app-grafico-metodo'),
    ).toBeNull();
  });

  it('permite avanzar paso a paso, ver todo hasta la solución y reiniciar', async () => {
    servicio.calcular('2 1 -1\n-3 -1 2\n-2 1 2', '8 -11 -3');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(host.querySelector('.tabla-scroll')).toBeNull();

    botonPorTexto(host, 'Siguiente paso').click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(host.querySelector('.paso-contador')?.textContent).toContain('Paso 1 de');
    expect(host.querySelectorAll('.tabla-scroll tbody tr').length).toBe(1);
    expect(host.querySelector('.katex-error')).toBeNull();

    botonPorTexto(host, 'Ver todo').click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(host.querySelector('.mensaje.completado')).not.toBeNull();
    expect(botonPorTexto(host, 'Siguiente paso').disabled).toBeTrue();
    expect(botonPorTexto(host, 'Ver todo').disabled).toBeTrue();
    expect(host.querySelectorAll('.tabla-scroll tbody tr').length).toBeGreaterThan(2);
    expect(host.querySelector('.katex-error')).toBeNull();

    botonPorTexto(host, 'Reiniciar').click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(host.querySelector('.paso-contador')?.textContent).toContain('Paso 0 de');
    expect(host.querySelector('.tabla-scroll')).toBeNull();
    expect(botonPorTexto(host, 'Paso anterior').disabled).toBeTrue();
  });

  it('diagnostica pivote nulo en la columna 1 paso a paso sin romperse', async () => {
    servicio.calcular('0 1\n2 3', '1 5');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(host.querySelector('.resumen-card .mensaje.fallido')).not.toBeNull();
    expect(host.querySelector('.demo')).not.toBeNull();

    botonPorTexto(host, 'Ver todo').click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(host.querySelector('.demo .mensaje.fallido')).not.toBeNull();
    expect(host.textContent).toContain('Pivote nulo');
    expect(host.querySelector('.katex-error')).toBeNull();
  });

  it('soporta sistemas 1×1, mayores a 6×6 y limpieza al estado inicial', async () => {
    servicio.calcular('5', '15');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(host.querySelector('.resumen-card')).not.toBeNull();
    expect(host.querySelector('.katex-error')).toBeNull();

    const matriz7 = Array.from({ length: 7 }, (_, i) =>
      Array.from({ length: 7 }, (_, j) => (i === j ? 3 : 0)).join(' '),
    ).join('\n');
    const b7 = '3 6 9 12 15 18 21';
    servicio.calcular(matriz7, b7);
    fixture.detectChanges();
    await fixture.whenStable();

    expect(host.querySelector('.resumen-card .contexto__sistema')?.textContent).toMatch(/7\s*×\s*7/);
    expect(host.querySelector('.katex-error')).toBeNull();

    botonPorTexto(host, 'Limpiar').click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(host.querySelector('.guia-card')).not.toBeNull();
    expect(host.querySelector('.demo')).toBeNull();
  });
});
