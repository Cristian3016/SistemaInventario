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
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import {
  takeUntilDestroyed,
  toSignal,
} from '@angular/core/rxjs-interop';
import { finalize, map } from 'rxjs';

import { CompraService } from '../../../core/services/compra.service';

import {
  ProductoCompra,
  DetalleCompra,
  AgregarDetalleCompraDto,
  ActualizarDetalleCompraDto,
} from '../../../models/compra.model';

@Component({
  selector: 'app-compra-detalle-formulario',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
  ],
  templateUrl: './compra-detalle-formulario.component.html',
  styleUrl: './compra-detalle-formulario.component.scss',
})
export class CompraDetalleFormularioComponent implements OnInit {
  private readonly compraService = inject(CompraService);
  private readonly destroyRef = inject(DestroyRef);

  readonly compraId = input.required<number>();
  readonly proveedorId = input.required<number>();
  readonly detalle = input<DetalleCompra | null>(null);
  readonly detallesExistentes = input<DetalleCompra[]>([]);

  readonly detalleGuardado = output<string>();
  readonly cancelar = output<void>();

  readonly productos = signal<ProductoCompra[]>([]);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly errorMessage = signal('');
  readonly errorProductos = signal('');
  readonly intentoGuardar = signal(false);

  readonly modoEdicion = computed(
    () => this.detalle() !== null,
  );

  readonly formulario = new FormGroup({
    productoId: new FormControl<number | null>(
      null,
      [
        Validators.required,
        Validators.min(1),
      ],
    ),

    cantidad: new FormControl<number | null>(
      null,
      [
        Validators.required,
        Validators.min(0.001),
      ],
    ),

    precioUnitario: new FormControl<number | null>(
      null,
      [
        Validators.required,
        Validators.min(0.01),
      ],
    ),
  });

  private readonly valores = toSignal(
  this.formulario.valueChanges.pipe(
    map(() => this.formulario.getRawValue()),
  ),
  {
    initialValue: this.formulario.getRawValue(),
  },
);
  readonly productosDisponibles = computed(() => {
    const detalleActual = this.detalle();

    const productosRegistrados = new Set(
      this.detallesExistentes()
        .filter(
          detalle => detalle.id !== detalleActual?.id,
        )
        .map(
          detalle => detalle.productoId,
        ),
    );

    return this.productos()
      .filter(producto =>
        producto.activo &&
        !productosRegistrados.has(producto.id),
      )
      .sort((a, b) =>
        a.nombre.localeCompare(
          b.nombre,
          'es-AR',
        ),
      );
  });

  readonly productoSeleccionado = computed(() => {
    const productoId =
      this.valores().productoId;

    return this.productosDisponibles().find(
      producto => producto.id === productoId,
    ) ?? null;
  });

  readonly permiteFracciones = computed(
    () =>
      this.productoSeleccionado()?.permiteFracciones ??
      false,
  );

  readonly pasoCantidad = computed(
    () => this.permiteFracciones() ? 0.001 : 1,
  );

  readonly errorCantidad = computed(() => {
    const cantidad = this.valores().cantidad;
    const producto = this.productoSeleccionado();

    if (
      cantidad === null ||
      cantidad === undefined
    ) {
      return 'Debés ingresar una cantidad.';
    }

    if (
      !Number.isFinite(cantidad) ||
      cantidad <= 0
    ) {
      return 'La cantidad debe ser mayor que cero.';
    }

    if (
      !Number.isSafeInteger(
        Math.round(cantidad * 1000),
      )
    ) {
      return 'La cantidad supera el límite de precisión permitido.';
    }

    if (
      Number(cantidad.toFixed(3)) !== cantidad
    ) {
      return 'La cantidad no puede superar tres decimales.';
    }

    if (
      producto &&
      !Number.isInteger(cantidad)
    ) {
      if (!producto.unidadMedida) {
        return 'El producto no tiene una unidad de medida asignada.';
      }

      if (!producto.permiteFracciones) {
        return 'La unidad de medida no permite cantidades decimales.';
      }
    }

    return '';
  });

  readonly errorPrecio = computed(() => {
    const precio = this.valores().precioUnitario;

    if (
      precio === null ||
      precio === undefined
    ) {
      return 'Debés ingresar un precio unitario.';
    }

    if (
      !Number.isFinite(precio) ||
      precio <= 0
    ) {
      return 'El precio unitario debe ser mayor que cero.';
    }

    if (
      !Number.isSafeInteger(
        Math.round(precio * 100),
      )
    ) {
      return 'El precio supera el límite de precisión permitido.';
    }

    if (
      Number(precio.toFixed(2)) !== precio
    ) {
      return 'El precio no puede superar dos decimales.';
    }

    return '';
  });

  readonly subtotalCentavos = computed(() => {
    const cantidad = this.valores().cantidad;
    const precio = this.valores().precioUnitario;

    if (
      !this.productoSeleccionado() ||
      cantidad === null ||
      cantidad === undefined ||
      precio === null ||
      precio === undefined ||
      this.errorCantidad() ||
      this.errorPrecio()
    ) {
      return null;
    }

    const cantidadEscalada = BigInt(
      Math.round(cantidad * 1000),
    );

    const precioCentavos = BigInt(
      Math.round(precio * 100),
    );

    return (
      cantidadEscalada * precioCentavos +
      500n
    ) / 1000n;
  });

