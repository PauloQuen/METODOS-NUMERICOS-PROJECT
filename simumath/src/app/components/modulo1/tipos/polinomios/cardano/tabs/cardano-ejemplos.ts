import { Component } from '@angular/core';
import { EJEMPLOS_CARDANO } from '../cardano.contenido';
import { CardanoEjemplo } from '../cardano-ejemplo';
@Component({
  selector: 'app-cardano-ejemplos',
  standalone: true,
  imports: [CardanoEjemplo],
  templateUrl: './cardano-ejemplos.html',
  styleUrls: ['./cardano-ejemplos.scss', '../../../../shared/ejemplos.scss'],
})
export class CardanoEjemplos { readonly ejemplos = EJEMPLOS_CARDANO; }
