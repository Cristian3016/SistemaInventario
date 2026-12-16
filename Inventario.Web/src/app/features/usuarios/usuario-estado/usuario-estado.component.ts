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
import {
  Usuario,
  UsuarioEstadoResponse,
} from '../../../models/usuario.model';
import { UsuarioService } from '../../../core/services/usuario.service';

@Component({
  selector: 'app-usuario-estado',
  standalone: true,
  imports: [A11yModule],
  templateUrl: './usuario-estado.component.html',
  styleUrl: './usuario-estado.component.scss',
  host: {
    '(document:keydown.escape)': 'cerrar()',
  },
})
export class UsuarioEstadoComponent {
  private readonly usuarioService = inject(UsuarioService);
  private readonly destroyRef = inject(DestroyRef);

  readonly usuario = input.required<Usuario>();

  readonly guardado = output<UsuarioEstadoResponse>();
  readonly cancelado = output<void>();

  readonly isSaving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly esActivacion = computed(() => !this.usuario().activo);

  readonly titulo = computed(() =>
    this.esActivacion()
      ? 'Activar usuario'
      : 'Desactivar usuario',
  );

  readonly nombreCompleto = computed(() => {
    const usuario = this.usuario();

    return `${usuario.nombre} ${usuario.apellido}`;
  });

  confirmar(): void {
    if (this.isSaving()) {
      return;
    }

    this.errorMessage.set(null);
    this.isSaving.set(true);

    const usuario = this.usuario();

    const solicitud = usuario.activo
      ? this.usuarioService.desactivarUsuario(usuario.id)
      : this.usuarioService.activarUsuario(usuario.id);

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
        return 'No tiene autorización para cambiar el estado de este usuario.';
      }

      if (error.status === 0) {
        return 'No se pudo conectar con el servidor.';
      }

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

      if (error.status === 404) {
        return 'Usuario no encontrado.';
      }

      if (error.status === 409) {
        return 'No se pudo cambiar el estado del usuario debido a un conflicto.';
      }
    }

    return 'No se pudo cambiar el estado del usuario. Intente nuevamente.';
  }
}