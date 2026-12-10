import { ChangeDetectionStrategy, Component, computed, input, signal } from '@angular/core';
import { MathFormula } from '../../../../shared/math/math';
import { MathTexto } from '../../../../shared/math/math-texto';
import type { EjemploModulo3, Punto } from '../../modelos/modulo3.model';
import {
  baseLagrange,
  lagrange,
  polinomioLagrange,
  type ResultadoLagrange,
} from '../../tipos/interpolacion/lagrange/lagrange.algoritmo';
import {
  VIEW_M3,
  baseLagrangeNumericaTex,
  baseLagrangeTex,
  curvaFuncionPath,
  escalaDatosSvg,
  fmtM3,
  polinomioATex,
  texNumM3,
} from '../datos-svg-escala';

export interface FilaTablaEjemploLagrange {
  readonly i: number;
  readonly xi: number;
  readonly yi: number;
  readonly li: number;
  readonly aporte: number;
  readonly calculado: boolean;
  readonly activo: boolean;
}

function sumaParcial(puntos: readonly Punto[], cantidad: number, x: number): number {
  let suma = 0;
  for (let m = 0; m < cantidad; m++) {
    suma += puntos[m].y * baseLagrange(puntos, m, x);
  }
  return suma;
}

/**
 * Tarjeta interactiva paso a paso para ejemplos resueltos de interpolación
 * de Lagrange con fórmulas en KaTeX y gráfica SVG pura.
 */
