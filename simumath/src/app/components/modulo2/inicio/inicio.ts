import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Breadcrumb, type TramoBreadcrumb } from '../../../shared/layout/breadcrumb/breadcrumb';
import { MathFormula } from '../../../shared/math/math';
import { MathTexto } from '../../../shared/math/math-texto';
import { Badge } from '../../../shared/ui/badge/badge';
import { Btn } from '../../../shared/ui/btn/btn';
import {
  FAMILIAS_MODULO2,
  REGISTRO_MODULO2,
  metodosDeFamiliaModulo2,
  resumenDeMetodoModulo2,
  rutaDeFamiliaModulo2,
  rutaDeMetodoModulo2,
  type FamiliaModulo2Key,
} from '../registro-modulo2';

/** Una familia con sus métodos ya resueltos y su conteo de disponibles. */
interface TarjetaFamiliaModulo2 {
  key: FamiliaModulo2Key;
  nombre: string;
  principio: string;
  descripcion: string;
  metodos: ReturnType<typeof metodosDeFamiliaModulo2>;
  disponibles: number;
}

/**
 * PANTALLA A — "¿Qué método quieres estudiar hoy?" (Módulo 2)
 *
 * Puerta de entrada al Módulo 2: presenta las dos familias (métodos
 * directos e iterativos) para navegar hacia `/modulo2/tipos/:familia`,
 * además de accesos directos a cada método implementado.
 */
@Component({
  selector: 'app-modulo2-inicio',
  standalone: true,
  imports: [RouterLink, Breadcrumb, Badge, Btn, MathFormula, MathTexto],
  templateUrl: './inicio.html',
  styleUrl: './inicio.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InicioModulo2 {
  readonly rutaFamilia = rutaDeFamiliaModulo2;
  readonly rutaDe = rutaDeMetodoModulo2;
  readonly resumenDe = resumenDeMetodoModulo2;

  readonly miga: TramoBreadcrumb[] = [
    { texto: 'Portal', ruta: '/home' },
    { texto: 'Módulo 2' },
  ];

  readonly textoBajada = String.raw`Un sistema lineal se escribe $A\mathbf{x} = \mathbf{b}$: la matriz $A$ contiene los coeficientes, $\mathbf{x}$ las incógnitas y $\mathbf{b}$ los términos independientes. Elegí entre sus dos familias: métodos directos (triangularizan de una vez) o métodos iterativos (aproximan paso a paso).`;

  readonly familias = computed<TarjetaFamiliaModulo2[]>(() =>
    FAMILIAS_MODULO2.map((f) => {
      const metodos = metodosDeFamiliaModulo2(f.key);
      return {
        ...f,
        metodos,
        disponibles: metodos.filter((m) => m.estado === 'implementado').length,
      };
    }),
  );

  readonly metodos = REGISTRO_MODULO2.filter((m) => m.estado === 'implementado');
}
