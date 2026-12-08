import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GrupoMatrices,
  type MatrizPresentada,
} from '../../../../../../shared/domain/matriz-vista/grupo-matrices';
import { MatrizVista } from '../../../../../../shared/domain/matriz-vista/matriz-vista';
import { ParametrosMatriciales } from '../../../../../../shared/domain/matriz-vista/parametros-matriciales';
import { TextoMatricial } from '../../../../../../shared/domain/matriz-vista/texto-matricial';
import { formatearResiduo } from '../../../../../../shared/domain/numerico/matriz';
import { MathFormula } from '../../../../../../shared/math/math';
import { MathTexto } from '../../../../../../shared/math/math-texto';
import type { EjemploSistema } from '../../../../../../shared/models/sistema.model';
import { EJEMPLOS_GAUSS, TEORIA_GAUSS } from '../gauss.contenido';
import {
  generarInstantaneasGauss,
  texNumero,
  type InstantaneaGauss,
} from './gauss-demo';

/**
 * Pestaña de EJEMPLOS de la eliminación gaussiana con pivoteo parcial.
 * Cuatro ejemplos resueltos (dos numéricos y dos de casuística) con
 * laboratorio paso a paso en KaTeX y verificación del residuo.
 */
@Component({
  selector: 'app-gauss-ejemplos',
  standalone: true,
  imports: [
    MathFormula,
    MathTexto,
    MatrizVista,
    GrupoMatrices,
    ParametrosMatriciales,
    TextoMatricial,
  ],
  templateUrl: './gauss-ejemplos.html',
  styleUrl: './gauss-ejemplos.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GaussEjemplos {
  readonly ejemplos: readonly EjemploSistema[] = [
    ...EJEMPLOS_GAUSS,
    TEORIA_GAUSS.ejemploCasuistica,
  ];

  readonly instantaneasPorEjemplo: readonly (readonly InstantaneaGauss[])[] =
    this.ejemplos.map((e) =>
      generarInstantaneasGauss({ A: e.calculo.A, b: e.calculo.b }),
    );

  readonly pasos = signal<number[]>(this.ejemplos.map(() => 0));

  pasoDe(indice: number): number {
    return this.pasos()[indice] ?? 0;
  }

  totalPasosDe(indice: number): number {
    return Math.max(0, (this.instantaneasPorEjemplo[indice]?.length ?? 1) - 1);
  }

  actualDe(indice: number): InstantaneaGauss {
    const lista = this.instantaneasPorEjemplo[indice];
    return lista[this.pasoDe(indice)] ?? lista[0];
  }

  terminadoDe(indice: number): boolean {
    return this.pasoDe(indice) >= this.totalPasosDe(indice);
  }

  historialDe(indice: number): readonly InstantaneaGauss[] {
    return this.instantaneasPorEjemplo[indice].slice(1, this.pasoDe(indice) + 1);
  }

  anterior(indice: number): void {
    this.pasos.update((todos) =>
      todos.map((p, i) => (i === indice ? Math.max(0, p - 1) : p)),
    );
  }

  siguiente(indice: number): void {
    const max = this.totalPasosDe(indice);
    this.pasos.update((todos) =>
      todos.map((p, i) => (i === indice ? Math.min(max, p + 1) : p)),
    );
  }

  reiniciar(indice: number): void {
    this.pasos.update((todos) =>
      todos.map((p, i) => (i === indice ? 0 : p)),
    );
  }

  sistemaTexDe(ejemplo: EjemploSistema): string {
    const { A, b } = ejemplo.calculo;
    const filas = A.map((fila, i) => {
      const terminos: string[] = [];
      for (let j = 0; j < fila.length; j++) {
        const coef = fila[j];
        if (coef === 0) continue;
        const absCoef = Math.abs(coef);
        const factor = absCoef === 1 ? '' : `${texNumero(absCoef)}\\,`;
        if (terminos.length === 0) {
          const signo = coef < 0 ? '-' : '';
          terminos.push(`${signo}${factor}x_${j + 1}`);
        } else {
          const signo = coef > 0 ? ' + ' : ' - ';
          terminos.push(`${signo}${factor}x_${j + 1}`);
        }
      }
      const lhs = terminos.length > 0 ? terminos.join('') : '0';
      return `${lhs} = ${texNumero(b[i] ?? 0)}`;
    });
    return filas.length > 0
      ? String.raw`\begin{cases}${filas.join(String.raw` \\ `)}\end{cases}`
      : String.raw`\text{Sistema vacío}`;
  }

  matricesConSolucionDe(inst: InstantaneaGauss): readonly MatrizPresentada[] {
    const matrices: MatrizPresentada[] = [
      {
        titulo: 'Matriz aumentada [A | b]',
        valores: inst.matriz,
        aumentada: true,
        fila: inst.filaActiva,
        columna: inst.columnaActiva,
      },
    ];
    if (inst.solucionParcial) {
      matrices.push({
        titulo: 'Vector solución x',
        valores: inst.solucionParcial,
        fila: inst.filaVectorActiva,
        operador: '⇒',
      });
    }
    return matrices;
  }

  pivoteTextoDe(inst: InstantaneaGauss): string {
    return inst.pivote === undefined ? '—' : texNumero(inst.pivote).replace('-', '−');
  }

  intercambiosResiduoTextoDe(inst: InstantaneaGauss): string {
    const res = inst.residuo !== undefined ? formatearResiduo(inst.residuo) : '—';
    return `${inst.intercambios} · ${res}`;
  }

  formatearCelda(v: number | undefined): string {
    if (v === undefined) return '—';
    return texNumero(v).replace('-', '−');
  }
}
