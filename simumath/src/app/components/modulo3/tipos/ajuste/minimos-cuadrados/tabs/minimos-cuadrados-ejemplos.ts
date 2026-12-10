import { ChangeDetectionStrategy, Component } from '@angular/core';
import { EJEMPLOS_MINIMOS_CUADRADOS } from '../minimos-cuadrados.contenido';
import { EjemploMinimosCuadrados } from '../../../../shared/ejemplo-minimos-cuadrados/ejemplo-minimos-cuadrados';

/**
 * Pestaña de ejemplos resueltos de Mínimos Cuadrados (2 numéricos + 2 casuísticas),
 * cada uno con simulación interactiva SVG paso a paso y fórmulas KaTeX.
 */
@Component({
  selector: 'app-minimos-cuadrados-ejemplos',
  standalone: true,
  imports: [EjemploMinimosCuadrados],
  templateUrl: './minimos-cuadrados-ejemplos.html',
  styleUrl: './minimos-cuadrados-ejemplos.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MinimosCuadradosEjemplos {
  readonly ejemplos = EJEMPLOS_MINIMOS_CUADRADOS;
}
