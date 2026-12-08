import { ChangeDetectionStrategy, Component, computed, inject, input, signal } from '@angular/core';
import { MathFormula } from '../../../../../shared/math/math';
import { MathTexto } from '../../../../../shared/math/math-texto';
import type { EjercicioSistema } from '../../../../../shared/models/sistema.model';
import type { ConGuia } from '../../../../../shared/practica-guiada/modelos';
import { GraficoIterativo } from './grafico-iterativo';
import {
  resolverIterativo,
  type IteracionSistema,
  type ResultadoIterativo,
} from './iterativo.algoritmo';
import { CONFIG_ITERATIVOS, METODO_ITERATIVO, numero } from './iterativo.config';

interface FilaBarrida {
  indice: number;
  origenTexto: string;
  formulaTex: string;
}

const SUBINDICES = ['₀', '₁', '₂', '₃', '₄', '₅', '₆', '₇', '₈', '₉'];
const SUPERINDICES: Record<string, string> = {
  '0': '⁰',
  '1': '¹',
  '2': '²',
  '3': '³',
  '4': '⁴',
  '5': '⁵',
  '6': '⁶',
  '7': '⁷',
  '8': '⁸',
  '9': '⁹',
  '-': '⁻',
};

function subindice(n: number): string {
  return String(n)
    .split('')
    .map((c) => SUBINDICES[Number(c)] ?? c)
    .join('');
}

function superindicePaso(k: number): string {
  const digitos = String(k)
    .split('')
    .map((c) => SUPERINDICES[c] ?? c)
    .join('');
  return `⁽${digitos}⁾`;
}

function numeroLatex(n: number): string {
  if (!Number.isFinite(n)) return String.raw`\text{—}`;
  if (n === 0) return '0';
  const texto = Number(n.toPrecision(6)).toString();
  const [mantisa, exponente] = texto.split('e');
  return exponente === undefined ? mantisa : `${mantisa}\\times 10^{${Number(exponente)}}`;
}

function tuplaLatex(valores: readonly number[]): string {
  return `(${valores.map(numeroLatex).join(',\\;')})`;
}

