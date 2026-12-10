import { Component, computed, inject } from '@angular/core';
import { EJERCICIOS_TRAPECIO } from '../trapecio.contenido';
import { COLUMNAS_TRAPECIO } from '../trapecio.config';
import { TrapecioService, type TrapecioEstado } from '../trapecio.service';
import { crearDibujoTrapecio } from '../trapecio.grafico';
import { BloqueEjercicioIntegracion } from '../../../../shared/bloque-ejercicio-integracion/bloque-ejercicio-integracion';
import { crearBancoModulo4 } from '../../../../autoevaluacion/crear-banco';
import { PracticaM4Service } from '../../../../autoevaluacion/practica.service';

/**
 * PESTAÑA DE AUTOEVALUACIÓN del trapecio.
 *
 * Muestra tandas aleatorias de 6 ejercicios (3 numéricos y 3 de
 * casuística) extraídas del banco de 24 problemas, con 4 preguntas
 * aleatorias por ejercicio para desbloquear la solución.
 */
@Component({
  selector: 'app-trapecio-autoevaluacion',
  standalone: true,
  imports: [BloqueEjercicioIntegracion],
  templateUrl: './trapecio-autoevaluacion.html',
  styleUrl: '../../../../shared/estilos/lista.scss',
})
export class TrapecioAutoevaluacion {
  private readonly servicio = inject(TrapecioService);
  private readonly practica = inject(PracticaM4Service);

  readonly banco = crearBancoModulo4(EJERCICIOS_TRAPECIO, 'trapecio');
  readonly ejercicios = this.practica.tanda('trapecio', this.banco);
  readonly columnas = COLUMNAS_TRAPECIO;

  private readonly calculos = computed<TrapecioEstado[]>(() =>
    this.ejercicios().map((e) => this.servicio.calcularEjemplo(e)),
  );
  private readonly funciones = computed(() =>
    this.ejercicios().map((e) => this.servicio.funcionDe(e.calculo)),
  );
  private readonly rangos = computed(() =>
    this.ejercicios().map((e) => this.servicio.rangoPara(e.calculo)),
  );
  private readonly dibujos = computed(() =>
    this.ejercicios().map(() => crearDibujoTrapecio()),
  );

  nuevaTanda(): void {
    this.practica.nuevaTanda('trapecio', this.banco);
  }

  protected calculoDe(indice: number): TrapecioEstado {
    return this.calculos()[indice];
  }

  protected funcionDe(indice: number): (x: number) => number {
    return this.funciones()[indice];
  }

  protected rangoDe(indice: number): { min: number; max: number } {
    return this.rangos()[indice];
  }

  protected dibujoDe(indice: number) {
    return this.dibujos()[indice];
  }
}
