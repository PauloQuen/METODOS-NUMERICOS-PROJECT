import { Component, computed, inject, input, linkedSignal } from '@angular/core';
import { escalaGrafico } from '../../../../../shared/domain/escala-grafico';
import type { CardanoEstado } from './cardano.algoritmo';
import { CardanoService } from './cardano.service';

/** Gráfica estática de las raíces; el control recorre etapas, nunca iteraciones. */
@Component({
  selector: 'app-cardano-demo',
  standalone: true,
  templateUrl: './cardano-demo.html',
  styleUrls: ['../../abiertos/newton-raphson/tabs/newton-raphson-teoria.scss', './cardano-demo.scss'],
})
export class CardanoDemo {
  readonly resultado = input.required<CardanoEstado>();
  readonly ecuacionEjemplo = input<string>();
  readonly mostrarPrimerPaso = input(false);
  readonly mostrarDetalle = input(true);
  private readonly servicio = inject(CardanoService);
  readonly pasoInicial = computed<number>(() =>
    this.mostrarPrimerPaso() && this.resultado().filas.length ? 1 : 0,
  );
  readonly paso = linkedSignal({ source: this.resultado, computation: () => this.pasoInicial() });
  readonly funcion = computed(() => this.servicio.funcionDesdeTexto(this.resultado().datos.funcion));
  readonly escala = computed(() => escalaGrafico(this.funcion(), this.servicio.rangoPara(this.resultado().raices)));
  readonly filas = computed(() => this.resultado().filas.slice(0, this.paso()));
  readonly actual = computed(() => this.filas().at(-1));
  readonly terminado = computed(() => this.paso() >= this.resultado().filas.length);

  /** Resultado completo de Cardano: no depende del paso de presentación. */
  readonly raices = computed(() => this.resultado().raices.filter(Number.isFinite));
  readonly caso = computed(() => this.resultado().caso);
  readonly casoEtiqueta = computed(() => {
    switch (this.caso()) {
      case 'una-real': return 'Δ > 0 · una raíz real';
      case 'raices-multiples': return 'Δ = 0 · raíces múltiples';
      case 'tres-reales': return 'Δ < 0 · tres raíces reales';
      default: return this.resultado().mensaje ?? 'Caso no disponible';
    }
  });
  readonly discriminante = computed(() => {
    const fila = this.resultado().filas.find(f => f['etapa'] === 'Discriminante');
    return String(fila?.['detalle'] ?? 'El discriminante clasifica las raíces de esta cúbica.');
  });
  /** Δ = fórmula = valor, en una sola línea destacada. */
  readonly discriminanteLinea = computed(() => {
    const r = this.resultado();
    if (!Number.isFinite(r.delta ?? NaN)) return this.discriminante();
    return `$\\Delta = \\left(\\dfrac{q}{2}\\right)^{2} + ` +
      `\\left(\\dfrac{p}{3}\\right)^{3} = ${this.formato(r.delta!)}$`;
  });
  readonly ecuacion = computed(() => {
    const ecuacionEjemplo = this.ecuacionEjemplo();
    if (ecuacionEjemplo !== undefined) return ecuacionEjemplo;
    const c = this.coeficientes();
    if (!c) return 'Cúbica ingresada';
    const cubico = `${c.a < 0 ? '−' : ''}${Math.abs(c.a) === 1 ? '' : this.formato(Math.abs(c.a))}x³`;
    return `${cubico}${this.termino(c.b, 'x²')}${this.termino(c.c, 'x')}${this.termino(c.d, '')} = 0`;
  });
  readonly ecuacionTex = computed(() => `$${this.aTex(this.ecuacion())}$`);
  readonly coeficientes = computed(() => this.resultado().coeficientes ?? null);
  readonly coeficientesTexto = computed(() => {
    const c = this.coeficientes();
    return c
      ? `$a = ${this.formato(c.a)},\\; b = ${this.formato(c.b)},\\; ` +
        `c = ${this.formato(c.c)},\\; d = ${this.formato(c.d)}$`
      : '';
  });
  readonly depresion = computed(() => {
    const p = this.resultado().p ?? NaN;
    const q = this.resultado().q ?? NaN;
    if (!Number.isFinite(p) || !Number.isFinite(q)) return '';
    return `t³${this.termino(p, 't')}${this.termino(q, '')} = 0`;
  });
  /** Pasos con el desarrollo algebraico completo de la cúbica del ejemplo. */
  readonly desarrollo = computed<Record<string, number | string>[]>(() =>
    this.filas().map((fila): Record<string, number | string> => ({
      ...fila,
      detalle: this.detalleDesarrollo(String(fila['etapa']), fila),
    })),
  );
  readonly estadoPaso = computed(() => {
    if (!this.resultado().resuelto) return this.resultado().mensaje ?? 'No se pudo resolver el polinomio.';
    if (this.terminado()) return `Desarrollo terminado: ${this.raices().length} raíz(ces) real(es) obtenida(s) sin iteraciones.`;
    return this.actual()
      ? `Paso algebraico ${this.actual()?.['paso']}: ${this.actual()?.['etapa']}.`
      : 'Pulsa «Siguiente paso» para iniciar la resolución cerrada.';
  });

