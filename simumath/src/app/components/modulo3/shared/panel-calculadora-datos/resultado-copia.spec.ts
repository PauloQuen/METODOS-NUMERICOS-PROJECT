import { textoResultadoM3ParaCopiar } from './resultado-copia';
import type { RespuestaCalculadoraM3 } from '../../modelos/modulo3.model';

describe('textoResultadoM3ParaCopiar', () => {
  const respuesta: RespuestaCalculadoraM3 = {
    exito: true,
    resultado: '0.9163',
    etiquetaResultado: 'P(2.5)',
    bondad: '0.0000',
    etiquetaBondad: 'Error en los nodos',
    conclusion: 'El polinomio pasa por los tres datos.',
  };

  it('incluye el método y las mismas etiquetas que se ven en pantalla', () => {
    expect(textoResultadoM3ParaCopiar('Lagrange', respuesta)).toBe(
      ['Método: Lagrange', 'P(2.5): 0.9163', 'Error en los nodos: 0.0000'].join('\n'),
    );
  });

  it('omite la línea del método cuando no se conoce', () => {
    const texto = textoResultadoM3ParaCopiar('  ', respuesta);

    expect(texto.startsWith('Método:')).toBeFalse();
    expect(texto.startsWith('P(2.5):')).toBeTrue();
  });

  it('no incluye datos que no están visibles en la tarjeta', () => {
    const texto = textoResultadoM3ParaCopiar('Mínimos cuadrados', {
      exito: true,
      resultado: 'ŷ(6) = 4.3',
      conclusion: 'La recta representa la tendencia.',
    });

    expect(texto).toContain('Resultado: ŷ(6) = 4.3');
    expect(texto).not.toContain('representa la tendencia');
  });
});
