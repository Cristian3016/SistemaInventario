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
  FiltrosPeriodoReporte,
  ReporteCajasDto,
} from '../../../models/reporte.model';

type FiltroEstado = 'todos' | 'Abierta' | 'Cerrada';

@Component({
  selector: 'app-reporte-cajas',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './reporte-cajas.component.html',
  styleUrl: './reporte-cajas.component.scss',
})
export class ReporteCajasComponent implements OnInit {
  private readonly reporteService = inject(ReporteService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly desde = signal('');
  readonly hasta = signal('');
  readonly isLoading = signal(false);
  readonly errorMessage = signal('');
  readonly errorValidacion = signal('');

  readonly resultado = signal<ReporteCajasDto | null>(null);

  readonly periodoConsultado =
    signal<FiltrosPeriodoReporte | null>(null);

  readonly filtroEstado = signal<FiltroEstado>('todos');

  readonly puedeVerReportes = computed(() =>
    this.authService.hasPermission(Permisos.ReportesVer),
  );

  readonly cajas = computed(
    () => this.resultado()?.cajas ?? [],
  );

  readonly cajasFiltradas = computed(() => {
    const estado = this.filtroEstado();

    return this.cajas().filter(
      caja => estado === 'todos' || caja.estado === estado,
    );
  });

  readonly cantidadCajas = computed(
    () => this.resultado()?.cantidadCajas ?? 0,
  );

  readonly cajasAbiertas = computed(
    () => this.resultado()?.cajasAbiertas ?? 0,
  );

  readonly cajasCerradas = computed(
    () => this.resultado()?.cajasCerradas ?? 0,
  );

  readonly totalCobros = computed(
    () => this.resultado()?.totalCobros ?? 0,
  );

  readonly totalEfectivo = computed(
    () => this.resultado()?.totalEfectivo ?? 0,
  );

  readonly totalElectronico = computed(
    () => this.resultado()?.totalElectronico ?? 0,
  );

  readonly totalIngresos = computed(
    () => this.resultado()?.totalIngresos ?? 0,
  );

  readonly totalEgresos = computed(
    () => this.resultado()?.totalEgresos ?? 0,
  );

  readonly cajasCuadradas = computed(
    () => this.resultado()?.cajasCuadradas ?? 0,
  );

  readonly cajasConSobrante = computed(
    () => this.resultado()?.cajasConSobrante ?? 0,
  );

  readonly cajasConFaltante = computed(
    () => this.resultado()?.cajasConFaltante ?? 0,
  );

  readonly diferenciaTotal = computed(
    () => this.resultado()?.diferenciaTotal ?? 0,
  );

  readonly porcentajeEfectivo = computed(() =>
    this.calcularPorcentaje(
      this.totalEfectivo(),
      this.totalCobros(),
    ),
  );

  readonly porcentajeElectronico = computed(() =>
    this.calcularPorcentaje(
      this.totalElectronico(),
      this.totalCobros(),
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
    {
      maximumFractionDigits: 0,
    },
  );

  private readonly formatoPorcentaje = new Intl.NumberFormat(
    'es-AR',
    {
      minimumFractionDigits: 1,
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

  private readonly formatoFechaPeriodo = new Intl.DateTimeFormat(
    'es-AR',
    {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      timeZone: 'UTC',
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

  cambiarFiltroEstado(estado: FiltroEstado): void {
    if (
      estado !== 'todos' &&
      estado !== 'Abierta' &&
      estado !== 'Cerrada'
    ) {
      return;
    }

    this.filtroEstado.set(estado);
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
      .getReporteCajas(filtros)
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

    this.filtroEstado.set('todos');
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

  formatearMoneda(valor: number | null): string {
    return valor === null
      ? '—'
      : this.formatoMoneda.format(valor);
  }

  formatearNumero(valor: number): string {
    return this.formatoNumero.format(valor);
  }

  formatearPorcentaje(valor: number): string {
    return `${this.formatoPorcentaje.format(valor)} %`;
  }

  formatearFechaPeriodo(valor: string): string {
    const fecha = this.interpretarFecha(valor);

    return fecha
      ? this.formatoFechaPeriodo.format(fecha)
      : 'Sin información';
  }

  formatearFecha(valor: string | null): string {
    if (!valor) {
      return '—';
    }

    const normalizada =
      /(?:Z|[+-]\d{2}:\d{2})$/i.test(valor)
        ? valor
        : `${valor}Z`;

    const fecha = new Date(normalizada);

    return Number.isNaN(fecha.getTime())
      ? 'Sin información'
      : this.formatoFecha.format(fecha);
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
        return 'No se pudo generar el reporte de cajas.';
    }
  }
}