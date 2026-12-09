import { Component, computed, signal } from '@angular/core';
import { MathFormula } from '../../../../../../shared/math/math';
import { biseccion } from '../biseccion.algoritmo';
import {
  CRITERIOS_PARADA_BISECCION,
  PASOS_ALGORITMO_BISECCION,
  LEYENDA_SIGNOS_BISECCION,
  signosDeFila,
} from '../biseccion-explicacion';

/** Fundamentos, convergencia, algoritmo y recomendaciones de Bisección. */
@Component({
  selector: 'app-biseccion-teoria',
  standalone: true,
  imports: [MathFormula],
  templateUrl: './biseccion-teoria.html',
  styleUrls: ['./biseccion-teoria.scss', '../biseccion-tabla.scss', '../../shared/pasos-criterios.scss'],
})
export class BiseccionTeoria {
  readonly formulaTex = String.raw`$c = \frac{a+b}{2}$`;
  readonly tolerancia = signal(0.001);
  readonly paso = signal(0);
  readonly funcion = (x: number) => x ** 3 - x - 2;
  private readonly inicial = { a: 1, b: 2 };
  readonly resultado = computed(() => biseccion({
    f: this.funcion, ...this.inicial, tol: this.tolerancia(), maxIter: 100,
  }));
  readonly filas = computed(() =>
    this.resultado().filas.slice(0, this.paso()).map((fila) => ({ ...fila, ...signosDeFila(fila) })),
  );
  readonly actual = computed(() => this.filas().at(-1));
  readonly terminado = computed(() => this.paso() >= this.resultado().filas.length);
  // Gráfica, indicadores y tabla describen el mismo intervalo evaluado.
  readonly intervalo = computed(() => {
    const fila = this.actual();
    return { a: fila?.a ?? this.inicial.a, b: fila?.b ?? this.inicial.b };
  });
  readonly curva = Array.from({ length: 121 }, (_, i) => {
    const x = 0.8 + 1.4 * i / 120;
    return `${i ? 'L' : 'M'}${this.px(x)},${this.py(this.funcion(x))}`;
  }).join(' ');
  readonly mensaje = computed(() => {
    const fila = this.actual();
    if (!fila) return 'Pulsa «Siguiente paso» para calcular el primer punto medio.';
    if (this.terminado()) return `Criterio cumplido: raíz ≈ ${this.formato(fila.c)}. La cota de error es ${this.formato(fila.error)}.`;
    const mitad = fila.fa * fila.fc < 0 ? '[a, c]' : '[c, b]';
    return `Paso ${fila.n}: f(c) = ${this.formato(fila.fc)}. En el siguiente paso conservamos ${mitad}, donde hay cambio de signo.`;
  });

  readonly pasos = PASOS_ALGORITMO_BISECCION;
  readonly criterios = CRITERIOS_PARADA_BISECCION;
  readonly leyendaSignos = LEYENDA_SIGNOS_BISECCION;
  readonly anchoTex = String.raw`L_k = \dfrac{b_0-a_0}{2^k}`;
  readonly cotaTex = String.raw`|c_n-r| \le \dfrac{b_0-a_0}{2^n}`;
  readonly iteracionesTex = String.raw`n \ge \left\lceil\log_2\dfrac{b_0-a_0}{\varepsilon}\right\rceil`;
  readonly plan = computed(() => {
    const ancho = this.inicial.b - this.inicial.a;
    const tolerancia = this.tolerancia();
    const iteraciones = Math.max(1, Math.ceil(Math.log2(ancho / tolerancia)));
    return {
      tex: String.raw`n_{\min} = \left\lceil\log_2\dfrac{${ancho}}{${tolerancia}}\right\rceil = ${iteraciones}`,
      etiqueta: `Con un ancho inicial de ${ancho} y una tolerancia de ${tolerancia}, bastan ${iteraciones} iteraciones.`,
    };
  });

  px(x: number): number { return 40 + (x - 0.8) / 1.4 * 540; }
  py(y: number): number { return 270 - (y + 3) / 9.6 * 250; }
  formato(x: number): string {
    return x.toLocaleString('es-PE', { maximumFractionDigits: 8 });
  }
  anterior(): void {
    this.paso.update((paso) => Math.max(0, paso - 1));
  }
  siguiente(): void {
    if (!this.terminado()) this.paso.update((paso) => paso + 1);
  }
  reiniciar(): void { this.paso.set(0); }
  cambiarTolerancia(event: Event): void {
    this.tolerancia.set(Number((event.target as HTMLSelectElement).value));
    this.reiniciar();
  }
}
