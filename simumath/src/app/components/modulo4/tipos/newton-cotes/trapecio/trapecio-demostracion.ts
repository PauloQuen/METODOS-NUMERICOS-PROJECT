import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { MathFormula } from '../../../../../shared/math/math';
import type { DatosModulo4 } from '../../../modelos/modulo4.model';
import { numeroCorto } from '../../../shared/formato';
import { trapecioCompuesto } from './trapecio.algoritmo';
import { TEORIA_TRAPECIO } from './trapecio.contenido';
import { TrapecioService, type TrapecioEstado } from './trapecio.service';

@Component({
  selector: 'app-trapecio-demostracion',
  standalone: true,
  imports: [MathFormula],
  templateUrl: './trapecio-demostracion.html',
  styleUrl: '../../../shared/estilos/teoria-newton-cotes.scss',
  styles: [`
    .trapecio, .trapecio.activo {
      fill: var(--c-aviso-fondo);
      stroke: var(--c-aviso-texto);
    }
    .leyenda-trapecios::before, .leyenda-activo::before {
      background: var(--c-aviso-fondo);
      color: var(--c-aviso-texto);
    }
  `],
})
export class TrapecioDemostracion {
  readonly idGrafica = input.required<string>();
  readonly tituloGrafica = input.required<string>();
  readonly datos = input.required<DatosModulo4>();
  readonly valorExactoTex = input('');
  readonly particiones = input<readonly number[]>([]);
  readonly calculo = input<TrapecioEstado>();

  private readonly servicio = inject(TrapecioService);
  private readonly funcion = computed(() => this.servicio.funcionDe(this.datos()));
  protected readonly subintervalos = linkedSignal(() => this.datos().n);
  protected readonly paso = linkedSignal({ source: () => this.resultado(), computation: () => 0 });
  protected readonly resultado = computed(() => this.calculo()?.resultadoNumerico ?? trapecioCompuesto({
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
  private readonly nodos = computed(() => this.resultado().filas.slice(0, -1).map((fila) => ({
    x: Number(fila.xi),
    y: Number(fila.fxi),
  })));
  private readonly escalaY = computed(() => {
    const alturas = [...this.muestras(), ...this.nodos()].map(({ y }) => y).filter(Number.isFinite);
    const min = Math.min(0, ...alturas);
    const max = Math.max(0, ...alturas);
    return (y: number) => 224 - (192 * (y - min)) / (max - min || 1);
  });
  protected readonly ejeY = computed(() => this.escalaY()(0));
  protected readonly marcas = computed(() => {
    const { a, b } = this.datos();
    return [0, 0.25, 0.5, 0.75, 1].map((t) => ({
      x: 48 + 540 * t,
      texto: numeroCorto(a + (b - a) * t),
    }));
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
  protected readonly trapecios = computed(() => {
    const nodos = this.nodos();
    const eje = this.ejeY();
    const py = this.escalaY();
    return nodos.slice(0, -1).map((izquierdo, i) => {
      const derecho = nodos[i + 1];
      const a = this.px(izquierdo.x);
      const b = this.px(derecho.x);
      return {
        alturas: izquierdo.y + derecho.y,
        puntos: `${a},${eje} ${a},${py(izquierdo.y)} ${b},${py(derecho.y)} ${b},${eje}`,
      };
    });
  });
  protected readonly trapeciosAcumulados = computed(() => this.trapecios().slice(0, this.paso() + 1));
  protected readonly anchoTex = computed(() => {
    const { a, b } = this.datos();
    const { h, n } = this.resultado();
    return String.raw`h=\frac{${b}-${a < 0 ? `(${a})` : a}}{${n}}${valorTex(h)}`;
  });
  protected readonly sustitucionAcumulada = computed(() => {
    const paso = this.paso();
    const trapecios = this.trapecios();
    const factor = this.resultado().h / 2;
    const alturasAnteriores = trapecios.slice(0, paso).reduce((total, tramo) => total + tramo.alturas, 0);
    const alturasActuales = trapecios[paso].alturas;
    const anterior = factor * alturasAnteriores;
    const aporte = factor * alturasActuales;
    const acumulado = factor * (alturasAnteriores + alturasActuales);
    const relacion = Number(decimal(anterior)) === anterior && Number(decimal(aporte)) === aporte
      ? '=' : String.raw`\approx`;
    return String.raw`\begin{aligned}
      C_k&=\sum_{i=0}^{k-1} A_i\\[4pt]
      C_{${paso + 1}}&=C_{${paso}}+A_{${paso}}\\
                     &${relacion}${decimal(anterior)}\\[-2pt]
                     &\quad+(${decimal(aporte)})\\
                     &${valorTex(acumulado, relacion)}
    \end{aligned}`;
  });
  protected readonly sustitucionIntegral = computed(() => {
    const { filas, n, h, integral } = this.resultado();
    const sumaInterior = filas.slice(1, n).reduce((suma, fila) => suma + Number(fila.fxi), 0);
    const valores = [h, Number(filas[0].fxi), sumaInterior, Number(filas[n].fxi)];
    const [ancho, primero, interior, ultimo] = valores.map(decimal);
    const relacion = valores.every((v) => Number(decimal(v)) === v) ? '=' : String.raw`\approx`;
    return String.raw`\begin{gathered}
      ${TEORIA_TRAPECIO.algoritmo.formulaTex}\\[8pt]
      \begin{aligned}
        T_{${n}}&${relacion}\frac{${ancho}}{2}
          \left[${primero}+2(${interior})+(${ultimo})\right]\\
                &${valorTex(integral, relacion)}
      \end{aligned}
    \end{gathered}`;
  });
  protected readonly exactoTex = computed(() =>
    this.valorExactoTex() || decimal(this.resultado().exacto!),
  );
  protected readonly sustitucionError = computed(() => {
    const { integral, errorAbs } = this.resultado();
    return String.raw`\begin{aligned}
      E_a&=\lvert I-T_n\rvert\\
         &${Number(decimal(integral)) === integral ? '=' : String.raw`\approx`}
          \left|${this.exactoTex()}-(${decimal(integral)})\right|\\
         &\approx ${decimal(errorAbs!)}
    \end{aligned}`;
  });

  private px(x: number): number {
    const { a, b } = this.datos();
    return 48 + (540 * (x - a)) / (b - a);
  }
}

function decimal(valor: number): string {
  return numeroCorto(valor, 12);
}

function valorTex(valor: number, relacion = '='): string {
  const redondeado = decimal(valor);
  const operador = Number(redondeado) === valor ? relacion : String.raw`\approx`;
  return `${operador} ${redondeado}`;
}
