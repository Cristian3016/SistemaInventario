import {
  Component,
  DestroyRef,
  computed,
  inject,
  output,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { A11yModule } from '@angular/cdk/a11y';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import { CajaService } from '../../../core/services/caja.service';
import { AuthService } from '../../../core/services/auth.service';
import { Permisos } from '../../../core/constants/permisos.constants';

import {
  AbrirCajaDto,
  AbrirCajaResponse,
} from '../../../models/caja.model';

@Component({
  selector: 'app-caja-apertura',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    A11yModule,
  ],
  templateUrl: './caja-apertura.component.html',
  styleUrl: './caja-apertura.component.scss',
  host: {
    '(document:keydown.escape)': 'cancelar()',
  },
})
export class CajaAperturaComponent {
  private readonly cajaService = inject(CajaService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly cerrar = output<void>();
  readonly cajaAbierta = output<AbrirCajaResponse>();

  readonly montoInicial = signal<number | null>(null);
  readonly observaciones = signal('');
  readonly isSaving = signal(false);
  readonly intentoEnvio = signal(false);
  readonly errorMessage = signal('');

  readonly puedeGestionarCaja = computed(() =>
    this.authService.hasPermission(Permisos.CajaGestionar),
  );

  readonly errorMontoInicial = computed(() => {
    const monto = this.montoInicial();

    if (monto === null) {
      return 'Ingresá el monto inicial.';
    }

    if (!Number.isFinite(monto)) {
      return 'El monto inicial no es válido.';
    }

    if (monto < 0) {
      return 'El monto inicial no puede ser negativo.';
    }

    if (!Number.isSafeInteger(Math.round(monto * 100))) {
      return 'El monto inicial supera el límite permitido.';
    }

    if (
      Math.abs(
        monto - Math.round(monto * 100) / 100,
      ) > 0.000000001
    ) {
      return 'El monto inicial admite hasta dos decimales.';
    }

    return '';
  });

  readonly errorObservaciones = computed(() =>
    this.observaciones().trim().length > 500
      ? 'Las observaciones no pueden superar los 500 caracteres.'
      : '',
  );

  readonly formularioValido = computed(() =>
    !this.errorMontoInicial() &&
    !this.errorObservaciones(),
  );

  readonly puedeGuardar = computed(() =>
    this.puedeGestionarCaja() &&
    this.formularioValido() &&
    !this.isSaving(),
  );

  actualizarMontoInicial(valor: number | null): void {
    if (this.isSaving()) {
      return;
    }

    this.montoInicial.set(valor);
    this.errorMessage.set('');
  }

  actualizarObservaciones(valor: string): void {
    if (this.isSaving()) {
      return;
    }

    this.observaciones.set(valor);
    this.errorMessage.set('');
  }

  guardar(): void {
    if (
      this.isSaving() ||
      !this.puedeGestionarCaja()
    ) {
      return;
    }

    this.intentoEnvio.set(true);
    this.errorMessage.set('');

    if (!this.formularioValido()) {
      return;
    }

    const montoInicial = this.montoInicial();

    if (montoInicial === null) {
      return;
    }

    const observaciones = this.observaciones().trim();

    const datos: AbrirCajaDto = {
      montoInicial: Math.round(montoInicial * 100) / 100,
      observaciones: observaciones || null,
    };

    this.isSaving.set(true);

    this.cajaService
      .abrirCaja(datos)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: respuesta => {
          this.cajaAbierta.emit(respuesta);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(
            this.obtenerMensajeError(error),
          );
        },
      });
  }

  cancelar(): void {
    if (this.isSaving()) {
      return;
    }

    this.cerrar.emit();
  }

  cerrarMensajeError(): void {
    this.errorMessage.set('');
  }

  private obtenerMensajeError(
    error: HttpErrorResponse,
  ): string {
    const mensaje =
      typeof error.error === 'string'
        ? error.error.trim()
        : typeof error.error?.mensaje === 'string'
          ? error.error.mensaje.trim()
          : '';

    switch (error.status) {
      case 0:
        return 'No se pudo establecer conexión con el servidor.';

      case 400:
        return mensaje ||
          'Los datos ingresados no son válidos.';

      case 401:
        return 'Tu sesión ha expirado.';

      case 403:
        return 'No tenés permisos para abrir caja.';

      case 409:
        return mensaje ||
          'Ya existe una caja abierta.';

      case 429:
        return 'Demasiadas solicitudes. Intentá nuevamente más tarde.';

      case 500:
        return 'Ocurrió un error interno en el servidor.';

      default:
        return 'No se pudo realizar la apertura de caja.';
    }
  }
}