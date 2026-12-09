import { Component } from '@angular/core';
import { MathFormula } from '../../../../../../shared/math/math';
import { MathTexto } from '../../../../../../shared/math/math-texto';
import { DATOS_POR_DEFECTO_TRAPECIO } from '../trapecio.config';
import { TEORIA_TRAPECIO } from '../trapecio.contenido';
import { TrapecioDemostracion } from '../trapecio-demostracion';

@Component({
  selector: 'app-trapecio-teoria',
  standalone: true,
  imports: [MathFormula, MathTexto, TrapecioDemostracion],
  templateUrl: './trapecio-teoria.html',
  styleUrl: '../../../../shared/estilos/teoria-newton-cotes.scss',
})
export class TrapecioTeoria {
  readonly teoria = TEORIA_TRAPECIO;

  protected readonly pasosTitulos = [
    'Define el problema',
    'Construye la partición',
    'Evalúa en los nodos',
    'Suma los aportes',
    'Calcula la integral aproximada',
    'Comprueba la precisión',
  ];
  protected readonly particiones = [2, 4, 8, 16];
  protected readonly datosDemo = { ...DATOS_POR_DEFECTO_TRAPECIO, valorExacto: 1 / 3 };
}
