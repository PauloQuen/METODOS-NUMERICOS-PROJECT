import { Component, computed, input, linkedSignal } from '@angular/core';
import { MathFormula } from '../../../../../shared/math/math';
import { UiCard } from '../../../../../shared/ui/ui-card/ui-card';
import { LEYENDA_SIGNOS_BISECCION, signosDeFila } from './biseccion-explicacion';
import { BiseccionGraficoSvg } from './biseccion-grafico-svg';
import type { BiseccionEstado } from './biseccion.service';

@Component({
  selector: 'app-biseccion-recorrido',
  standalone: true,
  imports: [BiseccionGraficoSvg, MathFormula, UiCard],
  templateUrl: './biseccion-recorrido.html',
  styleUrls: ['./biseccion-recorrido.scss', './biseccion-tabla.scss'],
})
export class BiseccionRecorrido {
  readonly calculo = input.required<BiseccionEstado>();
  readonly funcion = input.required<(x: number) => number>();
  readonly rango = input.required<{ min: number; max: number }>();
  readonly leyenda = input.required<string>();
  readonly etiqueta = input.required<string>();
  readonly mostrarPrimerPaso = input(false);
  readonly mostrarDetalle = input(true);

  protected readonly leyendaSignos = LEYENDA_SIGNOS_BISECCION;
  protected readonly filas = computed(() => this.calculo().filasNumericas.map((fila) => ({
    ...fila,
    ...signosDeFila(fila),
  })));
  protected readonly pasoInicial = computed<number>(() =>
    this.mostrarPrimerPaso() && this.filas().length ? 1 : 0,
  );
  protected readonly paso = linkedSignal({
    source: this.calculo,
    computation: () => this.pasoInicial(),
  });
  protected readonly historial = computed(() => this.filas().slice(0, this.paso()));
  protected readonly actual = computed(() => this.historial().at(-1));
  protected readonly terminado = computed(() => this.paso() >= this.filas().length);
  protected readonly intervaloInicial = computed(() => {
    const { a, b } = this.calculo().datos;
    return { a: Math.min(Number(a), Number(b)), b: Math.max(Number(a), Number(b)) };
  });
  protected readonly mensaje = computed(() => {
    const fila = this.actual();
    if (!fila) return 'Pulsa «Siguiente paso» para calcular el primer punto medio.';

    const valor = this.formato(fila.c);
    if (this.terminado()) {
      if (!this.calculo().convergio) {
        return `Último punto medio: ${valor}. No se alcanzó la tolerancia solicitada.`;
      }
      if (fila.fc === 0) return `Raíz exacta: c = ${valor}, porque f(c) = 0.`;
      return `Criterio cumplido: raíz ≈ ${valor}. La cota de error es ${this.formato(fila.error)}.`;
    }
    const evaluacion = `Paso ${fila.n}: f(c) = ${this.formato(fila.fc)}.`;
    if (!fila.extremoConservado) return `${evaluacion} No se puede señalar una mitad con cambio de signo.`;
    const mitad = fila.extremoConservado === 'a' ? '[a, c]' : '[c, b]';
    return `${evaluacion} En el siguiente paso conservamos ${mitad}, donde hay cambio de signo.`;
  });

  protected anterior(): void {
    this.paso.update((paso) => Math.max(this.pasoInicial(), paso - 1));
  }

  protected siguiente(): void {
    this.paso.update((paso) => Math.min(this.filas().length, paso + 1));
  }

  protected reiniciar(): void {
    this.paso.set(this.pasoInicial());
  }

  protected formato(valor: number | undefined): string {
    if (valor === undefined || !Number.isFinite(valor)) return '—';
    if (valor !== 0 && Math.abs(valor) < 1e-8) return valor.toExponential(4);
    return valor.toLocaleString('es-PE', { maximumFractionDigits: 8, useGrouping: false });
  }
}
