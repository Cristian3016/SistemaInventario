import {
  Component,
  DestroyRef,
  computed,
  inject,
  signal
} from '@angular/core';

import {
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router';

import { catchError, finalize, of } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { AuthService } from '../../services/auth.service';
import { Permisos } from '../../constants/permisos.constants';
import { Overlay } from '@angular/cdk/overlay';

import { CambiarPasswordComponent } from '../../../features/auth/cambiar-password/cambiar-password.component';

@Component({
  selector: 'app-main-layout',
  standalone: true,
imports: [
  RouterOutlet,
  RouterLink,
  RouterLinkActive,
  CambiarPasswordComponent,
],
  templateUrl: './main-layout.component.html',
  styleUrl: './main-layout.component.scss'
})
export class MainLayoutComponent {
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly scrollStrategy =
  inject(Overlay).scrollStrategies.block();

readonly mostrarCambiarPassword = signal(false);

readonly usuarioId = computed<number | null>(() => {
  const id = Number(this.currentUser()?.usuarioId);

  return Number.isSafeInteger(id) && id > 0
    ? id
    : null;
});
constructor() {
  this.destroyRef.onDestroy(() => {
    if (this.mostrarCambiarPassword()) {
      this.scrollStrategy.disable();
    }
  });
}

  readonly currentUser = this.authService.currentUser;
  readonly sidebarOpen = signal(true);
  readonly isLoggingOut = signal(false);
  readonly errorMessage = signal('');

  readonly puedeVerProductos = computed(() =>
    this.authService.hasPermission(Permisos.ProductosVer)
  );

  readonly puedeVerCategorias = computed(() =>
    this.authService.hasPermission(Permisos.CategoriasGestionar)
  );

  readonly puedeVerMarcas = computed(() =>
    this.authService.hasPermission(Permisos.MarcasGestionar)
  );

  readonly puedeVerUnidades = computed(() =>
    this.authService.hasPermission(Permisos.UnidadesGestionar)
  );

  readonly puedeVerInventario = computed(() =>
    this.authService.hasPermission(Permisos.StockGestionar)
  );

  readonly puedeVerCompras = computed(() =>
    this.authService.hasPermission(Permisos.ComprasGestionar)
  );

  readonly puedeVerVentas = computed(() =>
  this.authService.hasPermission(Permisos.VentasVer)
);

  readonly puedeVerProveedores = computed(() =>
    this.authService.hasPermission(Permisos.ProveedoresGestionar)
  );

  readonly puedeVerClientes = computed(() =>
    this.authService.hasPermission(Permisos.ClientesGestionar)
  );

  readonly puedeVerCaja = computed(() =>
    this.authService.hasPermission(Permisos.CajaGestionar)
  );

  readonly puedeVerReportes = computed(() =>
    this.authService.hasPermission(Permisos.ReportesVer)
  );

  readonly puedeVerUsuarios = computed(() =>
    this.authService.hasPermission(Permisos.UsuariosGestionar)
  );

  readonly puedeVerRolesPermisos = computed(() =>
    this.authService.hasPermission(Permisos.RolesGestionar) ||
    this.authService.hasPermission(Permisos.PermisosGestionar)
  );

  readonly puedeVerAuditoria = computed(() =>
    this.authService.hasPermission(Permisos.AuditoriaVer)
  );

  readonly puedeVerGestionComercial = computed(() =>
    this.puedeVerProductos() ||
    this.puedeVerCategorias() ||
    this.puedeVerMarcas() ||
    this.puedeVerUnidades() ||
    this.puedeVerInventario() ||
    this.puedeVerCompras() ||
    this.puedeVerVentas() ||
    this.puedeVerProveedores() ||
    this.puedeVerClientes()
  );

  readonly puedeVerFinanzas = computed(() =>
    this.puedeVerCaja() ||
    this.puedeVerReportes()
  );

  readonly puedeVerSistema = computed(() =>
    this.puedeVerUsuarios() ||
    this.puedeVerRolesPermisos() ||
    this.puedeVerAuditoria()
  );

  toggleSidebar(): void {
    this.sidebarOpen.update(value => !value);
  }
  abrirCambiarPassword(): void {
  if (
    this.isLoggingOut() ||
    this.mostrarCambiarPassword() ||
    this.usuarioId() === null
  ) {
    return;
  }

  this.errorMessage.set('');
  this.mostrarCambiarPassword.set(true);
  this.scrollStrategy.enable();
}

cerrarCambiarPassword(): void {
  if (!this.mostrarCambiarPassword()) {
    return;
  }

  this.mostrarCambiarPassword.set(false);
  this.scrollStrategy.disable();
}

onPasswordGuardado(): void {
  if (
    !this.mostrarCambiarPassword() ||
    this.isLoggingOut()
  ) {
    return;
  }

  this.isLoggingOut.set(true);

  this.authService.logout()
    .pipe(
      catchError(() => of(undefined)),
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.isLoggingOut.set(false)),
    )
    .subscribe({
      next: () => {
        this.authService.clearSession();
        this.cerrarCambiarPassword();

        void this.router.navigate(['/login'], {
          replaceUrl: true,
        });
      },
    });
}

  logout(): void {
  if (
    this.isLoggingOut() ||
    this.mostrarCambiarPassword()
  ) {
    return;
  }

  this.errorMessage.set('');
  this.isLoggingOut.set(true);

  this.authService.logout()
    .pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.isLoggingOut.set(false)),
    )
    .subscribe({
      next: () => {
        void this.router.navigate(['/login'], {
          replaceUrl: true,
        });
      },
      error: () => {
        this.errorMessage.set(
          'No se pudo cerrar la sesión. Intentá nuevamente.',
        );
      },
    });
  }
}