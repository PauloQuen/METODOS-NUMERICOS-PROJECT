import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { CalculadoraShell } from '../../../../../../shared/domain/calculadora-shell/calculadora-shell';
import type { RespuestaCalculadora } from '../../../../../../shared/models/metodo.model';
import { UiCard } from '../../../../../../shared/ui/ui-card/ui-card';
import { CardanoDemo } from '../cardano-demo';
import { CAMPOS_CALCULADORA, DATOS_POR_DEFECTO } from '../cardano.config';
import { CardanoService } from '../cardano.service';

@Component({
  selector: 'app-cardano-calculadora',
  standalone: true,
  imports: [CalculadoraShell, NgTemplateOutlet, CardanoDemo, UiCard],
  templateUrl: './cardano-calculadora.html',
  styleUrl: './cardano-calculadora.scss',
})
export class CardanoCalculadora {
  private readonly servicio = inject(CardanoService);

  protected readonly campos = CAMPOS_CALCULADORA;
  protected readonly calculo = this.servicio.calculo;
  private readonly datosIniciales = this.calculo()?.datos;
  protected readonly valores = signal<Record<string, string>>(
    this.datosIniciales ? { funcion: this.datosIniciales.funcion } : {},
  );

  protected readonly respuesta = computed<RespuestaCalculadora | null>(() => {
    const calculo = this.calculo();
    if (!calculo) return null;
    if (!calculo.resuelto) {
      return { exito: false, conclusion: calculo.mensaje ?? 'No se pudo resolver con Cardano.' };
    }

    return {
      exito: true,
      raiz: this.servicio.raicesTexto(calculo.raices),
      conteo: calculo.filas.length,
      etiquetaConteo: 'Etapas algebraicas',
      conclusion: '',
    };
  });

  protected alCalcular(escrito: Record<string, string>): void {
    this.servicio.calcular({ funcion: escrito['funcion'] ?? DATOS_POR_DEFECTO.funcion });
  }

  protected alLimpiar(): void {
    this.servicio.reiniciar();
    this.valores.set({});
  }
}
