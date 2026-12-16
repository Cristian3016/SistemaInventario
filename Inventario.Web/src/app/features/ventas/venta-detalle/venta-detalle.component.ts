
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

import { VentaService } from '../../../core/services/venta.service';
import { AuthService } from '../../../core/services/auth.service';
import { viewChild } from '@angular/core';

import {
  VentaCobrosComponent,
} from '../venta-cobros/venta-cobros.component';

import {
  VentaDetalle,
  DetalleVenta,
  ProductoVenta,
  AgregarDetalleVentaDto,
  ActualizarDetalleVentaDto,
} from '../../../models/venta.model';

@Component({
  selector: 'app-venta-detalle',
  standalone: true,
  imports: [
  CommonModule,
  FormsModule,
  VentaCobrosComponent,
],
  templateUrl: './venta-detalle.component.html',
  styleUrl: './venta-detalle.component.scss',
})
export class VentaDetalleComponent implements OnInit {
  private readonly cobrosComponent =
  viewChild(VentaCobrosComponent);

readonly isSavingCobro = signal(false);

readonly mostrarFormularioCobro = signal(false);

readonly operacionEnCurso = computed(
  () => this.isSaving() || this.isSavingCobro(),
);
  private readonly ventaService = inject(VentaService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly ventaId = input.required<number>();

  readonly cerrar = output<void>();
  readonly ventaActualizada = output<string>();

  readonly venta = signal<VentaDetalle | null>(null);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly errorMessage = signal('');
  readonly errorCarga = signal(false);
  readonly successMessage = signal('');

  readonly mostrarFormularioProducto = signal(false);
  readonly productos = signal<ProductoVenta[]>([]);
  readonly isLoadingProductos = signal(false);
  readonly errorProductos = signal('');
  readonly errorFormularioProducto = signal('');

  readonly detalleEditandoId = signal<number | null>(null);
  readonly detalleEliminandoId = signal<number | null>(null);
  readonly mostrarConfirmacionVenta = signal(false);
  readonly mostrarConfirmacionAnulacion = signal(false);
  readonly busquedaProducto = signal('');
  readonly productoSeleccionadoId = signal<number | null>(null);
  readonly cantidad = signal<number | null>(null);
  readonly precioUnitario = signal<number | null>(null);

  readonly puedeVerVentas = computed(() =>
    this.authService.hasPermission('VENTAS_VER'),
  );

  readonly puedeGestionarVentas = computed(() =>
    this.authService.hasPermission('VENTAS_GESTIONAR'),
  );

  readonly puedeRegistrarCobros = computed(() =>
    this.authService.hasPermission('COBROS_REGISTRAR'),
  );

  readonly esBorrador = computed(
    () => this.venta()?.estado === 'Borrador',
  );

  readonly esConfirmada = computed(
    () => this.venta()?.estado === 'Confirmada',
  );

  readonly esAnulada = computed(
    () => this.venta()?.estado === 'Anulada',
  );

  readonly cantidadProductos = computed(
    () => this.venta()?.detalles.length ?? 0,
  );

  readonly totalVenta = computed(
    () => this.venta()?.total ?? 0,
  );

  readonly detalleEditando = computed(() =>
    this.venta()?.detalles.find(
      detalle =>
        detalle.id === this.detalleEditandoId(),
    ) ?? null,
  );
  readonly detalleEliminando = computed(() => {
  const id = this.detalleEliminandoId();

  return this.venta()?.detalles.find(
    detalle => detalle.id === id,
  ) ?? null;
});

readonly mostrarConfirmacionEliminar = computed(
  () => this.detalleEliminandoId() !== null,
);

readonly puedeSolicitarEliminacion = computed(
  () =>
    this.puedeModificarVenta() &&
    !this.mostrarFormularioProducto() &&
    !this.mostrarConfirmacionEliminar() &&
    !this.mostrarConfirmacionVenta() &&
    !this.mostrarConfirmacionAnulacion(),
);

readonly puedeEliminarProducto = computed(
  () =>
    this.puedeModificarVenta() &&
    !this.mostrarFormularioProducto() &&
    !this.mostrarConfirmacionVenta() &&
    !this.mostrarConfirmacionAnulacion() &&
    this.detalleEliminando() !== null,
);
readonly puedeSolicitarConfirmacionVenta = computed(
  () =>
    this.puedeModificarVenta() &&
    this.cantidadProductos() > 0 &&
    this.totalVenta() > 0 &&
    !this.mostrarFormularioProducto() &&
    !this.mostrarConfirmacionEliminar() &&
    !this.mostrarConfirmacionVenta() &&
    !this.mostrarConfirmacionAnulacion(),
);

readonly puedeConfirmarVenta = computed(
  () =>
    this.puedeModificarVenta() &&
    this.cantidadProductos() > 0 &&
    this.totalVenta() > 0 &&
    !this.mostrarFormularioProducto() &&
    !this.mostrarConfirmacionEliminar() &&
    !this.mostrarConfirmacionAnulacion() &&
    this.mostrarConfirmacionVenta(),
);
readonly puedeSolicitarAnulacionVenta = computed(
  () =>
    this.puedeModificarVenta() &&
    !this.mostrarFormularioProducto() &&
    !this.mostrarConfirmacionEliminar() &&
    !this.mostrarConfirmacionVenta() &&
    !this.mostrarConfirmacionAnulacion(),
);

readonly puedeAnularVenta = computed(
  () =>
    this.puedeModificarVenta() &&
    !this.mostrarFormularioProducto() &&
    !this.mostrarConfirmacionEliminar() &&
    !this.mostrarConfirmacionVenta() &&
    this.mostrarConfirmacionAnulacion(),
);

  readonly esEdicionProducto = computed(
    () => this.detalleEditandoId() !== null,
  );

  readonly puedeModificarVenta = computed(
    () =>
      this.puedeVerVentas() &&
      this.puedeGestionarVentas() &&
      this.esBorrador() &&
      !this.isLoading() &&
      !this.isSaving() &&
      !this.errorCarga(),
  );

  readonly puedeCobrarVenta = computed(
    () =>
      this.puedeVerVentas() &&
      this.puedeRegistrarCobros() &&
      this.esConfirmada() &&
      !this.isLoading() &&
      !this.isSaving() &&
      !this.errorCarga(),
  );

  readonly productosDisponibles = computed(() => {
    const productosAgregados = new Set(
      this.venta()?.detalles.map(
        detalle => detalle.productoId,
      ) ?? [],
    );

    return this.productos().filter(
      producto =>
        !productosAgregados.has(producto.id) &&
        producto.stock > 0,
    );
  });

  readonly productosFiltrados = computed(() => {
    const busqueda = this.busquedaProducto()
      .trim()
      .toLowerCase();

    return this.productosDisponibles().filter(
      producto =>
        !busqueda ||
        producto.nombre
          .toLowerCase()
          .includes(busqueda) ||
        (producto.codigoSku ?? '')
          .toLowerCase()
          .includes(busqueda),
    );
  });

  readonly productoSeleccionado = computed(() => {
    const id = this.productoSeleccionadoId();

    if (id === null) {
      return null;
    }

    const catalogo = this.esEdicionProducto()
      ? this.productos()
      : this.productosDisponibles();

    return catalogo.find(
      producto => producto.id === id,
    ) ?? null;
  });

  readonly permiteFracciones = computed(
    () =>
      this.productoSeleccionado()
        ?.permiteFracciones ?? false,
  );

  readonly stockDisponible = computed(
    () => this.productoSeleccionado()?.stock ?? 0,
  );

  readonly pasoCantidad = computed(
    () => this.permiteFracciones() ? 0.001 : 1,
  );

  readonly subtotalProducto = computed(() => {
    const cantidad = this.cantidad();
    const precio = this.precioUnitario();

    if (
      cantidad === null ||
      precio === null ||
      !Number.isFinite(cantidad) ||
      !Number.isFinite(precio) ||
      cantidad <= 0 ||
      precio <= 0
    ) {
      return 0;
    }

    const subtotal = cantidad * precio;

    if (!Number.isFinite(subtotal)) {
      return 0;
    }

    return this.redondearMoneda(subtotal);
  });

  readonly hayCambiosProducto = computed(() => {
    const detalle = this.detalleEditando();

    return detalle !== null && (
      detalle.cantidad !== this.cantidad() ||
      detalle.precioUnitario !== this.precioUnitario()
    );
  });

  readonly formularioProductoValido = computed(
    () => this.validarFormularioProducto() === '',
  );

  readonly puedeAgregarProducto = computed(
    () =>
      this.puedeModificarVenta() &&
      this.mostrarFormularioProducto() &&
      !this.esEdicionProducto() &&
      !this.isLoadingProductos() &&
      !this.errorProductos() &&
      this.formularioProductoValido(),
  );

  readonly puedeActualizarProducto = computed(
    () =>
      this.puedeModificarVenta() &&
      this.mostrarFormularioProducto() &&
      this.esEdicionProducto() &&
      !this.isLoadingProductos() &&
      !this.errorProductos() &&
      this.formularioProductoValido() &&
      this.hayCambiosProducto(),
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

  private readonly formatoCantidad = new Intl.NumberFormat(
    'es-AR',
    {
      minimumFractionDigits: 0,
      maximumFractionDigits: 3,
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
    this.cargarVenta();
  }

cargarVenta(): void {
  if (
    this.isLoading() ||
    this.operacionEnCurso() ||
    this.mostrarFormularioCobro() ||
    this.mostrarConfirmacionEliminar() ||
    this.mostrarConfirmacionVenta() ||
    this.mostrarConfirmacionAnulacion() ||
    !this.puedeVerVentas()
  ) {
    return;
  }

  const id = this.ventaId();

  if (!Number.isSafeInteger(id) || id <= 0) {
    this.venta.set(null);
    this.errorCarga.set(true);

    this.errorMessage.set(
      'El ID de la venta no es válido.',
    );

    return;
  }

  this.isLoading.set(true);
  this.errorCarga.set(false);
  this.errorMessage.set('');

  this.ventaService
    .getVentaPorId(id)
    .pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.isLoading.set(false)),
    )
    .subscribe({
      next: venta => {
        this.venta.set(venta);

        if (
          venta.estado !== 'Borrador' ||
          (
            this.esEdicionProducto() &&
            !this.detalleEditando()
          )
        ) {
          this.mostrarFormularioProducto.set(false);
          this.limpiarFormularioProducto();
        }
      },
      error: (error: HttpErrorResponse) => {
        this.venta.set(null);
        this.errorCarga.set(true);

        this.errorMessage.set(
          this.obtenerMensajeError(error),
        );
      },
    });
}

abrirFormularioProducto(): void {
  if (!this.puedeSolicitarEliminacion()) {
    return;
  }

  this.errorMessage.set('');
  this.successMessage.set('');

  this.limpiarFormularioProducto();

  this.mostrarFormularioProducto.set(true);

  this.cargarProductos();
}

abrirEdicionProducto(
  detalle: DetalleVenta,
): void {
  if (
    !this.puedeSolicitarEliminacion() ||
    !Number.isSafeInteger(detalle.id) ||
    detalle.id <= 0
  ) {
    return;
  }

  const actual = this.venta()?.detalles.find(
    item => item.id === detalle.id,
  );

  if (!actual) {
    return;
  }

  this.errorMessage.set('');
  this.successMessage.set('');

  this.limpiarFormularioProducto();

  this.detalleEditandoId.set(actual.id);
  this.productoSeleccionadoId.set(actual.productoId);
  this.cantidad.set(actual.cantidad);
  this.precioUnitario.set(actual.precioUnitario);

  this.mostrarFormularioProducto.set(true);

  this.cargarProductos();
}

  cerrarFormularioProducto(): void {
    if (
      this.isSaving() ||
      !this.mostrarFormularioProducto()
    ) {
      return;
    }

    this.mostrarFormularioProducto.set(false);
    this.limpiarFormularioProducto();
  }

  cargarProductos(): void {
    if (
      !this.puedeModificarVenta() ||
      !this.mostrarFormularioProducto() ||
      this.isLoadingProductos()
    ) {
      return;
    }

    this.isLoadingProductos.set(true);
    this.errorProductos.set('');
    this.productos.set([]);

    this.ventaService
      .getProductosVenta()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() =>
          this.isLoadingProductos.set(false),
        ),
      )
      .subscribe({
        next: productos => {
          this.productos.set(productos);

          if (
            this.esEdicionProducto() &&
            !this.productoSeleccionado()
          ) {
            this.errorProductos.set(
              'El producto ya no está disponible para la venta.',
            );
          }
        },
        error: (error: HttpErrorResponse) => {
          this.productos.set([]);

          this.errorProductos.set(
            this.obtenerMensajeErrorOperacion(
              error,
              'No se pudo cargar el listado de productos.',
            ),
          );
        },
      });
  }

  actualizarBusquedaProducto(valor: string): void {
    if (
      this.isSaving() ||
      this.esEdicionProducto()
    ) {
      return;
    }

    this.busquedaProducto.set(valor);
  }

  seleccionarProducto(id: number | null): void {
    if (
      !this.puedeModificarVenta() ||
      !this.mostrarFormularioProducto() ||
      this.esEdicionProducto()
    ) {
      return;
    }

    this.errorFormularioProducto.set('');

    const producto = this.productosDisponibles().find(
      item => item.id === id,
    );

    if (!producto) {
      this.productoSeleccionadoId.set(null);
      this.cantidad.set(null);
      this.precioUnitario.set(null);
      return;
    }

    this.productoSeleccionadoId.set(producto.id);

    this.cantidad.set(
      producto.stock >= 1
        ? 1
        : producto.permiteFracciones
          ? producto.stock
          : null,
    );

    this.precioUnitario.set(producto.precio);
  }

  actualizarCantidad(valor: number | null): void {
    if (this.isSaving()) {
      return;
    }

    this.cantidad.set(valor);
    this.errorFormularioProducto.set('');
  }

  actualizarPrecioUnitario(
    valor: number | null,
  ): void {
    if (this.isSaving()) {
      return;
    }

    this.precioUnitario.set(valor);
    this.errorFormularioProducto.set('');
  }

  guardarProducto(): void {
    if (this.esEdicionProducto()) {
      this.actualizarProducto();
      return;
    }

    this.agregarProducto();
  }

  agregarProducto(): void {
    if (
      this.esEdicionProducto() ||
      !this.puedeModificarVenta() ||
      !this.mostrarFormularioProducto() ||
      this.isLoadingProductos() ||
      this.errorProductos()
    ) {
      return;
    }

    const mensajeValidacion =
      this.validarFormularioProducto();

    if (mensajeValidacion) {
      this.errorFormularioProducto.set(
        mensajeValidacion,
      );
      return;
    }

    const venta = this.venta();
    const producto = this.productoSeleccionado();
    const cantidad = this.cantidad();
    const precioUnitario = this.precioUnitario();

    if (
      !venta ||
      !producto ||
      cantidad === null ||
      precioUnitario === null
    ) {
      return;
    }

    const datos: AgregarDetalleVentaDto = {
      productoId: producto.id,
      cantidad,
      precioUnitario,
    };

    this.isSaving.set(true);
    this.errorFormularioProducto.set('');
    this.errorMessage.set('');
    this.successMessage.set('');

    this.ventaService
      .agregarDetalle(venta.id, datos)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: respuesta => {
          this.venta.update(ventaActual => {
            if (!ventaActual) {
              return ventaActual;
            }

            return {
              ...ventaActual,
              total: respuesta.totalVenta,
              detalles: [
                ...ventaActual.detalles,
                {
                  id: respuesta.id,
                  productoId: respuesta.productoId,
                  producto: respuesta.nombre,
                  cantidad: respuesta.cantidad,
                  precioUnitario: respuesta.precioUnitario,
                  subtotal: respuesta.subtotal,
                },
              ],
            };
          });

          this.mostrarFormularioProducto.set(false);
          this.limpiarFormularioProducto();

          this.successMessage.set(
            respuesta.mensaje,
          );

          this.ventaActualizada.emit(
            respuesta.mensaje,
          );
        },
        error: (error: HttpErrorResponse) => {
          this.errorFormularioProducto.set(
            this.obtenerMensajeErrorOperacion(
              error,
              'No se pudo agregar el producto a la venta.',
            ),
          );
        },
      });
  }

  actualizarProducto(): void {
    if (
      !this.puedeModificarVenta() ||
      !this.mostrarFormularioProducto() ||
      !this.esEdicionProducto() ||
      this.isLoadingProductos() ||
      this.errorProductos()
    ) {
      return;
    }

    const mensajeValidacion =
      this.validarFormularioProducto();

    if (mensajeValidacion) {
      this.errorFormularioProducto.set(
        mensajeValidacion,
      );
      return;
    }

    if (!this.hayCambiosProducto()) {
      return;
    }

    const venta = this.venta();
    const detalle = this.detalleEditando();
    const cantidad = this.cantidad();
    const precioUnitario = this.precioUnitario();

    if (
      !venta ||
      !detalle ||
      cantidad === null ||
      precioUnitario === null
    ) {
      return;
    }

    const datos: ActualizarDetalleVentaDto = {
      cantidad,
      precioUnitario,
    };

    this.isSaving.set(true);
    this.errorFormularioProducto.set('');
    this.errorMessage.set('');
    this.successMessage.set('');

    this.ventaService
      .actualizarDetalle(
        venta.id,
        detalle.id,
        datos,
      )
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: respuesta => {
          this.venta.update(ventaActual => {
            if (!ventaActual) {
              return ventaActual;
            }

            return {
              ...ventaActual,
              total: respuesta.totalVenta,
              detalles: ventaActual.detalles.map(
                item =>
                  item.id === detalle.id
                    ? {
                        ...item,
                        cantidad: respuesta.cantidad,
                        precioUnitario: respuesta.precioUnitario,
                        subtotal: respuesta.subtotal,
                      }
                    : item,
              ),
            };
          });

          this.mostrarFormularioProducto.set(false);
          this.limpiarFormularioProducto();

          this.successMessage.set(
            respuesta.mensaje,
          );

          this.ventaActualizada.emit(
            respuesta.mensaje,
          );
        },
        error: (error: HttpErrorResponse) => {
          this.errorFormularioProducto.set(
            this.obtenerMensajeErrorOperacion(
              error,
              'No se pudo actualizar el producto de la venta.',
            ),
          );
        },
      });
  }
  solicitarEliminarProducto(
  detalle: DetalleVenta,
): void {
  if (
    !this.puedeSolicitarEliminacion() ||
    !Number.isSafeInteger(detalle.id) ||
    detalle.id <= 0
  ) {
    return;
  }

  const actual = this.venta()?.detalles.find(
    item => item.id === detalle.id,
  );

  if (!actual) {
    return;
  }

  this.errorMessage.set('');
  this.successMessage.set('');
  this.detalleEliminandoId.set(actual.id);
}

