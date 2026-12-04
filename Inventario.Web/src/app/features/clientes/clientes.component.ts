import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { A11yModule } from '@angular/cdk/a11y';
import { Overlay } from '@angular/cdk/overlay';

import { ClienteService } from '../../core/services/cliente.service';
import {
  Cliente,
  ClienteRespuesta,
} from '../../models/cliente.model';
import { ClienteFormularioComponent } from './cliente-formulario/cliente-formulario.component';
import { ClienteDetalleComponent } from './cliente-detalle/cliente-detalle.component';

type FiltroEstado = 'todos' | 'activos' | 'inactivos';

@Component({
  selector: 'app-clientes',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    A11yModule,
    ClienteFormularioComponent,
    ClienteDetalleComponent,
  ],
  templateUrl: './clientes.component.html',
  styleUrl: './clientes.component.scss',
})
export class ClientesComponent implements OnInit {
  private readonly clienteService = inject(ClienteService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly overlay = inject(Overlay);
  private readonly scrollStrategy =
    this.overlay.scrollStrategies.block();

  readonly clientes = signal<Cliente[]>([]);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  readonly mostrarFormulario = signal(false);
  readonly mostrarDetalle = signal(false);

  readonly clienteSeleccionado = signal<Cliente | null>(null);
  readonly clienteDetalleId = signal<number | null>(null);
    readonly clienteCambioEstado = signal<Cliente | null>(null);
  readonly mostrarConfirmacionEstado = signal(false);
  readonly isChangingState = signal(false);
  readonly errorCambioEstado = signal('');

  readonly busqueda = signal('');
  readonly filtroEstado = signal<FiltroEstado>('todos');

  readonly totalClientes = computed(
    () => this.clientes().length,
  );

  readonly clientesActivos = computed(
    () => this.clientes().filter((cliente) => cliente.activo).length,
  );

  readonly clientesInactivos = computed(
    () => this.clientes().filter((cliente) => !cliente.activo).length,
  );

  readonly modoEdicion = computed(
    () => this.clienteSeleccionado() !== null,
  );

    readonly hayModalAbierto = computed(
    () =>
      this.mostrarFormulario() ||
      this.mostrarDetalle() ||
      this.mostrarConfirmacionEstado(),
  );

  readonly clientesFiltrados = computed(() => {
    const busqueda = this.busqueda().trim().toLowerCase();
    const estado = this.filtroEstado();

    return this.clientes().filter((cliente) => {
      const coincideBusqueda =
        !busqueda ||
        cliente.nombreRazonSocial.toLowerCase().includes(busqueda) ||
        (cliente.numeroDocumento ?? '').includes(busqueda);

      const coincideEstado =
        estado === 'todos' ||
        (estado === 'activos' && cliente.activo) ||
        (estado === 'inactivos' && !cliente.activo);

      return coincideBusqueda && coincideEstado;
    });
  });

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => {
      this.scrollStrategy.disable();
    });

