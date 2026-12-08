import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { map } from 'rxjs';
import { Breadcrumb, type TramoBreadcrumb } from '../../../../shared/layout/breadcrumb/breadcrumb';
import { MathFormula } from '../../../../shared/math/math';
import { MathTexto } from '../../../../shared/math/math-texto';
import { Badge } from '../../../../shared/ui/badge/badge';
import { Btn } from '../../../../shared/ui/btn/btn';
import {
  FAMILIAS_MODULO2,
  metodosDeFamiliaModulo2,
  rutaDeFamiliaModulo2,
  rutaDeMetodoModulo2,
  type FamiliaModulo2Key,
  type MetodoModulo2,
} from '../../registro-modulo2';

/**
 * PANTALLA B — Lista de métodos de una familia del Módulo 2.
 * `/modulo2/tipos/directos` · `/modulo2/tipos/iterativos`
 *
 * Lee el parámetro `:familia` de la ruta de forma reactiva y deriva todo
 * el contenido desde `registro-modulo2.ts`, con respaldo seguro a la
 * primera familia si la URL no coincide con ninguna registrada.
 */
@Component({
  selector: 'app-modulo2-tipo-metodos',
  standalone: true,
  imports: [RouterLink, Breadcrumb, Badge, Btn, MathFormula, MathTexto],
  templateUrl: './tipo-metodos.html',
  styleUrl: './tipo-metodos.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TipoMetodosModulo2 {
  private readonly route = inject(ActivatedRoute);

  private readonly familiaActual = toSignal(
    this.route.paramMap.pipe(map((p) => p.get('familia') as FamiliaModulo2Key | null)),
    { initialValue: this.route.snapshot.paramMap.get('familia') as FamiliaModulo2Key | null },
  );

  /** La familia válida de la ruta, o la primera como respaldo seguro. */
  readonly familia = computed(() => {
    const clave = this.familiaActual();
    return FAMILIAS_MODULO2.find((f) => f.key === clave) ?? FAMILIAS_MODULO2[0];
  });

  /** Los métodos de esa familia, en el orden en que se registraron. */
  readonly metodos = computed<{ metodo: MetodoModulo2; ruta: string }[]>(() =>
    metodosDeFamiliaModulo2(this.familia().key).map((metodo) => ({
      metodo,
      ruta: rutaDeMetodoModulo2(metodo),
    })),
  );

  /** Cuántos métodos de la familia se encuentran implementados. */
  readonly disponibles = computed(
    () => this.metodos().filter((item) => item.metodo.estado === 'implementado').length,
  );

  /** La otra familia del módulo para cambiar rápidamente de vista. */
  readonly otraFamilia = computed(() => {
    const actual = this.familia().key;
    return FAMILIAS_MODULO2.find((f) => f.key !== actual) ?? FAMILIAS_MODULO2[0];
  });

  readonly rutaOtraFamilia = computed(() => rutaDeFamiliaModulo2(this.otraFamilia().key));

  readonly miga = computed<TramoBreadcrumb[]>(() => [
    { texto: 'Portal', ruta: '/home' },
    { texto: 'Módulo 2', ruta: '/modulo2/inicio' },
    { texto: this.familia().nombre },
  ]);
}
