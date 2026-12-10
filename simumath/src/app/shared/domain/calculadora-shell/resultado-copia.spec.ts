import { textoResultadoParaCopiar } from './resultado-copia';
import type { RespuestaCalculadora } from '../../models/metodo.model';

describe('textoResultadoParaCopiar', () => {
  const respuesta: RespuestaCalculadora = {
    exito: true,
    raiz: '1.52137971',
    iteraciones: 3,
    error: '0.0000001',
    conclusion: 'La raíz aproximada es 1.52137971.',
  };

  it('incluye método, valores y las mismas etiquetas que se ven en pantalla', () => {
    expect(textoResultadoParaCopiar('Newton-Raphson', respuesta)).toBe(
      [
        'Método: Newton-Raphson',
        'Raíz aproximada: 1.52137971',
        'Iteraciones: 3',
        'Error final: 0.0000001',
      ].join('\n'),
    );
  });

  it('conserva el texto formateado sin recortar ni redondear', () => {
    const texto = textoResultadoParaCopiar('Gauss', {
      exito: true,
      solucion: '(2.000000, -1.500000)',
      conteo: 4,
      etiquetaConteo: 'Pasos',
      error: '1.2e-9',
      conclusion: 'Sistema resuelto.',
    });

    expect(texto).toContain('Solución del sistema: (2.000000, -1.500000)');
    expect(texto).toContain('Pasos: 4');
    expect(texto).toContain('Error final: 1.2e-9');
  });

  it('omite la línea del método cuando no se conoce', () => {
    const texto = textoResultadoParaCopiar('  ', respuesta);
    expect(texto.startsWith('Método:')).toBeFalse();
    expect(texto.startsWith('Raíz aproximada:')).toBeTrue();
  });

  it('copia una integral y su medida complementaria con sus propios rótulos', () => {
    expect(textoResultadoParaCopiar('Regla del trapecio', {
      exito: true,
      resultado: '0.343750',
      etiquetaResultado: 'I ≈',
      bondad: '0.010417',
      detalleBondad: '(3.13%)',
      etiquetaBondad: 'Error absoluto',
      anchoPaso: '0.250000',
      conclusion: '',
    })).toBe([
      'Método: Regla del trapecio',
      'I ≈: 0.343750',
      'Error absoluto: 0.010417 (3.13%)',
      'Ancho de cada subintervalo h: 0.250000',
    ].join('\n'));
  });
});
