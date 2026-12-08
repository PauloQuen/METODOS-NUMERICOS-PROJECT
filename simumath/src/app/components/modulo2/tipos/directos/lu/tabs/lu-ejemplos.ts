import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { EJEMPLOS_LU } from '../lu.contenido';
import {
  simularLu,
  type FilaHistorialLu,
  type PasoDemoLu,
  type SimulacionLu,
  type VarianteLu,
} from './lu-demo';
import { GrupoMatrices } from '../../../../../../shared/domain/matriz-vista/grupo-matrices';
import { ParametrosMatriciales } from '../../../../../../shared/domain/matriz-vista/parametros-matriciales';
import { TextoMatricial } from '../../../../../../shared/domain/matriz-vista/texto-matricial';
import { MathFormula } from '../../../../../../shared/math/math';
import { MathTexto } from '../../../../../../shared/math/math-texto';
import type { EjemploSistema } from '../../../../../../shared/models/sistema.model';

export type FiltroVarianteLu = 'todas' | VarianteLu;

interface OpcionFiltroLu {
  id: FiltroVarianteLu;
  etiqueta: string;
}

const ETIQUETA_VARIANTE: Record<VarianteLu, string> = {
  doolittle: 'Doolittle',
  crout: 'Crout',
  cholesky: 'Cholesky',
};

/**
 * Pestaña de EJEMPLOS de la factorización LU.
 *
 * Adopta el diseño de tarjetas numeradas del Módulo 1 con filtro por
 * variante (Doolittle, Crout y Cholesky), laboratorio matricial paso a
 * paso con KaTeX y conclusión verificada.
 */
@Component({
  selector: 'app-lu-ejemplos',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [GrupoMatrices, ParametrosMatriciales, TextoMatricial, MathFormula, MathTexto],
  templateUrl: './lu-ejemplos.html',
  styleUrl: './lu-ejemplos.scss',
})
export class LuEjemplos {
  readonly opcionesFiltro: readonly OpcionFiltroLu[] = [
    { id: 'todas', etiqueta: 'Todos' },
    { id: 'doolittle', etiqueta: 'Doolittle' },
    { id: 'crout', etiqueta: 'Crout' },
    { id: 'cholesky', etiqueta: 'Cholesky' },
  ];

  readonly filtro = signal<FiltroVarianteLu>('todas');

  readonly ejemplosVisibles = computed(() => {
    const f = this.filtro();
    return f === 'todas'
      ? EJEMPLOS_LU
      : EJEMPLOS_LU.filter((e) => (e.varianteLu ?? 'doolittle') === f);
  });

  readonly pasosPorId = signal<Record<string, number>>({});

  readonly simulacionesPorId = computed<Record<string, SimulacionLu>>(() =>
    Object.fromEntries(
      EJEMPLOS_LU.map((e, i) => [
        e.id,
        simularLu({
          id: e.id,
          variante: e.varianteLu ?? 'doolittle',
          etiqueta: `Ejemplo ${i + 1}`,
          titulo: e.titulo,
          descripcion: e.interpretacion,
          A: e.calculo.A,
          b: e.calculo.b,
        }),
      ]),
    ),
  );

  elegirFiltro(filtro: FiltroVarianteLu): void {
    this.filtro.set(filtro);
  }

  etiquetaVariante(ejemplo: EjemploSistema): string {
    return ETIQUETA_VARIANTE[ejemplo.varianteLu ?? 'doolittle'];
  }

  simulacionDe(id: string): SimulacionLu {
    return this.simulacionesPorId()[id];
  }

  pasoDe(id: string): number {
    return this.pasosPorId()[id] ?? 0;
  }

  totalPasosDe(id: string): number {
    return this.simulacionDe(id).pasos.length - 1;
  }

  pasoActualDe(id: string): PasoDemoLu {
    const sim = this.simulacionDe(id);
    return sim.pasos[this.pasoDe(id)] ?? sim.pasos[0];
  }

  historialDe(id: string): FilaHistorialLu[] {
    const sim = this.simulacionDe(id);
    return sim.pasos
      .slice(1, this.pasoDe(id) + 1)
      .flatMap((p) => (p.historial ? [p.historial] : []));
  }

  siguiente(id: string): void {
    const total = this.totalPasosDe(id);
    this.pasosPorId.update((actual) => ({
      ...actual,
      [id]: Math.min(total, (actual[id] ?? 0) + 1),
    }));
  }

  anterior(id: string): void {
    this.pasosPorId.update((actual) => ({
      ...actual,
      [id]: Math.max(0, (actual[id] ?? 0) - 1),
    }));
  }

  reiniciar(id: string): void {
    this.pasosPorId.update((actual) => ({
      ...actual,
      [id]: 0,
    }));
  }
}
