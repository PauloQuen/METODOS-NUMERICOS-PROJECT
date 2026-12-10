import { Component, computed, inject } from '@angular/core';
import { EJERCICIOS_SIMPSON } from '../simpson.contenido';
import { COLUMNAS_SIMPSON } from '../simpson.config';
import { SimpsonService, type SimpsonEstado } from '../simpson.service';
import { crearDibujoSimpson } from '../simpson.grafico';
import { BloqueEjercicioIntegracion } from '../../../../shared/bloque-ejercicio-integracion/bloque-ejercicio-integracion';
import { crearBancoModulo4 } from '../../../../autoevaluacion/crear-banco';
import { PracticaM4Service } from '../../../../autoevaluacion/practica.service';

/**
 * PESTAÑA DE AUTOEVALUACIÓN de Simpson.
 *
 * Muestra tandas aleatorias de 6 ejercicios (3 numéricos y 3 de
 * casuística) extraídas del banco de 24 problemas, con 4 preguntas
 * aleatorias por ejercicio para desbloquear la solución.
 */
@Component({
  selector: 'app-simpson-autoevaluacion',
  standalone: true,
  imports: [BloqueEjercicioIntegracion],
  templateUrl: './simpson-autoevaluacion.html',
  styleUrl: '../../../../shared/estilos/lista.scss',
})
export class SimpsonAutoevaluacion {
  private readonly servicio = inject(SimpsonService);
  private readonly practica = inject(PracticaM4Service);

  readonly banco = crearBancoModulo4(EJERCICIOS_SIMPSON, 'simpson');
  readonly ejercicios = this.practica.tanda('simpson', this.banco);
  readonly columnas = COLUMNAS_SIMPSON;

  private readonly calculos = computed<SimpsonEstado[]>(() =>
    this.ejercicios().map((e) => this.servicio.calcularEjemplo(e)),
  );
  private readonly funciones = computed(() =>
    this.ejercicios().map((e) => this.servicio.funcionDe(e.calculo)),
  );
  private readonly rangos = computed(() =>
    this.ejercicios().map((e) => this.servicio.rangoPara(e.calculo)),
  );
  private readonly dibujos = computed(() =>
    this.ejercicios().map(() => crearDibujoSimpson()),
  );

  nuevaTanda(): void {
    this.practica.nuevaTanda('simpson', this.banco);
  }

  protected calculoDe(indice: number): SimpsonEstado {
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
