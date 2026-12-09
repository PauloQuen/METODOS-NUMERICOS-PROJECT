import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { LuService } from '../lu.service';
import { CAMPOS_CALCULADORA } from '../lu.config';
import { formatearResiduo, formatearSolucion } from '../lu.algoritmo';
import { CalculadoraShell } from '../../../../../../shared/domain/calculadora-shell/calculadora-shell';
import {
  GrupoMatrices,
  type MatrizPresentada,
} from '../../../../../../shared/domain/matriz-vista/grupo-matrices';
import { formatearNumero } from '../../../../../../shared/domain/numerico/matriz';
import { MathFormula } from '../../../../../../shared/math/math';
import type { RespuestaCalculadora } from '../../../../../../shared/models/metodo.model';
import {
  simularLu,
  type FilaHistorialLu,
  type PasoDemoLu,
  type SimulacionLu,
} from './lu-demo';

/**
 * PESTAÑA DE CALCULADORA de la factorización LU (variante Doolittle).
 *
 * Conecta `CalculadoraShell` con `LuService` para conservar el último
 * cálculo al cambiar de pestaña y reconstruye la simulación matricial
 * paso a paso de L, U, y y x mediante `simularLu`.
 */
@Component({
  selector: 'app-lu-calculadora',
  standalone: true,
  imports: [CalculadoraShell, GrupoMatrices, MathFormula],
  templateUrl: './lu-calculadora.html',
  styleUrl: './lu-calculadora.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LuCalculadora {
  private readonly servicio = inject(LuService);

  /** Los campos del formulario: los define `lu.config.ts`. */
  readonly campos = CAMPOS_CALCULADORA;

  /** Lo que el alumno escribió. Va en dos direcciones con el shell. */
  protected readonly valores = signal<Record<string, string>>({});

  /** Qué paso está mostrando el desarrollo paso a paso. */
  protected readonly paso = signal(0);

  // ── Lectura del estado del servicio ────────────────────────────────
  protected readonly sistema = this.servicio.sistema;
  protected readonly filas = this.servicio.filas;
  protected readonly solucion = this.servicio.solucion;
  protected readonly residuo = this.servicio.residuo;
  protected readonly mensaje = this.servicio.mensaje;
  protected readonly matrizL = this.servicio.matrizL;
  protected readonly matrizU = this.servicio.matrizU;
  protected readonly vectorY = this.servicio.vectorY;

  /** ¿Hay cálculo para mostrar? Incluye fallos de pivote nulo en columna 1. */
  protected readonly hayCalculo = computed(
    () =>
      this.filas().length > 0 ||
      (this.matrizL() !== undefined && this.matrizU() !== undefined),
  );

  /**
   * La respuesta que muestra el shell, armada desde los signals del
   * servicio.
   */
  protected readonly respuesta = computed<RespuestaCalculadora | null>(() => {
    const filas = this.filas();
    const mensaje = this.mensaje();

    if (filas.length === 0) {
      return mensaje ? { exito: false, conclusion: mensaje } : null;
    }

    const solucion = this.solucion();

    if (!solucion) {
      return {
        exito: false,
        conclusion:
          mensaje ??
          'No se pudo completar la descomposición con los datos ingresados.',
      };
    }

    const residuo = this.residuo();

    return {
      exito: true,
      solucion: formatearSolucion(solucion),
      conteo: filas.length,
      etiquetaConteo: 'Pasos',
      error: `‖Ax − b‖∞ = ${formatearResiduo(residuo)}`,
      conclusion:
        `Factorización LU (Doolittle): ${filas.length} pasos para resolver ` +
        `un sistema de ${solucion.length} ecuaciones. La solución es ` +
        `${formatearSolucion(solucion)} y el residuo ‖Ax − b‖∞ quedó en ` +
        `${formatearResiduo(residuo)}. Como el método es directo, no hay ` +
        'convergencia: el número de pasos es fijo y se conoce de antemano. ' +
        'La descomposición queda guardada, así que este mismo sistema se ' +
        'puede resolver contra cualquier otro lado derecho sin triangularizar ' +
        'otra vez.',
    };
  });

  /** Simulación paso a paso (Doolittle) para el sistema ingresado. */
  protected readonly simulacion = computed<SimulacionLu | null>(() => {
    if (!this.hayCalculo()) return null;
    const { A, b } = this.sistema();
    return simularLu({
      id: 'lu-calculadora',
      variante: 'doolittle',
      etiqueta: 'Calculadora',
      titulo: 'Factorización LU (Doolittle)',
      descripcion: '',
      A,
      b,
    });
  });

  protected readonly totalPasos = computed(() => {
    const sim = this.simulacion();
    return sim ? Math.max(0, sim.pasos.length - 1) : 0;
  });

  protected readonly pasoActual = computed(() =>
    Math.min(this.paso(), this.totalPasos()),
  );

  protected readonly actual = computed<PasoDemoLu | undefined>(() => {
    const sim = this.simulacion();
    if (!sim) return undefined;
    return sim.pasos[this.pasoActual()] ?? sim.pasos[0];
  });

  protected readonly ultimoPaso = computed<PasoDemoLu | undefined>(() => {
    const sim = this.simulacion();
    return sim ? sim.pasos[sim.pasos.length - 1] : undefined;
  });

  protected readonly terminado = computed(
    () => this.pasoActual() >= this.totalPasos(),
  );

  protected readonly historial = computed<readonly FilaHistorialLu[]>(() => {
    const sim = this.simulacion();
    if (!sim) return [];
    return sim.pasos
      .slice(1, this.pasoActual() + 1)
      .flatMap((p) => (p.historial ? [p.historial] : []));
  });

  protected readonly dimension = computed(() => this.sistema().A.length);

  protected readonly residuoTexto = computed(() =>
    this.solucion() ? formatearResiduo(this.residuo()) : 'No resuelto',
  );

  protected readonly sistemaPlanteadoTex = computed(() => {
    const sim = this.simulacion();
    if (!sim) return '';
    const n = this.dimension();
    return n > 6
      ? String.raw`A\mathbf{x} = \mathbf{b} \quad (A \in \mathbb{R}^{${n}\times ${n}},\; \mathbf{b} \in \mathbb{R}^{${n}})`
      : sim.sistemaTex;
  });

  protected readonly factoresMatrices = computed<readonly MatrizPresentada[]>(() => {
    const L = this.matrizL();
    const U = this.matrizU();
    if (!L || !U) return [];
    const resuelto = this.solucion() !== undefined;
    return [
      {
        titulo: resuelto ? 'L (triangular inferior)' : 'L (parcial)',
        valores: L,
      },
      {
        titulo: resuelto ? 'U (triangular superior)' : 'U (parcial)',
        valores: U,
        operador: '·',
      },
    ];
  });

  protected readonly vectorYTex = computed(() => {
    const y = this.vectorY();
    if (!y || y.length === 0) return '';
    return String.raw`\mathbf{y} = \begin{bmatrix} ${y.map((v) => formatearNumero(v)).join(' & ')} \end{bmatrix}^{\top}`;
  });

  protected readonly solucionTex = computed(() => {
    const sol = this.solucion();
    if (!sol || sol.length === 0) return '';
    return String.raw`\mathbf{x} = \begin{bmatrix} ${sol.map((v) => formatearNumero(v)).join(' & ')} \end{bmatrix}^{\top}`;
  });

  protected anterior(): void {
    this.paso.set(Math.max(0, this.pasoActual() - 1));
  }

  protected siguiente(): void {
    this.paso.set(Math.min(this.totalPasos(), this.pasoActual() + 1));
  }

  protected verTodo(): void {
    this.paso.set(this.totalPasos());
  }

  protected reiniciarPaso(): void {
    this.paso.set(0);
  }

  /** El alumno apretó Calcular. */
  protected alCalcular(escrito: Record<string, string>): void {
    this.servicio.calcular(
      escrito['matriz'] ?? '',
      escrito['ladoDerecho'] ?? '',
    );
    this.paso.set(0);
  }

  /** El alumno apretó Limpiar: se borra el cálculo. */
  protected alLimpiar(): void {
    this.servicio.reiniciar();
    this.valores.set({});
    this.paso.set(0);
  }
}
