import { Component, computed, input } from '@angular/core';
import type { Ejemplo } from '../../../../../shared/models/metodo.model';
import { newtonRaphson } from './newton-raphson.algoritmo';
import { NewtonRaphsonRecorrido } from './newton-raphson-recorrido';

@Component({
  selector: 'app-newton-raphson-ejemplo',
  standalone: true,
  imports: [NewtonRaphsonRecorrido],
  templateUrl: './newton-raphson-ejemplo.html',
  styleUrls: ['./tabs/newton-raphson-teoria.scss', './newton-raphson-ejemplo.scss'],
})
export class NewtonRaphsonEjemplo {
  readonly ejemplo = input.required<Ejemplo>();
  readonly funcion = input.required<(x: number) => number>();
  readonly semilla = computed(() => this.ejemplo().calculo.x0 ?? 1);
  readonly tolerancia = computed(() => this.ejemplo().calculo.tol ?? 0.00001);
  readonly resultado = computed(() => newtonRaphson({
    f: this.funcion(), x0: this.semilla(), tol: this.tolerancia(),
    maxIter: this.ejemplo().calculo.maxIter ?? 100, criterio: 'absoluto',
  }));
}
