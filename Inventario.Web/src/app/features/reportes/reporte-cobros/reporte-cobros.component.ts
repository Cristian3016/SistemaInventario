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

import { ReporteService } from '../../../core/services/reporte.service';
import { AuthService } from '../../../core/services/auth.service';
import { Permisos } from '../../../core/constants/permisos.constants';
import {
  ReporteCobrosPorMetodoDto,
  FiltrosPeriodoReporte,
} from '../../../models/reporte.model';

@Component({
  selector: 'app-reporte-cobros',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './reporte-cobros.component.html',
  styleUrl: './reporte-cobros.component.scss',
})
export class ReporteCobrosComponent implements OnInit {
  private readonly reporteService = inject(ReporteService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly desde = signal('');
  readonly hasta = signal('');
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly errorValidacion = signal('');

  readonly resultado =
    signal<ReporteCobrosPorMetodoDto | null>(null);

  readonly periodoConsultado =
    signal<FiltrosPeriodoReporte | null>(null);

  readonly puedeVerReportes = computed(() =>
    this.authService.hasPermission(Permisos.ReportesVer),
  );

  readonly cantidadPagos = computed(
    () => this.resultado()?.cantidadPagos ?? 0,
  );

  readonly totalCobrado = computed(
    () => this.resultado()?.totalCobrado ?? 0,
  );

  readonly totalEfectivo = computed(
    () => this.resultado()?.totalEfectivo ?? 0,
  );

  readonly totalElectronico = computed(
    () => this.resultado()?.totalElectronico ?? 0,
  );

  readonly metodosPago = computed(
    () => this.resultado()?.metodosPago ?? [],
  );

  readonly porcentajeEfectivo = computed(
    () => this.calcularPorcentaje(
      this.totalEfectivo(),
      this.totalCobrado(),
    ),
  );

  readonly porcentajeElectronico = computed(
    () => this.calcularPorcentaje(
      this.totalElectronico(),
      this.totalCobrado(),
    ),
  );

  readonly filtrosModificados = computed(() => {
    const periodo = this.periodoConsultado();

    return periodo !== null &&
      (
        periodo.desde !== this.desde() ||
        periodo.hasta !== this.hasta()
      );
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

  private readonly formatoNumero = new Intl.NumberFormat(
    'es-AR',
  );

  private readonly formatoPorcentaje = new Intl.NumberFormat(
    'es-AR',
    {
      minimumFractionDigits: 1,
      maximumFractionDigits: 2,
    },
  );

  ngOnInit(): void {
    this.establecerPeriodoPredeterminado();
    this.consultarReporte();
  }

  actualizarDesde(valor: string): void {
    this.desde.set(valor);
    this.errorValidacion.set('');
  }

  actualizarHasta(valor: string): void {
    this.hasta.set(valor);
    this.errorValidacion.set('');
  }

  establecerPeriodoPredeterminado(): void {
    if (this.isLoading()) {
      return;
    }

    const hasta = new Date();
    const desde = new Date(hasta);

    desde.setUTCDate(desde.getUTCDate() - 29);

    this.desde.set(desde.toISOString().slice(0, 10));
    this.hasta.set(hasta.toISOString().slice(0, 10));
    this.errorValidacion.set('');
  }

  consultarReporte(): void {
    if (
      this.isLoading() ||
      !this.puedeVerReportes()
    ) {
      return;
    }

    this.errorValidacion.set('');

    const filtros = this.crearFiltros();

    if (!filtros) {
      return;
    }

    const periodo = {
      desde: this.desde(),
      hasta: this.hasta(),
    };

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.resultado.set(null);
    this.periodoConsultado.set(null);

    this.reporteService
      .getCobrosPorMetodo(filtros)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: resultado => {
          this.resultado.set(resultado);
          this.periodoConsultado.set(periodo);
        },
        error: (error: HttpErrorResponse) => {
          this.errorMessage.set(
            this.obtenerMensajeError(error),
          );
        },
      });
  }

  restablecerPeriodo(): void {
    if (this.isLoading()) {
      return;
    }

    this.establecerPeriodoPredeterminado();
    this.consultarReporte();
  }

  cerrarMensajeError(): void {
    this.errorMessage.set('');
  }

  calcularPorcentaje(valor: number, total: number): number {
    if (
      !Number.isFinite(valor) ||
      !Number.isFinite(total) ||
      total <= 0
    ) {
      return 0;
    }

    return Math.min(100, Math.max(0, valor / total * 100));
  }

  normalizarPorcentaje(valor: number): number {
    return Number.isFinite(valor)
      ? Math.min(100, Math.max(0, valor))
      : 0;
  }

  formatearMoneda(valor: number): string {
    return this.formatoMoneda.format(valor);
  }

  formatearNumero(valor: number): string {
    return this.formatoNumero.format(valor);
  }

  formatearPorcentaje(valor: number): string {
    return `${this.formatoPorcentaje.format(
      this.normalizarPorcentaje(valor),
    )} %`;
  }

  formatearFecha(valor: string): string {
    const fecha = this.interpretarFecha(valor);

    return fecha
      ? new Intl.DateTimeFormat('es-AR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric',
          timeZone: 'UTC',
        }).format(fecha)
      : 'Sin información';
  }

  private crearFiltros(): FiltrosPeriodoReporte | null {
    const desde = this.interpretarFecha(this.desde());
    const hasta = this.interpretarFecha(this.hasta());

    if (!desde || !hasta) {
      this.errorValidacion.set(
        'Ingresá una fecha inicial y una fecha final válidas.',
      );
      return null;
    }

    if (desde.getTime() > hasta.getTime()) {
      this.errorValidacion.set(
        'La fecha inicial no puede ser posterior a la fecha final.',
      );
      return null;
    }

    const dias =
      (hasta.getTime() - desde.getTime()) / 86400000 + 1;

    if (dias > 366) {
      this.errorValidacion.set(
        'El período seleccionado no puede superar los 366 días.',
      );
      return null;
    }

    hasta.setUTCDate(hasta.getUTCDate() + 1);

    if (hasta.getUTCFullYear() > 9999) {
      this.errorValidacion.set(
        'La fecha final seleccionada no es válida.',
      );
      return null;
    }

    return {
      desde: desde.toISOString(),
      hasta: hasta.toISOString(),
    };
  }

  private interpretarFecha(valor: string): Date | null {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(valor)) {
      return null;
    }

    const fecha = new Date(`${valor}T00:00:00.000Z`);

    if (
      Number.isNaN(fecha.getTime()) ||
      fecha.toISOString().slice(0, 10) !== valor ||
      fecha.getUTCFullYear() < 1
    ) {
      return null;
    }

    return fecha;
  }

  private obtenerMensajeError(error: HttpErrorResponse): string {
    switch (error.status) {
      case 0:
        return 'No se pudo establecer conexión con el servidor.';
      case 400:
        return typeof error.error === 'string' && error.error.trim()
          ? error.error
          : 'El período seleccionado no es válido.';
      case 401:
        return 'Tu sesión ha expirado.';
      case 403:
        return 'No tenés permisos para consultar reportes.';
      case 429:
        return 'Demasiadas solicitudes. Intentá nuevamente más tarde.';
      case 500:
        return 'Ocurrió un error interno en el servidor.';
      default:
        return 'No se pudo generar el reporte de cobros.';
    }
  }
}