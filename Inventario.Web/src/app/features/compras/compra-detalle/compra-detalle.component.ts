import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
  afterNextRender,
  ElementRef,
  Injector,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import { CompraService } from '../../../core/services/compra.service';

import {
  CompraDetalle,
  DetalleCompra,
  EstadoCompra,
} from '../../../models/compra.model';

import {
  CompraDetalleFormularioComponent,
} from '../compra-detalle-formulario/compra-detalle-formulario.component';

@Component({
  selector: 'app-compra-detalle',
  standalone: true,
  imports: [
    CommonModule,
    CompraDetalleFormularioComponent,
  ],
  templateUrl: './compra-detalle.component.html',
  styleUrl: './compra-detalle.component.scss',
})
export class CompraDetalleComponent implements OnInit {
  private readonly compraService = inject(CompraService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly formularioDetalle = viewChild(
    CompraDetalleFormularioComponent,
  );

  readonly compraId = input.required<number>();

  readonly cerrar = output<void>();
  readonly compraActualizada = output<string>();

  readonly compra = signal<CompraDetalle | null>(null);
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');

  readonly mostrarFormulario = signal(false);

  readonly detalleSeleccionado =
    signal<DetalleCompra | null>(null);

  readonly detalleParaEliminar =
  signal<DetalleCompra | null>(null);

readonly isDeleting = signal(false);
readonly errorEliminacion = signal('');
readonly mostrarConfirmacionCompra = signal(false);
readonly isConfirming = signal(false);
readonly errorConfirmacion = signal('');
readonly mostrarAnulacionCompra = signal(false);
readonly isCancelling = signal(false);
readonly errorAnulacion = signal('');

  readonly modoEdicion = computed(
    () => this.detalleSeleccionado() !== null,
  );

  readonly esBorrador = computed(
    () => this.compra()?.estado === 'Borrador',
  );

  readonly esConfirmada = computed(
    () => this.compra()?.estado === 'Confirmada',
  );

  readonly esAnulada = computed(
    () => this.compra()?.estado === 'Anulada',
  );

  readonly cantidadProductos = computed(
    () => this.compra()?.detalles.length ?? 0,
  );

  readonly totalCompra = computed(
    () => this.compra()?.total ?? 0,
  );

readonly puedeGestionarDetalles = computed(
  () =>
    this.esBorrador() &&
    !this.isLoading() &&
    !this.errorMessage() &&
    !this.mostrarFormulario() &&
    !this.detalleParaEliminar() &&
    !this.isDeleting() &&
    !this.mostrarConfirmacionCompra() &&
    !this.isConfirming() &&
    !this.mostrarAnulacionCompra() &&
    !this.isCancelling(),
);
readonly puedeConfirmarCompra = computed(
  () =>
    this.puedeGestionarDetalles() &&
    this.cantidadProductos() > 0,
);
readonly puedeAnularCompra = computed(
  () => this.puedeGestionarDetalles(),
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
    this.cargarCompra();
  }

  cargarCompra(): void {
    if (
      this.isLoading() ||
      this.mostrarFormulario()
    ) {
      return;
    }

    this.errorMessage.set('');
    this.compra.set(null);

    const id = this.compraId();

    if (!Number.isSafeInteger(id) || id <= 0) {
      this.errorMessage.set(
        'El ID de la compra no es válido.',
      );

      return;
    }

    this.isLoading.set(true);

    this.compraService
      .getCompraPorId(id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: compra => {
          this.compra.set(compra);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(
            this.obtenerMensajeError(error),
          );
        },
      });
  }

  abrirFormularioAgregar(): void {
    if (!this.puedeGestionarDetalles()) {
      return;
    }

    this.successMessage.set('');
    this.detalleSeleccionado.set(null);
    this.mostrarFormulario.set(true);

    this.enfocarVista();
  }