  readonly errorSubtotal = computed(() => {
    const subtotal = this.subtotalCentavos();

    if (subtotal === null) {
      return '';
    }

    if (
      subtotal >
      BigInt(Number.MAX_SAFE_INTEGER)
    ) {
      return 'El subtotal supera el límite de precisión permitido.';
    }

    return '';
  });

  readonly subtotal = computed(() => {
    const subtotal = this.subtotalCentavos();

    if (
      subtotal === null ||
      this.errorSubtotal()
    ) {
      return null;
    }

    return Number(subtotal) / 100;
  });

  private readonly formatoMoneda =
    new Intl.NumberFormat('es-AR', {
      style: 'currency',
      currency: 'ARS',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });

  private readonly formatoCantidad =
    new Intl.NumberFormat('es-AR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 3,
    });

  get campos() {
    return this.formulario.controls;
  }

  ngOnInit(): void {
    const detalle = this.detalle();

    if (detalle) {
      this.formulario.setValue({
        productoId: detalle.productoId,
        cantidad: detalle.cantidad,
        precioUnitario: detalle.precioUnitario,
      });

      this.campos.productoId.disable();
    }

    this.cargarProductos();
  }

  cargarProductos(): void {
    if (
      this.isLoading() ||
      this.isSaving()
    ) {
      return;
    }

    const compraId = this.compraId();
    const proveedorId = this.proveedorId();

    if (
      !Number.isSafeInteger(compraId) ||
      compraId <= 0 ||
      !Number.isSafeInteger(proveedorId) ||
      proveedorId <= 0
    ) {
      this.errorProductos.set(
        'Los datos de la compra no son válidos.',
      );

      return;
    }

    this.isLoading.set(true);
    this.errorProductos.set('');

    this.compraService
      .getProductosCompra(proveedorId)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(
          () => this.isLoading.set(false),
        ),
      )
      .subscribe({
        next: productos => {
          this.productos.set(productos);

          const productoId =
            this.campos.productoId.value;

          if (
            !this.modoEdicion() &&
            productoId !== null &&
            !this.productosDisponibles().some(
              producto =>
                producto.id === productoId,
            )
          ) {
            this.campos.productoId.reset(null);
          }
        },

        error: (error: HttpErrorResponse) => {
          this.productos.set([]);

          this.errorProductos.set(
            this.obtenerMensajeError(
              error,
              'No se pudo cargar el listado de productos.',
            ),
          );
        },
      });
  }

  guardarDetalle(): void {
    if (
      this.isSaving() ||
      this.isLoading() ||
      this.errorProductos()
    ) {
      return;
    }

    this.intentoGuardar.set(true);
    this.errorMessage.set('');
    this.formulario.markAllAsTouched();

    const valores =
      this.formulario.getRawValue();

    const producto =
      this.productoSeleccionado();

    const compraId = this.compraId();
    const detalle = this.detalle();

    if (
      !Number.isSafeInteger(compraId) ||
      compraId <= 0
    ) {
      this.errorMessage.set(
        'La compra indicada no es válida.',
      );

      return;
    }

    if (
      detalle &&
      (
        !Number.isSafeInteger(detalle.id) ||
        detalle.id <= 0 ||
        detalle.productoId !== valores.productoId
      )
    ) {
      this.errorMessage.set(
        'El detalle indicado no es válido.',
      );

      return;
    }

    if (!producto) {
      this.errorMessage.set(
        'Debés seleccionar un producto disponible.',
      );

      return;
    }

    if (this.errorCantidad()) {
      this.errorMessage.set(
        this.errorCantidad(),
      );

      return;
    }

    if (this.errorPrecio()) {
      this.errorMessage.set(
        this.errorPrecio(),
      );

      return;
    }

    if (this.errorSubtotal()) {
      this.errorMessage.set(
        this.errorSubtotal(),
      );

      return;
    }

    if (
      this.formulario.invalid ||
      valores.cantidad === null ||
      valores.precioUnitario === null
    ) {
      this.errorMessage.set(
        'Revisá los campos del formulario.',
      );

      return;
    }

    const datos: ActualizarDetalleCompraDto = {
      cantidad: valores.cantidad,
      precioUnitario: valores.precioUnitario,
    };

    this.isSaving.set(true);
    this.formulario.disable();

    const solicitud = detalle
      ? this.compraService.actualizarDetalle(
          compraId,
          detalle.id,
          datos,
        )
      : this.compraService.agregarDetalle(
          compraId,
          {
            productoId: producto.id,
            ...datos,
          } satisfies AgregarDetalleCompraDto,
        );

    solicitud
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.isSaving.set(false);
          this.formulario.enable();

          if (this.modoEdicion()) {
            this.campos.productoId.disable();
          }
        }),
      )
      .subscribe({
        next: respuesta => {
          this.isSaving.set(false);

          this.detalleGuardado.emit(
            respuesta.mensaje,
          );
        },

        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(
            this.obtenerMensajeError(
              error,
              'No se pudo guardar el detalle de la compra.',
            ),
          );
        },
      });
  }

  cancelarFormulario(): void {
    if (this.isSaving()) {
      return;
    }

    this.cancelar.emit();
  }

  cerrarMensajeError(): void {
    this.errorMessage.set('');
  }

  formatearMoneda(valor: number): string {
    return this.formatoMoneda.format(valor);
  }

  formatearCantidad(valor: number): string {
    return this.formatoCantidad.format(valor);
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
        return 'No tenés permisos para gestionar compras.';

      case 404:
        return typeof error.error === 'string' &&
          error.error.trim()
          ? error.error
          : 'No se encontró el recurso solicitado.';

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