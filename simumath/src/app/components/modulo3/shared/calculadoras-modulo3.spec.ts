import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { MinimosCuadradosService } from '../tipos/ajuste/minimos-cuadrados/minimos-cuadrados.service';
import { MinimosCuadradosCalculadora } from '../tipos/ajuste/minimos-cuadrados/tabs/minimos-cuadrados-calculadora';
import { LagrangeService as LagrangeNuevoService } from '../tipos/interpolacion/lagrange-nuevo/lagrange.service';
import { LagrangeCalculadora as LagrangeNuevoCalculadora } from '../tipos/interpolacion/lagrange-nuevo/tabs/lagrange-calculadora';
import { LagrangeService as LagrangeClasicoService } from '../tipos/interpolacion/lagrange/lagrange.service';
import { LagrangeCalculadora as LagrangeClasicoCalculadora } from '../tipos/interpolacion/lagrange/tabs/lagrange-calculadora';

function botonPorTexto(host: HTMLElement, texto: string): HTMLButtonElement {
  const encontrado = Array.from(host.querySelectorAll<HTMLButtonElement>('button')).find(
    (b) => b.textContent?.trim() === texto,
  );
  if (!encontrado) {
    throw new Error(`No se encontró el botón "${texto}"`);
  }
  return encontrado;
}

function verificarSvgSinValoresInvalidos(host: HTMLElement): void {
  const svgs = Array.from(host.querySelectorAll<SVGSVGElement>('svg:not(.katex svg)'));
  expect(svgs.length).toBeGreaterThan(0);

  const atributos = ['d', 'x', 'y', 'x1', 'x2', 'y1', 'y2', 'cx', 'cy', 'width', 'height', 'r'];
  for (const svg of svgs) {
    const nodos = Array.from(svg.querySelectorAll('path, line, circle, rect, text'));
    expect(nodos.length).toBeGreaterThan(0);
    for (const nodo of nodos) {
      for (const attr of atributos) {
        const val = nodo.getAttribute(attr);
        if (val !== null) {
          expect(val).not.toMatch(/NaN|Infinity/);
        }
      }
    }
  }
}

function verificarSinComponentesLegacy(host: HTMLElement): void {
  expect(
    host.querySelector('canvas, app-grafico-metodo, app-pasos-control, app-iteration-table'),
  ).toBeNull();
}

function verificarKatexSinErrores(host: HTMLElement): void {
  expect(host.querySelectorAll('app-math .katex').length).toBeGreaterThan(0);
  expect(host.querySelector('.katex-error')).toBeNull();
}