  abrirFormularioEditar(
    detalle: DetalleCompra,
  ): void {
    if (!this.puedeGestionarDetalles()) {
      return;
    }

    if (
      !Number.isSafeInteger(detalle.id) ||
      detalle.id <= 0
    ) {
      return;
    }

    const detalleExistente =
      this.compra()?.detalles.find(
        producto => producto.id === detalle.id,
      );

    if (!detalleExistente) {
      return;
    }

    this.successMessage.set('');

    this.detalleSeleccionado.set(
      detalleExistente,
    );

    this.mostrarFormulario.set(true);

    this.enfocarVista();
  }

  cerrarFormulario(): void {
    if (!this.mostrarFormulario()) {
      return;
    }

    if (this.formularioDetalle()?.isSaving()) {
      return;
    }

    this.mostrarFormulario.set(false);
    this.detalleSeleccionado.set(null);

    this.enfocarVista();
  }

  onDetalleGuardado(mensaje: string): void {
    if (!this.mostrarFormulario()) {
      return;
    }

    this.mostrarFormulario.set(false);
    this.detalleSeleccionado.set(null);

    this.successMessage.set(mensaje);

    this.compraActualizada.emit(mensaje);

    this.cargarCompra();
    this.enfocarVista();
  }
solicitarEliminarDetalle(detalle: DetalleCompra): void {
  if (!this.puedeGestionarDetalles()) {
    return;
  }

  if (
    !Number.isSafeInteger(detalle.id) ||
    detalle.id <= 0
  ) {
    return;
  }

  const detalleExistente = this.compra()?.detalles.find(
    producto => producto.id === detalle.id,
  );

  if (!detalleExistente) {
    return;
  }

  this.successMessage.set('');
  this.errorEliminacion.set('');
  this.detalleParaEliminar.set(detalleExistente);

  this.enfocarVista();
}
cancelarEliminacion(): void {
  if (this.isDeleting()) {
    return;
  }

  this.detalleParaEliminar.set(null);
  this.errorEliminacion.set('');
  this.enfocarVista();
}
confirmarEliminacion(): void {
  const compra = this.compra();
  const detalle = this.detalleParaEliminar();

  if (
    !compra ||
    !detalle ||
    !this.esBorrador() ||
    this.isDeleting() ||
    this.isLoading() ||
    this.mostrarFormulario()
  ) {
    return;
  }

  if (!compra.detalles.some(
    producto => producto.id === detalle.id,
  )) {
    return;
  }

  this.isDeleting.set(true);
  this.errorEliminacion.set('');

  this.compraService
    .eliminarDetalle(compra.id, detalle.id)
    .pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.isDeleting.set(false)),
    )
    .subscribe({
      next: respuesta => {
        this.detalleParaEliminar.set(null);

        this.successMessage.set(respuesta.mensaje);
        this.compraActualizada.emit(respuesta.mensaje);

        this.cargarCompra();
        this.enfocarVista();
      },
      error: (error: HttpErrorResponse) => {
        this.errorEliminacion.set(
          this.obtenerMensajeError(error),
        );
      },
    });
}
solicitarConfirmacionCompra(): void {
  if (!this.puedeConfirmarCompra()) {
    return;
  }

  this.successMessage.set('');
  this.errorConfirmacion.set('');
  this.mostrarConfirmacionCompra.set(true);

  this.enfocarVista();
}

cancelarConfirmacionCompra(): void {
  if (
    !this.mostrarConfirmacionCompra() ||
    this.isConfirming()
  ) {
    return;
  }

  this.mostrarConfirmacionCompra.set(false);
  this.errorConfirmacion.set('');

  this.enfocarVista();
}

confirmarCompra(): void {
  const compra = this.compra();

  if (
    !compra ||
    !this.mostrarConfirmacionCompra() ||
    !this.esBorrador() ||
    this.cantidadProductos() === 0 ||
    this.isConfirming() ||
    this.isLoading() ||
    this.isDeleting() ||
    this.detalleParaEliminar() ||
    this.mostrarFormulario()
  ) {
    return;
  }

  this.isConfirming.set(true);
  this.errorConfirmacion.set('');

  this.compraService
    .confirmarCompra(compra.id)
    .pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.isConfirming.set(false)),
    )
    .subscribe({
      next: respuesta => {
        this.mostrarConfirmacionCompra.set(false);

        this.successMessage.set(respuesta.mensaje);
        this.compraActualizada.emit(respuesta.mensaje);

        this.cargarCompra();
        this.enfocarVista();
      },
      error: (error: HttpErrorResponse) => {
        this.errorConfirmacion.set(
          this.obtenerMensajeError(error),
        );
      },
    });
}
solicitarAnulacionCompra(): void {
  if (!this.puedeAnularCompra()) {
    return;
  }

  this.successMessage.set('');
  this.errorAnulacion.set('');
  this.mostrarAnulacionCompra.set(true);

  this.enfocarVista();
}

