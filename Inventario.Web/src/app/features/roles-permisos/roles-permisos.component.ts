import { Overlay } from '@angular/cdk/overlay';
import { CommonModule } from '@angular/common';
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
import { finalize, Observable } from 'rxjs';
import { Permisos } from '../../core/constants/permisos.constants';
import { AuthService } from '../../core/services/auth.service';
import { PermisoService } from '../../core/services/permiso.service';
import { RolService } from '../../core/services/rol.service';
import { RolFormularioComponent } from './rol-formulario/rol-formulario.component';
import { RolPermisosComponent } from './rol-permisos/rol-permisos.component';
import {
  EstadoRolRespuesta,
  Rol,
  RolRespuesta,
}
from '../../models/rol.model';
import { RolEstadoComponent } from './rol-estado/rol-estado.component';


type Vista = 'roles' | 'permisos';
type FiltroEstado = 'todos' | 'activos' | 'inactivos';

interface Registro extends Rol {
  codigo?: string;
}

@Component({
  selector: 'app-roles-permisos',
  standalone: true,
imports: [
  CommonModule,
  FormsModule,
  RolFormularioComponent,
  RolEstadoComponent,
  RolPermisosComponent,
],
  templateUrl: './roles-permisos.component.html',
  styleUrl: './roles-permisos.component.scss',
})
export class RolesPermisosComponent implements OnInit {
  private readonly rolService = inject(RolService);
  private readonly permisoService = inject(PermisoService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly scrollStrategy =
    inject(Overlay).scrollStrategies.block();

  readonly vistaActiva = signal<Vista>('roles');
  readonly registros = signal<Registro[]>([]);
  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  readonly busqueda = signal('');
  readonly filtroEstado = signal<FiltroEstado>('todos');

readonly mostrarFormulario = signal(false);
readonly rolSeleccionado = signal<Rol | null>(null);
readonly rolEstadoSeleccionado = signal<Rol | null>(null);
readonly rolPermisosSeleccionado = signal<Rol | null>(null);

readonly modalAbierto = computed(
  () =>
    this.mostrarFormulario() ||
    this.rolEstadoSeleccionado() !== null ||
    this.rolPermisosSeleccionado() !== null,
);

  readonly puedeConsultarRoles = computed(() =>
    this.authService.hasPermission(Permisos.RolesGestionar),
  );

  readonly puedeConsultarPermisos = computed(() =>
    this.authService.hasPermission(Permisos.PermisosGestionar),
  );

  readonly puedeAcceder = computed(
    () => this.puedeConsultarRoles() || this.puedeConsultarPermisos(),
  );

  readonly puedeModificarRoles = computed(
    () =>
      this.puedeConsultarRoles() &&
      this.authService.hasRole('Administrador'),
  );

  readonly puedeModificarPermisos = computed(
    () =>
      this.puedeConsultarPermisos() &&
      this.authService.hasRole('Administrador'),
  );
  readonly puedeVerAccionesRoles = computed(
  () =>
    this.puedeModificarRoles() ||
    this.puedeConsultarPermisos(),
);

  readonly totalRegistros = computed(
    () => this.registros().length,
  );

  readonly registrosActivos = computed(
    () => this.registros().filter((registro) => registro.activo).length,
  );

  readonly registrosInactivos = computed(
    () => this.registros().filter((registro) => !registro.activo).length,
  );

  readonly registrosFiltrados = computed(() => {
    const termino = this.busqueda().trim().toLowerCase();
    const estado = this.filtroEstado();

    return this.registros().filter((registro) => {
      const coincideEstado =
        estado === 'todos' ||
        (estado === 'activos' && registro.activo) ||
        (estado === 'inactivos' && !registro.activo);

      const coincideBusqueda =
        !termino ||
        registro.nombre.toLowerCase().includes(termino) ||
        registro.descripcion.toLowerCase().includes(termino) ||
        (registro.codigo ?? '').toLowerCase().includes(termino);

      return coincideEstado && coincideBusqueda;
    });
  });

  private readonly formatoFecha = new Intl.DateTimeFormat('es-AR', {
    dateStyle: 'short',
    timeStyle: 'short',
    hourCycle: 'h23',
    timeZone: 'America/Argentina/Cordoba',
  });

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => {
      this.scrollStrategy.disable();
    });

    if (
      !this.puedeConsultarRoles() &&
      this.puedeConsultarPermisos()
    ) {
      this.vistaActiva.set('permisos');
    }

