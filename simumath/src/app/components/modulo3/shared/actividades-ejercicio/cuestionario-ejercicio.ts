import { Component, OnInit, computed, inject, input, output } from '@angular/core';
import type { PreguntaCuestionarioM3 } from '../../modelos/modulo3.model';
import { ActividadesEjercicioService, type EstadoActividadEjercicio } from './actividades-ejercicio.service';
import { ordenarPorIds } from '../../../../shared/autoevaluacion-mejorada/barajar';
import { MathTexto } from '../../../../shared/math/math-texto';

/**
 * CUESTIONARIO DE COMPRENSIÓN de un ejercicio.
 *
 * Es presentacional: las respuestas y el estado de corrección los
 * recibe del bloque, que los guarda en `ActividadesEjercicioService`.
 * Así el cuestionario no se reinicia al cambiar de pestaña y el mismo
 * componente sirve para los seis ejercicios (y para otros métodos).
 */
@Component({
  selector: 'app-cuestionario-ejercicio',
  standalone: true,
  imports: [MathTexto],
  templateUrl: './cuestionario-ejercicio.html',
  styleUrl: './cuestionario-ejercicio.scss',
})
export class CuestionarioEjercicio implements OnInit {
  private readonly actividades = inject(ActividadesEjercicioService);

  /** Id del ejercicio, para que los grupos de radios no se pisen. */
  readonly ejercicioId = input.required<string>();

  readonly preguntas = input.required<PreguntaCuestionarioM3[]>();

  readonly estado = input.required<EstadoActividadEjercicio>();

  readonly responder = output<{ preguntaId: string; opcionId: string }>();

  readonly comprobar = output<void>();

  readonly reintentar = output<void>();

  /** Baraja una vez por intento y conserva el orden mientras se responde. */
  ngOnInit(): void {
    this.actividades.prepararCuestionario(this.ejercicioId(), this.preguntas());
  }

  protected readonly preguntasVisibles = computed(() =>
    ordenarPorIds(this.preguntas(), this.actividades.ordenPreguntasDe(this.ejercicioId())),
  );

  protected readonly todasRespondidas = computed(() =>
    this.preguntas().every((p) => Boolean(this.estado().respuestas[p.id])),
  );

  protected readonly puntaje = computed(
    () => this.preguntas().filter((p) => this.esCorrecta(p)).length,
  );

  protected readonly mensajePuntaje = computed(() => {
    const total = this.preguntas().length;
    const aciertos = this.puntaje();
    return aciertos === total
      ? `Puntaje: ${aciertos} de ${total}. ¡Todo correcto!`
      : `Puntaje: ${aciertos} de ${total}. Revisá las respuestas marcadas y volvé a intentar.`;
  });

  protected esCorrecta(pregunta: PreguntaCuestionarioM3): boolean {
    return this.estado().respuestas[pregunta.id] === pregunta.correcta;
  }

  protected nombreGrupo(preguntaId: string): string {
    return `ae-${this.ejercicioId()}-${preguntaId}`;
  }

  /** Opciones en el orden barajado, sin cambiar el id de la correcta. */
  protected opcionesDe(pregunta: PreguntaCuestionarioM3) {
    return ordenarPorIds(
      pregunta.opciones,
      this.actividades.ordenOpcionesDe(this.ejercicioId(), pregunta.id),
    );
  }

  protected alResponder(preguntaId: string, opcionId: string): void {
    this.responder.emit({ preguntaId, opcionId });
  }
}
