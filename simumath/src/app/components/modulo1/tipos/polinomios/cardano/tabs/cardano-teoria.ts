import { Component, computed, inject, signal } from '@angular/core';
import { MathFormula } from '../../../../../../shared/math/math';
import { TEORIA_CARDANO } from '../cardano.contenido';
import { CardanoDemo } from '../cardano-demo';
import { CardanoService } from '../cardano.service';

@Component({
  selector: 'app-cardano-teoria',
  standalone: true,
  imports: [MathFormula, CardanoDemo],
  templateUrl: './cardano-teoria.html',
  styleUrls: ['./cardano-teoria.scss', '../../../abiertos/newton-raphson/tabs/newton-raphson-teoria.scss'],
})
export class CardanoTeoria {
  private readonly servicio = inject(CardanoService);
  readonly teoria = TEORIA_CARDANO;
  readonly formulaTex = String.raw`t=\sqrt[3]{-\frac{q}{2}+\sqrt{\Delta}}+\sqrt[3]{-\frac{q}{2}-\sqrt{\Delta}},\quad x=t-\frac{b}{3a}`;
  readonly caso = signal(0);
  readonly casos = [
    { nombre: 'Δ > 0 · una raíz real', funcion: 'x^3 - x - 2', ecuacion: 'x³ − x − 2 = 0' },
    { nombre: 'Δ = 0 · raíces múltiples', funcion: 'x^3 - 3*x + 2', ecuacion: 'x³ − 3x + 2 = 0' },
    { nombre: 'Δ < 0 · tres raíces reales', funcion: 'x^3 - 3*x + 1', ecuacion: 'x³ − 3x + 1 = 0' },
  ];
  readonly demostracion = computed(() => ({
    ...TEORIA_CARDANO.ejemploNormal,
    ecuacion: this.casos[this.caso()].ecuacion,
    calculo: { funcion: this.casos[this.caso()].funcion },
  }));
  readonly resultado = computed(() => this.servicio.calcularEjemplo(this.demostracion()));
}
