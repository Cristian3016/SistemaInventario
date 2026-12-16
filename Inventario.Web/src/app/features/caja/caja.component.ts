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
import {Observable,catchError,finalize,forkJoin,of,switchMap,throwError,}
from 'rxjs';

import { CajaService } from '../../core/services/caja.service';
import { AuthService } from '../../core/services/auth.service';
import { Permisos } from '../../core/constants/permisos.constants';
import {CajaDetalleComponent,} from './caja-detalle/caja-detalle.component';
import {CajaMovimientoComponent,} from './caja-movimiento/caja-movimiento.component';
import {TipoMovimientoCaja,RegistrarMovimientoCajaResponse,} from '../../models/movimiento-caja.model';
import {Overlay,BlockScrollStrategy,} from '@angular/cdk/overlay';
import {CajaAperturaComponent,} from './caja-apertura/caja-apertura.component';
import {Caja,EstadoCaja,ResumenCaja,AbrirCajaResponse,} from '../../models/caja.model';
import {CajaCierreComponent,} from './caja-cierre/caja-cierre.component';
import {CerrarCajaResponse,} from '../../models/caja.model';

type FiltroEstado = 'todos' | EstadoCaja;

@Component({
  selector: 'app-caja',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    CajaAperturaComponent,
    CajaDetalleComponent,
    CajaMovimientoComponent,
    CajaCierreComponent,
  ],
  templateUrl: './caja.component.html',
  styleUrl: './caja.component.scss',
})
export class CajaComponent implements OnInit {
  private readonly cajaService = inject(CajaService);
  private readonly authService = inject(AuthService);
  private readonly overlay = inject(Overlay);
  private readonly scrollStrategy: BlockScrollStrategy =
  this.overlay.scrollStrategies.block();
  private readonly destroyRef = inject(DestroyRef);

  readonly cajas = signal<Caja[]>([]);
  readonly cajaAbierta = signal<Caja | null>(null);
  readonly resumenCaja = signal<ResumenCaja | null>(null);

  readonly isLoading = signal(false);
  readonly errorCarga = signal(false);
  readonly errorMessage = signal('');
  readonly successMessage = signal('');
  readonly mostrarCierre = signal(false);

readonly montoEsperadoCierre = computed(
  () => this.resumenCaja()?.montoEsperado ?? null,
);

readonly puedeCerrarCaja = computed(() => {
  const caja = this.cajaAbierta();
  const resumen = this.resumenCaja();
  const montoEsperado = this.montoEsperadoCierre();

  return (
    this.puedeGestionarCaja() &&
    !this.isLoading() &&
    !this.errorCarga() &&
    !this.modalAbierto() &&
    caja !== null &&
    resumen !== null &&
    Number.isSafeInteger(caja.id) &&
    caja.id > 0 &&
    caja.estado === 'Abierta' &&
    resumen.estado === 'Abierta' &&
    resumen.cajaId === caja.id &&
    montoEsperado !== null &&
    Number.isFinite(montoEsperado) &&
    montoEsperado >= 0 &&
    Number.isSafeInteger(
      Math.round(montoEsperado * 100),
    )
  );
});

  readonly busqueda = signal('');
  readonly filtroEstado = signal<FiltroEstado>('todos');

  readonly puedeGestionarCaja = computed(() =>
    this.authService.hasPermission(Permisos.CajaGestionar),
  );

  readonly hayCajaAbierta = computed(
    () => this.cajaAbierta() !== null,
  );

  readonly totalCajas = computed(
    () => this.cajas().length,
  );

  readonly cajasAbiertas = computed(
    () => this.cajas().filter(
      caja => caja.estado === 'Abierta',
    ).length,
  );

  readonly cajasCerradas = computed(
    () => this.cajas().filter(
      caja => caja.estado === 'Cerrada',
    ).length,
  );

  readonly montoInicial = computed(
    () => this.resumenCaja()?.montoInicial ?? 0,
  );

  readonly efectivoDisponible = computed(
    () => this.resumenCaja()?.efectivoDisponible ?? 0,
  );

  readonly totalCobros = computed(
    () => this.resumenCaja()?.totalCobros ?? 0,
  );

  readonly cobrosEfectivo = computed(
    () => this.resumenCaja()?.cobrosEfectivo ?? 0,
  );

  readonly cobrosElectronicos = computed(
    () => this.resumenCaja()?.cobrosElectronicos ?? 0,
  );

  readonly totalIngresos = computed(
    () => this.resumenCaja()?.totalIngresos ?? 0,
  );

  readonly totalEgresos = computed(
    () => this.resumenCaja()?.totalEgresos ?? 0,
  );

