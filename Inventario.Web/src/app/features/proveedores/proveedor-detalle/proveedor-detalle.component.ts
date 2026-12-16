import {
  Component,
  DestroyRef,
  inject,
  input,
  output,
  signal,
  effect,
  computed,
  HostListener,
  untracked
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { ProveedorService } from '../../../core/services/proveedor.service';
import { ProductoService } from '../../../core/services/producto.service';
import {
  Proveedor,
  ProductoProveedor
} from '../../../models/proveedor.model';
import { Producto } from '../../../models/producto.model';

@Component({
  selector: 'app-proveedor-detalle',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './proveedor-detalle.component.html',
  styleUrl: './proveedor-detalle.component.scss'
})
export class ProveedorDetalleComponent {
  private readonly proveedorService = inject(ProveedorService);
  private readonly productoService = inject(ProductoService);
  private readonly destroyRef = inject(DestroyRef);

  readonly proveedor = input.required<Proveedor>();

  readonly cerrarDetalle = output<void>();

  readonly productos = signal<ProductoProveedor[]>([]);
  readonly cargando = signal(false);
  readonly error = signal<string | null>(null);

  readonly mensajeExito = signal<string | null>(null);
  readonly errorOperacion = signal<string | null>(null);
  readonly desvinculando = signal<number | null>(null);

  readonly selectorAbierto = signal(false);
  readonly productosDisponibles = signal<Producto[]>([]);
  readonly cargandoDisponibles = signal(false);
  readonly errorDisponibles = signal<string | null>(null);
  readonly busquedaProducto = signal('');
  readonly productoSeleccionadoId = signal<number | null>(null);
  readonly vinculando = signal(false);

  readonly totalProductos = computed(() =>
    this.productos().length
  );

  readonly totalProductosActivos = computed(() =>
    this.productos().filter(p => p.activo).length
  );

  readonly totalProductosInactivos = computed(() =>
    this.productos().filter(p => !p.activo).length
  );

  readonly productosDisponiblesFiltrados = computed(() => {
    const idsAsociados = new Set(
      this.productos().map(p => p.id)
    );

    const termino = this.normalizarTexto(
      this.busquedaProducto()
    );

    return this.productosDisponibles()
      .filter(producto =>
        producto.activo &&
        !idsAsociados.has(producto.id)
      )
      .filter(producto =>
        this.normalizarTexto(producto.nombre).includes(termino) ||
        this.normalizarTexto(producto.codigoSku ?? '').includes(termino)
      )
      .sort((a, b) =>
        a.nombre.localeCompare(b.nombre, 'es-AR')
      );
  });

  readonly operacionEnCurso = computed(() =>
    this.cargando() ||
    this.cargandoDisponibles() ||
    this.vinculando() ||
    this.desvinculando() !== null
  );

  private readonly formatoMoneda = new Intl.NumberFormat(
    'es-AR',
    {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }
  );

  private readonly formatoCantidad = new Intl.NumberFormat(
    'es-AR',
    {
      maximumFractionDigits: 20
    }
  );

  constructor() {
    effect(() => {
      const proveedorId = this.proveedor().id;

      untracked(() => {
        this.cargarProductos(proveedorId);
      });
    });
  }

  cargarProductos(
    proveedorId: number = this.proveedor().id
  ): void {
    if (this.cargando()) {
      return;
    }

    this.cargando.set(true);
    this.error.set(null);

    this.proveedorService
      .obtenerProductosPorProveedor(proveedorId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargando.set(false))
      )
      .subscribe({
        next: productos => {
          this.productos.set(productos);
        },
        error: (error: HttpErrorResponse) => {
          this.error.set(this.obtenerMensajeError(error));
        }
      });
  }

  abrirSelector(): void {
    if (
      this.operacionEnCurso() ||
      this.selectorAbierto() ||
      !this.proveedor().activo ||
      this.error()
    ) {
      return;
    }

    this.selectorAbierto.set(true);
    this.busquedaProducto.set('');
    this.productoSeleccionadoId.set(null);
    this.errorDisponibles.set(null);
    this.errorOperacion.set(null);
    this.mensajeExito.set(null);

    this.cargarProductosDisponibles();
  }

  cargarProductosDisponibles(): void {
    if (
      this.cargandoDisponibles() ||
      this.vinculando() ||
      !this.selectorAbierto() ||
      !this.proveedor().activo
    ) {
      return;
    }

    this.cargandoDisponibles.set(true);
    this.errorDisponibles.set(null);
    this.productosDisponibles.set([]);
    this.productoSeleccionadoId.set(null);

    this.productoService
      .obtenerProductos(true)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargandoDisponibles.set(false))
      )
      .subscribe({
        next: productos => {
          this.productosDisponibles.set(productos);
        },
        error: (error: HttpErrorResponse) => {
          this.errorDisponibles.set(
            this.obtenerMensajeError(error)
          );
        }
      });
  }

  cambiarBusquedaProducto(valor: string): void {
    this.busquedaProducto.set(valor);
    this.productoSeleccionadoId.set(null);
  }

  seleccionarProducto(id: number | null): void {
    this.productoSeleccionadoId.set(id);
  }

  cerrarSelector(): void {
    if (this.vinculando() || this.cargandoDisponibles()) {
      return;
    }

    this.selectorAbierto.set(false);
    this.busquedaProducto.set('');
    this.productoSeleccionadoId.set(null);
    this.errorDisponibles.set(null);
    this.productosDisponibles.set([]);
  }

  vincularProducto(): void {
    if (
      this.operacionEnCurso() ||
      !this.selectorAbierto() ||
      !this.proveedor().activo ||
      this.error()
    ) {
      return;
    }

    const productoId = this.productoSeleccionadoId();

    if (productoId === null) {
      this.errorDisponibles.set(
        'Debe seleccionar un producto.'
      );
      return;
    }

    const productoValido = this.productosDisponiblesFiltrados()
      .some(p => p.id === productoId);

    if (!productoValido) {
      this.errorDisponibles.set(
        'El producto seleccionado no está disponible.'
      );
      return;
    }

    this.vinculando.set(true);
    this.errorDisponibles.set(null);
    this.errorOperacion.set(null);
    this.mensajeExito.set(null);

    this.proveedorService
      .vincularProductoProveedor({
        productoId,
        proveedorId: this.proveedor().id
      })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.vinculando.set(false))
      )
      .subscribe({
        next: respuesta => {
          this.selectorAbierto.set(false);
          this.productoSeleccionadoId.set(null);
          this.busquedaProducto.set('');
          this.productosDisponibles.set([]);

          this.mensajeExito.set(respuesta.mensaje);
          this.cargarProductos();
        },
        error: (error: HttpErrorResponse) => {
          this.errorDisponibles.set(
            this.obtenerMensajeError(error)
          );
        }
      });
  }

  desvincularProducto(producto: ProductoProveedor): void {
    if (
      this.operacionEnCurso() ||
      this.selectorAbierto()
    ) {
      return;
    }

    const confirmado = window.confirm(
      `¿Está seguro de desvincular "${producto.nombre}" de este proveedor?`
    );

    if (!confirmado) {
      return;
    }

    this.desvinculando.set(producto.id);
    this.mensajeExito.set(null);
    this.errorOperacion.set(null);

    this.proveedorService
      .desvincularProductoProveedor(
        this.proveedor().id,
        producto.id
      )
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.desvinculando.set(null))
      )
      .subscribe({
        next: respuesta => {
          this.productos.update(productos =>
            productos.filter(p => p.id !== producto.id)
          );

          this.mensajeExito.set(respuesta.mensaje);
        },
        error: (error: HttpErrorResponse) => {
          this.errorOperacion.set(
            this.obtenerMensajeError(error)
          );
        }
      });
  }

  formatearMoneda(valor: number): string {
    return this.formatoMoneda.format(valor);
  }

  formatearCantidad(valor: number): string {
    return this.formatoCantidad.format(valor);
  }

  cerrarMensajeExito(): void {
    this.mensajeExito.set(null);
  }

  cerrarErrorOperacion(): void {
    this.errorOperacion.set(null);
  }
  @HostListener('document:keydown.escape', ['$event'])
manejarEscape(event: Event): void {
  event.preventDefault();
  event.stopPropagation();

  if (this.selectorAbierto()) {
    this.cerrarSelector();
    return;
  }

  this.cerrar();
}

  cerrar(): void {
    if (
      this.vinculando() ||
      this.desvinculando() !== null
    ) {
      return;
    }

    this.cerrarDetalle.emit();
  }

  private normalizarTexto(valor: string): string {
    return valor
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();
  }

  private obtenerMensajeError(
    error: HttpErrorResponse
  ): string {
    switch (error.status) {
      case 0:
        return 'No se pudo establecer conexión con el servidor.';

      case 400:
        return typeof error.error === 'string'
          ? error.error
          : 'Los datos enviados no son válidos.';

      case 401:
        return 'Su sesión ha expirado.';

      case 403:
        return 'No tiene permisos para realizar esta operación.';

      case 404:
        return typeof error.error === 'string'
          ? error.error
          : 'El registro solicitado no fue encontrado.';

      case 409:
        return typeof error.error === 'string'
          ? error.error
          : 'No se pudo completar la operación debido a un conflicto.';

      default:
        return 'Ocurrió un error inesperado. Intente nuevamente.';
    }
  }
}