    this.cargarClientes();
  }

  cargarClientes(): void {
    if (this.isLoading()) {
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');

    this.clienteService
      .getClientes()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: (clientes) => {
          this.clientes.set(clientes);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(this.obtenerMensajeError(error));
        },
      });
  }

  abrirFormulario(): void {
    if (this.isLoading() || this.hayModalAbierto()) {
      return;
    }

    this.errorMessage.set('');
    this.successMessage.set('');
    this.clienteSeleccionado.set(null);
    this.scrollStrategy.enable();
    this.mostrarFormulario.set(true);
  }

  editarCliente(cliente: Cliente): void {
    if (this.isLoading() || this.hayModalAbierto()) {
      return;
    }

    this.errorMessage.set('');
    this.successMessage.set('');

    if (!cliente.activo) {
      this.errorMessage.set(
        'No se puede modificar un cliente inactivo. Primero debes activarlo.',
      );
      return;
    }

    this.clienteSeleccionado.set(cliente);
    this.scrollStrategy.enable();
    this.mostrarFormulario.set(true);
  }

  cerrarFormulario(): void {
    this.mostrarFormulario.set(false);
    this.clienteSeleccionado.set(null);
    this.scrollStrategy.disable();
  }

  onClienteGuardado(respuesta: ClienteRespuesta): void {
    this.cerrarFormulario();
    this.limpiarFiltros();
    this.successMessage.set(respuesta.mensaje);
    this.cargarClientes();
  }

  verDetalle(cliente: Cliente): void {
    if (this.isLoading() || this.hayModalAbierto()) {
      return;
    }

    this.clienteDetalleId.set(cliente.id);
    this.scrollStrategy.enable();
    this.mostrarDetalle.set(true);
  }

  cerrarDetalle(): void {
    if (!this.mostrarDetalle()) {
      return;
    }

    this.mostrarDetalle.set(false);
    this.clienteDetalleId.set(null);
    this.scrollStrategy.disable();
  }
    solicitarCambioEstado(cliente: Cliente): void {
    if (
      this.isLoading() ||
      this.hayModalAbierto() ||
      this.isChangingState()
    ) {
      return;
    }

    this.errorMessage.set('');
    this.successMessage.set('');
    this.errorCambioEstado.set('');
    this.clienteCambioEstado.set(cliente);
    this.scrollStrategy.enable();
    this.mostrarConfirmacionEstado.set(true);
  }

  cancelarCambioEstado(): void {
    if (
      this.isChangingState() ||
      !this.mostrarConfirmacionEstado()
    ) {
      return;
    }

    this.mostrarConfirmacionEstado.set(false);
    this.clienteCambioEstado.set(null);
    this.errorCambioEstado.set('');
    this.scrollStrategy.disable();
  }

  confirmarCambioEstado(): void {
    const cliente = this.clienteCambioEstado();

    if (
      !cliente ||
      !this.mostrarConfirmacionEstado() ||
      this.isChangingState()
    ) {
      return;
    }

    this.isChangingState.set(true);
    this.errorCambioEstado.set('');

    const solicitud = cliente.activo
      ? this.clienteService.desactivarCliente(cliente.id)
      : this.clienteService.activarCliente(cliente.id);

    solicitud
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isChangingState.set(false)),
      )
      .subscribe({
        next: (respuesta) => {
          this.clientes.update((clientes) =>
            clientes.map((item) =>
              item.id === cliente.id
                ? { ...item, activo: respuesta.activo }
                : item,
            ),
          );

          this.isChangingState.set(false);
          this.cancelarCambioEstado();
          this.successMessage.set(respuesta.mensaje);
          this.cargarClientes();
        },
        error: (error: HttpErrorResponse) => {
          this.errorCambioEstado.set(
            this.obtenerMensajeErrorEstado(error),
          );
        },
      });
  }

  private obtenerMensajeErrorEstado(
    error: HttpErrorResponse,
  ): string {
    switch (error.status) {
      case 0:
        return 'No se pudo establecer conexión con el servidor.';

      case 400:
        return typeof error.error === 'string' && error.error.trim()
          ? error.error
          : 'La solicitud no es válida.';

      case 401:
        return 'Tu sesión ha expirado.';

      case 403:
        return 'No tenés permisos para cambiar el estado del cliente.';

      case 404:
        return 'El cliente solicitado no existe.';

      case 409:
        return typeof error.error === 'string' && error.error.trim()
          ? error.error
          : 'No se pudo cambiar el estado debido a un conflicto.';

      case 429:
        return 'Demasiadas solicitudes. Intentá nuevamente más tarde.';

      case 500:
        return 'Ocurrió un error interno en el servidor.';

      default:
        return 'No se pudo cambiar el estado del cliente.';
    }
  }

  actualizarBusqueda(valor: string): void {
    this.busqueda.set(valor);
  }

  cambiarFiltroEstado(estado: FiltroEstado): void {
    this.filtroEstado.set(estado);
  }

  limpiarFiltros(): void {
    this.busqueda.set('');
    this.filtroEstado.set('todos');
  }

  actualizarListado(): void {
    if (this.hayModalAbierto()) {
      return;
    }

    this.successMessage.set('');
    this.cargarClientes();
  }

  cerrarMensajeError(): void {
    this.errorMessage.set('');
  }

  cerrarMensajeExito(): void {
    this.successMessage.set('');
  }

  formatearDocumento(cliente: Cliente): string {
    if (!cliente.tipoDocumento || !cliente.numeroDocumento) {
      return 'Sin documento';
    }

    return `${cliente.tipoDocumento} ${cliente.numeroDocumento}`;
  }

  private obtenerMensajeError(error: HttpErrorResponse): string {
    switch (error.status) {
      case 0:
        return 'No se pudo establecer conexión con el servidor.';

      case 401:
        return 'Tu sesión ha expirado.';

      case 403:
        return 'No tenés permisos para gestionar clientes.';

      case 429:
        return 'Demasiadas solicitudes. Intentá nuevamente más tarde.';

      case 500:
        return 'Ocurrió un error interno en el servidor.';

      default:
        return 'No se pudo cargar el listado de clientes.';
    }
  }
}