import { Component, computed, signal } from '@angular/core';
import { TEORIA_CARDANO } from '../cardano.contenido';
import { CardanoDemo } from '../cardano-demo';
@Component({
  selector: 'app-cardano-teoria',
  standalone: true,
  imports: [CardanoDemo],
  templateUrl: './cardano-teoria.html',
  styleUrls: ['../../../abiertos/newton-raphson/tabs/newton-raphson-teoria.scss'],
})
export class CardanoTeoria {
  readonly formulaTex = String.raw`$t=\sqrt[3]{-\frac q2+\sqrt\Delta}+\sqrt[3]{-\frac q2-\sqrt\Delta}$`;
  readonly teoria = TEORIA_CARDANO;
  readonly caso = signal(0);
  readonly casos = [
    { nombre: 'Δ > 0 · una raíz real', funcion: 'x^3 - x - 2', ecuacion: 'x³ − x − 2 = 0' },
    { nombre: 'Δ = 0 · raíces múltiples', funcion: 'x^3 - 3*x + 2', ecuacion: 'x³ − 3x + 2 = 0' },
    { nombre: 'Δ < 0 · tres raíces reales', funcion: 'x^3 - 3*x + 1', ecuacion: 'x³ − 3x + 1 = 0' },
  ];
  readonly demostracion = computed(() => ({
    ...TEORIA_CARDANO.ejemploNormal, ecuacion: this.casos[this.caso()].ecuacion,
    calculo: { funcion: this.casos[this.caso()].funcion },
  }));
}
