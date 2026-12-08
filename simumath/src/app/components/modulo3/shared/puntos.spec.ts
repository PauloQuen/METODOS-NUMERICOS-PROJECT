import { formatearPuntos, parsearPuntos } from './puntos';

describe('parsearPuntos', () => {
  it('lee pares separados por punto y coma', () => {
    expect(parsearPuntos('1, 0; 2, 0.6931; 3, 1.0986')).toEqual({
      puntos: [
        { x: 1, y: 0 },
        { x: 2, y: 0.6931 },
        { x: 3, y: 1.0986 },
      ],
    });
  });

  it('lee un par por línea, como se escribe en el área de texto', () => {
    const resultado = parsearPuntos('1, 0\n2, 0.6931\n3, 1.0986');

    expect(resultado.error).toBeUndefined();
    expect(resultado.puntos).toEqual([
      { x: 1, y: 0 },
      { x: 2, y: 0.6931 },
      { x: 3, y: 1.0986 },
    ]);
  });

  it('admite líneas con x e y separadas por espacio', () => {
    const resultado = parsearPuntos('1 0\n2 0.6931\n3 1.0986');

    expect(resultado.error).toBeUndefined();
    expect(resultado.puntos).toEqual([
      { x: 1, y: 0 },
      { x: 2, y: 0.6931 },
      { x: 3, y: 1.0986 },
    ]);
  });

  it('lee la notación con paréntesis y comas', () => {
    const resultado = parsearPuntos('(1, 0), (2, 0.6931), (3, 1.0986)');

    expect(resultado.error).toBeUndefined();
    expect(resultado.puntos).toEqual([
      { x: 1, y: 0 },
      { x: 2, y: 0.6931 },
      { x: 3, y: 1.0986 },
    ]);
  });

  it('acepta una mezcla de punto y coma y saltos de línea', () => {
    const resultado = parsearPuntos('1, 0; 2, 0.6931\n3, 1.0986');

    expect(resultado.error).toBeUndefined();
    expect(resultado.puntos.length).toBe(3);
  });

  it('explica cuando no hay puntos', () => {
    const resultado = parsearPuntos('   ');

    expect(resultado.puntos).toEqual([]);
    expect(resultado.error).toContain('al menos 2 puntos');
  });

  it('explica cuando un par no tiene dos números', () => {
    const resultado = parsearPuntos('1, 0\n2, 0.6931, 9\n3, 1.0986');

    expect(resultado.puntos).toEqual([]);
    expect(resultado.error).toContain('No entendí el par');
  });

  it('exige al menos dos puntos', () => {
    const resultado = parsearPuntos('1, 0');

    expect(resultado.puntos).toEqual([]);
    expect(resultado.error).toBe('Se necesitan al menos 2 puntos.');
  });
});

describe('formatearPuntos', () => {
  it('produce un texto que parsearPuntos vuelve a leer', () => {
    const puntos = [
      { x: 1, y: 0 },
      { x: 2, y: 0.6931 },
      { x: 3, y: 1.0986 },
    ];

    expect(parsearPuntos(formatearPuntos(puntos)).puntos).toEqual(puntos);
  });
});