@Component({
  selector: 'app-ejemplo-lagrange',
  standalone: true,
  imports: [MathFormula, MathTexto],
  templateUrl: './ejemplo-lagrange.html',
  styleUrl: './ejemplo-lagrange.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EjemploLagrange {
  readonly ejemplo = input.required<EjemploModulo3>();
  readonly indice = input(0);
  readonly total = input(4);

  readonly vista = VIEW_M3;
  readonly paso = signal(0);
  readonly mostrarAporte = signal(true);

  readonly esCasuistica = computed(() => this.ejemplo().tipo === 'casuistica');
  readonly baseId = computed(() => `lagrange-ej-${this.ejemplo().id}-${this.indice()}`);
  readonly clipId = computed(() => `${this.baseId()}-clip`);

  readonly puntos = computed<readonly Punto[]>(() => this.ejemplo().calculo.puntos);
  readonly evaluarEn = computed<number | undefined>(() => this.ejemplo().calculo.evaluarEn);
  readonly tieneEvaluacion = computed(() => {
    const xEval = this.evaluarEn();
    return xEval !== undefined && Number.isFinite(xEval);
  });

  readonly gradoMaximo = computed(() => Math.max(0, this.puntos().length - 1));
  readonly totalPasos = computed(() => this.puntos().length);
  readonly terminado = computed(() => this.paso() >= this.totalPasos());

  readonly resultado = computed<ResultadoLagrange>(() =>
    lagrange({
      puntos: this.puntos(),
      evaluarEn: this.evaluarEn(),
    }),
  );

  readonly polinomioFn = computed(() => polinomioLagrange(this.puntos()));
  readonly polinomioTex = computed(() => polinomioATex(this.resultado().coeficientes));

  readonly dominio = computed(() => {
    const pts = this.puntos();
    const xs = pts.map((p) => p.x);
    const xEval = this.evaluarEn();
    const minDatos = Math.min(...xs, ...(xEval !== undefined && Number.isFinite(xEval) ? [xEval] : []));
    const maxDatos = Math.max(...xs, ...(xEval !== undefined && Number.isFinite(xEval) ? [xEval] : []));
    const span = Math.max(maxDatos - minDatos, 1);
    const margen = span * 0.08;
    return {
      minDatos,
      maxDatos,
      xMin: minDatos - margen,
      xMax: maxDatos + margen,
    };
  });

  readonly escala = computed(() => {
    const pts = this.puntos();
    const { minDatos, maxDatos, xMin, xMax } = this.dominio();
    const pFn = this.polinomioFn();
    const valoresY: number[] = pts.map((p) => p.y);

    const valEval = this.resultado().valor;
    if (valEval !== undefined && Number.isFinite(valEval)) {
      valoresY.push(valEval);
    }

    const muestras = 70;
    for (let k = 0; k <= muestras; k++) {
      const x = minDatos + ((maxDatos - minDatos) * k) / muestras;
      const yp = pFn(x);
      if (Number.isFinite(yp)) valoresY.push(yp);
    }

    return escalaDatosSvg(xMin, xMax, valoresY, this.vista);
  });

  readonly ejeCeroX = computed<number | null>(() => {
    const esc = this.escala();
    return esc.xmin <= 0 && esc.xmax >= 0 ? Number(esc.px(0).toFixed(2)) : null;
  });

  readonly ejeCeroY = computed<number | null>(() => {
    const esc = this.escala();
    return esc.ymin <= 0 && esc.ymax >= 0 ? Number(esc.py(0).toFixed(2)) : null;
  });

  readonly curvaPolinomioPath = computed(() => {
    const { xMin, xMax } = this.dominio();
    return curvaFuncionPath(this.polinomioFn(), xMin, xMax, this.escala(), 200);
  });

  readonly curvaParcialPath = computed(() => {
    const k = this.paso();
    if (k < 1 || k >= this.totalPasos()) return '';
    const pts = this.puntos();
    const { xMin, xMax } = this.dominio();
    return curvaFuncionPath((x) => sumaParcial(pts, k, x), xMin, xMax, this.escala(), 200);
  });

  readonly curvaAportePath = computed(() => {
    const k = this.paso();
    if (k < 1 || !this.mostrarAporte()) return '';
    const idx = k - 1;
    const pts = this.puntos();
    const { xMin, xMax } = this.dominio();
    const yi = pts[idx].y;
    return curvaFuncionPath((x) => yi * baseLagrange(pts, idx, x), xMin, xMax, this.escala(), 200);
  });

  readonly nodosSvg = computed(() => {
    const esc = this.escala();
    const k = this.paso();
    return this.puntos().map((p, idx) => ({
      i: idx,
      x: p.x,
      y: p.y,
      cx: Number(esc.px(p.x).toFixed(2)),
      cy: Number(esc.py(p.y).toFixed(2)),
      sumado: idx < k,
      activo: idx === k - 1,
    }));
  });

  readonly evalSvg = computed(() => {
    const xEval = this.evaluarEn();
    const val = this.resultado().valor;
    if (xEval === undefined || !Number.isFinite(xEval) || val === undefined || !Number.isFinite(val)) {
      return null;
    }
    const esc = this.escala();
    const k = this.paso();
    const parcial = k >= 1 && k < this.totalPasos() ? sumaParcial(this.puntos(), k, xEval) : null;
    return {
      x: xEval,
      y: val,
      cx: Number(esc.px(xEval).toFixed(2)),
      cy: Number(esc.py(val).toFixed(2)),
      parcialY: parcial,
      parcialCy:
        parcial !== null && Number.isFinite(parcial) ? Number(esc.py(parcial).toFixed(2)) : null,
    };
  });

  readonly filasTabla = computed<readonly FilaTablaEjemploLagrange[]>(() => {
    const k = this.paso();
    const filas = this.resultado().filas;
    return this.puntos().map((p, idx) => ({
      i: idx,
      xi: p.x,
      yi: p.y,
      li: filas[idx]?.li ?? Number.NaN,
      aporte: filas[idx]?.aporte ?? Number.NaN,
      calculado: idx < k,
      activo: idx === k - 1,
    }));
  });

  readonly filaActiva = computed<FilaTablaEjemploLagrange | null>(() => {
    const k = this.paso();
    if (k < 1) return null;
    return this.filasTabla()[k - 1] ?? null;
  });

  readonly sumaAcumulada = computed<number | undefined>(() => {
    const k = this.paso();
    if (k < 1 || !this.tieneEvaluacion()) return undefined;
    return this.filasTabla()
      .slice(0, k)
      .reduce((acc, f) => acc + (Number.isFinite(f.aporte) ? f.aporte : 0), 0);
  });

  readonly puntosListaTex = computed(() => {
    const pares = this.puntos().map(
      (p, idx) => `(${texNumM3(p.x, 4)},\\,${texNumM3(p.y, 4)})_${idx}`,
    );
    return String.raw`\text{Nodos: } ${pares.join(',\\; ')}`;
  });

  readonly baseSimbolicaTex = computed(() => {
    const k = this.paso();
    if (k < 1) return '';
    return baseLagrangeTex(this.puntos(), k - 1);
  });

  readonly baseNumericaTex = computed(() => {
    const k = this.paso();
    const activa = this.filaActiva();
    const xEval = this.evaluarEn();
    if (k < 1 || !activa || xEval === undefined || !Number.isFinite(xEval)) return '';
    return baseLagrangeNumericaTex(this.puntos(), k - 1, xEval, activa.li);
  });

  readonly aporteTex = computed(() => {
    const activa = this.filaActiva();
    const xEval = this.evaluarEn();
    if (!activa) return '';
    if (xEval === undefined || !Number.isFinite(xEval)) {
      return String.raw`y_{${activa.i}}\,L_{${activa.i}}(x) = ${texNumM3(activa.yi, 4)}\,L_{${activa.i}}(x)`;
    }
    const xStr = texNumM3(xEval, 4);
    return String.raw`y_{${activa.i}}\,L_{${activa.i}}(${xStr}) = ${texNumM3(activa.yi, 4)} \cdot \left(${texNumM3(activa.li, 5)}\right) = ${texNumM3(activa.aporte, 5)}`;
  });

  readonly acumuladoTex = computed(() => {
    const k = this.paso();
    const suma = this.sumaAcumulada();
    const xEval = this.evaluarEn();
    if (k < 1 || suma === undefined || xEval === undefined || !Number.isFinite(xEval)) return '';
    const xStr = texNumM3(xEval, 4);
    const prefijo = k === this.totalPasos() ? `P(${xStr})` : `S_{${k}}(${xStr})`;
    return String.raw`${prefijo} = \sum_{m=0}^{${k - 1}} y_m\,L_m(${xStr}) = ${texNumM3(suma, 5)}`;
  });

  readonly mensaje = computed(() => {
    const k = this.paso();
    const total = this.totalPasos();
    const xEval = this.evaluarEn();
    const tieneX = xEval !== undefined && Number.isFinite(xEval);

    if (k === 0) {
      return tieneX
        ? `Planteamiento inicial con $${total}$ nodos (grado $\\le ${this.gradoMaximo()}$) para estimar en $x^* = ${texNumM3(xEval, 4)}$. Pulsa «Siguiente paso» para construir cada base.`
        : `Planteamiento inicial con $${total}$ nodos para construir el polinomio de grado $\\le ${this.gradoMaximo()}$.`;
    }

    const activa = this.filaActiva()!;
    if (!tieneX) {
      return k < total
        ? `Se construyó la base simbólica $L_{${activa.i}}(x)$ asociada al nodo $x_{${activa.i}} = ${texNumM3(activa.xi, 4)}$.`
        : `Polinomio completo construido con $${total}$ bases cardinales (error en nodos $${texNumM3(this.resultado().errorEnNodos, 2)}$).`;
    }

    const suma = this.sumaAcumulada() ?? 0;
    const xStr = texNumM3(xEval, 4);
    if (k < total) {
      return `Nodo $i = ${activa.i}$ ($x_{${activa.i}} = ${texNumM3(activa.xi, 4)}$): $L_{${activa.i}}(${xStr}) = ${texNumM3(activa.li, 5)}$ y su aporte es $${texNumM3(activa.aporte, 5)}$. Suma parcial $S_{${k}}(${xStr}) = ${texNumM3(suma, 5)}$.`;
    }

    return `Completado: $P(${xStr}) = ${texNumM3(suma, 5)}$ tras sumar los $${total}$ aportes. Error máximo en los nodos: $${texNumM3(this.resultado().errorEnNodos, 2)}$.`;
  });

  protected fmt(v: number | undefined, dec = 4): string {
    return fmtM3(v, dec);
  }

  protected cambiarMostrarAporte(event: Event): void {
    const target = event.target as HTMLInputElement | null;
    this.mostrarAporte.set(Boolean(target?.checked));
  }

  protected anterior(): void {
    this.paso.update((p) => Math.max(0, p - 1));
  }

  protected siguiente(): void {
    this.paso.update((p) => Math.min(this.totalPasos(), p + 1));
  }

  protected verTodo(): void {
    this.paso.set(this.totalPasos());
  }

  protected reiniciar(): void {
    this.paso.set(0);
  }
}
