import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  output,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { A11yModule } from '@angular/cdk/a11y';

import { VentaService } from '../../../core/services/venta.service';
import { AuthService } from '../../../core/services/auth.service';

import {
  ClienteVenta,
  CrearVentaDto,
  CrearVentaResponse,
} from '../../../models/venta.model';

@Component({
  selector: 'app-venta-formulario',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    A11yModule,
  ],
  templateUrl: './venta-formulario.component.html',
  styleUrl: './venta-formulario.component.scss',
})
export class VentaFormularioComponent implements OnInit {
  private readonly ventaService = inject(VentaService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly ventaCreada = output<CrearVentaResponse>();
  readonly cancelar = output<void>();

  readonly clientes = signal<ClienteVenta[]>([]);
  readonly clienteId = signal<number | null>(null);
  readonly numeroComprobante = signal('');

  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly errorCarga = signal(false);
  readonly errorMessage = signal('');
  readonly confirmarCancelacion = signal(false);

  readonly puedeGestionarVentas = computed(() =>
    this.authService.hasPermission('VENTAS_GESTIONAR'),
  );

  readonly clienteSeleccionado = computed(() =>
    this.clientes().find(
      cliente => cliente.id === this.clienteId(),
    ) ?? null,
  );

  readonly comprobanteValido = computed(
    () => this.numeroComprobante().trim().length <= 100,
  );

  readonly clienteValido = computed(() => {
    const id = this.clienteId();

    return id === null ||
      (
        Number.isSafeInteger(id) &&
        id > 0 &&
        this.clienteSeleccionado() !== null
      );
  });

  readonly hayCambios = computed(
    () =>
      this.clienteId() !== null ||
      this.numeroComprobante().trim() !== '',
  );

  readonly puedeGuardar = computed(
    () =>
      this.puedeGestionarVentas() &&
      !this.isLoading() &&
      !this.isSaving() &&
      !this.errorCarga() &&
      !this.confirmarCancelacion() &&
      this.clienteValido() &&
      this.comprobanteValido(),
  );

  ngOnInit(): void {
    this.cargarClientes();
  }

  cargarClientes(): void {
    if (
      this.isLoading() ||
      this.isSaving() ||
      !this.puedeGestionarVentas()
    ) {
      return;
    }

    this.isLoading.set(true);
    this.errorCarga.set(false);
    this.errorMessage.set('');

    this.ventaService
      .getClientesVenta()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: clientes => {
          this.clientes.set(clientes);
        },
        error: (error: HttpErrorResponse) => {
          this.errorCarga.set(true);
          this.errorMessage.set(
            this.obtenerMensajeError(
              error,
              'No se pudo cargar el listado de clientes.',
            ),
          );
        },
      });
  }

  cambiarCliente(id: number | null): void {
    if (
      this.isLoading() ||
      this.isSaving() ||
      this.confirmarCancelacion()
    ) {
      return;
    }

    this.clienteId.set(id);
  }

  actualizarComprobante(valor: string): void {
    if (
      this.isSaving() ||
      this.confirmarCancelacion()
    ) {
      return;
    }

    this.numeroComprobante.set(valor);
  }

  guardarVenta(): void {
    if (!this.puedeGuardar()) {
      return;
    }

    const comprobante =
      this.numeroComprobante().trim();

    const datos: CrearVentaDto = {
      clienteId: this.clienteId(),
      numeroComprobante: comprobante || null,
    };

    this.isSaving.set(true);
    this.errorMessage.set('');

    this.ventaService
      .crearVenta(datos)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: respuesta => {
          this.ventaCreada.emit(respuesta);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(
            this.obtenerMensajeError(
              error,
              'No se pudo registrar la venta.',
            ),
          );
        },
      });
  }

  cancelarFormulario(): void {
    if (this.isSaving()) {
      return;
    }

    if (this.confirmarCancelacion()) {
      this.continuarEditando();
      return;
    }

    if (this.hayCambios()) {
      this.confirmarCancelacion.set(true);
      return;
    }

    this.cancelar.emit();
  }

  descartarCambios(): void {
    if (
      this.isSaving() ||
      !this.confirmarCancelacion()
    ) {
      return;
    }

    this.confirmarCancelacion.set(false);
    this.cancelar.emit();
  }

  continuarEditando(): void {
    this.confirmarCancelacion.set(false);
  }

  cerrarMensajeError(): void {
    this.errorMessage.set('');
  }

  private obtenerMensajeError(
    error: HttpErrorResponse,
    mensajePredeterminado: string,
  ): string {
    switch (error.status) {
      case 0:
        return 'No se pudo establecer conexión con el servidor.';

      case 400:
        return typeof error.error === 'string' &&
          error.error.trim()
          ? error.error
          : 'Los datos enviados no son válidos.';

      case 401:
        return 'Tu sesión ha expirado.';

      case 403:
        return 'No tenés permisos para gestionar ventas.';

      case 404:
        return typeof error.error === 'string' &&
          error.error.trim()
          ? error.error
          : 'No se encontró la información solicitada.';

      case 409:
        return typeof error.error === 'string' &&
          error.error.trim()
          ? error.error
          : 'No se pudo completar la operación debido a un conflicto.';

      case 429:
        return 'Demasiadas solicitudes. Intentá nuevamente más tarde.';

      case 500:
        return 'Ocurrió un error interno en el servidor.';

      default:
        return mensajePredeterminado;
    }
  }
}