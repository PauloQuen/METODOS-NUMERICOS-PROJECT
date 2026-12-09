import { Component } from '@angular/core';
import { MathFormula } from '../../../../../../shared/math/math';
import { MathTexto } from '../../../../../../shared/math/math-texto';
import { TEORIA_SIMPSON } from '../simpson.contenido';
import { SimpsonDemostracion } from '../simpson-demostracion';

@Component({
  selector: 'app-simpson-teoria',
  standalone: true,
  imports: [MathFormula, MathTexto, SimpsonDemostracion],
  templateUrl: './simpson-teoria.html',
  styleUrl: '../../../../shared/estilos/teoria-newton-cotes.scss',
})
export class SimpsonTeoria {
  readonly teoria = TEORIA_SIMPSON;

  protected readonly formulaEtiquetada = String.raw`\begin{aligned}
    S_n=\frac{h}{3}\Bigl[ &\underbrace{f(x_0)+f(x_n)}_{\text{Extremos}}\\[6pt]
    &+\underbrace{4\sum_{j=1}^{\frac{n}{2}}f(x_{2j-1})}_{\text{Nodos impares}}\\[6pt]
    &+\underbrace{2\sum_{j=1}^{\frac{n}{2}-1}f(x_{2j})}_{\text{Nodos pares interiores}}\Bigr]
  \end{aligned}`;

  protected readonly pasosTitulos = [
    'Define el problema y elige un número par',
    'Construye la partición',
    'Evalúa y asigna los pesos',
    'Suma los aportes',
    'Calcula la integral aproximada',
    'Comprueba la precisión',
  ];
  protected readonly particiones = [2, 4, 8, 16];
  protected readonly datosDemo = { funcion: 'x^4', a: 0, b: 1, n: 4, valorExacto: 1 / 5 };
}
