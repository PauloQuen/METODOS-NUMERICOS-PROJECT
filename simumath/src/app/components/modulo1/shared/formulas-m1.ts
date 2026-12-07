/** Adaptador de presentación para el contenido histórico Unicode del Módulo 1.
 * No se usa para evaluar funciones. El TeX explícito entre $ tiene prioridad.
 */
export interface TramoFormula { texto: string; tex?: string; bloque?: boolean; }

const sub: Record<string, string> = Object.fromEntries(
  [...'₀₁₂₃₄₅₆₇₈₉ₙᵢₖ₊₋'].map((c, i) => [c, [...'0123456789nik+-'][i]]));
const sup: Record<string, string> = Object.fromEntries(
  [...'⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺'].map((c, i) => [c, [...'0123456789-+'][i]]));

export function texDeExpresion(texto: string): string {
  let t = texto.replace(/³√/g, '∛').replace(/−/g, '-')
    .replace(/[₀-₉ₙᵢₖ₊₋]+/g, s => `_{${[...s].map(c => sub[c]).join('')}}`)
    .replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g, s => `^{${[...s].map(c => sup[c]).join('')}}`)
    .replace(/\^\(([^()]*)\)/g, '^{$1}')
    .replace(/([fg])[′']/g, "$1^{\\prime}")
    .replace(/([fg])″/g, "$1^{\\prime\\prime}");
  // Convierte divisiones de átomos o grupos balanceados en fracciones.
  // Se hace antes de introducir macros TeX para no dividir sus argumentos.
  for (let n = 0; n < 30 && t.includes('/'); n++) {
    // Solo barra de división al nivel superior. Las barras dentro de
    // subíndices, potencias, funciones y paréntesis se dejan como operador
    // lineal; extraerlas como fracción puede desbalancear grupos anidados.
    let barra = -1, parentesisNivel = 0, llavesNivel = 0;
    for (let i = 0; i < t.length; i++) {
      if (t[i] === '(') parentesisNivel++;
      else if (t[i] === ')') parentesisNivel--;
      else if (t[i] === '{') llavesNivel++;
      else if (t[i] === '}') llavesNivel--;
      else if (t[i] === '/' && parentesisNivel === 0 && llavesNivel === 0) { barra = i; break; }
    }
    if (barra < 0) break;
    let izq = barra - 1, der = barra + 1;
    while (t[izq] === ' ') izq--;
    while (t[der] === ' ') der++;
    const finIzq = izq + 1, inicioDer = der;
    if (t[izq] === ')') {
      let nivel = 1; izq--;
      for (; izq >= 0 && nivel; izq--) { if (t[izq] === ')') nivel++; if (t[izq] === '(') nivel--; }
      izq++;
      const prefijo = t.slice(0, izq).match(/(?:cos|sin|sen|ln|log|[fg])$/);
      if (prefijo) izq -= prefijo[0].length;
    } else {
      while (izq >= 0 && /[a-zA-Z0-9_{}^.,]/.test(t[izq])) izq--;
      izq++;
    }
    const funcionDenominador = t.slice(der).match(/^(?:arccos|cos|sin|sen|tan|ln|log|exp|sqrt|[fg])(?=\()/);
    if (funcionDenominador) der += funcionDenominador[0].length;
    if (t[der] === '(') {
      let nivel = 1; der++;
      for (; der < t.length && nivel; der++) { if (t[der] === '(') nivel++; if (t[der] === ')') nivel--; }
    } else {
      while (der < t.length && /[a-zA-Z0-9_{}^.,]/.test(t[der])) der++;
    }
    if (izq === finIzq || der === inicioDer) break;
    const quitar = (s: string) => s.startsWith('(') && s.endsWith(')') ? s.slice(1, -1) : s;
    t = t.slice(0, izq) + `\\dfrac{${quitar(t.slice(izq, finIzq))}}{${quitar(t.slice(inicioDer, der))}}` + t.slice(der);
  }
  // Radicales con paréntesis balanceados, incluidos los radicales anidados.
  const radical = /(?:∛|³√|√|sqrt)\(/;
  for (let n = 0; n < 20; n++) {
    const m = radical.exec(t);
    if (!m) break;
    const inicio = m.index + m[0].length;
    let nivel = 1, fin = inicio;
    for (; fin < t.length && nivel; fin++) {
      if (t[fin] === '(') nivel++;
      if (t[fin] === ')') nivel--;
    }
    if (nivel) break;
    const orden = m[0].startsWith('∛') || m[0].startsWith('³') ? '[3]' : '';
    t = t.slice(0, m.index) + `\\sqrt${orden}{${t.slice(inicio, fin - 1)}}` + t.slice(fin);
  }
  t = t.replace(/∛([a-zA-ZΔ](?:\^\{[^{}]*\})?)/g, '\\sqrt[3]{$1}')
    .replace(/√([a-zA-ZΔ](?:\^\{[^{}]*\})?)/g, '\\sqrt{$1}')
    .replace(/\b(cos|sin|tan|ln|log|arccos|exp)\b/g, '\\$1')
    .replace(/\bsen\b/g, '\\sin')
    .replace(/Δ/g, '\\Delta ').replace(/λ/g, '\\lambda ')
    .replace(/ε/g, '\\varepsilon ').replace(/φ/g, '\\varphi ')
    .replace(/ω/g, '\\omega ').replace(/π/g, '\\pi ')
    .replace(/≤/g, '\\le ').replace(/≥/g, '\\ge ')
    .replace(/≠/g, '\\ne ').replace(/≈/g, '\\approx ')
    .replace(/[·×]/g, '\\cdot ').replace(/→/g, '\\to ')
    .replace(/←/g, '\\gets ').replace(/∞/g, '\\infty ');
  return t;
}

// Solo tokens matemáticos completos: no se buscan letras dentro de palabras.
const indice = '[₀-₉ₙᵢₖ₊₋⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]*';
const simple = '\\([^()\\n]*\\)';
const doble = `\\((?:[^()\\n]|${simple})*\\)`;
const parentesis = `\\((?:[^()\\n]|${doble})*\\)`;
const numero = '\\d+(?:[.,]\\d+)?(?:e[+-]?\\d+)?';
const variable = `[xyntabcdepqmruvkλΔεφωπ]${indice}(?:\\^${parentesis}|\\^[+-]?\\d+)?`;
const funcion = `(?:[fg][′'″]?|cos|sin|sen|tan|ln|log|exp|arccos|sqrt)${parentesis}`;
const atomo = `(?:${funcion}|(?:³√|[√∛])${parentesis}|${numero}${indice}(?:[xynt]${indice})?|${variable}|${parentesis}|(?:³√|[√∛])${variable})`;
const expresion = new RegExp(`(?<![\\p{L}\\p{N}])${atomo}(?:\\s*[+−\\-*/·×=<>≤≥≠≈→]\\s*${atomo})*(?![\\p{L}\\p{N}])`, 'gu');

export function separarFormulas(texto: string): TramoFormula[] {
  const salida: TramoFormula[] = [];
  // Primero se separa el TeX explícito; no se intenta volver a interpretarlo.
  for (const parte of texto.split(/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g)) {
    if (!parte) continue;
    if (parte.startsWith('$') && parte.endsWith('$')) {
      const bloque = parte.startsWith('$$');
      salida.push({ texto: parte, tex: parte.slice(bloque ? 2 : 1, bloque ? -2 : -1), bloque });
      continue;
    }
    let desde = 0;
    expresion.lastIndex = 0;
    for (const m of parte.matchAll(expresion)) {
      const valor = m[0];
      // Evita convertir prosa entre paréntesis, números aislados o letras sueltas.
      if (/[A-Za-zÁÉÍÓÚáéíóú]{4,}/.test(valor.replace(/\b(?:sqrt|arccos)\b/g, ''))
        || !/[=+−*/·×<>≤≥≠≈√∛₀-₉ₙᵢₖ⁰¹²³⁴⁵⁶⁷⁸⁹Δλ]|[fg][′']?\(|(?:cos|sin|sen|ln|log)\(/.test(valor)) continue;
      salida.push({ texto: parte.slice(desde, m.index) });
      salida.push({ texto: valor, tex: texDeExpresion(valor) });
      desde = m.index! + valor.length;
    }
    salida.push({ texto: parte.slice(desde) });
  }
  return salida.filter(s => s.texto !== '');
}
