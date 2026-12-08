import { ChangeDetectionStrategy, Component } from '@angular/core';
import { EJEMPLOS_EULER, TEORIA_EULER } from '../euler.contenido';
import { EjemploEdo } from '../../../../shared/ejemplo-edo/ejemplo-edo';

/** EJEMPLOS DE EULER: dos numéricos y dos casuísticas interactivas en SVG + KaTeX. */
@Component({
  selector: 'app-euler-ejemplos',
  standalone: true,
  imports: [EjemploEdo],
  templateUrl: './euler-ejemplos.html',
  styleUrl: '../../../../shared/estilos/ejemplos-modulo5.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EulerEjemplos {
  readonly ejemplos = [
    TEORIA_EULER.ejemploNormal,
    EJEMPLOS_EULER[0],
    TEORIA_EULER.ejemploCasuistica,
    EJEMPLOS_EULER[1],
  ];
}
