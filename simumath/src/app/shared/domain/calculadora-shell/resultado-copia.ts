import type { RespuestaCalculadora } from '../../models/metodo.model';

/**
 * Arma el texto que se copia al portapapeles desde la tarjeta de respuesta.
 *
 * Usa las mismas etiquetas que se ven en pantalla y conserva los valores
 * tal como los formateó el método: la copia no recalcula ni redondea nada.
 * Si el método no aporta un nombre, la primera línea se omite.
 */
export function textoResultadoParaCopiar(
  metodo: string,
  respuesta: RespuestaCalculadora,
): string {
  const lineas: string[] = [];
  const nombre = metodo.trim();

  if (nombre) lineas.push(`Método: ${nombre}`);
  if (respuesta.resultado) lineas.push(`${respuesta.etiquetaResultado || 'Resultado'}: ${respuesta.resultado}`);
  if (respuesta.raiz) lineas.push(`Raíz aproximada: ${respuesta.raiz}`);
  if (respuesta.solucion) lineas.push(`Solución del sistema: ${respuesta.solucion}`);

  if (respuesta.conteo !== undefined) {
    lineas.push(`${respuesta.etiquetaConteo ?? 'Iteraciones'}: ${respuesta.conteo}`);
  } else if (respuesta.iteraciones !== undefined) {
    lineas.push(`Iteraciones: ${respuesta.iteraciones}`);
  }

  if (respuesta.error) lineas.push(`Error final: ${respuesta.error}`);
  if (respuesta.bondad) {
    const valor = [respuesta.bondad, respuesta.detalleBondad].filter(Boolean).join(' ');
    lineas.push(`${respuesta.etiquetaBondad || 'Calidad del resultado'}: ${valor}`);
  }
  if (respuesta.anchoPaso) lineas.push(`Ancho de cada subintervalo h: ${respuesta.anchoPaso}`);

  return lineas.join('\n');
}
