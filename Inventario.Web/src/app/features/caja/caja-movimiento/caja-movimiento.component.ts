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

import {
  MovimientoCajaService,
} from '../../../core/services/movimiento-caja.service';

import { AuthService } from '../../../core/services/auth.service';
import { Permisos } from '../../../core/constants/permisos.constants';

import {
  TipoMovimientoCaja,
  RegistrarMovimientoCajaDto,
  RegistrarMovimientoCajaResponse,
} from '../../../models/movimiento-caja.model';

@Component({
  selector: 'app-caja-movimiento',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    A11yModule,
  ],
  templateUrl: './caja-movimiento.component.html',
  styleUrl: './caja-movimiento.component.scss',
  host: {
    '(document:keydown.escape)': 'cancelar()',
  },
})
export class CajaMovimientoComponent {
  private readonly movimientoService =
    inject(MovimientoCajaService);

  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly cajaId = input.required<number>();
  readonly tipo = input.required<TipoMovimientoCaja>();
  readonly efectivoDisponible = input.required<number>();

  readonly cerrar = output<void>();

  readonly movimientoRegistrado =
    output<RegistrarMovimientoCajaResponse>();

  readonly monto = signal<number | null>(null);
  readonly concepto = signal('');
  readonly observacion = signal('');

  readonly isSaving = signal(false);
  readonly intentoEnvio = signal(false);
  readonly errorMessage = signal('');

  readonly puedeGestionarCaja = computed(() =>
    this.authService.hasPermission(Permisos.CajaGestionar),
  );

  readonly esIngreso = computed(
    () => this.tipo() === TipoMovimientoCaja.Ingreso,
  );

  readonly esEgreso = computed(
    () => this.tipo() === TipoMovimientoCaja.Egreso,
  );

  readonly titulo = computed(
    () => this.esIngreso()
      ? 'Registrar ingreso'
      : 'Registrar egreso',
  );

  readonly errorCaja = computed(() => {
    const id = this.cajaId();

    return !Number.isSafeInteger(id) || id <= 0
      ? 'El ID de la caja no es válido.'
      : '';
  });

  readonly errorTipo = computed(() =>
    !this.esIngreso() && !this.esEgreso()
      ? 'El tipo de movimiento no es válido.'
      : '',
  );

  readonly errorMonto = computed(() => {
    const monto = this.monto();

    if (monto === null) {
      return 'Ingresá el importe del movimiento.';
    }

    if (!Number.isFinite(monto)) {
      return 'El importe no es válido.';
    }

    if (monto <= 0) {
      return 'El importe debe ser mayor que cero.';
    }

    if (!Number.isSafeInteger(Math.round(monto * 100))) {
      return 'El importe supera el límite permitido.';
    }

    if (
      Math.abs(
        monto - Math.round(monto * 100) / 100,
      ) > 0.000000001
    ) {
      return 'El importe admite hasta dos decimales.';
    }

    if (
      this.esEgreso() &&
      monto > this.efectivoDisponible()
    ) {
      return 'El importe supera el efectivo disponible.';
    }

    return '';
  });

  readonly errorConcepto = computed(() => {
    const concepto = this.concepto().trim();

    if (!concepto) {
      return 'Ingresá el concepto del movimiento.';
    }

    if (concepto.length > 200) {
      return 'El concepto no puede superar los 200 caracteres.';
    }

    return '';
  });

  readonly errorObservacion = computed(() =>
    this.observacion().trim().length > 500
      ? 'La observación no puede superar los 500 caracteres.'
      : '',
  );

  readonly errorEfectivo = computed(() => {
    const efectivo = this.efectivoDisponible();

    return !Number.isFinite(efectivo) ||
      efectivo < 0 ||
      !Number.isSafeInteger(Math.round(efectivo * 100))
      ? 'El efectivo disponible no es válido.'
      : '';
  });

  readonly formularioValido = computed(
    () =>
      !this.errorCaja() &&
      !this.errorTipo() &&
      !this.errorEfectivo() &&
      !this.errorMonto() &&
      !this.errorConcepto() &&
      !this.errorObservacion(),
  );

  readonly puedeGuardar = computed(
    () =>
      this.puedeGestionarCaja() &&
      this.formularioValido() &&
      !this.isSaving(),
  );

  readonly efectivoResultante = computed(() => {
    if (this.errorEfectivo()) {
      return null;
    }

    const efectivo = this.efectivoDisponible();
    const monto = this.monto();

    if (
      monto === null ||
      this.errorMonto() ||
      this.errorTipo()
    ) {
      return efectivo;
    }

    const efectivoCentavos = Math.round(efectivo * 100);
    const montoCentavos = Math.round(monto * 100);

    const resultado = this.esIngreso()
      ? efectivoCentavos + montoCentavos
      : efectivoCentavos - montoCentavos;

    return Number.isSafeInteger(resultado)
      ? resultado / 100
      : null;
  });

  private readonly formatoMoneda = new Intl.NumberFormat(
    'es-AR',
    {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    },
  );

  actualizarMonto(valor: number | null): void {
    if (this.isSaving()) {
      return;
    }

    this.monto.set(valor);
    this.errorMessage.set('');
  }

  actualizarConcepto(valor: string): void {
    if (this.isSaving()) {
      return;
    }

    this.concepto.set(valor);
    this.errorMessage.set('');
  }

  actualizarObservacion(valor: string): void {
    if (this.isSaving()) {
      return;
    }

    this.observacion.set(valor);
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

    const monto = this.monto();

    if (monto === null) {
      return;
    }

    const datos: RegistrarMovimientoCajaDto = {
      tipo: this.tipo(),
      monto: Math.round(monto * 100) / 100,
      concepto: this.concepto().trim(),
      observacion: this.observacion().trim() || null,
    };

    this.isSaving.set(true);

    this.movimientoService
      .registrarMovimiento(
        this.cajaId(),
        datos,
      )
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: respuesta => {
          this.movimientoRegistrado.emit(respuesta);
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
        return 'No tenés permisos para registrar movimientos de caja.';

      case 404:
        return 'Caja no encontrada.';

      case 409: {
        const efectivo = error.error?.efectivoDisponible;

        if (
          typeof efectivo === 'number' &&
          Number.isFinite(efectivo)
        ) {
          return `${mensaje || 'Efectivo insuficiente en caja.'} Disponible: ${this.formatearMoneda(efectivo)}.`;
        }

        return mensaje ||
          'No se pudo registrar el movimiento debido a un conflicto.';
      }

      case 429:
        return 'Demasiadas solicitudes. Intentá nuevamente más tarde.';

      case 500:
        return 'Ocurrió un error interno en el servidor.';

      default:
        return 'No se pudo registrar el movimiento de caja.';
    }
  }
}