  readonly cobrosPorMetodo = computed(
    () => this.resumenCaja()?.cobrosPorMetodo ?? [],
  );
  abrirFormularioMovimiento(tipo: TipoMovimientoCaja): void {
  if (!this.puedeRegistrarMovimiento()) {
    return;
  }

  if (
    tipo !== TipoMovimientoCaja.Ingreso &&
    tipo !== TipoMovimientoCaja.Egreso
  ) {
    return;
  }

  if (
    tipo === TipoMovimientoCaja.Egreso &&
    !this.puedeRegistrarEgreso()
  ) {
    return;
  }

  this.errorMessage.set('');
  this.successMessage.set('');

  this.tipoMovimientoSeleccionado.set(tipo);
  this.scrollStrategy.enable();
  this.mostrarMovimiento.set(true);
}

cerrarFormularioMovimiento(): void {
  if (!this.mostrarMovimiento()) {
    return;
  }

  this.mostrarMovimiento.set(false);
  this.tipoMovimientoSeleccionado.set(null);
  this.scrollStrategy.disable();
}

onMovimientoRegistrado(
  respuesta: RegistrarMovimientoCajaResponse,
): void {
  this.cerrarFormularioMovimiento();
  this.successMessage.set(respuesta.mensaje);
  this.cargarCajas();
}

  readonly cajasFiltradas = computed(() => {
    const busqueda = this.busqueda().trim().toLowerCase();
    const estado = this.filtroEstado();

    return this.cajas().filter(caja => {
      const coincideBusqueda =
        !busqueda ||
        caja.id.toString().includes(busqueda) ||
        (caja.observaciones ?? '')
          .toLowerCase()
          .includes(busqueda);

      const coincideEstado =
        estado === 'todos' ||
        caja.estado === estado;

      return coincideBusqueda && coincideEstado;
    });
  });

  readonly hayFiltrosActivos = computed(
    () =>
      this.busqueda().trim() !== '' ||
      this.filtroEstado() !== 'todos',
  );
  readonly mostrarApertura = signal(false);
  readonly mostrarDetalle = signal(false);
readonly cajaSeleccionada = signal<Caja | null>(null);
readonly mostrarMovimiento = signal(false);

readonly tipoMovimientoSeleccionado =
  signal<TipoMovimientoCaja | null>(null);

readonly tiposMovimiento = TipoMovimientoCaja;

readonly puedeRegistrarMovimiento = computed(() => {
  const caja = this.cajaAbierta();
  const resumen = this.resumenCaja();

  return (
    this.puedeGestionarCaja() &&
    !this.isLoading() &&
    !this.errorCarga() &&
    !this.modalAbierto() &&
    caja !== null &&
    resumen !== null &&
    caja.estado === 'Abierta' &&
    resumen.estado === 'Abierta' &&
    resumen.cajaId === caja.id &&
    resumen.efectivoDisponible !== null &&
    Number.isFinite(resumen.efectivoDisponible) &&
    resumen.efectivoDisponible >= 0
  );
});

readonly puedeRegistrarEgreso = computed(
  () =>
    this.puedeRegistrarMovimiento() &&
    this.efectivoDisponible() > 0,
);

readonly modalAbierto = computed(
  () =>
    this.mostrarApertura() ||
    this.mostrarDetalle() ||
    this.mostrarMovimiento() ||
    this.mostrarCierre(),
);
readonly puedeAbrirCaja = computed(
  () =>
    this.puedeGestionarCaja() &&
    !this.hayCajaAbierta() &&
    !this.isLoading() &&
    !this.errorCarga() &&
    !this.modalAbierto(),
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
  constructor() {
  this.destroyRef.onDestroy(() => {
    this.scrollStrategy.disable();
  });
}

  ngOnInit(): void {
    this.cargarCajas();
  }

  cargarCajas(): void {
    if (
      this.isLoading() ||
      !this.puedeGestionarCaja()
    ) {
      return;
    }

    this.isLoading.set(true);
    this.errorCarga.set(false);
    this.errorMessage.set('');

    forkJoin({
      cajas: this.cajaService.getCajas(),
      cajaAbierta: this.obtenerCajaAbierta(),
    })
      .pipe(
        switchMap(resultado => {
          const cajaAbierta = resultado.cajaAbierta;

          return forkJoin({
            cajas: of(resultado.cajas),
            cajaAbierta: of(cajaAbierta),
            resumen: cajaAbierta
              ? this.cajaService.getResumenCaja(cajaAbierta.id)
              : of(null),
          });
        }),
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: resultado => {
          this.cajas.set(resultado.cajas);
          this.cajaAbierta.set(resultado.cajaAbierta);
          this.resumenCaja.set(resultado.resumen);
        },
        error: (error: HttpErrorResponse) => {
          this.cajas.set([]);
          this.cajaAbierta.set(null);
          this.resumenCaja.set(null);
          this.errorCarga.set(true);
          this.errorMessage.set(
            this.obtenerMensajeError(error),
          );
        },
      });
  }
  abrirFormularioApertura(): void {
  if (!this.puedeAbrirCaja()) {
    return;
  }

  this.errorMessage.set('');
  this.successMessage.set('');

  this.scrollStrategy.enable();
  this.mostrarApertura.set(true);
}

cerrarFormularioApertura(): void {
  if (!this.mostrarApertura()) {
    return;
  }

  this.mostrarApertura.set(false);
  this.scrollStrategy.disable();
}
abrirFormularioCierre(): void {
  if (!this.puedeCerrarCaja()) {
    return;
  }

  this.errorMessage.set('');
  this.successMessage.set('');

  this.scrollStrategy.enable();
  this.mostrarCierre.set(true);
}

cerrarFormularioCierre(): void {
  if (!this.mostrarCierre()) {
    return;
  }

  this.mostrarCierre.set(false);
  this.scrollStrategy.disable();
}

onCajaCerrada(respuesta: CerrarCajaResponse): void {
  this.cerrarFormularioCierre();
  this.limpiarFiltros();

  this.successMessage.set(
    `${respuesta.mensaje} Resultado: ${respuesta.resultadoArqueo}. Diferencia: ${this.formatearMoneda(respuesta.diferencia)}.`,
  );

  this.cargarCajas();
}
abrirDetalle(caja: Caja): void {
  if (
    this.isLoading() ||
    this.errorCarga() ||
    this.modalAbierto() ||
    !this.puedeGestionarCaja()
  ) {
    return;
  }

  if (
    !Number.isSafeInteger(caja.id) ||
    caja.id <= 0
  ) {
    return;
  }

  this.cajaSeleccionada.set(caja);
  this.scrollStrategy.enable();
  this.mostrarDetalle.set(true);
}

cerrarDetalle(): void {
  if (!this.mostrarDetalle()) {
    return;
  }

  this.mostrarDetalle.set(false);
  this.cajaSeleccionada.set(null);
  this.scrollStrategy.disable();
}

onCajaAbierta(respuesta: AbrirCajaResponse): void {
  this.cerrarFormularioApertura();
  this.limpiarFiltros();
  this.successMessage.set(respuesta.mensaje);
  this.cargarCajas();
}

actualizarListado(): void {
  if (
    this.isLoading() ||
    this.modalAbierto() ||
    !this.puedeGestionarCaja()
  ) {
    return;
  }

  this.successMessage.set('');
  this.cargarCajas();
}

