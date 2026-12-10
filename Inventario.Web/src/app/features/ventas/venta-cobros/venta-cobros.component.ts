import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import { AuthService } from '../../../core/services/auth.service';
import { PagoVentaService } from '../../../core/services/pago-venta.service';
import { MetodoPagoService } from '../../../core/services/metodo-pago.service';

import {
  PagosVentaResponse,
  RegistrarPagoVentaDto,
  PagoVenta,
} from '../../../models/pago-venta.model';

import {
  MetodoPago,
} from '../../../models/metodo-pago.model';

@Component({
  selector: 'app-venta-cobros',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
  ],
  templateUrl: './venta-cobros.component.html',
  styleUrl: './venta-cobros.component.scss',
})
export class VentaCobrosComponent implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly pagoVentaService = inject(PagoVentaService);
  private readonly metodoPagoService = inject(MetodoPagoService);
  private readonly destroyRef = inject(DestroyRef);

  readonly ventaId = input.required<number>();

  readonly cobroRegistrado = output<string>();
  readonly guardadoEnCurso = output<boolean>();
  readonly formularioAbierto = output<boolean>();

  readonly resumen = signal<PagosVentaResponse | null>(null);
  readonly metodosPago = signal<MetodoPago[]>([]);

  readonly isLoading = signal(false);
  readonly isLoadingMetodos = signal(false);
  readonly isSaving = signal(false);

  readonly errorMessage = signal('');
  readonly errorCarga = signal(false);
  readonly errorMetodos = signal('');
  readonly errorFormulario = signal('');
  readonly successMessage = signal('');

  readonly mostrarFormulario = signal(false);

  readonly metodoPagoId = signal<number | null>(null);
  readonly monto = signal<number | null>(null);
  readonly referenciaOperacion = signal('');

  readonly puedeVerVentas = computed(() =>
    this.authService.hasPermission('VENTAS_VER'),
  );

  readonly puedeRegistrarCobros = computed(() =>
    this.authService.hasPermission('COBROS_REGISTRAR'),
  );

  readonly pagos = computed(
    () => this.resumen()?.pagos ?? [],
  );

  readonly totalVenta = computed(
    () => this.resumen()?.totalVenta ?? 0,
  );

  readonly totalPagado = computed(
    () => this.resumen()?.totalPagado ?? 0,
  );

  readonly saldoPendiente = computed(
    () => this.resumen()?.saldoPendiente ?? 0,
  );

  readonly estadoPago = computed(
    () => this.resumen()?.estadoPago ?? null,
  );

  readonly cantidadPagos = computed(
    () => this.resumen()?.cantidadPagos ?? 0,
  );

  readonly porcentajeCobrado = computed(() => {
    const total = this.totalVenta();
    const pagado = this.totalPagado();

    if (
      total <= 0 ||
      !Number.isFinite(total) ||
      !Number.isFinite(pagado)
    ) {
      return 0;
    }

    return Math.min(
      100,
      Math.max(
        0,
        (pagado / total) * 100,
      ),
    );
  });

  readonly metodoSeleccionado = computed(() => {
    const id = this.metodoPagoId();

    return this.metodosPago().find(
      metodo => metodo.id === id && metodo.activo,
    ) ?? null;
  });

  readonly puedeAbrirFormulario = computed(
    () =>
      this.puedeVerVentas() &&
      this.puedeRegistrarCobros() &&
      this.resumen()?.estadoVenta === 'Confirmada' &&
      this.saldoPendiente() > 0 &&
      !this.isLoading() &&
      !this.isSaving() &&
      !this.errorCarga() &&
      !this.mostrarFormulario(),
  );

  readonly formularioValido = computed(
    () => this.validarFormulario() === '',
  );

  readonly puedeGuardarCobro = computed(
    () =>
      this.puedeVerVentas() &&
      this.puedeRegistrarCobros() &&
      this.resumen()?.estadoVenta === 'Confirmada' &&
      this.saldoPendiente() > 0 &&
      this.mostrarFormulario() &&
      !this.isLoading() &&
      !this.isLoadingMetodos() &&
      !this.isSaving() &&
      !this.errorCarga() &&
      !this.errorMetodos() &&
      this.formularioValido(),
  );

  readonly saldoPosterior = computed(() => {
    const monto = this.monto();

    if (
      monto === null ||
      !Number.isFinite(monto) ||
      monto <= 0 ||
      monto > this.saldoPendiente()
    ) {
      return this.saldoPendiente();
    }

    return this.redondearMoneda(
      this.saldoPendiente() - monto,
    );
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

  private readonly formatoFecha = new Intl.DateTimeFormat(
    'es-AR',
    {
      dateStyle: 'short',
      timeStyle: 'short',
      hourCycle: 'h23',
      timeZone: 'America/Argentina/Cordoba',
    },
  );

  ngOnInit(): void {
    this.cargarCobros();
  }

  cargarCobros(): void {
    if (
      !this.puedeVerVentas() ||
      this.isLoading() ||
      this.isSaving() ||
      this.mostrarFormulario()
    ) {
      return;
    }

    const id = this.ventaId();

    if (!Number.isSafeInteger(id) || id <= 0) {
      this.resumen.set(null);
      this.errorCarga.set(true);
      this.errorMessage.set(
        'El ID de la venta no es válido.',
      );
      return;
    }

    this.isLoading.set(true);
    this.errorCarga.set(false);
    this.errorMessage.set('');

    this.pagoVentaService
      .getPagosVenta(id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: respuesta => {
          this.resumen.set(respuesta);
        },
        error: (error: HttpErrorResponse) => {
          this.resumen.set(null);
          this.errorCarga.set(true);

          this.errorMessage.set(
            this.obtenerMensajeError(
              error,
              'No se pudo cargar la información de cobros.',
            ),
          );
        },
      });
  }

  abrirFormulario(): void {
    if (!this.puedeAbrirFormulario()) {
      return;
    }

    this.errorMessage.set('');
    this.successMessage.set('');

    this.limpiarFormulario();

    this.monto.set(this.saldoPendiente());
    this.mostrarFormulario.set(true);
    this.formularioAbierto.emit(true);

    this.cargarMetodosPago();
  }

  cerrarFormulario(): void {
    if (
      this.isSaving() ||
      !this.mostrarFormulario()
    ) {
      return;
    }

    this.mostrarFormulario.set(false);
    this.limpiarFormulario();
    this.formularioAbierto.emit(false);
  }

  cargarMetodosPago(): void {
    if (
      !this.puedeVerVentas() ||
      !this.puedeRegistrarCobros() ||
      !this.mostrarFormulario() ||
      this.isLoadingMetodos() ||
      this.isSaving()
    ) {
      return;
    }

    this.isLoadingMetodos.set(true);
    this.errorMetodos.set('');
    this.metodosPago.set([]);

    this.metodoPagoService
      .getMetodosPago(true)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() =>
          this.isLoadingMetodos.set(false),
        ),
      )
      .subscribe({
        next: metodos => {
          const activos = metodos.filter(
            metodo => metodo.activo,
          );

          this.metodosPago.set(activos);

          if (
            !activos.some(
              metodo => metodo.id === this.metodoPagoId(),
            )
          ) {
            this.metodoPagoId.set(null);
          }
        },
        error: (error: HttpErrorResponse) => {
          this.metodosPago.set([]);
          this.metodoPagoId.set(null);

          this.errorMetodos.set(
            this.obtenerMensajeError(
              error,
              'No se pudieron cargar los métodos de pago.',
            ),
          );
        },
      });
  }

  seleccionarMetodoPago(id: number | null): void {
    if (
      this.isSaving() ||
      this.isLoadingMetodos() ||
      !this.mostrarFormulario()
    ) {
      return;
    }

    const metodo = this.metodosPago().find(
      item => item.id === id && item.activo,
    );

    this.metodoPagoId.set(metodo?.id ?? null);
    this.errorFormulario.set('');
  }

  actualizarMonto(valor: number | null): void {
    if (
      this.isSaving() ||
      !this.mostrarFormulario()
    ) {
      return;
    }

    this.monto.set(valor);
    this.errorFormulario.set('');
  }

  actualizarReferencia(valor: string): void {
    if (
      this.isSaving() ||
      !this.mostrarFormulario()
    ) {
      return;
    }

    this.referenciaOperacion.set(valor);
    this.errorFormulario.set('');
  }

  utilizarSaldoPendiente(): void {
    if (
      this.isSaving() ||
      !this.mostrarFormulario()
    ) {
      return;
    }

    this.monto.set(this.saldoPendiente());
    this.errorFormulario.set('');
  }

  registrarCobro(): void {
    if (
      !this.puedeVerVentas() ||
      !this.puedeRegistrarCobros() ||
      !this.mostrarFormulario() ||
      this.resumen()?.estadoVenta !== 'Confirmada' ||
      this.isLoading() ||
      this.isLoadingMetodos() ||
      this.isSaving() ||
      this.errorCarga() ||
      this.errorMetodos()
    ) {
      return;
    }

    const mensajeValidacion =
      this.validarFormulario();

    if (mensajeValidacion) {
      this.errorFormulario.set(mensajeValidacion);
      return;
    }

    const id = this.ventaId();
    const metodo = this.metodoSeleccionado();
    const monto = this.monto();

    if (
      !Number.isSafeInteger(id) ||
      id <= 0 ||
      !metodo ||
      monto === null
    ) {
      return;
    }

    const referencia =
      this.referenciaOperacion().trim();

    const datos: RegistrarPagoVentaDto = {
      metodoPagoId: metodo.id,
      monto,
      referenciaOperacion: referencia || null,
    };

    this.isSaving.set(true);
    this.guardadoEnCurso.emit(true);

    this.errorFormulario.set('');
    this.errorMessage.set('');
    this.successMessage.set('');

    this.pagoVentaService
      .registrarPago(id, datos)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.isSaving.set(false);
          this.guardadoEnCurso.emit(false);
        }),
      )
      .subscribe({
        next: respuesta => {
          const pago: PagoVenta = {
            id: respuesta.id,
            cajaId: respuesta.cajaId,
            metodoPagoId: respuesta.metodoPagoId,
            metodoPago: respuesta.metodoPago,
            esEfectivo: respuesta.esEfectivo,
            monto: respuesta.monto,
            referenciaOperacion:
              respuesta.referenciaOperacion,
            fechaPago: respuesta.fechaPago,
          };

          this.resumen.update(actual => {
            if (!actual) {
              return actual;
            }

            const pagos = [
              pago,
              ...actual.pagos.filter(
                item => item.id !== pago.id,
              ),
            ];

            return {
              ...actual,
              totalVenta: respuesta.totalVenta,
              totalPagado: respuesta.totalPagado,
              saldoPendiente: respuesta.saldoPendiente,
              estadoPago: respuesta.estadoPago,
              cantidadPagos: pagos.length,
              pagos,
            };
          });

          this.mostrarFormulario.set(false);
          this.limpiarFormulario();
          this.formularioAbierto.emit(false);

          this.successMessage.set(
            respuesta.mensaje,
          );

          this.cobroRegistrado.emit(
            respuesta.mensaje,
          );
        },
        error: (error: HttpErrorResponse) => {
          this.errorFormulario.set(
            this.obtenerMensajeError(
              error,
              'No se pudo registrar el cobro.',
            ),
          );
        },
      });
  }

  cerrarMensajeError(): void {
    this.errorMessage.set('');
  }

  cerrarMensajeExito(): void {
    this.successMessage.set('');
  }

  formatearMoneda(valor: number): string {
    return this.formatoMoneda.format(valor);
  }

  formatearFecha(fecha: string): string {
    if (!fecha) {
      return 'Sin información';
    }

    const fechaNormalizada =
      /(?:Z|[+-]\d{2}:\d{2})$/i.test(fecha)
        ? fecha
        : `${fecha}Z`;

    const valor = new Date(fechaNormalizada);

    if (Number.isNaN(valor.getTime())) {
      return 'Sin información';
    }

    return this.formatoFecha.format(valor);
  }

  private limpiarFormulario(): void {
    this.metodoPagoId.set(null);
    this.monto.set(null);
    this.referenciaOperacion.set('');
    this.errorFormulario.set('');
    this.errorMetodos.set('');
  }

  private validarFormulario(): string {
    const metodo = this.metodoSeleccionado();
    const monto = this.monto();

    if (!metodo) {
      return 'Seleccioná un método de pago válido.';
    }

    if (
      !Number.isSafeInteger(metodo.id) ||
      metodo.id <= 0
    ) {
      return 'El método de pago no es válido.';
    }

    if (
      monto === null ||
      !Number.isFinite(monto) ||
      monto <= 0
    ) {
      return 'El importe debe ser mayor que cero.';
    }

    if (monto >= 1e16) {
      return 'El importe supera el límite permitido.';
    }

    if (Number(monto.toFixed(2)) !== monto) {
      return 'El importe admite hasta dos decimales.';
    }

    if (monto > this.saldoPendiente()) {
      return 'El importe supera el saldo pendiente.';
    }

    if (this.referenciaOperacion().trim().length > 150) {
      return 'La referencia admite hasta 150 caracteres.';
    }

    return '';
  }

  private redondearMoneda(valor: number): number {
    return Math.round(
      (valor + Number.EPSILON) * 100,
    ) / 100;
  }

  private obtenerMensajeError(
    error: HttpErrorResponse,
    mensajePredeterminado: string,
  ): string {
    switch (error.status) {
      case 0:
        return 'No se pudo establecer conexión con el servidor.';

      case 400:
      case 409:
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

        return mensajePredeterminado;

      case 401:
        return 'Tu sesión ha expirado.';

      case 403:
        return 'No tenés permisos para realizar esta operación.';

      case 404:
        return 'No se encontró la información solicitada.';

      case 429:
        return 'Demasiadas solicitudes. Intentá nuevamente más tarde.';

      case 500:
        return 'Ocurrió un error interno en el servidor.';

      default:
        return mensajePredeterminado;
    }
  }
}