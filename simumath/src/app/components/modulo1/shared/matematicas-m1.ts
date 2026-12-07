import { AfterViewInit, Directive, ElementRef, inject, NgZone, OnDestroy } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter, Subscription } from 'rxjs';
import katex from 'katex';
import { separarFormulas } from './formulas-m1';

/**
 * Presentación matemática limitada al árbol del Módulo 1.
 *
 * Se conservan los Text originales que Angular actualiza. El resultado KaTeX
 * se inserta al lado, sin reemplazar elementos, eventos ni formularios.
 * Así funciona también con textos dinámicos y soluciones de componentes
 * compartidos, sin cambiar su aspecto en los demás módulos.
 */
@Directive({ selector: '[appMatematicasM1]', standalone: true })
export class MatematicasM1 implements AfterViewInit, OnDestroy {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly zona = inject(NgZone);
  private readonly router = inject(Router);
  private observador?: MutationObserver;
  private navegacion?: Subscription;
  private frameNavegacion?: number;
  private readonly salidas = new Map<Text, { original: string; vista: HTMLElement }>();
  private readonly excluir = 'svg, math, script, style, pre, code, textarea, input, select, button, option, [contenteditable], .katex, .m1-formula, app-math, app-math-texto';

  ngAfterViewInit(): void {
    this.zona.runOutsideAngular(() => {
      this.observador = new MutationObserver(registros => {
        this.observador!.disconnect();
        for (const [texto, salida] of this.salidas) {
          if (!this.host.contains(texto)) { salida.vista.remove(); this.salidas.delete(texto); }
        }
        const actualizados = new Set<Text>();
        for (const r of registros) {
          if (r.type === 'characterData') actualizados.add(r.target as Text);
          else for (const nodo of r.addedNodes) this.recorrer(nodo);
        }
        for (const texto of actualizados) this.procesar(texto, true);
        this.observar();
      });
      // Primer recorrido: cubre la navegación inicial (NavigationEnd pudo
      // ocurrir antes de que se cree este componente padre).
      this.recorrer(this.host);
      this.observar();

      // Respaldo para navegación SPA y rutas lazy: el outlet puede terminar
      // de insertar/actualizar nodos después del primer recorrido del host.
      this.navegacion = this.router.events
        .pipe(filter((evento): evento is NavigationEnd => evento instanceof NavigationEnd))
        .subscribe(() => {
          if (this.frameNavegacion !== undefined) cancelAnimationFrame(this.frameNavegacion);
          this.frameNavegacion = requestAnimationFrame(() => {
            this.frameNavegacion = undefined;
            this.observador?.disconnect();
            this.recorrer(this.host, true);
            this.observar();
          });
        });
    });
  }
  private observar(): void {
    this.observador?.observe(this.host, { childList: true, characterData: true, subtree: true });
  }
  private recorrer(nodo: Node, revisarExistentes = false): void {
    if (nodo.nodeType === Node.TEXT_NODE) { this.procesar(nodo as Text, revisarExistentes); return; }
    if (!(nodo instanceof HTMLElement) || nodo.matches(this.excluir)) return;
    for (const hijo of [...nodo.childNodes]) this.recorrer(hijo, revisarExistentes);
  }
  private procesar(texto: Text, revisarExistente = false): void {
    if (!texto.parentElement || texto.parentElement.closest(this.excluir) || !this.host.contains(texto)) return;
    const anterior = this.salidas.get(texto);
    // El Text vacío es el ancla que mantiene Angular; lo vaciamos al renderizar
    // KaTeX, así que nunca se debe interpretar como una fórmula nueva.
    if (anterior && texto.data === '') return;
    const original = texto.data;
    if (anterior && (!revisarExistente || original === anterior.original)) return;
    const tramos = separarFormulas(original);
    if (!tramos.some(t => t.tex)) {
      anterior?.vista.remove();
      this.salidas.delete(texto);
      return;
    }
    const vista = document.createElement('span');
    vista.className = 'm1-formula';
    for (const tramo of tramos) {
      if (tramo.tex === undefined) { vista.append(document.createTextNode(tramo.texto)); continue; }
      const formula = document.createElement('span');
      try {
        katex.render(tramo.tex, formula, {
          displayMode: tramo.bloque ?? false, throwOnError: true,
          trust: false, strict: 'ignore', output: 'htmlAndMathml',
        });
      } catch {
        // Una fórmula no reconocida conserva el texto, nunca rompe la vista.
        formula.textContent = tramo.texto;
      }
      vista.append(formula);
    }
    anterior?.vista.remove();
    texto.after(vista);
    this.salidas.set(texto, { original, vista });
    texto.data = '';
  }
  ngOnDestroy(): void {
    this.observador?.disconnect();
    this.navegacion?.unsubscribe();
    if (this.frameNavegacion !== undefined) cancelAnimationFrame(this.frameNavegacion);
    for (const [texto, salida] of this.salidas) {
      texto.data = salida.original;
      salida.vista.remove();
    }
    this.salidas.clear();
  }
}
