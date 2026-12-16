import {
  Component,
  DestroyRef,
  OnInit,
  ElementRef,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { A11yModule } from '@angular/cdk/a11y';
import { Overlay } from '@angular/cdk/overlay';
import { finalize, Subject, takeUntil } from 'rxjs';

import { MovimientoStockService } from '../../core/services/movimiento-stock.service';
import {
  MovimientoStock,
  TipoMovimiento,
  MovimientoStockRespuesta,
  ProductoMovimientoStock,
} from '../../models/movimiento-stock.model';
import { MovimientoStockFormularioComponent } from './movimiento-stock-formulario/movimiento-stock-formulario.component';

type FiltroTipo = 'todos' | 'entradas' | 'salidas';

@Component({
  selector: 'app-inventario',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    A11yModule,
    MovimientoStockFormularioComponent,
  ],
  templateUrl: './inventario.component.html',
  styleUrl: './inventario.component.scss',
})
export class InventarioComponent implements OnInit {
  private readonly movimientoStockService = inject(
    MovimientoStockService,
  );

  private readonly destroyRef = inject(DestroyRef);
  private readonly overlay = inject(Overlay);
  private readonly injector = inject(Injector);

  private readonly scrollStrategy =
    this.overlay.scrollStrategies.block();

  private readonly cancelarCargaProductos =
    new Subject<void>();

  private readonly botonNuevo =
    viewChild<ElementRef<HTMLButtonElement>>('botonNuevo');

  private readonly formularioMovimiento =
    viewChild(MovimientoStockFormularioComponent);

  readonly TipoMovimiento = TipoMovimiento;

  readonly movimientos = signal<MovimientoStock[]>([]);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  readonly mostrarFormulario = signal(false);
  readonly productos = signal<ProductoMovimientoStock[]>([]);
  readonly cargandoProductos = signal(false);
  readonly errorProductos = signal('');

  readonly busqueda = signal('');
  readonly filtroTipo = signal<FiltroTipo>('todos');

  readonly totalMovimientos = computed(
    () => this.movimientos().length,
  );

  readonly totalEntradas = computed(
    () =>
      this.movimientos().filter(
        (movimiento) =>
          movimiento.tipo === TipoMovimiento.Entrada,
      ).length,
  );

  readonly totalSalidas = computed(
    () =>
      this.movimientos().filter(
        (movimiento) =>
          movimiento.tipo === TipoMovimiento.Salida,
      ).length,
  );

  readonly movimientosFiltrados = computed(() => {
    const busqueda = this.busqueda().trim().toLowerCase();
    const tipo = this.filtroTipo();

    return this.movimientos().filter((movimiento) => {
      const coincideBusqueda =
        !busqueda ||
        movimiento.nombreProducto.toLowerCase().includes(busqueda) ||
        movimiento.observacion.toLowerCase().includes(busqueda) ||
        movimiento.productoId.toString().includes(busqueda);

      const coincideTipo =
        tipo === 'todos' ||
        (tipo === 'entradas' &&
          movimiento.tipo === TipoMovimiento.Entrada) ||
        (tipo === 'salidas' &&
          movimiento.tipo === TipoMovimiento.Salida);

      return coincideBusqueda && coincideTipo;
    });
  });

  private readonly formatoFecha = new Intl.DateTimeFormat(
    'es-AR',
    {
      dateStyle: 'short',
      timeStyle: 'short',
      hourCycle: 'h23',
      timeZone: 'America/Argentina/Cordoba',
    },
  );

  private readonly formatoCantidad = new Intl.NumberFormat(
    'es-AR',
    {
      minimumFractionDigits: 0,
      maximumFractionDigits: 3,
    },
  );

  constructor() {
    this.destroyRef.onDestroy(() => {
      this.scrollStrategy.disable();
    });
  }

  ngOnInit(): void {
    this.cargarMovimientos();
  }

