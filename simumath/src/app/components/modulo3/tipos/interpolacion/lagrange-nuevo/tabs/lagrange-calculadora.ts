import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { CalculadoraLagrangeVista } from '../../../../shared/calculadora-lagrange/calculadora-lagrange';
import { CAMPOS_CALCULADORA_LAGRANGE } from '../lagrange.config';
import { LagrangeService } from '../lagrange.service';

/**
 * Pestaña de calculadora de Interpolación de Lagrange (variante nueva).
 *
 * Delega el cálculo y la persistencia de estado entre pestañas al
 * `LagrangeService` local (`providedIn: 'any'`) y renderiza la vista
 * compartida `<app-calculadora-lagrange-vista>`.
 */
@Component({
  selector: 'app-lagrange-calculadora',
  standalone: true,
  imports: [CalculadoraLagrangeVista],
  templateUrl: './lagrange-calculadora.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LagrangeCalculadora {
  private readonly servicio = inject(LagrangeService);

  readonly campos = CAMPOS_CALCULADORA_LAGRANGE;
  protected readonly estado = this.servicio.resultado;
  protected readonly valores = signal<Record<string, string>>({});

  protected alCalcular(escrito: Record<string, string>): void {
    this.servicio.calcularDesdeTexto({
      puntosTexto: escrito['puntos'] ?? '',
      evaluarEn: aNumeroOpcional(escrito['evaluarEn']),
      etiqueta: 'Datos ingresados',
    });
  }

  protected alLimpiar(): void {
    this.servicio.limpiar();
    this.valores.set({});
  }
}

function aNumeroOpcional(texto: string | undefined): number | undefined {
  if (texto === undefined || texto.trim() === '') return undefined;
  const n = Number(texto);
  return Number.isFinite(n) ? n : undefined;
}
