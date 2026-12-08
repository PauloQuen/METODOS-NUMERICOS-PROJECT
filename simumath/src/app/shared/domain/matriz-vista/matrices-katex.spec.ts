import { provideRouter } from '@angular/router';
import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { MatrizVista } from './matriz-vista';
import { GrupoMatrices } from './grupo-matrices';
import { ParametrosMatriciales } from './parametros-matriciales';
import { leerFilaMatriz, separarMatrices, TextoMatricial } from './texto-matricial';
import { GaussTeoria } from '../../../components/modulo2/tipos/directos/gauss/tabs/gauss-teoria';
import { LuTeoria } from '../../../components/modulo2/tipos/directos/lu/tabs/lu-teoria';
import { PRESETS_LU_POR_VARIANTE, simularLu } from '../../../components/modulo2/tipos/directos/lu/tabs/lu-demo';
import { residuo } from '../numerico/matriz';
import { GaussEjemplos } from '../../../components/modulo2/tipos/directos/gauss/tabs/gauss-ejemplos';
import { LuEjemplos } from '../../../components/modulo2/tipos/directos/lu/tabs/lu-ejemplos';
import { GaussAutoevaluacion } from '../../../components/modulo2/tipos/directos/gauss/tabs/gauss-autoevaluacion';
import { LuAutoevaluacion, seleccionarTandaLu } from '../../../components/modulo2/tipos/directos/lu/tabs/lu-autoevaluacion';
import { InicioModulo2 } from '../../../components/modulo2/inicio/inicio';
import { TipoMetodosModulo2 } from '../../../components/modulo2/tipos/tipo-metodos/tipo-metodos';
import { crearBancoSistemas } from '../../../components/modulo2/autoevaluacion/crear-banco';
import { EJERCICIOS_LU } from '../../../components/modulo2/tipos/directos/lu/lu.contenido';
import { BloqueEjercicio } from '../bloque-ejercicio/bloque-ejercicio';
import { SolutionGateService, claveDeGate } from '../../autoevaluacion-mejorada/solution-gate.service';
import { SesionPracticaService } from '../../practica-guiada/sesion-practica.service';

