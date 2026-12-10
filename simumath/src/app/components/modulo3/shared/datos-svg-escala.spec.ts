import {
  VIEW_M3,
  baseLagrangeNumericaTex,
  baseLagrangeTex,
  curvaFuncionPath,
  escalaDatosSvg,
  fmtM3,
  polinomioATex,
  rectaATex,
  texNumM3,
} from './datos-svg-escala';

describe('Utilidades SVG y KaTeX del Módulo 3', () => {
  it('genera escala finita sin NaN ni Infinity incluso con valores constantes', () => {
    const escala = escalaDatosSvg(1, 5, [3, 3, 3]);
    expect(Number.isFinite(escala.px(3))).toBeTrue();
    expect(Number.isFinite(escala.py(3))).toBeTrue();
    expect(escala.px(1)).toBeCloseTo(VIEW_M3.izq, 4);
    expect(escala.px(5)).toBeCloseTo(VIEW_M3.der, 4);
    expect(escala.marcasX.length).toBeGreaterThanOrEqual(2);
    expect(escala.marcasY.length).toBeGreaterThanOrEqual(2);
  });

  it('traza curvas SVG válidas y corta segmentos con valores no finitos', () => {
    const escala = escalaDatosSvg(0, 4, [0, 2]);
    const path = curvaFuncionPath((x) => (x === 2 ? Number.NaN : 0.5 * x), 0, 4, escala, 20);
    expect(path.startsWith('M')).toBeTrue();
    expect(path).not.toMatch(/NaN|Infinity/);
  });

  it('formatea polinomios, rectas y bases de Lagrange en LaTeX con \\frac y sin /', () => {
    const pTex = polinomioATex([1, 0, -2]);
    expect(pTex).toContain('P(x) = x^{2} - 2');

    const rTex = rectaATex(0.5, -1.25);
    expect(rTex).toContain('\\hat{y} = 0.5 - 1.25\\,x');

    const pts = [
      { x: 0, y: 1 },
      { x: 1, y: 3 },
      { x: 3, y: 13 },
    ];
    const baseSimb = baseLagrangeTex(pts, 1);
    const baseNum = baseLagrangeNumericaTex(pts, 1, 2, 0.5);
    expect(baseSimb).toContain('\\frac{');
    expect(baseSimb).not.toContain('/');
    expect(baseNum).toContain('\\frac{');
    expect(baseNum).not.toContain('/');
    expect(fmtM3(-0.00002, 4)).toContain('−');
    expect(texNumM3(-0.00002, 4)).toContain('\\times 10^{');
  });
});
