import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { MathFormula } from '../../../../../shared/math/math';
import type { IteracionSistema, ResultadoIterativo } from './iterativo.algoritmo';
import { numero } from './iterativo.config';

export interface BarraGrafica {
  k: number;
  valor: number;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface TickY {
  y: number;
  exp: number;
  expTexto: string;
}

export interface MarcaX {
  k: number;
  x: number;
}

interface PartesCientifica {
  coef: string | null;
  exp: number;
}

const X_MIN = 62;
const X_MAX = 588;
const Y_TOP = 28;
const Y_BASE = 156;
const ANCHO = X_MAX - X_MIN;
const ALTO = Y_BASE - Y_TOP;

function finito(valor: number, respaldo = 0): number {
  return Number.isFinite(valor) ? valor : respaldo;
}

function textoExponente(exp: number): string {
  if (!Number.isFinite(exp)) return '0';
  const entero = Math.trunc(exp);
  if (entero === 0) return '0';
  return entero < 0 ? `−${Math.abs(entero)}` : String(entero);
}

function partesCientifica(tol: number): PartesCientifica {
  const seguro = Number.isFinite(tol) && tol > 0 ? tol : 1e-5;
  const [mStr, eStr] = Number(seguro.toPrecision(6)).toExponential().split('e');
  const exp = Number(eStr);
  const mNum = Number(mStr);
  if (Math.abs(mNum - 1) < 1e-9) return { coef: null, exp };
  return { coef: String(mNum), exp };
}

function toleranciaALatex(tol: number): string {
  const { coef, exp } = partesCientifica(tol);
  if (coef === null) {
    return exp === 0 ? '1' : `10^{${exp}}`;
  }
  return exp === 0 ? coef : `${coef} \\times 10^{${exp}}`;
}

@Component({
  selector: 'app-grafico-iterativo',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MathFormula],
  template: `
    <div class="grafica-error">
      <h3>
        {{
          comparacion() === null
            ? 'Convergencia del residuo relativo y cambio escalado'
            : 'Convergencia del residuo relativo'
        }}
      </h3>
      <svg viewBox="0 0 600 190" role="img" [attr.aria-label]="descripcion()">
        @for (marca of [0, 0.25, 0.5, 0.75, 1]; track $index) {
          <line
            [attr.x1]="xMin + marca * ancho"
            [attr.x2]="xMin + marca * ancho"
            [attr.y1]="yTop"
            [attr.y2]="yBase"
            class="rejilla-error"
          />
        }
        @for (tick of plano().ticksY; track tick.exp) {
          <line [attr.x1]="xMin" [attr.x2]="xMax" [attr.y1]="tick.y" [attr.y2]="tick.y" class="rejilla-error" />
          <text [attr.x]="xMin - 8" [attr.y]="tick.y + 4" text-anchor="end">10<tspan dy="-4.5" font-size="9">{{ tick.expTexto }}</tspan></text>
        }
        <line [attr.x1]="xMin" [attr.x2]="xMax" [attr.y1]="yBase" [attr.y2]="yBase" class="eje-error" />

        @for (b of plano().barrasPrincipal; track b.k) {
          <rect
            [attr.x]="b.x"
            [attr.y]="b.y"
            [attr.width]="b.width"
            [attr.height]="b.height"
            class="barra-error"
            [class.barra-activa]="b.k === paso()"
          >
            <title>{{ nombre() }} · k = {{ b.k }}: η = {{ formatear(b.valor) }}</title>
          </rect>
        }

        @for (b of plano().barrasCambio; track b.k) {
          <rect
            [attr.x]="b.x"
            [attr.y]="b.y"
            [attr.width]="b.width"
            [attr.height]="b.height"
            class="barra-cambio"
            [class.barra-activa]="b.k === paso()"
          >
            <title>{{ nombre() }} · k = {{ b.k }}: δ = {{ formatear(b.valor) }}</title>
          </rect>
        }

        @for (b of plano().barrasOtra; track b.k) {
          <rect
            [attr.x]="b.x"
            [attr.y]="b.y"
            [attr.width]="b.width"
            [attr.height]="b.height"
            class="barra-otra"
          >
            <title>{{ otroNombre() }} · k = {{ b.k }}: η = {{ formatear(b.valor) }}</title>
          </rect>
        }

        @for (m of plano().marcasX; track m.k) {
          <text [attr.x]="m.x" y="174" text-anchor="middle">{{ m.k }}</text>
        }

        <line
          [attr.x1]="xMin"
          [attr.x2]="xMax"
          [attr.y1]="plano().toleranciaY"
          [attr.y2]="plano().toleranciaY"
          class="tolerancia-error"
        />
        <text [attr.x]="xMax - 2" [attr.y]="plano().etiquetaTolY" text-anchor="end" class="etiqueta-tolerancia">@if (plano().tolPartes.coef === null && plano().tolPartes.exp === 0) {tol = 1} @else if (plano().tolPartes.coef === null) {tol = 10<tspan dy="-4" font-size="9">{{ plano().tolExpTexto }}</tspan>} @else {tol = {{ plano().tolPartes.coef }} × 10<tspan dy="-4" font-size="9">{{ plano().tolExpTexto }}</tspan>}</text>
      </svg>

      <div class="leyenda">
        @if (comparacion() === null) {
          <span class="leyenda__item">
            <span class="muestra muestra--principal" aria-hidden="true"></span>
            Residuo relativo <app-math tex="\eta" />
          </span>
          <span class="leyenda__item">
            <span class="muestra muestra--cambio" aria-hidden="true"></span>
            Cambio escalado <app-math tex="\delta" />
          </span>
        } @else {
          <span class="leyenda__item">
            <span class="muestra muestra--principal" aria-hidden="true"></span>
            {{ nombre() }} (<app-math tex="\eta" />)
          </span>
          <span class="leyenda__item">
            <span class="muestra muestra--otra" aria-hidden="true"></span>
            {{ otroNombre() }} (<app-math tex="\eta" />)
          </span>
        }
        <span class="leyenda__item">
          <span class="muestra muestra--tol" aria-hidden="true"></span>
          Tolerancia <app-math [tex]="toleranciaTex()" />
        </span>
      </div>
      <p class="cap">
        @if (comparacion() === null) {
          La parada exige el doble criterio: el método se detiene recién cuando <strong>ambas barras</strong> (residuo relativo η y cambio escalado δ) caen bajo la línea punteada verde de tolerancia. Si η cruza primero, el método continúa hasta que δ también cumpla.
        } @else {
          Cada par de barras compara el residuo relativo η de ambos métodos en escala logarítmica frente a la tolerancia (cada método se detiene únicamente cuando η y δ cumplen).
        }
      </p>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      min-width: 0;
    }

    .grafica-error {
      border: 1px solid var(--c-borde-suave);
      border-radius: var(--r-md);
      padding: var(--e-3);
      background: var(--c-superficie);
    }

    .grafica-error h3 {
      margin: 0 0 var(--e-2);
      font-size: var(--t-base);
      color: var(--c-texto);
    }

    .grafica-error svg {
      width: 100%;
      height: auto;
      display: block;
      background: var(--c-fondo);
      border-radius: var(--r-sm);
    }

    .grafica-error text {
      fill: var(--c-texto-suave);
      font-size: 12px;
    }

    .eje-error {
      stroke: var(--c-borde);
    }

    .rejilla-error {
      stroke: var(--c-borde-suave);
      stroke-dasharray: 3 4;
    }

    .barra-error {
      fill: var(--c-primario);
      opacity: 0.84;
      stroke: var(--c-primario-hover);
      stroke-width: 1;
    }

    .barra-cambio {
      fill: #b45309;
      opacity: 0.84;
      stroke: #78350f;
      stroke-width: 1;
    }

    .barra-error.barra-activa {
      opacity: 1;
      stroke: var(--c-acento-oscuro);
      stroke-width: 2;
    }

    .barra-cambio.barra-activa {
      opacity: 1;
      stroke: #451a03;
      stroke-width: 2;
    }

    .barra-otra {
      fill: var(--c-acento);
      opacity: 0.85;
      stroke: var(--c-acento-oscuro);
      stroke-width: 1;
    }

    .tolerancia-error {
      stroke: var(--c-ok-texto);
      stroke-width: 2.5;
      stroke-dasharray: 7 5;
    }

    .etiqueta-tolerancia {
      fill: var(--c-ok-texto);
      font-size: 12px;
      font-weight: 700;
      paint-order: stroke;
      stroke: var(--c-fondo);
      stroke-width: 4px;
      stroke-linejoin: round;
    }

    .leyenda {
      display: flex;
      flex-wrap: wrap;
      gap: var(--e-2) var(--e-4);
      margin-top: var(--e-2);
      font-size: var(--t-xs);
      color: var(--c-texto-suave);
    }

    .leyenda__item {
      display: inline-flex;
      align-items: center;
      gap: var(--e-1);
    }

    .muestra {
      display: inline-block;
      width: 14px;
      height: 10px;
      border-radius: 2px;
      margin-right: 2px;
    }

    .muestra--principal {
      background: var(--c-primario);
      border: 1px solid var(--c-primario-hover);
    }

    .muestra--cambio {
      background: #b45309;
      border: 1px solid #78350f;
    }

    .muestra--otra {
      background: var(--c-acento);
      border: 1px solid var(--c-acento-oscuro);
    }

    .muestra--tol {
      height: 0;
      border-top: 3px dashed var(--c-ok-texto);
      border-radius: 0;
    }

    .cap {
      font-size: var(--t-xs);
      color: var(--c-texto-suave);
      margin: var(--e-2) 0 0;
      line-height: 1.5;
    }
  `],
})
export class GraficoIterativo {
  readonly resultado = input.required<ResultadoIterativo>();
  readonly comparacion = input<ResultadoIterativo | null>(null);
  readonly paso = input(0);
  readonly tolerancia = input(1e-5);
  readonly nombre = input('Método actual');
  readonly otroNombre = input('Otro método');
  readonly formatear = numero;

