import { provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { App } from './app';

describe('App', () => {
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideZonelessChangeDetection()]
    }).compileComponents();
  });

  it('should create the app', () => {
    const fixture = TestBed.createComponent(App);
    const app = fixture.componentInstance;
    expect(app).toBeTruthy();
  });

  it('should render the router outlet', () => {
    const fixture = TestBed.createComponent(App);
    fixture.detectChanges();
    const compiled = fixture.nativeElement as HTMLElement;
    // El shell de la app es un <router-outlet />: no hay título propio,
    // el contenido lo decide la ruta activa.
    expect(compiled.querySelector('router-outlet')).toBeTruthy();
    // El asistente se monta una sola vez en la raíz: queda en todas las vistas.
    expect(compiled.querySelector('app-chat-assistant')).toBeTruthy();
    expect(compiled.querySelector('.chat-fab')).toBeTruthy();
  });
});