@Component({
  selector: 'app-ejemplo-iterativo',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [MathFormula, MathTexto, GraficoIterativo],
  template: `
    @let ej = ejemplo();
    @let actual = estadoActual();
    @let totalB = totalBarridas();

    <article class="ejemplo-card" [attr.aria-labelledby]="'iter-ej-' + indice() + '-titulo'">
      <header>
        <p class="etiqueta">Ejemplo {{ indice() + 1 }} de {{ total() }} · {{ nombre }}</p>
        <h3 class="ejemplo-card__titulo" [id]="'iter-ej-' + indice() + '-titulo'">
          {{ ej.titulo }}
        </h3>
      </header>

      @if (ej.tipo === 'casuistica' && ej.enunciado) {
        <section>
          <h4 class="ejemplo-card__h4">Enunciado</h4>
          <p>{{ ej.enunciado }}</p>
        </section>
      }

      <div class="contexto">
        <section class="tarjeta">
          <h4 class="ejemplo-card__h4">Planteamiento</h4>
          <div class="contexto__sistema">
            <app-math [display]="true" [tex]="sistemaEcuacionesTex()" />
          </div>
          <ul class="datos-ejemplo">
            <li>
              <strong>Semilla <app-math tex="\mathbf{x}^{(0)}" />:</strong>
              <app-math [tex]="semillaTex()" />
            </li>
            <li><strong>Tolerancia:</strong> {{ formatear(tolerancia()) }}</li>
            <li><strong>Máximo de barridas:</strong> {{ ej.calculo.maxIter ?? 200 }}</li>
          </ul>
        </section>

        <section class="tarjeta">
          <h4 class="ejemplo-card__h4">Interpretación</h4>
          <p>{{ ej.interpretacion }}</p>
        </section>
      </div>

      <section [attr.aria-labelledby]="'iter-ej-' + indice() + '-demo'">
        <h4 class="ejemplo-card__h4" [id]="'iter-ej-' + indice() + '-demo'">
          Pruébalo paso a paso
        </h4>
        <div class="tarjeta demo">
          <div class="controles">
            <span class="insignia">
              {{ nombre }} · {{ esJacobi ? 'lectura simultánea' : 'actualización sucesiva' }}
            </span>
            <div class="acciones">
              <button
                type="button"
                class="secundario"
                (click)="anterior()"
                [disabled]="paso() <= 0"
              >
                Barrida anterior
              </button>
              <button type="button" (click)="siguiente()" [disabled]="paso() >= totalB">
                Siguiente barrida
              </button>
              <button
                type="button"
                class="secundario"
                (click)="reiniciar()"
                [disabled]="paso() === 0"
              >
                Reiniciar
              </button>
            </div>
          </div>

          <div class="resumen-vector">
            <span class="resumen-vector__etiqueta">
              {{ paso() === 0 ? 'Vector inicial' : 'Transición de la barrida ' + paso() }}
            </span>
            <app-math [display]="true" [tex]="resumenVectorPaso()" />
          </div>

          <div class="operacion-actual">
            <div class="operacion-actual__etapa">
              <h5>
                {{ paso() === 0 ? 'Despejes iniciales del sistema' : 'Desglose de la barrida ' + paso() }}
              </h5>
              <span class="insignia">
                {{ esJacobi ? 'Solo vector anterior' : 'Reutiliza valores nuevos' }}
              </span>
            </div>
            <div class="operacion-actual__lista">
              @for (fila of desgloseBarrida(); track fila.indice) {
                <div class="operacion-actual__item">
                  <div class="operacion-actual__cabecera">
                    <span>Ecuación {{ fila.indice }}</span>
                    <span class="operacion-actual__origen">{{ fila.origenTexto }}</span>
                  </div>
                  <app-math [display]="true" [tex]="fila.formulaTex" />
                </div>
              }
            </div>
            <p class="operacion-actual__nota">
              <app-math-texto [texto]="notaBarrida()" />
            </p>
          </div>

          <app-grafico-iterativo
            [resultado]="resultadoVisible()"
            [paso]="paso()"
            [tolerancia]="tolerancia()"
            [nombre]="nombre"
          />

          <dl class="indicadores">
            <div>
              <dt>Barrida k</dt>
              <dd>{{ actual.k }} de {{ totalB }}</dd>
            </div>
            <div>
              <dt>Cambio escalado δ</dt>
              <dd>{{ actual.k === 0 ? '—' : formatear(actual.cambioRelativo) }}</dd>
            </div>
            <div>
              <dt>Residuo relativo η</dt>
              <dd>{{ formatear(actual.residuoRelativo) }}</dd>
            </div>
            <div>
              <dt>Dominancia diagonal</dt>
              <dd>{{ resultado().diagonalDominante ? 'Sí' : 'No' }}</dd>
            </div>
          </dl>

          <p
            class="mensaje"
            [class.completado]="paso() === totalB && resultado().convergio"
            [class.fallido]="paso() === totalB && !resultado().convergio"
            role="status"
          >
            <app-math-texto [texto]="mensajeEstado()" />
          </p>

          <p class="ayuda-tabla">
            Historial acumulado de barridas. En pantallas pequeñas, desliza la tabla
            horizontalmente.
          </p>
          <div
            class="tabla-scroll"
            tabindex="0"
            role="region"
            aria-label="Historial acumulado de barridas iterativas"
          >
            <table>
              <caption>Evolución de las componentes, cambio escalado y residuo relativo</caption>
              <thead>
                <tr>
                  <th scope="col">k</th>
                  @for (idx of indicesComponentes(); track idx) {
                    <th scope="col"><app-math [tex]="'x_' + (idx + 1)" /></th>
                  }
                  <th scope="col">Cambio δ</th>
                  <th scope="col">Residuo η</th>
                </tr>
              </thead>
              <tbody>
                @for (fila of historialVisible(); track fila.k) {
                  <tr [class.ultima]="fila.k === paso()">
                    <th scope="row">{{ fila.k }}</th>
                    @for (valor of fila.x; track $index) {
                      <td>{{ formatear(valor) }}</td>
                    }
                    <td>{{ fila.k === 0 ? '—' : formatear(fila.cambioRelativo) }}</td>
                    <td>{{ formatear(fila.residuoRelativo) }}</td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section class="tarjeta conclusion-card">
        <h4 class="ejemplo-card__h4">Conclusión y respuesta</h4>
        <p>{{ ej.conclusion }}</p>
      </section>
    </article>
  `,
  styles: [
    `
      @use '../../../shared/estilos/teoria-modulo2';

      .ejemplo-card { display: grid; gap: var(--e-5); min-width: 0; }
      .ejemplo-card > section, .ejemplo-card > header { min-width: 0; }
      .ejemplo-card__titulo { margin: 0; font-size: clamp(1.2rem, 2.5vw, 1.55rem); line-height: var(--t-linea-titulo); color: var(--c-texto); }
      .ejemplo-card__h4 { margin: 0 0 var(--e-2); font-size: var(--t-base); line-height: 1.4; color: var(--c-texto); }
      .contexto { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--e-4); align-items: start; }
      .contexto__sistema { margin-bottom: var(--e-3); padding: var(--e-3); border-radius: var(--r-sm); background: var(--c-fondo); border: 1px solid var(--c-borde-suave); color: var(--c-primario); overflow-x: auto; }
      .conclusion-card { border-left: 4px solid var(--c-ok-texto); }
      @media (max-width: 720px) { .contexto { grid-template-columns: minmax(0, 1fr); } }

      .datos-ejemplo {
        padding-left: var(--e-5);
        margin: 0;
        display: grid;
        gap: var(--e-1);
        font-size: var(--t-xs);
      }

      .resumen-vector {
        padding: var(--e-3) var(--e-4);
        border: 1px solid var(--c-borde-suave);
        border-radius: var(--r-md);
        background: var(--c-fondo);
        overflow-x: auto;
      }

      .resumen-vector__etiqueta {
        display: block;
        font-size: var(--t-xs);
        font-weight: 700;
        text-transform: uppercase;
        letter-spacing: 0.06em;
        color: var(--c-acento-oscuro);
        margin-bottom: var(--e-1);
      }

      .operacion-actual__etapa h5 {
        margin: 0;
        font-size: var(--t-base);
        color: var(--c-texto);
      }

      .operacion-actual__cabecera {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: var(--e-2);
        margin-bottom: var(--e-1);
        font-size: var(--t-xs);
        font-weight: 700;
        color: var(--c-primario);
      }

      .operacion-actual__origen {
        font-weight: 600;
        color: var(--c-acento-oscuro);
        background: var(--c-acento-suave);
        padding: 0.15rem var(--e-2);
        border-radius: var(--r-full);
      }

      .operacion-actual__nota {
        font-size: var(--t-xs);
        color: var(--c-texto-suave);
      }

      .tabla-scroll th app-math {
        font-weight: 600;
      }
    `,
  ],
})
export class EjemploIterativo {
  readonly metodo = inject(METODO_ITERATIVO, { optional: true }) ?? 'jacobi';
  readonly nombre = CONFIG_ITERATIVOS[this.metodo].nombre;
  readonly esJacobi = this.metodo === 'jacobi';
  readonly formatear = numero;