  cargarMovimientos(): void {
    if (this.isLoading()) {
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');

    this.movimientoStockService
      .getMovimientos()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: (movimientos) => {
          this.movimientos.set(movimientos);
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
      this.mostrarFormulario() ||
      this.cargandoProductos()
    ) {
      return;
    }

    this.successMessage.set('');
    this.productos.set([]);
    this.errorProductos.set('');
    this.mostrarFormulario.set(true);
    this.scrollStrategy.enable();

    this.cargarProductos();
  }

  cargarProductos(): void {
    if (
      !this.mostrarFormulario() ||
      this.cargandoProductos()
    ) {
      return;
    }

    this.cargandoProductos.set(true);
    this.errorProductos.set('');

    this.movimientoStockService
      .obtenerProductosParaMovimiento()
      .pipe(
        takeUntil(this.cancelarCargaProductos),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargandoProductos.set(false)),
      )
      .subscribe({
        next: (productos) => {
          this.productos.set(
            productos.filter((producto) => producto.activo),
          );
        },
        error: (error: HttpErrorResponse) => {
          this.errorProductos.set(
            this.obtenerMensajeError(
              error,
              'No se pudo cargar el listado de productos.',
            ),
          );
        },
      });
  }

  cerrarConEscape(event: Event): void {
    event.preventDefault();
    event.stopPropagation();

    const formulario = this.formularioMovimiento();

    if (formulario) {
      formulario.cancelarFormulario();
      return;
    }

    this.cerrarFormulario();
  }

  cerrarFormulario(): void {
    if (this.formularioMovimiento()?.isSaving()) {
      return;
    }

    this.cancelarCargaProductos.next();
    this.mostrarFormulario.set(false);
    this.scrollStrategy.disable();

    afterNextRender(
      () => {
        if (!this.mostrarFormulario()) {
          this.botonNuevo()?.nativeElement.focus();
        }
      },
      { injector: this.injector },
    );
  }

  onMovimientoRegistrado(
    respuesta: MovimientoStockRespuesta,
  ): void {
    this.cerrarFormulario();
    this.limpiarFiltros();

    this.successMessage.set(respuesta.mensaje);

    this.cargarMovimientos();
  }

  actualizarListado(): void {
    if (this.mostrarFormulario()) {
      return;
    }

    this.successMessage.set('');
    this.cargarMovimientos();
  }

  actualizarBusqueda(valor: string): void {
    this.busqueda.set(valor);
  }

  cambiarFiltroTipo(tipo: FiltroTipo): void {
    this.filtroTipo.set(tipo);
  }

  limpiarFiltros(): void {
    this.busqueda.set('');
    this.filtroTipo.set('todos');
  }

  cerrarMensajeError(): void {
    this.errorMessage.set('');
  }

  cerrarMensajeExito(): void {
    this.successMessage.set('');
  }

  obtenerNombreTipo(tipo: TipoMovimiento): string {
    switch (tipo) {
      case TipoMovimiento.Entrada:
        return 'Entrada';

      case TipoMovimiento.Salida:
        return 'Salida';

      default:
        return 'Desconocido';
    }
  }

  formatearCantidad(cantidad: number): string {
    return this.formatoCantidad.format(cantidad);
  }

  formatearFecha(fecha: string): string {
    if (!fecha) {
      return 'Sin información';
    }

    const fechaNormalizada =
      /(?:Z|[+-]\d{2}:\d{2})$/i.test(fecha)
        ? fecha
        : `${fecha}Z`;

    const fechaMovimiento = new Date(fechaNormalizada);

    if (Number.isNaN(fechaMovimiento.getTime())) {
      return 'Sin información';
    }

    return this.formatoFecha.format(fechaMovimiento);
  }

  private obtenerMensajeError(
    error: HttpErrorResponse,
    mensajePredeterminado =
      'No se pudo cargar el listado de movimientos de stock.',
  ): string {
    switch (error.status) {
      case 0:
        return 'No se pudo establecer conexión con el servidor.';

      case 401:
        return 'Tu sesión ha expirado.';

      case 403:
        return 'No tenés permisos para gestionar movimientos de stock.';

      case 429:
        return 'Demasiadas solicitudes. Intentá nuevamente más tarde.';

      case 500:
        return 'Ocurrió un error interno en el servidor.';

      default:
        return mensajePredeterminado;
    }
  }
}