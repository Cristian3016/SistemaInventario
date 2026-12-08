import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, RouterLink, provideRouter } from '@angular/router';
import { By } from '@angular/platform-browser';
import { Observable, of, Subject, throwError } from 'rxjs';
import { describe, it, expect, beforeEach, vi } from 'vitest';

import { MainLayoutComponent } from './main-layout.component';
import { AuthService } from '../../services/auth.service';
import { Permisos } from '../../constants/permisos.constants';

describe('MainLayoutComponent', () => {
  let component: MainLayoutComponent;
  let fixture: ComponentFixture<MainLayoutComponent>;
  let router: Router;

  const permisosMock = signal<readonly string[]>(
    Object.values(Permisos)
  );

  const authServiceMock = {
    currentUser: signal({
      usuarioId: 1,
      nombre: 'Usuario',
      apellido: 'Prueba',
      nombreUsuario: 'usuarioPrueba'
    }),

    hasPermission: vi.fn((codigo: string): boolean =>
      permisosMock().includes(codigo)
    ),

    logout: vi.fn((): Observable<void> => of(undefined))
  };

  beforeEach(async () => {
    vi.clearAllMocks();

    permisosMock.set(Object.values(Permisos));

    await TestBed.configureTestingModule({
      imports: [MainLayoutComponent],
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: authServiceMock
        }
      ]
    }).compileComponents();

    router = TestBed.inject(Router);

    vi.spyOn(router, 'navigate').mockResolvedValue(true);

    fixture = TestBed.createComponent(MainLayoutComponent);
    component = fixture.componentInstance;
  });

  const obtenerOpcionesMenu = (): string[] => {
    const elemento = fixture.nativeElement as HTMLElement;

    return Array.from(
      elemento.querySelectorAll<HTMLButtonElement>(
        '.navigation-item'
      )
    ).map(boton => boton.textContent?.trim() ?? '');
  };

  const obtenerSeccionesMenu = (): string[] => {
    const elemento = fixture.nativeElement as HTMLElement;

    return Array.from(
      elemento.querySelectorAll('.navigation-label')
    ).map(seccion => seccion.textContent?.trim() ?? '');
  };

  it('debe crear el componente', () => {
    fixture.detectChanges();

    expect(component).toBeTruthy();
  });

  it('debe mostrar el perfil del usuario autenticado', () => {
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;
    const perfil = elemento.querySelector('.user-profile');

    expect(perfil?.textContent).toContain('Usuario Prueba');
    expect(perfil?.textContent).toContain('usuarioPrueba');
  });

  it('debe mostrar las iniciales del usuario', () => {
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;
    const avatar = elemento.querySelector('.user-avatar');

    expect(avatar?.textContent?.trim()).toBe('UP');
  });

  it('debe mostrar una única estructura de navegación', () => {
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    expect(
      elemento.querySelectorAll('.sidebar').length
    ).toBe(1);

    expect(
      elemento.querySelectorAll('.dashboard-header').length
    ).toBe(1);

    expect(
      elemento.querySelectorAll('router-outlet').length
    ).toBe(1);
  });

  it('debe ocultar y mostrar el menú lateral', () => {
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;
    const sidebar = elemento.querySelector('.sidebar');

    expect(component.sidebarOpen()).toBe(true);

    component.toggleSidebar();
    fixture.detectChanges();

    expect(component.sidebarOpen()).toBe(false);

    expect(
      sidebar?.classList.contains('sidebar-hidden')
    ).toBe(true);

    component.toggleSidebar();
    fixture.detectChanges();

    expect(component.sidebarOpen()).toBe(true);

    expect(
      sidebar?.classList.contains('sidebar-hidden')
    ).toBe(false);
  });

  it('debe permitir la navegación hacia Dashboard y Productos', () => {
    fixture.detectChanges();

    const enlaces = fixture.debugElement
      .queryAll(By.directive(RouterLink))
      .map(elemento => ({
        ruta: elemento.injector.get(RouterLink)
          .urlTree?.toString(),
        deshabilitado: elemento.nativeElement.disabled
      }));

    expect(enlaces).toContainEqual({
      ruta: '/dashboard',
      deshabilitado: false
    });

    expect(enlaces).toContainEqual({
      ruta: '/productos',
      deshabilitado: false
    });
  });

  it('debe mantener deshabilitados los módulos pendientes', () => {
    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    const opciones = Array.from(
      elemento.querySelectorAll<HTMLButtonElement>(
        '.navigation-item:disabled'
      )
    ).map(boton => boton.textContent?.trim());

    expect(opciones).toEqual([
  'Ventas',
  'Caja',
  'Reportes',
  'Usuarios',
  'Roles y permisos',
  'Auditoría',
]);
  });

  it('debe mostrar todos los módulos cuando el usuario tiene todos los permisos', () => {
    fixture.detectChanges();

    expect(obtenerOpcionesMenu()).toEqual([
   'Dashboard',
  'Productos',
  'Categorías',
  'Marcas',
  'Unidades de medida',
  'Inventario',
  'Compras',
  'Ventas',
  'Proveedores',
  'Clientes',
  'Caja',
  'Reportes',
  'Usuarios',
  'Roles y permisos',
  'Auditoría'
]);

    expect(obtenerSeccionesMenu()).toEqual([
      'PRINCIPAL',
      'GESTIÓN COMERCIAL',
      'FINANZAS',
      'SISTEMA'
    ]);
  });

  it('debe mostrar únicamente Dashboard y Productos para un usuario de consulta', () => {
    permisosMock.set([
      Permisos.ProductosVer
    ]);

    fixture.detectChanges();

    expect(obtenerOpcionesMenu()).toEqual([
      'Dashboard',
      'Productos'
    ]);

    expect(obtenerSeccionesMenu()).toEqual([
      'PRINCIPAL',
      'GESTIÓN COMERCIAL'
    ]);

    expect(component.puedeVerProductos()).toBe(true);
    expect(component.puedeVerInventario()).toBe(false);
    expect(component.puedeVerFinanzas()).toBe(false);
    expect(component.puedeVerSistema()).toBe(false);
  });

  it('debe mostrar únicamente Dashboard cuando el usuario no tiene permisos', () => {
    permisosMock.set([]);

    fixture.detectChanges();

    expect(obtenerOpcionesMenu()).toEqual([
      'Dashboard'
    ]);

    expect(obtenerSeccionesMenu()).toEqual([
      'PRINCIPAL'
    ]);

    expect(component.puedeVerGestionComercial()).toBe(false);
    expect(component.puedeVerFinanzas()).toBe(false);
    expect(component.puedeVerSistema()).toBe(false);
  });

  it('debe actualizar dinámicamente el menú cuando cambian los permisos', () => {
    permisosMock.set([]);

    fixture.detectChanges();

    expect(obtenerOpcionesMenu()).toEqual([
      'Dashboard'
    ]);

    permisosMock.set([
      Permisos.ProductosVer,
      Permisos.ReportesVer
    ]);

    fixture.detectChanges();

    expect(obtenerOpcionesMenu()).toEqual([
      'Dashboard',
      'Productos',
      'Reportes'
    ]);

    expect(obtenerSeccionesMenu()).toEqual([
      'PRINCIPAL',
      'GESTIÓN COMERCIAL',
      'FINANZAS'
    ]);

    permisosMock.set([
      Permisos.ReportesVer
    ]);

    fixture.detectChanges();

    expect(obtenerOpcionesMenu()).toEqual([
      'Dashboard',
      'Reportes'
    ]);

    expect(obtenerSeccionesMenu()).toEqual([
      'PRINCIPAL',
      'FINANZAS'
    ]);
  });

  it('debe cerrar sesión y navegar al login', () => {
    fixture.detectChanges();

    component.logout();

    expect(authServiceMock.logout).toHaveBeenCalledTimes(1);

    expect(router.navigate).toHaveBeenCalledWith(
      ['/login'],
      { replaceUrl: true }
    );

    expect(component.isLoggingOut()).toBe(false);
    expect(component.errorMessage()).toBe('');
  });

  it('debe manejar errores al cerrar sesión', () => {
    authServiceMock.logout.mockReturnValueOnce(
      throwError(() => ({ status: 500 }))
    );

    fixture.detectChanges();

    component.logout();
    fixture.detectChanges();

    expect(component.errorMessage()).toBe(
      'No se pudo cerrar la sesión. Intentá nuevamente.'
    );

    expect(component.isLoggingOut()).toBe(false);
    expect(router.navigate).not.toHaveBeenCalled();

    const elemento = fixture.nativeElement as HTMLElement;

    expect(
      elemento.querySelector('.error-message')?.textContent
    ).toContain(
      'No se pudo cerrar la sesión. Intentá nuevamente.'
    );
  });

  it('debe impedir solicitudes duplicadas de cierre de sesión', () => {
    const respuestaPendiente = new Subject<void>();

    authServiceMock.logout.mockReturnValueOnce(
      respuestaPendiente.asObservable()
    );

    fixture.detectChanges();

    component.logout();
    component.logout();

    fixture.detectChanges();

    const elemento = fixture.nativeElement as HTMLElement;

    const boton = elemento.querySelector<HTMLButtonElement>(
      '.logout-button'
    );

    expect(authServiceMock.logout).toHaveBeenCalledTimes(1);
    expect(component.isLoggingOut()).toBe(true);
    expect(boton?.disabled).toBe(true);
    expect(router.navigate).not.toHaveBeenCalled();

    respuestaPendiente.next(undefined);
    respuestaPendiente.complete();

    fixture.detectChanges();

    expect(component.isLoggingOut()).toBe(false);
    expect(boton?.disabled).toBe(false);

    expect(router.navigate).toHaveBeenCalledTimes(1);
  });
  it('debe mostrar Compras cuando el usuario tiene el permiso correspondiente', () => {
  permisosMock.set([
    Permisos.ComprasGestionar
  ]);

  fixture.detectChanges();

  expect(component.puedeVerCompras()).toBe(true);
  expect(obtenerOpcionesMenu()).toContain('Compras');
});

