import { Injectable, signal, type WritableSignal } from '@angular/core';
import type { EjercicioModulo4, PreguntaCuestionarioM4 } from '../modelos/modulo4.model';
import { barajar } from '../../../shared/autoevaluacion-mejorada/barajar';

/**
 * SELECCIÓN DE TANDAS DE AUTOEVALUACIÓN DEL MÓDULO 4.
 *
 * Cada tanda combina seis ejercicios (tres numéricos y tres de
 * casuística), sin repetir ninguno de la tanda inmediatamente anterior,
 * y prepara cada ejercicio una sola vez por sesión con cuatro preguntas
 * aleatorias y opciones barajadas en opción múltiple (manteniendo el
 * orden `[v, f]` en verdadero/falso).
 *
 * La tanda y los ejercicios preparados viven en raíz para conservarse al
 * cambiar entre pestañas del método.
 */
@Injectable({ providedIn: 'root' })
export class PracticaM4Service {
  private readonly tandas = new Map<string, WritableSignal<EjercicioModulo4[]>>();
  private readonly preparados = new Map<string, EjercicioModulo4>();

  tanda(
    metodo: string,
    banco: readonly EjercicioModulo4[],
  ): WritableSignal<EjercicioModulo4[]> {
    if (!this.tandas.has(metodo)) {
      this.tandas.set(metodo, signal<EjercicioModulo4[]>([]));
      this.nuevaTanda(metodo, banco);
    }
    return this.tandas.get(metodo)!;
  }

  nuevaTanda(metodo: string, banco: readonly EjercicioModulo4[]): void {
    const tanda = this.tandas.get(metodo);
    if (!tanda) return;

    const anteriores = new Set(tanda().map((e) => e.id));
    const disponibles = banco.filter((e) => !anteriores.has(e.id));

    const elegidos = (['numerico', 'casuistica'] as const).flatMap((tipo) => {
      const delTipo = disponibles.filter((e) => e.tipo === tipo);
      const pool = delTipo.length >= 3 ? delTipo : banco.filter((e) => e.tipo === tipo);
      return barajar(pool).slice(0, 3);
    });

    tanda.set(barajar(elegidos).map((e) => this.preparar(metodo, e)));
  }

  private preparar(metodo: string, ejercicio: EjercicioModulo4): EjercicioModulo4 {
    const clave = `${metodo}:${ejercicio.id}`;
    if (!this.preparados.has(clave)) {
      const cuestionario = barajar(ejercicio.cuestionario ?? [])
        .slice(0, 4)
        .map((p) => this.mezclarPregunta(p));

      this.preparados.set(clave, {
        ...ejercicio,
        cuestionario,
      });
    }
    return this.preparados.get(clave)!;
  }

  /** Baraja las opciones en opción múltiple y respeta `[v, f]` en verdadero/falso. */
  private mezclarPregunta(pregunta: PreguntaCuestionarioM4): PreguntaCuestionarioM4 {
    if (pregunta.tipo === 'verdadero-falso') {
      return {
        ...pregunta,
        opciones: pregunta.opciones.map((o) => ({ ...o })),
      };
    }
    return {
      ...pregunta,
      opciones: barajar(pregunta.opciones.map((o) => ({ ...o }))),
    };
  }
}
