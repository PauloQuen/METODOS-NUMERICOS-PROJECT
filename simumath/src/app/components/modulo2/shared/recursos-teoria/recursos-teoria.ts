import { ChangeDetectionStrategy, Component, input } from '@angular/core';

export type TipoRecursoAcademico = 'web' | 'documento' | 'video';

export interface RecursoAcademico {
  titulo: string;
  url: string;
  tipo: TipoRecursoAcademico;
  fuente: string;
  descripcion: string;
}

const ICONOS_RECURSO: Record<TipoRecursoAcademico, string> = {
  web: 'language',
  documento: 'menu_book',
  video: 'play_circle',
};

const ETIQUETAS_RECURSO: Record<TipoRecursoAcademico, string> = {
  web: 'Página web',
  documento: 'Libro / Documento',
  video: 'Video · YouTube',
};

/**
 * Sección final de enlaces académicos externos para ampliar la teoría
 * de los métodos numéricos del Módulo 2.
 */
@Component({
  selector: 'app-recursos-teoria',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (recursos().length > 0) {
      <section class="recursos-ampliar" aria-labelledby="recursos-ampliar-titulo">
        <h2 id="recursos-ampliar-titulo">Para ampliar</h2>
        <p class="subtitulo">{{ subtitulo() }}</p>
        <ul class="recursos">
          @for (recurso of recursos(); track recurso.url) {
            <li>
              <a class="recurso" [href]="recurso.url" target="_blank" rel="noopener noreferrer">
                <span class="recurso__tope">
                  <span class="material-symbols-outlined recurso__tipo-icono" aria-hidden="true">{{ icono(recurso.tipo) }}</span>
                  <span>{{ etiqueta(recurso.tipo) }}</span>
                  <span class="recurso__fuente">· {{ recurso.fuente }}</span>
                </span>
                <span class="recurso__titulo">{{ recurso.titulo }}</span>
                <span class="recurso__descripcion">{{ recurso.descripcion }}</span>
              </a>
            </li>
          }
        </ul>
      </section>
    }
  `,
  styles: `
    :host {
      display: block;
      min-width: 0;
    }

    h2 {
      margin: 0 0 var(--e-3);
      font-size: clamp(1.3rem, 3vw, 1.75rem);
      line-height: var(--t-linea-titulo);
      color: var(--c-texto);
    }

    .subtitulo {
      margin: 0 0 var(--e-5);
      max-width: 75ch;
      color: var(--c-texto-suave);
    }

    .recursos {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(min(100%, 260px), 1fr));
      gap: var(--e-3);
      margin: 0;
      padding: 0;
      list-style: none;
    }

    .recursos li {
      min-width: 0;
    }

    .recurso {
      display: flex;
      flex-direction: column;
      gap: var(--e-2);
      height: 100%;
      box-sizing: border-box;
      min-width: 0;
      padding: var(--e-4);
      color: inherit;
      text-decoration: none;
      background: var(--c-superficie);
      border: 1px solid var(--c-borde-suave);
      border-radius: var(--r-lg);
      transition:
        border-color 0.2s ease,
        box-shadow 0.2s ease,
        transform 0.2s ease;
    }

    .recurso:hover {
      transform: translateY(-2px);
      border-color: var(--c-primario);
      box-shadow: var(--shadow-sm, 0 4px 12px rgba(0, 0, 0, 0.06));
    }

    .recurso:focus-visible {
      outline: 3px solid var(--c-acento);
      outline-offset: 2px;
    }

    .recurso__tope {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.35rem;
      font-size: var(--t-xs);
      font-weight: 700;
      letter-spacing: 0.05em;
      text-transform: uppercase;
      color: var(--c-acento-oscuro);
    }

    .recurso__tipo-icono {
      flex-shrink: 0;
      font-size: 1.1rem;
      color: var(--c-primario);
    }

    .recurso__fuente {
      font-weight: 600;
      color: var(--c-texto-suave);
      text-transform: none;
      letter-spacing: normal;
    }

    .recurso__titulo {
      font-weight: 700;
      font-size: 1rem;
      line-height: 1.35;
      overflow-wrap: anywhere;
      color: var(--c-primario);
    }

    .recurso__descripcion {
      font-size: var(--t-xs);
      line-height: 1.55;
      color: var(--c-texto-suave);
    }

    @media (prefers-reduced-motion: reduce) {
      .recurso {
        transition: none;
      }

      .recurso:hover {
        transform: none;
      }
    }
  `,
})
export class RecursosTeoria {
  readonly recursos = input.required<readonly RecursoAcademico[]>();
  readonly subtitulo = input(
    'Consulta páginas académicas, textos de referencia y clases en video para reforzar la teoría y practicar.',
  );

  protected icono(tipo: TipoRecursoAcademico): string {
    return ICONOS_RECURSO[tipo];
  }

  protected etiqueta(tipo: TipoRecursoAcademico): string {
    return ETIQUETAS_RECURSO[tipo];
  }
}
