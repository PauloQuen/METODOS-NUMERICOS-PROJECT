import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import type { Columna } from '../../../../shared/models/metodo.model';
import type { CampoCalculadoraM5 } from '../../modelos/modulo5.model';
import { CAMPOS_CALCULADORA_EULER, COLUMNAS_EULER } from '../../tipos/edo-clasicos/euler/euler.config';
import { CAMPOS_CALCULADORA_RK4, COLUMNAS_RK4 } from '../../tipos/edo-clasicos/rk4/rk4.config';
import { EdoCalculadoraStore, type MetodoCalculadora } from '../edo-calculadora.store';
import { CalculadoraEdo } from './calculadora-edo';

@Component({
  standalone: true,
  imports: [CalculadoraEdo],
  template: `
    <app-calculadora-edo
      [metodo]="metodo()"
      [campos]="campos()"
      [columnas]="columnas()"
      titulo="Calculadora de prueba"
      intro="Intro de prueba"
    />
  `,
})
class HostCalculadora {
  readonly metodo = signal<MetodoCalculadora>('euler');
  readonly campos = signal<CampoCalculadoraM5[]>(CAMPOS_CALCULADORA_EULER);
  readonly columnas = signal<Columna[]>(COLUMNAS_EULER);
}

describe('CalculadoraEdo (SVG + KaTeX estilo EjemploEdo)', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HostCalculadora],
      providers: [provideZonelessChangeDetection(), EdoCalculadoraStore],
    });
  });

  function botonPorTexto(fixture: ComponentFixture<HostCalculadora>, texto: string): HTMLButtonElement {
    const encontrado = Array.from<HTMLButtonElement>(
      fixture.nativeElement.querySelectorAll('button'),
    ).find((b) => b.textContent?.trim().includes(texto));
    if (!encontrado) throw new Error(`No se encontró botón con texto "${texto}"`);
    return encontrado;
  }

  function inputPorEtiqueta(fixture: ComponentFixture<HostCalculadora>, fragmento: string): HTMLInputElement {
    const labels = Array.from<HTMLLabelElement>(fixture.nativeElement.querySelectorAll('label'));
    const label = labels.find((l) => l.textContent?.includes(fragmento));
    if (!label) throw new Error(`No se encontró label con "${fragmento}"`);
    const id = label.getAttribute('for');
    const input = fixture.nativeElement.querySelector(`#${id}`) as HTMLInputElement | null;
    if (!input) throw new Error(`No se encontró input con id "${id}"`);
    return input;
  }

  async function escribirCampo(
    fixture: ComponentFixture<HostCalculadora>,
    etiqueta: string,
    valor: string,
  ): Promise<void> {
    const inp = inputPorEtiqueta(fixture, etiqueta);
    inp.value = valor;
    inp.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();
  }

  async function calcular(fixture: ComponentFixture<HostCalculadora>): Promise<void> {
    botonPorTexto(fixture, 'Calcular').click();
    fixture.detectChanges();
    await fixture.whenStable();
  }

  it('muestra la guía inicial antes de calcular y conserva el panel de entrada', async () => {
    const fixture = TestBed.createComponent(HostCalculadora);
    fixture.detectChanges();
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('app-panel-calculadora-edo')).not.toBeNull();
    expect(host.querySelector('.calc-m5__guia')).not.toBeNull();
    expect(host.querySelector('svg.grafica')).toBeNull();
    expect(host.querySelector('.katex-error')).toBeNull();
  });

  it('calcula Euler con solución exacta, renderiza SVG/KaTeX válidos, avanza, reinicia y muestra tablas', async () => {
    const fixture = TestBed.createComponent(HostCalculadora);
    fixture.detectChanges();
    await fixture.whenStable();

    await escribirCampo(fixture, 'Solución exacta', '2*exp(t) - t - 1');
    await calcular(fixture);

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.calc-m5__guia')).toBeNull();
    expect(host.querySelector('.calc-m5__planteamiento')).not.toBeNull();
    expect(host.querySelector('.calc-m5__exacta')).not.toBeNull();

    const svg = host.querySelector('svg.grafica');
    expect(svg).not.toBeNull();
    expect(svg!.innerHTML).not.toMatch(/NaN|Infinity/);
    expect(svg!.querySelector('.curva-exacta')).not.toBeNull();
    expect(svg!.querySelectorAll('.campo-pendiente').length).toBeGreaterThan(0);

    const svgErr = host.querySelector('.grafica-error svg');
    expect(svgErr).not.toBeNull();
    expect(svgErr!.innerHTML).not.toMatch(/NaN|Infinity/);

    expect(host.querySelectorAll('app-math .katex').length).toBeGreaterThan(5);
    expect(host.querySelector('.katex-error')).toBeNull();
    expect(host.querySelector('.operacion-actual')?.textContent).not.toContain('/');

    // Paso 0 -> Siguiente paso
    botonPorTexto(fixture, 'Siguiente paso').click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(svg!.querySelector('.paso-triangulo')).not.toBeNull();
    expect(svg!.querySelector('.paso-tangente')).not.toBeNull();
    expect(svg!.querySelector('.linea-error')).not.toBeNull();
    expect(host.querySelector('.katex-error')).toBeNull();
    expect(host.querySelector('.operacion-actual')?.textContent).not.toContain('/');
    expect(svg!.innerHTML).not.toMatch(/NaN|Infinity/);

    // Ver todo -> completado y etiqueta final con <title>
    botonPorTexto(fixture, 'Ver todo').click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(host.querySelector('.mensaje.completado')).not.toBeNull();
    expect(svg!.querySelector('.rotulo-svg title')?.textContent).toContain('Valor final');

    // Reiniciar -> paso 0
    botonPorTexto(fixture, 'Reiniciar').click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host.querySelector('.mensaje.completado')).toBeNull();
    expect(svg!.querySelector('.paso-triangulo')).toBeNull();

    // Tablas de comparación y convergencia + botones CSV
    const texto = host.textContent ?? '';
    expect(texto).toContain('Comparación Euler vs RK4');
    expect(texto).toContain('Convergencia: error al reducir');
    expect(texto).toContain('Copiar tabla');
    expect(texto).toContain('Descargar CSV');
  });

  it('calcula Euler sin solución exacta ocultando la curva exacta, barras de error y convergencia', async () => {
    const fixture = TestBed.createComponent(HostCalculadora);
    fixture.detectChanges();
    await fixture.whenStable();

    await escribirCampo(fixture, 'Solución exacta', '');
    await calcular(fixture);

    const host = fixture.nativeElement as HTMLElement;
    const svg = host.querySelector('svg.grafica');
    expect(svg).not.toBeNull();
    expect(svg!.innerHTML).not.toMatch(/NaN|Infinity/);
    expect(svg!.querySelector('.curva-exacta')).toBeNull();
    expect(host.querySelector('.grafica-error')).toBeNull();
    expect(host.textContent).toContain('Orden del método');
    expect(host.textContent).toContain('Comparación Euler vs RK4');
    expect(host.textContent).not.toContain('Convergencia: error al reducir');
    expect(host.querySelector('.katex-error')).toBeNull();
  });

  it('calcula RK4 con exacta, muestra k1..k4 y permite alternar comparación con Euler', async () => {
    const fixture = TestBed.createComponent(HostCalculadora);
    fixture.componentInstance.metodo.set('rk4');
    fixture.componentInstance.campos.set(CAMPOS_CALCULADORA_RK4);
    fixture.componentInstance.columnas.set(COLUMNAS_RK4);
    fixture.detectChanges();
    await fixture.whenStable();

    await escribirCampo(fixture, 'Solución exacta', '2*exp(t) - t - 1');
    await calcular(fixture);

    const host = fixture.nativeElement as HTMLElement;
    const chk = host.querySelector<HTMLInputElement>('.comparar-toggle input');
    expect(chk).not.toBeNull();
    expect(chk!.checked).toBeTrue();

    botonPorTexto(fixture, 'Siguiente paso').click();
    fixture.detectChanges();
    await fixture.whenStable();

    const svg = host.querySelector('svg.grafica')!;
    expect(svg.innerHTML).not.toMatch(/NaN|Infinity/);
    expect(svg.querySelector('.pendiente-k1')).not.toBeNull();
    expect(svg.querySelector('.pendiente-k2')).not.toBeNull();
    expect(svg.querySelector('.pendiente-k3')).not.toBeNull();
    expect(svg.querySelector('.pendiente-k4')).not.toBeNull();
    expect(svg.querySelector('.poligonal-euler-comp')).not.toBeNull();
    expect(host.querySelector('.katex-error')).toBeNull();
    expect(host.querySelector('.operacion-actual')?.textContent).not.toContain('/');

    // Desactivar comparación con Euler
    chk!.checked = false;
    chk!.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(svg.querySelector('.poligonal-euler-comp')).toBeNull();
    expect(svg.innerHTML).not.toMatch(/NaN|Infinity/);
  });

  it('calcula RK4 sin solución exacta sin errores ni NaN/Infinity', async () => {
    const fixture = TestBed.createComponent(HostCalculadora);
    fixture.componentInstance.metodo.set('rk4');
    fixture.componentInstance.campos.set(CAMPOS_CALCULADORA_RK4);
    fixture.componentInstance.columnas.set(COLUMNAS_RK4);
    fixture.detectChanges();
    await fixture.whenStable();

    await escribirCampo(fixture, 'Solución exacta', '');
    await calcular(fixture);

    const host = fixture.nativeElement as HTMLElement;
    const svg = host.querySelector('svg.grafica')!;
    expect(svg.innerHTML).not.toMatch(/NaN|Infinity/);
    expect(svg.querySelector('.curva-exacta')).toBeNull();
    expect(host.querySelector('.grafica-error')).toBeNull();
    expect(host.textContent).toContain('Orden del método');
    expect(host.querySelector('.katex-error')).toBeNull();
  });

  it('muestra deslizador, paginación y limita círculos/barras cuando hay más de 80 pasos', async () => {
    const fixture = TestBed.createComponent(HostCalculadora);
    fixture.detectChanges();
    await fixture.whenStable();

    await escribirCampo(fixture, 'Paso h', '0.01');
    await escribirCampo(fixture, 'Solución exacta', '2*exp(t) - t - 1');
    await calcular(fixture);

    const host = fixture.nativeElement as HTMLElement;
    expect(host.querySelector('.deslizador-pasos input[type="range"]')).not.toBeNull();
    expect(host.querySelector('.paginacion-tabla')).not.toBeNull();
    expect(host.querySelector('.paginacion-tabla__estado')?.textContent?.trim()).toBe('1 a 50 de 101');

    botonPorTexto(fixture, 'Filas siguientes').click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(host.querySelector('.paginacion-tabla__estado')?.textContent?.trim()).toBe('51 a 100 de 101');

    botonPorTexto(fixture, 'Ver todo').click();
    fixture.detectChanges();
    await fixture.whenStable();

    // Sincronización de paginación con paso() = 100 -> página 3 (101 a 101 de 101)
    expect(host.querySelector('.paginacion-tabla__estado')?.textContent?.trim()).toBe('101 a 101 de 101');

    const svg = host.querySelector('svg.grafica')!;
    expect(svg.innerHTML).not.toMatch(/NaN|Infinity/);
    const circulosPrincipales = svg.querySelectorAll('circle.nodo, circle.nodo-activo');
    expect(circulosPrincipales.length).toBeLessThanOrEqual(3);

    const barras = host.querySelectorAll('.grafica-error rect.barra-error');
    expect(barras.length).toBeLessThanOrEqual(55);
    expect(host.querySelector('.grafica-error rect.barra-error--activa')).not.toBeNull();
    expect(host.querySelector('.grafica-error svg')!.innerHTML).not.toMatch(/NaN|Infinity/);
  });
});
