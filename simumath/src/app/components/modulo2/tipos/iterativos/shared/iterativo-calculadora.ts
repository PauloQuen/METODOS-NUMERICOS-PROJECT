import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { CalculadoraShell } from '../../../../../shared/domain/calculadora-shell/calculadora-shell';
import { MathFormula } from '../../../../../shared/math/math';
import { MathTexto } from '../../../../../shared/math/math-texto';
import { GraficoIterativo } from './grafico-iterativo';
import type { ResultadoIterativo } from './iterativo.algoritmo';
import {
  CAMPOS_ITERATIVOS,
  desgloseBarridaLatex,
  numero,
  numeroLatex,
  sistemaEcuacionesLatex,
  tuplaLatex,
  vector,
  type FilaBarrida,
} from './iterativo.config';
import { IterativoService } from './iterativo.service';

@Component({
  selector: 'app-iterativo-calculadora',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CalculadoraShell, MathFormula, MathTexto, GraficoIterativo],
  templateUrl: './iterativo-calculadora.html',
  styleUrl: './iterativo-calculadora.scss',
})
export class IterativoCalculadora {
  readonly servicio = inject(IterativoService);
  readonly campos = CAMPOS_ITERATIVOS;
  readonly numero = numero;
  readonly vector = vector;
  readonly esJacobi = this.servicio.metodo === 'jacobi';

  readonly pagina = signal(0);
  readonly tamanoPagina = 50;

  readonly nComponentes = computed(() => this.servicio.datos()?.A.length ?? 0);
  readonly indicesComponentes = computed(() =>
    Array.from({ length: this.nComponentes() }, (_, i) => i),
  );
  readonly totalBarridas = computed(() => Math.max(0, this.servicio.estados().length - 1));
  readonly ultima = computed(() => this.finalDe(this.servicio.resultado()));
  readonly finalDe = (r: ResultadoIterativo | null) => r?.iteracionesDetalle.at(-1) ?? r?.inicial;

  readonly estadoAnterior = computed(() => {
    const p = this.servicio.paso();
    return p > 0 ? this.servicio.estados()[p - 1] : undefined;
  });

  readonly estadosPagina = computed(() =>
    this.servicio.estados().slice(
      this.pagina() * this.tamanoPagina,
      (this.pagina() + 1) * this.tamanoPagina,
    ),
  );
  readonly inicioPagina = computed(() => this.pagina() * this.tamanoPagina);
  readonly finalPagina = computed(() => this.inicioPagina() + this.estadosPagina().length);

  readonly toleranciaActual = computed(() => this.servicio.datos()?.tol ?? 1e-5);

  readonly sistemaEcuacionesTex = computed(() => {
    const d = this.servicio.datos();
    return d && d.A.length <= 6 ? sistemaEcuacionesLatex(d.A, d.b) : '';
  });

  readonly resumenSistemaDimensional = computed(() => {
    const d = this.servicio.datos();
    if (!d) return '';
    const n = d.A.length;
    return String.raw`Sistema de $${n} \times ${n}$ ecuaciones con matriz $A \in \mathbb{R}^{${n} \times ${n}}$, vector $\mathbf{b} \in \mathbb{R}^{${n}}$ y semilla $\mathbf{x}^{(0)} \in \mathbb{R}^{${n}}$ (se omite el sistema extendido para mantener la legibilidad).`;
  });

  readonly semillaTex = computed(() => {
    const d = this.servicio.datos();
    if (!d) return '';
    return tuplaLatex(d.x0 ?? d.b.map(() => 0));
  });

  readonly vectorFinalTex = computed(() => {
    const r = this.servicio.resultado();
    const x = r?.aproximacion;
    if (!r || !x) return '';
    const k = this.ultima()?.k ?? 0;
    return r.convergio
      ? String.raw`\mathbf{x} \approx ${tuplaLatex(x)}`
      : String.raw`\mathbf{x}^{(${k})} = ${tuplaLatex(x)}`;
  });

  readonly resumenVectorPaso = computed(() => {
    const actual = this.servicio.actual();
    if (!actual) return '';
    const anterior = this.estadoAnterior();
    if (!anterior) {
      return String.raw`\mathbf{x}^{(0)} = ${tuplaLatex(actual.x)}`;
    }
    return String.raw`\mathbf{x}^{(${anterior.k})} = ${tuplaLatex(anterior.x)} \longrightarrow \mathbf{x}^{(${actual.k})} = ${tuplaLatex(actual.x)}`;
  });

  readonly desgloseBarrida = computed<FilaBarrida[]>(() => {
    const d = this.servicio.datos();
    const actual = this.servicio.actual();
    if (!d || !actual) return [];
    const maxFilas = d.A.length > 8 ? 6 : undefined;
    return desgloseBarridaLatex(
      d.A,
      d.b,
      this.servicio.metodo,
      actual,
      this.estadoAnterior(),
      maxFilas,
    );
  });

  readonly notaBarrida = computed(() => {
    const p = this.servicio.paso();
    if (p === 0) {
      return this.esJacobi
        ? 'Lectura simultánea: en el paso inicial todas las variables del numerador usan el superíndice $(k)$.'
        : 'Actualización sucesiva en línea: a partir de la segunda ecuación ya intervienen componentes con superíndice $(k+1)$.';
    }
    return this.esJacobi
      ? `Lectura simultánea: todas las sustituciones del numerador provienen de $\\mathbf{x}^{(${p - 1})}$.`
      : `Actualización sucesiva en línea: en cada fila $i$, los términos con $j < i$ usan el valor recién obtenido de $\\mathbf{x}^{(${p})}$.`;
  });

  readonly criterioPasoTexto = computed(() => {
    const actual = this.servicio.actual();
    if (!actual) return '—';
    const tol = this.toleranciaActual();
    if (actual.k === 0) {
      return actual.residuoRelativo <= tol ? 'Cumple η (semilla)' : 'Pendiente (semilla)';
    }
    const okCambio = actual.cambioRelativo <= tol;
    const okResiduo = actual.residuoRelativo <= tol;
    if (okCambio && okResiduo) return 'Cumple δ y η';
    if (okResiduo) return 'Solo cumple η (falta δ)';
    if (okCambio) return 'Solo cumple δ (falta η)';
    return 'No cumple aún';
  });

  readonly mensajeEstado = computed(() => {
    const p = this.servicio.paso();
    const r = this.servicio.resultado();
    const actual = this.servicio.actual();
    if (!r || !actual) return '';
    if (p === 0 && this.totalBarridas() > 0) {
      return `Vector inicial $\\mathbf{x}^{(0)}$ preparado con residuo relativo inicial $\\eta = ${numeroLatex(actual.residuoRelativo)}$. Pulsa «Siguiente barrida» para avanzar.`;
    }
    if (p < this.totalBarridas()) {
      return `Barrida $${actual.k}$ completada: cambio escalado $\\delta = ${numeroLatex(actual.cambioRelativo)}$ y residuo relativo $\\eta = ${numeroLatex(actual.residuoRelativo)}$.`;
    }
    return r.mensaje;
  });

  calcular(entrada: Record<string, string>): void {
    this.servicio.calcular(entrada);
    this.pagina.set(0);
  }

  limpiar(): void {
    this.servicio.reiniciar();
    this.pagina.set(0);
  }

  probarDivergencia(): void {
    this.servicio.probarDivergencia();
    this.pagina.set(0);
  }

  cambiarPaso(paso: number): void {
    const indice = Math.max(0, Math.min(paso, this.servicio.estados().length - 1));
    this.servicio.paso.set(indice);
    this.pagina.set(Math.floor(indice / this.tamanoPagina));
  }
}
