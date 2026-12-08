/** Extremo que tiene signo opuesto al nuevo corte. Una raíz exacta no forma un par. */
export function extremoConCambio(fa: number, fb: number, fc: number): 'a' | 'b' | '' {
  const signoOpuesto = -Math.sign(fc);
  if (!signoOpuesto) return '';
  if (Math.sign(fa) === signoOpuesto) return 'a';
  return Math.sign(fb) === signoOpuesto ? 'b' : '';
}
