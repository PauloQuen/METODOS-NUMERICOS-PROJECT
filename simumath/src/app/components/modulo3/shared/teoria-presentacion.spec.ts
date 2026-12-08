import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TeoriaContenido } from '../../../shared/domain/teoria-contenido/teoria-contenido';
import type { TeoriaPlantillaVista } from '../../../shared/models/metodo.model';

describe('Presentación opt-in de teoría del Módulo 3', () => {
  let fixture: ComponentFixture<TeoriaContenido>;
  const teoria: TeoriaPlantillaVista = {
    concepto: 'Concepto original del método.',
    fundamento: 'Fundamento original.',
    cuandoFalla: 'Límites originales.',
    videoUrl: 'https://example.com/video',
    algoritmo: {
      formula: 'P(x)',
      criterios: [],
      pasos: [],
      ventajas: [],
      limitaciones: [],
      recomendaciones: [],
    },
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TeoriaContenido],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();
    fixture = TestBed.createComponent(TeoriaContenido);
    fixture.componentRef.setInput('teoria', teoria);
    fixture.componentRef.setInput('terceraTexto', 'Precisión original.');
  });

  it('conserva la presentación anterior para los consumidores que no activan la opción', () => {
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;

    expect(host.querySelector('.teoria-m3__intro')).toBeNull();
    expect(host.querySelector('.teoria-m3__titulo')?.textContent).toContain(
      '¿Qué es y para qué sirve?',
    );
    expect(host.querySelector('.teoria-m3__parrafo')?.textContent).toContain(teoria.concepto);
    expect(host.querySelectorAll('a[href="https://example.com/video"]').length).toBe(1);
  });

  it('destaca título y fórmula sin duplicar el concepto ni el video', () => {
    fixture.componentRef.setInput('mostrarIntro', true);
    fixture.componentRef.setInput('introTitulo', 'Todos los datos, una curva');
    fixture.componentRef.setInput('introFormula', 'P(x) = Σ yᵢ · Lᵢ(x)');
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;

    expect(host.querySelector('.teoria-m3__intro-titulo')?.textContent).toBe(
      'Todos los datos, una curva',
    );
    expect(host.querySelector('.teoria-m3__intro-formula strong')?.textContent).toBe(
      'P(x) = Σ yᵢ · Lᵢ(x)',
    );
    expect(host.textContent?.split(teoria.concepto).length).toBe(2);
    expect(host.querySelectorAll('a[href="https://example.com/video"]').length).toBe(1);
  });

  it('permite volver a la presentación original sin perder contenido', () => {
    fixture.componentRef.setInput('mostrarIntro', true);
    fixture.detectChanges();
    fixture.componentRef.setInput('mostrarIntro', false);
    fixture.detectChanges();
    const host: HTMLElement = fixture.nativeElement;

    expect(host.querySelector('.teoria-m3__intro')).toBeNull();
    expect(host.querySelector('.teoria-m3__parrafo')?.textContent).toContain(teoria.concepto);
    expect(host.querySelectorAll('a[href="https://example.com/video"]').length).toBe(1);
  });
});
