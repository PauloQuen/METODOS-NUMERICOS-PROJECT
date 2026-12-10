import { Component, computed, inject } from '@angular/core';
import { EJERCICIOS_RK4 } from '../rk4.contenido';
import { COLUMNAS_RK4 } from '../rk4.config';
import { Rk4Service } from '../rk4.service';
import { crearDibujoEdo } from '../../../../shared/edo.grafico';
import { rangoYDe } from '../../../../shared/edo';
import { BloqueEjercicioEdo } from '../../../../shared/bloque-ejercicio-edo/bloque-ejercicio-edo';
import { crearBancoModulo5 } from '../../../../autoevaluacion/crear-banco';
import { PracticaM5Service } from '../../../../autoevaluacion/practica.service';

/**
 * AUTOEVALUACIÓN DE RK4: tandas de seis ejercicios elegidas de un banco de
 * 24 (12 numéricos y 12 de aplicación), con cuatro preguntas aleatorias
 * por ejercicio y solución bloqueada hasta aprobar el cuestionario y enviar
 * el resultado.
 */
@Component({
  selector: 'app-rk4-autoevaluacion',
  standalone: true,
  imports: [BloqueEjercicioEdo],
  templateUrl: './rk4-autoevaluacion.html',
  styleUrl: '../../../../shared/estilos/lista.scss',
})
export class Rk4Autoevaluacion {
  private readonly servicio = inject(Rk4Service);
  private readonly practica = inject(PracticaM5Service);

  readonly banco = crearBancoModulo5(EJERCICIOS_RK4, 'rk4');
  readonly ejercicios = this.practica.tanda('rk4', this.banco);
  readonly columnas = COLUMNAS_RK4;

  private readonly estados = computed(() =>
    this.ejercicios().map((e) => this.servicio.calcularEjemplo(e)),
  );
  private readonly exactas = computed(() =>
    this.ejercicios().map((e) => this.servicio.exactaDe(e.calculo)),
  );
  private readonly rangos = computed(() =>
    this.ejercicios().map((e) => this.servicio.rangoPara(e.calculo)),
  );
  private readonly rangosY = computed(() =>
    this.estados().map((estado, i) => rangoYDe(estado.filas, this.exactas()[i])),
  );
  private readonly dibujos = computed(() => this.ejercicios().map(() => crearDibujoEdo()));

  nuevaTanda(): void {
    this.practica.nuevaTanda('rk4', this.banco);
  }

  protected estadoDe(i: number) {
    return this.estados()[i];
  }
  protected exactaDe(i: number) {
    return this.exactas()[i];
  }
  protected rangoDe(i: number) {
    return this.rangos()[i];
  }
  protected rangoYDe(i: number) {
    return this.rangosY()[i];
  }
  protected dibujoDe(i: number) {
    return this.dibujos()[i];
  }
}
