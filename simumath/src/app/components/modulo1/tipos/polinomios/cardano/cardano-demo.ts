import { Component, computed, inject, input, signal } from '@angular/core';
import type { Ejemplo } from '../../../../../shared/models/metodo.model';
import { escalaGrafico } from '../../../../../shared/domain/escala-grafico';
import { CardanoService } from './cardano.service';

/** Desarrollo algebraico: los pasos revelan resultados, no iteraciones. */
@Component({
  selector: 'app-cardano-demo',
  standalone: true,
  templateUrl: './cardano-demo.html',
  styleUrls: ['../../abiertos/newton-raphson/tabs/newton-raphson-teoria.scss'],
})
export class CardanoDemo {
  readonly ejemplo = input.required<Ejemplo>();
  private readonly servicio = inject(CardanoService);
  readonly paso = signal(0);
  readonly resultado = computed(() => this.servicio.calcularEjemplo(this.ejemplo()));
  readonly funcion = computed(() => this.servicio.funcionDeEjemplo(this.ejemplo()));
  readonly escala = computed(() => escalaGrafico(this.funcion(), this.servicio.rangoPara(this.resultado().raices)));
  readonly filas = computed(() => this.resultado().filas.slice(0, this.paso()));
  readonly actual = computed(() => this.filas().at(-1));
  readonly terminado = computed(() => this.paso() >= this.resultado().filas.length);
  readonly raices = computed(() => this.filas()
    .filter(f => f['valor'] !== '—' && Number.isFinite(Number(f['valor'])))
    .map(f => Number(f['valor'])));
  formato(valor: number): string {
    return valor.toLocaleString('es-PE', { maximumFractionDigits: 6, useGrouping: false });
  }
  siguiente(): void { if (!this.terminado()) this.paso.update(p => p + 1); }
}
