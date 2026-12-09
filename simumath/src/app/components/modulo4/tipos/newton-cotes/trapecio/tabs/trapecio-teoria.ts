import { Component, computed, signal } from '@angular/core';
import { MathFormula } from '../../../../../../shared/math/math';
import { MathTexto } from '../../../../../../shared/math/math-texto';
import { trapecioCompuesto } from '../trapecio.algoritmo';
import { TEORIA_TRAPECIO } from '../trapecio.contenido';

@Component({
  selector: 'app-trapecio-teoria',
  standalone: true,
  imports: [MathFormula, MathTexto],
  templateUrl: './trapecio-teoria.html',
  styleUrl: '../../../../shared/estilos/teoria-newton-cotes.scss',
})
export class TrapecioTeoria {
  readonly teoria = TEORIA_TRAPECIO;

  protected readonly pasosTitulos = [
    'Define el problema',
    'Construye la partición',
    'Evalúa en los nodos',
    'Suma los aportes',
    'Calcula la integral aproximada',
    'Comprueba la precisión',
  ];
  protected readonly particiones = [2, 4, 8, 16];
  protected readonly subintervalos = signal(4);
  protected readonly paso = signal(0);
  private readonly funcionDemo = (x: number) => x ** 2;
  private readonly valorExactoDemo = 1 / 3;
  protected readonly resultado = computed(() => trapecioCompuesto({
    f: this.funcionDemo,
    a: 0,
    b: 1,
    n: this.subintervalos(),
    valorExacto: this.valorExactoDemo,
  }));

  protected readonly trapecios = computed(() => {
    const { filas, n, h } = this.resultado();
    return filas.slice(0, n).map((izquierdo, i) => {
      const derecho = filas[i + 1];
      const a = Number(izquierdo.xi);
      const b = Number(derecho.xi);
      const fa = Number(izquierdo.fxi);
      const fb = Number(derecho.fxi);
      return {
        area: h * (fa + fb) / 2,
        puntos: `${this.px(a)},224 ${this.px(a)},${this.py(fa)} ${this.px(b)},${this.py(fb)} ${this.px(b)},224`,
      };
    });
  });
  protected readonly sustitucionAcumulada = computed(() => {
    const paso = this.paso();
    const trapecios = this.trapecios();
    const anterior = trapecios.slice(0, paso).reduce((total, trapecio) => total + trapecio.area, 0);
    const aporte = trapecios[paso].area;
    const contados = paso + 1;
    return String.raw`\begin{aligned}
      C_k&=\sum_{i=0}^{k-1} A_i\\[4pt]
      C_{${contados}}&=C_{${paso}}+A_{${paso}}\\
                     &=${anterior}\\[-2pt]
                     &\quad+${aporte}\\
                     &=${anterior + aporte}
    \end{aligned}`;
  });

  protected readonly sustitucionIntegral = computed(() => {
    const { filas, n, h, integral } = this.resultado();
    const sumaInterior = filas.slice(1, n).reduce((total, fila) => total + Number(fila.fxi), 0);
    return String.raw`\begin{aligned}
      T_n&=\frac{h}{2}\left[f(x_0)+2\sum_{i=1}^{n-1}f(x_i)+f(x_n)\right]\\[4pt]
      T_{${n}}&=\frac{${h}}{2}\left[${filas[0].fxi}+2(${sumaInterior})+${filas[n].fxi}\right]\\
              &=${integral}
    \end{aligned}`;
  });

  protected readonly sustitucionErrorAbsoluto = computed(() => {
    const { integral, errorAbs } = this.resultado();
    return String.raw`\begin{aligned}
      E_a &= \lvert I-T_n\rvert\\
          &= \left|\frac{1}{3}-${integral}\right|\\
          &\approx ${errorAbs!.toFixed(8)}
    \end{aligned}`;
  });

  // El gráfico y la demostración usan el mismo dominio fijo [0, 1].
  protected readonly curva = Array.from({ length: 65 }, (_, i) => {
    const x = i / 64;
    return `${this.px(x)},${this.py(this.funcionDemo(x))}`;
  }).join(' ');

  protected cambiarParticion(n: number): void {
    this.subintervalos.set(n);
    this.paso.set(0);
  }

  protected px(x: number): number {
    return 48 + 540 * x;
  }

  private py(y: number): number {
    return 224 - 192 * y;
  }
}
