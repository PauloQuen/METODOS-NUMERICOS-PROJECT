import {
  ChangeDetectionStrategy,
  Component,
  ViewEncapsulation,
  computed,
  inject,
  input,
} from '@angular/core';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import { renderMarkdown } from './markdown-renderer';

/**
 * Pinta una respuesta del asistente con formato: Markdown + fórmulas KaTeX.
 *
 * El HTML lo produce `renderMarkdown()`, que **sanea** el contenido del modelo
 * (DOMPurify: sin enlaces, scripts ni imágenes) y añade KaTeX ya confiable.
 * Por eso aquí se marca como `SafeHtml` para que Angular no vuelva a sanear
 * (borraría los `style` de espaciado de KaTeX y la fórmula quedaría rota).
 *
 * `ViewEncapsulation.None` + prefijo `.chat-md`: los estilos deben alcanzar el
 * HTML inyectado por `innerHTML` (que no lleva el atributo de scoping de
 * Angular). Todo va bajo `.chat-md` para no filtrar estilos al resto de la app.
 */
@Component({
  selector: 'app-chat-markdown',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  encapsulation: ViewEncapsulation.None,
  template: `<div class="chat-md" [innerHTML]="html()"></div>`,
  styles: [
    `
      .chat-md {
        line-height: 1.6;
        overflow-wrap: anywhere;
      }
      .chat-md > :first-child {
        margin-top: 0;
      }
      .chat-md > :last-child {
        margin-bottom: 0;
      }
      .chat-md p {
        margin: 0 0 0.6em;
      }
      .chat-md h1,
      .chat-md h2,
      .chat-md h3,
      .chat-md h4,
      .chat-md h5,
      .chat-md h6 {
        margin: 0.85em 0 0.4em;
        line-height: 1.25;
        font-weight: 700;
      }
      .chat-md h1 {
        font-size: 1.3rem;
      }
      .chat-md h2 {
        font-size: 1.18rem;
      }
      .chat-md h3 {
        font-size: 1.08rem;
      }
      .chat-md h4,
      .chat-md h5,
      .chat-md h6 {
        font-size: 1rem;
      }
      .chat-md ul,
      .chat-md ol {
        margin: 0 0 0.6em;
        padding-left: 1.4em;
      }
      .chat-md li {
        margin: 0.2em 0;
      }
      .chat-md li > p {
        margin: 0;
      }
      .chat-md strong {
        font-weight: 700;
      }
      .chat-md em {
        font-style: italic;
      }
      .chat-md code {
        padding: 0.05em 0.35em;
        border: 1px solid var(--c-borde-suave);
        border-radius: var(--r-sm);
        background: var(--c-fondo);
        font-family: ui-monospace, sfmono-regular, menlo, monospace;
        font-size: 0.9em;
        overflow-wrap: anywhere;
      }
      .chat-md pre {
        margin: 0 0 0.6em;
        padding: var(--e-3);
        border: 1px solid var(--c-borde-suave);
        border-radius: var(--r-sm);
        background: var(--c-fondo);
        overflow-x: auto;
      }
      .chat-md pre code {
        padding: 0;
        border: 0;
        background: none;
        font-size: 0.85em;
      }
      .chat-md blockquote {
        margin: 0 0 0.6em;
        padding: 0.2em 0 0.2em var(--e-3);
        border-left: 3px solid var(--c-primario);
        color: var(--c-texto-suave);
      }
      .chat-md hr {
        margin: 0.9em 0;
        border: 0;
        border-top: 1px solid var(--c-borde-suave);
      }
      .chat-md table {
        display: block;
        width: 100%;
        margin: 0 0 0.6em;
        border-collapse: collapse;
        font-size: 0.95em;
        overflow-x: auto;
      }
      .chat-md th,
      .chat-md td {
        padding: 0.3em 0.55em;
        border: 1px solid var(--c-borde-suave);
        text-align: left;
      }
      .chat-md th {
        background: var(--c-fondo);
        font-weight: 600;
      }
      .chat-md .katex {
        font-size: 1.02em;
      }
      .chat-md .katex-display {
        margin: 0.45em 0;
        padding: 0.1em 0;
        overflow-x: auto;
        overflow-y: hidden;
      }
    `,
  ],
})
export class ChatMarkdown {
  readonly texto = input.required<string>();

  private readonly sanitizer = inject(DomSanitizer);

  readonly html = computed<SafeHtml>(() =>
    this.sanitizer.bypassSecurityTrustHtml(renderMarkdown(this.texto())),
  );
}
