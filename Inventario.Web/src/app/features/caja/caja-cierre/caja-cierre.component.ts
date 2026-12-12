import {
  Component,
  DestroyRef,
  computed,
  inject,
  input,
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
  CerrarCajaDto,
  CerrarCajaResponse,
  ResultadoArqueo,
} from '../../../models/caja.model';

@Component({
  selector: 'app-caja-cierre',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    A11yModule,
  ],
  templateUrl: './caja-cierre.component.html',
  styleUrl: './caja-cierre.component.scss',
  host: {
    '(document:keydown.escape)': 'cancelar()',
  },
})
export class CajaCierreComponent {
  private readonly cajaService = inject(CajaService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly cajaId = input.required<number>();
  readonly montoEsperado = input.required<number>();

  readonly cerrar = output<void>();
  readonly cajaCerrada = output<CerrarCajaResponse>();

  readonly montoReal = signal<number | null>(null);
  readonly observaciones = signal('');
  readonly cierreConfirmado = signal(false);

  readonly isSaving = signal(false);
  readonly intentoEnvio = signal(false);
  readonly errorMessage = signal('');

  readonly puedeGestionarCaja = computed(() =>
    this.authService.hasPermission(Permisos.CajaGestionar),
  );

  readonly errorCaja = computed(() => {
    const id = this.cajaId();

    return !Number.isSafeInteger(id) || id <= 0
      ? 'El ID de la caja no es válido.'
      : '';
  });

  readonly errorMontoEsperado = computed(() => {
    const monto = this.montoEsperado();

    return !Number.isFinite(monto) ||
      monto < 0 ||
      !Number.isSafeInteger(Math.round(monto * 100))
      ? 'El monto esperado no es válido.'
      : '';
  });

  readonly errorMontoReal = computed(() => {
    const monto = this.montoReal();

    if (monto === null) {
      return 'Ingresá el efectivo contabilizado.';
    }

    if (!Number.isFinite(monto)) {
      return 'El monto real no es válido.';
    }

    if (monto < 0) {
      return 'El monto real no puede ser negativo.';
    }

    if (!Number.isSafeInteger(Math.round(monto * 100))) {
      return 'El monto real supera el límite permitido.';
    }

    if (
      Math.abs(
        monto - Math.round(monto * 100) / 100,
      ) > 0.000000001
    ) {
      return 'El monto real admite hasta dos decimales.';
    }

    return '';
  });

  readonly errorObservaciones = computed(() =>
    this.observaciones().trim().length > 500
      ? 'Las observaciones no pueden superar los 500 caracteres.'
      : '',
  );

  readonly diferencia = computed(() => {
    const monto = this.montoReal();

    if (
      monto === null ||
      this.errorMontoReal() ||
      this.errorMontoEsperado()
    ) {
      return null;
    }

    const realCentavos = Math.round(monto * 100);

    const esperadoCentavos = Math.round(
      this.montoEsperado() * 100,
    );

    return (realCentavos - esperadoCentavos) / 100;
  });

  readonly resultadoArqueo = computed<ResultadoArqueo | null>(
    () => {
      const diferencia = this.diferencia();

      if (diferencia === null) {
        return null;
      }

      if (diferencia > 0) {
        return 'Sobrante';
      }

      if (diferencia < 0) {
        return 'Faltante';
      }

      return 'Caja cuadrada';
    },
  );

  readonly formularioValido = computed(
    () =>
      !this.errorCaja() &&
      !this.errorMontoEsperado() &&
      !this.errorMontoReal() &&
      !this.errorObservaciones() &&
      this.cierreConfirmado(),
  );

  readonly puedeGuardar = computed(
    () =>
      this.puedeGestionarCaja() &&
      this.formularioValido() &&
      !this.isSaving(),
  );

  private readonly formatoMoneda = new Intl.NumberFormat(
    'es-AR',
    {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    },
  );

  actualizarMontoReal(valor: number | null): void {
    if (this.isSaving()) {
      return;
    }

    this.montoReal.set(valor);
    this.cierreConfirmado.set(false);
    this.errorMessage.set('');
  }

  actualizarObservaciones(valor: string): void {
    if (this.isSaving()) {
      return;
    }

    this.observaciones.set(valor);
    this.cierreConfirmado.set(false);
    this.errorMessage.set('');
  }

  actualizarConfirmacion(valor: boolean): void {
    if (this.isSaving()) {
      return;
    }

    this.cierreConfirmado.set(valor);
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

    const montoReal = this.montoReal();

    if (montoReal === null) {
      return;
    }

    const datos: CerrarCajaDto = {
      montoReal: Math.round(montoReal * 100) / 100,
      observaciones: this.observaciones().trim() || null,
    };

    this.isSaving.set(true);

    this.cajaService
      .cerrarCaja(
        this.cajaId(),
        datos,
      )
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: respuesta => {
          this.cajaCerrada.emit(respuesta);
        },
        error: (error: HttpErrorResponse) => {
          this.cierreConfirmado.set(false);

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

  formatearMoneda(valor: number | null): string {
    if (
      valor === null ||
      !Number.isFinite(valor)
    ) {
      return '—';
    }

    return this.formatoMoneda.format(valor);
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
        return 'No tenés permisos para cerrar caja.';

      case 404:
        return 'Caja no encontrada.';

      case 409:
        return mensaje ||
          'La caja ya está cerrada o existe un conflicto.';

      case 429:
        return 'Demasiadas solicitudes. Intentá nuevamente más tarde.';

      case 500:
        return 'Ocurrió un error interno en el servidor.';

      default:
        return 'No se pudo realizar el cierre de caja.';
    }
  }
}