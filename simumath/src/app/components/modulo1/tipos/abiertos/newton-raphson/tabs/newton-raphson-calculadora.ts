import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { NewtonRaphsonService } from '../newton-raphson.service';
import { CAMPOS_CALCULADORA, DATOS_POR_DEFECTO } from '../newton-raphson.config';
import { NewtonRaphsonRecorrido } from '../newton-raphson-recorrido';
import { CalculadoraShell } from '../../../../../../shared/domain/calculadora-shell/calculadora-shell';
import { UiCard } from '../../../../../../shared/ui/ui-card/ui-card';
import type { DatosCalculo } from '../../../../../../shared/models/metodo.model';

/**
 * PESTAÑA DE CALCULADORA de Newton-Raphson.
 *
 * `CalculadoraShell` solo junta lo que el alumno escribe (es genérico y
 * no sabe qué es una semilla): acá se convierten los strings a números,
 * se los pasa al `NewtonRaphsonService` y se lee el estado resultante.
 *
 * El resultado vive en el servicio, no en signals propios: si fuera
 * local, el cálculo moriría al salir de la pestaña. El alumno puede ir
 * a Teoría, volver, y seguir con la misma cuenta.
 */
@Component({
  selector: 'app-newton-raphson-calculadora',
  standalone: true,
  imports: [CalculadoraShell, NgTemplateOutlet, NewtonRaphsonRecorrido, UiCard],
  templateUrl: './newton-raphson-calculadora.html',
  styleUrl: './newton-raphson-calculadora.scss',
})
export class NewtonRaphsonCalculadora {
  private readonly servicio = inject(NewtonRaphsonService);

  readonly campos = CAMPOS_CALCULADORA;
  protected readonly datosPorDefecto = DATOS_POR_DEFECTO;

  protected readonly estado = this.servicio.resultado;
  private readonly datosIniciales = this.estado()?.datos;
  protected readonly valores = signal<Record<string, string>>(this.datosIniciales ? {
    funcion: this.datosIniciales.funcion,
    x0: String(this.datosIniciales.x0 ?? DATOS_POR_DEFECTO.x0),
    tol: String(this.datosIniciales.tol ?? DATOS_POR_DEFECTO.tol),
    maxIter: String(this.datosIniciales.maxIter ?? DATOS_POR_DEFECTO.maxIter),
  } : {});
  protected readonly funcion = computed(() =>
    this.servicio.funcionDesdeTexto(this.estado()?.datos.funcion ?? DATOS_POR_DEFECTO.funcion),
  );

  protected alCalcular(escrito: Record<string, string>): void {
    const datos: DatosCalculo = {
      funcion: escrito['funcion'] ?? DATOS_POR_DEFECTO.funcion,
      x0: aNumero(escrito['x0'], DATOS_POR_DEFECTO.x0),
      tol: aNumero(escrito['tol'], DATOS_POR_DEFECTO.tol),
      maxIter: aNumero(escrito['maxIter'], DATOS_POR_DEFECTO.maxIter),
    };

    this.servicio.calcular(datos);
  }

  protected alLimpiar(): void {
    this.servicio.limpiar();
    this.valores.set({});
  }
}

/** Convierte lo que escribió el alumno, con un valor por defecto. */
function aNumero(
  texto: string | undefined,
  porDefecto: number | undefined,
): number {
  if (texto === undefined || texto.trim() === '') return porDefecto ?? 0;
  return Number(texto);
}
