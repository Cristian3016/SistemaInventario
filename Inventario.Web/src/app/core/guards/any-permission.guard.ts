import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { from, isObservable, map, of } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { authGuard } from './auth.guard';

export const anyPermissionGuard = (
  ...permisos: string[]
): CanActivateFn => {
  return (route, state) => {
    const authService = inject(AuthService);
    const router = inject(Router);

    const resultado = authGuard(route, state);

    const resultado$ = isObservable(resultado)
      ? resultado
      : resultado instanceof Promise
        ? from(resultado)
        : of(resultado);

    return resultado$.pipe(
      map((acceso) => {
        if (acceso !== true) {
          return acceso;
        }

        const tienePermiso = permisos.some((permiso) =>
          authService.hasPermission(permiso),
        );

        return tienePermiso
          ? true
          : router.createUrlTree(['/dashboard']);
      }),
    );
  };
};