  readonly xMin = X_MIN;
  readonly xMax = X_MAX;
  readonly yTop = Y_TOP;
  readonly yBase = Y_BASE;
  readonly ancho = ANCHO;

  readonly toleranciaTex = computed(() => toleranciaALatex(this.tolerancia()));

  private estados(r: ResultadoIterativo): IteracionSistema[] {
    return [...(r.inicial ? [r.inicial] : []), ...r.iteracionesDetalle];
  }

  readonly descripcion = computed(() => {
    const punto = this.estados(this.resultado())[this.paso()];
    if (!punto) return `Residuo relativo de ${this.nombre()}. Sin iteraciones. Tolerancia ${numero(this.tolerancia())}.`;
    const detalleCambio = this.comparacion() === null && punto.k >= 1
      ? ` Cambio escalado δ = ${numero(punto.cambioRelativo)}.`
      : '';
    return `Convergencia de ${this.nombre()}. Barrida ${punto.k}: residuo relativo η = ${numero(punto.residuoRelativo)}.${detalleCambio} Tolerancia ${numero(this.tolerancia())}.`;
  });

  readonly plano = computed(() => {
    const principal = this.estados(this.resultado());
    const otra = this.comparacion() ? this.estados(this.comparacion()!) : [];
    const todas = [...principal, ...otra];
    const hayComparacion = this.comparacion() !== null;
    const cambioSerie = hayComparacion ? [] : principal.filter((p) => p.k >= 1);
    const hayPareja = hayComparacion || cambioSerie.length > 0;

    const tol = Number.isFinite(this.tolerancia()) && this.tolerancia() > 0 ? this.tolerancia() : 1e-5;
    const logTol = Math.log10(Math.max(tol, 1e-300));

    const valoresPositivos: number[] = [];
    for (const p of todas) {
      if (Number.isFinite(p.residuoRelativo) && p.residuoRelativo > 0) {
        valoresPositivos.push(p.residuoRelativo);
      }
    }
    for (const p of cambioSerie) {
      if (Number.isFinite(p.cambioRelativo) && p.cambioRelativo > 0) {
        valoresPositivos.push(p.cambioRelativo);
      }
    }

    const logsPositivos = valoresPositivos.map((v) => Math.log10(v));
    const maxLogDato = logsPositivos.length > 0 ? Math.max(...logsPositivos, logTol) : logTol;
    const minLogDato = logsPositivos.length > 0 ? Math.min(...logsPositivos, logTol) : logTol;

    let minLog = finito(Math.min(Math.floor(minLogDato), Math.floor(logTol) - 1), -6);
    let maxLog = finito(Math.ceil(maxLogDato), 0);
    if (maxLog - minLog < 2) {
      maxLog = minLog + 2;
    }

    const pasoExp = Math.max(1, Math.ceil((maxLog - minLog) / 5));
    const resto = (maxLog - minLog) % pasoExp;
    if (resto !== 0) {
      maxLog += pasoExp - resto;
    }
    const rango = Math.max(2, maxLog - minLog);

    const geometriaBarraY = (v: number): { y: number; height: number } => {
      if (!Number.isFinite(v) || v <= 0) {
        return { y: Y_BASE - 2, height: 2 };
      }
      const logV = Math.log10(v);
      const frac = Math.min(1, Math.max(0, (logV - minLog) / rango));
      const yCruda = Y_BASE - ALTO * frac;
      const height = finito(Math.max(2, Y_BASE - yCruda), 2);
      const y = finito(Y_BASE - height, Y_BASE - 2);
      return { y, height };
    };

    const fracTol = Math.min(1, Math.max(0, (logTol - minLog) / rango));
    const toleranciaY = finito(Y_BASE - ALTO * fracTol, Y_BASE - ALTO * 0.5);
    const etiquetaTolY = toleranciaY >= Y_TOP + 12
      ? finito(toleranciaY - 6, Y_TOP + 6)
      : finito(Math.min(Y_BASE - 4, toleranciaY + 15), Y_TOP + 15);

    const ticksY: TickY[] = [];
    for (let exp = maxLog; exp >= minLog; exp -= pasoExp) {
      const y = finito(Y_TOP + (ALTO * (maxLog - exp)) / rango, Y_TOP);
      ticksY.push({ y, exp, expTexto: textoExponente(exp) });
    }

    const minK = todas.length ? Math.min(...todas.map((p) => p.k)) : 0;
    const maxK = todas.length ? Math.max(...todas.map((p) => p.k)) : 0;
    const totalGrupos = todas.length ? Math.max(1, maxK - minK + 1) : 0;
    const anchoGrupo = totalGrupos > 0 ? ANCHO / totalGrupos : ANCHO;

    const anchoBarra = hayPareja
      ? finito(Math.min(22, Math.max(1.5, anchoGrupo * 0.36)), 4)
      : finito(Math.min(34, Math.max(2, anchoGrupo * 0.62)), 6);
    const separacion = hayPareja ? finito(Math.min(3, Math.max(0.5, anchoGrupo * 0.08)), 1) : 0;

    const centroGrupo = (k: number): number => {
      const idx = k - minK;
      return finito(X_MIN + (idx + 0.5) * anchoGrupo, X_MIN + ANCHO / 2);
    };

    const mapearBarras = (
      serie: IteracionSistema[],
      desplazamiento: number,
      selector: (p: IteracionSistema) => number,
    ): BarraGrafica[] =>
      serie.map((p) => {
        const valorCrudo = selector(p);
        const { y, height } = geometriaBarraY(valorCrudo);
        const x = finito(centroGrupo(p.k) + desplazamiento, X_MIN);
        return {
          k: p.k,
          valor: Number.isFinite(valorCrudo) ? valorCrudo : 0,
          x,
          y,
          width: anchoBarra,
          height,
        };
      });

    const desplazamientoPrincipal = hayPareja ? -(separacion / 2 + anchoBarra) : -anchoBarra / 2;
    const desplazamientoPareja = separacion / 2;

    const barrasPrincipal = mapearBarras(principal, desplazamientoPrincipal, (p) => p.residuoRelativo);
    const barrasCambio = hayComparacion
      ? []
      : mapearBarras(cambioSerie, desplazamientoPareja, (p) => p.cambioRelativo);
    const barrasOtra = hayComparacion
      ? mapearBarras(otra, desplazamientoPareja, (p) => p.residuoRelativo)
      : [];

    const marcasX: MarcaX[] = [];
    if (totalGrupos > 0) {
      const salto = totalGrupos <= 16 ? 1 : Math.ceil(totalGrupos / 16);
      for (let idx = 0; idx < totalGrupos; idx += salto) {
        const k = minK + idx;
        marcasX.push({ k, x: centroGrupo(k) });
      }
    }

    const tolPartes = partesCientifica(tol);
    return {
      barrasPrincipal,
      barrasCambio,
      barrasOtra,
      toleranciaY,
      etiquetaTolY,
      tolPartes,
      tolExpTexto: textoExponente(tolPartes.exp),
      ticksY,
      marcasX,
    };
  });
}
