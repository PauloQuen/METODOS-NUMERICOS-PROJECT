export const LEYENDA_VALORES_REGLA_FALSA =
  'Los valores resaltados tienen signos opuestos: el positivo en verde y el negativo en rojo. Juntos indican qué intervalo se conserva.';

/** Evita mostrar como cero un valor no nulo al redondear. */
export function formatoDecimalTabla(valor: number | undefined, decimales = 6): string {
  if (valor === undefined || !Number.isFinite(valor)) return '—';
  if (valor === 0) return '0';
  const precision = Math.abs(valor) < 10 ** -decimales
    ? { maximumSignificantDigits: 6 }
    : { maximumFractionDigits: decimales };
  return valor.toLocaleString('en-US', { useGrouping: false, ...precision });
}
