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
import { A11yModule } from '@angular/cdk/a11y';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, forkJoin } from 'rxjs';

import { CajaService } from '../../../core/services/caja.service';
import { MovimientoCajaService } from '../../../core/services/movimiento-caja.service';
import { AuthService } from '../../../core/services/auth.service';
import { Permisos } from '../../../core/constants/permisos.constants';

import {
  Caja,
  ResumenCaja,
} from '../../../models/caja.model';

import {
  MovimientoCaja,
  TipoMovimientoCaja,
} from '../../../models/movimiento-caja.model';

type FiltroMovimiento = 'todos' | TipoMovimientoCaja;

@Component({
  selector: 'app-caja-detalle',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    A11yModule,
  ],
  templateUrl: './caja-detalle.component.html',
  styleUrl: './caja-detalle.component.scss',
  host: {
    '(document:keydown.escape)': 'cerrarDetalle()',
  },
})
export class CajaDetalleComponent implements OnInit {
  private readonly cajaService = inject(CajaService);
  private readonly movimientoService = inject(MovimientoCajaService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly cajaId = input.required<number>();
  readonly cerrar = output<void>();

  readonly caja = signal<Caja | null>(null);
  readonly resumen = signal<ResumenCaja | null>(null);
  readonly movimientos = signal<MovimientoCaja[]>([]);

  readonly isLoading = signal(false);
  readonly errorCarga = signal(false);
  readonly errorMessage = signal('');

  readonly busqueda = signal('');
  readonly filtroMovimiento = signal<FiltroMovimiento>('todos');

  readonly tiposMovimiento = TipoMovimientoCaja;

  readonly puedeGestionarCaja = computed(() =>
    this.authService.hasPermission(Permisos.CajaGestionar),
  );

  readonly esAbierta = computed(
    () => this.caja()?.estado === 'Abierta',
  );

  readonly esCerrada = computed(
    () => this.caja()?.estado === 'Cerrada',
  );

  readonly cobrosPorMetodo = computed(
    () => this.resumen()?.cobrosPorMetodo ?? [],
  );

  readonly totalMovimientos = computed(
    () => this.movimientos().length,
  );

  readonly cantidadIngresos = computed(
    () => this.movimientos().filter(
      movimiento => movimiento.tipo === TipoMovimientoCaja.Ingreso,
    ).length,
  );

  readonly cantidadEgresos = computed(
    () => this.movimientos().filter(
      movimiento => movimiento.tipo === TipoMovimientoCaja.Egreso,
    ).length,
  );

  readonly resultadoArqueo = computed(() => {
    const resumen = this.resumen();

    if (
      !resumen ||
      resumen.estado !== 'Cerrada' ||
      resumen.diferencia === null
    ) {
      return 'Pendiente';
    }

    if (resumen.diferencia > 0) {
      return 'Sobrante';
    }

    if (resumen.diferencia < 0) {
      return 'Faltante';
    }

    return 'Caja cuadrada';
  });

  readonly movimientosFiltrados = computed(() => {
    const busqueda = this.busqueda().trim().toLowerCase();
    const tipo = this.filtroMovimiento();

    return this.movimientos().filter(movimiento => {
      const coincideTipo =
        tipo === 'todos' ||
        movimiento.tipo === tipo;

      const coincideBusqueda =
        !busqueda ||
        movimiento.id.toString().includes(busqueda) ||
        movimiento.concepto.toLowerCase().includes(busqueda) ||
        (movimiento.observacion ?? '')
          .toLowerCase()
          .includes(busqueda);

      return coincideTipo && coincideBusqueda;
    });
  });

  readonly hayFiltrosActivos = computed(
    () =>
      this.busqueda().trim() !== '' ||
      this.filtroMovimiento() !== 'todos',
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

  ngOnInit(): void {
    this.cargarDetalle();
  }

  cargarDetalle(): void {
    if (
      this.isLoading() ||
      !this.puedeGestionarCaja()
    ) {
      return;
    }

    const id = this.cajaId();

    if (!Number.isSafeInteger(id) || id <= 0) {
      this.limpiarDatos();
      this.errorCarga.set(true);
      this.errorMessage.set('El ID de la caja no es válido.');
      return;
    }

    this.isLoading.set(true);
    this.errorCarga.set(false);
    this.errorMessage.set('');

    forkJoin({
      caja: this.cajaService.getCajaPorId(id),
      resumen: this.cajaService.getResumenCaja(id),
      movimientos: this.movimientoService.getMovimientosCaja(id),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: resultado => {
          this.caja.set(resultado.caja);
          this.resumen.set(resultado.resumen);
          this.movimientos.set(resultado.movimientos);
        },
        error: (error: HttpErrorResponse) => {
          this.limpiarDatos();
          this.errorCarga.set(true);
          this.errorMessage.set(
            this.obtenerMensajeError(error),
          );
        },
      });
  }

  actualizarBusqueda(valor: string): void {
    this.busqueda.set(valor);
  }

  cambiarFiltroMovimiento(tipo: FiltroMovimiento): void {
    this.filtroMovimiento.set(tipo);
  }

  limpiarFiltros(): void {
    this.busqueda.set('');
    this.filtroMovimiento.set('todos');
  }

  cerrarDetalle(): void {
    this.cerrar.emit();
  }

  cerrarMensajeError(): void {
    this.errorMessage.set('');
  }

  formatearMoneda(valor: number | null): string {
    if (
      valor === null ||
      !Number.isFinite(valor)
    ) {
      return '—';
    }

    return this.formatoMoneda.format(valor);
  }

  formatearFecha(fecha: string | null): string {
    if (!fecha) {
      return 'Sin información';
    }

    const fechaNormalizada =
      /(?:Z|[+-]\d{2}:\d{2})$/i.test(fecha)
        ? fecha
        : `${fecha}Z`;

    const fechaCaja = new Date(fechaNormalizada);

    if (Number.isNaN(fechaCaja.getTime())) {
      return 'Sin información';
    }

    return this.formatoFecha.format(fechaCaja);
  }

  private limpiarDatos(): void {
    this.caja.set(null);
    this.resumen.set(null);
    this.movimientos.set([]);
  }

  private obtenerMensajeError(
    error: HttpErrorResponse,
  ): string {
    const mensaje =
      typeof error.error === 'string'
        ? error.error.trim()
        : typeof error.error?.mensaje === 'string'
          ? error.error.mensaje.trim()
          : '';

    switch (error.status) {
      case 0:
        return 'No se pudo establecer conexión con el servidor.';

      case 400:
        return mensaje ||
          'Los datos enviados no son válidos.';

      case 401:
        return 'Tu sesión ha expirado.';

      case 403:
        return 'No tenés permisos para consultar caja.';

      case 404:
        return 'Caja no encontrada.';

      case 409:
        return mensaje ||
          'No se pudo completar la operación debido a un conflicto.';

      case 429:
        return 'Demasiadas solicitudes. Intentá nuevamente más tarde.';

      case 500:
        return 'Ocurrió un error interno en el servidor.';

      default:
        return 'No se pudo cargar el detalle de caja.';
    }
  }
}