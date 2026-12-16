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

import { CompraService } from '../../core/services/compra.service';

import {
  Compra,
  EstadoCompra,
  CrearCompraRespuesta,
} from '../../models/compra.model';

import {
  CompraFormularioComponent,
} from './compra-formulario/compra-formulario.component';

import {
  CompraDetalleComponent,
} from './compra-detalle/compra-detalle.component';

type FiltroEstado = 'todos' | EstadoCompra;

@Component({
  selector: 'app-compras',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    A11yModule,
    CompraFormularioComponent,
    CompraDetalleComponent,
  ],
  templateUrl: './compras.component.html',
  styleUrl: './compras.component.scss',
})
export class ComprasComponent implements OnInit {
  private readonly compraService = inject(CompraService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly overlay = inject(Overlay);

  private readonly scrollStrategy: BlockScrollStrategy =
    this.overlay.scrollStrategies.block();

  readonly compras = signal<Compra[]>([]);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');
  readonly mostrarFormulario = signal(false);
  readonly mostrarDetalle = signal(false);
  readonly compraSeleccionada = signal<Compra | null>(null);

  readonly modalAbierto = computed(
    () =>
      this.mostrarFormulario() ||
      this.mostrarDetalle(),
  );

  readonly busqueda = signal('');
  readonly filtroEstado = signal<FiltroEstado>('todos');

  readonly totalCompras = computed(
    () => this.compras().length,
  );

  readonly comprasBorrador = computed(
    () =>
      this.compras().filter(
        compra => compra.estado === 'Borrador',
      ).length,
  );

  readonly comprasConfirmadas = computed(
    () =>
      this.compras().filter(
        compra => compra.estado === 'Confirmada',
      ).length,
  );

  readonly comprasAnuladas = computed(
    () =>
      this.compras().filter(
        compra => compra.estado === 'Anulada',
      ).length,
  );

  readonly importeConfirmado = computed(
    () =>
      this.compras()
        .filter(
          compra => compra.estado === 'Confirmada',
        )
        .reduce(
          (total, compra) => total + compra.total,
          0,
        ),
  );
  onCompraActualizada(mensaje: string): void {
  this.successMessage.set(mensaje);

  this.cargarCompras();
}

  readonly comprasFiltradas = computed(() => {
    const busqueda = this.busqueda().trim().toLowerCase();
    const estado = this.filtroEstado();

    return this.compras().filter(compra => {
      const coincideBusqueda =
        !busqueda ||
        compra.proveedor.toLowerCase().includes(busqueda) ||
        (compra.numeroComprobante ?? '')
          .toLowerCase()
          .includes(busqueda) ||
        compra.id.toString().includes(busqueda);

      const coincideEstado =
        estado === 'todos' ||
        compra.estado === estado;

      return coincideBusqueda && coincideEstado;
    });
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

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.scrollStrategy.disable();
    });
  }

  ngOnInit(): void {
    this.cargarCompras();
  }

  cargarCompras(): void {
    if (this.isLoading()) {
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');

    this.compraService
      .getCompras()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: compras => {
          this.compras.set(compras);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(
            this.obtenerMensajeError(error),
          );
        },
      });
  }

  abrirFormulario(): void {
    if (
      this.isLoading() ||
      this.modalAbierto()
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

  abrirDetalle(compra: Compra): void {
    if (
      this.isLoading() ||
      this.modalAbierto()
    ) {
      return;
    }

    if (
      !Number.isSafeInteger(compra.id) ||
      compra.id <= 0
    ) {
      return;
    }

    this.compraSeleccionada.set(compra);

    this.scrollStrategy.enable();
    this.mostrarDetalle.set(true);
  }

  cerrarDetalle(): void {
    if (!this.mostrarDetalle()) {
      return;
    }

    this.mostrarDetalle.set(false);
    this.compraSeleccionada.set(null);
    this.scrollStrategy.disable();
  }

  onCompraCreada(
    respuesta: CrearCompraRespuesta,
  ): void {
    this.cerrarFormulario();
    this.limpiarFiltros();

    this.successMessage.set(
      respuesta.mensaje,
    );

    this.cargarCompras();
  }

  actualizarListado(): void {
    if (
      this.isLoading() ||
      this.modalAbierto()
    ) {
      return;
    }

    this.successMessage.set('');
    this.cargarCompras();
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

    const fechaCompra = new Date(fechaNormalizada);

    if (Number.isNaN(fechaCompra.getTime())) {
      return 'Sin información';
    }

    return this.formatoFecha.format(fechaCompra);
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
        return 'No tenés permisos para gestionar compras.';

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
        return 'No se pudo cargar el listado de compras.';
    }
  }
}