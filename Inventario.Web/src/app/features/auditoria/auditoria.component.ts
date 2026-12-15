import { CommonModule } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  computed,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';

import { Permisos } from '../../core/constants/permisos.constants';
import { AuthService } from '../../core/services/auth.service';
import { AuditoriaService } from '../../core/services/auditoria.service';
import { AuditoriaDetalleComponent } from './auditoria-detalle/auditoria-detalle.component';
import {
  Auditoria,
  AuditoriaFiltros,
  AuditoriaRespuesta,
} from '../../models/auditoria.model';

interface FiltrosFormulario {
  usuarioId: number | null;
  accion: string;
  entidad: string;
  entidadId: string;
  desde: string;
  hasta: string;
}

@Component({
  selector: 'app-auditoria',
  standalone: true,
  templateUrl: 'auditoria.component.html',
  styleUrl: 'auditoria.component.scss',
  imports: [
  CommonModule,
  FormsModule,
  AuditoriaDetalleComponent,
],
})
export class AuditoriaComponent implements OnInit {
  private readonly auditoriaService = inject(AuditoriaService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly filtrosAplicados = signal<AuditoriaFiltros>({});

  readonly respuesta = signal<AuditoriaRespuesta | null>(null);
  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly errorFiltros = signal<string | null>(null);
  readonly auditoriaSeleccionada = signal<Auditoria | null>(null);

  readonly paginaActual = signal(1);
  readonly tamanoPagina = signal(20);

  readonly tamanosPagina = [10, 20, 50, 100];

  filtros: FiltrosFormulario = this.crearFiltrosVacios();

  readonly puedeAcceder = computed(() =>
    this.authService.hasPermission(Permisos.AuditoriaVer),
  );

  readonly registros = computed<Auditoria[]>(
    () => this.respuesta()?.registros ?? [],
  );

  readonly totalRegistros = computed(
    () => this.respuesta()?.totalRegistros ?? 0,
  );

  readonly totalPaginas = computed(
    () => this.respuesta()?.totalPaginas ?? 0,
  );

  readonly tienePaginaAnterior = computed(
    () => this.respuesta()?.tienePaginaAnterior ?? false,
  );

  readonly tienePaginaSiguiente = computed(
    () => this.respuesta()?.tienePaginaSiguiente ?? false,
  );

readonly primerRegistro = computed(() => {
  const respuesta = this.respuesta();

  if (!respuesta || respuesta.registros.length === 0) {
    return 0;
  }

  return (respuesta.pagina - 1) * respuesta.tamanoPagina + 1;
});
  readonly ultimoRegistro = computed(() => {
    if (this.registros().length === 0) {
      return 0;
    }

    return (
      this.primerRegistro() + this.registros().length - 1
    );
  });

  readonly tieneFiltrosAplicados = computed(
    () => Object.keys(this.filtrosAplicados()).length > 0,
  );

  ngOnInit(): void {
    this.cargarAuditorias();
  }

  private crearFiltrosVacios(): FiltrosFormulario {
    return {
      usuarioId: null,
      accion: '',
      entidad: '',
      entidadId: '',
      desde: '',
      hasta: '',
    };
  }

cargarAuditorias(): void {
  if (!this.puedeAcceder() || this.isLoading()) {
    return;
  }

  this.isLoading.set(true);
  this.errorMessage.set(null);

  this.auditoriaService
    .getAuditorias({
      ...this.filtrosAplicados(),
      pagina: this.paginaActual(),
      tamanoPagina: this.tamanoPagina(),
    })
    .pipe(takeUntilDestroyed(this.destroyRef))
    .subscribe({
      next: respuesta => {
        this.respuesta.set(respuesta);
        this.paginaActual.set(respuesta.pagina);
        this.tamanoPagina.set(respuesta.tamanoPagina);
        this.isLoading.set(false);

        if (
          respuesta.totalPaginas > 0 &&
          respuesta.pagina > respuesta.totalPaginas
        ) {
          this.paginaActual.set(respuesta.totalPaginas);
          this.cargarAuditorias();
        }
      },
      error: (error: unknown) => {
        this.respuesta.set(null);
        this.errorMessage.set(this.obtenerMensajeError(error));
        this.isLoading.set(false);
      },
    });
}

  aplicarFiltros(): void {
    if (!this.puedeAcceder() || this.isLoading()) {
      return;
    }

    this.errorFiltros.set(null);

    const usuarioId = this.filtros.usuarioId;
    const accion = this.filtros.accion.trim();
    const entidad = this.filtros.entidad.trim();
    const entidadId = this.filtros.entidadId.trim();

    if (
      usuarioId !== null &&
      (!Number.isInteger(usuarioId) || usuarioId <= 0)
    ) {
      this.errorFiltros.set(
        'El ID del usuario debe ser un número entero mayor que cero.',
      );
      return;
    }

    if (
      accion.length > 100 ||
      entidad.length > 100 ||
      entidadId.length > 100
    ) {
      this.errorFiltros.set(
        'Los filtros de texto no pueden superar los 100 caracteres.',
      );
      return;
    }

    const desde = this.filtros.desde
      ? this.convertirFechaLocal(this.filtros.desde)
      : null;

    const hasta = this.filtros.hasta
      ? this.convertirFechaLocal(this.filtros.hasta, true)
      : null;

    if (
      (this.filtros.desde && !desde) ||
      (this.filtros.hasta && !hasta)
    ) {
      this.errorFiltros.set('Las fechas ingresadas no son válidas.');
      return;
    }

    if (
      desde &&
      hasta &&
      desde.getTime() >= hasta.getTime()
    ) {
      this.errorFiltros.set(
        'La fecha desde no puede ser posterior a la fecha hasta.',
      );
      return;
    }

    const filtros: AuditoriaFiltros = {};

    if (usuarioId !== null) {
      filtros.usuarioId = usuarioId;
    }

    if (accion) {
      filtros.accion = accion;
    }

    if (entidad) {
      filtros.entidad = entidad;
    }

    if (entidadId) {
      filtros.entidadId = entidadId;
    }

    if (desde) {
      filtros.desde = desde.toISOString();
    }

    if (hasta) {
      filtros.hasta = hasta.toISOString();
    }

    this.filtrosAplicados.set(filtros);
    this.paginaActual.set(1);
    this.cargarAuditorias();
  }

  limpiarFiltros(): void {
    if (!this.puedeAcceder() || this.isLoading()) {
      return;
    }

    this.filtros = this.crearFiltrosVacios();
    this.filtrosAplicados.set({});
    this.errorFiltros.set(null);
    this.paginaActual.set(1);
    this.cargarAuditorias();
  }

  cambiarTamanoPagina(tamano: number): void {
    if (
      !this.puedeAcceder() ||
      this.isLoading() ||
      !this.tamanosPagina.includes(tamano) ||
      tamano === this.tamanoPagina()
    ) {
      return;
    }

    this.tamanoPagina.set(tamano);
    this.paginaActual.set(1);
    this.cargarAuditorias();
  }

  irPrimeraPagina(): void {
    this.irPagina(1);
  }

  irPaginaAnterior(): void {
    this.irPagina(this.paginaActual() - 1);
  }

  irPaginaSiguiente(): void {
    this.irPagina(this.paginaActual() + 1);
  }

  irUltimaPagina(): void {
    this.irPagina(this.totalPaginas());
  }

  irPagina(pagina: number): void {
    if (
      !this.puedeAcceder() ||
      this.isLoading() ||
      !Number.isInteger(pagina) ||
      pagina < 1 ||
      pagina > this.totalPaginas() ||
      pagina === this.paginaActual()
    ) {
      return;
    }

    this.paginaActual.set(pagina);
    this.cargarAuditorias();
  }
  abrirDetalle(registro: Auditoria): void {
  if (!this.puedeAcceder() || this.isLoading()) {
    return;
  }

  this.auditoriaSeleccionada.set(registro);
}

cerrarDetalle(): void {
  this.auditoriaSeleccionada.set(null);
}

  formatearFecha(fecha: string): string {
    const valor = new Date(fecha);

    if (Number.isNaN(valor.getTime())) {
      return 'Fecha no disponible';
    }

    return new Intl.DateTimeFormat('es-AR', {
      dateStyle: 'short',
      timeStyle: 'medium',
      hourCycle: 'h23',
    }).format(valor);
  }

  formatearAccion(accion: string): string {
    const texto = accion
      .trim()
      .replace(/_/g, ' ')
      .toLocaleLowerCase('es-AR');

    if (!texto) {
      return 'Sin acción';
    }

    return texto.charAt(0).toLocaleUpperCase('es-AR') +
      texto.slice(1);
  }

  obtenerClaseAccion(accion: string): string {
    const valor = accion.trim().toUpperCase();

    if (
      /^(CREAR|REGISTRAR|ASIGNAR|ACTIVAR|CONFIRMAR)(_|$)/.test(
        valor,
      )
    ) {
      return 'action-badge--success';
    }

    if (
      /^(ELIMINAR|DESACTIVAR|QUITAR|ANULAR|REVOCAR)(_|$)/.test(
        valor,
      )
    ) {
      return 'action-badge--danger';
    }

    if (
      /^(ACTUALIZAR|MODIFICAR|EDITAR|CAMBIAR)(_|$)/.test(valor)
    ) {
      return 'action-badge--warning';
    }

    if (
      /^(INICIAR_SESION|CERRAR_SESION|RENOVAR_TOKEN)(_|$)/.test(
        valor,
      )
    ) {
      return 'action-badge--info';
    }

    return 'action-badge--neutral';
  }

  private convertirFechaLocal(
    fecha: string,
    diaSiguiente = false,
  ): Date | null {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(fecha)) {
      return null;
    }

    const [anio, mes, dia] = fecha.split('-').map(Number);

    if (anio < 1 || anio > 9999) {
      return null;
    }

    const resultado = new Date(0);

    resultado.setFullYear(anio, mes - 1, dia);
    resultado.setHours(0, 0, 0, 0);

    if (
      resultado.getFullYear() !== anio ||
      resultado.getMonth() !== mes - 1 ||
      resultado.getDate() !== dia
    ) {
      return null;
    }

    if (diaSiguiente) {
      resultado.setDate(resultado.getDate() + 1);
    }

    if (resultado.getFullYear() > 9999) {
      return null;
    }

    return resultado;
  }

  private obtenerMensajeError(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'No se pudo cargar el historial de auditoría.';
    }

    if (error.status === 401) {
      return 'La sesión ha expirado. Iniciá sesión nuevamente.';
    }

    if (error.status === 403) {
      return 'No tenés permisos para consultar la auditoría.';
    }

    if (error.status === 400) {
      return typeof error.error === 'string' && error.error.trim()
        ? error.error
        : 'Los filtros de búsqueda no son válidos.';
    }

    if (error.status === 0) {
      return 'No se pudo establecer conexión con el servidor.';
    }

    return 'No se pudo cargar el historial de auditoría.';
  }
}