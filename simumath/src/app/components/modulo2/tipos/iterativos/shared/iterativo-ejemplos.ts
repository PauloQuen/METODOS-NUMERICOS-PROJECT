import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { EjemploIterativo } from './iterativo-ejemplo';
import { CONFIG_ITERATIVOS, METODO_ITERATIVO } from './iterativo.config';
import { ejemplosIterativos } from './iterativo.contenido';

@Component({
  selector: 'app-iterativo-ejemplos',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [EjemploIterativo],
  template: `
    <div class="ejemplos">
      <header class="ejemplos__encabezado">
        <h2>Ejemplos resueltos · {{ nombre }}</h2>
        <p>
          Dos problemas numéricos y dos de aplicación. Sigue el desglose algebraico de cada
          barrida, observa el residuo relativo en escala logarítmica y recorre el historial paso a
          paso.
        </p>
      </header>
      @for (ejemplo of ejemplos; track ejemplo.id; let i = $index) {
        <section class="ejemplos__bloque">
          <app-ejemplo-iterativo [ejemplo]="ejemplo" [indice]="i" [total]="ejemplos.length" />
        </section>
      }
    </div>
  `,
  styles: [
    `
      @use '../../../shared/estilos/teoria-modulo2';
      @use '../../../shared/estilos/ejemplos-modulo2';
    `,
  ],
})
export class IterativoEjemplos {
  readonly metodo = inject(METODO_ITERATIVO);
  readonly nombre = CONFIG_ITERATIVOS[this.metodo].nombre;
  readonly ejemplos = ejemplosIterativos(this.metodo);
}
