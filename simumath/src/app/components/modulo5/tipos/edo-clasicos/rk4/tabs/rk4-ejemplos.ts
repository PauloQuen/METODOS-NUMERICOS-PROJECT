import { ChangeDetectionStrategy, Component } from '@angular/core';
import { EJEMPLOS_RK4, TEORIA_RK4 } from '../rk4.contenido';
import { EjemploEdo } from '../../../../shared/ejemplo-edo/ejemplo-edo';

/** EJEMPLOS DE RK4: dos numéricos y dos casuísticas interactivas en SVG + KaTeX. */
@Component({
  selector: 'app-rk4-ejemplos',
  standalone: true,
  imports: [EjemploEdo],
  templateUrl: './rk4-ejemplos.html',
  styleUrl: '../../../../shared/estilos/ejemplos-modulo5.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Rk4Ejemplos {
  readonly ejemplos = [
    TEORIA_RK4.ejemploNormal,
    EJEMPLOS_RK4[0],
    TEORIA_RK4.ejemploCasuistica,
    EJEMPLOS_RK4[1],
  ];
}