cancelarAnulacionCompra(): void {
  if (
    !this.mostrarAnulacionCompra() ||
    this.isCancelling()
  ) {
    return;
  }

  this.mostrarAnulacionCompra.set(false);
  this.errorAnulacion.set('');

  this.enfocarVista();
}

anularCompra(): void {
  const compra = this.compra();

  if (
    !compra ||
    !this.mostrarAnulacionCompra() ||
    !this.esBorrador() ||
    this.isCancelling() ||
    this.isLoading() ||
    this.errorMessage() ||
    this.isDeleting() ||
    this.isConfirming() ||
    this.detalleParaEliminar() ||
    this.mostrarFormulario() ||
    this.mostrarConfirmacionCompra()
  ) {
    return;
  }

  this.isCancelling.set(true);
  this.errorAnulacion.set('');

  this.compraService
    .anularCompra(compra.id)
    .pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.isCancelling.set(false)),
    )
    .subscribe({
      next: respuesta => {
        this.mostrarAnulacionCompra.set(false);

        this.successMessage.set(respuesta.mensaje);
        this.compraActualizada.emit(respuesta.mensaje);

        this.cargarCompra();
        this.enfocarVista();
      },
      error: (error: HttpErrorResponse) => {
        this.errorAnulacion.set(
          this.obtenerMensajeError(error),
        );
      },
    });
}

  cerrarMensajeExito(): void {
    this.successMessage.set('');
  }

cerrarDetalle(): void {
  if (
    this.isDeleting() ||
    this.isConfirming() ||
    this.isCancelling()
  ) {
    return;
  }

  if (this.mostrarAnulacionCompra()) {
    this.cancelarAnulacionCompra();
    return;
  }

  if (this.mostrarConfirmacionCompra()) {
    this.cancelarConfirmacionCompra();
    return;
  }

  if (this.detalleParaEliminar()) {
    this.cancelarEliminacion();
    return;
  }

  if (this.mostrarFormulario()) {
    this.cerrarFormulario();
    return;
  }

  this.cerrar.emit();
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

    const fechaCompra = new Date(fechaNormalizada);

    if (Number.isNaN(fechaCompra.getTime())) {
      return 'Sin información';
    }

    return this.formatoFecha.format(fechaCompra);
  }

  obtenerClaseEstado(estado: EstadoCompra): string {
    switch (estado) {
      case 'Borrador':
        return 'status-draft';

      case 'Confirmada':
        return 'status-confirmed';

      case 'Anulada':
        return 'status-cancelled';

      default:
        return 'status-unknown';
    }
  }

  private enfocarVista(): void {
    afterNextRender(
      () => {
        const selector = this.mostrarFormulario()
          ? '#compra-detalle-formulario-titulo'
          : '#compra-detalle-titulo';

        const titulo =
          this.elementRef.nativeElement
            .querySelector<HTMLElement>(selector);

        titulo?.focus();
      },
      {
        injector: this.injector,
      },
    );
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
          : 'La solicitud no es válida.';

      case 401:
        return 'Tu sesión ha expirado.';

      case 403:
        return 'No tenés permisos para consultar esta compra.';

      case 404:
        return 'La compra solicitada no existe.';

      case 409:
        return typeof error.error === 'string' &&
          error.error.trim()
          ? error.error
          : 'No se pudo consultar la compra debido a un conflicto.';

      case 429:
        return 'Demasiadas solicitudes. Intentá nuevamente más tarde.';

      case 500:
        return 'Ocurrió un error interno en el servidor.';

      default:
        return 'No se pudo cargar el detalle de la compra.';
    }
  }
}