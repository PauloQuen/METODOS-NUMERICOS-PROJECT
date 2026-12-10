import { ChatService } from './chat.service';
import { AI_CONFIG } from './ai.config';

/**
 * Las pruebas fijan el modo explícitamente en cada bloque para no depender del
 * valor por defecto de `AI_CONFIG` (que cambia entre local y producción):
 * el bloque base fuerza demo y el bloque "modo real" activa `enabled`.
 */
describe('ChatService', () => {
  beforeEach(() => {
    AI_CONFIG.enabled = false;
  });

  it('responde en modo demo y sugiere la página de un tema conocido', async () => {
    const servicio = new ChatService();

    const respuesta = await servicio.send([
      { role: 'user', content: '¿Qué es bisección?' },
    ]);

    expect(respuesta.demo).toBeTrue();
    expect(respuesta.respaldo).toBeUndefined();
    expect(respuesta.content.toLowerCase()).toContain('bisección');
    expect(respuesta.accion?.ruta).toBe('/modulo1/tipos/cerrados/biseccion');
  });

  it('en modo demo pide una aclaración si no reconoce el tema', async () => {
    const servicio = new ChatService();

    const respuesta = await servicio.send([
      { role: 'user', content: 'contame un chiste' },
    ]);

    expect(respuesta.demo).toBeTrue();
    expect(respuesta.content.toLowerCase()).toContain('modo demo');
    expect(respuesta.accion).toBeUndefined();
  });

  describe('modo real (backend)', () => {
    beforeEach(() => {
      AI_CONFIG.enabled = true;
    });

    afterEach(() => {
      AI_CONFIG.enabled = false;
    });

    it('descarta el saludo inicial del asistente y envía historial que inicia en usuario', async () => {
      const fetchEspia = spyOn(globalThis, 'fetch').and.resolveTo(
        new Response(JSON.stringify({ reply: 'Hola desde el modelo' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

      const servicio = new ChatService();
      const respuesta = await servicio.send([
        { role: 'assistant', content: '¡Hola! ¿En qué te ayudo?' },
        { role: 'user', content: '¿Qué es Simpson?' },
      ]);

      expect(respuesta.demo).toBeFalse();
      expect(respuesta.content).toBe('Hola desde el modelo');

      const cuerpo = JSON.parse(fetchEspia.calls.mostRecent().args[1]!.body as string) as {
        messages: Array<{ role: string; content: string }>;
      };
      expect(cuerpo.messages[0].role).toBe('user');
      expect(cuerpo.messages.length).toBe(1);
    });

    it('cae a modo demo si el backend responde 4xx/5xx', async () => {
      spyOn(globalThis, 'fetch').and.resolveTo(
        new Response(JSON.stringify({ detail: 'Falta GEMINI_API_KEY en el servidor.' }), {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

      const servicio = new ChatService();
      const respuesta = await servicio.send([
        { role: 'user', content: '¿Qué es Simpson?' },
      ]);

      expect(respuesta.demo).toBeTrue();
      expect(respuesta.respaldo).toBeTrue();
      expect(respuesta.content.toLowerCase()).toContain('no está disponible');
      expect(respuesta.content.toLowerCase()).toContain('simpson');
    });

    it('cae a modo demo si la red falla', async () => {
      spyOn(globalThis, 'fetch').and.rejectWith(new TypeError('Failed to fetch'));

      const servicio = new ChatService();
      const respuesta = await servicio.send([{ role: 'user', content: 'hola' }]);

      expect(respuesta.demo).toBeTrue();
      expect(respuesta.respaldo).toBeTrue();
    });

    it('cae a modo demo si la respuesta del backend es inválida', async () => {
      spyOn(globalThis, 'fetch').and.resolveTo(
        new Response(JSON.stringify({ reply: '   ' }), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

      const servicio = new ChatService();
      const respuesta = await servicio.send([{ role: 'user', content: 'hola' }]);

      expect(respuesta.demo).toBeTrue();
      expect(respuesta.respaldo).toBeTrue();
    });

    it('no reintenta el backend mientras dura el enfriamiento', async () => {
      const fetchEspia = spyOn(globalThis, 'fetch').and.resolveTo(
        new Response('{}', {
          status: 500,
          headers: { 'Content-Type': 'application/json' },
        }),
      );

      const servicio = new ChatService();
      await servicio.send([{ role: 'user', content: 'hola' }]);
      const segunda = await servicio.send([{ role: 'user', content: 'otra pregunta' }]);

      expect(segunda.demo).toBeTrue();
      expect(segunda.respaldo).toBeTrue();
      expect(fetchEspia.calls.count()).toBe(1);
    });
  });
});
