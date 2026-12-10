import { Injectable, signal, type WritableSignal } from '@angular/core';
import type { EjercicioModulo5, PreguntaCuestionarioM5 } from '../modelos/modulo5.model';
import { barajar } from '../../../shared/autoevaluacion-mejorada/barajar';

/**
 * SELECCIÓN DE TANDAS DE AUTOEVALUACIÓN DEL MÓDULO 5.
 *
 * Cada tanda elige 6 ejercicios del banco (3 numéricos y 3 de aplicación),
 * barajados y sin repetir ninguno de los de la tanda inmediatamente anterior.
 * Cada ejercicio se prepara una única vez por sesión (sin mutar el banco
 * original), seleccionando 4 preguntas aleatorias y barajando las opciones
 * de preguntas `opcion-multiple` mientras conserva el orden `[v, f]` en
 * preguntas `verdadero-falso`.
 */
@Injectable({ providedIn: 'root' })
export class PracticaM5Service {
  private readonly tandas = new Map<string, WritableSignal<EjercicioModulo5[]>>();
  private readonly preparados = new Map<string, EjercicioModulo5>();

  /** Devuelve la señal reactiva de la tanda activa para un método. */
  tanda(metodo: string, banco: readonly EjercicioModulo5[]): WritableSignal<EjercicioModulo5[]> {
    if (!this.tandas.has(metodo)) {
      this.tandas.set(metodo, signal<EjercicioModulo5[]>([]));
      this.nuevaTanda(metodo, banco);
    }
    return this.tandas.get(metodo)!;
  }

  /** Genera una nueva tanda de 6 ejercicios (3 numéricos + 3 casuística). */
  nuevaTanda(metodo: string, banco: readonly EjercicioModulo5[]): void {
    const tanda = this.tandas.get(metodo);
    if (!tanda) return;

    const anteriores = new Set(tanda().map((e) => e.id));
    const disponibles = banco.filter((e) => !anteriores.has(this.idPreparado(metodo, e.id)));

    const elegidos = (['numerico', 'casuistica'] as const).flatMap((tipo) => {
      const delTipo = disponibles.filter((e) => e.tipo === tipo);
      const pool = delTipo.length >= 3 ? delTipo : banco.filter((e) => e.tipo === tipo);
      return barajar(pool).slice(0, 3);
    });

    tanda.set(barajar(elegidos).map((e) => this.preparar(metodo, e)));
  }

  private idPreparado(metodo: string, ejercicioId: string): string {
    return `${metodo}-${ejercicioId}`;
  }

  private preparar(metodo: string, ejercicio: EjercicioModulo5): EjercicioModulo5 {
    const id = this.idPreparado(metodo, ejercicio.id);
    if (!this.preparados.has(id)) {
      this.preparados.set(id, {
        ...ejercicio,
        id,
        cuestionario: barajar(ejercicio.cuestionario ?? [])
          .slice(0, 4)
          .map((p) => this.mezclarPregunta(p)),
      });
    }
    return this.preparados.get(id)!;
  }

  private mezclarPregunta(pregunta: PreguntaCuestionarioM5): PreguntaCuestionarioM5 {
    if (pregunta.tipo === 'verdadero-falso') {
      return { ...pregunta, opciones: [...pregunta.opciones] };
    }
    return { ...pregunta, opciones: barajar(pregunta.opciones) };
  }
}
