import { Injectable, signal } from '@angular/core';
import type {
  DatosCalculo,
  Ejemplo,
  RespuestaCalculadora,
} from '../../../../../shared/models/metodo.model';
import { parsearFuncion } from '../../../../../shared/domain/numerico/evaluador-funciones';
import { reglaFalsa, type FilaReglaFalsa, type ResultadoReglaFalsa } from './regla-falsa.algoritmo';
import { formatoDecimalTabla } from './regla-falsa-tabla';

@Injectable({ providedIn: 'any' })
export class ReglaFalsaService {
  private readonly estado = signal<ReglaFalsaEstado | null>(null);
  readonly resultado = this.estado.asReadonly();

  calcular(datos: DatosCalculo): ReglaFalsaEstado {
    const estado = this.ejecutar(datos);
    this.estado.set(estado);
    return estado;
  }

  limpiar(): void {
    this.estado.set(null);
  }

  private ejecutar(datos: DatosCalculo): ReglaFalsaEstado {
    const f = this.parsearSeguro(datos.funcion);
    if (!f) {
      return fallo(
        datos,
        'No se pudo entender la función. Revisá la sintaxis: se admiten ^ para potencias, exp(), ln(), sen(), cos(), tan(), log() y sqrt().',
      );
    }

    const a = Number(datos.a);
    const b = Number(datos.b);
    const tol = Number(datos.tol);
    const maxIter = datos.maxIter ?? 100;

    const r = reglaFalsa({ f, a, b, tol, maxIter });

    const filas = r.filas.map((fila: FilaReglaFalsa) => ({
      n: fila.n,
      a: formatoDecimalTabla(fila.a, 8),
      b: formatoDecimalTabla(fila.b, 8),
      fa: formatoDecimalTabla(fila.fa, 8),
      fb: formatoDecimalTabla(fila.fb, 8),
      c: formatoDecimalTabla(fila.c, 8),
      fc: formatoDecimalTabla(fila.fc, 8),
      extremoConservado: fila.extremoConservado,
      delta: formatoDecimalTabla(fila.delta, 8),
    }));

    const filaFinal = r.convergio ? filas.length - 1 : undefined;
    const raizExacta = r.convergio && r.filas.at(-1)?.fc === 0;
    const raiz = formatoDecimalTabla(r.raiz, 8);

    const respuesta: RespuestaCalculadora = r.convergio
      ? {
          exito: true,
          raiz,
          iteraciones: r.iteraciones,
          error: raizExacta ? '0' : formatoDecimalTabla(r.error, 8),
          conclusion: raizExacta
            ? `Raíz exacta: x = ${raiz}. El método se detuvo porque f(c) = 0.`
            : `La regla falsa convergió en ${r.iteraciones} iteraciones: x ≈ ${raiz}. ` +
              `El cambio absoluto entre cortes fue menor o igual que la tolerancia ${formatoDecimalTabla(tol, 8)}.`,
        }
      : {
          exito: false,
          conclusion:
            r.mensaje ??
            'No se pudo completar el cálculo con los datos ingresados.',
        };

    return {
      datos,
      filas,
      resultadoNumerico: r,
      filaFinal,
      raiz: r.raiz,
      error: r.error,
      iteraciones: r.iteraciones,
      convergio: r.convergio,
      respuesta,
    };
  }

  calcularEjemplo(ejemplo: Ejemplo): ReglaFalsaEstado {
    return this.ejecutar(ejemplo.calculo);
  }

  funcionDeEjemplo(ejemplo: Ejemplo): (x: number) => number {
    return this.funcionDesdeTexto(ejemplo.calculo.funcion);
  }

  funcionDesdeTexto(texto: string): (x: number) => number {
    return this.parsearSeguro(texto) ?? (() => 0);
  }

  private parsearSeguro(texto: string): ((x: number) => number) | null {
    try {
      return parsearFuncion(texto);
    } catch {
      return null;
    }
  }

  rangoPara(datos: DatosCalculo): { min: number; max: number } {
    const a = Number(datos.a);
    const b = Number(datos.b);

    if (!Number.isFinite(a) || !Number.isFinite(b)) {
      return { min: -5, max: 5 };
    }

    const min = Math.min(a, b);
    const max = Math.max(a, b);
    const ancho = max - min || 1;
    const margen = ancho * 0.25;

    return { min: min - margen, max: max + margen };
  }
}

export interface ReglaFalsaEstado {
  datos: DatosCalculo;
  filas: Record<string, number | string>[];
  resultadoNumerico: ResultadoReglaFalsa;
  filaFinal?: number;
  raiz?: number;
  error?: number;
  iteraciones: number;
  convergio: boolean;
  respuesta: RespuestaCalculadora;
}

function fallo(datos: DatosCalculo, mensaje: string): ReglaFalsaEstado {
  return {
    datos,
    filas: [],
    resultadoNumerico: { filas: [], convergio: false, iteraciones: 0, mensaje },
    iteraciones: 0,
    convergio: false,
    respuesta: { exito: false, conclusion: mensaje },
  };
}
