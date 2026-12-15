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
import { finalize } from 'rxjs';
import {
  Usuario,
  UsuarioResponse,
  UsuarioEstadoResponse,
} from '../../models/usuario.model';
import { Permisos } from '../../core/constants/permisos.constants';
import { AuthService } from '../../core/services/auth.service';
import { UsuarioService } from '../../core/services/usuario.service';
import { UsuarioFormularioComponent } from './usuario-formulario/usuario-formulario.component';
import { UsuarioDetalleComponent } from './usuario-detalle/usuario-detalle.component';
import { UsuarioEstadoComponent } from './usuario-estado/usuario-estado.component';
import { UsuarioRolesComponent } from './usuario-roles/usuario-roles.component';
import { UsuarioPermisosComponent } from './usuario-permisos/usuario-permisos.component';

type FiltroEstado = 'todos' | 'activos' | 'inactivos';

@Component({
  selector: 'app-usuarios',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    UsuarioFormularioComponent,
    UsuarioDetalleComponent,
    UsuarioEstadoComponent,
    UsuarioRolesComponent,
    UsuarioPermisosComponent,
  ],
  templateUrl: './usuarios.component.html',
  styleUrl: './usuarios.component.scss',
})
export class UsuariosComponent implements OnInit {
  private readonly usuarioService = inject(UsuarioService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  private readonly scrollStrategy =
    inject(Overlay).scrollStrategies.block();

  readonly usuarios = signal<Usuario[]>([]);
  readonly isLoading = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  readonly busqueda = signal('');
  readonly filtroEstado = signal<FiltroEstado>('todos');

  readonly mostrarFormulario = signal(false);
  readonly usuarioSeleccionado = signal<Usuario | null>(null);
  readonly usuarioDetalleId = signal<number | null>(null);
  readonly usuarioEstadoSeleccionado = signal<Usuario | null>(null);
  readonly usuarioRolesSeleccionado = signal<Usuario | null>(null);
  readonly usuarioPermisosSeleccionado = signal<Usuario | null>(null);

  readonly modalAbierto = computed(() =>
    this.mostrarFormulario() ||
    this.usuarioDetalleId() !== null ||
    this.usuarioEstadoSeleccionado() !== null ||
    this.usuarioRolesSeleccionado() !== null ||
    this.usuarioPermisosSeleccionado() !== null,
  );

  readonly puedeGestionarUsuarios = computed(() =>
    this.authService.hasPermission(Permisos.UsuariosGestionar),
  );

  readonly puedeCrearUsuario = computed(() =>
    this.puedeGestionarUsuarios() &&
    this.authService.hasRole('Administrador'),
  );

  readonly puedeConsultarRoles = computed(() =>
    this.authService.hasPermission(Permisos.RolesGestionar),
  );

  readonly puedeConsultarPermisos = computed(() =>
    this.authService.hasPermission(Permisos.PermisosGestionar),
  );

  readonly totalUsuarios = computed(() => this.usuarios().length);

  readonly usuariosActivos = computed(
    () => this.usuarios().filter((usuario) => usuario.activo).length,
  );

  readonly usuariosInactivos = computed(
    () => this.usuarios().filter((usuario) => !usuario.activo).length,
  );

  readonly usuariosFiltrados = computed(() => {
    const termino = this.busqueda().trim().toLowerCase();
    const estado = this.filtroEstado();

    return this.usuarios().filter((usuario) => {
      const coincideEstado =
        estado === 'todos' ||
        (estado === 'activos' && usuario.activo) ||
        (estado === 'inactivos' && !usuario.activo);

      const coincideBusqueda =
        !termino ||
        `${usuario.nombre} ${usuario.apellido}`
          .toLowerCase()
          .includes(termino) ||
        usuario.nombreUsuario.toLowerCase().includes(termino) ||
        usuario.email.toLowerCase().includes(termino);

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

    this.cargarUsuarios();
  }

  cargarUsuarios(): void {
    if (this.isLoading() || this.modalAbierto()) {
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.usuarioService
      .getUsuarios()
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: (usuarios) => {
          this.usuarios.set(usuarios);
        },
        error: () => {
          this.errorMessage.set(
            'No se pudieron cargar los usuarios. Intente nuevamente.',
          );
        },
      });
  }

  abrirNuevoUsuario(): void {
    if (
      this.isLoading() ||
      this.modalAbierto() ||
      !this.puedeCrearUsuario()
    ) {
      return;
    }

    this.successMessage.set(null);
    this.usuarioSeleccionado.set(null);
    this.mostrarFormulario.set(true);
    this.scrollStrategy.enable();
  }

  abrirEditarUsuario(usuario: Usuario): void {
    if (
      this.isLoading() ||
      this.modalAbierto() ||
      !this.puedeGestionarUsuarios() ||
      !usuario.activo
    ) {
      return;
    }

    this.successMessage.set(null);
    this.usuarioSeleccionado.set(usuario);
    this.mostrarFormulario.set(true);
    this.scrollStrategy.enable();
  }

  cerrarFormulario(): void {
    if (!this.mostrarFormulario()) {
      return;
    }

    this.mostrarFormulario.set(false);
    this.usuarioSeleccionado.set(null);
    this.scrollStrategy.disable();
  }

  onUsuarioGuardado(respuesta: UsuarioResponse): void {
    this.cerrarFormulario();
    this.successMessage.set(respuesta.mensaje);
    this.cargarUsuarios();
  }

  abrirDetalleUsuario(usuario: Usuario): void {
    if (
      this.isLoading() ||
      this.modalAbierto() ||
      !this.puedeGestionarUsuarios()
    ) {
      return;
    }

    this.usuarioDetalleId.set(usuario.id);
    this.scrollStrategy.enable();
  }

  cerrarDetalleUsuario(): void {
    if (this.usuarioDetalleId() === null) {
      return;
    }

    this.usuarioDetalleId.set(null);
    this.scrollStrategy.disable();
  }

  abrirCambioEstadoUsuario(usuario: Usuario): void {
    if (
      this.isLoading() ||
      this.modalAbierto() ||
      !this.puedeGestionarUsuarios()
    ) {
      return;
    }

    this.successMessage.set(null);
    this.usuarioEstadoSeleccionado.set(usuario);
    this.scrollStrategy.enable();
  }

  cerrarCambioEstadoUsuario(): void {
    if (this.usuarioEstadoSeleccionado() === null) {
      return;
    }

    this.usuarioEstadoSeleccionado.set(null);
    this.scrollStrategy.disable();
  }

  onEstadoUsuarioGuardado(respuesta: UsuarioEstadoResponse): void {
    this.cerrarCambioEstadoUsuario();
    this.successMessage.set(respuesta.mensaje);
    this.cargarUsuarios();
  }

  abrirRolesUsuario(usuario: Usuario): void {
    if (
      this.isLoading() ||
      this.modalAbierto() ||
      !this.puedeConsultarRoles()
    ) {
      return;
    }

    this.usuarioRolesSeleccionado.set(usuario);
    this.scrollStrategy.enable();
  }

  cerrarRolesUsuario(): void {
    if (this.usuarioRolesSeleccionado() === null) {
      return;
    }

    this.usuarioRolesSeleccionado.set(null);
    this.scrollStrategy.disable();
  }

  abrirPermisosUsuario(usuario: Usuario): void {
    if (
      this.isLoading() ||
      this.modalAbierto() ||
      !this.puedeConsultarPermisos()
    ) {
      return;
    }

    this.usuarioPermisosSeleccionado.set(usuario);
    this.scrollStrategy.enable();
  }

  cerrarPermisosUsuario(): void {
    if (this.usuarioPermisosSeleccionado() === null) {
      return;
    }

    this.usuarioPermisosSeleccionado.set(null);
    this.scrollStrategy.disable();
  }

  limpiarFiltros(): void {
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