  readonly ejemplo = input.required<ConGuia<EjercicioSistema>>();
  readonly indice = input(0);
  readonly total = input(4);
  readonly paso = signal(0);

  readonly resultado = computed<ResultadoIterativo>(() =>
    resolverIterativo(this.ejemplo().calculo, this.metodo),
  );

  readonly tolerancia = computed(() => this.ejemplo().calculo.tol ?? 1e-6);

  readonly estados = computed<IteracionSistema[]>(() => {
    const r = this.resultado();
    return [...(r.inicial ? [r.inicial] : []), ...r.iteracionesDetalle];
  });

  readonly totalBarridas = computed(() => Math.max(0, this.estados().length - 1));

  readonly estadoActual = computed<IteracionSistema>(
    () => this.estados()[this.paso()] ?? this.estados()[0],
  );

  readonly estadoAnterior = computed<IteracionSistema | undefined>(() => {
    const p = this.paso();
    return p > 0 ? this.estados()[p - 1] : undefined;
  });

  readonly resultadoVisible = computed<ResultadoIterativo>(() => {
    const r = this.resultado();
    return { ...r, iteracionesDetalle: r.iteracionesDetalle.slice(0, this.paso()) };
  });

  readonly historialVisible = computed(() => this.estados().slice(0, this.paso() + 1));

  readonly indicesComponentes = computed(() =>
    Array.from({ length: this.ejemplo().calculo.A.length }, (_, i) => i),
  );

  readonly semillaTex = computed(() => {
    const { A, x0 } = this.ejemplo().calculo;
    return tuplaLatex(x0 ?? A.map(() => 0));
  });

  readonly sistemaEcuacionesTex = computed<string>(() => {
    const { A, b } = this.ejemplo().calculo;
    const ecuaciones = A.map((fila, i) => {
      const terminos: string[] = [];
      for (let j = 0; j < fila.length; j++) {
        const coef = fila[j];
        if (coef === 0) continue;
        const absCoef = Math.abs(coef);
        const factor = absCoef === 1 ? '' : `${numeroLatex(absCoef)}\\,`;
        if (terminos.length === 0) {
          const signo = coef < 0 ? '-' : '';
          terminos.push(`${signo}${factor}x_${j + 1}`);
        } else {
          const signo = coef > 0 ? ' + ' : ' - ';
          terminos.push(`${signo}${factor}x_${j + 1}`);
        }
      }
      const lhs = terminos.length > 0 ? terminos.join('') : '0';
      return `${lhs} = ${numeroLatex(b[i])}`;
    });
    return `\\begin{cases}${ecuaciones.join(String.raw` \\ `)} \\end{cases}`;
  });