it('debe ocultar Compras cuando el usuario no tiene el permiso correspondiente', () => {
  permisosMock.set([
    Permisos.ProductosVer
  ]);

  fixture.detectChanges();

  expect(component.puedeVerCompras()).toBe(false);
  expect(obtenerOpcionesMenu()).not.toContain('Compras');
});

it('debe mostrar únicamente Dashboard y Compras con el permiso de compras', () => {
  permisosMock.set([
    Permisos.ComprasGestionar
  ]);

  fixture.detectChanges();

  expect(obtenerOpcionesMenu()).toEqual([
    'Dashboard',
    'Compras'
  ]);

  expect(obtenerSeccionesMenu()).toEqual([
    'PRINCIPAL',
    'GESTIÓN COMERCIAL'
  ]);
});

it('debe permitir la navegación hacia Compras', () => {
  fixture.detectChanges();

  const enlaces = fixture.debugElement
    .queryAll(By.directive(RouterLink))
    .map(elemento => ({
      ruta: elemento.injector.get(RouterLink)
        .urlTree?.toString(),
      deshabilitado: elemento.nativeElement.disabled
    }));

  expect(enlaces).toContainEqual({
    ruta: '/compras',
    deshabilitado: false
  });
});

it('debe mantener habilitado el botón Compras', () => {
  fixture.detectChanges();

  const elemento = fixture.nativeElement as HTMLElement;

  const boton = Array.from(
    elemento.querySelectorAll<HTMLButtonElement>(
      '.navigation-item'
    )
  ).find(
    boton => boton.textContent?.trim() === 'Compras'
  );

  expect(boton).toBeDefined();
  expect(boton?.disabled).toBe(false);
});

it('debe actualizar la visibilidad de Compras cuando cambian los permisos', () => {
  permisosMock.set([]);

  fixture.detectChanges();

  expect(obtenerOpcionesMenu()).not.toContain('Compras');

  permisosMock.set([
    Permisos.ComprasGestionar
  ]);

  fixture.detectChanges();

  expect(obtenerOpcionesMenu()).toContain('Compras');

  permisosMock.set([]);

  fixture.detectChanges();

  expect(obtenerOpcionesMenu()).not.toContain('Compras');
});

it('debe mostrar la sección Gestión Comercial con el permiso de compras', () => {
  permisosMock.set([
    Permisos.ComprasGestionar
  ]);

  fixture.detectChanges();

  expect(component.puedeVerGestionComercial()).toBe(true);
  expect(component.puedeVerFinanzas()).toBe(false);
  expect(component.puedeVerSistema()).toBe(false);

  expect(obtenerSeccionesMenu()).toContain(
    'GESTIÓN COMERCIAL'
  );
});
});