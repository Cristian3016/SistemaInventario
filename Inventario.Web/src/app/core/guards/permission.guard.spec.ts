import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  UrlTree,
  provideRouter
} from '@angular/router';
import { firstValueFrom, Observable, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AuthService } from '../services/auth.service';
import { Permisos } from '../constants/permisos.constants';
import { permissionGuard } from './permission.guard';

describe('PermissionGuard', () => {
  let router: Router;

  const authServiceMock = {
    isAuthenticated: vi.fn(),
    currentProfile: vi.fn(),
    refresh: vi.fn(),
    getProfile: vi.fn(),
    hasPermission: vi.fn()
  };

  const ruta = {} as ActivatedRouteSnapshot;

  const estado = {
    url: '/categorias'
  } as RouterStateSnapshot;

  beforeEach(() => {
    vi.resetAllMocks();

    authServiceMock.isAuthenticated.mockReturnValue(true);
    authServiceMock.currentProfile.mockReturnValue({});
    authServiceMock.refresh.mockReturnValue(of(null));
    authServiceMock.getProfile.mockReturnValue(of(null));
    authServiceMock.hasPermission.mockReturnValue(true);

    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: AuthService,
          useValue: authServiceMock
        }
      ]
    });

    router = TestBed.inject(Router);
  });

  async function ejecutarGuard(...permisos: string[]) {
    const resultado = TestBed.runInInjectionContext(() =>
      permissionGuard(...permisos)(ruta, estado)
    );

    return firstValueFrom(
      resultado as Observable<boolean | UrlTree>
    );
  }

  it('debería permitir el acceso con el permiso requerido', async () => {
    const resultado = await ejecutarGuard(
      Permisos.CategoriasGestionar
    );

    expect(resultado).toBe(true);
    expect(authServiceMock.hasPermission)
      .toHaveBeenCalledWith(Permisos.CategoriasGestionar);
  });

  it('debería redirigir al dashboard sin el permiso requerido', async () => {
    authServiceMock.hasPermission.mockReturnValue(false);

    const resultado = await ejecutarGuard(
      Permisos.CategoriasGestionar
    );

    expect(resultado).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(resultado as UrlTree))
      .toBe('/dashboard');
  });

  it('debería permitir el acceso con todos los permisos requeridos', async () => {
    const resultado = await ejecutarGuard(
      Permisos.ProductosVer,
      Permisos.CategoriasGestionar
    );

    expect(resultado).toBe(true);
    expect(authServiceMock.hasPermission)
      .toHaveBeenCalledTimes(2);
  });

  it('debería rechazar el acceso cuando falta uno de los permisos', async () => {
    authServiceMock.hasPermission.mockImplementation(
      permiso => permiso === Permisos.ProductosVer
    );

    const resultado = await ejecutarGuard(
      Permisos.ProductosVer,
      Permisos.CategoriasGestionar
    );

    expect(resultado).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(resultado as UrlTree))
      .toBe('/dashboard');
  });

  it('debería redirigir al login si no existe una sesión válida', async () => {
    authServiceMock.isAuthenticated.mockReturnValue(false);

    const resultado = await ejecutarGuard(
      Permisos.CategoriasGestionar
    );

    expect(resultado).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(resultado as UrlTree))
      .toBe('/login');

    expect(authServiceMock.hasPermission)
      .not.toHaveBeenCalled();
  });

  it('debería verificar los permisos después de recuperar la sesión', async () => {
    authServiceMock.isAuthenticated
      .mockReturnValueOnce(false)
      .mockReturnValueOnce(true);

    const resultado = await ejecutarGuard(
      Permisos.CategoriasGestionar
    );

    expect(resultado).toBe(true);
    expect(authServiceMock.refresh).toHaveBeenCalledOnce();
    expect(authServiceMock.hasPermission)
      .toHaveBeenCalledWith(Permisos.CategoriasGestionar);
  });

  it('debería recuperar el perfil antes de verificar los permisos', async () => {
    authServiceMock.currentProfile
      .mockReturnValueOnce(null)
      .mockReturnValueOnce({});

    const resultado = await ejecutarGuard(
      Permisos.CategoriasGestionar
    );

    expect(resultado).toBe(true);
    expect(authServiceMock.getProfile).toHaveBeenCalledOnce();
    expect(authServiceMock.hasPermission)
      .toHaveBeenCalledOnce();
  });

  it('debería redirigir al login si falla la recuperación de sesión', async () => {
    authServiceMock.isAuthenticated.mockReturnValue(false);

    authServiceMock.refresh.mockReturnValue(
      throwError(() => new Error('Sesión expirada'))
    );

    const resultado = await ejecutarGuard(
      Permisos.CategoriasGestionar
    );

    expect(resultado).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(resultado as UrlTree))
      .toBe('/login');
  });

  it('debería redirigir al login si falla la recuperación del perfil', async () => {
    authServiceMock.currentProfile.mockReturnValue(null);

    authServiceMock.getProfile.mockReturnValue(
      throwError(() => new Error('Error de perfil'))
    );

    const resultado = await ejecutarGuard(
      Permisos.CategoriasGestionar
    );

    expect(resultado).toBeInstanceOf(UrlTree);
    expect(router.serializeUrl(resultado as UrlTree))
      .toBe('/login');
  });
});