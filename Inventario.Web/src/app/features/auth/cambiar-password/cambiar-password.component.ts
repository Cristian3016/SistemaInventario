import { CommonModule } from '@angular/common';
import { A11yModule } from '@angular/cdk/a11y';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  computed,
  DestroyRef,
  HostListener,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { finalize } from 'rxjs';

import {
  CambiarPasswordDto,
  CambiarPasswordResponse,
} from '../../../models/usuario.model';

import { UsuarioService } from '../../../core/services/usuario.service';

@Component({
  selector: 'app-cambiar-password',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    A11yModule,
  ],
  templateUrl: './cambiar-password.component.html',
  styleUrl: './cambiar-password.component.scss',
})
export class CambiarPasswordComponent {
  private readonly usuarioService = inject(UsuarioService);
  private readonly destroyRef = inject(DestroyRef);

  readonly usuarioId = input.required<number>();

  readonly guardado = output<CambiarPasswordResponse>();
  readonly cancelado = output<void>();

  readonly passwordActual = signal('');
  readonly passwordNueva = signal('');
  readonly confirmarPassword = signal('');

  readonly mostrarPasswordActual = signal(false);
  readonly mostrarPasswordNueva = signal(false);
  readonly mostrarConfirmarPassword = signal(false);

  readonly isSaving = signal(false);
  readonly guardadoExitoso = signal(false);
  readonly intentoGuardar = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly longitudValida = computed(() =>
    this.passwordNueva().length >= 12 &&
    this.passwordNueva().length <= 128,
  );

  readonly passwordDiferente = computed(() =>
    this.passwordNueva().trim().length > 0 &&
    this.passwordNueva() !== this.passwordActual(),
  );

  readonly passwordsCoinciden = computed(() =>
    this.confirmarPassword().trim().length > 0 &&
    this.passwordNueva() === this.confirmarPassword(),
  );

  readonly mensajeValidacion = computed<string | null>(() => {
    if (!this.passwordActual().trim()) {
      return 'La contraseña actual es obligatoria.';
    }

    if (!this.passwordNueva().trim()) {
      return 'La nueva contraseña es obligatoria.';
    }

    if (!this.confirmarPassword().trim()) {
      return 'Debes confirmar la nueva contraseña.';
    }

    if (!this.longitudValida()) {
      return 'La nueva contraseña debe tener entre 12 y 128 caracteres.';
    }

    if (!this.passwordsCoinciden()) {
      return 'Las nuevas contraseñas no coinciden.';
    }

    if (!this.passwordDiferente()) {
      return 'La nueva contraseña debe ser diferente de la actual.';
    }

    return null;
  });

  readonly formularioValido = computed(
    () => this.mensajeValidacion() === null,
  );

  togglePasswordActual(): void {
    if (!this.isSaving()) {
      this.mostrarPasswordActual.update(valor => !valor);
    }
  }

  togglePasswordNueva(): void {
    if (!this.isSaving()) {
      this.mostrarPasswordNueva.update(valor => !valor);
    }
  }

  toggleConfirmarPassword(): void {
    if (!this.isSaving()) {
      this.mostrarConfirmarPassword.update(valor => !valor);
    }
  }

  guardar(): void {
    if (this.isSaving() || this.guardadoExitoso()) {
      return;
    }

    this.intentoGuardar.set(true);
    this.errorMessage.set(null);

    if (!this.formularioValido()) {
      return;
    }

    const id = this.usuarioId();

    if (!Number.isSafeInteger(id) || id <= 0) {
      this.errorMessage.set(
        'No se pudo identificar al usuario autenticado.',
      );
      return;
    }

    const datos: CambiarPasswordDto = {
      passwordActual: this.passwordActual(),
      passwordNueva: this.passwordNueva(),
      confirmarPassword: this.confirmarPassword(),
    };

    this.isSaving.set(true);

    this.usuarioService
      .cambiarPassword(id, datos)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: respuesta => {
          this.guardadoExitoso.set(true);
          this.limpiarFormulario();
          this.guardado.emit(respuesta);
        },
        error: error => {
          this.errorMessage.set(
            this.obtenerMensajeError(error),
          );
        },
      });
  }

  cancelar(): void {
    if (this.isSaving() || this.guardadoExitoso()) {
      return;
    }

    this.limpiarFormulario();
    this.cancelado.emit();
  }

  @HostListener('document:keydown.escape', ['$event'])
onEscape(evento: Event): void {
  evento.preventDefault();
  this.cancelar();
}

  private limpiarFormulario(): void {
    this.passwordActual.set('');
    this.passwordNueva.set('');
    this.confirmarPassword.set('');

    this.mostrarPasswordActual.set(false);
    this.mostrarPasswordNueva.set(false);
    this.mostrarConfirmarPassword.set(false);

    this.intentoGuardar.set(false);
    this.errorMessage.set(null);
  }

  private obtenerMensajeError(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'No se pudo cambiar la contraseña. Intente nuevamente.';
    }

    if (error.status === 0) {
      return 'No se pudo conectar con el servidor.';
    }

    if (error.status === 401) {
      return 'La sesión ha expirado. Inicie sesión nuevamente.';
    }

    if (error.status === 403) {
      return 'No tiene autorización para realizar esta operación.';
    }

    if (error.status === 404) {
      return 'No se encontró el usuario.';
    }

    if (error.status === 400 || error.status === 409) {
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

      if (error.status === 409) {
        return 'Existe un conflicto. Intente nuevamente.';
      }

      return 'Verifique los datos ingresados.';
    }

    return 'No se pudo cambiar la contraseña. Intente nuevamente.';
  }
}