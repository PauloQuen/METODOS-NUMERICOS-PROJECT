import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppFooter } from '../../../shared/layout/app-footer/app-footer';
import { MODULOS_DISPONIBLES } from '../../../shared/search/catalogo';
import { UiCard } from '../../../shared/ui/ui-card/ui-card';

interface RegistroModulo {
  herramienta: 'Gemini' | 'ChatGPT' | 'DeepSeek';
  aportes: readonly string[];
}

@Component({
  selector: 'app-uso-ia',
  imports: [RouterLink, AppFooter, UiCard],
  templateUrl: './uso-ia.html',
  styleUrls: ['../seccion-portal.scss', './uso-ia.scss'],
})
export class UsoIa {
  protected readonly modulos = MODULOS_DISPONIBLES;
  protected readonly registro: Partial<Record<string, RegistroModulo>> = {
    modulo0: {
      herramienta: 'Gemini',
      aportes: [
        'Se incorporaron demostraciones y calculadoras de cifras significativas, error absoluto y relativo, propagación de errores y aproximación de Taylor.',
        'Se incluyeron ejemplos, ejercicios de autoevaluación y pruebas de los algoritmos.',
      ],
    },
    modulo1: {
      herramienta: 'ChatGPT',
      aportes: [
        'Se rediseñaron la teoría y los ejemplos con gráficas e historiales interactivos, y se incorporó KaTeX a la presentación matemática.',
        'Se usó ChatGPT como apoyo para rediseñar las calculadoras y la navegación paso a paso de las demostraciones.',
        'Se comprobaron los cambios en Chrome y se ejecutaron las pruebas existentes.',
      ],
    },
    modulo2: {
      herramienta: 'Gemini',
      aportes: [
        'Se reorganizó la navegación y se rediseñaron los ejemplos y las calculadoras de Gauss, factorización LU y métodos iterativos.',
        'Se separaron los casos de Doolittle, Crout y Cholesky y se mejoró la gráfica de convergencia de los métodos iterativos.',
      ],
    },
    modulo3: {
      herramienta: 'DeepSeek',
      aportes: [
        'Se unificó la presentación de la teoría y las ecuaciones de Lagrange y mínimos cuadrados.',
        'Se estandarizaron las calculadoras y la entrada de puntos, y se alinearon las vistas de inicio, ejemplos y autoevaluación.',
      ],
    },
    modulo4: {
      herramienta: 'ChatGPT',
      aportes: [
        'Se rediseñaron las secciones de teoría y ejemplos de las reglas compuestas de Trapecio y Simpson.',
        'Se usó ChatGPT como apoyo para rediseñar las calculadoras de Trapecio y Simpson.',
        'Se ajustaron las gráficas para mostrar las áreas acumuladas y se verificó la presentación de resultados.',
      ],
    },
    modulo5: {
      herramienta: 'Gemini',
      aportes: [
        'Se rediseñaron la teoría, los ejemplos y las calculadoras de Euler y RK4 con gráficas SVG y fórmulas en KaTeX.',
        'Se añadieron recursos académicos para ampliar el estudio de ambos métodos.',
      ],
    },
  };
}