    this.cargarDatos();
  }

  cambiarVista(vista: Vista): void {
    if (
      this.isLoading() ||
      this.modalAbierto() ||
      this.vistaActiva() === vista ||
      (vista === 'roles' && !this.puedeConsultarRoles()) ||
      (vista === 'permisos' && !this.puedeConsultarPermisos())
    ) {
      return;
    }

    this.vistaActiva.set(vista);
    this.registros.set([]);
    this.successMessage.set(null);
    this.limpiarFiltros();
    this.cargarDatos();
  }

  cargarDatos(): void {
    if (
      this.isLoading() ||
      this.modalAbierto() ||
      !this.puedeAcceder()
    ) {
      return;
    }

    const vista = this.vistaActiva();

    if (
      (vista === 'roles' && !this.puedeConsultarRoles()) ||
      (vista === 'permisos' && !this.puedeConsultarPermisos())
    ) {
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    const solicitud: Observable<Registro[]> =
      vista === 'roles'
        ? this.rolService.getRoles()
        : this.permisoService.getPermisos();

    solicitud
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: (registros) => {
          this.registros.set(registros);
        },
        error: () => {
          this.errorMessage.set(
            `No se pudieron cargar los ${vista}. Intente nuevamente.`,
          );
        },
      });
  }

  abrirNuevoRol(): void {
    if (
      this.isLoading() ||
      this.modalAbierto() ||
      this.vistaActiva() !== 'roles' ||
      !this.puedeModificarRoles()
    ) {
      return;
    }

    this.successMessage.set(null);
    this.rolSeleccionado.set(null);
    this.mostrarFormulario.set(true);
    this.scrollStrategy.enable();
  }

  abrirEditarRol(rol: Rol): void {
    if (
      this.isLoading() ||
      this.modalAbierto() ||
      this.vistaActiva() !== 'roles' ||
      !this.puedeModificarRoles() ||
      rol.id === 1 ||
      !rol.activo
    ) {
      return;
    }

    this.successMessage.set(null);
    this.rolSeleccionado.set(rol);
    this.mostrarFormulario.set(true);
    this.scrollStrategy.enable();
  }

  cerrarFormulario(): void {
    if (!this.mostrarFormulario()) {
      return;
    }

    this.mostrarFormulario.set(false);
    this.rolSeleccionado.set(null);
    this.scrollStrategy.disable();
  }

  onRolGuardado(respuesta: RolRespuesta): void {
    if (!this.mostrarFormulario()) {
      return;
    }

    this.cerrarFormulario();
    this.successMessage.set(respuesta.mensaje);
    this.cargarDatos();
  }
  abrirCambioEstadoRol(rol: Rol): void {
  if (
    this.isLoading() ||
    this.modalAbierto() ||
    this.vistaActiva() !== 'roles' ||
    !this.puedeModificarRoles() ||
    rol.id === 1
  ) {
    return;
  }

  this.successMessage.set(null);
  this.rolEstadoSeleccionado.set(rol);
  this.scrollStrategy.enable();
}

cerrarCambioEstadoRol(): void {
  if (this.rolEstadoSeleccionado() === null) {
    return;
  }

  this.rolEstadoSeleccionado.set(null);
  this.scrollStrategy.disable();
}

onEstadoRolGuardado(respuesta: EstadoRolRespuesta): void {
  if (this.rolEstadoSeleccionado() === null) {
    return;
  }

  this.cerrarCambioEstadoRol();
  this.successMessage.set(respuesta.mensaje);
  this.cargarDatos();
}
abrirPermisosRol(rol: Rol): void {
  if (
    this.isLoading() ||
    this.modalAbierto() ||
    this.vistaActiva() !== 'roles' ||
    !this.puedeConsultarRoles() ||
    !this.puedeConsultarPermisos()
  ) {
    return;
  }

  this.successMessage.set(null);
  this.rolPermisosSeleccionado.set(rol);
  this.scrollStrategy.enable();
}

cerrarPermisosRol(): void {
  if (this.rolPermisosSeleccionado() === null) {
    return;
  }

  this.rolPermisosSeleccionado.set(null);
  this.scrollStrategy.disable();
}

  limpiarFiltros(): void {
    if (this.modalAbierto()) {
      return;
    }

    this.busqueda.set('');
    this.filtroEstado.set('todos');
  }

  formatearFecha(fecha: string | null): string {
    if (!fecha) {
      return 'Sin registro';
    }

    const fechaNormalizada = /(?:Z|[+-]\d{2}:\d{2})$/i.test(fecha)
      ? fecha
      : `${fecha}Z`;

    const valor = new Date(fechaNormalizada);

    if (Number.isNaN(valor.getTime())) {
      return 'Sin registro';
    }

    return this.formatoFecha.format(valor);
  }
}