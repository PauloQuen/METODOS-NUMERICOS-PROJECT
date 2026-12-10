import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { MathFormula } from '../../../../../../shared/math/math';
import { MathTexto } from '../../../../../../shared/math/math-texto';
import type { Punto } from '../../../../modelos/modulo3.model';
import {
  VIEW_M3,
  curvaFuncionPath,
  escalaDatosSvg,
  fmtM3,
  rectaATex,
  texNumM3,
} from '../../../../shared/datos-svg-escala';
import { PanelCalculadoraDatos } from '../../../../shared/panel-calculadora-datos/panel-calculadora-datos';
import { rangoParaPuntos } from '../../../../shared/puntos';
import { CAMPOS_CALCULADORA_MINIMOS_CUADRADOS } from '../minimos-cuadrados.config';
import { MinimosCuadradosService } from '../minimos-cuadrados.service';

const TAMANO_PAGINA = 50;
const MAX_PUNTOS_SVG = 80;
const MAX_CUADRADOS_SVG = 40;
const MAX_BARRAS_RESIDUO = 50;
const UMBRAL_MUESTREO_RESIDUOS = 60;

interface ObservacionDetalle {
  indice: number;
  numero: number;
  x: number;
  y: number;
  x2: number;
  xy: number;
  yhat: number;
  residuo: number;
  residuo2: number;
}

interface MarcaSvg {
  valor: number;
  pos: number;
  texto: string;
}

interface PuntoScatterSvg {
  indice: number;
  cx: number;
  cy: number;
  cyHat: number;
  activo: boolean;
}

interface CuadradoSvg {
  indice: number;
  x: number;
  y: number;
  lado: number;
  activo: boolean;
}

interface BarraResiduoSvg {
  indice: number;
  numero: number;
  x: number;
  y: number;
  width: number;
  height: number;
  positivo: boolean;
  activo: boolean;
  labelX: number;
}

/**
 * Pestaña de calculadora de Mínimos Cuadrados.
 *
 * Preserva el cálculo en `MinimosCuadradosService` entre pestañas y
 * presenta el resumen del ajuste lineal, la gráfica SVG de dispersión y
 * residuos, el diagrama de residuos por observación y el desarrollo en KaTeX.
 */
