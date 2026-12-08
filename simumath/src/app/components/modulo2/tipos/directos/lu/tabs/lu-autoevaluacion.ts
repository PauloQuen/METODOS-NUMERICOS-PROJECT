import { crearBancoSistemas } from '../../../../autoevaluacion/crear-banco';
import { mezclar, SesionPracticaService } from '../../../../../../shared/practica-guiada/sesion-practica.service';
import type { ConGuia } from '../../../../../../shared/practica-guiada/modelos';
import type { EjercicioSistema } from '../../../../../../shared/models/sistema.model';
import type { VarianteLu } from '../lu.algoritmo';
import { CabeceraPractica } from '../../../../../../shared/practica-guiada/cabecera-practica';
import { Component, computed, inject, signal } from '@angular/core';
import { EJERCICIOS_LU } from '../lu.contenido';
import { COLUMNAS_LU } from '../lu.config';
import { LuService } from '../lu.service';
import { dibujarLu } from '../lu.grafico';
import { BloqueEjercicio } from '../../../../../../shared/domain/bloque-ejercicio/bloque-ejercicio';
import { GraficoSistema } from '../../../../../../shared/domain/grafico-sistema/grafico-sistema';
import { autoevaluacionMejoradaM2, politicaDeMetodoM2 } from '../../../../autoevaluacion.config';
import { AUTOEVALUACION_LU } from '../lu.autoevaluacion';

/**
 * Selecciona una tanda de 6 ejercicios garantizando 2 Doolittle, 2 Crout y
 * 2 Cholesky, mezclando ejercicios numéricos y de casuística.
 */
export function seleccionarTandaLu(
  disponibles: readonly ConGuia<EjercicioSistema>[],
  bancoCompleto: readonly ConGuia<EjercicioSistema>[] = disponibles,
): ConGuia<EjercicioSistema>[] {
  const variantes: readonly VarianteLu[] = ['doolittle', 'crout', 'cholesky'];
  return variantes.flatMap((variante) => {
    const deVariante = disponibles.filter((e) => (e.varianteLu ?? 'doolittle') === variante);
    const pool =
      deVariante.length >= 2
        ? deVariante
        : bancoCompleto.filter((e) => (e.varianteLu ?? 'doolittle') === variante);

    const numericos = mezclar(pool.filter((e) => e.tipo === 'numerico'));
    const casuisticas = mezclar(pool.filter((e) => e.tipo === 'casuistica'));
    const elegidos: ConGuia<EjercicioSistema>[] = [];

    if (numericos.length > 0) elegidos.push(numericos[0]);
    if (casuisticas.length > 0 && elegidos.length < 2) elegidos.push(casuisticas[0]);

    if (elegidos.length < 2) {
      const usados = new Set(elegidos.map((e) => e.id));
      for (const candidato of mezclar(pool)) {
        if (!usados.has(candidato.id)) {
          elegidos.push(candidato);
          usados.add(candidato.id);
          if (elegidos.length === 2) break;
        }
      }
    }

    return elegidos;
  });
}

/** Autoevaluación por tandas con cálculos reactivos del sistema seleccionado. */
@Component({
  selector: 'app-lu-autoevaluacion',
  standalone: true,
  imports: [BloqueEjercicio, GraficoSistema, CabeceraPractica],
  templateUrl: './lu-autoevaluacion.html',
  styleUrl: './lu-autoevaluacion.scss',
})
export class LuAutoevaluacion {
  private readonly practica = inject(SesionPracticaService);
  readonly banco = crearBancoSistemas(EJERCICIOS_LU.map((e) => ({
    ...e,
    ...(AUTOEVALUACION_LU[e.id] ?? {}),
  })), 'lu');
  readonly ejercicios = this.practica.tanda(
    'modulo2:lu',
    this.banco,
    (disponibles) => seleccionarTandaLu(disponibles, this.banco),
  );

  readonly mejorada = autoevaluacionMejoradaM2('directos', 'lu');
  readonly desbloqueoBase = politicaDeMetodoM2('directos', 'lu');
  readonly columnas = COLUMNAS_LU;
  readonly dibujar = dibujarLu;

  private readonly servicio = inject(LuService);

  /** El estado calculado de cada ejercicio, en el mismo orden. */
  readonly estados = computed(() =>
    this.ejercicios().map((e) => this.servicio.calcularEjemplo(e)),
  );

  /** El paso actual de cada ejercicio, en el mismo orden. */
  readonly pasos = signal<number[]>(this.ejercicios().map(() => 0));

  /** El rango del gráfico de cada ejercicio. */
  readonly rangos = computed(() =>
    this.estados().map((e) => this.servicio.rangoPara(e.sistema, e.solucion)),
  );

  /** El sistema triangular de cada ejercicio, para el paso en que está. */
  readonly extras = computed(() =>
    this.estados().map((e, i) => this.servicio.sistemasExtraDe(e, this.pasoDe(i))),
  );

  /** Avisa que el alumno cambió de paso en el ejercicio `indice`. */
  alCambiarPaso(indice: number, nuevo: number): void {
    this.pasos.update((todos) => {
      const copia = [...todos];
      copia[indice] = nuevo;
      return copia;
    });
  }

  /** El paso actual de un ejercicio. */
  pasoDe(indice: number): number {
    return this.pasos()[indice] ?? 0;
  }

  nuevaTanda(): void {
    this.practica.renovar(
      'modulo2:lu',
      this.banco,
      (disponibles) => seleccionarTandaLu(disponibles, this.banco),
    );
    this.pasos.set(this.ejercicios().map(() => 0));
  }
}
