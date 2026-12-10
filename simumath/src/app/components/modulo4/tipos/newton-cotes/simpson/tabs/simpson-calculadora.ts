import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { CalculadoraShell } from '../../../../../../shared/domain/calculadora-shell/calculadora-shell';
import { UiCard } from '../../../../../../shared/ui/ui-card/ui-card';
import { PanelCalculadoraIntegracion } from '../../../../shared/panel-calculadora-integracion/panel-calculadora-integracion';
import { respuestaIntegracion } from '../../../../shared/respuesta-integracion';
import { CAMPOS_CALCULADORA_SIMPSON } from '../simpson.config';
import { SimpsonDemostracion } from '../simpson-demostracion';
import { SimpsonService } from '../simpson.service';

@Component({
  selector: 'app-simpson-calculadora',
  standalone: true,
  imports: [NgTemplateOutlet, CalculadoraShell, PanelCalculadoraIntegracion, SimpsonDemostracion, UiCard],
  templateUrl: './simpson-calculadora.html',
  styleUrl: '../../../../shared/estilos/calculadora.scss',
})
export class SimpsonCalculadora {
  private readonly servicio = inject(SimpsonService);

  protected readonly campos = CAMPOS_CALCULADORA_SIMPSON;
  protected readonly estado = this.servicio.resultado;
  protected readonly respuesta = computed(() => respuestaIntegracion(this.estado()));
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
