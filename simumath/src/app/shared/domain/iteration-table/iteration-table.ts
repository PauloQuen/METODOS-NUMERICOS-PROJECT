import { Component, input } from "@angular/core";
import { Badge } from "../../ui/badge/badge";
import { TextoMatricial } from '../matriz-vista/texto-matricial';
import type { Columna } from '../../models/metodo.model';

export interface IterationColumn extends Columna {
  width?: string;
  tone?: (row: Record<string, string | number>, key: string) => 'positive' | 'negative' | undefined;
}

/**
 * Tabla de iteraciones numéricas (Bisección, Newton-Raphson, etc.).
 * Reproduce el estilo de las maquetas: header navy, celdas en serif,
 * fila de convergencia resaltada con badge.
 */
@Component({
  selector: "app-iteration-table",
  standalone: true,
  imports: [Badge, TextoMatricial],
  templateUrl: "./iteration-table.html",
  styleUrl: "./iteration-table.scss",
})
export class IterationTable {
  readonly columns = input<IterationColumn[]>([]);
  readonly rows = input<Record<string, string | number>[]>([]);
  /** Nombre accesible de la tabla (se anuncia, pero no se muestra). */
  readonly caption = input('Tabla de iteraciones');
  /** Índice de la fila que alcanza el criterio (se resalta). */
  readonly highlightRowIndex = input<number | undefined>(undefined);
  /** Texto del badge de la fila resaltada. */
  readonly highlightBadge = input("");

  readonly formatoMatricial = input<boolean>(false);
  /** Alineación de celda según columna. */
  cellAlign(col: IterationColumn): string {
    return col.align === "left"
      ? "cell--left"
      : col.align === "center"
        ? "cell--center"
        : "cell--right";
  }

  /** Clase extra de la celda, según la columna. */
  cellExtra(col: IterationColumn): string {
    return col.monoespaciado ? "it-table__cell--mono" : "";
  }
}
