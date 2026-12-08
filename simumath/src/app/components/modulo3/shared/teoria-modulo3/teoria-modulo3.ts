import { Component, input } from '@angular/core';
import { MathFormula } from '../../../../shared/math/math';
import { MathTexto } from '../../../../shared/math/math-texto';
import { UiCard } from '../../../../shared/ui/ui-card/ui-card';
import type { TeoriaModulo3 } from '../../modelos/modulo3.model';

@Component({
  selector: 'app-teoria-modulo3',
  imports: [MathFormula, MathTexto, UiCard],
  templateUrl: './teoria-modulo3.html',
  styleUrl: './teoria-modulo3.scss',
})
export class TeoriaModulo3Vista {
  readonly teoria = input.required<TeoriaModulo3>();
  readonly titulo = input.required<string>();
  readonly modelo = input.required<string>();
  readonly lecturaEjemplo = input.required<string>();
  readonly videoTitulo = input.required<string>();
  readonly videoDescripcion = input.required<string>();
}
