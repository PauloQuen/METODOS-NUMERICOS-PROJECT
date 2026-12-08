import { Component, inject } from '@angular/core';
import { TEORIA_MINIMOS_CUADRADOS } from '../minimos-cuadrados.contenido';
import { COLUMNAS_MINIMOS_CUADRADOS } from '../minimos-cuadrados.config';
import { MinimosCuadradosService } from '../minimos-cuadrados.service';
import { crearDibujoMinimosCuadrados } from '../minimos-cuadrados.grafico';
import { BloqueEjemploDatos } from '../../../../shared/bloque-ejemplo-datos/bloque-ejemplo-datos';
import { TeoriaModulo3Vista } from '../../../../shared/teoria-modulo3/teoria-modulo3';

@Component({
  selector: 'app-minimos-cuadrados-teoria',
  standalone: true,
  imports: [BloqueEjemploDatos, TeoriaModulo3Vista],
  templateUrl: './minimos-cuadrados-teoria.html',
})
export class MinimosCuadradosTeoria {
  readonly teoria = TEORIA_MINIMOS_CUADRADOS;
  readonly columnas = COLUMNAS_MINIMOS_CUADRADOS;

  private readonly servicio = inject(MinimosCuadradosService);

  readonly estadoNormal = this.servicio.calcularEjemplo(TEORIA_MINIMOS_CUADRADOS.ejemploNormal);
  readonly estadoCasuistica = this.servicio.calcularEjemplo(
    TEORIA_MINIMOS_CUADRADOS.ejemploCasuistica,
  );

  protected readonly funcionNormal = this.servicio.rectaDe(
    TEORIA_MINIMOS_CUADRADOS.ejemploNormal.calculo,
  );
  protected readonly funcionCasuistica = this.servicio.rectaDe(
    TEORIA_MINIMOS_CUADRADOS.ejemploCasuistica.calculo,
  );

  protected readonly rangoNormal = this.servicio.rangoPara(
    TEORIA_MINIMOS_CUADRADOS.ejemploNormal.calculo,
  );
  protected readonly rangoCasuistica = this.servicio.rangoPara(
    TEORIA_MINIMOS_CUADRADOS.ejemploCasuistica.calculo,
  );

  protected readonly dibujoNormal = crearDibujoMinimosCuadrados({
    evaluarEn: TEORIA_MINIMOS_CUADRADOS.ejemploNormal.calculo.evaluarEn,
    prediccion: this.estadoNormal.prediccion,
  });
  protected readonly dibujoCasuistica = crearDibujoMinimosCuadrados({
    evaluarEn: TEORIA_MINIMOS_CUADRADOS.ejemploCasuistica.calculo.evaluarEn,
    prediccion: this.estadoCasuistica.prediccion,
  });

}
