import { Component } from '@angular/core';
import { EjemploNewtonCotes } from '../../../../shared/ejemplo-newton-cotes/ejemplo-newton-cotes';
import { TrapecioDemostracion } from '../trapecio-demostracion';
import { EJEMPLOS_TRAPECIO, TEORIA_TRAPECIO } from '../trapecio.contenido';

@Component({
  selector: 'app-trapecio-ejemplos',
  standalone: true,
  imports: [EjemploNewtonCotes, TrapecioDemostracion],
  templateUrl: './trapecio-ejemplos.html',
  styleUrl: '../../../../shared/estilos/lista.scss',
})
export class TrapecioEjemplos {
  protected readonly ejemplos = [
    TEORIA_TRAPECIO.ejemploNormal,
    ...EJEMPLOS_TRAPECIO,
    TEORIA_TRAPECIO.ejemploCasuistica,
  ];
}
