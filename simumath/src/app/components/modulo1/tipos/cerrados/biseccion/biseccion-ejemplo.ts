import { Component, computed, input } from '@angular/core';
import type { Ejemplo } from '../../../../../shared/models/metodo.model';
import type { BiseccionEstado } from './biseccion.service';
import { BiseccionRecorrido } from './biseccion-recorrido';
@Component({
  selector: 'app-biseccion-ejemplo',
  standalone: true,
  imports: [BiseccionRecorrido],
  templateUrl: './biseccion-ejemplo.html',
  styleUrl: './biseccion-ejemplo.scss',
})
export class BiseccionEjemplo {
  readonly ejemplo = input.required<Ejemplo>();
  readonly calculo = input.required<BiseccionEstado>();
  readonly funcion = input.required<(x: number) => number>();
  readonly rango = input.required<{ min: number; max: number }>();
  readonly indice = input(0);
  readonly esCasuistica = computed(() => this.ejemplo().tipo === 'casuistica');
}
