import { ChangeDetectionStrategy, Component } from '@angular/core';
import { EJEMPLOS_LAGRANGE } from '../lagrange.contenido';
import { EjemploLagrange } from '../../../../shared/ejemplo-lagrange/ejemplo-lagrange';

/**
 * Pestaña de ejemplos resueltos de interpolación de Lagrange
 * (2 numéricos + 2 casuísticas aplicadas) con simulación paso a paso.
 */
@Component({
  selector: 'app-lagrange-ejemplos',
  standalone: true,
  imports: [EjemploLagrange],
  templateUrl: './lagrange-ejemplos.html',
  styles: `@use '../../../../shared/estilos/ejemplos-modulo3';`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LagrangeEjemplos {
  readonly ejemplos = EJEMPLOS_LAGRANGE;
}
