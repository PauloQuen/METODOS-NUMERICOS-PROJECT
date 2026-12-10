import { Component, computed, input } from '@angular/core';
import type { Ejemplo } from '../../../../../shared/models/metodo.model';
import { reglaFalsa } from './regla-falsa.algoritmo';
import { ReglaFalsaRecorrido } from './regla-falsa-recorrido';

@Component({
  selector: 'app-regla-falsa-ejemplo',
  standalone: true,
  imports: [ReglaFalsaRecorrido],
  templateUrl: './regla-falsa-ejemplo.html',
  styleUrls: ['./tabs/regla-falsa-teoria.scss', './regla-falsa-ejemplo.scss'],
})
export class ReglaFalsaEjemplo {
  readonly ejemplo = input.required<Ejemplo>();
  readonly funcion = input.required<(x: number) => number>();
  readonly rango = input.required<{ min: number; max: number }>();
  readonly tolerancia = computed(() => this.ejemplo().calculo.tol ?? 0.00001);
  readonly resultado = computed(() => {
    const datos = this.ejemplo().calculo;
    return reglaFalsa({
      f: this.funcion(), a: datos.a!, b: datos.b!, tol: this.tolerancia(),
      maxIter: datos.maxIter, criterio: 'absoluto',
    });
  });
}
