import {
  Component,
  DestroyRef,
  TemplateRef,
  computed,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { FormField } from '../../ui/form-field/form-field';
import { UiCard } from '../../ui/ui-card/ui-card';
import type { CampoCalculadora, RespuestaCalculadora } from '../../models/metodo.model';
import { textoResultadoParaCopiar } from './resultado-copia';

/**
 * Panel de entrada y respuesta de una calculadora de método.
 *
 * ── Qué sabe y qué no sabe ───────────────────────────────────────────
 * NO sabe qué método está corriendo. Solo dibuja los campos que le
 * pasan, guarda lo que el alumno escribe y avisa cuándo aprieta Calcular
 * o Limpiar. El componente de cada método es el que recibe esos valores,
 * corre SU algoritmo y devuelve la respuesta.
 *
 * Es la diferencia entre "el formulario" y "la matemática": el formulario
 * es siempre igual, la matemática cambia en cada método.
 */
@Component({
  selector: 'app-calculadora-shell',
  standalone: true,
  imports: [FormField, NgTemplateOutlet, UiCard],
  templateUrl: './calculadora-shell.html',
  styleUrl: './calculadora-shell.scss',
})
export class CalculadoraShell {
  /** Los campos a mostrar, definidos por el método. */
  readonly campos = input<CampoCalculadora[]>([]);

  /**
   * Lo que el alumno escribió, con la clave de cada campo.
   *
   * Es un `model` (dos direcciones) para que el componente del método
   * pueda precargar valores o limpiarlos sin romper el binding.
   */
  readonly valores = model<Record<string, string>>({});

  /**
   * Precarga los `valorInicial` de los campos, una sola vez.
   *
   * Sin esto, `CampoCalculadora.valorInicial` sería configuración muerta:
   * el formulario abriría en blanco aunque cada campo declare con qué
   * valor debería arrancar. Y el alumno vería una pantalla vacía con un
   * botón que sí funciona, lo cual es peor que no prellenar.
   *
   * Solo se precarga si `valores` sigue vacío. Así el padre puede
   * mandar sus propios valores con `[valores]`, y "Limpiar" (que vacía
   * el registro) vuelve a dejar los defaults, que es lo esperado.
   *
   * Va en un `effect` porque depende de un `input`, que no existe
   * durante el constructor. La guarda del principio evita el bucle:
   * al escribir, `valores` deja de estar vacío y el efecto sale.
   */
  private readonly precargar = effect(() => {
    const campos = this.campos();
    if (Object.keys(this.valores()).length > 0 || campos.length === 0) return;

    const inicial: Record<string, string> = {};
    for (const campo of campos) {
      inicial[campo.key] = campo.valorInicial;
    }
    this.valores.set(inicial);
  });

  /** La respuesta ya calculada, o null si todavía no calculó. */
  readonly respuesta = input<RespuestaCalculadora | null>(null);

  /** Permite montar la misma respuesta en otro lugar de la calculadora. */
  readonly mostrarRespuesta = input(true);
  /** Muestra la respuesta sin el formulario ni una tarjeta exterior. */
  readonly soloRespuesta = input(false);
  readonly plantillaRespuesta = viewChild<TemplateRef<unknown>>('detalleRespuesta');

  /** Nombre visible del método, para identificarlo al copiar el resultado. */
  readonly metodo = input('');

  /** Estado discreto del intento de copia. */
  readonly estadoCopia = signal<'inactivo' | 'copiado' | 'error'>('inactivo');

  readonly mensajeCopia = computed(() => {
    switch (this.estadoCopia()) {
      case 'copiado':
        return 'Resultado copiado';
      case 'error':
        return 'No se pudo copiar. Seleccioná el resultado y copialo manualmente.';
      default:
        return '';
    }
  });

  private temporizadorCopia: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      if (this.temporizadorCopia) clearTimeout(this.temporizadorCopia);
    });
  }

  /** El alumno apretó Calcular: se le pasa todo lo que escribió. */
  readonly calcular = output<Record<string, string>>();

  /** El alumno apretó Limpiar. */
  readonly limpiar = output<void>();

  /** Un campo cambió. Se emite por si el método quiere reaccionar. */
  readonly valorCambiado = output<{ clave: string; valor: string }>();

  /** Valor de un campo, o cadena vacía si el alumno no escribió nada. */
  protected valorDe(clave: string): string {
    return this.valores()[clave] ?? '';
  }

  protected alCambiar(clave: string, valor: string): void {
    this.valores.update((v) => ({ ...v, [clave]: valor }));
    this.valorCambiado.emit({ clave, valor });
  }

  /** Solo se ofrece copiar cuando hay un resultado visible y exitoso. */
  protected puedeCopiar(r: RespuestaCalculadora): boolean {
    return r.exito && Boolean(r.raiz || r.solucion || r.resultado);
  }

  /** Copia el resultado tal como se muestra, sin recalcular ni reformatear. */
  protected async copiar(r: RespuestaCalculadora): Promise<void> {
    if (!this.puedeCopiar(r)) return;

    try {
      const portapapeles = navigator.clipboard;
      if (!portapapeles) throw new Error('Portapapeles no disponible');
      await portapapeles.writeText(textoResultadoParaCopiar(this.metodo(), r));
      this.estadoCopia.set('copiado');
    } catch {
      this.estadoCopia.set('error');
    }

    this.programarFinDelAviso();
  }

  private programarFinDelAviso(): void {
    if (this.temporizadorCopia) clearTimeout(this.temporizadorCopia);
    this.temporizadorCopia = setTimeout(() => {
      this.estadoCopia.set('inactivo');
      this.temporizadorCopia = undefined;
    }, 2500);
  }

  protected alCalcular(): void {
    this.calcular.emit({ ...this.valores() });
  }

  protected alLimpiar(): void {
    this.limpiar.emit();
  }
}