  formato(valor: number): string {
    const v = Object.is(valor, -0) ? 0 : valor;
    return v.toLocaleString('es-PE', { maximumFractionDigits: 6, useGrouping: false });
  }

  /** Desarrollo explícito de cada etapa para la cúbica concreta del ejemplo. */
  private detalleDesarrollo(etapa: string, fila: Record<string, number | string>): string {
    const c = this.coeficientes();
    if (!c) return String(fila['detalle'] ?? '');
    const r = this.resultado();
    switch (etapa) {
      case 'Coeficientes':
        return `Ecuación: $${this.aTex(this.ecuacion())}$\n` +
          `Coeficientes: $a = ${this.formato(c.a)},\\; b = ${this.formato(c.b)},\\; ` +
          `c = ${this.formato(c.c)},\\; d = ${this.formato(c.d)}$`;
      case 'Desplazamiento': {
        const m = r.desplazamiento ?? 0;
        const cambio = Math.abs(m) < 1e-12
          ? '$x = t$'
          : `$x = t + (${this.formato(m)}) = ${this.aTex(this.cambioDeVariable(m))}$`;
        return `$m = -\\dfrac{b}{3a} = -\\dfrac{(${this.formato(c.b)})}{3\\cdot(${this.formato(c.a)})} = ${this.formato(m)}$\n` +
          cambio;
      }
      case 'Cúbica deprimida':
        return `$p = \\dfrac{3ac - b^{2}}{3a^{2}} = ` +
            `\\dfrac{3\\cdot(${this.formato(c.a)})\\cdot(${this.formato(c.c)}) - (${this.formato(c.b)})^{2}}` +
            `{3\\cdot(${this.formato(c.a)})^{2}} = ${this.formato(r.p ?? 0)}$\n` +
          `$q = \\dfrac{2b^{3} - 9abc + 27a^{2}d}{27a^{3}} = ` +
            `\\dfrac{2\\cdot(${this.formato(c.b)})^{3} - 9\\cdot(${this.formato(c.a)})\\cdot(${this.formato(c.b)})\\cdot(${this.formato(c.c)}) + 27\\cdot(${this.formato(c.a)})^{2}\\cdot(${this.formato(c.d)})}` +
            `{27\\cdot(${this.formato(c.a)})^{3}} = ${this.formato(r.q ?? 0)}$\n` +
          `Cúbica deprimida: $${this.aTex(this.depresion())}$`;
      case 'Discriminante':
        return `$\\Delta = \\left(\\dfrac{q}{2}\\right)^{2} + \\left(\\dfrac{p}{3}\\right)^{3} = ` +
          `\\left(\\dfrac{${this.formato(r.q ?? 0)}}{2}\\right)^{2} + ` +
          `\\left(\\dfrac{${this.formato(r.p ?? 0)}}{3}\\right)^{3} = ${this.formato(r.delta ?? 0)}$`;
      case 'Caso': {
        const texto = String(fila['detalle'] ?? '');
        const formula = this.formulaDelCaso();
        return formula ? `${texto}\n${formula}` : texto;
      }
      case 'Raíz real':
        return this.detalleRaiz(fila);
      default:
        return String(fila['detalle'] ?? '');
    }
  }

  /** Fórmula general que corresponde al caso del discriminante. */
  private formulaDelCaso(): string {
    const r = this.resultado();
    const p = r.p ?? 0;
    const q = r.q ?? 0;
    switch (r.caso) {
      case 'una-real':
        return `Fórmula (Cardano clásico): $t = \\sqrt[3]{-\\dfrac{q}{2} + \\sqrt{\\Delta}} + \\sqrt[3]{-\\dfrac{q}{2} - \\sqrt{\\Delta}}$`;
      case 'raices-multiples':
        if (Math.abs(p) < 1e-12 && Math.abs(q) < 1e-12) {
          return 'Fórmula ($\\Delta = 0$, $p = q = 0$): $t = 0$ (raíz triple).';
        }
        return `Fórmula ($\\Delta = 0$): $t_1 = -\\dfrac{3q}{2p}$ (raíz doble), ` +
          `$t_2 = \\dfrac{3q}{p}$ (raíz simple)`;
      case 'tres-reales':
        return `Fórmula (Viète trigonométrico): $t_k = 2\\sqrt{-\\dfrac{p}{3}}\\,\\cos\\!\\left(` +
          `\\dfrac{1}{3}\\arccos\\!\\left(\\dfrac{3q}{2p}\\sqrt{-\\dfrac{3}{p}}\\right) - \\dfrac{2\\pi k}{3}\\right),\\; k = 0, 1, 2$`;
      default:
        return '';
    }
  }

