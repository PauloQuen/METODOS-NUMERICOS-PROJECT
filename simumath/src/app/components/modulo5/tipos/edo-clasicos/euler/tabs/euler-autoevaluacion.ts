import { Component, computed, inject } from '@angular/core';
import { EJERCICIOS_EULER } from '../euler.contenido';
import { COLUMNAS_EULER } from '../euler.config';
import { EulerService } from '../euler.service';
import { crearDibujoEdo } from '../../../../shared/edo.grafico';
import { rangoYDe } from '../../../../shared/edo';
import { BloqueEjercicioEdo } from '../../../../shared/bloque-ejercicio-edo/bloque-ejercicio-edo';
import { crearBancoModulo5 } from '../../../../autoevaluacion/crear-banco';
import { PracticaM5Service } from '../../../../autoevaluacion/practica.service';

/**
 * AUTOEVALUACIÓN DE EULER: tandas de seis ejercicios elegidas de un banco
 * de 24 (12 numéricos y 12 de aplicación), con cuatro preguntas aleatorias
 * por ejercicio. El botón «Ver solución» queda bloqueado hasta resolver
 * bien el cuestionario y marcar el resultado como enviado.
 */
@Component({
  selector: 'app-euler-autoevaluacion',
  standalone: true,
  imports: [BloqueEjercicioEdo],
  templateUrl: './euler-autoevaluacion.html',
  styleUrl: '../../../../shared/estilos/lista.scss',
})
export class EulerAutoevaluacion {
  private readonly servicio = inject(EulerService);
  private readonly practica = inject(PracticaM5Service);

  readonly banco = crearBancoModulo5(EJERCICIOS_EULER, 'euler');
  readonly ejercicios = this.practica.tanda('euler', this.banco);
  readonly columnas = COLUMNAS_EULER;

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
    this.practica.nuevaTanda('euler', this.banco);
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
