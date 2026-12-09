import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { GaussService } from '../gauss.service';
import { CAMPOS_CALCULADORA } from '../gauss.config';
import { formatearResiduo, formatearSolucion } from '../gauss.algoritmo';
import { CalculadoraShell } from '../../../../../../shared/domain/calculadora-shell/calculadora-shell';
import {
  GrupoMatrices,
  type MatrizPresentada,
} from '../../../../../../shared/domain/matriz-vista/grupo-matrices';
import { MatrizVista } from '../../../../../../shared/domain/matriz-vista/matriz-vista';
import { TOLERANCIA } from '../../../../../../shared/domain/numerico/matriz';
import { MathFormula } from '../../../../../../shared/math/math';
import { MathTexto } from '../../../../../../shared/math/math-texto';
import type { RespuestaCalculadora } from '../../../../../../shared/models/metodo.model';
import {
  generarInstantaneasGauss,
  texNumero,
  type InstantaneaGauss,
} from './gauss-demo';

/**
 * PESTAÑA DE CALCULADORA de la eliminación gaussiana con pivoteo parcial.
 *
 * Conecta `CalculadoraShell` con `GaussService` para conservar el último
 * cálculo al cambiar de pestaña y reconstruye la secuencia matricial
 * paso a paso con `generarInstantaneasGauss` en KaTeX.
 */
@Component({
  selector: 'app-gauss-calculadora',
  standalone: true,
  imports: [
    CalculadoraShell,
    GrupoMatrices,
    MatrizVista,
    MathFormula,
    MathTexto,
  ],
  templateUrl: './gauss-calculadora.html',
  styleUrl: './gauss-calculadora.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GaussCalculadora {
  private readonly servicio = inject(GaussService);

  /** Los campos del formulario: los define `gauss.config.ts`. */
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

  /** ¿Hay cálculo válido para mostrar? Incluye sistemas singulares desde la columna 1. */
  protected readonly hayCalculo = computed(
    () => this.filas().length > 0 || (this.mensaje()?.includes('singular') ?? false),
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
          'No se pudo completar la eliminación con los datos ingresados.',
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
        `Eliminación gaussiana con pivoteo parcial: ${filas.length} pasos ` +
        `para resolver un sistema de ${solucion.length} ecuaciones. ` +
        `La solución es ${formatearSolucion(solucion)} y el residuo ` +
        `‖Ax − b‖∞ quedó en ${formatearResiduo(residuo)}. ` +
        'Como el método es directo, no hay convergencia: el número de ' +
        'pasos es fijo y se conoce de antemano.',
    };
  });

  /** Secuencia completa de instantáneas matriciales del cálculo actual. */
  protected readonly instantaneas = computed<readonly InstantaneaGauss[]>(() =>
    this.hayCalculo() ? generarInstantaneasGauss(this.sistema()) : [],
  );

  protected readonly totalPasos = computed(() =>
    Math.max(0, this.instantaneas().length - 1),
  );

  protected readonly pasoActual = computed(() =>
    Math.min(this.paso(), this.totalPasos()),
  );

  protected readonly actual = computed<InstantaneaGauss | undefined>(() => {
    const lista = this.instantaneas();
    return lista[this.pasoActual()] ?? lista[0];
  });

  protected readonly ultimaInstantanea = computed<InstantaneaGauss | undefined>(() => {
    const lista = this.instantaneas();
    return lista[lista.length - 1];
  });

  protected readonly terminado = computed(
    () => this.pasoActual() >= this.totalPasos(),
  );

  protected readonly historial = computed<readonly InstantaneaGauss[]>(() =>
    this.instantaneas().slice(1, this.pasoActual() + 1),
  );

  protected readonly dimension = computed(() => this.sistema().A.length);

  protected readonly intercambiosTotales = computed(
    () => this.ultimaInstantanea()?.intercambios ?? 0,
  );

  protected readonly residuoTexto = computed(() =>
    this.solucion() ? formatearResiduo(this.residuo()) : 'No resuelto',
  );

  protected readonly sistemaPlanteadoTex = computed(() => {
    const { A, b } = this.sistema();
    const n = A.length;
    if (n === 0) return String.raw`\text{Sistema vacío}`;
    if (n > 6) {
      return String.raw`A\mathbf{x} = \mathbf{b} \quad (A \in \mathbb{R}^{${n}\times ${n}},\; \mathbf{b} \in \mathbb{R}^{${n}})`;
    }
    const ecuaciones = A.map((fila, i) => {
      const terminos: string[] = [];
      for (let j = 0; j < fila.length; j++) {
        const coef = fila[j];
        if (Math.abs(coef) < TOLERANCIA) continue;
        const absCoef = Math.abs(coef);
        const factor =
          Math.abs(absCoef - 1) < TOLERANCIA ? '' : `${texNumero(absCoef)}\\,`;
        if (terminos.length === 0) {
          const signo = coef < 0 ? '-' : '';
          terminos.push(`${signo}${factor}x_${j + 1}`);
        } else {
          const signo = coef > 0 ? ' + ' : ' - ';
          terminos.push(`${signo}${factor}x_${j + 1}`);
        }
      }
      const lhs = terminos.length > 0 ? terminos.join('') : '0';
      return `${lhs} = ${texNumero(b[i] ?? 0)}`;
    });
    return String.raw`\begin{cases}${ecuaciones.join(String.raw` \\ `)}\end{cases}`;
  });

  protected readonly solucionTex = computed(() => {
    const sol = this.solucion();
    if (!sol || sol.length === 0) return '';
    return String.raw`\mathbf{x} = \begin{bmatrix} ${sol.map((v) => texNumero(v)).join(' & ')} \end{bmatrix}^{\top}`;
  });

  protected readonly matricesConSolucion = computed<readonly MatrizPresentada[]>(() => {
    const inst = this.actual();
    if (!inst) return [];
    const matrices: MatrizPresentada[] = [
      {
        titulo: 'Sistema aumentado [A | b]',
        valores: inst.matriz,
        aumentada: true,
        fila: inst.filaActiva,
        columna: inst.columnaActiva,
      },
    ];
    if (inst.solucionParcial) {
      matrices.push({
        titulo: 'Vector solución x',
        valores: inst.solucionParcial,
        fila: inst.filaVectorActiva,
        operador: '⇒',
      });
    }
    return matrices;
  });

  protected pivoteFactorTexDe(inst: InstantaneaGauss): string {
    if (inst.pivote === undefined && inst.factor === undefined) {
      return String.raw`\text{—}`;
    }
    if (inst.pivote !== undefined && inst.factor !== undefined) {
      return String.raw`a_{kk} = ${texNumero(inst.pivote)},\; m = ${texNumero(inst.factor)}`;
    }
    if (inst.pivote !== undefined) {
      return inst.etapa === 'Sustitución'
        ? String.raw`u_{ii} = ${texNumero(inst.pivote)}`
        : String.raw`a_{kk} = ${texNumero(inst.pivote)}`;
    }
    return String.raw`m = ${texNumero(inst.factor!)}`;
  }

  protected residuoDePaso(inst: InstantaneaGauss): string {
    if (inst.residuo !== undefined) {
      return formatearResiduo(inst.residuo);
    }
    return inst.esSingular ? 'No resuelto' : 'Pendiente';
  }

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