describe('Matrices del módulo 2 con KaTeX', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection(), provideRouter([])] }));

  it('agrupa filas aumentadas y los factores L y U sin mezclar sus columnas', () => {
    const partes = separarMatrices('Descomposición:\nL = [1 0]   U = [2 3]\n    [4 1]       [0 5]\nSe cumple A = LU.');
    expect(partes[0].texto).toBe('Descomposición:');
    expect(partes[1].matrices!.map(m => m.titulo)).toEqual(['L', 'U']);
    expect(partes[1].matrices!.map(m => m.valores)).toEqual([[[1, 0], [4, 1]], [[2, 3], [0, 5]]]);
    expect(partes[2].texto).toBe('Se cumple A = LU.');
    const aumentada = separarMatrices('[−2.5 0 | 1e-4]\n[1 3 | 2]')[0].matrices![0];
    expect(aumentada.valores).toEqual([[-2.5, 0, .0001], [1, 3, 2]]);
    expect(aumentada.aumentada).toBeTrue();
  });

  it('conserva el orden de los operadores entre matrices y reconoce filas con punto y coma', () => {
    const partes = separarMatrices('Se cumple [4, 1; 2, 2] = [1, 0; 0.5, 1] · [4, 1; 0, 1.5].');
    expect(partes.map(p => p.texto ?? 'M')).toEqual(['Se cumple ', 'M', ' = ', 'M', ' · ', 'M', '.']);
    expect(partes[1].matrices![0].valores).toEqual([[4, 1], [2, 2]]);
    expect(separarMatrices('[[4, 1], [2, −2]]')[0].matrices![0].valores).toEqual([[4, 1], [2, -2]]);
    expect(separarMatrices('[13, −1, 6]')[0].matrices![0].valores).toEqual([[13], [-1], [6]]);
  });

  it('conserva la notación simbólica y las matrices inválidas como texto', () => {
    for (const texto of ['[A | b]', '[[1,2],[3]]', '[1 2 | 3 4]', '[1 2; 3]', 'x₁ = 2']) {
      expect(separarMatrices(texto)).toEqual([{ texto }]);
    }
    expect(leerFilaMatriz('1 |')).toBeUndefined();
    const partes = separarMatrices('[1 2] [3 4]\n[5 6] [7 8 9]');
    expect(partes[0].matrices!.map(m => m.valores)).toEqual([[[1, 2]], [[3, 4]]]);
    expect(partes[1].matrices!.map(m => m.valores)).toEqual([[[5, 6]], [[7, 8, 9]]]);
  });

  it('genera corchetes, separador aumentado, MathML y actualiza las celdas activas', async () => {
    const f = TestBed.createComponent(MatrizVista);
    f.componentRef.setInput('valores', [[1, -0, 2.5], [-3, 4, 6]]);
    f.componentRef.setInput('aumentada', true);
    f.detectChanges();
    await f.whenStable();
    expect(f.nativeElement.querySelector('.katex')).not.toBeNull();
    expect(f.nativeElement.querySelector('.katex-error')).toBeNull();
    expect(f.nativeElement.querySelector('math mtable')).not.toBeNull();
    expect(f.componentInstance.formula()).toContain('{rr|r}');
    expect(f.componentInstance.formula()).toContain('1 & 0 & 2.5');
    f.componentRef.setInput('filaActiva', 1);
    f.componentRef.setInput('valores', [[1e-10, 0, 1], [2, 3, 4]]);
    f.detectChanges();
    await f.whenStable();
    expect(f.componentInstance.formula()).toContain('1\\times 10^{-10}');
    expect(f.componentInstance.formula()).toContain('\\boxed{2}');
    expect(f.nativeElement.querySelector('.katex-error')).toBeNull();
  });

  it('contiene las matrices anchas en un área desplazable en móvil', async () => {
    const f = TestBed.createComponent(TextoMatricial);
    f.componentRef.setInput('texto', 'Matriz:\n[100 200 300 400 500 600 700 | 800]\n[1 2 3 4 5 6 7 | 8]');
    const host = f.nativeElement as HTMLElement;
    host.style.width = '280px';
    document.body.appendChild(host);
    f.detectChanges();
    await f.whenStable();
    await document.fonts.ready;
    expect(document.fonts.check('16px KaTeX_Main')).toBeTrue();
    expect(document.fonts.check('16px KaTeX_Size4')).toBeTrue();
    const scroll = host.querySelector<HTMLElement>('.grupo-scroll')!;
    expect(scroll.getBoundingClientRect().width).toBeLessThanOrEqual(280);
    expect(getComputedStyle(scroll).overflowX).toBe('auto');
    expect(scroll.scrollWidth).toBeGreaterThan(scroll.clientWidth);
    expect(host.scrollWidth).toBeLessThanOrEqual(280);
  });

  it('muestra una sola representación visual de cada matriz y alinea las filas de L y U', async () => {
    const f = TestBed.createComponent(TextoMatricial);
    f.componentRef.setInput('texto', 'L = [1 0]   U = [4 1]\n    [0.5 1]       [0 1.5]');
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
    await f.whenStable();
    await document.fonts.ready;
    const matrices = Array.from<HTMLElement>(f.nativeElement.querySelectorAll('app-matriz-vista'));
    expect(matrices.length).toBe(2);
    for (const matriz of matrices) {
      const accesible = matriz.querySelector<HTMLElement>('.katex-mathml')!;
      // MathML se conserva para lectores de pantalla, sin duplicar la matriz visible.
      expect(getComputedStyle(accesible).position).toBe('absolute');
      expect(accesible.getBoundingClientRect().width).toBeLessThanOrEqual(1);
      expect(accesible.getBoundingClientRect().height).toBeLessThanOrEqual(1);
      const columnas = matriz.querySelectorAll<HTMLElement>('.katex-html .mtable > .col-align-r');
      expect(columnas.length).toBe(2);
      for (const columna of columnas) {
        const filas = columna.querySelectorAll<HTMLElement>('.vlist-r:first-child > .vlist > span > .mord');
        expect(filas.length).toBe(2);
        const superior = filas[0].getBoundingClientRect();
        const inferior = filas[1].getBoundingClientRect();
        expect(inferior.top).toBeGreaterThan(superior.bottom);
        expect(Math.abs(superior.right - inferior.right)).toBeLessThan(1);
      }
    }
  });

  for (const ancho of [280, 900]) {
    it(`mantiene dos matrices 3×3 lado a lado en ${ancho}px y desplaza el grupo cuando falta espacio`, async () => {
      const f = TestBed.createComponent(GrupoMatrices);
      const valores = [[1000, 2000, 3000], [4000, 5000, 6000], [7000, 8000, 9000]];
      f.componentRef.setInput('matrices', [{ titulo: 'L', valores }, { titulo: 'U', valores }]);
      const host = f.nativeElement as HTMLElement;
      host.style.width = `${ancho}px`;
      document.body.appendChild(host);
      f.detectChanges();
      await f.whenStable();
      await document.fonts.ready;
      const matrices = host.querySelectorAll<HTMLElement>('app-matriz-vista');
      const izquierda = matrices[0].getBoundingClientRect();
      const derecha = matrices[1].getBoundingClientRect();
      expect(Math.abs(izquierda.top - derecha.top)).toBeLessThan(1);
      expect(derecha.left).toBeGreaterThan(izquierda.right);
      expect(host.scrollWidth).toBeLessThanOrEqual(ancho);
      const scroll = host.querySelector<HTMLElement>('.grupo-scroll')!;
      if (ancho === 280) {
        expect(scroll.scrollWidth).toBeGreaterThan(scroll.clientWidth);
        scroll.scrollLeft = scroll.scrollWidth;
        expect(scroll.scrollLeft).toBeGreaterThan(0);
      } else {
        expect(scroll.scrollWidth).toBe(scroll.clientWidth);
      }
    });
  }

  it('presenta A y b en la misma fila y conserva las etiquetas y los parámetros de texto', async () => {
    const f = TestBed.createComponent(ParametrosMatriciales);
    f.componentRef.setInput('parametros', [
      { etiqueta: 'Matriz A', valor: '[[4,1],[2,2]]' },
      { etiqueta: 'Lado derecho b', valor: '[10,8]' },
      { etiqueta: 'Incógnita', valor: 'cantidad de piezas' },
    ]);
    document.body.appendChild(f.nativeElement);
    f.detectChanges();
    await f.whenStable();
    const matrices = f.debugElement.queryAll(By.directive(MatrizVista));
    expect(matrices.map(m => m.componentInstance.titulo())).toEqual(['Matriz A', 'Lado derecho b']);
    expect(matrices[1].componentInstance.valores()).toEqual([[10], [8]]);
    const izquierda = matrices[0].nativeElement.getBoundingClientRect();
    const derecha = matrices[1].nativeElement.getBoundingClientRect();
    expect(Math.abs(izquierda.top - derecha.top)).toBeLessThan(1);
    expect(derecha.left).toBeGreaterThan(izquierda.right);
    expect(f.nativeElement.querySelector('li').textContent).toContain('Incógnita: cantidad de piezas');
  });

  it('mantiene matrices y operadores de una igualdad en una misma fila', async () => {
    const f = TestBed.createComponent(TextoMatricial);
    f.componentRef.setInput('texto', 'Se cumple [4,1;2,2] = [1,0;0.5,1] · [4,1;0,1.5].');
    const host = f.nativeElement as HTMLElement;
    host.style.width = '280px';
    document.body.appendChild(host);
    f.detectChanges();
    await f.whenStable();
    expect(host.querySelectorAll('app-grupo-matrices').length).toBe(1);
    expect(Array.from(host.querySelectorAll('.operador')).map(e => e.textContent)).toEqual(['=', '·']);
    const matrices = Array.from(host.querySelectorAll('app-matriz-vista')).map(e => e.getBoundingClientRect());
    expect(matrices.length).toBe(3);
    expect(Math.abs(matrices[0].top - matrices[2].top)).toBeLessThan(1);
    expect(matrices[2].left).toBeGreaterThan(matrices[1].right);
    expect(host.scrollWidth).toBeLessThanOrEqual(280);
  });

  for (const tipo of [GaussEjemplos, LuEjemplos]) {
    it(`${tipo.name} muestra las matrices del contenido con KaTeX`, async () => {
      const f = TestBed.createComponent<unknown>(tipo);
      f.detectChanges();
      await f.whenStable();
      expect(f.nativeElement.querySelectorAll('app-matriz-vista .katex').length).toBeGreaterThan(2);
      expect(f.nativeElement.querySelector('.katex-error')).toBeNull();
      expect(f.nativeElement.querySelector('app-parametros-matriciales').textContent).not.toContain('[[');
    });
  }

  it('LuEjemplos cubre Doolittle, Crout y Cholesky sin / en las operaciones KaTeX', async () => {
    const f = TestBed.createComponent(LuEjemplos);
    f.detectChanges();
    await f.whenStable();
    const host = f.nativeElement as HTMLElement;
    expect(host.querySelectorAll('.ejemplos__bloque').length).toBe(7);
    for (const etiqueta of ['Crout', 'Cholesky', 'Doolittle', 'Todos']) {
      const btn = Array.from(host.querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === etiqueta,
      )!;
      expect(btn).toBeTruthy();
      btn.click();
      f.detectChanges();
      await f.whenStable();
      expect(host.querySelector('.katex-error')).toBeNull();
    }
    const sig = Array.from(host.querySelectorAll('button')).find(
      (b) => b.textContent?.trim() === 'Siguiente paso',
    )!;
    sig.click();
    f.detectChanges();
    await f.whenStable();
    expect(host.querySelector('.operacion-actual__formula')?.textContent).not.toContain('/');
  });

  it('InicioModulo2 y TipoMetodosModulo2 renderizan familias verticales, accesos directos y KaTeX', async () => {
    const inicio = TestBed.createComponent(InicioModulo2);
    inicio.detectChanges();
    await inicio.whenStable();
    const hostInicio = inicio.nativeElement as HTMLElement;
    const familias = Array.from(hostInicio.querySelectorAll<HTMLAnchorElement>('a.familia'));
    expect(familias.map((a) => a.getAttribute('href'))).toEqual([
      '/modulo2/tipos/directos',
      '/modulo2/tipos/iterativos',
    ]);
    expect(hostInicio.textContent).toContain('Los métodos del módulo');
    expect(hostInicio.querySelectorAll('a.inicio__link').length).toBe(4);
    expect(hostInicio.querySelectorAll('.inicio__link-formula .katex').length).toBe(4);
    expect(hostInicio.querySelector('.katex-error')).toBeNull();

    const familia = TestBed.createComponent(TipoMetodosModulo2);
    familia.detectChanges();
    await familia.whenStable();
    const hostFamilia = familia.nativeElement as HTMLElement;
    expect(hostFamilia.querySelectorAll('a.ficha').length).toBe(2);
    expect(hostFamilia.querySelectorAll('.metodo__formula .katex').length).toBe(2);
    expect(hostFamilia.querySelector('.katex-error')).toBeNull();
  });

  it('seleccionarTandaLu incluye 2 Doolittle, 2 Crout y 2 Cholesky por tanda', () => {
    const banco = crearBancoSistemas(EJERCICIOS_LU, 'lu');
    const tanda = seleccionarTandaLu(banco, banco);
    expect(tanda.length).toBe(6);
    expect(tanda.filter((e) => (e.varianteLu ?? 'doolittle') === 'doolittle').length).toBe(2);
    expect(tanda.filter((e) => e.varianteLu === 'crout').length).toBe(2);
    expect(tanda.filter((e) => e.varianteLu === 'cholesky').length).toBe(2);
  });

  for (const tipo of [GaussTeoria, LuTeoria]) {
    it(`${tipo.name} renderiza laboratorio matricial y ecuaciones KaTeX sin errores ni '/'`, async () => {
      const f = TestBed.createComponent<unknown>(tipo);
      f.detectChanges();
      await f.whenStable();
      const host = f.nativeElement as HTMLElement;
      expect(host.querySelectorAll('app-matriz-vista .katex').length).toBeGreaterThanOrEqual(1);
      expect(host.querySelectorAll('app-math .katex').length).toBeGreaterThan(5);
      expect(host.querySelector('.katex-error')).toBeNull();
      expect(host.querySelector('.formula')?.textContent).not.toContain('/');
      const siguiente = Array.from(host.querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === 'Siguiente paso',
      )!;
      expect(siguiente).toBeTruthy();
      siguiente.click();
      f.detectChanges();
      await f.whenStable();
      expect(host.querySelector('.katex-error')).toBeNull();
      expect(host.querySelector('.operacion-actual__formula')?.textContent).not.toContain('/');
      expect(host.querySelectorAll('app-recursos-teoria a.recurso').length).toBeGreaterThanOrEqual(4);
      expect(host.querySelector('article.teoria > :last-child')?.tagName.toLowerCase()).toBe(
        'app-recursos-teoria',
      );
    });
  }

  it('LuTeoria separa Doolittle, Crout y Cholesky y permite simular cada variante sin / ni errores KaTeX', async () => {
    const f = TestBed.createComponent(LuTeoria);
    f.detectChanges();
    await f.whenStable();
    const host = f.nativeElement as HTMLElement;

    const metodos = [
      host.querySelector('.metodo-lu--doolittle'),
      host.querySelector('.metodo-lu--crout'),
      host.querySelector('.metodo-lu--cholesky'),
    ];
    metodos.forEach((m) => expect(m).not.toBeNull());
    const balance = host.querySelector('#balance-titulo')!;
    expect(balance).not.toBeNull();
    for (const metodo of metodos) {
      expect(
        Boolean(metodo!.compareDocumentPosition(balance) & Node.DOCUMENT_POSITION_FOLLOWING),
      ).toBeTrue();
    }

    for (const etiqueta of ['Doolittle', 'Crout', 'Cholesky']) {
      const btnVariante = Array.from(host.querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === etiqueta,
      )!;
      expect(btnVariante).toBeTruthy();
      btnVariante.click();
      f.detectChanges();
      await f.whenStable();
      const btnSiguiente = Array.from(host.querySelectorAll('button')).find(
        (b) => b.textContent?.trim() === 'Siguiente paso',
      )!;
      btnSiguiente.click();
      f.detectChanges();
      await f.whenStable();
      expect(host.querySelector('.katex-error')).toBeNull();
      expect(host.querySelector('.operacion-actual__formula')?.textContent).not.toContain('/');
    }
  });

  it('simularLu resuelve correctamente Doolittle, Crout y Cholesky y detecta fallos esperados', () => {
    for (const variante of ['doolittle', 'crout', 'cholesky'] as const) {
      for (const preset of PRESETS_LU_POR_VARIANTE[variante]) {
        const sim = simularLu(preset);
        const ultimo = sim.pasos[sim.pasos.length - 1];
        if (preset.id.includes('pivote-nulo') || preset.id.includes('no-sdp')) {
          expect(ultimo.fallido).withContext(preset.id).toBeTrue();
          expect(ultimo.completado).withContext(preset.id).toBeFalse();
        } else {
          expect(ultimo.fallido).withContext(preset.id).toBeFalse();
          expect(ultimo.completado).withContext(preset.id).toBeTrue();
          expect(residuo(preset.A, ultimo.x, preset.b)).withContext(preset.id).toBeLessThan(1e-10);
          const n = preset.A.length;
          for (let i = 0; i < n; i++) {
            for (let j = 0; j < n; j++) {
              let prod = 0;
              for (let s = 0; s < n; s++) {
                prod += ultimo.L[i][s] * ultimo.U[s][j];
              }
              expect(prod).withContext(`${preset.id} [${i},${j}]`).toBeCloseTo(preset.A[i][j], 8);
            }
          }
        }
      }
    }
  });

  for (const tipo of [GaussAutoevaluacion, LuAutoevaluacion]) {
    it(`${tipo.name} mantiene KaTeX durante la guía y al consultar el desarrollo completo`, async () => {
      const f = TestBed.createComponent<unknown>(tipo);
      f.detectChanges();
      const practica = TestBed.inject(SesionPracticaService);
      for (const vista of f.debugElement.queryAll(By.directive(BloqueEjercicio))) {
        const bloque = vista.componentInstance as BloqueEjercicio;
        const host = vista.nativeElement as HTMLElement;
        const e = bloque.ejercicio();
        TestBed.inject(SolutionGateService).actualizar(
          claveDeGate('modulo2', 'directos', bloque.metodoId(), e.id), { verSolucionForzado: true });
        f.detectChanges();
        const boton = Array.from(host.querySelectorAll('button'))
          .find(b => b.textContent!.trim() === 'Ver solución')!;
        boton.click();
        for (let i = 0; i < e.guia!.length; i++) {
          practica.guardar(e.id, i);
          f.detectChanges();
          await f.whenStable();
          if (e.guia![i].matrices?.length) {
            expect(host.querySelector('app-solucion-guiada app-matriz-vista .katex')).not.toBeNull();
          }
          expect(host.querySelector('.katex-error')).toBeNull();
        }
        practica.guardar(e.id, e.guia!.length);
        f.detectChanges();
        await f.whenStable();
        expect(host.querySelector('app-solucion-guiada app-bloque-ejemplo app-matriz-vista .katex')).not.toBeNull();
        expect(host.querySelector('.katex-error')).toBeNull();
      }
    });
  }
});
