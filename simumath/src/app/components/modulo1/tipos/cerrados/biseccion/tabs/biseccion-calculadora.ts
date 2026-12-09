import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { BiseccionService } from '../biseccion.service';
import { BiseccionRecorrido } from '../biseccion-recorrido';
import { CAMPOS_CALCULADORA, DATOS_POR_DEFECTO } from '../biseccion.config';
import { CalculadoraShell } from '../../../../../../shared/domain/calculadora-shell/calculadora-shell';
import { UiCard } from '../../../../../../shared/ui/ui-card/ui-card';

@Component({
  selector: 'app-biseccion-calculadora',
  standalone: true,
  imports: [BiseccionRecorrido, CalculadoraShell, NgTemplateOutlet, UiCard],
  templateUrl: './biseccion-calculadora.html',
  styleUrl: './biseccion-calculadora.scss',
})
export class BiseccionCalculadora {
  private readonly servicio = inject(BiseccionService);

  /** Los campos del formulario: los define `biseccion.config.ts`. */
  readonly campos = CAMPOS_CALCULADORA;

  protected readonly estado = this.servicio.resultado;
  private readonly datosIniciales = this.estado()?.datos;

  protected readonly valores = signal<Record<string, string>>(this.datosIniciales ? {
    funcion: this.datosIniciales.funcion,
    a: String(this.datosIniciales.a ?? DATOS_POR_DEFECTO.a),
    b: String(this.datosIniciales.b ?? DATOS_POR_DEFECTO.b),
    tol: String(this.datosIniciales.tol ?? DATOS_POR_DEFECTO.tol),
    maxIter: String(this.datosIniciales.maxIter ?? DATOS_POR_DEFECTO.maxIter),
  } : {});
  protected readonly funcion = computed(() =>
    this.servicio.funcionDesdeTexto(this.estado()?.datos.funcion ?? DATOS_POR_DEFECTO.funcion),
  );
  protected readonly rango = computed(() =>
    this.servicio.rangoPara(this.estado()?.datos ?? DATOS_POR_DEFECTO),
  );

  /**
   * El alumno apretó Calcular.
   *
   * Los campos vienen como strings porque así los da el input. Se
   * convierten con `Number` acá, nunca en el shell: el shell es
   * genérico y no debería saber qué es una tolerancia.
   */
  protected alCalcular(escrito: Record<string, string>): void {
    const datos = {
      funcion: escrito['funcion'] ?? DATOS_POR_DEFECTO.funcion,
      a: aNumero(escrito['a'], DATOS_POR_DEFECTO.a),
      b: aNumero(escrito['b'], DATOS_POR_DEFECTO.b),
      tol: aNumero(escrito['tol'], DATOS_POR_DEFECTO.tol),
      maxIter: aNumero(escrito['maxIter'], DATOS_POR_DEFECTO.maxIter),
    };

    this.servicio.calcular(datos);
  }

  /** El alumno apretó Limpiar: se borra el cálculo. */
  protected alLimpiar(): void {
    this.servicio.limpiar();
    this.valores.set({});
  }
}

/** Convierte lo que escribió el alumno, con un valor por defecto. */
function aNumero(texto: string | undefined, porDefecto: number | undefined): number {
  if (texto === undefined || texto.trim() === '') return porDefecto ?? 0;
  return Number(texto);
}
