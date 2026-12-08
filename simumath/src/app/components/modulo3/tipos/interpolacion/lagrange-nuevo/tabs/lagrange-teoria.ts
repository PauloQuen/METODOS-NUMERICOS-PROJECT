import { Component, inject } from '@angular/core';
import { TEORIA_LAGRANGE } from '../lagrange.contenido';
import { COLUMNAS_LAGRANGE } from '../lagrange.config';
import { LagrangeService } from '../lagrange.service';
import { crearDibujoLagrange } from '../lagrange.grafico';
import { BloqueEjemploDatos } from '../../../../shared/bloque-ejemplo-datos/bloque-ejemplo-datos';
import { TeoriaModulo3Vista } from '../../../../shared/teoria-modulo3/teoria-modulo3';

@Component({
  selector: 'app-lagrange-teoria',
  standalone: true,
  imports: [BloqueEjemploDatos, TeoriaModulo3Vista],
  templateUrl: './lagrange-teoria.html',
})
export class LagrangeTeoria {
  /** La teoría completa. */
  readonly teoria = TEORIA_LAGRANGE;

  /** Las columnas de la tabla de aportes. */
  readonly columnas = COLUMNAS_LAGRANGE;

  private readonly servicio = inject(LagrangeService);

  /** El ejemplo numérico, ya calculado. */
  readonly estadoNormal = this.servicio.calcularEjemplo(TEORIA_LAGRANGE.ejemploNormal);
  /** El ejemplo de casuística, ya calculado. */
  readonly estadoCasuistica = this.servicio.calcularEjemplo(TEORIA_LAGRANGE.ejemploCasuistica);

  /** Las curvas para el gráfico (el polinomio interpolante). */
  protected readonly funcionNormal = this.servicio.polinomioDe(TEORIA_LAGRANGE.ejemploNormal.calculo);
  protected readonly funcionCasuistica = this.servicio.polinomioDe(
    TEORIA_LAGRANGE.ejemploCasuistica.calculo,
  );

  /** Los rangos del eje x, ajustados a cada tabla. */
  protected readonly rangoNormal = this.servicio.rangoPara(TEORIA_LAGRANGE.ejemploNormal.calculo);
  protected readonly rangoCasuistica = this.servicio.rangoPara(
    TEORIA_LAGRANGE.ejemploCasuistica.calculo,
  );

  /** Los dibujos, con el punto de estimación capturado. */
  protected readonly dibujoNormal = crearDibujoLagrange({
    evaluarEn: TEORIA_LAGRANGE.ejemploNormal.calculo.evaluarEn,
    valor: this.estadoNormal.valor,
  });
  protected readonly dibujoCasuistica = crearDibujoLagrange({
    evaluarEn: TEORIA_LAGRANGE.ejemploCasuistica.calculo.evaluarEn,
    valor: this.estadoCasuistica.valor,
  });

}
