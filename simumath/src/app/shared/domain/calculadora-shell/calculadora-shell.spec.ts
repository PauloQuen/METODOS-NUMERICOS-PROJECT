import { provideZonelessChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { CalculadoraShell } from './calculadora-shell';
import type { RespuestaCalculadora } from '../../models/metodo.model';

describe('CalculadoraShell', () => {
  let fixture: ComponentFixture<CalculadoraShell>;
  let portapapelesOriginal: Clipboard;

  const respuesta: RespuestaCalculadora = {
    exito: true,
    raiz: '1.52137971',
    iteraciones: 3,
    error: '0.0000001',
    conclusion: 'La raíz aproximada es 1.52137971.',
  };

  beforeEach(async () => {
    portapapelesOriginal = navigator.clipboard;

    await TestBed.configureTestingModule({
      imports: [CalculadoraShell],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();

    fixture = TestBed.createComponent(CalculadoraShell);
    fixture.componentRef.setInput('metodo', 'Newton-Raphson');
    fixture.componentRef.setInput('respuesta', respuesta);
    fixture.detectChanges();
  });

  afterEach(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: portapapelesOriginal,
    });
  });

  function simularPortapapeles(writeText: (texto: string) => Promise<void>): void {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });
  }

  it('solo ofrece copiar cuando hay un resultado exitoso y visible', () => {
    expect(fixture.nativeElement.querySelector('.shell__copiar')).not.toBeNull();

    fixture.componentRef.setInput('respuesta', {
      ...respuesta,
      exito: false,
      raiz: undefined,
      conclusion: 'No converge.',
    });
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.shell__copiar')).toBeNull();
  });

  it('copia el resultado con sus etiquetas y avisa de forma discreta', async () => {
    const writeText = jasmine
      .createSpy('writeText')
      .and.returnValue(Promise.resolve());
    simularPortapapeles(writeText);

    fixture.nativeElement.querySelector('.shell__copiar').click();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(writeText).toHaveBeenCalledWith(
      [
        'Método: Newton-Raphson',
        'Raíz aproximada: 1.52137971',
        'Iteraciones: 3',
        'Error final: 0.0000001',
      ].join('\n'),
    );
    expect(fixture.nativeElement.querySelector('.shell__copia-estado').textContent).toContain(
      'Resultado copiado',
    );
  });

  it('informa el error si el portapapeles no está disponible', async () => {
    simularPortapapeles(() => Promise.reject(new Error('Bloqueado')));

    fixture.nativeElement.querySelector('.shell__copiar').click();
    await fixture.whenStable();
    fixture.detectChanges();

    const aviso = fixture.nativeElement.querySelector('.shell__copia-estado');
    expect(aviso.textContent).toContain('No se pudo copiar');
    expect(aviso.classList).toContain('shell__copia-estado--error');
  });
});