cancelarEliminarProducto(): void {
  if (this.isSaving()) {
    return;
  }

  this.detalleEliminandoId.set(null);
}

eliminarProducto(): void {
  if (!this.puedeEliminarProducto()) {
    return;
  }

  const venta = this.venta();
  const detalle = this.detalleEliminando();

  if (!venta || !detalle) {
    return;
  }

  this.isSaving.set(true);
  this.errorMessage.set('');
  this.successMessage.set('');

  this.ventaService
    .eliminarDetalle(venta.id, detalle.id)
    .pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.isSaving.set(false)),
    )
    .subscribe({
      next: respuesta => {
        this.venta.update(ventaActual => {
          if (!ventaActual) {
            return ventaActual;
          }

          return {
            ...ventaActual,
            total: respuesta.totalVenta,
            detalles: ventaActual.detalles.filter(
              item => item.id !== detalle.id,
            ),
          };
        });

        this.detalleEliminandoId.set(null);
        this.successMessage.set(respuesta.mensaje);

        this.ventaActualizada.emit(
          respuesta.mensaje,
        );
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(
          this.obtenerMensajeErrorOperacion(
            error,
            'No se pudo eliminar el producto de la venta.',
          ),
        );
      },
    });
}
solicitarConfirmacionVenta(): void {
  if (!this.puedeSolicitarConfirmacionVenta()) {
    return;
  }

  this.errorMessage.set('');
  this.successMessage.set('');
  this.mostrarConfirmacionVenta.set(true);
}

