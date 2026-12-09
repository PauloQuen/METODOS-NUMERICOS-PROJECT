import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { GaussService } from '../gauss.service';
import { GaussCalculadora } from './gauss-calculadora';

function botonPorTexto(host: HTMLElement, texto: string): HTMLButtonElement {
  const encontrado = Array.from(host.querySelectorAll<HTMLButtonElement>('button')).find(
    (b) => b.textContent?.trim() === texto,
  );
  if (!encontrado) {
    throw new Error(`No se encontró el botón "${texto}"`);
  }
  return encontrado;
}

describe('GaussCalculadora', () => {
  let fixture: ComponentFixture<GaussCalculadora>;
  let host: HTMLElement;
  let servicio: GaussService;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection()],
    });
    fixture = TestBed.createComponent(GaussCalculadora);
    host = fixture.nativeElement as HTMLElement;
    servicio = fixture.debugElement.injector.get(GaussService);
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

  it('calcula el sistema inicial, renderiza KaTeX sin errores y muestra el sistema aumentado', async () => {
    botonPorTexto(host, 'Calcular').click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(host.querySelector('.guia-card')).toBeNull();
    expect(host.querySelector('.resumen-card')).not.toBeNull();
    expect(host.querySelector('.demo')).not.toBeNull();
    expect(host.textContent).toContain('Sistema aumentado');
    expect(host.querySelector('app-matriz-vista')).not.toBeNull();
    expect(host.querySelectorAll('app-math .katex').length).toBeGreaterThan(2);
    expect(host.querySelectorAll('app-matriz-vista .katex').length).toBeGreaterThanOrEqual(1);
    expect(host.querySelector('.katex-error')).toBeNull();
    expect(host.querySelector('.operacion-actual__formula')?.textContent).not.toContain('/');
    expect(
      host.querySelector('canvas, svg:not(.katex svg), app-grafico-sistema, app-grafico-metodo'),
    ).toBeNull();
  });

  it('permite avanzar paso a paso, saltar con Ver todo y reiniciar al paso 0', async () => {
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
    expect(host.querySelectorAll('.tabla-scroll tbody tr').length).toBeGreaterThan(1);
    expect(host.querySelector('.katex-error')).toBeNull();

    botonPorTexto(host, 'Reiniciar').click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(host.querySelector('.paso-contador')?.textContent).toContain('Paso 0 de');
    expect(host.querySelector('.tabla-scroll')).toBeNull();
    expect(botonPorTexto(host, 'Paso anterior').disabled).toBeTrue();
  });

  it('diagnostica sistemas singulares incluso cuando el pivote nulo ocurre en la columna 1', async () => {
    servicio.calcular('0 1\n0 2', '1 2');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(host.querySelector('.resumen-card .mensaje.fallido')).not.toBeNull();
    expect(host.querySelector('.demo')).not.toBeNull();

    botonPorTexto(host, 'Ver todo').click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(host.querySelector('.demo .mensaje.fallido')).not.toBeNull();
    expect(host.textContent).toContain('singular');
    expect(host.querySelector('.katex-error')).toBeNull();
  });

  it('soporta sistemas de dimensión 1×1 y mayores a 6×6 sin errores KaTeX', async () => {
    servicio.calcular('4', '8');
    fixture.detectChanges();
    await fixture.whenStable();

    expect(host.querySelector('.resumen-card')).not.toBeNull();
    expect(host.querySelector('.katex-error')).toBeNull();

    const matriz7 = Array.from({ length: 7 }, (_, i) =>
      Array.from({ length: 7 }, (_, j) => (i === j ? 2 : 0)).join(' '),
    ).join('\n');
    const b7 = '2 4 6 8 10 12 14';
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
