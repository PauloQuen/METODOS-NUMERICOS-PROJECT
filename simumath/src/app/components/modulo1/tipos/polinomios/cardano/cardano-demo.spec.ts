import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CardanoDemo } from './cardano-demo';
import { TEORIA_CARDANO } from './cardano.contenido';

describe('Desarrollo visual de Cardano', () => {
  for (const [funcion, cantidad] of [
    ['x^3 - x - 2', 1], ['x^3 - 3*x + 2', 2], ['x^3 - 3*x + 1', 3],
  ] as const) {
    it(`revela ${cantidad} raíces para ${funcion} y permite reiniciar`, () => {
      TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
      const f = TestBed.createComponent(CardanoDemo);
      f.componentRef.setInput('ejemplo', {
        ...TEORIA_CARDANO.ejemploNormal, calculo: { funcion },
      });
      f.detectChanges();
      expect(f.componentInstance.filas().length).toBe(0);
      f.componentInstance.siguiente();
      f.detectChanges();
      expect(f.nativeElement.querySelectorAll('tbody tr').length).toBe(1);
      for (let i = 0; i < 15; i++) f.componentInstance.siguiente();
      f.detectChanges();
      expect(f.componentInstance.terminado()).toBeTrue();
      expect(f.nativeElement.querySelectorAll('svg circle').length).toBe(cantidad);
      f.componentInstance.paso.set(0);
      f.detectChanges();
      expect(f.nativeElement.querySelector('tbody')).toBeNull();
      expect(f.nativeElement.querySelectorAll('svg circle').length).toBe(0);
      f.destroy();
    });
  }
});
