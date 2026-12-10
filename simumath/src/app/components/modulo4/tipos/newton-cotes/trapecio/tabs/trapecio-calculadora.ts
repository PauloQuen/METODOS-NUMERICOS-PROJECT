import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { CalculadoraShell } from '../../../../../../shared/domain/calculadora-shell/calculadora-shell';
import type { RespuestaCalculadora } from '../../../../../../shared/models/metodo.model';
import { UiCard } from '../../../../../../shared/ui/ui-card/ui-card';
import { numero, porcentaje } from '../../../../shared/formato';
import { PanelCalculadoraIntegracion } from '../../../../shared/panel-calculadora-integracion/panel-calculadora-integracion';
import { CAMPOS_CALCULADORA_TRAPECIO } from '../trapecio.config';
import { TrapecioDemostracion } from '../trapecio-demostracion';
import { TrapecioService } from '../trapecio.service';

@Component({
  selector: 'app-trapecio-calculadora',
  standalone: true,
  imports: [NgTemplateOutlet, CalculadoraShell, PanelCalculadoraIntegracion, TrapecioDemostracion, UiCard],
  templateUrl: './trapecio-calculadora.html',
  styleUrls: ['../../../../shared/estilos/calculadora.scss', './trapecio-calculadora.scss'],
})
export class TrapecioCalculadora {
  private readonly servicio = inject(TrapecioService);

  protected readonly campos = CAMPOS_CALCULADORA_TRAPECIO;
  protected readonly estado = this.servicio.resultado;
  protected readonly respuesta = computed<RespuestaCalculadora | null>(() => {
    const estado = this.estado();
    if (!estado) return null;
    if (!estado.respuesta.exito) return estado.respuesta;

    return {
      ...estado.respuesta,
      anchoPaso: numero(estado.h, 6),
      bondad: estado.errorAbs !== undefined ? numero(estado.errorAbs) : undefined,
      detalleBondad: estado.errorRel !== undefined ? `(${porcentaje(estado.errorRel)})` : undefined,
    };
  });
  private readonly datosIniciales = this.estado()?.resultadoNumerico ? this.estado()?.datos : undefined;
  protected readonly valores = signal<Record<string, string>>(this.datosIniciales ? {
    funcion: this.datosIniciales.funcion,
    a: String(this.datosIniciales.a),
    b: String(this.datosIniciales.b),
    n: String(this.datosIniciales.n),
    valorExacto: this.datosIniciales.valorExacto?.toString() ?? '',
  } : {});

  protected alCalcular(escrito: Record<string, string>): void {
    this.servicio.calcularDesdeTexto({
      funcion: escrito['funcion'] ?? '',
      a: escrito['a'] ?? '',
      b: escrito['b'] ?? '',
      n: escrito['n'] ?? '',
      valorExacto: escrito['valorExacto'],
    });
  }

  protected alLimpiar(): void {
    this.servicio.limpiar();
    this.valores.set({});
  }
}
