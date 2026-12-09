import { Component, computed, signal } from '@angular/core';
import { MathFormula } from '../../../../../../shared/math/math';
import { MathTexto } from '../../../../../../shared/math/math-texto';
import { simpsonCompuesto } from '../simpson.algoritmo';
import { TEORIA_SIMPSON } from '../simpson.contenido';

@Component({
  selector: 'app-simpson-teoria',
  standalone: true,
  imports: [MathFormula, MathTexto],
  templateUrl: './simpson-teoria.html',
  styleUrl: '../../../../shared/estilos/teoria-newton-cotes.scss',
})
export class SimpsonTeoria {
  readonly teoria = TEORIA_SIMPSON;

  protected readonly formulaEtiquetada = String.raw`\begin{aligned}
    S_n=\frac{h}{3}\Bigl[ &\underbrace{f(x_0)+f(x_n)}_{\text{Extremos}}\\[6pt]
    &+\underbrace{4\sum_{j=1}^{\frac{n}{2}}f(x_{2j-1})}_{\text{Nodos impares}}\\[6pt]
    &+\underbrace{2\sum_{j=1}^{\frac{n}{2}-1}f(x_{2j})}_{\text{Nodos pares interiores}}\Bigr]
  \end{aligned}`;

  protected readonly pasosTitulos = [
    'Define el problema y elige un número par',
    'Construye la partición',
    'Evalúa y asigna los pesos',
    'Suma los aportes',
    'Calcula la integral aproximada',
    'Comprueba la precisión',
  ];
  protected readonly particiones = [2, 4, 8, 16];
  protected readonly subintervalos = signal(4);
  protected readonly paso = signal(0);

  private readonly funcionDemo = (x: number) => x ** 4;
  private readonly valorExacto = 1 / 5;
  protected readonly ejeHorizontal = 210;
  protected readonly resultado = computed(() => simpsonCompuesto({
    f: this.funcionDemo,
    a: 0,
    b: 1,
    n: this.subintervalos(),
    valorExacto: this.valorExacto,
  }));

  protected readonly paneles = computed(() => {
    const { filas, n } = this.resultado();
    return Array.from({ length: n / 2 }, (_, k) => {
      const inicio = 2 * k;
      const alturas = filas.slice(inicio, inicio + 3).map((fila) => Number(fila.fxi));
      const nodos = alturas.map((altura, i) => ({
        x: this.px(Number(filas[inicio + i].xi)),
        y: this.py(altura),
      }));
      const [a, m, b] = nodos;
      // Una Bézier cuadrática con el control en el punto medio en x
      // coincide con la parábola interpolante si también pasa por m.
      const controlY = 2 * m.y - (a.y + b.y) / 2;
      const eje = this.ejeHorizontal;
      return {
        nodos,
        suma: alturas[0] + 4 * alturas[1] + alturas[2],
        areaSvg: `M${a.x} ${eje} V${a.y} Q${m.x} ${controlY} ${b.x} ${b.y} V${eje} Z`,
      };
    });
  });
  protected readonly totalBloques = computed(() => this.paneles().length);
  protected readonly nodosActivos = computed(() => this.paneles()[this.paso()].nodos);

  protected readonly sustitucionAcumulada = computed(() => {
    const paso = this.paso();
    const paneles = this.paneles();
    const factor = this.resultado().h / 3;
    const sumaAnterior = paneles.slice(0, paso).reduce((total, bloque) => total + bloque.suma, 0);
    const sumaActual = paneles[paso].suma;
    return String.raw`\begin{aligned}
      C_k&=\sum_{j=0}^{k-1}A_j\\[4pt]
      C_{${paso + 1}}&=C_{${paso}}+A_{${paso}}\\
                     &\approx ${decimal(factor * sumaAnterior)}+${decimal(factor * sumaActual)}\\
                     &\approx ${decimal(factor * (sumaAnterior + sumaActual))}
    \end{aligned}`;
  });

  protected readonly sustitucionIntegral = computed(() => {
    const { filas, n, h, integral } = this.resultado();
    const interiores = filas.slice(1, n);
    const impares = interiores.filter((fila) => fila.coef === 4)
      .reduce((suma, fila) => suma + Number(fila.fxi), 0);
    const pares = interiores.filter((fila) => fila.coef === 2)
      .reduce((suma, fila) => suma + Number(fila.fxi), 0);
    return String.raw`\begin{gathered}
      ${this.teoria.algoritmo.formulaTex}\\[8pt]
      \begin{aligned}
        S_{${n}}&=\frac{${h}}{3}\left[${filas[0].fxi}+${filas[n].fxi}+4(${impares})+2(${pares})\right]\\
                &\approx ${decimal(integral)}
      \end{aligned}
    \end{gathered}`;
  });

  protected readonly sustitucionError = computed(() => {
    const { n, integral, errorAbs } = this.resultado();
    return String.raw`\begin{aligned}
      E_a&=\lvert I-S_{${n}}\rvert\\
         &\approx \left|\frac{1}{5}-${decimal(integral)}\right|\\
         &\approx ${decimal(errorAbs!)}
    \end{aligned}`;
  });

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
    return this.ejeHorizontal - 176 * y;
  }
}

function decimal(valor: number): string {
  return valor.toFixed(10).replace(/\.?0+$/, '');
}
