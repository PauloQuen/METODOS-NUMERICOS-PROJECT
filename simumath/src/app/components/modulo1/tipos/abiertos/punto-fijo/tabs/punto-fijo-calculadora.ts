import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { CalculadoraShell } from '../../../../../../shared/domain/calculadora-shell/calculadora-shell';
import { fmt } from '../../../../../../shared/domain/numerico/methods';
import type { RespuestaCalculadora } from '../../../../../../shared/models/metodo.model';
import { UiCard } from '../../../../../../shared/ui/ui-card/ui-card';
import { CAMPOS_CALCULADORA, DATOS_POR_DEFECTO } from '../punto-fijo.config';
import { PuntoFijoRecorrido } from '../punto-fijo-recorrido';
import { PuntoFijoService } from '../punto-fijo.service';

@Component({
  selector: 'app-punto-fijo-calculadora',
  standalone: true,
  imports: [CalculadoraShell, NgTemplateOutlet, PuntoFijoRecorrido, UiCard],
  templateUrl: './punto-fijo-calculadora.html',
  styleUrl: './punto-fijo-calculadora.scss',
})
export class PuntoFijoCalculadora {
  private readonly servicio = inject(PuntoFijoService);

  protected readonly campos = CAMPOS_CALCULADORA;
  protected readonly datosPorDefecto = DATOS_POR_DEFECTO;
  protected readonly calculo = this.servicio.calculo;
  private readonly datosIniciales = this.calculo()?.datos;
  protected readonly valores = signal<Record<string, string>>(this.datosIniciales ? {
    funcion: this.datosIniciales.funcion,
    x0: String(this.datosIniciales.x0 ?? DATOS_POR_DEFECTO.x0),
    tol: String(this.datosIniciales.tol ?? DATOS_POR_DEFECTO.tol),
    maxIter: String(this.datosIniciales.maxIter ?? DATOS_POR_DEFECTO.maxIter),
  } : {});

  protected readonly g = computed(() =>
    this.servicio.funcionDesdeTexto(this.calculo()?.datos.funcion ?? DATOS_POR_DEFECTO.funcion),
  );

  protected readonly respuesta = computed<RespuestaCalculadora | null>(() => {
    const calculo = this.calculo();
    if (!calculo) return null;

    const { resultado, datos } = calculo;
    if (!resultado.convergio) {
      return {
        exito: false,
        conclusion: resultado.mensaje ?? 'No se pudo completar el cálculo con los datos ingresados.',
      };
    }

    const raiz = fmt(resultado.raiz ?? NaN);
    const tolerancia = datos.tol ?? DATOS_POR_DEFECTO.tol;
    return {
      exito: true,
      raiz,
      iteraciones: resultado.iteraciones,
      error: fmt(resultado.error ?? NaN),
      conclusion: `Punto fijo convergió en ${resultado.iteraciones} iteraciones: x ≈ ${raiz}. ` +
        `La tolerancia del cálculo fue ${tolerancia}.`,
    };
  });

  protected alCalcular(escrito: Record<string, string>): void {
    this.servicio.calcular({
      funcion: escrito['funcion'] ?? DATOS_POR_DEFECTO.funcion,
      x0: aNumero(escrito['x0'], DATOS_POR_DEFECTO.x0),
      tol: aNumero(escrito['tol'], DATOS_POR_DEFECTO.tol),
      maxIter: aNumero(escrito['maxIter'], DATOS_POR_DEFECTO.maxIter),
    });
  }

  protected alLimpiar(): void {
    this.servicio.reiniciar();
    this.valores.set({});
  }
}

function aNumero(texto: string | undefined, porDefecto: number): number {
  return texto?.trim() ? Number(texto) : porDefecto;
}
