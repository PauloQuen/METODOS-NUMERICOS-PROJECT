import { AfterViewInit, Directive, ElementRef, inject, NgZone, OnDestroy } from '@angular/core';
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
  private observador?: MutationObserver;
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
      this.recorrer(this.host);
      this.observar();
    });
  }
  private observar(): void {
    this.observador?.observe(this.host, { childList: true, characterData: true, subtree: true });
  }
  private recorrer(nodo: Node): void {
    if (nodo.nodeType === Node.TEXT_NODE) { this.procesar(nodo as Text); return; }
    if (!(nodo instanceof HTMLElement) || nodo.matches(this.excluir)) return;
    for (const hijo of [...nodo.childNodes]) this.recorrer(hijo);
  }
  private procesar(texto: Text, actualizado = false): void {
    if (!texto.parentElement || texto.parentElement.closest(this.excluir) || !this.host.contains(texto)) return;
    const original = texto.data;
    const anterior = this.salidas.get(texto);
    if (anterior && !actualizado) return;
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
    for (const [texto, salida] of this.salidas) {
      texto.data = salida.original;
      salida.vista.remove();
    }
    this.salidas.clear();
  }
}
