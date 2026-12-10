import { ChangeDetectionStrategy, Component } from '@angular/core';
import { LagrangeTeoriaVista } from '../../../../shared/lagrange-teoria-vista/lagrange-teoria-vista';

@Component({
  selector: 'app-lagrange-teoria',
  standalone: true,
  imports: [LagrangeTeoriaVista],
  templateUrl: './lagrange-teoria.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LagrangeTeoria {}