@Component({
  selector: 'app-minimos-cuadrados-calculadora',
  standalone: true,
  imports: [PanelCalculadoraDatos, MathFormula, MathTexto],
  templateUrl: './minimos-cuadrados-calculadora.html',
  styleUrl: './minimos-cuadrados-calculadora.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MinimosCuadradosCalculadora {
  private readonly servicio = inject(MinimosCuadradosService);

  readonly campos = CAMPOS_CALCULADORA_MINIMOS_CUADRADOS;

  protected readonly estado = this.servicio.resultado;
  protected readonly valores = signal<Record<string, string>>({});
  protected readonly paso = signal(0);
  protected readonly mostrarCuadrados = signal(false);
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
  protected readonly totalObservaciones = computed(() => this.puntos().length);
  protected readonly totalPasos = computed(() =>
    this.puntos().length > 0 ? this.puntos().length + 1 : 0,
  );
  protected readonly esPasoFinal = computed(
    () => this.totalPasos() > 0 && this.paso() === this.totalPasos(),
  );
  protected readonly esEtapaEcuaciones = computed(
    () => this.paso() === 0 || this.esPasoFinal(),
  );

  protected readonly rangoXDatos = computed(() => {
    const pts = this.puntos();
    if (pts.length === 0) return { min: 0, max: 0 };
    const xs = pts.map((p) => p.x);
    return { min: Math.min(...xs), max: Math.max(...xs) };
  });

  protected readonly esExtrapolacion = computed(() => {
    const x = this.estado()?.evaluadoEn;
    if (x === undefined || !Number.isFinite(x) || this.puntos().length === 0) return false;
    const { min, max } = this.rangoXDatos();
    return x < min || x > max;
  });

  protected readonly avisoExtrapolacionTexto = computed(() => {
    const x = this.estado()?.evaluadoEn;
    if (x === undefined || !this.esExtrapolacion()) return '';
    const { min, max } = this.rangoXDatos();
    return (
      `Aviso de extrapolación: $x^* = ${texNumM3(x, 4)}$ queda fuera del rango de los datos ` +
      `$[${texNumM3(min, 4)},\\; ${texNumM3(max, 4)}]$. La tendencia lineal podría no mantenerse fuera del intervalo medido.`
    );
  });

  protected readonly rectaTex = computed(() => {
    const e = this.estado();
    if (!e) return String.raw`\hat{y} = 0`;
    return rectaATex(e.a0, e.a1);
  });

  protected readonly prediccionTex = computed(() => {
    const e = this.estado();
    if (!e || e.evaluadoEn === undefined || e.prediccion === undefined || !Number.isFinite(e.prediccion)) {
      return '';
    }
    return String.raw`\hat{y}(${texNumM3(e.evaluadoEn, 4)}) = ${texNumM3(e.prediccion, 4)}`;
  });

  protected readonly observaciones = computed<ObservacionDetalle[]>(() => {
    const e = this.estado();
    const pts = this.puntos();
    if (!e || pts.length < 2) return [];

    return pts.map((p, idx) => {
      const yhat = e.a0 + e.a1 * p.x;
      const residuo = p.y - yhat;
      return {
        indice: idx,
        numero: idx + 1,
        x: p.x,
        y: p.y,
        x2: p.x * p.x,
        xy: p.x * p.y,
        yhat,
        residuo,
        residuo2: residuo * residuo,
      };
    });
  });

  protected readonly sumatorias = computed(() => {
    const obs = this.observaciones();
    const n = obs.length;
    const sumX = obs.reduce((s, o) => s + o.x, 0);
    const sumY = obs.reduce((s, o) => s + o.y, 0);
    const sumX2 = obs.reduce((s, o) => s + o.x2, 0);
    const sumXY = obs.reduce((s, o) => s + o.xy, 0);
    const sse = obs.reduce((s, o) => s + o.residuo2, 0);
    return {
      n,
      sumX,
      sumY,
      sumX2,
      sumXY,
      mediaX: n > 0 ? sumX / n : 0,
      mediaY: n > 0 ? sumY / n : 0,
      sse,
    };
  });

  protected readonly observacionActiva = computed(() => {
    const p = this.paso();
    const obs = this.observaciones();
    if (p < 1 || p > obs.length) return null;
    return obs[p - 1] ?? null;
  });

  protected readonly errorEstandarTexto = computed(() => {
    const e = this.estado();
    if (!e) return '—';
    return this.totalObservaciones() > 2 ? fmtM3(e.errorEstandar, 4) : '— (n = 2)';
  });

  protected readonly graficaDispersion = computed(() => {
    const e = this.estado();
    const obs = this.observaciones();
    if (!e || obs.length < 2) return null;

    const pts = this.puntos();
    const rango = rangoParaPuntos(pts, e.evaluadoEn);
    const valoresY = [
      ...pts.map((p) => p.y),
      e.a0 + e.a1 * rango.min,
      e.a0 + e.a1 * rango.max,
    ];
    if (e.prediccion !== undefined && Number.isFinite(e.prediccion)) {
      valoresY.push(e.prediccion);
    }

    const escala = escalaDatosSvg(rango.min, rango.max, valoresY, VIEW_M3);
    const pathRecta = curvaFuncionPath(
      (x) => e.a0 + e.a1 * x,
      escala.xmin,
      escala.xmax,
      escala,
      40,
    );

    const pActual = this.paso();
    const indiceActivo = pActual >= 1 && pActual <= obs.length ? pActual - 1 : -1;
    const indicesVisibles = muestrearIndices(obs.length, MAX_PUNTOS_SVG, indiceActivo);

    const puntosSvg: PuntoScatterSvg[] = indicesVisibles.map((idx) => {
      const o = obs[idx];
      return {
        indice: idx,
        cx: escala.px(o.x),
        cy: clamp(escala.py(o.y), VIEW_M3.arriba - 4, VIEW_M3.abajo + 4),
        cyHat: clamp(escala.py(o.yhat), VIEW_M3.arriba - 4, VIEW_M3.abajo + 4),
        activo: idx === indiceActivo,
      };
    });

    const cuadrados: CuadradoSvg[] = [];
    if (this.mostrarCuadrados()) {
      const indicesCuad =
        indiceActivo >= 0 && obs.length > MAX_CUADRADOS_SVG
          ? muestrearIndices(obs.length, 24, indiceActivo)
          : muestrearIndices(obs.length, MAX_CUADRADOS_SVG, indiceActivo);

      for (const idx of indicesCuad) {
        const o = obs[idx];
        const cx = escala.px(o.x);
        const cy = clamp(escala.py(o.y), VIEW_M3.arriba, VIEW_M3.abajo);
        const cyHat = clamp(escala.py(o.yhat), VIEW_M3.arriba, VIEW_M3.abajo);
        const lado = Math.abs(cy - cyHat);
        if (!Number.isFinite(lado) || lado < 0.5) continue;
        const xRect = cx + lado > VIEW_M3.der ? Math.max(VIEW_M3.izq, cx - lado) : cx;
        cuadrados.push({
          indice: idx,
          x: xRect,
          y: Math.min(cy, cyHat),
          lado,
          activo: idx === indiceActivo,
        });
      }
    }

    const { mediaX, mediaY } = this.sumatorias();
    const centroide = {
      cx: escala.px(mediaX),
      cy: clamp(escala.py(mediaY), VIEW_M3.arriba, VIEW_M3.abajo),
    };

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

    let prediccion: {
      cx: number;
      cy: number;
      labelX: number;
      labelY: number;
      anchor: 'start' | 'end' | 'middle';
    } | null = null;

    if (e.evaluadoEn !== undefined && e.prediccion !== undefined && Number.isFinite(e.prediccion)) {
      const cx = escala.px(e.evaluadoEn);
      const cy = clamp(escala.py(e.prediccion), VIEW_M3.arriba, VIEW_M3.abajo);
      if (Number.isFinite(cx) && Number.isFinite(cy)) {
        const anchor: 'start' | 'end' | 'middle' =
          cx > VIEW_M3.der - 55 ? 'end' : cx < VIEW_M3.izq + 55 ? 'start' : 'middle';
        prediccion = {
          cx,
          cy,
          labelX: anchor === 'end' ? cx - 8 : anchor === 'start' ? cx + 8 : cx,
          labelY: cy < VIEW_M3.arriba + 22 ? cy + 16 : cy - 10,
          anchor,
        };
      }
    }

    return {
      pathRecta,
      puntosSvg,
      cuadrados,
      centroide,
      marcasX,
      marcasY,
      ejeYPos,
      ejeXPos,
      prediccion,
      esMuestreado: obs.length > MAX_PUNTOS_SVG,
    };
  });

  protected readonly graficaResiduos = computed(() => {
    const obs = this.observaciones();
    if (obs.length === 0) return null;

    const izq = VIEW_M3.izq;
    const der = VIEW_M3.der;
    const arriba = 16;
    const abajo = 112;
    const yCero = (arriba + abajo) / 2;
    const semialto = 42;

    const maxAbs = Math.max(
      1e-6,
      ...obs.map((o) => (Number.isFinite(o.residuo) ? Math.abs(o.residuo) : 0)),
    );
    const escalaY = semialto / maxAbs;

    const pActual = this.paso();
    const indiceActivo = pActual >= 1 && pActual <= obs.length ? pActual - 1 : -1;
    const indices =
      obs.length > UMBRAL_MUESTREO_RESIDUOS
        ? muestrearIndices(obs.length, MAX_BARRAS_RESIDUO, indiceActivo)
        : obs.map((_, idx) => idx);

    const ancho = der - izq;
    const slotW = ancho / Math.max(1, indices.length);
    const barW = Math.max(2, Math.min(28, slotW * 0.68));

    const barras: BarraResiduoSvg[] = indices.map((idx, slot) => {
      const o = obs[idx];
      const val = Number.isFinite(o.residuo) ? o.residuo : 0;
      const barH = Math.abs(val) < 1e-12 ? 0 : Math.max(1.5, Math.min(semialto, Math.abs(val) * escalaY));
      const x = izq + slot * slotW + (slotW - barW) / 2;
      const y = val >= 0 ? yCero - barH : yCero;
      return {
        indice: idx,
        numero: o.numero,
        x,
        y,
        width: barW,
        height: barH,
        positivo: val >= 0,
        activo: idx === indiceActivo,
        labelX: x + barW / 2,
      };
    });

    return {
      izq,
      der,
      arriba,
      abajo,
      yCero,
      yTop: yCero - semialto,
      yBottom: yCero + semialto,
      maxPosTexto: `+${fmtM3(maxAbs, 2)}`,
      maxNegTexto: `−${fmtM3(maxAbs, 2)}`,
      barras,
      mostrarEtiquetas: barras.length <= 20,
      esMuestreado: obs.length > UMBRAL_MUESTREO_RESIDUOS,
    };
  });

  protected readonly formulaPrincipalTex = computed(() => {
    const e = this.estado();
    if (!e) return '';

    const obs = this.observacionActiva();
    if (obs) {
      const signo = e.a1 < 0 ? '-' : '+';
      return String.raw`\hat{y}_{${obs.numero}} = ${texNumM3(e.a0, 4)} ${signo} ${texNumM3(Math.abs(e.a1), 4)} \cdot (${texNumM3(obs.x, 4)}) = ${texNumM3(obs.yhat, 4)}`;
    }

    const s = this.sumatorias();
    return String.raw`\begin{cases} ${s.n}\,a_0 + (${texNumM3(s.sumX, 4)})\,a_1 = ${texNumM3(s.sumY, 4)} \\ (${texNumM3(s.sumX, 4)})\,a_0 + (${texNumM3(s.sumX2, 4)})\,a_1 = ${texNumM3(s.sumXY, 4)} \end{cases}`;
  });

  protected readonly formulasApoyoTex = computed<string[]>(() => {
    const e = this.estado();
    if (!e) return [];

    const obs = this.observacionActiva();
    if (obs) {
      return [
        String.raw`x_{${obs.numero}}^2 = (${texNumM3(obs.x, 4)})^2 = ${texNumM3(obs.x2, 4)}, \qquad x_{${obs.numero}} y_{${obs.numero}} = (${texNumM3(obs.x, 4)})(${texNumM3(obs.y, 4)}) = ${texNumM3(obs.xy, 4)}`,
        String.raw`r_{${obs.numero}} = y_{${obs.numero}} - \hat{y}_{${obs.numero}} = ${texNumM3(obs.y, 4)} - (${texNumM3(obs.yhat, 4)}) = ${texNumM3(obs.residuo, 4)}, \qquad r_{${obs.numero}}^2 = ${texNumM3(obs.residuo2, 5)}`,
      ];
    }

    const s = this.sumatorias();
    const numA1 = s.n * s.sumXY - s.sumX * s.sumY;
    const denA1 = s.n * s.sumX2 - s.sumX * s.sumX;

    return [
      String.raw`a_1 = \frac{n\sum x_i y_i - (\sum x_i)(\sum y_i)}{n\sum x_i^2 - (\sum x_i)^2} = \frac{${s.n}(${texNumM3(s.sumXY, 4)}) - (${texNumM3(s.sumX, 4)})(${texNumM3(s.sumY, 4)})}{${s.n}(${texNumM3(s.sumX2, 4)}) - (${texNumM3(s.sumX, 4)})^2} = \frac{${texNumM3(numA1, 4)}}{${texNumM3(denA1, 4)}} = ${texNumM3(e.a1, 4)}`,
      String.raw`a_0 = \frac{\sum y_i - a_1 \sum x_i}{n} = \frac{${texNumM3(s.sumY, 4)} - (${texNumM3(e.a1, 4)})(${texNumM3(s.sumX, 4)})}{${s.n}} = ${texNumM3(e.a0, 4)}`,
    ];
  });

  protected readonly mensajePaso = computed(() => {
    const e = this.estado();
    if (!e || this.totalObservaciones() === 0) return '';

    const pActual = this.paso();
    const n = this.totalObservaciones();

    if (pActual === 0) {
      return (
        `Sistema de ecuaciones normales resuelto para $n = ${n}$ observaciones: ` +
        `$${rectaATex(e.a0, e.a1)}$ con $r^2 = ${texNumM3(e.r2, 4)}$. Pulsá «Siguiente paso» para inspeccionar cada dato y su residuo.`
      );
    }

    const obs = this.observacionActiva();
    if (obs) {
      const posicion = obs.residuo >= 0 ? 'por encima' : 'por debajo';
      return (
        `Observación ${obs.numero} de ${n}: el dato $(${texNumM3(obs.x, 4)},\\; ${texNumM3(obs.y, 4)})$ ` +
        `queda ${posicion} de la recta ($\\hat{y}_{${obs.numero}} = ${texNumM3(obs.yhat, 4)}$) con residuo ` +
        `$r_{${obs.numero}} = ${texNumM3(obs.residuo, 4)}$.`
      );
    }

    return (
      `Cierre con sumatorias ($\\Sigma$): la recta $${rectaATex(e.a0, e.a1)}$ minimiza ` +
      `$\\sum r_i^2 = ${texNumM3(this.sumatorias().sse, 4)}$ y explica el $${(e.r2 * 100).toFixed(1)}\\%$ de la variación de $y$.`
    );
  });

  protected readonly totalPaginas = computed(() =>
    Math.max(1, Math.ceil(this.observaciones().length / TAMANO_PAGINA)),
  );

  protected readonly filasPaginadas = computed(() => {
    const todas = this.observaciones();
    if (todas.length <= TAMANO_PAGINA) return todas;
    const pag = Math.min(this.pagina(), this.totalPaginas() - 1);
    const inicio = pag * TAMANO_PAGINA;
    return todas.slice(inicio, inicio + TAMANO_PAGINA);
  });

  protected readonly rangoPaginaTexto = computed(() => {
    const total = this.observaciones().length;
    const pag = Math.min(this.pagina(), this.totalPaginas() - 1);
    const inicio = pag * TAMANO_PAGINA + 1;
    const fin = Math.min(total, (pag + 1) * TAMANO_PAGINA);
    return `${inicio}–${fin} de ${total}`;
  });

  protected alCalcular(escrito: Record<string, string>): void {
    this.paso.set(0);
    this.pagina.set(0);
    this.servicio.calcularDesdeTexto({
      puntosTexto: escrito['puntos'] ?? '',
      evaluarEn: aNumeroOpcional(escrito['evaluarEn']),
      etiqueta: 'Datos ingresados',
    });
  }

  protected alLimpiar(): void {
    this.servicio.limpiar();
    this.valores.set({});
    this.paso.set(0);
    this.pagina.set(0);
  }

  protected alCambiarPaso(nuevo: number): void {
    const maxPaso = this.totalPasos();
    const acotado = Math.max(0, Math.min(maxPaso, nuevo));
    this.paso.set(acotado);

    const n = this.totalObservaciones();
    if (acotado >= 1 && acotado <= n) {
      this.pagina.set(Math.floor((acotado - 1) / TAMANO_PAGINA));
    } else if (acotado === 0) {
      this.pagina.set(0);
    } else {
      this.pagina.set(this.totalPaginas() - 1);
    }
  }

  protected alDeslizarPaso(evento: Event): void {
    const valor = Number((evento.target as HTMLInputElement).value);
    if (Number.isFinite(valor)) this.alCambiarPaso(valor);
  }

  protected alAlternarCuadrados(evento: Event): void {
    this.mostrarCuadrados.set((evento.target as HTMLInputElement).checked);
  }

  protected cambiarPagina(delta: number): void {
    const maxPag = this.totalPaginas() - 1;
    this.pagina.update((p) => Math.max(0, Math.min(maxPag, p + delta)));
  }

  protected fmt = fmtM3;
  protected texNum = texNumM3;
}

function aNumeroOpcional(texto: string | undefined): number | undefined {
  if (texto === undefined || texto.trim() === '') return undefined;
  const n = Number(texto);
  return Number.isFinite(n) ? n : undefined;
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
