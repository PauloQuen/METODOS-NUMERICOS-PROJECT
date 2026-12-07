import { Component, input } from '@angular/core';
import type { Ejemplo } from '../../../../../shared/models/metodo.model';
import { CardanoDemo } from './cardano-demo';
@Component({
  selector: 'app-cardano-ejemplo',
  standalone: true,
  imports: [CardanoDemo],
  templateUrl: './cardano-ejemplo.html',
  styleUrls: ['../../abiertos/newton-raphson/tabs/newton-raphson-teoria.scss', './cardano-ejemplo.scss'],
})
export class CardanoEjemplo { readonly ejemplo = input.required<Ejemplo>(); }
