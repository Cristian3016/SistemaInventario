import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { AuthService } from '../services/auth.service';
import { authGuard } from './auth.guard';
import { isObservable, from, of, map } from 'rxjs';

export const permissionGuard = (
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
      map(acceso => {
        if (acceso !== true) {
          return acceso;
        }

        const tienePermiso = permisos.every(
          permiso => authService.hasPermission(permiso)
        );

        return tienePermiso
          ? true
          : router.createUrlTree(['/dashboard']);
      })
    );
  };
};