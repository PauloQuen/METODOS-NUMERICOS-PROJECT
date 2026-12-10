import { Component, computed, input, linkedSignal } from '@angular/core';
import { escalaGrafico, VIEW_GRAFICO } from '../../../../../shared/domain/escala-grafico';
import { MathFormula } from '../../../../../shared/math/math';
import type { ResultadoReglaFalsa } from './regla-falsa.algoritmo';
import { formatoDecimalTabla, LEYENDA_VALORES_REGLA_FALSA } from './regla-falsa-tabla';

@Component({
  selector: 'app-regla-falsa-recorrido',
  standalone: true,
  imports: [MathFormula],
  templateUrl: './regla-falsa-recorrido.html',
  styleUrl: './tabs/regla-falsa-teoria.scss',
  styles: [
    '.demo { grid-template-columns: minmax(0, 1fr); }',
    '.acciones span { font-size: var(--t-xs); color: var(--c-texto-suave); }',
    '.cumple { outline: 2px solid var(--c-ok-texto); outline-offset: -2px; }',
  ],
})
export class ReglaFalsaRecorrido {
  readonly leyendaValores = LEYENDA_VALORES_REGLA_FALSA;
  readonly formatoDecimalTabla = formatoDecimalTabla;
  readonly resultado = input.required<ResultadoReglaFalsa>();
  readonly funcion = input.required<(x: number) => number>();
  readonly rango = input.required<{ min: number; max: number }>();
  readonly tolerancia = input.required<number>();
  readonly leyenda = input.required<string>();
  readonly etiqueta = input.required<string>();
  readonly mostrarPrimerPaso = input(false);
  readonly mostrarDetalle = input(true);
  readonly pasoInicial = computed<number>(() =>
    this.mostrarPrimerPaso() && this.resultado().filas.length ? 1 : 0,
  );
  readonly paso = linkedSignal({ source: this.resultado, computation: () => this.pasoInicial() });
  readonly vista = VIEW_GRAFICO;
  readonly escala = computed(() => escalaGrafico(this.funcion(), this.rango()));
  readonly filas = computed(() => this.resultado().filas.slice(0, this.paso()));
  readonly actual = computed(() => this.filas().at(-1));
  readonly terminado = computed(() => this.paso() >= this.resultado().filas.length);
  readonly extremoFijo = computed(() => {
    const anterior = this.filas().at(-2);
    const actual = this.actual();
    if (!anterior || !actual) return '—';
    if (actual.a === anterior.a && actual.b !== anterior.b) return 'a (sin cambiar)';
    if (actual.b === anterior.b && actual.a !== anterior.a) return 'b (sin cambiar)';
    return '—';
  });
  readonly mensaje = computed(() => {
    const fila = this.actual();
    if (!fila) return this.resultado().mensaje ?? 'Pulsa «Siguiente paso» para encontrar el primer cruce de la cuerda con el eje x.';
    if (this.terminado()) {
      if (!this.resultado().convergio) return this.resultado().mensaje ?? 'Se alcanzó el límite de iteraciones sin cumplir el criterio.';
      if (fila.fc === 0) return `f(c) = 0: raíz encontrada en c = ${this.formato(fila.c)}.`;
      return `Criterio cumplido: raíz aproximada ≈ ${this.formato(fila.c)}; cambio absoluto ${this.formato(fila.delta)}.`;
    }
    const mitad = fila.extremoConservado === 'a' ? '[a, c]' : '[c, b]';
    return `Paso ${fila.n}: f(c) = ${this.formato(fila.fc)}. Conservamos ${mitad} en la siguiente iteración.${fila.delta === undefined ? ' Aún no hay una aproximación anterior para comparar.' : ''}`;
  });
  readonly errores = computed(() => this.filas().flatMap(fila =>
    fila.delta === undefined ? [] : [{ n: fila.n, error: fila.delta }]));
  // Escala logarítmica estable para todo el recorrido de cada ejemplo.
  readonly limitesError = computed(() => {
    const valores = [this.tolerancia(), ...this.resultado().filas.map(f => f.delta ?? 0)]
      .filter(v => Number.isFinite(v) && v > 0);
    return { min: Math.floor(Math.log10(Math.min(...valores))) - 1,
      max: Math.ceil(Math.log10(Math.max(...valores))) + 1 };
  });
  yError(error: number): number {
    const { min, max } = this.limitesError();
    return error <= 0 ? 112 : 112 - 82 * (Math.max(min, Math.min(max, Math.log10(error))) - min) / (max - min);
  }
  xError(indice: number): number { return 36 + (indice + 0.5) * 540 / Math.max(1, this.errores().length); }
  anchoError(): number { return Math.min(36, 500 / Math.max(1, this.errores().length)); }
  readonly formato = formatoDecimalTabla;
  anterior(): void { this.paso.update(paso => Math.max(this.pasoInicial(), paso - 1)); }
  siguiente(): void { if (!this.terminado()) this.paso.update(paso => paso + 1); }
  reiniciar(): void { this.paso.set(this.pasoInicial()); }
}
