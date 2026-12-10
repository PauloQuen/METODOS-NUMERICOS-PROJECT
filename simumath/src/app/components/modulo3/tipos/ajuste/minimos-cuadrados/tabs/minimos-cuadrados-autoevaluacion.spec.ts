import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MinimosCuadradosAutoevaluacion } from './minimos-cuadrados-autoevaluacion';
import { PracticaM3Service } from '../../../../autoevaluacion/practica.service';

describe('MinimosCuadradosAutoevaluacion (banco aleatorio)', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      imports: [MinimosCuadradosAutoevaluacion],
      providers: [provideZonelessChangeDetection()],
    }),
  );

  it('muestra el texto del banco de 24 ejercicios, el botón de nueva tanda y seis bloques de ejercicio', async () => {
    const fixture = TestBed.createComponent(MinimosCuadradosAutoevaluacion);
    fixture.detectChanges();
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    const comp = fixture.componentInstance;

    expect(comp.banco.length).toBe(24);
    expect(host.querySelector('.lista-m3-tab__intro')?.textContent).toContain(
      'Banco de 24 ejercicios',
    );

    const boton = host.querySelector<HTMLButtonElement>('button.lista-m3-tab__nueva-tanda');
    expect(boton).not.toBeNull();
    expect(boton!.textContent?.trim()).toBe('Generar otra tanda');

    const bloques = host.querySelectorAll('app-bloque-ejercicio-datos');
    expect(bloques.length).toBe(6);

    const ejercicios = comp.ejercicios();
    expect(ejercicios.length).toBe(6);
    expect(ejercicios.filter((e) => e.tipo === 'numerico').length).toBe(3);
    expect(ejercicios.filter((e) => e.tipo === 'casuistica').length).toBe(3);
    for (const e of ejercicios) {
      expect(e.cuestionario?.length).toBe(4);
      expect(e.guia.length).toBe(6);
    }
  });

  it('genera seis ejercicios disjuntos al pulsar "Generar otra tanda" sin errores', async () => {
    const practica = TestBed.inject(PracticaM3Service);
    const fixture = TestBed.createComponent(MinimosCuadradosAutoevaluacion);
    fixture.detectChanges();
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    const comp = fixture.componentInstance;
    const idsIniciales = comp.ejercicios().map((e) => e.id);
    const titulosIniciales = Array.from(
      host.querySelectorAll('.bloque-ejercicio-datos__titulo'),
    ).map((el) => el.textContent?.trim());

    expect(idsIniciales.length).toBe(6);
    expect(titulosIniciales.length).toBe(6);

    const boton = host.querySelector<HTMLButtonElement>('button.lista-m3-tab__nueva-tanda')!;
    boton.click();
    fixture.detectChanges();
    await fixture.whenStable();

    const idsNuevos = comp.ejercicios().map((e) => e.id);
    const titulosNuevos = Array.from(
      host.querySelectorAll('.bloque-ejercicio-datos__titulo'),
    ).map((el) => el.textContent?.trim());

    expect(host.querySelectorAll('app-bloque-ejercicio-datos').length).toBe(6);
    expect(idsNuevos.length).toBe(6);
    expect(new Set(idsNuevos).size).toBe(6);
    expect(idsNuevos.some((id) => idsIniciales.includes(id))).toBeFalse();
    expect(titulosNuevos.some((t) => titulosIniciales.includes(t))).toBeFalse();
    expect(practica.tanda('minimos-cuadrados', comp.banco)().map((e) => e.id)).toEqual(idsNuevos);
  });
});
