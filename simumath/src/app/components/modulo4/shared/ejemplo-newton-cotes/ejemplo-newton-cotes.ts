import { Component, input } from '@angular/core';
import { MathTexto } from '../../../../shared/math/math-texto';
import type { EjemploModulo4 } from '../../modelos/modulo4.model';

@Component({
  selector: 'app-ejemplo-newton-cotes',
  standalone: true,
  imports: [MathTexto],
  templateUrl: './ejemplo-newton-cotes.html',
  styleUrl: './ejemplo-newton-cotes.scss',
})
export class EjemploNewtonCotes {
  readonly ejemplo = input.required<EjemploModulo4>();
  readonly numero = input.required<number>();
}
