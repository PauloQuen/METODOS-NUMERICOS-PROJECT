import { renderMarkdown } from './markdown-renderer';

/**
 * El renderer convierte la respuesta del modelo (Markdown + LaTeX) en HTML
 * seguro con KaTeX. Estas pruebas corren en ChromeHeadless (Karma), que sí
 * tiene DOM, así que DOMPurify y KaTeX funcionan como en el navegador real.
 */
describe('renderMarkdown', () => {
  it('convierte Markdown básico a HTML', () => {
    const html = renderMarkdown('### Título\n\n**negrita** y *cursiva*\n\n* uno\n* dos');

    expect(html).toContain('<h3>Título</h3>');
    expect(html).toContain('<strong>negrita</strong>');
    expect(html).toContain('<em>cursiva</em>');
    expect(html).toContain('<ul>');
    expect(html).toContain('<li>uno</li>');
  });

  it('renderiza fórmulas en línea y en bloque con KaTeX', () => {
    const enLinea = renderMarkdown('El error es $E_a = |x - x^*|$.');
    expect(enLinea).toContain('class="katex"');
    expect(enLinea).not.toContain('$E_a');

    const bloque = renderMarkdown('$$E_r = \\frac{|x-x^*|}{|x|}$$');
    expect(bloque).toContain('katex-display');
  });

  it('acepta los delimitadores \\( \\) y \\[ \\]', () => {
    expect(renderMarkdown('a \\(x^2\\) b')).toContain('class="katex"');
    expect(renderMarkdown('\\[x^2\\]')).toContain('katex-display');
  });

  it('elimina enlaces y scripts del modelo (seguridad)', () => {
    const html = renderMarkdown('[peligro](javascript:alert(1)) <script>alert(2)</script>');

    expect(html).not.toContain('<script');
    expect(html).not.toContain('<a ');
    expect(html).not.toContain('javascript:');
    // El texto se conserva, pero sin enlace clickeable.
    expect(html).toContain('peligro');
  });

  it('no rompe con TeX inválido', () => {
    expect(() => renderMarkdown('$\\frac{a}$')).not.toThrow();
  });

  it('devuelve cadena vacía si no hay contenido', () => {
    expect(renderMarkdown('   ')).toBe('');
  });
});
