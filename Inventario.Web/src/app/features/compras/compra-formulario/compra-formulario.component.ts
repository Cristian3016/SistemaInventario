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
import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import { CompraService } from '../../../core/services/compra.service';

import {
  CrearCompraDto,
  CrearCompraRespuesta,
  ProveedorCompra,
} from '../../../models/compra.model';

@Component({
  selector: 'app-compra-formulario',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
  ],
  templateUrl: './compra-formulario.component.html',
  styleUrl: './compra-formulario.component.scss',
})
export class CompraFormularioComponent implements OnInit {
  private readonly compraService = inject(CompraService);
  private readonly destroyRef = inject(DestroyRef);

  readonly compraCreada = output<CrearCompraRespuesta>();
  readonly cancelar = output<void>();

  readonly proveedores = signal<ProveedorCompra[]>([]);
  readonly isLoading = signal(false);
  readonly isSaving = signal(false);
  readonly errorMessage = signal('');
  readonly errorProveedores = signal('');
  readonly intentoGuardar = signal(false);

  readonly proveedoresActivos = computed(() =>
    this.proveedores()
      .filter(proveedor => proveedor.activo)
      .sort((a, b) =>
        a.razonSocial.localeCompare(b.razonSocial, 'es-AR'),
      ),
  );

  readonly formulario = new FormGroup({
    proveedorId: new FormControl<number | null>(
      null,
      [
        Validators.required,
        Validators.min(1),
      ],
    ),

    numeroComprobante: new FormControl('', {
      nonNullable: true,
      validators: [
        Validators.maxLength(100),
      ],
    }),
  });

  get campos() {
    return this.formulario.controls;
  }

  ngOnInit(): void {
    this.cargarProveedores();
  }

  cargarProveedores(): void {
    if (this.isLoading() || this.isSaving()) {
      return;
    }

    this.isLoading.set(true);
    this.errorProveedores.set('');

    this.compraService
      .getProveedoresCompra()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: proveedores => {
          this.proveedores.set(proveedores);

          const proveedorId = this.campos.proveedorId.value;

          if (
            proveedorId !== null &&
            !this.proveedoresActivos().some(
              proveedor => proveedor.id === proveedorId,
            )
          ) {
            this.campos.proveedorId.reset(null);
          }
        },
        error: (error: HttpErrorResponse) => {
          this.proveedores.set([]);

          this.errorProveedores.set(
            this.obtenerMensajeError(
              error,
              'No se pudo cargar el listado de proveedores.',
            ),
          );
        },
      });
  }

  crearCompra(): void {
    if (
      this.isSaving() ||
      this.isLoading() ||
      this.errorProveedores()
    ) {
      return;
    }

    this.intentoGuardar.set(true);
    this.errorMessage.set('');
    this.formulario.markAllAsTouched();

    const valores = this.formulario.getRawValue();

    const proveedorValido =
      valores.proveedorId !== null &&
      Number.isSafeInteger(valores.proveedorId) &&
      this.proveedoresActivos().some(
        proveedor => proveedor.id === valores.proveedorId,
      );

    if (
      !proveedorValido ||
      valores.proveedorId === null
    ) {
      this.errorMessage.set(
        'Debés seleccionar un proveedor activo.',
      );

      return;
    }

    if (this.formulario.invalid) {
      this.errorMessage.set(
        'Revisá los campos del formulario.',
      );

      return;
    }

    const numeroComprobante =
      valores.numeroComprobante.trim();

    const datos: CrearCompraDto = {
      proveedorId: valores.proveedorId,
      numeroComprobante: numeroComprobante || null,
    };

    this.isSaving.set(true);
    this.formulario.disable();

    this.compraService
      .crearCompra(datos)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.isSaving.set(false);
          this.formulario.enable();
        }),
      )
      .subscribe({
        next: respuesta => {
          this.compraCreada.emit(respuesta);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(
            this.obtenerMensajeError(
              error,
              'No se pudo registrar la compra.',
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
        return 'No tenés permisos para realizar esta operación.';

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