cancelarConfirmacionVenta(): void {
  if (this.isSaving()) {
    return;
  }

  this.mostrarConfirmacionVenta.set(false);
}

confirmarVenta(): void {
  if (!this.puedeConfirmarVenta()) {
    return;
  }

  const venta = this.venta();

  if (
    !venta ||
    !Number.isSafeInteger(venta.id) ||
    venta.id <= 0
  ) {
    return;
  }

  this.isSaving.set(true);
  this.errorMessage.set('');
  this.successMessage.set('');

  this.ventaService
    .confirmarVenta(venta.id)
    .pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.isSaving.set(false)),
    )
    .subscribe({
      next: respuesta => {
        this.venta.update(ventaActual => {
          if (!ventaActual) {
            return ventaActual;
          }

          return {
            ...ventaActual,
            estado: respuesta.estado,
          };
        });

        this.mostrarConfirmacionVenta.set(false);

        this.successMessage.set(
          respuesta.mensaje,
        );

        this.ventaActualizada.emit(
          respuesta.mensaje,
        );
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(
          this.obtenerMensajeErrorOperacion(
            error,
            'No se pudo confirmar la venta.',
          ),
        );
      },
    });
}
solicitarAnulacionVenta(): void {
  if (!this.puedeSolicitarAnulacionVenta()) {
    return;
  }

  this.errorMessage.set('');
  this.successMessage.set('');
  this.mostrarConfirmacionAnulacion.set(true);
}

