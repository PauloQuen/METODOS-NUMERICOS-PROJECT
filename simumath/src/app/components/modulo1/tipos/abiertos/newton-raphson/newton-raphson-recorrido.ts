import { Component, computed, input, linkedSignal } from '@angular/core';
import type { ResultadoNewton } from './newton-raphson.algoritmo';
import { DemoIteracion, type ResumenIteracion } from '../shared/demo-iteracion';
import { DemoEjes } from '../shared/demo-ejes';
import { graficaDemo } from '../shared/demo-grafica';

@Component({
  selector: 'app-newton-raphson-recorrido',
  standalone: true,
  imports: [DemoIteracion, DemoEjes],
  templateUrl: './newton-raphson-recorrido.html',
  styleUrl: './tabs/newton-raphson-teoria.scss',
  styles: [`
    .demo { grid-template-columns: minmax(0, 1fr); }
    .acciones span { font-size: var(--t-xs); color: var(--c-texto-suave); }
    .cumple { outline: 2px solid var(--c-ok-texto); outline-offset: -2px; }
  `],
})
export class NewtonRaphsonRecorrido {
  readonly resultado = input.required<ResultadoNewton>();
  readonly funcion = input.required<(x: number) => number>();
  readonly semilla = input.required<number>();
  readonly tolerancia = input.required<number>();
  readonly clipId = input.required<string>();
  readonly leyenda = input.required<string>();
  readonly etiqueta = input.required<string>();
  readonly mostrarPrimerPaso = input(false);
  readonly mostrarDetalle = input(true);
  readonly pasoInicial = computed<number>(() =>
    this.mostrarPrimerPaso() && this.resultado().filas.length > 0 ? 1 : 0,
  );
  readonly paso = linkedSignal({ source: this.resultado, computation: () => this.pasoInicial() });

  readonly filas = computed(() =>
    this.resultado().filas.slice(0, this.paso()).map(fila => ({
      n: fila.n, x: fila.xActual, fx: fila.fxActual,
      fpx: fila.fpx, xn: fila.x,
      delta: fila.delta ?? Math.abs(fila.x - fila.xActual),
    })),
  );
  readonly actual = computed(() => this.filas().at(-1));
  readonly terminado = computed(() => this.paso() >= this.resultado().filas.length);
  readonly grafica = computed(() => graficaDemo(
    [this.semilla(), ...this.filas().map(fila => fila.xn)], this.funcion()));
  px(x: number): number { return this.grafica().px(x); }
  py(y: number): number { return this.grafica().py(y); }

  readonly mensaje = computed(() => {
    const fila = this.actual();
    if (this.terminado()) {
      if (!this.resultado().convergio) return this.resultado().mensaje ?? 'No convergió dentro del máximo de iteraciones.';
      return fila
        ? `Criterio cumplido. Raíz ≈ ${this.formato(fila.xn)}; |Δx| = ${this.formato(fila.delta)}.`
        : 'La semilla ya cumple el criterio de parada.';
    }
    if (!fila) return 'Pulsa «Siguiente paso» para empezar.';
    return `Paso ${fila.n}: f′(xₙ) = ${this.formato(fila.fpx)}. La tangente corta el eje en ${this.formato(fila.xn)}; |Δx| = ${this.formato(fila.delta)}.`;
  });

  readonly resumen = computed<ResumenIteracion>(() => {
    const fila = this.actual();
    return {
      n: this.filas().length,
      // No suponemos una raíz de referencia: cada ejemplo tiene su función.
      indicadores: [
        { etiqueta: 'Aproximación xₙ₊₁', valor: fila ? this.formato(fila.xn) : '—' },
        { etiqueta: 'Desplazamiento |Δx|', valor: fila ? this.formato(fila.delta) : '—' },
        { etiqueta: 'Derivada f′(xₙ)', valor: fila ? this.formato(fila.fpx) : '—' },
      ],
      pasos: fila ? [
        `Partimos de xₙ = ${this.formato(fila.x)} y evaluamos f(xₙ) = ${this.formato(fila.fx)}.`,
        `Trazamos la tangente con pendiente f′(xₙ) = ${this.formato(fila.fpx)}.`,
        `Su corte con el eje x es xₙ₊₁ = ${this.formato(fila.xn)}; este será el punto de partida siguiente.`,
      ] : [`Partimos de la semilla del enunciado x₀ = ${this.formato(this.semilla())} y trazaremos su tangente.`],
      secuencia: [this.semilla(), ...this.filas().map(f => f.xn)]
        .map((valor, n) => ({ n, valor: this.formato(valor) })).slice(-6),
      mensaje: this.mensaje(),
      estado: this.terminado() ? (this.resultado().convergio ? 'exito' : 'error') : fila ? 'activo' : 'inicio',
    };
  });

  formato(valor: number): string {
    if (!Number.isFinite(valor)) return '—';
    const precision = valor !== 0 && Math.abs(valor) < 1e-8
      ? { maximumSignificantDigits: 6 }
      : { maximumFractionDigits: 8 };
    return valor.toLocaleString('es-PE', { ...precision, useGrouping: false });
  }
  anterior(): void { this.paso.update(paso => Math.max(this.pasoInicial(), paso - 1)); }
  siguiente(): void { if (!this.terminado()) this.paso.update(paso => paso + 1); }
  reiniciar(): void { this.paso.set(this.pasoInicial()); }
}
