import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter, map } from 'rxjs';
import { AppFooter } from '../../shared/layout/app-footer/app-footer';

/**
 * Módulo 2 — Sistemas de Ecuaciones Lineales.
 *
 * Layout común de las pantallas del módulo. Cada pantalla se administra su
 * propio encabezado (hero en `/modulo2/inicio`, cabecera con migas en
 * `/modulo2/tipos/:familia` y pestañas propias en cada método):
 *
 * · La Pantalla A (`/modulo2/inicio`) trae su propio hero navy a todo el
 *   ancho y administra su centrado interno.
 * · La lista por familia y la página de cada método se muestran dentro del
 *   ancho máximo del portal, con el padding habitual.
 */
@Component({
  selector: 'app-modulo2',
  standalone: true,
  imports: [RouterOutlet, AppFooter],
  templateUrl: './modulo2.html',
  styleUrl: './modulo2.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Modulo2 {
  private readonly router = inject(Router);

  /** URL actual como señal real: `router.url` es plana y no reacciona. */
  private readonly urlActual = toSignal(
    this.router.events.pipe(
      filter((e): e is NavigationEnd => e instanceof NavigationEnd),
      map((e) => e.urlAfterRedirects),
    ),
    { initialValue: this.router.url },
  );

  /** La landing trae su propio hero: el contenido va a todo el ancho. */
  readonly libre = computed(() => (this.urlActual() ?? '').includes('/inicio'));
}
