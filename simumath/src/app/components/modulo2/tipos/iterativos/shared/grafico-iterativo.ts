import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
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
  etiqueta: string;
}

export interface MarcaX {
  k: number;
  x: number;
}

const X_MIN = 56;
const X_MAX = 588;
const Y_TOP = 26;
const Y_BASE = 144;
const ANCHO = X_MAX - X_MIN;
const ALTO = Y_BASE - Y_TOP;

function finito(valor: number, respaldo = 0): number {
  return Number.isFinite(valor) ? valor : respaldo;
}

function etiquetaPotencia(log: number): string {
  if (!Number.isFinite(log)) return '10^0';
  const redondeado = Number(log.toFixed(1));
  const limpio = redondeado === 0 ? 0 : redondeado;
  return `10^${limpio}`;
}

@Component({
  selector: 'app-grafico-iterativo',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="grafica-error">
      <h3>Convergencia del residuo relativo</h3>
      <svg viewBox="0 0 600 175" role="img" [attr.aria-label]="descripcion()">
        @for (marca of [0, 0.25, 0.5, 0.75, 1]; track $index) {
          <line
            [attr.x1]="56 + marca * 532"
            [attr.x2]="56 + marca * 532"
            y1="26"
            y2="144"
            class="rejilla-error"
          />
        }
        @for (tick of plano().ticksY; track $index) {
          <line x1="56" x2="588" [attr.y1]="tick.y" [attr.y2]="tick.y" class="rejilla-error" />
          <text x="50" [attr.y]="tick.y + 4" text-anchor="end">{{ tick.etiqueta }}</text>
        }
        <line x1="56" x2="588" y1="144" y2="144" class="eje-error" />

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
          <text [attr.x]="m.x" y="160" text-anchor="middle">{{ m.k }}</text>
        }

        <line
          x1="56"
          x2="588"
          [attr.y1]="plano().toleranciaY"
          [attr.y2]="plano().toleranciaY"
          class="tolerancia-error"
        />
        <text
          x="586"
          [attr.y]="plano().etiquetaTolY"
          text-anchor="end"
          class="etiqueta-tolerancia"
        >tolerancia ({{ formatear(tolerancia()) }})</text>
      </svg>

      <div class="leyenda">
        <span class="leyenda__item">
          <span class="muestra muestra--principal" aria-hidden="true"></span>
          {{ nombre() }}
        </span>
        @if (comparacion()) {
          <span class="leyenda__item">
            <span class="muestra muestra--otra" aria-hidden="true"></span>
            {{ otroNombre() }}
          </span>
        }
        <span class="leyenda__item">
          <span class="muestra muestra--tol" aria-hidden="true"></span>
          Tolerancia ({{ formatear(tolerancia()) }})
        </span>
      </div>
      <p class="cap">
        Cada barra representa el residuo relativo η en escala logarítmica; la convergencia se visualiza cuando la barra cae bajo la línea punteada verde de tolerancia.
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
      opacity: 0.82;
      stroke: var(--c-primario-hover);
      stroke-width: 1;
    }

    .barra-error.barra-activa {
      opacity: 1;
      stroke: var(--c-acento-oscuro);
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
      gap: var(--e-2);
    }

    .muestra {
      display: inline-block;
      width: 14px;
      height: 10px;
      border-radius: 2px;
    }

    .muestra--principal {
      background: var(--c-primario);
      border: 1px solid var(--c-primario-hover);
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
  readonly tolerancia = input(1e-6);
  readonly nombre = input('Método actual');
  readonly otroNombre = input('Otro método');
  readonly formatear = numero;

  private estados(r: ResultadoIterativo): IteracionSistema[] {
    return [...(r.inicial ? [r.inicial] : []), ...r.iteracionesDetalle];
  }

  readonly descripcion = computed(() => {
    const punto = this.estados(this.resultado())[this.paso()];
    return `Residuo relativo de ${this.nombre()}. ${punto ? `Iteración ${punto.k}: ${numero(punto.residuoRelativo)}.` : 'Sin iteraciones.'} Tolerancia ${numero(this.tolerancia())}.`;
  });

  readonly plano = computed(() => {
    const principal = this.estados(this.resultado());
    const otra = this.comparacion() ? this.estados(this.comparacion()!) : [];
    const todas = [...principal, ...otra];
    const hayComparacion = this.comparacion() !== null;

    const tol = Number.isFinite(this.tolerancia()) && this.tolerancia() > 0 ? this.tolerancia() : 1e-6;
    const piso = Math.max(1e-300, Math.min(tol * 1e-2, 1e-12));
    const valorSeguro = (v: number): number => (Number.isFinite(v) && v > 0 ? v : piso);

    const logTol = Math.log10(Math.max(tol, 1e-300));
    const logs = [...todas.map((p) => Math.log10(Math.max(valorSeguro(p.residuoRelativo), piso))), logTol];
    const maxLog = finito(Math.ceil(Math.max(...logs, logTol)) + 0.5, 0.5);
    const minLog = finito(Math.min(Math.floor(Math.min(...logs, logTol)) - 0.5, maxLog - 1), maxLog - 1);
    const rango = Math.max(1, maxLog - minLog);

    const geometriaBarraY = (v: number): { y: number; height: number } => {
      if (!Number.isFinite(v) || v <= 0) {
        return { y: Y_BASE - 2, height: 2 };
      }
      const logV = Math.log10(Math.max(v, piso));
      const frac = Math.min(1, Math.max(0, (logV - minLog) / rango));
      const yCruda = Y_BASE - ALTO * frac;
      const height = finito(Math.max(2, Y_BASE - yCruda), 2);
      const y = finito(Y_BASE - height, Y_BASE - 2);
      return { y, height };
    };

    const fracTol = Math.min(1, Math.max(0, (logTol - minLog) / rango));
    const toleranciaY = finito(Y_BASE - ALTO * fracTol, Y_BASE - ALTO * 0.5);
    const etiquetaTolY = finito(toleranciaY > 22 ? toleranciaY - 6 : toleranciaY + 14, 20);

    const ticksY: TickY[] = Array.from({ length: 5 }, (_, i) => {
      const y = finito(Y_TOP + (ALTO * i) / 4, Y_TOP);
      const log = maxLog - (rango * i) / 4;
      return { y, etiqueta: etiquetaPotencia(log) };
    });

    const minK = todas.length ? Math.min(...todas.map((p) => p.k)) : 0;
    const maxK = todas.length ? Math.max(...todas.map((p) => p.k)) : 0;
    const totalGrupos = todas.length ? Math.max(1, maxK - minK + 1) : 0;
    const anchoGrupo = totalGrupos > 0 ? ANCHO / totalGrupos : ANCHO;

    const anchoBarra = hayComparacion
      ? finito(Math.min(22, Math.max(1.5, anchoGrupo * 0.36)), 4)
      : finito(Math.min(34, Math.max(2, anchoGrupo * 0.62)), 6);
    const separacion = hayComparacion ? finito(Math.min(3, Math.max(0.5, anchoGrupo * 0.08)), 1) : 0;

    const centroGrupo = (k: number): number => {
      const idx = k - minK;
      return finito(X_MIN + (idx + 0.5) * anchoGrupo, X_MIN + ANCHO / 2);
    };

    const mapearBarras = (serie: IteracionSistema[], desplazamiento: number): BarraGrafica[] =>
      serie.map((p) => {
        const { y, height } = geometriaBarraY(p.residuoRelativo);
        const x = finito(centroGrupo(p.k) + desplazamiento, X_MIN);
        return {
          k: p.k,
          valor: Number.isFinite(p.residuoRelativo) ? p.residuoRelativo : 0,
          x,
          y,
          width: anchoBarra,
          height,
        };
      });

    const desplazamientoPrincipal = hayComparacion ? -(separacion / 2 + anchoBarra) : -anchoBarra / 2;
    const desplazamientoOtra = separacion / 2;

    const barrasPrincipal = mapearBarras(principal, desplazamientoPrincipal);
    const barrasOtra = hayComparacion ? mapearBarras(otra, desplazamientoOtra) : [];

    const marcasX: MarcaX[] = [];
    if (totalGrupos > 0) {
      const salto = totalGrupos <= 16 ? 1 : Math.ceil(totalGrupos / 16);
      for (let idx = 0; idx < totalGrupos; idx += salto) {
        const k = minK + idx;
        marcasX.push({ k, x: centroGrupo(k) });
      }
    }

    return {
      barrasPrincipal,
      barrasOtra,
      toleranciaY,
      etiquetaTolY,
      ticksY,
      marcasX,
    };
  });
}
