import type { RespuestaCalculadoraM3 } from '../../modelos/modulo3.model';

/**
 * Arma el texto que se copia desde la tarjeta de respuesta de una
 * calculadora del Módulo 3.
 *
 * Usa exactamente las etiquetas que se ven en pantalla y conserva los
 * valores tal como los formateó el método: no recalcula ni redondea.
 */
export function textoResultadoM3ParaCopiar(
  metodo: string,
  respuesta: RespuestaCalculadoraM3,
): string {
  const lineas: string[] = [];
  const nombre = metodo.trim();

  if (nombre) lineas.push(`Método: ${nombre}`);
  if (respuesta.resultado) {
    lineas.push(`${respuesta.etiquetaResultado || 'Resultado'}: ${respuesta.resultado}`);
  }
  if (respuesta.bondad) {
    lineas.push(`${respuesta.etiquetaBondad || 'Calidad del ajuste'}: ${respuesta.bondad}`);
  }

  return lineas.join('\n');
}
