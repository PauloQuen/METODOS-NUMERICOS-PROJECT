import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { AI_CONFIG } from '../ai.config';
import { ChatService } from '../chat.service';
import { ChatAssistant } from './chat-assistant';

describe('ChatAssistant', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ChatAssistant],
      providers: [provideZonelessChangeDetection(), provideRouter([])],
    }).compileComponents();
  });

  it('muestra el lanzador cerrado y abre el panel al pulsarlo', () => {
    const fixture = TestBed.createComponent(ChatAssistant);
    fixture.detectChanges();

    const lanzador: HTMLButtonElement =
      fixture.nativeElement.querySelector('.chat-fab');

    expect(lanzador).toBeTruthy();
    expect(lanzador.getAttribute('aria-expanded')).toBe('false');
    expect(fixture.nativeElement.querySelector('#chat-panel')).toBeNull();

    lanzador.click();
    fixture.detectChanges();

    expect(fixture.componentInstance.abierto()).toBeTrue();
    expect(fixture.nativeElement.querySelector('#chat-panel')).toBeTruthy();
  });

  it('avisa en la cabecera cuando responde el respaldo por fallo del backend', async () => {
    const original = AI_CONFIG.enabled;
    AI_CONFIG.enabled = true;

    TestBed.overrideProvider(ChatService, {
      useValue: {
        send: async () => ({
          content: 'El asistente de IA no está disponible en este momento.',
          demo: true,
          respaldo: true,
        }),
      },
    });

    try {
      const fixture = TestBed.createComponent(ChatAssistant);
      fixture.detectChanges();
      (fixture.nativeElement.querySelector('.chat-fab') as HTMLButtonElement).click();
      fixture.detectChanges();

      await fixture.componentInstance.enviar('¿Qué es Simpson?');
      fixture.detectChanges();

      expect(fixture.componentInstance.respaldo()).toBeTrue();
      const subtitulo = fixture.nativeElement.querySelector('.chat__subtitulo') as HTMLElement;
      expect(subtitulo.textContent).toContain('IA no disponible');
    } finally {
      AI_CONFIG.enabled = original;
    }
  });
});
