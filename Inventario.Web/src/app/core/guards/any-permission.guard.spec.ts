import { TestBed } from '@angular/core/testing';
import {
  ActivatedRouteSnapshot,
  provideRouter,
  Router,
  RouterStateSnapshot,
  UrlTree,
} from '@angular/router';
import {
  firstValueFrom,
  Observable,
  of,
  throwError,
} from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { Permisos } from '../constants/permisos.constants';
import { AuthService } from '../services/auth.service';
import { anyPermissionGuard } from './any-permission.guard';

describe('AnyPermissionGuard', () => {
  let router: Router;

  const authServiceMock = {
    isAuthenticated: vi.fn(),
    currentProfile: vi.fn(),
    refresh: vi.fn(),
    getProfile: vi.fn(),
    hasPermission: vi.fn(),
  };

  const permisosRequeridos = [
    Permisos.RolesGestionar,
    Permisos.PermisosGestionar,
  ];

  const ruta = {} as ActivatedRouteSnapshot;

  const estado = {
    url: '/roles-permisos',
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
          useValue: authServiceMock,
        },
      ],
    });

    router = TestBed.inject(Router);
  });

  async function ejecutarGuard(
    permisos: string[] = permisosRequeridos,
  ) {
    const resultado = TestBed.runInInjectionContext(() =>
      anyPermissionGuard(...permisos)(ruta, estado),
    );

    return firstValueFrom(
      resultado as Observable<boolean | UrlTree>,
    );
  }

  describe('validación de permisos', () => {
    it.each([
      {
        roles: true,
        permisos: true,
        acceso: true,
      },
      {
        roles: true,
        permisos: false,
        acceso: true,
      },
      {
        roles: false,
        permisos: true,
        acceso: true,
      },
      {
        roles: false,
        permisos: false,
        acceso: false,
      },
    ])(
      'debería resolver el acceso con roles=$roles y permisos=$permisos',
      async ({ roles, permisos, acceso }) => {
        authServiceMock.hasPermission.mockImplementation(
          (permiso: string) => {
            if (permiso === Permisos.RolesGestionar) {
              return roles;
            }

            if (permiso === Permisos.PermisosGestionar) {
              return permisos;
            }

            return false;
          },
        );

        const resultado = await ejecutarGuard();

        if (acceso) {
          expect(resultado).toBe(true);
        } else {
          expect(resultado).toBeInstanceOf(UrlTree);

          expect(router.serializeUrl(resultado as UrlTree)).toBe(
            '/dashboard',
          );
        }
      },
    );

    it('debería denegar el acceso sin permisos requeridos', async () => {
      const resultado = await ejecutarGuard([]);

      expect(resultado).toBeInstanceOf(UrlTree);

      expect(router.serializeUrl(resultado as UrlTree)).toBe(
        '/dashboard',
      );

      expect(authServiceMock.hasPermission).not.toHaveBeenCalled();
    });

    it('debería detener la búsqueda al encontrar un permiso válido', async () => {
      const resultado = await ejecutarGuard();

      expect(resultado).toBe(true);

      expect(authServiceMock.hasPermission).toHaveBeenCalledTimes(1);

      expect(authServiceMock.hasPermission).toHaveBeenCalledWith(
        Permisos.RolesGestionar,
      );
    });
  });

  describe('validación de autenticación', () => {
    it('debería verificar los permisos con una sesión válida', async () => {
      const resultado = await ejecutarGuard();

      expect(resultado).toBe(true);

      expect(authServiceMock.isAuthenticated).toHaveBeenCalled();

      expect(authServiceMock.currentProfile).toHaveBeenCalled();

      expect(authServiceMock.refresh).not.toHaveBeenCalled();

      expect(authServiceMock.getProfile).not.toHaveBeenCalled();

      expect(authServiceMock.hasPermission).toHaveBeenCalled();
    });

    it('debería redirigir al login si no existe una sesión válida', async () => {
      authServiceMock.isAuthenticated.mockReturnValue(false);

      const resultado = await ejecutarGuard();

      expect(resultado).toBeInstanceOf(UrlTree);

      expect(router.serializeUrl(resultado as UrlTree)).toBe(
        '/login',
      );

      expect(authServiceMock.hasPermission).not.toHaveBeenCalled();
    });

    it('debería verificar los permisos después de recuperar la sesión', async () => {
      authServiceMock.isAuthenticated
        .mockReturnValueOnce(false)
        .mockReturnValueOnce(true);

      const resultado = await ejecutarGuard();

      expect(resultado).toBe(true);

      expect(authServiceMock.refresh).toHaveBeenCalledOnce();

      expect(authServiceMock.hasPermission).toHaveBeenCalledWith(
        Permisos.RolesGestionar,
      );
    });

    it('debería recuperar el perfil antes de verificar los permisos', async () => {
      authServiceMock.currentProfile
        .mockReturnValueOnce(null)
        .mockReturnValueOnce({});

      const resultado = await ejecutarGuard();

      expect(resultado).toBe(true);

      expect(authServiceMock.getProfile).toHaveBeenCalledOnce();

      expect(authServiceMock.hasPermission).toHaveBeenCalledOnce();
    });

    it('debería redirigir al login si falla la recuperación de sesión', async () => {
      authServiceMock.isAuthenticated.mockReturnValue(false);

      authServiceMock.refresh.mockReturnValue(
        throwError(() => new Error('Sesión expirada')),
      );

      const resultado = await ejecutarGuard();

      expect(resultado).toBeInstanceOf(UrlTree);

      expect(router.serializeUrl(resultado as UrlTree)).toBe(
        '/login',
      );

      expect(authServiceMock.hasPermission).not.toHaveBeenCalled();
    });

    it('debería redirigir al login si falla la recuperación del perfil', async () => {
      authServiceMock.currentProfile.mockReturnValue(null);

      authServiceMock.getProfile.mockReturnValue(
        throwError(() => new Error('Error de perfil')),
      );

      const resultado = await ejecutarGuard();

      expect(resultado).toBeInstanceOf(UrlTree);

      expect(router.serializeUrl(resultado as UrlTree)).toBe(
        '/login',
      );

      expect(authServiceMock.hasPermission).not.toHaveBeenCalled();
    });

    it('debería redirigir al login si no se obtiene el perfil', async () => {
      authServiceMock.currentProfile.mockReturnValue(null);

      const resultado = await ejecutarGuard();

      expect(resultado).toBeInstanceOf(UrlTree);

      expect(router.serializeUrl(resultado as UrlTree)).toBe(
        '/login',
      );

      expect(authServiceMock.getProfile).toHaveBeenCalledOnce();

      expect(authServiceMock.hasPermission).not.toHaveBeenCalled();
    });
  });
});