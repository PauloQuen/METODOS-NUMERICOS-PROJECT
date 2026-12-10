import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AppFooter } from '../../../shared/layout/app-footer/app-footer';
import { UiCard } from '../../../shared/ui/ui-card/ui-card';

@Component({
  selector: 'app-integrantes-portal',
  imports: [RouterLink, AppFooter, UiCard],
  templateUrl: './integrantes.html',
  styleUrls: ['../seccion-portal.scss', './integrantes.scss'],
})
export class IntegrantesPortal {
  protected readonly integrantes = [
    {
      numero: 1,
      nombre: 'Quenta Ahumada Paulo Estefano',
      iniciales: 'QA',
      ambito: 'Portal y arquitectura',
      aportes: [
        { titulo: 'Portal principal', detalle: 'Desarrolló la navegación y la plantilla base de los módulos.' },
        { titulo: 'Módulos 4 y 5', detalle: 'Integró las páginas de Trapecio, Simpson, Euler y RK4, y adaptó sus fórmulas con KaTeX.' },
        { titulo: 'Autoevaluación', detalle: 'Incorporó ejercicios y recursos al Módulo 1.' },
      ],
    },
    {
      numero: 2,
      nombre: 'Guerra Pilco Wilber Jesús',
      iniciales: 'GP',
      ambito: 'Rediseño · Módulos 0, 2 y 5',
      aportes: [
        { titulo: 'Módulo 2', detalle: 'Reorganizó la navegación y actualizó la teoría, los ejemplos y las calculadoras de Gauss, factorización LU y métodos iterativos.' },
        { titulo: 'Módulo 5', detalle: 'Rediseñó la teoría, los ejemplos y las calculadoras de Euler y RK4 con gráficas interactivas y KaTeX.' },
        { titulo: 'Autoevaluación', detalle: 'Amplió los bancos de preguntas y ejercicios.' },
      ],
    },
    {
      numero: 3,
      nombre: 'Santa Cruz Villa Diego Sebastian',
      iniciales: 'SV',
      ambito: 'Propuesta de rediseño · Módulos 1 y 4',
      aportes: [
        { titulo: 'Módulo 1', detalle: 'Planteó el rediseño a partir de este módulo, reorganizó la selección de métodos y renovó Teoría y Ejemplos con gráficas e historiales interactivos.' },
        { titulo: 'Presentación matemática', detalle: 'Integró KaTeX para mostrar fórmulas y encabezados de tablas.' },
        { titulo: 'Módulo 4', detalle: 'Adaptó el diseño a la teoría y los ejemplos de Trapecio y Simpson.' },
      ],
    },
    {
      numero: 4,
      nombre: 'Igreda Alvarado Jaime Daniel',
      iniciales: 'IA',
      ambito: 'Rediseño · Módulo 3',
      aportes: [
        { titulo: 'Teoría y ejemplos', detalle: 'Unificó la presentación de Lagrange y mínimos cuadrados y alineó las vistas de inicio, ejemplos y autoevaluación.' },
        { titulo: 'Calculadoras', detalle: 'Estandarizó la entrada de puntos e incorporó la opción de copiar resultados.' },
        { titulo: 'Accesibilidad', detalle: 'Mejoró la navegación y la presentación en pantallas pequeñas.' },
      ],
    },
  ];
}
