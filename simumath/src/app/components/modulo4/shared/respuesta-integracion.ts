import type { RespuestaCalculadora } from '../../../shared/models/metodo.model';
import type { RespuestaCalculadoraM4 } from '../modelos/modulo4.model';
import { numero, porcentaje } from './formato';
import type { IntegracionVista } from './integracion-vista';

export function respuestaIntegracion(
  estado: (IntegracionVista & { respuesta: RespuestaCalculadoraM4 }) | null,
): RespuestaCalculadora | null {
  if (!estado) return null;
  if (!estado.respuesta.exito) return estado.respuesta;

  return {
    ...estado.respuesta,
    anchoPaso: numero(estado.h, 6),
    bondad: estado.errorAbs !== undefined ? numero(estado.errorAbs) : undefined,
    detalleBondad: estado.errorRel !== undefined ? `(${porcentaje(estado.errorRel)})` : undefined,
  };
}
