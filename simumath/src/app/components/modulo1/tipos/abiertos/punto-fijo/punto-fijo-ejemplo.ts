import { Component, computed, input } from '@angular/core';
import type { EjemploPuntoFijo } from './punto-fijo.contenido';
import { ejecutarPuntoFijo } from './punto-fijo.algoritmo';
import { PuntoFijoRecorrido } from './punto-fijo-recorrido';

@Component({
  selector: 'app-punto-fijo-ejemplo',
  standalone: true,
  imports: [PuntoFijoRecorrido],
  templateUrl: './punto-fijo-ejemplo.html',
  styleUrls: ['./tabs/punto-fijo-teoria.scss', './punto-fijo-ejemplo.scss'],
})
export class PuntoFijoEjemplo {
  readonly ejemplo = input.required<EjemploPuntoFijo>();
  readonly g = input.required<(x: number) => number>();
  readonly semilla = computed(() => this.ejemplo().calculo.x0 ?? 1);
  readonly tolerancia = computed(() => this.ejemplo().calculo.tol ?? 0.00001);
  readonly resultado = computed(() => ejecutarPuntoFijo({
    g: this.g(), x0: this.semilla(), tol: this.tolerancia(),
    maxIter: this.ejemplo().calculo.maxIter ?? 100, criterio: 'absoluto',
  }));
}
