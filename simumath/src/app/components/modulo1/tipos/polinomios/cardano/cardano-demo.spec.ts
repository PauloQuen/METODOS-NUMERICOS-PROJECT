import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { CardanoDemo } from './cardano-demo';
import { TEORIA_CARDANO } from './cardano.contenido';
import { CardanoService } from './cardano.service';

describe('Desarrollo visual de Cardano', () => {
  for (const [funcion, cantidad] of [
    ['x^3 - x - 2', 1], ['x^3 - 3*x + 2', 2], ['x^3 - 3*x + 1', 3],
  ] as const) {
    it(`muestra estáticamente ${cantidad} raíces para ${funcion} y avanza solo el desarrollo`, () => {
      TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
      const f = TestBed.createComponent(CardanoDemo);
      f.componentRef.setInput('resultado', TestBed.inject(CardanoService).calcularEjemplo({
        ...TEORIA_CARDANO.ejemploNormal, calculo: { funcion },
      }));
      f.detectChanges();
      expect(f.componentInstance.filas().length).toBe(0);
      expect(f.nativeElement.querySelectorAll('svg circle').length).toBe(cantidad);
      expect(f.nativeElement.querySelector('.cardano-demo__delta-linea')?.textContent).toContain('Delta');
      expect(f.nativeElement.querySelector('.cardano-demo__etiqueta-caso')?.textContent).toContain('Δ');
      f.componentInstance.siguiente();
      f.detectChanges();
      expect(f.nativeElement.querySelectorAll('.cardano-demo__pasos li').length).toBe(1);
      for (let i = 0; i < 15; i++) f.componentInstance.siguiente();
      f.detectChanges();
      expect(f.componentInstance.terminado()).toBeTrue();
      expect(f.nativeElement.querySelectorAll('svg circle').length).toBe(cantidad);
      f.componentInstance.anterior();
      f.detectChanges();
      expect(f.componentInstance.terminado()).toBeFalse();
      expect(f.nativeElement.querySelectorAll('svg circle').length).toBe(cantidad);
      f.componentInstance.reiniciar();
      f.detectChanges();
      expect(f.nativeElement.querySelectorAll('.cardano-demo__pasos li').length).toBe(0);
      expect(f.nativeElement.querySelectorAll('svg circle').length).toBe(cantidad);
      f.destroy();
    });
  }

  it('muestra la cúbica aplicada y deriva m, p y q hasta la deprimida', () => {
    TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
    const f = TestBed.createComponent(CardanoDemo);
    f.componentRef.setInput('resultado', TestBed.inject(CardanoService).calcularEjemplo({
      ...TEORIA_CARDANO.ejemploNormal,
      calculo: { funcion: 'x^3 - x - 2' },
    }));
    f.detectChanges();
    expect(f.nativeElement.querySelector('.cardano-demo__ecuacion')?.textContent).toContain('x');
    expect(f.nativeElement.querySelector('.cardano-demo__coeficientes')?.textContent).toContain('a');
    f.componentInstance.paso.set(3);
    f.detectChanges();
    const desarrollo = [...f.nativeElement.querySelectorAll('.cardano-demo__pasos li')]
      .map((li: Element) => li.textContent).join(' ');
    expect(desarrollo).toContain('Desplazamiento');
    expect(desarrollo).toContain('Cúbica deprimida');
    expect(desarrollo).toContain('t^{3}');
    expect(desarrollo).toContain('3ac');
    expect(desarrollo).toContain('27a');
    f.destroy();
  });
});
