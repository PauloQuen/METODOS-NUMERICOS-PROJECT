import { Component, computed, inject, input } from '@angular/core';
import type { Ejemplo } from '../../../../../shared/models/metodo.model';
import { CardanoDemo } from './cardano-demo';
import { CardanoService } from './cardano.service';
@Component({
  selector: 'app-cardano-ejemplo',
  standalone: true,
  imports: [CardanoDemo],
  templateUrl: './cardano-ejemplo.html',
  styleUrls: ['../../abiertos/newton-raphson/tabs/newton-raphson-teoria.scss', './cardano-ejemplo.scss'],
})
export class CardanoEjemplo {
  readonly ejemplo = input.required<Ejemplo>();
  private readonly servicio = inject(CardanoService);
  readonly resultado = computed(() => this.servicio.calcularEjemplo(this.ejemplo()));
  /** Conclusión e interpretación fundidas en un solo párrafo legible. */
  readonly respuesta = computed(() => {
    const conclusion = this.ejemplo().conclusion.trim();
    const interpretacion = this.ejemplo().interpretacion.trim();
    const cierre = /[.!?]$/.test(conclusion) ? conclusion : `${conclusion}.`;
    return interpretacion ? `${cierre} ${interpretacion}` : cierre;
  });
}