describe('Calculadoras interactivas del Módulo 3', () => {
  describe('LagrangeCalculadora (ruta clásica)', () => {
    let fixture: ComponentFixture<LagrangeClasicoCalculadora>;
    let host: HTMLElement;
    let servicio: LagrangeClasicoService;

    beforeEach(async () => {
      TestBed.configureTestingModule({
        providers: [provideZonelessChangeDetection()],
      });
      fixture = TestBed.createComponent(LagrangeClasicoCalculadora);
      host = fixture.nativeElement as HTMLElement;
      servicio = fixture.debugElement.injector.get(LagrangeClasicoService);
      fixture.detectChanges();
      await fixture.whenStable();
    });

    it('muestra la tarjeta guía inicial sin .demo ni gráficos heredados', () => {
      expect(host.querySelector('.guia-card')).not.toBeNull();
      expect(host.querySelector('.resumen-card')).toBeNull();
      expect(host.querySelector('.demo')).toBeNull();
      verificarSinComponentesLegacy(host);
    });

    it('calcula con los datos iniciales, renderiza SVG puro y KaTeX sin errores y permite avanzar paso a paso', async () => {
      botonPorTexto(host, 'Calcular').click();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(host.querySelector('.guia-card')).toBeNull();
      expect(host.querySelector('.resumen-card')).not.toBeNull();
      expect(host.querySelector('.demo')).not.toBeNull();
      expect(host.querySelector('.panel__copiar')).not.toBeNull();
      verificarSinComponentesLegacy(host);
      verificarKatexSinErrores(host);
      verificarSvgSinValoresInvalidos(host);

      // Paso 0 -> Paso 1 -> Ver todo -> Reiniciar
      expect(host.querySelector('.paso-contador')?.textContent).toContain('Paso 0 de 3');
      expect(botonPorTexto(host, 'Paso anterior').disabled).toBeTrue();

      const toggle = host.querySelector<HTMLInputElement>('.comparar-toggle input');
      expect(toggle?.disabled).toBeTrue();

      botonPorTexto(host, 'Siguiente paso').click();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(host.querySelector('.paso-contador')?.textContent).toContain('Paso 1 de 3');
      expect(host.querySelectorAll('.tabla-scroll tbody tr.ultima').length).toBe(1);
      expect(toggle?.disabled).toBeFalse();
      expect(host.querySelector('.curva-aporte')).not.toBeNull();
      verificarSvgSinValoresInvalidos(host);
      verificarKatexSinErrores(host);

      botonPorTexto(host, 'Ver todo').click();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(host.querySelector('.paso-contador')?.textContent).toContain('Paso 3 de 3');
      expect(host.querySelector('.mensaje.completado')).not.toBeNull();
      expect(botonPorTexto(host, 'Siguiente paso').disabled).toBeTrue();
      expect(botonPorTexto(host, 'Ver todo').disabled).toBeTrue();

      botonPorTexto(host, 'Reiniciar').click();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(host.querySelector('.paso-contador')?.textContent).toContain('Paso 0 de 3');
      expect(host.querySelector('.tabla-scroll tbody tr.ultima')).toBeNull();
    });

    it('maneja entradas inválidas sin romper la vista y mantiene la guía', async () => {
      servicio.calcularDesdeTexto({ puntosTexto: '1, 0; 1, 5', evaluarEn: 2 });
      fixture.detectChanges();
      await fixture.whenStable();

      expect(host.querySelector('.panel__error')).not.toBeNull();
      expect(host.querySelector('.guia-card')).not.toBeNull();
      expect(host.querySelector('.demo')).toBeNull();
    });

    it('detecta extrapolación cuando x* cae fuera del rango y persiste el estado en el servicio entre pestañas', async () => {
      servicio.calcularDesdeTexto({
        puntosTexto: '1, 0; 2, 0.6931; 3, 1.0986',
        evaluarEn: 5,
      });
      fixture.detectChanges();
      await fixture.whenStable();

      expect(host.querySelector('.resumen-card .mensaje.aviso')?.textContent).toContain(
        'extrapolación',
      );
      verificarSvgSinValoresInvalidos(host);

      // Simular destrucción y recreación del componente (cambio de pestaña)
      fixture.destroy();
      const nuevoFixture = TestBed.createComponent(LagrangeClasicoCalculadora);
      const nuevoHost = nuevoFixture.nativeElement as HTMLElement;
      nuevoFixture.detectChanges();
      await nuevoFixture.whenStable();

      expect(nuevoHost.querySelector('.resumen-card')).not.toBeNull();
      expect(nuevoHost.querySelector('.demo')).not.toBeNull();
      expect(nuevoHost.querySelector('.panel__copiar')).not.toBeNull();

      botonPorTexto(nuevoHost, 'Limpiar').click();
      nuevoFixture.detectChanges();
      await nuevoFixture.whenStable();

      expect(servicio.resultado()).toBeNull();
      expect(nuevoHost.querySelector('.guia-card')).not.toBeNull();
      expect(nuevoHost.querySelector('.demo')).toBeNull();
    });

    it('soporta paginación cada 50 filas sincronizada con paso y muestreo SVG para > 80 nodos', async () => {
      const texto85 = Array.from({ length: 85 }, (_, i) => `${i}, ${(i * 0.5).toFixed(2)}`).join('; ');
      servicio.calcularDesdeTexto({ puntosTexto: texto85, evaluarEn: 42.5 });
      fixture.detectChanges();
      await fixture.whenStable();

      expect(host.querySelector('.selector-paso input[type="range"]')).not.toBeNull();
      expect(host.querySelector('.paginacion')).not.toBeNull();
      expect(host.querySelectorAll('.tabla-scroll tbody tr').length).toBe(50);
      expect(host.querySelectorAll('svg.grafica circle.nodo-dato, svg.grafica circle.nodo-activo').length).toBeLessThanOrEqual(80);
      verificarSvgSinValoresInvalidos(host);

      botonPorTexto(host, 'Ver todo').click();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(host.querySelectorAll('.tabla-scroll tbody tr').length).toBe(35);
      expect(host.querySelector('.tabla-scroll tbody tr.ultima')).not.toBeNull();
    });
  });

  describe('LagrangeCalculadora (ruta lagrange-nuevo)', () => {
    let fixture: ComponentFixture<LagrangeNuevoCalculadora>;
    let host: HTMLElement;
    let servicio: LagrangeNuevoService;

    beforeEach(async () => {
      TestBed.configureTestingModule({
        providers: [provideZonelessChangeDetection()],
      });
      fixture = TestBed.createComponent(LagrangeNuevoCalculadora);
      host = fixture.nativeElement as HTMLElement;
      servicio = fixture.debugElement.injector.get(LagrangeNuevoService);
      fixture.detectChanges();
      await fixture.whenStable();
    });

    it('muestra guía inicial, calcula con su servicio aislado y persiste al cambiar de pestaña', async () => {
      expect(host.querySelector('.guia-card')).not.toBeNull();
      expect(host.querySelector('.demo')).toBeNull();

      botonPorTexto(host, 'Calcular').click();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(host.querySelector('.resumen-card')).not.toBeNull();
      expect(host.querySelector('.demo')).not.toBeNull();
      expect(servicio.resultado()?.filas.length).toBe(3);
      verificarSinComponentesLegacy(host);
      verificarKatexSinErrores(host);
      verificarSvgSinValoresInvalidos(host);

      fixture.destroy();
      const reabierto = TestBed.createComponent(LagrangeNuevoCalculadora);
      reabierto.detectChanges();
      await reabierto.whenStable();
      expect((reabierto.nativeElement as HTMLElement).querySelector('.demo')).not.toBeNull();
    });
  });

  describe('MinimosCuadradosCalculadora', () => {
    let fixture: ComponentFixture<MinimosCuadradosCalculadora>;
    let host: HTMLElement;
    let servicio: MinimosCuadradosService;

    beforeEach(async () => {
      TestBed.configureTestingModule({
        providers: [provideZonelessChangeDetection()],
      });
      fixture = TestBed.createComponent(MinimosCuadradosCalculadora);
      host = fixture.nativeElement as HTMLElement;
      servicio = fixture.debugElement.injector.get(MinimosCuadradosService);
      fixture.detectChanges();
      await fixture.whenStable();
    });

    it('muestra la guía inicial y no incluye gráficos heredados ni <canvas>', () => {
      expect(host.querySelector('.guia-card')).not.toBeNull();
      expect(host.querySelector('.demo')).toBeNull();
      verificarSinComponentesLegacy(host);
    });

    it('calcula la recta, muestra ambas gráficas SVG sin NaN, KaTeX con fracciones y recorre observaciones hasta Σ', async () => {
      botonPorTexto(host, 'Calcular').click();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(host.querySelector('.guia-card')).toBeNull();
      expect(host.querySelector('.resumen-card')).not.toBeNull();
      expect(host.querySelector('.demo')).not.toBeNull();
      expect(host.querySelector('.grafica-error svg')).not.toBeNull();
      expect(host.querySelector('.panel__copiar')).not.toBeNull();
      verificarSinComponentesLegacy(host);
      verificarKatexSinErrores(host);
      verificarSvgSinValoresInvalidos(host);

      // En paso 0 muestra ecuaciones normales con fracciones KaTeX (\frac)
      expect(host.querySelector('.paso-contador')?.textContent).toContain('Paso 0 de 6');
      expect(host.querySelectorAll('.operacion-actual__item .mfrac').length).toBeGreaterThan(0);

      // Activar cuadrados del error rᵢ²
      const checkCuadrados = host.querySelector<HTMLInputElement>('.comparar-toggle input');
      expect(checkCuadrados).not.toBeNull();
      checkCuadrados!.click();
      fixture.detectChanges();
      await fixture.whenStable();
      expect(host.querySelectorAll('rect.cuadrado-error').length).toBeGreaterThan(0);
      verificarSvgSinValoresInvalidos(host);

      // Avanzar a observación 1
      botonPorTexto(host, 'Siguiente paso').click();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(host.querySelector('.paso-contador')?.textContent).toContain('Paso 1 de 6');
      expect(host.querySelectorAll('.tabla-scroll tbody tr.ultima').length).toBe(1);
      expect(host.querySelectorAll('rect.barra-activa').length).toBe(1);
      verificarKatexSinErrores(host);

      // Ver todo hasta Σ
      botonPorTexto(host, 'Ver todo').click();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(host.querySelector('.paso-contador')?.textContent).toContain('Paso 6 de 6');
      expect(host.querySelector('.mensaje.completado')).not.toBeNull();
      expect(host.querySelector('.tabla-scroll tfoot tr.fila-totales.ultima')).not.toBeNull();
      expect(botonPorTexto(host, 'Siguiente paso').disabled).toBeTrue();
      expect(botonPorTexto(host, 'Ver todo').disabled).toBeTrue();

      // Reiniciar
      botonPorTexto(host, 'Reiniciar').click();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(host.querySelector('.paso-contador')?.textContent).toContain('Paso 0 de 6');
      expect(host.querySelector('.tabla-scroll tbody tr.ultima')).toBeNull();
    });

    it('muestra error en entrada inválida (x iguales) y mantiene la guía', async () => {
      servicio.calcularDesdeTexto({ puntosTexto: '2, 1; 2, 4; 2, 7', evaluarEn: 2 });
      fixture.detectChanges();
      await fixture.whenStable();

      expect(host.querySelector('.panel__error')).not.toBeNull();
      expect(host.querySelector('.guia-card')).not.toBeNull();
      expect(host.querySelector('.demo')).toBeNull();
    });

    it('advierte extrapolación, pagina > 50 filas, muestrea > 60 barras y persiste en el servicio', async () => {
      const texto70 = Array.from({ length: 70 }, (_, i) => `${i}, ${(2 * i + 1).toFixed(2)}`).join('; ');
      servicio.calcularDesdeTexto({ puntosTexto: texto70, evaluarEn: 90 });
      fixture.detectChanges();
      await fixture.whenStable();

      expect(host.querySelector('.resumen-card .mensaje.aviso')?.textContent).toContain(
        'extrapolación',
      );
      expect(host.querySelector('.selector-paso input[type="range"]')).not.toBeNull();
      expect(host.querySelector('.paginacion')).not.toBeNull();
      expect(host.querySelectorAll('.tabla-scroll tbody tr').length).toBe(50);
      expect(
        host.querySelectorAll('.grafica-error svg rect').length,
      ).toBeLessThanOrEqual(50);
      verificarSvgSinValoresInvalidos(host);

      // Persistencia al recrear componente
      fixture.destroy();
      const reabierto = TestBed.createComponent(MinimosCuadradosCalculadora);
      const reabiertoHost = reabierto.nativeElement as HTMLElement;
      reabierto.detectChanges();
      await reabierto.whenStable();

      expect(reabiertoHost.querySelector('.resumen-card')).not.toBeNull();
      expect(reabiertoHost.querySelector('.demo')).not.toBeNull();

      botonPorTexto(reabiertoHost, 'Limpiar').click();
      reabierto.detectChanges();
      await reabierto.whenStable();

      expect(servicio.resultado()).toBeNull();
      expect(reabiertoHost.querySelector('.guia-card')).not.toBeNull();
      expect(reabiertoHost.querySelector('.demo')).toBeNull();
    });
  });
});
