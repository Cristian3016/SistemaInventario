import { A11yModule } from '@angular/cdk/a11y';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { Permisos } from '../../../core/constants/permisos.constants';
import { AuthService } from '../../../core/services/auth.service';
import { RolService } from '../../../core/services/rol.service';
import { EstadoRolRespuesta, Rol } from '../../../models/rol.model';

@Component({
  selector: 'app-rol-estado',
  standalone: true,
  imports: [A11yModule],
  templateUrl: './rol-estado.component.html',
  styleUrl: './rol-estado.component.scss',
  host: {
    '(document:keydown.escape)': 'cerrar()',
  },
})
export class RolEstadoComponent {
  private readonly rolService = inject(RolService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly rol = input.required<Rol>();

  readonly guardado = output<EstadoRolRespuesta>();
  readonly cancelado = output<void>();

  readonly isSaving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly esDesactivacion = computed(
    () => this.rol().activo,
  );

  readonly titulo = computed(() =>
    this.esDesactivacion()
      ? 'Desactivar rol'
      : 'Activar rol',
  );

  readonly motivoBloqueo = computed(() => {
    if (
      !this.authService.hasPermission(Permisos.RolesGestionar) ||
      !this.authService.hasRole('Administrador')
    ) {
      return 'No tiene autorización para realizar esta operación.';
    }

    if (this.rol().id === 1) {
      return 'No se puede cambiar el estado del rol Administrador.';
    }

    return null;
  });

  confirmar(): void {
    if (this.isSaving() || this.motivoBloqueo()) {
      return;
    }

    this.errorMessage.set(null);
    this.isSaving.set(true);

    const rol = this.rol();

    const solicitud = rol.activo
      ? this.rolService.desactivarRol(rol.id)
      : this.rolService.activarRol(rol.id);

    solicitud
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: (respuesta) => {
          this.guardado.emit(respuesta);
        },
        error: (error: unknown) => {
          this.errorMessage.set(this.obtenerMensajeError(error));
        },
      });
  }

  cerrar(): void {
    if (this.isSaving()) {
      return;
    }

    this.cancelado.emit();
  }

  private obtenerMensajeError(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 401) {
        return 'Su sesión no es válida. Inicie sesión nuevamente.';
      }

      if (error.status === 403) {
        return 'No tiene autorización para realizar esta operación.';
      }

      if (error.status === 0) {
        return 'No se pudo conectar con el servidor.';
      }

      if ([400, 404, 409].includes(error.status)) {
        if (
          typeof error.error === 'string' &&
          error.error.trim()
        ) {
          return error.error;
        }

        if (
          typeof error.error?.mensaje === 'string' &&
          error.error.mensaje.trim()
        ) {
          return error.error.mensaje;
        }

        if (error.status === 400) {
          return 'La solicitud no es válida.';
        }

        if (error.status === 404) {
          return 'No se encontró el rol solicitado.';
        }

        if (error.status === 409) {
          return 'Existe un conflicto con el estado del rol.';
        }
      }
    }

    return 'No se pudo cambiar el estado del rol. Intente nuevamente.';
  }
}