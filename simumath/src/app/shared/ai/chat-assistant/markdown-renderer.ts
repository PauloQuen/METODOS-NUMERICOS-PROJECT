import DOMPurify from 'dompurify';
import katex from 'katex';
import { Marked } from 'marked';

/**
 * RENDERIZADOR DE RESPUESTAS DE LA IA → HTML SEGURO + KATEX.
 *
 * El modelo responde en Markdown (títulos, negritas, listas, citas, código)
 * y con fórmulas LaTeX entre `$…$` (en línea) o `$$…$$` (bloque). Aquí se
 * convierte todo a un único HTML listo para `[innerHTML]`.
 *
 * ── Seguridad (lo importante) ─────────────────────────────────────────
 * 1. El Markdown se pasa por **DOMPurify** (`FORBID_TAGS` quita enlaces,
 *    imágenes, scripts, iframes, formularios…). Así, aunque el modelo
 *    devolviera HTML o `[texto](javascript:…)`, no se ejecuta nada.
 * 2. Los `href`/`src`/`style` del modelo se descartan; no hay navegación
 *    ni estilos inyectados.
 * 3. KaTeX se renderiza con `trust: false` (sin `\href`, `\html`, etc.) y
 *    su salida se inserta **después** de sanear, porque la genera la propia
 *    librería (texto ya escapado). Es el mismo criterio que `MathFormula`.
 * 4. Por eso el resultado se puede marcar como confiable en el componente.
 *
 * Nada de lo que escribe el modelo se ejecuta ni navega.
 */

const marcado = new Marked({ gfm: true, breaks: true });

const OPCIONES_KATEX: katex.KatexOptions = {
  throwOnError: false,
  strict: 'ignore',
  trust: false,
  output: 'html',
};

/** Qué se le prohíbe a DOMPurify (defensa en profundidad por si el modelo
 *  intenta colar HTML). Se eliminan enlaces e imágenes: el asistente no
 *  debe producir hipervínculos. */
const PROHIBIDOS = {
  FORBID_TAGS: [
    'a',
    'img',
    'script',
    'style',
    'iframe',
    'form',
    'input',
    'button',
    'textarea',
    'select',
    'object',
    'embed',
    'link',
    'meta',
  ],
  FORBID_ATTR: ['style', 'srcset', 'srcdoc'],
};

interface Formula {
  tex: string;
  display: boolean;
}

/** `\[ \]` → `$$ $$` y `\( \)` → `$ $` (variantes de LaTeX que a veces usa). */
function normalizarDelimitadores(texto: string): string {
  // Ojo: en `replace`, el reemplazo `'$$'` significa UN solo `$`. Por eso se
  // usan funciones que devuelven el literal `$$`.
  return texto
    .replace(/\\\[/g, () => '$$')
    .replace(/\\\]/g, () => '$$')
    .replace(/\\\(/g, () => '$')
    .replace(/\\\)/g, () => '$');
}

function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderFormula(formula: Formula): string {
  const tex = formula.tex.trim();
  if (!tex) return '';
  try {
    return katex.renderToString(tex, {
      ...OPCIONES_KATEX,
      displayMode: formula.display,
    });
  } catch {
    // TeX irrecuperable: al menos mostrarlo como texto, nunca romper.
    return `<code class="chat-md__tex">${escaparHtml(tex)}</code>`;
  }
}

/**
 * Convierte el texto crudo del modelo en HTML seguro con fórmulas KaTeX.
 * Sin enlaces, sin scripts, sin imágenes.
 */
export function renderMarkdown(entrada: string): string {
  if (!entrada || !entrada.trim()) return '';

  const formulas: Formula[] = [];
  const guardar = (tex: string, display: boolean): string => {
    const indice = formulas.push({ tex, display }) - 1;
    return `@@KATEX${indice}@@`;
  };

  let texto = normalizarDelimitadores(entrada);

  // 1) Fórmulas en bloque $$...$$ (pueden tener saltos de línea).
  texto = texto.replace(/\$\$([\s\S]+?)\$\$/g, (_c, tex: string) => guardar(tex, true));
  // 2) Fórmulas en línea $...$ (sin cruzar saltos de línea).
  texto = texto.replace(/\$([^$\n]+?)\$/g, (_c, tex: string) => guardar(tex, false));

  // 3) Markdown → HTML.
  const html = String(marcado.parse(texto));

  // 4) Saneado: fuera enlaces/scripts/estilos del modelo.
  const limpio = DOMPurify.sanitize(html, PROHIBIDOS);

  // 5) Reinyectar KaTeX (contenido confiable, generado por la librería).
  return limpio.replace(/@@KATEX(\d+)@@/g, (_c, i: string) => {
    const formula = formulas[Number(i)];
    return formula ? renderFormula(formula) : '';
  });
}