  actualizarBusqueda(valor: string): void {
    this.busqueda.set(valor);
  }

  cambiarFiltroEstado(estado: FiltroEstado): void {
    this.filtroEstado.set(estado);
  }

  limpiarFiltros(): void {
    this.busqueda.set('');
    this.filtroEstado.set('todos');
  }

  cerrarMensajeError(): void {
    this.errorMessage.set('');
  }

  cerrarMensajeExito(): void {
    this.successMessage.set('');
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

  obtenerResultadoArqueo(caja: Caja): string {
    if (
      caja.estado !== 'Cerrada' ||
      caja.diferencia === null
    ) {
      return 'Pendiente';
    }

    if (caja.diferencia > 0) {
      return 'Sobrante';
    }

    if (caja.diferencia < 0) {
      return 'Faltante';
    }

    return 'Caja cuadrada';
  }

  private obtenerCajaAbierta(): Observable<Caja | null> {
    return this.cajaService
      .getCajaAbierta()
      .pipe(
        catchError((error: HttpErrorResponse) => {
          if (error.status === 404) {
            return of(null);
          }

          return throwError(() => error);
        }),
      );
  }

  private obtenerMensajeError(
    error: HttpErrorResponse,
  ): string {
    const mensajeServidor =
      typeof error.error === 'string'
        ? error.error.trim()
        : typeof error.error?.mensaje === 'string'
          ? error.error.mensaje.trim()
          : '';

    switch (error.status) {
      case 0:
        return 'No se pudo establecer conexión con el servidor.';

      case 400:
        return mensajeServidor ||
          'Los datos enviados no son válidos.';

      case 401:
        return 'Tu sesión ha expirado.';

      case 403:
        return 'No tenés permisos para gestionar caja.';

      case 404:
        return 'No se encontró la información de caja solicitada.';

      case 409:
        return mensajeServidor ||
          'No se pudo completar la operación debido a un conflicto.';

      case 429:
        return 'Demasiadas solicitudes. Intentá nuevamente más tarde.';

      case 500:
        return 'Ocurrió un error interno en el servidor.';

      default:
        return 'No se pudo cargar la información de caja.';
    }
  }
}