cancelarAnulacionVenta(): void {
  if (this.isSaving()) {
    return;
  }

  this.mostrarConfirmacionAnulacion.set(false);
}

anularVenta(): void {
  if (!this.puedeAnularVenta()) {
    return;
  }

  const venta = this.venta();

  if (
    !venta ||
    !Number.isSafeInteger(venta.id) ||
    venta.id <= 0
  ) {
    return;
  }

  this.isSaving.set(true);
  this.errorMessage.set('');
  this.successMessage.set('');

  this.ventaService
    .anularVenta(venta.id)
    .pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.isSaving.set(false)),
    )
    .subscribe({
      next: respuesta => {
        this.venta.update(ventaActual => {
          if (!ventaActual) {
            return ventaActual;
          }

          return {
            ...ventaActual,
            estado: respuesta.estado,
          };
        });

        this.mostrarConfirmacionAnulacion.set(false);

        this.successMessage.set(
          respuesta.mensaje,
        );

        this.ventaActualizada.emit(
          respuesta.mensaje,
        );
      },
      error: (error: HttpErrorResponse) => {
        this.errorMessage.set(
          this.obtenerMensajeErrorOperacion(
            error,
            'No se pudo anular la venta.',
          ),
        );
      },
    });
}
onCobroRegistrado(mensaje: string): void {
  this.ventaActualizada.emit(mensaje);
}

