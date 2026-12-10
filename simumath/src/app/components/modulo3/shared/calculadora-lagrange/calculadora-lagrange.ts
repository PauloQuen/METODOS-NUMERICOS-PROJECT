import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  input,
  model,
  output,
  signal,
  untracked,
} from '@angular/core';
import { MathFormula } from '../../../../shared/math/math';
import { MathTexto } from '../../../../shared/math/math-texto';
import type {
  CampoCalculadoraM3,
  DatosModulo3,
  Punto,
  RespuestaCalculadoraM3,
} from '../../modelos/modulo3.model';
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
import { PanelCalculadoraDatos } from '../panel-calculadora-datos/panel-calculadora-datos';
import { rangoParaPuntos } from '../puntos';

const TAMANO_PAGINA = 50;
const MAX_NODOS_SVG = 80;

/** Estado compatible con los servicios de Lagrange (clásico y nuevo). */
export interface LagrangeEstado {
  datos: DatosModulo3;
  filas: Record<string, number | string>[];
  valor?: number;
  evaluadoEn?: number;
  polinomio?: string;
  coeficientes?: number[];
  respuesta: RespuestaCalculadoraM3;
}

interface NodoSvg {
  indice: number;
  x: number;
  y: number;
  cx: number;
  cy: number;
  activo: boolean;
}

interface MarcaSvg {
  valor: number;
  pos: number;
  texto: string;
}

