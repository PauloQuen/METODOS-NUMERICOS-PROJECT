import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { MathFormula } from '../../../../../shared/math/math';
import type { DatosModulo4 } from '../../../modelos/modulo4.model';
import { numeroCorto } from '../../../shared/formato';
import { simpsonCompuesto } from './simpson.algoritmo';
import { TEORIA_SIMPSON } from './simpson.contenido';
import { SimpsonService, type SimpsonEstado } from './simpson.service';

@Component({
  selector: 'app-simpson-demostracion',
  standalone: true,
  imports: [MathFormula],
  templateUrl: './simpson-demostracion.html',
  styleUrl: '../../../shared/estilos/teoria-newton-cotes.scss',
})
export class SimpsonDemostracion {
  readonly idGrafica = input.required<string>();
  readonly tituloGrafica = input.required<string>();
  readonly datos = input.required<DatosModulo4>();
  readonly valorExactoTex = input('');
  readonly limiteSuperiorTex = input('');
  readonly particiones = input<readonly number[]>([]);
  readonly calculo = input<SimpsonEstado>();

  private readonly servicio = inject(SimpsonService);
  private readonly funcion = computed(() => this.servicio.funcionDe(this.datos()));
  protected readonly subintervalos = linkedSignal(() => this.datos().n);
  protected readonly paso = linkedSignal({ source: () => this.resultado(), computation: () => 0 });
  protected readonly resultado = computed(() => this.calculo()?.resultadoNumerico ?? simpsonCompuesto({
    ...this.datos(),
    f: this.funcion(),
    n: this.subintervalos(),
  }));

  private readonly muestras = computed(() => {
    const { a, b } = this.datos();
    const f = this.funcion();
    return Array.from({ length: 65 }, (_, i) => {
      const x = a + ((b - a) * i) / 64;
      return { x, y: f(x) };
    });
  });
  private readonly escalaY = computed(() => {
    const alturas = [
      ...this.muestras().map(({ y }) => y),
      ...this.resultado().filas.slice(0, -1).map(({ fxi }) => Number(fxi)),
    ].filter(Number.isFinite);
    const min = Math.min(0, ...alturas);
    const max = Math.max(0, ...alturas);
    return (y: number) => 210 - (176 * (y - min)) / (max - min || 1);
  });
  protected readonly ejeHorizontal = computed(() => this.escalaY()(0));
  protected readonly marcas = computed(() => {
    const { a, b } = this.datos();
    return [0, 0.25, 0.5, 0.75, 1].map((t) => ({
      x: 48 + 540 * t,
      texto: numeroCorto(a + (b - a) * t, 3),
    }));
  });

  protected readonly paneles = computed(() => {
    const { filas, n } = this.resultado();
    const py = this.escalaY();
    const eje = this.ejeHorizontal();
    return Array.from({ length: n / 2 }, (_, k) => {
      const inicio = 2 * k;
      const alturas = filas.slice(inicio, inicio + 3).map((fila) => Number(fila.fxi));
      const nodos = alturas.map((altura, i) => ({
        x: this.px(Number(filas[inicio + i].xi)),
        y: py(altura),
      }));
      const [a, m, b] = nodos;
      // Una Bézier cuadrática con el control en el punto medio en x
      // coincide con la parábola interpolante si también pasa por m.
      const controlY = 2 * m.y - (a.y + b.y) / 2;
      return {
        nodos,
        suma: alturas[0] + 4 * alturas[1] + alturas[2],
        areaSvg: `M${a.x} ${eje} V${a.y} Q${m.x} ${controlY} ${b.x} ${b.y} V${eje} Z`,
      };
    });
  });
  protected readonly totalBloques = computed(() => this.paneles().length);
  protected readonly bloquesAcumulados = computed(() => this.paneles().slice(0, this.paso() + 1));
  protected readonly nodosActivos = computed(() => this.paneles()[this.paso()].nodos);

  protected readonly intervaloTex = computed(() =>
    `[${this.datos().a},${this.limiteSuperiorTex() || decimal(this.datos().b)}]`,
  );
  protected readonly anchoTex = computed(() => {
    const { a, b } = this.datos();
    const { h, n } = this.resultado();
    const superior = this.limiteSuperiorTex() || decimal(b);
    const aproximado = Number(decimal(h)) !== h || (!this.limiteSuperiorTex() && Number(superior) !== b);
    return String.raw`h=\frac{${superior}-${a < 0 ? `(${a})` : a}}{${n}}${aproximado ? '\\approx' : '='}${decimal(h)}`;
  });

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
    const valores = [h, Number(filas[0].fxi), Number(filas[n].fxi), impares, pares];
    const [ancho, primero, ultimo, sumaImpares, sumaPares] = valores.map(decimal);
    const relacion = valores.every((v) => Number(decimal(v)) === v) ? '=' : String.raw`\approx`;
    return String.raw`\begin{gathered}
      ${TEORIA_SIMPSON.algoritmo.formulaTex}\\[8pt]
      \begin{aligned}
        S_{${n}}&${relacion}\frac{${ancho}}{3}\left[${primero}+(${ultimo})+4(${sumaImpares})+2(${sumaPares})\right]\\
                &\approx ${decimal(integral)}
      \end{aligned}
    \end{gathered}`;
  });

  protected readonly sustitucionError = computed(() => {
    const { n, integral, errorAbs, exacto: valorExacto } = this.resultado();
    const exacto = this.valorExactoTex() || decimal(valorExacto!);
    const diferencia = errorAbs === 0
      ? String.raw`=\left|${exacto}-(${exacto})\right|=0`
      : String.raw`\approx\left|${exacto}-(${decimal(integral)})\right|\\
         &\approx ${decimal(errorAbs!)}`;
    return String.raw`\begin{aligned}
      E_a&=\lvert I-S_{${n}}\rvert\\
         &${diferencia}
    \end{aligned}`;
  });

  protected readonly curva = computed(() => {
    const py = this.escalaY();
    let dibujando = false;
    const tramos: string[] = [];
    for (const { x, y } of this.muestras()) {
      if (!Number.isFinite(y)) {
        dibujando = false;
        continue;
      }
      tramos.push(`${dibujando ? 'L' : 'M'}${this.px(x)},${py(y)}`);
      dibujando = true;
    }
    return tramos.join(' ');
  });

  private px(x: number): number {
    const { a, b } = this.datos();
    return 48 + (540 * (x - a)) / (b - a);
  }
}

function decimal(valor: number): string {
  return numeroCorto(valor, 10);
}