  /** Evaluación concreta de la fórmula del caso para una raíz concreta. */
  private detalleRaiz(fila: Record<string, number | string>): string {
    const r = this.resultado();
    const m = r.desplazamiento ?? 0;
    const valor = Number(fila['valor']);
    const t = valor - m;
    const detalle = String(fila['detalle'] ?? '');
    const etiqueta = detalle.includes('doble')
      ? ' (raíz doble)'
      : detalle.includes('triple') ? ' (raíz triple)' : '';
    const cambio = Math.abs(m) < 1e-12
      ? 't'
      : `t + (${this.formato(m)})`;
    const volver = `$x = ${this.aTex(cambio)} = ${this.formato(valor)}$${etiqueta}`;
    const p = r.p ?? 0;
    const q = r.q ?? 0;
    const delta = r.delta ?? 0;

    switch (r.caso) {
      case 'una-real': {
        const a = -q / 2 + Math.sqrt(delta);
        const b = -q / 2 - Math.sqrt(delta);
        return `$t = \\sqrt[3]{-\\dfrac{(${this.formato(q)})}{2} + \\sqrt{${this.formato(delta)}}} + ` +
          `\\sqrt[3]{-\\dfrac{(${this.formato(q)})}{2} - \\sqrt{${this.formato(delta)}}}$\n` +
          `$= \\sqrt[3]{${this.formato(a)}} + \\sqrt[3]{${this.formato(b)}} = ${this.formato(t)}$\n${volver}`;
      }
      case 'raices-multiples':
        if (Math.abs(p) < 1e-12 && Math.abs(q) < 1e-12) {
          return `$t = 0$ (raíz triple)\n${volver}`;
        }
        return detalle.includes('doble')
          ? `$t_1 = -\\dfrac{3q}{2p}$\n` +
            `$= -\\dfrac{3\\cdot(${this.formato(q)})}{2\\cdot(${this.formato(p)})} = ${this.formato(t)}$\n${volver}`
          : `$t_2 = \\dfrac{3q}{p}$\n` +
            `$= \\dfrac{3\\cdot(${this.formato(q)})}{${this.formato(p)}} = ${this.formato(t)}$\n${volver}`;
      case 'tres-reales': {
        const radio = 2 * Math.sqrt(-p / 3);
        const argumento = Math.max(-1, Math.min(1, ((3 * q) / (2 * p)) * Math.sqrt(-3 / p)));
        const phi = Math.acos(argumento) / 3;
        let k = 0;
        let mejor = Number.POSITIVE_INFINITY;
        for (let j = 0; j < 3; j++) {
          const candidato = radio * Math.cos(phi - (2 * Math.PI * j) / 3) + m;
          const distancia = Math.abs(candidato - valor);
          if (distancia < mejor) { mejor = distancia; k = j; }
        }
        const giro = k === 0 ? '' : ` - \\dfrac{2\\pi\\cdot ${k}}{3}`;
        return `$t_${k} = 2\\sqrt{-\\dfrac{(${this.formato(p)})}{3}}\\,\\cos\\!\\left(\\dfrac{1}{3}\\arccos\\!\\left(\\dfrac{3\\cdot(${this.formato(q)})}{2\\cdot(${this.formato(p)})}\\sqrt{-\\dfrac{3}{(${this.formato(p)})}}\\right)${giro}\\right)$\n` +
          `$= ${this.formato(radio)}\\cos\\!\\left(${this.formato(phi)}${giro}\\right) = ${this.formato(t)}$\n${volver}`;
      }
      default:
        return volver;
    }
  }

  private cambioDeVariable(m: number): string {
    if (Math.abs(m) < 1e-12) return 't';
    return m > 0 ? `t + ${this.formato(m)}` : `t − ${this.formato(-m)}`;
  }

  private termino(coef: number, variable: string): string {
    if (Math.abs(coef) < 1e-12) return '';
    const signo = coef < 0 ? ' − ' : ' + ';
    const magnitud = this.formato(Math.abs(coef));
    if (!variable) return `${signo}${magnitud}`;
    return `${signo}${Math.abs(coef) === 1 ? '' : `${magnitud}·`}${variable}`;
  }

  /** Convierte la notación Unicode del contenido en TeX válido para KaTeX. */
  private aTex(texto: string): string {
    return texto
      .replace(/[−–]/g, '-')
      .replace(/³/g, '^{3}')
      .replace(/²/g, '^{2}')
      .replace(/·/g, '\\cdot ')
      .replace(/×/g, '\\times ');
  }

  anterior(): void { this.paso.update(p => Math.max(this.pasoInicial(), p - 1)); }
  siguiente(): void { if (!this.terminado()) this.paso.update(p => p + 1); }
  reiniciar(): void { this.paso.set(this.pasoInicial()); }
}
