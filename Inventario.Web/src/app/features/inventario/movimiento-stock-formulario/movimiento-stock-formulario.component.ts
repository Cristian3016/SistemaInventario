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
import { finalize } from 'rxjs';

import { MovimientoStockService } from '../../../core/services/movimiento-stock.service';
import {
  TipoMovimiento,
  RegistrarMovimientoStockDto,
  MovimientoStockRespuesta,
  ProductoMovimientoStock,
} from '../../../models/movimiento-stock.model';

@Component({
  selector: 'app-movimiento-stock-formulario',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './movimiento-stock-formulario.component.html',
  styleUrl: './movimiento-stock-formulario.component.scss',
})
export class MovimientoStockFormularioComponent {
  private readonly movimientoStockService = inject(
    MovimientoStockService,
  );

  private readonly destroyRef = inject(DestroyRef);

  readonly TipoMovimiento = TipoMovimiento;

  readonly productos = input<ProductoMovimientoStock[]>([]);

  readonly movimientoRegistrado =
    output<MovimientoStockRespuesta>();

  readonly cancelar = output<void>();

  readonly isSaving = signal(false);
  readonly errorMessage = signal('');
  readonly intentoGuardar = signal(false);

  readonly formulario = new FormGroup({
    productoId: new FormControl<number | null>(
      null,
      Validators.required,
    ),

    tipo: new FormControl<TipoMovimiento>(
      TipoMovimiento.Entrada,
      {
        nonNullable: true,
        validators: [Validators.required],
      },
    ),

    cantidad: new FormControl<number | null>(
      null,
      [
        Validators.required,
        Validators.min(0.001),
      ],
    ),

    observacion: new FormControl('', {
      nonNullable: true,
    }),
  });

  private readonly valores = toSignal(
    this.formulario.valueChanges,
    {
      initialValue: this.formulario.getRawValue(),
    },
  );

  readonly productosActivos = computed(() =>
    this.productos()
      .filter((producto) => producto.activo)
      .sort((a, b) =>
        a.nombre.localeCompare(b.nombre, 'es-AR'),
      ),
  );

  readonly productoSeleccionado = computed(() => {
    const productoId = this.valores().productoId;

    return (
      this.productosActivos().find(
        (producto) => producto.id === productoId,
      ) ?? null
    );
  });

  readonly permiteFracciones = computed(
    () =>
      this.productoSeleccionado()?.permiteFracciones ??
      false,
  );

  readonly esEntrada = computed(
    () =>
      this.valores().tipo === TipoMovimiento.Entrada,
  );

  readonly pasoCantidad = computed(
    () => this.permiteFracciones() ? 0.001 : 1,
  );

  readonly errorCantidad = computed(() => {
    const cantidad = this.valores().cantidad;
    const producto = this.productoSeleccionado();

    if (cantidad === null || cantidad === undefined) {
      return 'Debés ingresar una cantidad.';
    }

    if (!Number.isFinite(cantidad) || cantidad <= 0) {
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

    if (producto && !Number.isInteger(cantidad)) {
      if (!producto.unidadMedida) {
        return 'El producto no tiene una unidad de medida asignada.';
      }

      if (!producto.permiteFracciones) {
        return 'La unidad de medida no permite cantidades decimales.';
      }
    }

    if (
      producto &&
      !this.esEntrada() &&
      cantidad > producto.stock
    ) {
      return 'Stock insuficiente para registrar la salida.';
    }

    if (
      producto &&
      this.esEntrada() &&
      producto.stock + cantidad >= 1000000000000000
    ) {
      return 'La entrada supera el stock máximo permitido.';
    }

    return '';
  });

  readonly stockResultante = computed(() => {
    const producto = this.productoSeleccionado();
    const cantidad = this.valores().cantidad;

    if (
      !producto ||
      cantidad === null ||
      cantidad === undefined ||
      this.errorCantidad()
    ) {
      return null;
    }

    const resultado = this.esEntrada()
      ? producto.stock + cantidad
      : producto.stock - cantidad;

    return Number(resultado.toFixed(3));
  });

  private readonly formatoCantidad = new Intl.NumberFormat(
    'es-AR',
    {
      minimumFractionDigits: 0,
      maximumFractionDigits: 3,
    },
  );

  get campos() {
    return this.formulario.controls;
  }

  formatearCantidad(cantidad: number): string {
    return this.formatoCantidad.format(cantidad);
  }

  registrarMovimiento(): void {
    if (this.isSaving()) {
      return;
    }

    this.intentoGuardar.set(true);
    this.errorMessage.set('');
    this.formulario.markAllAsTouched();

    const producto = this.productoSeleccionado();

    if (!producto) {
      this.errorMessage.set(
        'Debés seleccionar un producto activo.',
      );

      return;
    }

    if (this.errorCantidad()) {
      this.errorMessage.set(this.errorCantidad());
      return;
    }

    const valores = this.formulario.getRawValue();

    if (
      this.formulario.invalid ||
      valores.cantidad === null
    ) {
      this.errorMessage.set(
        'Revisá los campos obligatorios del formulario.',
      );

      return;
    }

    if (
      valores.tipo !== TipoMovimiento.Entrada &&
      valores.tipo !== TipoMovimiento.Salida
    ) {
      this.errorMessage.set(
        'El tipo de movimiento no es válido.',
      );

      return;
    }

    const datos: RegistrarMovimientoStockDto = {
      productoId: producto.id,
      tipo: valores.tipo,
      cantidad: valores.cantidad,
      observacion: valores.observacion.trim(),
    };

    this.isSaving.set(true);

    this.movimientoStockService
      .registrarMovimiento(datos)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: (respuesta) => {
          this.isSaving.set(false);
          this.movimientoRegistrado.emit(respuesta);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(
            this.obtenerMensajeError(error),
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
          : 'Los datos del movimiento no son válidos.';

      case 401:
        return 'Tu sesión ha expirado.';

      case 403:
        return 'No tenés permisos para registrar movimientos de stock.';

      case 404:
        return 'Producto no encontrado.';

      case 409:
        return typeof error.error === 'string' &&
          error.error.trim()
          ? error.error
          : 'No se pudo registrar el movimiento debido a un conflicto.';

      case 429:
        return 'Demasiadas solicitudes. Intentá nuevamente más tarde.';

      case 500:
        return 'Ocurrió un error interno en el servidor.';

      default:
        return 'No se pudo registrar el movimiento de stock.';
    }
  }
}