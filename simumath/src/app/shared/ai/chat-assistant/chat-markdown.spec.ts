import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { ChatMarkdown } from './chat-markdown';

/**
 * Prueba de integración del componente: monta `app-chat-markdown` con una
 * respuesta típica del modelo y verifica el DOM real (no solo el string),
 * incluyendo que KaTeX se inserta y que el contenido peligroso se elimina.
 */
describe('ChatMarkdown', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChatMarkdown],
      providers: [provideZonelessChangeDetection()],
    }).compileComponents();
  });

  it('pinta Markdown y fórmulas KaTeX en el DOM', () => {
    const fixture = TestBed.createComponent(ChatMarkdown);
    fixture.componentRef.setInput(
      'texto',
      '### Hola\n\n**fuerte** y *suave*\n\n- uno\n- dos\n\n$E = mc^2$\n\n$$\\int_0^1 x\\,dx$$',
    );
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('.chat-md h3')).toBeTruthy();
    expect(el.querySelector('.chat-md strong')).toBeTruthy();
    expect(el.querySelector('.chat-md em')).toBeTruthy();
    expect(el.querySelectorAll('.chat-md li').length).toBe(2);
    expect(el.querySelector('.katex')).toBeTruthy();
    expect(el.querySelector('.katex-display')).toBeTruthy();
  });

  it('no inyecta scripts del modelo', () => {
    const fixture = TestBed.createComponent(ChatMarkdown);
    fixture.componentRef.setInput('texto', '<script>window.__hack = true</script>hola');
    fixture.detectChanges();

    const el = fixture.nativeElement as HTMLElement;
    expect(el.querySelector('script')).toBeNull();
    expect((window as unknown as { __hack?: boolean }).__hack).toBeUndefined();
    expect(el.textContent).toContain('hola');
  });
});