onGuardadoCobroEnCurso(valor: boolean): void {
  this.isSavingCobro.set(valor);
}

onFormularioCobroAbierto(valor: boolean): void {
  this.mostrarFormularioCobro.set(valor);
}

cerrarDetalle(): void {
  if (this.operacionEnCurso()) {
    return;
  }

  if (this.mostrarFormularioCobro()) {
    this.cobrosComponent()?.cerrarFormulario();
    return;
  }

  if (this.mostrarConfirmacionAnulacion()) {
    this.cancelarAnulacionVenta();
    return;
  }

  if (this.mostrarConfirmacionVenta()) {
    this.cancelarConfirmacionVenta();
    return;
  }

  if (this.mostrarConfirmacionEliminar()) {
    this.cancelarEliminarProducto();
    return;
  }

  if (this.mostrarFormularioProducto()) {
    this.cerrarFormularioProducto();
    return;
  }

  this.cerrar.emit();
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

  formatearCantidad(valor: number): string {
    return this.formatoCantidad.format(valor);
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

  private limpiarFormularioProducto(): void {
    this.detalleEditandoId.set(null);
    this.busquedaProducto.set('');
    this.productoSeleccionadoId.set(null);
    this.cantidad.set(null);
    this.precioUnitario.set(null);
    this.errorFormularioProducto.set('');
    this.errorProductos.set('');
  }

  private validarFormularioProducto(): string {
    const producto = this.productoSeleccionado();
    const cantidad = this.cantidad();
    const precio = this.precioUnitario();

    if (!producto) {
      return 'Seleccioná un producto válido.';
    }

    if (
      !Number.isSafeInteger(producto.id) ||
      producto.id <= 0
    ) {
      return 'El producto seleccionado no es válido.';
    }

    const detalleEditando = this.detalleEditando();

    if (
      this.esEdicionProducto() &&
      (
        !detalleEditando ||
        detalleEditando.productoId !== producto.id
      )
    ) {
      return 'El detalle seleccionado no es válido.';
    }

    if (
      this.venta()?.detalles.some(
        detalle =>
          detalle.productoId === producto.id &&
          detalle.id !== detalleEditando?.id,
      )
    ) {
      return 'El producto ya está agregado a la venta.';
    }

    if (
      cantidad === null ||
      !Number.isFinite(cantidad) ||
      cantidad <= 0
    ) {
      return 'La cantidad debe ser mayor que cero.';
    }

    if (cantidad >= 1e15) {
      return 'La cantidad supera el límite permitido.';
    }

    if (
      !producto.permiteFracciones &&
      !Number.isSafeInteger(cantidad)
    ) {
      return 'El producto solo admite cantidades enteras.';
    }

    if (
      producto.permiteFracciones &&
      !this.tieneDecimalesValidos(cantidad, 3)
    ) {
      return 'La cantidad admite hasta tres decimales.';
    }

    if (cantidad > producto.stock) {
      return 'La cantidad supera el stock disponible.';
    }

    if (
      precio === null ||
      !Number.isFinite(precio) ||
      precio <= 0
    ) {
      return 'El precio unitario debe ser mayor que cero.';
    }

    if (precio >= 1e16) {
      return 'El precio unitario supera el límite permitido.';
    }

    if (!this.tieneDecimalesValidos(precio, 2)) {
      return 'El precio unitario admite hasta dos decimales.';
    }

    const subtotal = this.redondearMoneda(
      cantidad * precio,
    );

    if (
      !Number.isFinite(subtotal) ||
      subtotal <= 0 ||
      subtotal >= 1e16
    ) {
      return 'El subtotal del producto no es válido.';
    }

    const nuevoTotal = this.redondearMoneda(
      this.totalVenta() -
      (detalleEditando?.subtotal ?? 0) +
      subtotal,
    );

    if (
      !Number.isFinite(nuevoTotal) ||
      nuevoTotal >= 1e16
    ) {
      return 'El total de la venta supera el límite permitido.';
    }

    return '';
  }

  private tieneDecimalesValidos(
    valor: number,
    decimales: number,
  ): boolean {
    if (!Number.isFinite(valor)) {
      return false;
    }

    return Number(
      valor.toFixed(decimales),
    ) === valor;
  }

  private redondearMoneda(valor: number): number {
    return Math.round(
      (valor + Number.EPSILON) * 100,
    ) / 100;
  }

  private obtenerMensajeErrorOperacion(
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
        return 'Venta no encontrada.';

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
        return 'No se pudo cargar el detalle de la venta.';
    }
  }
}
