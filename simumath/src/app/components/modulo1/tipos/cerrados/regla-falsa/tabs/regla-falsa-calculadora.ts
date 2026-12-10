import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ReglaFalsaService } from '../regla-falsa.service';
import { CAMPOS_CALCULADORA, DATOS_POR_DEFECTO } from '../regla-falsa.config';
import { ReglaFalsaRecorrido } from '../regla-falsa-recorrido';
import { CalculadoraShell } from '../../../../../../shared/domain/calculadora-shell/calculadora-shell';
import { UiCard } from '../../../../../../shared/ui/ui-card/ui-card';

@Component({
  selector: 'app-regla-falsa-calculadora',
  standalone: true,
  imports: [CalculadoraShell, NgTemplateOutlet, ReglaFalsaRecorrido, UiCard],
  templateUrl: './regla-falsa-calculadora.html',
  styleUrl: './regla-falsa-calculadora.scss',
})
export class ReglaFalsaCalculadora {
  private readonly servicio = inject(ReglaFalsaService);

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
  protected readonly tolerancia = computed(() =>
    this.estado()?.datos.tol ?? DATOS_POR_DEFECTO.tol ?? 0,
  );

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

  protected alLimpiar(): void {
    this.servicio.limpiar();
    this.valores.set({});
  }
}

function aNumero(texto: string | undefined, porDefecto: number | undefined): number {
  if (texto === undefined || texto.trim() === '') return porDefecto ?? 0;
  return Number(texto);
}
