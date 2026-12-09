import { Component } from '@angular/core';
import { MathTexto } from '../../../../../../shared/math/math-texto';
import { TrapecioDemostracion } from '../trapecio-demostracion';
import { EJEMPLOS_TRAPECIO, TEORIA_TRAPECIO } from '../trapecio.contenido';

@Component({
  selector: 'app-trapecio-ejemplos',
  standalone: true,
  imports: [MathTexto, TrapecioDemostracion],
  templateUrl: './trapecio-ejemplos.html',
  styleUrls: ['../../../../shared/estilos/lista.scss', './trapecio-ejemplos.scss'],
})
export class TrapecioEjemplos {
  protected readonly ejemplos = [
    TEORIA_TRAPECIO.ejemploNormal,
    ...EJEMPLOS_TRAPECIO,
    TEORIA_TRAPECIO.ejemploCasuistica,
  ];
}
