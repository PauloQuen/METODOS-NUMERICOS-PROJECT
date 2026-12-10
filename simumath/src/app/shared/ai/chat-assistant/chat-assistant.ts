import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { RouterLink } from '@angular/router';
import { AI_CONFIG } from '../ai.config';
import { ChatAccion, ChatError, ChatRole, ChatService } from '../chat.service';
import { ChatMarkdown } from './chat-markdown';

/** Mensaje tal como lo pinta la UI (incluye id y estado demo). */
interface MensajeVista {
  id: number;
  role: ChatRole;
  content: string;
  demo: boolean;
  accion?: ChatAccion;
}

/**
 * ASISTENTE DE CHAT — BOTÓN FLOTANTE.
 *
 * ── Alcance ──────────────────────────────────────────────────────────
 * Se monta una sola vez en el componente raíz (`App`), de modo que el botón
 * flotante está disponible en todas las vistas del portal. Es autocontenido.
 *
 * ── Accesibilidad ────────────────────────────────────────────────────
 * El lanzador es un botón con `aria-expanded`/`aria-controls`. El panel es
 * un `dialog` no modal (no atrapa el foco, porque convive con la página),
 * la lista es un `role="log"` con `aria-live="polite"` y los errores se
 * anuncian con `role="alert"`. Escape cierra; Enter envía; Shift+Enter
 * hace salto de línea. Al cerrar, el foco vuelve al lanzador.
 *
 * ── Estado ───────────────────────────────────────────────────────────
 * Todo en signals (la app es zoneless). No usa `localStorage`: la
 * conversación vive solo en memoria, igual que el resto del portal.
 */
@Component({
  selector: 'app-chat-assistant',
  standalone: true,
  imports: [RouterLink, ChatMarkdown],
  templateUrl: './chat-assistant.html',
  styleUrl: './chat-assistant.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '(document:keydown.escape)': 'alEscape()',
  },
})
export class ChatAssistant {
  private readonly chat = inject(ChatService);

  private readonly entrada = viewChild<ElementRef<HTMLTextAreaElement>>('entrada');
  private readonly lista = viewChild<ElementRef<HTMLDivElement>>('lista');
  private readonly lanzador = viewChild<ElementRef<HTMLButtonElement>>('lanzador');

  /** Contador de ids para `track` en el @for. */
  private secuencia = 0;

  /** true si el modo demo está forzado por configuración (`enabled: false`). */
  readonly demoActivo = !AI_CONFIG.enabled;

  /**
   * true si la última respuesta vino del respaldo automático porque el
   * backend no respondió. Se muestra en la cabecera como aviso.
   */
  readonly respaldo = signal(false);

  readonly sugerencias: readonly string[] = [
    '¿Qué es bisección?',
    'Explícame Newton-Raphson',
    '¿Qué es la regla de Simpson?',
  ];

  readonly abierto = signal(false);
  readonly mensajes = signal<MensajeVista[]>([]);
  readonly texto = signal('');
  readonly enviando = signal(false);
  readonly error = signal<string | null>(null);

  readonly puedeEnviar = computed(() => this.texto().trim().length > 0 && !this.enviando());
  readonly mostrarSugerencias = computed(
    () => this.mensajes().every((m) => m.role !== 'user') && !this.enviando(),
  );

  alternar(): void {
    if (this.abierto()) this.cerrar();
    else this.abrir();
  }

  abrir(): void {
    if (this.abierto()) return;
    if (this.mensajes().length === 0) this.saludar();
    this.abierto.set(true);
    this.error.set(null);
    setTimeout(() => this.entrada()?.nativeElement.focus(), 0);
  }

  cerrar(): void {
    if (!this.abierto()) return;
    this.abierto.set(false);
    setTimeout(() => this.lanzador()?.nativeElement.focus(), 0);
  }

  alEscape(): void {
    this.cerrar();
  }

  reiniciar(): void {
    this.error.set(null);
    this.saludar();
    setTimeout(() => this.entrada()?.nativeElement.focus(), 0);
  }

  onInput(evento: Event): void {
    this.texto.set((evento.target as HTMLTextAreaElement).value);
  }

  onKeydown(evento: KeyboardEvent): void {
    if (evento.key === 'Enter' && !evento.shiftKey) {
      evento.preventDefault();
      void this.enviar();
    }
  }

  async enviar(sugerencia?: string): Promise<void> {
    const contenido = (sugerencia ?? this.texto()).trim();
    if (!contenido || this.enviando()) return;

    this.texto.set('');
    this.error.set(null);
    this.mensajes.update((m) => [
      ...m,
      { id: ++this.secuencia, role: 'user', content: contenido, demo: false },
    ]);
    this.enviando.set(true);
    this.bajar();

    try {
      const respuesta = await this.chat.send(
        this.mensajes().map(({ role, content }) => ({ role, content })),
      );
      this.respaldo.set(respuesta.respaldo === true);
      this.mensajes.update((m) => [
        ...m,
        {
          id: ++this.secuencia,
          role: 'assistant',
          content: respuesta.content,
          demo: respuesta.demo,
          accion: respuesta.accion,
        },
      ]);
    } catch (e) {
      this.error.set(
        e instanceof ChatError ? e.message : 'Ocurrió un error inesperado. Probá de nuevo.',
      );
    } finally {
      this.enviando.set(false);
      this.bajar();
      setTimeout(() => this.entrada()?.nativeElement.focus(), 0);
    }
  }

  private saludar(): void {
    const presentacion = this.demoActivo
      ? '¡Hola! Soy el asistente de Simumath. Puedo orientarte con los métodos del curso.\n\n' +
        'Estoy en modo demo: respondo con información fija del portal hasta que se conecte el backend de IA.'
      : '¡Hola! Soy el asistente de Simumath. Preguntame sobre cualquiera de los métodos del curso.';
    this.mensajes.set([
      { id: ++this.secuencia, role: 'assistant', content: presentacion, demo: this.demoActivo },
    ]);
  }

  /** Lleva el scroll de la lista al último mensaje. */
  private bajar(): void {
    setTimeout(() => {
      const el = this.lista()?.nativeElement;
      if (el) el.scrollTop = el.scrollHeight;
    }, 0);
  }
}
