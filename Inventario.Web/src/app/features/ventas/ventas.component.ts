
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
import {
  Overlay,
  BlockScrollStrategy,
} from '@angular/cdk/overlay';

import { VentaService } from '../../core/services/venta.service';
import { AuthService } from '../../core/services/auth.service';

import {
  VentaListado,
  EstadoVenta,
  CrearVentaResponse,
} from '../../models/venta.model';

import {
  VentaFormularioComponent,
} from './venta-formulario/venta-formulario.component';

import {
  VentaDetalleComponent,
} from './venta-detalle/venta-detalle.component';

type FiltroEstado = 'todos' | EstadoVenta;
type FiltroCliente = 'todos' | 'consumidor-final' | number;

@Component({
  selector: 'app-ventas',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    A11yModule,
    VentaFormularioComponent,
    VentaDetalleComponent,
  ],
  templateUrl: './ventas.component.html',
  styleUrl: './ventas.component.scss',
})
export class VentasComponent implements OnInit {
  private readonly ventaService = inject(VentaService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly overlay = inject(Overlay);

  private readonly scrollStrategy: BlockScrollStrategy =
    this.overlay.scrollStrategies.block();

  readonly ventas = signal<VentaListado[]>([]);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly errorCarga = signal(false);
  readonly successMessage = signal('');

  readonly mostrarFormulario = signal(false);
  readonly mostrarDetalle = signal(false);
  readonly ventaSeleccionada = signal<VentaListado | null>(null);

  readonly modalAbierto = computed(
    () =>
      this.mostrarFormulario() ||
      this.mostrarDetalle(),
  );

  readonly puedeVerVentas = computed(() =>
    this.authService.hasPermission('VENTAS_VER'),
  );

  readonly puedeGestionarVentas = computed(() =>
    this.authService.hasPermission('VENTAS_GESTIONAR'),
  );

  readonly puedeRegistrarCobros = computed(() =>
    this.authService.hasPermission('COBROS_REGISTRAR'),
  );

  readonly busqueda = signal('');
  readonly filtroEstado = signal<FiltroEstado>('todos');
  readonly filtroCliente = signal<FiltroCliente>('todos');

  readonly totalVentas = computed(
    () => this.ventas().length,
  );

  readonly ventasBorrador = computed(
    () =>
      this.ventas().filter(
        venta => venta.estado === 'Borrador',
      ).length,
  );

  readonly ventasConfirmadas = computed(
    () =>
      this.ventas().filter(
        venta => venta.estado === 'Confirmada',
      ).length,
  );

  readonly ventasAnuladas = computed(
    () =>
      this.ventas().filter(
        venta => venta.estado === 'Anulada',
      ).length,
  );

  readonly importeConfirmado = computed(
    () =>
      this.ventas()
        .filter(
          venta => venta.estado === 'Confirmada',
        )
        .reduce(
          (total, venta) => total + venta.total,
          0,
        ),
  );

  readonly clientesDisponibles = computed(() => {
    const clientes = new Map<number, string>();

    for (const venta of this.ventas()) {
      if (venta.clienteId !== null) {
        clientes.set(
          venta.clienteId,
          venta.cliente,
        );
      }
    }

    return Array.from(
      clientes,
      ([id, nombre]) => ({ id, nombre }),
    ).sort((a, b) =>
      a.nombre.localeCompare(b.nombre, 'es-AR'),
    );
  });

  readonly ventasFiltradas = computed(() => {
    const busqueda = this.busqueda()
      .trim()
      .toLowerCase();

    const estado = this.filtroEstado();
    const cliente = this.filtroCliente();

    return this.ventas().filter(venta => {
      const coincideBusqueda =
        !busqueda ||
        venta.cliente
          .toLowerCase()
          .includes(busqueda) ||
        (venta.numeroComprobante ?? '')
          .toLowerCase()
          .includes(busqueda) ||
        venta.id.toString().includes(busqueda);

      const coincideEstado =
        estado === 'todos' ||
        venta.estado === estado;

      const coincideCliente =
        cliente === 'todos' ||
        (
          cliente === 'consumidor-final' &&
          venta.clienteId === null
        ) ||
        (
          typeof cliente === 'number' &&
          venta.clienteId === cliente
        );

      return (
        coincideBusqueda &&
        coincideEstado &&
        coincideCliente
      );
    });
  });

  readonly hayFiltrosActivos = computed(
    () =>
      this.busqueda() !== '' ||
      this.filtroEstado() !== 'todos' ||
      this.filtroCliente() !== 'todos',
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

  private readonly formatoFecha = new Intl.DateTimeFormat(
    'es-AR',
    {
      dateStyle: 'short',
      timeStyle: 'short',
      hourCycle: 'h23',
      timeZone: 'America/Argentina/Cordoba',
    },
  );

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.scrollStrategy.disable();
    });
  }

  ngOnInit(): void {
    this.cargarVentas();
  }

  cargarVentas(): void {
    if (
      this.isLoading() ||
      !this.puedeVerVentas()
    ) {
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.errorCarga.set(false);

    this.ventaService
      .getVentas()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: ventas => {
          this.ventas.set(ventas);

          const cliente = this.filtroCliente();

          if (
            typeof cliente === 'number' &&
            !this.clientesDisponibles().some(
              item => item.id === cliente,
            )
          ) {
            this.filtroCliente.set('todos');
          }
        },
        error: (error: HttpErrorResponse) => {
          this.errorCarga.set(true);

          this.errorMessage.set(
            this.obtenerMensajeError(error),
          );
        },
      });
  }

  abrirFormulario(): void {
    if (
      this.isLoading() ||
      this.modalAbierto() ||
      !this.puedeVerVentas() ||
      !this.puedeGestionarVentas()
    ) {
      return;
    }

    this.errorMessage.set('');
    this.successMessage.set('');

    this.scrollStrategy.enable();
    this.mostrarFormulario.set(true);
  }

  cerrarFormulario(): void {
    if (!this.mostrarFormulario()) {
      return;
    }

    this.mostrarFormulario.set(false);
    this.scrollStrategy.disable();
  }

  abrirDetalle(venta: VentaListado): void {
    if (
      this.isLoading() ||
      this.modalAbierto() ||
      this.errorCarga() ||
      !this.puedeVerVentas()
    ) {
      return;
    }

    if (
      !Number.isSafeInteger(venta.id) ||
      venta.id <= 0
    ) {
      return;
    }

    this.ventaSeleccionada.set(venta);

    this.scrollStrategy.enable();
    this.mostrarDetalle.set(true);
  }

  cerrarDetalle(): void {
    if (!this.mostrarDetalle()) {
      return;
    }

    this.mostrarDetalle.set(false);
    this.ventaSeleccionada.set(null);

    this.scrollStrategy.disable();
  }

  onVentaCreada(
    respuesta: CrearVentaResponse,
  ): void {
    this.cerrarFormulario();
    this.limpiarFiltros();

    this.successMessage.set(
      respuesta.mensaje,
    );

    this.cargarVentas();
  }

  onVentaActualizada(mensaje: string): void {
    this.successMessage.set(mensaje);
    this.cargarVentas();
  }

  actualizarListado(): void {
    if (
      this.isLoading() ||
      this.modalAbierto() ||
      !this.puedeVerVentas()
    ) {
      return;
    }

    this.successMessage.set('');
    this.cargarVentas();
  }

  actualizarBusqueda(valor: string): void {
    this.busqueda.set(valor);
  }

  cambiarFiltroEstado(estado: FiltroEstado): void {
    this.filtroEstado.set(estado);
  }

  cambiarFiltroCliente(cliente: FiltroCliente): void {
    this.filtroCliente.set(cliente);
  }

  limpiarFiltros(): void {
    this.busqueda.set('');
    this.filtroEstado.set('todos');
    this.filtroCliente.set('todos');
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

    const fechaVenta = new Date(fechaNormalizada);

    if (Number.isNaN(fechaVenta.getTime())) {
      return 'Sin información';
    }

    return this.formatoFecha.format(fechaVenta);
  }

  private obtenerMensajeError(
    error: HttpErrorResponse,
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
        return 'No tenés permisos para consultar ventas.';

      case 404:
        return 'No se encontró la información solicitada.';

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
        return 'No se pudo cargar el listado de ventas.';
    }
  }
}
