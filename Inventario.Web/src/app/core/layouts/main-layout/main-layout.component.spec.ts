import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, RouterLink, provideRouter } from '@angular/router';
import { By } from '@angular/platform-browser';
import { Observable, of, Subject, throwError } from 'rxjs';
import { describe, it, expect, beforeEach, vi } from 'vitest';

import { MainLayoutComponent } from './main-layout.component';
import { AuthService } from '../../services/auth.service';
import { Permisos } from '../../constants/permisos.constants';
import { Overlay } from '@angular/cdk/overlay';
import { UsuarioService } from '../../services/usuario.service';
import { CambiarPasswordComponent } from '../../../features/auth/cambiar-password/cambiar-password.component';
import { CambiarPasswordResponse } from '../../../models/usuario.model';

describe('MainLayoutComponent', () => {
  let component: MainLayoutComponent;
  let fixture: ComponentFixture<MainLayoutComponent>;
  let router: Router;

  const permisosMock = signal<readonly string[]>(
    Object.values(Permisos)
  );

type UsuarioSesionMock = {
  usuarioId: number | string;
  nombre: string;
  apellido: string;
  nombreUsuario: string;
};

const usuarioMock: UsuarioSesionMock = {
  usuarioId: 1,
  nombre: 'Usuario',
  apellido: 'Prueba',
  nombreUsuario: 'usuarioPrueba',
};

const usuarioActualMock = signal<UsuarioSesionMock | null>(
  usuarioMock,
);

const authServiceMock = {
  currentUser: usuarioActualMock,

  hasPermission: vi.fn((codigo: string): boolean =>
    permisosMock().includes(codigo),
  ),

  logout: vi.fn((): Observable<void> => of(undefined)),

  clearSession: vi.fn(() => {
    usuarioActualMock.set(null);
  }),
};

const scrollStrategyMock = {
  enable: vi.fn(),
  disable: vi.fn(),
};

const overlayMock = {
  scrollStrategies: {
    block: vi.fn(() => scrollStrategyMock),
  },
};

const respuestaPasswordMock: CambiarPasswordResponse = {
  mensaje:
    'Contraseña actualizada correctamente. Inicie sesión nuevamente.',
  id: 1,
  nombreUsuario: 'usuarioPrueba',
};

const usuarioServiceMock = {
  cambiarPassword: vi.fn(),
};

beforeEach(async () => {
  vi.clearAllMocks();

  permisosMock.set(Object.values(Permisos));

  usuarioActualMock.set({ ...usuarioMock });

  authServiceMock.logout.mockReset();
  authServiceMock.logout.mockReturnValue(of(undefined));

  usuarioServiceMock.cambiarPassword.mockReset();
  usuarioServiceMock.cambiarPassword.mockReturnValue(
    of(respuestaPasswordMock),
  );

  await TestBed.configureTestingModule({
    imports: [MainLayoutComponent],
    providers: [
      provideRouter([]),
      {
        provide: AuthService,
        useValue: authServiceMock,
      },
      {
        provide: Overlay,
        useValue: overlayMock,
      },
      {
        provide: UsuarioService,
        useValue: usuarioServiceMock,
      },
    ],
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
      '.navigation-item:disabled',
    ),
  ).map(boton => boton.textContent?.trim());

expect(opciones).toEqual([]);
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
  it('debe mostrar Auditoría como una opción habilitada', () => {
  fixture.detectChanges();

  const elemento: HTMLElement = fixture.nativeElement;

  const boton = Array.from(
    elemento.querySelectorAll<HTMLButtonElement>(
      '.navigation-item',
    ),
  ).find(
    opcion => opcion.textContent?.trim() === 'Auditoría',
  );

  expect(boton).toBeDefined();
  expect(boton?.disabled).toBe(false);
});

  it('debe permitir la navegación hacia Usuarios', () => {
    fixture.detectChanges();

    const enlaces = fixture.debugElement
      .queryAll(By.directive(RouterLink))
      .map(elemento => ({
        ruta: elemento.injector.get(RouterLink)
          .urlTree?.toString(),
        deshabilitado: elemento.nativeElement.disabled,
      }));

    expect(enlaces).toContainEqual({
      ruta: '/usuarios',
      deshabilitado: false,
    });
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
describe('cambio de contraseña', () => {
  it('debe iniciar con el modal cerrado', () => {
    fixture.detectChanges();

    expect(component.mostrarCambiarPassword()).toBe(false);
  });

  it('debe obtener el identificador numérico del usuario', () => {
    fixture.detectChanges();

    expect(component.usuarioId()).toBe(1);
  });

  it('debe convertir un identificador de tipo string', () => {
    usuarioActualMock.set({
      ...usuarioMock,
      usuarioId: '4',
    });

    fixture.detectChanges();

    expect(component.usuarioId()).toBe(4);
  });

  it('no debe abrir el modal con un identificador inválido', () => {
    usuarioActualMock.set({
      ...usuarioMock,
      usuarioId: 'invalido',
    });

    fixture.detectChanges();

    component.abrirCambiarPassword();

    expect(component.usuarioId()).toBeNull();
    expect(component.mostrarCambiarPassword()).toBe(false);
    expect(scrollStrategyMock.enable).not.toHaveBeenCalled();
  });

  it('no debe mostrar el botón sin un usuario autenticado', () => {
    usuarioActualMock.set(null);

    fixture.detectChanges();

    expect(component.usuarioId()).toBeNull();

    expect(
      fixture.nativeElement.querySelector(
        '.change-password-button',
      ),
    ).toBeNull();

    component.abrirCambiarPassword();

    expect(component.mostrarCambiarPassword()).toBe(false);
  });

  it('debe permitir cambiar la contraseña sin permisos asignados', () => {
    permisosMock.set([]);

    fixture.detectChanges();

    const boton = fixture.nativeElement.querySelector(
      '.change-password-button',
    ) as HTMLButtonElement;

    expect(boton).not.toBeNull();
    expect(boton.disabled).toBe(false);

    component.abrirCambiarPassword();

    expect(component.mostrarCambiarPassword()).toBe(true);
  });

  it('debe abrir el modal mediante el botón Cambiar contraseña', () => {
    fixture.detectChanges();

    const boton = fixture.nativeElement.querySelector(
      '.change-password-button',
    ) as HTMLButtonElement;

    boton.click();
    fixture.detectChanges();

    expect(component.mostrarCambiarPassword()).toBe(true);
    expect(scrollStrategyMock.enable).toHaveBeenCalledTimes(1);
  });

  it('debe renderizar el formulario con el identificador correcto', () => {
    usuarioActualMock.set({
      ...usuarioMock,
      usuarioId: '4',
    });

    fixture.detectChanges();

    component.abrirCambiarPassword();
    fixture.detectChanges();

    const modal = fixture.debugElement.query(
      By.directive(CambiarPasswordComponent),
    );

    expect(modal).not.toBeNull();

    const hijo =
      modal.componentInstance as CambiarPasswordComponent;

    expect(hijo.usuarioId()).toBe(4);
  });

  it('debe limpiar un error anterior al abrir el modal', () => {
    fixture.detectChanges();

    component.errorMessage.set('Error anterior');

    component.abrirCambiarPassword();

    expect(component.errorMessage()).toBe('');
  });

  it('no debe abrir dos modales simultáneamente', () => {
    fixture.detectChanges();

    component.abrirCambiarPassword();
    component.abrirCambiarPassword();

    fixture.detectChanges();

    expect(scrollStrategyMock.enable).toHaveBeenCalledTimes(1);

    expect(
      fixture.nativeElement.querySelectorAll(
        'app-cambiar-password',
      ).length,
    ).toBe(1);
  });

  it('debe cerrar el modal y restaurar el desplazamiento', () => {
    fixture.detectChanges();

    component.abrirCambiarPassword();
    component.cerrarCambiarPassword();

    fixture.detectChanges();

    expect(component.mostrarCambiarPassword()).toBe(false);

    expect(scrollStrategyMock.disable).toHaveBeenCalledTimes(1);

    expect(
      fixture.nativeElement.querySelector(
        'app-cambiar-password',
      ),
    ).toBeNull();
  });

  it('no debe restaurar el desplazamiento si el modal ya está cerrado', () => {
    fixture.detectChanges();

    component.cerrarCambiarPassword();

    expect(scrollStrategyMock.disable).not.toHaveBeenCalled();
  });

  it('debe cerrar el modal mediante el botón Cancelar del hijo', () => {
    fixture.detectChanges();

    component.abrirCambiarPassword();
    fixture.detectChanges();

    const boton = fixture.nativeElement.querySelector(
      'app-cambiar-password .btn-secondary',
    ) as HTMLButtonElement;

    expect(boton).not.toBeNull();

    boton.click();
    fixture.detectChanges();

    expect(component.mostrarCambiarPassword()).toBe(false);
    expect(scrollStrategyMock.disable).toHaveBeenCalledTimes(1);
    expect(authServiceMock.logout).not.toHaveBeenCalled();
  });

  it('debe cerrar el modal mediante la tecla Escape', () => {
    fixture.detectChanges();

    component.abrirCambiarPassword();
    fixture.detectChanges();

    document.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: 'Escape',
      }),
    );

    fixture.detectChanges();

    expect(component.mostrarCambiarPassword()).toBe(false);
    expect(authServiceMock.logout).not.toHaveBeenCalled();
  });

  it('debe deshabilitar los botones del encabezado con el modal abierto', () => {
    fixture.detectChanges();

    component.abrirCambiarPassword();
    fixture.detectChanges();

    const botonPassword = fixture.nativeElement.querySelector(
      '.change-password-button',
    ) as HTMLButtonElement;

    const botonLogout = fixture.nativeElement.querySelector(
      '.logout-button',
    ) as HTMLButtonElement;

    expect(botonPassword.disabled).toBe(true);
    expect(botonLogout.disabled).toBe(true);
  });

  it('no debe cerrar sesión mientras el modal está abierto', () => {
    fixture.detectChanges();

    component.abrirCambiarPassword();
    component.logout();

    expect(authServiceMock.logout).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('no debe abrir el modal durante el cierre de sesión', () => {
    const respuesta = new Subject<void>();

    authServiceMock.logout.mockReturnValue(respuesta);

    fixture.detectChanges();

    component.logout();
    component.abrirCambiarPassword();

    expect(component.isLoggingOut()).toBe(true);
    expect(component.mostrarCambiarPassword()).toBe(false);
    expect(scrollStrategyMock.enable).not.toHaveBeenCalled();

    respuesta.next(undefined);
    respuesta.complete();
  });

  it('debe cerrar la sesión después de cambiar la contraseña', () => {
    fixture.detectChanges();

    component.abrirCambiarPassword();
    component.onPasswordGuardado();

    expect(authServiceMock.logout).toHaveBeenCalledTimes(1);

    expect(authServiceMock.clearSession).toHaveBeenCalledTimes(1);

    expect(component.mostrarCambiarPassword()).toBe(false);
    expect(component.isLoggingOut()).toBe(false);

    expect(scrollStrategyMock.disable).toHaveBeenCalledTimes(1);

    expect(router.navigate).toHaveBeenCalledWith(
      ['/login'],
      { replaceUrl: true },
    );

    expect(usuarioActualMock()).toBeNull();
  });

  it('debe limpiar la sesión local aunque falle el logout posterior al cambio', () => {
    authServiceMock.logout.mockReturnValue(
      throwError(() => ({ status: 401 })),
    );

    fixture.detectChanges();

    component.abrirCambiarPassword();
    component.onPasswordGuardado();

    expect(authServiceMock.clearSession).toHaveBeenCalledTimes(1);
    expect(component.mostrarCambiarPassword()).toBe(false);
    expect(component.isLoggingOut()).toBe(false);

    expect(router.navigate).toHaveBeenCalledWith(
      ['/login'],
      { replaceUrl: true },
    );
  });

  it('no debe ejecutar dos cierres de sesión simultáneos después del cambio', () => {
    const respuesta = new Subject<void>();

    authServiceMock.logout.mockReturnValue(respuesta);

    fixture.detectChanges();

    component.abrirCambiarPassword();

    component.onPasswordGuardado();
    component.onPasswordGuardado();

    expect(authServiceMock.logout).toHaveBeenCalledTimes(1);
    expect(component.isLoggingOut()).toBe(true);
    expect(router.navigate).not.toHaveBeenCalled();

    respuesta.next(undefined);
    respuesta.complete();

    expect(component.isLoggingOut()).toBe(false);
    expect(router.navigate).toHaveBeenCalledTimes(1);
    expect(authServiceMock.clearSession).toHaveBeenCalledTimes(1);
  });

  it('no debe procesar un cambio de contraseña con el modal cerrado', () => {
    fixture.detectChanges();

    component.onPasswordGuardado();

    expect(authServiceMock.logout).not.toHaveBeenCalled();
    expect(authServiceMock.clearSession).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('debe completar el cambio de contraseña desde el componente hijo', () => {
    fixture.detectChanges();

    component.abrirCambiarPassword();
    fixture.detectChanges();

    const modal = fixture.debugElement.query(
      By.directive(CambiarPasswordComponent),
    );

    const hijo =
      modal.componentInstance as CambiarPasswordComponent;

    hijo.passwordActual.set('PasswordActual123');
    hijo.passwordNueva.set('PasswordNueva456');
    hijo.confirmarPassword.set('PasswordNueva456');

    hijo.guardar();

    expect(
      usuarioServiceMock.cambiarPassword,
    ).toHaveBeenCalledWith(1, {
      passwordActual: 'PasswordActual123',
      passwordNueva: 'PasswordNueva456',
      confirmarPassword: 'PasswordNueva456',
    });

    expect(authServiceMock.logout).toHaveBeenCalledTimes(1);

    expect(authServiceMock.clearSession).toHaveBeenCalledTimes(1);

    expect(router.navigate).toHaveBeenCalledWith(
      ['/login'],
      { replaceUrl: true },
    );

    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        'app-cambiar-password',
      ),
    ).toBeNull();
  });

  it('debe mantener abierta la sesión si falla el cambio de contraseña', () => {
    usuarioServiceMock.cambiarPassword.mockReturnValue(
      throwError(() => new Error('Error al cambiar contraseña')),
    );

    fixture.detectChanges();

    component.abrirCambiarPassword();
    fixture.detectChanges();

    const modal = fixture.debugElement.query(
      By.directive(CambiarPasswordComponent),
    );

    const hijo =
      modal.componentInstance as CambiarPasswordComponent;

    hijo.passwordActual.set('PasswordActual123');
    hijo.passwordNueva.set('PasswordNueva456');
    hijo.confirmarPassword.set('PasswordNueva456');

    hijo.guardar();

    expect(hijo.errorMessage()).not.toBeNull();
    expect(component.mostrarCambiarPassword()).toBe(true);
    expect(authServiceMock.logout).not.toHaveBeenCalled();
    expect(authServiceMock.clearSession).not.toHaveBeenCalled();
    expect(router.navigate).not.toHaveBeenCalled();
  });

  it('debe restaurar el desplazamiento al destruir el componente', () => {
    fixture.detectChanges();

    component.abrirCambiarPassword();

    fixture.destroy();

    expect(scrollStrategyMock.disable).toHaveBeenCalledTimes(1);
  });
});
});
