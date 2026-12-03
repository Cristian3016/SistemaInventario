import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  Router,
  RouterStateSnapshot,
  provideRouter
} from '@angular/router';
import { Observable, firstValueFrom, of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { permisoGuard } from './permiso.guard';
import { AuthService } from '../services/auth.service';
import { Permisos } from '../constants/permisos.constants';

describe('permisoGuard', () => {
  let router: Router;

  const perfilMock = {
    permisos: [
      {
        id: 1,
        nombre: 'Consultar productos',
        codigo: Permisos.ProductosVer
      }
    ]
  };

  const authServiceMock = {
    isAuthenticated: vi.fn(),
    currentProfile: vi.fn(),
    hasPermission: vi.fn(),
    getProfile: vi.fn()
  };

  beforeEach(() => {
    vi.resetAllMocks();

    authServiceMock.isAuthenticated.mockReturnValue(true);
    authServiceMock.currentProfile.mockReturnValue(perfilMock);
    authServiceMock.hasPermission.mockReturnValue(true);
    authServiceMock.getProfile.mockReturnValue(of(perfilMock));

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

  const ejecutarGuard = async () => {
    const resultado = TestBed.runInInjectionContext(() =>
      permisoGuard(Permisos.ProductosVer)(
        {} as ActivatedRouteSnapshot,
        {} as RouterStateSnapshot
      )
    );

    return resultado instanceof Observable
      ? await firstValueFrom(resultado)
      : await resultado;
  };

  it('debe permitir el acceso cuando el usuario tiene el permiso', async () => {
    const resultado = await ejecutarGuard();

    expect(resultado).toBe(true);

    expect(authServiceMock.hasPermission)
      .toHaveBeenCalledWith(Permisos.ProductosVer);
  });

  it('debe redirigir al login cuando no existe autenticacion', async () => {
    authServiceMock.isAuthenticated.mockReturnValue(false);

    const resultado = await ejecutarGuard();

    expect(resultado).toEqual(
      router.createUrlTree(['/login'])
    );

    expect(authServiceMock.getProfile).not.toHaveBeenCalled();
  });

  it('debe redirigir al dashboard cuando falta el permiso', async () => {
    authServiceMock.hasPermission.mockReturnValue(false);

    const resultado = await ejecutarGuard();

    expect(resultado).toEqual(
      router.createUrlTree(['/dashboard'])
    );
  });

  it('no debe solicitar el perfil cuando ya esta disponible', async () => {
    await ejecutarGuard();

    expect(authServiceMock.getProfile).not.toHaveBeenCalled();
  });

  it('debe solicitar el perfil cuando no esta disponible', async () => {
    authServiceMock.currentProfile.mockReturnValue(null);

    const resultado = await ejecutarGuard();

    expect(authServiceMock.getProfile).toHaveBeenCalledTimes(1);
    expect(resultado).toBe(true);
  });

  it('debe denegar el acceso si el perfil obtenido no tiene el permiso', async () => {
    authServiceMock.currentProfile.mockReturnValue(null);
    authServiceMock.hasPermission.mockReturnValue(false);

    const resultado = await ejecutarGuard();

    expect(authServiceMock.getProfile).toHaveBeenCalledTimes(1);

    expect(resultado).toEqual(
      router.createUrlTree(['/dashboard'])
    );
  });

  it('debe redirigir al dashboard si falla la carga del perfil', async () => {
    authServiceMock.currentProfile.mockReturnValue(null);

    authServiceMock.getProfile.mockReturnValue(
      throwError(() => ({ status: 500 }))
    );

    const resultado = await ejecutarGuard();

    expect(resultado).toEqual(
      router.createUrlTree(['/dashboard'])
    );
  });

  it('debe redirigir al login si la sesion deja de estar autenticada', async () => {
    authServiceMock.currentProfile.mockReturnValue(null);

    authServiceMock.isAuthenticated
      .mockReturnValueOnce(true)
      .mockReturnValue(false);

    authServiceMock.getProfile.mockReturnValue(
      throwError(() => ({ status: 401 }))
    );

    const resultado = await ejecutarGuard();

    expect(resultado).toEqual(
      router.createUrlTree(['/login'])
    );
  });
});