  readonly resumenVectorPaso = computed<string>(() => {
    const actual = this.estadoActual();
    const anterior = this.estadoAnterior();
    if (!anterior) {
      return `\\mathbf{x}^{(0)} = ${tuplaLatex(actual.x)}`;
    }
    return `\\mathbf{x}^{(${anterior.k})} = ${tuplaLatex(anterior.x)} \\longrightarrow \\mathbf{x}^{(${actual.k})} = ${tuplaLatex(actual.x)}`;
  });

  readonly desgloseBarrida = computed<FilaBarrida[]>(() => {
    const { A, b } = this.ejemplo().calculo;
    const actual = this.estadoActual();
    const anterior = this.estadoAnterior();
    const esJacobi = this.esJacobi;

    return A.map((fila, i) => {
      const diag = numeroLatex(fila[i]);
      let num = numeroLatex(b[i]);

      if (!anterior) {
        for (let j = 0; j < fila.length; j++) {
          if (i === j || fila[j] === 0) continue;
          const coef = -fila[j];
          const absCoef = Math.abs(coef);
          const signo = coef > 0 ? ' + ' : ' - ';
          const factor = absCoef === 1 ? '' : `${numeroLatex(absCoef)}\\,`;
          const superIdx = !esJacobi && j < i ? 'k+1' : 'k';
          num += `${signo}${factor}x_${j + 1}^{(${superIdx})}`;
        }
        const origenTexto = esJacobi
          ? 'Usa únicamente valores de x⁽ᵏ⁾'
          : i === 0
            ? 'Usa componentes de x⁽ᵏ⁾'
            : i === 1
              ? 'Reutiliza x₁⁽ᵏ⁺¹⁾ con x⁽ᵏ⁾ restante'
              : `Reutiliza x₁…x${subindice(i)}⁽ᵏ⁺¹⁾ con x⁽ᵏ⁾ restante`;
        return {
          indice: i + 1,
          origenTexto,
          formulaTex: `x_${i + 1}^{(k+1)} = \\frac{${num}}{${diag}}`,
        };
      }

      for (let j = 0; j < fila.length; j++) {
        if (i === j || fila[j] === 0) continue;
        const coef = -fila[j];
        const absCoef = Math.abs(coef);
        const signo = coef > 0 ? ' + ' : ' - ';
        const valorUsado = !esJacobi && j < i ? actual.x[j] : anterior.x[j];
        const factor = absCoef === 1 ? '' : `${numeroLatex(absCoef)}\\cdot`;
        num += `${signo}${factor}(${numeroLatex(valorUsado)})`;
      }
      const supAnterior = superindicePaso(anterior.k);
      const supActual = superindicePaso(actual.k);
      const origenTexto = esJacobi
        ? `Usa únicamente valores de x${supAnterior}`
        : i === 0
          ? `Usa componentes de x${supAnterior}`
          : i === 1
            ? `Reutiliza x₁${supActual} con x${supAnterior} restante`
            : `Reutiliza x₁…x${subindice(i)}${supActual} con x${supAnterior} restante`;
      return {
        indice: i + 1,
        origenTexto,
        formulaTex: `x_${i + 1}^{(${actual.k})} = \\frac{${num}}{${diag}} = ${numeroLatex(actual.x[i])}`,
      };
    });
  });

  readonly notaBarrida = computed(() => {
    const p = this.paso();
    if (p === 0) {
      return this.esJacobi
        ? 'Lectura simultánea: en el paso inicial todas las variables del numerador usan el superíndice $(k)$.'
        : 'Actualización sucesiva en línea: a partir de la segunda ecuación ya intervienen componentes con superíndice $(k+1)$.';
    }
    return this.esJacobi
      ? `Lectura simultánea: todas las sustituciones del numerador provienen de $\\mathbf{x}^{(${p - 1})}$.`
      : `Actualización sucesiva en línea: en cada fila $i$, los términos con $j < i$ usan el valor recién obtenido de $\\mathbf{x}^{(${p})}$.`;
  });

  readonly mensajeEstado = computed(() => {
    const p = this.paso();
    const r = this.resultado();
    const actual = this.estadoActual();
    if (p === 0) {
      return `Vector inicial $\\mathbf{x}^{(0)}$ preparado con residuo relativo inicial $\\eta = ${numeroLatex(actual.residuoRelativo)}$. Pulsa «Siguiente barrida» para avanzar.`;
    }
    if (p < this.totalBarridas()) {
      return `Barrida $${actual.k}$ completada: cambio escalado $\\delta = ${numeroLatex(actual.cambioRelativo)}$ y residuo relativo $\\eta = ${numeroLatex(actual.residuoRelativo)}$.`;
    }
    return r.mensaje;
  });

  anterior(): void {
    this.paso.update((p) => Math.max(0, p - 1));
  }

  siguiente(): void {
    this.paso.update((p) => Math.min(this.totalBarridas(), p + 1));
  }

  reiniciar(): void {
    this.paso.set(0);
  }
}
