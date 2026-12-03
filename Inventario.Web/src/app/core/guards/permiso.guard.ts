import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';
import { catchError, map, of } from 'rxjs';

import { AuthService } from '../services/auth.service';
import { CodigoPermiso } from '../constants/permisos.constants';

export function permisoGuard(codigo: CodigoPermiso): CanActivateFn {
  return () => {
    const authService = inject(AuthService);
    const router = inject(Router);

    const verificarPermiso = (): boolean | UrlTree => {
      if (!authService.isAuthenticated()) {
        return router.createUrlTree(['/login']);
      }

      return authService.hasPermission(codigo)
        ? true
        : router.createUrlTree(['/dashboard']);
    };

    if (!authService.isAuthenticated()) {
      return router.createUrlTree(['/login']);
    }

    if (authService.currentProfile()) {
      return verificarPermiso();
    }

    return authService.getProfile().pipe(
      map(() => verificarPermiso()),
      catchError(() =>
        of(
          router.createUrlTree([
            authService.isAuthenticated()
              ? '/dashboard'
              : '/login'
          ])
        )
      )
    );
  };
}