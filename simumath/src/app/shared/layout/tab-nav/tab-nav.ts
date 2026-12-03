import { Component, ElementRef, effect, input, viewChild, viewChildren } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface TabItem {
  label: string;
  /** Ruta relativa dentro del módulo (data-path). */
  path: string;
}

/**
 * Navegación por pestañas entre secciones del módulo.
 * Sticky (top 0) para no perder el contexto al scrollear.
 * Variantes: 'pill' (control segmentado) o 'flat' (fila simple).
 *
 * Antes las pestañas eran `<a href="#">` con un evento: no se podían abrir
 * en otra pestaña y el enlace no tenía destino. Ahora son enlaces reales
 * (`routerLink`), con `aria-current="page"` en la sección activa.
 */
@Component({
  selector: 'app-tab-nav',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './tab-nav.html',
  styleUrl: './tab-nav.scss',
})
export class TabNav {
  readonly tabs = input<TabItem[]>([]);
  readonly activeTab = input('');
  readonly variant = input<'pill' | 'flat'>('pill');
  /** Prefijo de las rutas, por ejemplo `/modulo1`. */
  readonly base = input('');

  private readonly nav = viewChild<ElementRef<HTMLElement>>('nav');
  private readonly enlaces = viewChildren<ElementRef<HTMLAnchorElement>>('tab');

  constructor() {
    /*
     * En pantallas angostas la fila se desplaza en horizontal. Al cambiar
     * de sección, la pestaña activa puede quedar fuera de la vista; este
     * efecto mueve solo el carrusel (no la página) para dejarla centrada.
     */
    effect(() => {
      const indice = this.tabs().findIndex((tab) => tab.path === this.activeTab());
      const enlace = this.enlaces()[indice]?.nativeElement;
      const carrusel = this.nav()?.nativeElement;
      if (!enlace || !carrusel || typeof window === 'undefined') return;
      if (!window.matchMedia('(max-width: 768px)').matches) return;

      const cajaNav = carrusel.getBoundingClientRect();
      const cajaTab = enlace.getBoundingClientRect();
      const desplazamiento =
        cajaTab.left - cajaNav.left - (cajaNav.width - cajaTab.width) / 2;

      carrusel.scrollTo({
        left: Math.max(0, carrusel.scrollLeft + desplazamiento),
        behavior: 'auto',
      });
    });
  }

  isActive(path: string): boolean {
    return path === this.activeTab();
  }
}
