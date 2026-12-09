import { Component } from '@angular/core';
import { EjemploNewtonCotes } from '../../../../shared/ejemplo-newton-cotes/ejemplo-newton-cotes';
import { EJEMPLOS_SIMPSON, TEORIA_SIMPSON } from '../simpson.contenido';
import { SimpsonDemostracion } from '../simpson-demostracion';

@Component({
  selector: 'app-simpson-ejemplos',
  standalone: true,
  imports: [EjemploNewtonCotes, SimpsonDemostracion],
  templateUrl: './simpson-ejemplos.html',
  styleUrl: '../../../../shared/estilos/lista.scss',
})
export class SimpsonEjemplos {
  protected readonly ejemplos = [
    TEORIA_SIMPSON.ejemploNormal,
    ...EJEMPLOS_SIMPSON,
    TEORIA_SIMPSON.ejemploCasuistica,
  ];
}