@Component({
  selector: 'app-calculadora-lagrange-vista',
  standalone: true,
  imports: [PanelCalculadoraDatos, MathFormula, MathTexto],
  templateUrl: './calculadora-lagrange.html',
  styleUrl: './calculadora-lagrange.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CalculadoraLagrangeVista {
  readonly campos = input.required<CampoCalculadoraM3[]>();
  readonly valores = model<Record<string, string>>({});
  readonly estado = input<LagrangeEstado | null>(null);
  readonly titulo = input('Calculadora de Interpolación de Lagrange');
  readonly intro = input(
    'Escribí los puntos de la tabla (dos o más) y el valor de x donde querés estimar. ' +
      'El formato de cada punto es x, y, separados por ; o saltos de línea ' +
      '(por ejemplo: 1, 0; 2, 0.6931; 3, 1.0986).',
  );
  readonly metodo = input('Interpolación de Lagrange');

  readonly calcular = output<Record<string, string>>();
  readonly limpiar = output<void>();

  protected readonly paso = signal(0);
  protected readonly mostrarAporte = signal(true);
  protected readonly pagina = signal(0);

  protected readonly vista = VIEW_M3;

  private readonly sincronizarConEstado = effect(() => {
    this.estado();
    untracked(() => {
      this.paso.set(0);
      this.pagina.set(0);
    });
  });

  protected readonly hayCalculo = computed(() => {
    const e = this.estado();
    return Boolean(e && e.filas.length > 0 && e.datos.puntos.length >= 2);
  });

  protected readonly puntos = computed<readonly Punto[]>(() => this.estado()?.datos.puntos ?? []);
  protected readonly grado = computed(() => Math.max(0, this.puntos().length - 1));
  protected readonly totalPasos = computed(() => this.puntos().length);

  protected readonly rangoXDatos = computed(() => {
    const pts = this.puntos();
    if (pts.length === 0) return { min: 0, max: 0 };
    const xs = pts.map((p) => p.x);
    return { min: Math.min(...xs), max: Math.max(...xs) };
  });

  protected readonly esExtrapolacion = computed(() => {
    const e = this.estado();
    const x = e?.evaluadoEn;
    if (x === undefined || !Number.isFinite(x) || this.puntos().length === 0) return false;
    const { min, max } = this.rangoXDatos();
    return x < min || x > max;
  });

  protected readonly avisoExtrapolacionTexto = computed(() => {
    const x = this.estado()?.evaluadoEn;
    if (x === undefined || !this.esExtrapolacion()) return '';
    const { min, max } = this.rangoXDatos();
    return (
      `Aviso de extrapolación: $x^* = ${texNumM3(x, 4)}$ está fuera del rango de los datos ` +
      `$[${texNumM3(min, 4)},\\; ${texNumM3(max, 4)}]$. El polinomio interpolante puede oscilar fuera de los nodos.`
    );
  });

  protected readonly polinomioTex = computed(() => {
    const e = this.estado();
    if (!e) return String.raw`P(x) = 0`;
    const coefs = e.coeficientes;
    if (coefs && coefs.length > 0 && coefs.every((c) => Number.isFinite(c))) {
      return polinomioATex(coefs);
    }
    const n = Math.max(0, this.puntos().length - 1);
    return String.raw`P(x) = \sum_{i=0}^{${n}} y_i \, L_i(x)`;
  });

  protected readonly evaluacionTex = computed(() => {
    const e = this.estado();
    if (!e || e.evaluadoEn === undefined || e.valor === undefined || !Number.isFinite(e.valor)) {
      return '';
    }
    return String.raw`P(${texNumM3(e.evaluadoEn, 4)}) \approx ${texNumM3(e.valor, 5)}`;
  });

  protected readonly evaluacionIndicador = computed(() => {
    const e = this.estado();
    if (!e || e.valor === undefined || !Number.isFinite(e.valor)) return '—';
    return fmtM3(e.valor, 4);
  });

  protected readonly errorMaxNodosTexto = computed(() => {
    const pts = this.puntos();
    if (pts.length < 2) return '—';
    const err = pts.reduce((mayor, p) => {
      const val = evaluarPolinomioLagrange(pts, p.x);
      return Number.isFinite(val) ? Math.max(mayor, Math.abs(val - p.y)) : mayor;
    }, 0);
    return err < 1e-9 ? '0 (exacto)' : fmtM3(err, 2);
  });

  /** Valores calculados de Lᵢ(x*) y yᵢ·Lᵢ(x*) para cada nodo i = 0..n-1. */
  protected readonly detallesBases = computed(() => {
    const e = this.estado();
    const pts = this.puntos();
    const xEval = e?.evaluadoEn;
    const tieneX = xEval !== undefined && Number.isFinite(xEval);
    let acum = 0;

    return pts.map((p, idx) => {
      const li = tieneX ? evaluarBaseLagrange(pts, idx, xEval as number) : NaN;
      const aporte = tieneX && Number.isFinite(li) ? p.y * li : NaN;
      if (Number.isFinite(aporte)) acum += aporte;
      return {
        indice: idx,
        x: p.x,
        y: p.y,
        li,
        aporte,
        sumaParcial: tieneX ? acum : NaN,
      };
    });
  });

  protected readonly detallePaso = computed(() => {
    const p = this.paso();
    if (p <= 0) return null;
    return this.detallesBases()[p - 1] ?? null;
  });

  protected readonly sumaLiTotalTexto = computed(() => {
    const e = this.estado();
    if (!e || e.evaluadoEn === undefined || !Number.isFinite(e.evaluadoEn)) return '—';
    const suma = this.detallesBases().reduce(
      (s, d) => (Number.isFinite(d.li) ? s + d.li : s),
      0,
    );
    return fmtM3(suma, 4);
  });

  protected readonly sumaAportesTotalTexto = computed(() => {
    const e = this.estado();
    if (!e || e.valor === undefined || !Number.isFinite(e.valor)) return '—';
    return fmtM3(e.valor, 4);
  });

  protected readonly grafica = computed(() => {
    const e = this.estado();
    const pts = this.puntos();
    if (!e || pts.length < 2) return null;

    const rango = rangoParaPuntos(pts, e.evaluadoEn);
    const ysDatos = pts.map((p) => p.y);
    const yDataMin = Math.min(...ysDatos);
    const yDataMax = Math.max(...ysDatos);
    const spanData = Math.max(1, yDataMax - yDataMin);
    const limBajo = yDataMin - 1.5 * spanData;
    const limAlto = yDataMax + 1.5 * spanData;

    const valoresY: number[] = [...ysDatos];
    if (e.valor !== undefined && Number.isFinite(e.valor)) {
      valoresY.push(e.valor);
    }

    const muestras = 60;
    for (let i = 0; i <= muestras; i++) {
      const x = rango.min + ((rango.max - rango.min) * i) / muestras;
      const y = evaluarPolinomioLagrange(pts, x);
      if (Number.isFinite(y) && y >= limBajo && y <= limAlto) {
        valoresY.push(y);
      }
    }

    const escala = escalaDatosSvg(rango.min, rango.max, valoresY, VIEW_M3);
    const fnPolinomio = (x: number) => evaluarPolinomioLagrange(pts, x);
    const pathPolinomio = curvaFuncionPath(fnPolinomio, escala.xmin, escala.xmax, escala, 180);

    const pActual = this.paso();
    const k = pActual - 1;
    const pathParcial =
      pActual >= 1 && pActual < pts.length
        ? curvaFuncionPath(
            (x) => evaluarSumaParcialLagrange(pts, k, x),
            escala.xmin,
            escala.xmax,
            escala,
            160,
          )
        : '';

    const pathAporte =
      pActual >= 1 && this.mostrarAporte() && k >= 0 && k < pts.length
        ? curvaFuncionPath(
            (x) => pts[k].y * evaluarBaseLagrange(pts, k, x),
            escala.xmin,
            escala.xmax,
            escala,
            160,
          )
        : '';

    const indicesNodos = muestrearIndices(pts.length, MAX_NODOS_SVG, pActual >= 1 ? k : -1);
    const nodos: NodoSvg[] = indicesNodos.map((idx) => {
      const pt = pts[idx];
      return {
        indice: idx,
        x: pt.x,
        y: pt.y,
        cx: escala.px(pt.x),
        cy: clamp(escala.py(pt.y), VIEW_M3.arriba - 6, VIEW_M3.abajo + 6),
        activo: pActual >= 1 && idx === k,
      };
    });

    const marcasX: MarcaSvg[] = escala.marcasX.map((v) => ({
      valor: v,
      pos: escala.px(v),
      texto: fmtM3(v, 2),
    }));

    const marcasY: MarcaSvg[] = escala.marcasY.map((v) => ({
      valor: v,
      pos: escala.py(v),
      texto: fmtM3(v, 2),
    }));

    const ejeYPos =
      escala.ymin <= 0 && escala.ymax >= 0
        ? clamp(escala.py(0), VIEW_M3.arriba, VIEW_M3.abajo)
        : VIEW_M3.abajo;
    const ejeXPos =
      escala.xmin <= 0 && escala.xmax >= 0
        ? clamp(escala.px(0), VIEW_M3.izq, VIEW_M3.der)
        : VIEW_M3.izq;

    let estimacion: {
      cx: number;
      cy: number;
      labelX: number;
      labelY: number;
      anchor: 'start' | 'end' | 'middle';
    } | null = null;

    if (e.evaluadoEn !== undefined && e.valor !== undefined && Number.isFinite(e.valor)) {
      const cx = escala.px(e.evaluadoEn);
      const cy = clamp(escala.py(e.valor), VIEW_M3.arriba, VIEW_M3.abajo);
      if (Number.isFinite(cx) && Number.isFinite(cy)) {
        const anchor: 'start' | 'end' | 'middle' =
          cx > VIEW_M3.der - 55 ? 'end' : cx < VIEW_M3.izq + 55 ? 'start' : 'middle';
        estimacion = {
          cx,
          cy,
          labelX: anchor === 'end' ? cx - 8 : anchor === 'start' ? cx + 8 : cx,
          labelY: cy < VIEW_M3.arriba + 22 ? cy + 16 : cy - 10,
          anchor,
        };
      }
    }

    return {
      pathPolinomio,
      pathParcial,
      pathAporte,
      nodos,
      esMuestreado: pts.length > MAX_NODOS_SVG,
      marcasX,
      marcasY,
      ejeYPos,
      ejeXPos,
      estimacion,
    };
  });

  protected readonly formulaPrincipalTex = computed(() => {
    const pActual = this.paso();
    const pts = this.puntos();
    if (pActual <= 0 || pts.length === 0) {
      return this.polinomioTex();
    }
    return baseLagrangeTex(pts, pActual - 1);
  });

  protected readonly formulasApoyoTex = computed<string[]>(() => {
    const e = this.estado();
    const pts = this.puntos();
    if (!e || pts.length === 0) return [];

    const pActual = this.paso();
    const xEval = e.evaluadoEn;
    const tieneX = xEval !== undefined && Number.isFinite(xEval);

    if (pActual <= 0) {
      const nMax = pts.length - 1;
      const lista = [String.raw`P(x) = \sum_{i=0}^{${nMax}} y_i \, L_i(x)`];
      if (tieneX && e.valor !== undefined && Number.isFinite(e.valor)) {
        const xTex = texNumM3(xEval, 4);
        lista.push(
          String.raw`P(${xTex}) = \sum_{i=0}^{${nMax}} y_i \, L_i(${xTex}) = ${texNumM3(e.valor, 5)}`,
        );
      }
      return lista;
    }

    const det = this.detallePaso();
    if (!det) return [];
    const k = det.indice;

    if (!tieneX || !Number.isFinite(det.li)) {
      return [
        String.raw`y_{${k}} \cdot L_{${k}}(x) = ${texNumM3(det.y, 4)} \cdot L_{${k}}(x)`,
        String.raw`S_{${k}}(x) = \sum_{m=0}^{${k}} y_m \, L_m(x)`,
      ];
    }

    const xTex = texNumM3(xEval, 4);
    const numBase = baseLagrangeNumericaTex(pts, k, xEval as number, det.li);
    const aporteLine =
      String.raw`y_{${k}} \cdot L_{${k}}(${xTex}) = ${texNumM3(det.y, 4)} \cdot (${texNumM3(det.li, 5)}) = ${texNumM3(det.aporte, 5)}` +
      String.raw` \quad\Longrightarrow\quad S_{${k}}(${xTex}) = ${texNumM3(det.sumaParcial, 5)}`;

    return [numBase, aporteLine];
  });

  protected readonly mensajePaso = computed(() => {
    const e = this.estado();
    const pts = this.puntos();
    if (!e || pts.length === 0) return '';

    const pActual = this.paso();
    const total = this.totalPasos();
    const xEval = e.evaluadoEn;

    if (pActual === 0) {
      return (
        `Polinomio interpolante $P(x)$ de grado $\\le ${this.grado()}$ construido con ${pts.length} nodos. ` +
        `Pulsá «Siguiente paso» para recorrer cada base $L_i(x)$ y su aporte al resultado.`
      );
    }

    const det = this.detallePaso();
    if (!det) return '';
    const k = det.indice;

    if (pActual < total) {
      return (
        `Paso ${pActual} de ${total}: la base $L_{${k}}(x)$ vale $1$ en $x_{${k}} = ${texNumM3(det.x, 4)}$ ` +
        `y $0$ en los otros ${pts.length - 1} nodos. Su aporte ponderado $y_{${k}} L_{${k}}(x)$ se suma a $S_{${k}}(x)$.`
      );
    }

    const cierreEval =
      xEval !== undefined && e.valor !== undefined && Number.isFinite(e.valor)
        ? ` y entrega $P(${texNumM3(xEval, 4)}) = ${texNumM3(e.valor, 4)}$`
        : '';
    return (
      `Construcción completa: las ${pts.length} bases ponderadas reproducen exactamente $P(x)$` +
      `${cierreEval}.`
    );
  });

  protected readonly totalPaginas = computed(() =>
    Math.max(1, Math.ceil(this.detallesBases().length / TAMANO_PAGINA)),
  );

  protected readonly filasPaginadas = computed(() => {
    const todas = this.detallesBases();
    if (todas.length <= TAMANO_PAGINA) return todas;
    const pag = Math.min(this.pagina(), this.totalPaginas() - 1);
    const inicio = pag * TAMANO_PAGINA;
    return todas.slice(inicio, inicio + TAMANO_PAGINA);
  });

  protected readonly rangoPaginaTexto = computed(() => {
    const total = this.detallesBases().length;
    const pag = Math.min(this.pagina(), this.totalPaginas() - 1);
    const inicio = pag * TAMANO_PAGINA + 1;
    const fin = Math.min(total, (pag + 1) * TAMANO_PAGINA);
    return `${inicio}–${fin} de ${total}`;
  });

  protected alCalcular(escrito: Record<string, string>): void {
    this.paso.set(0);
    this.pagina.set(0);
    this.calcular.emit(escrito);
  }

  protected alLimpiar(): void {
    this.paso.set(0);
    this.pagina.set(0);
    this.limpiar.emit();
  }

  protected alCambiarPaso(nuevo: number): void {
    const acotado = Math.max(0, Math.min(this.totalPasos(), nuevo));
    this.paso.set(acotado);
    this.pagina.set(acotado >= 1 ? Math.floor((acotado - 1) / TAMANO_PAGINA) : 0);
  }

  protected alDeslizarPaso(evento: Event): void {
    const valor = Number((evento.target as HTMLInputElement).value);
    if (Number.isFinite(valor)) this.alCambiarPaso(valor);
  }

  protected alAlternarAporte(evento: Event): void {
    this.mostrarAporte.set((evento.target as HTMLInputElement).checked);
  }

  protected cambiarPagina(delta: number): void {
    const maxPag = this.totalPaginas() - 1;
    this.pagina.update((p) => Math.max(0, Math.min(maxPag, p + delta)));
  }

  protected fmt = fmtM3;
  protected texNum = texNumM3;
}

function evaluarBaseLagrange(puntos: readonly Punto[], i: number, x: number): number {
  const xi = puntos[i]?.x;
  if (!Number.isFinite(xi) || !Number.isFinite(x)) return NaN;
  let base = 1;
  for (let j = 0; j < puntos.length; j++) {
    if (j === i) continue;
    const denom = xi - puntos[j].x;
    if (denom === 0) return NaN;
    base *= (x - puntos[j].x) / denom;
  }
  return base;
}

function evaluarPolinomioLagrange(puntos: readonly Punto[], x: number): number {
  let suma = 0;
  for (let i = 0; i < puntos.length; i++) {
    suma += puntos[i].y * evaluarBaseLagrange(puntos, i, x);
  }
  return suma;
}

function evaluarSumaParcialLagrange(puntos: readonly Punto[], hasta: number, x: number): number {
  let suma = 0;
  const limite = Math.min(hasta, puntos.length - 1);
  for (let i = 0; i <= limite; i++) {
    suma += puntos[i].y * evaluarBaseLagrange(puntos, i, x);
  }
  return suma;
}

function muestrearIndices(total: number, maxMuestras: number, indiceActivo: number): number[] {
  if (total <= maxMuestras) {
    return Array.from({ length: total }, (_, i) => i);
  }
  const set = new Set<number>([0, total - 1]);
  if (indiceActivo >= 0 && indiceActivo < total) set.add(indiceActivo);
  const paso = (total - 1) / (maxMuestras - 1);
  for (let i = 0; i < maxMuestras; i++) {
    set.add(Math.round(i * paso));
  }
  return Array.from(set).sort((a, b) => a - b);
}

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.max(min, Math.min(max, v));
}
