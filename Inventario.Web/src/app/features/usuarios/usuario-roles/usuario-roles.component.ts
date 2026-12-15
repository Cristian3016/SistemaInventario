import { A11yModule } from '@angular/cdk/a11y';
import { HttpErrorResponse } from '@angular/common/http';
import {
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  OnInit,
  output,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { finalize, forkJoin, of } from 'rxjs';
import { Rol } from '../../../models/rol.model';
import {
  Usuario,
  UsuarioRol,
  UsuarioRolesResponse,
} from '../../../models/usuario.model';
import { Permisos } from '../../../core/constants/permisos.constants';
import { AuthService } from '../../../core/services/auth.service';
import { RolService } from '../../../core/services/rol.service';
import { UsuarioService } from '../../../core/services/usuario.service';

@Component({
  selector: 'app-usuario-roles',
  standalone: true,
  imports: [A11yModule, FormsModule],
  templateUrl: './usuario-roles.component.html',
  styleUrl: './usuario-roles.component.scss',
  host: {
    '(document:keydown.escape)': 'cerrar()',
  },
})
export class UsuarioRolesComponent implements OnInit {
  private readonly usuarioService = inject(UsuarioService);
  private readonly rolService = inject(RolService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly usuario = input.required<Usuario>();
  readonly cerrado = output<void>();

  readonly isLoading = signal(false);
  readonly isSaving = signal(false);

  readonly errorMessage = signal<string | null>(null);
  readonly successMessage = signal<string | null>(null);

  readonly respuestaRoles = signal<UsuarioRolesResponse | null>(null);
  readonly catalogoRoles = signal<Rol[]>([]);

  readonly rolSeleccionadoId = signal<number | null>(null);
  readonly rolPendienteQuitar = signal<UsuarioRol | null>(null);

  readonly puedeConsultarRoles = computed(() =>
    this.authService.hasPermission(Permisos.RolesGestionar),
  );

  readonly puedeGestionarRoles = computed(() =>
    this.puedeConsultarRoles() &&
    this.authService.hasRole('Administrador'),
  );

  readonly usuarioActivo = computed(() =>
    this.respuestaRoles()?.activo ?? this.usuario().activo,
  );

  readonly rolesAsignados = computed(() =>
    this.respuestaRoles()?.roles ?? [],
  );

  readonly cantidadRoles = computed(() =>
    this.rolesAsignados().length,
  );

  readonly rolesDisponibles = computed(() => {
    const asignados = new Set(
      this.rolesAsignados().map((rol) => rol.id),
    );

    return this.catalogoRoles().filter(
      (rol) => rol.activo && !asignados.has(rol.id),
    );
  });

  readonly puedeAsignarRol = computed(() => {
    const id = this.rolSeleccionadoId();

    return (
      this.puedeGestionarRoles() &&
      this.usuarioActivo() &&
      this.respuestaRoles() !== null &&
      !this.isLoading() &&
      !this.isSaving() &&
      this.rolPendienteQuitar() === null &&
      id !== null &&
      this.rolesDisponibles().some((rol) => rol.id === id)
    );
  });

  private readonly formatoFecha = new Intl.DateTimeFormat('es-AR', {
    dateStyle: 'short',
    timeStyle: 'short',
    hourCycle: 'h23',
    timeZone: 'America/Argentina/Cordoba',
  });

  ngOnInit(): void {
    this.cargarRoles();
  }

  cargarRoles(): void {
    if (this.isLoading() || this.isSaving()) {
      return;
    }

    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.rolSeleccionadoId.set(null);
    this.rolPendienteQuitar.set(null);
    this.respuestaRoles.set(null);
    this.catalogoRoles.set([]);

    if (!this.puedeConsultarRoles()) {
      this.errorMessage.set(
        'No tiene autorización para consultar los roles del usuario.',
      );

      return;
    }

    this.isLoading.set(true);

    forkJoin({
      asignados: this.usuarioService.getRolesDelUsuario(
        this.usuario().id,
      ),
      disponibles: this.puedeGestionarRoles()
        ? this.rolService.getRoles({ activo: true })
        : of<Rol[]>([]),
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isLoading.set(false)),
      )
      .subscribe({
        next: ({ asignados, disponibles }) => {
          this.respuestaRoles.set(asignados);
          this.catalogoRoles.set(disponibles);
        },
        error: (error: unknown) => {
          this.errorMessage.set(
            this.obtenerMensajeError(
              error,
              'No se pudieron cargar los roles del usuario.',
            ),
          );
        },
      });
  }

  seleccionarRol(id: number | null): void {
    if (
      this.isLoading() ||
      this.isSaving() ||
      !this.puedeGestionarRoles() ||
      !this.usuarioActivo()
    ) {
      return;
    }

    const disponible =
      id !== null &&
      this.rolesDisponibles().some((rol) => rol.id === id);

    this.rolSeleccionadoId.set(disponible ? id : null);
  }

  asignarRol(): void {
    if (!this.puedeAsignarRol()) {
      return;
    }

    const rolId = this.rolSeleccionadoId();

    const rol = this.rolesDisponibles().find(
      (disponible) => disponible.id === rolId,
    );

    if (!rol) {
      return;
    }

    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.isSaving.set(true);

    this.usuarioService
      .asignarRol(this.usuario().id, rol.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: (respuesta) => {
          const nuevoRol: UsuarioRol = {
            id: respuesta.rolId,
            nombre: respuesta.rol,
            descripcion: rol.descripcion,
            activo: rol.activo,
            fechaAsignacion: respuesta.fechaAsignacion,
          };

          this.respuestaRoles.update((actual) => {
            if (!actual) {
              return actual;
            }

            const roles = [
              ...actual.roles.filter(
                (asignado) => asignado.id !== nuevoRol.id,
              ),
              nuevoRol,
            ].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es-AR'));

            return {
              ...actual,
              cantidadRoles: roles.length,
              roles,
            };
          });

          this.rolSeleccionadoId.set(null);
          this.successMessage.set(respuesta.mensaje);
        },
        error: (error: unknown) => {
          this.errorMessage.set(
            this.obtenerMensajeError(
              error,
              'No se pudo asignar el rol.',
            ),
          );
        },
      });
  }

  solicitarQuitarRol(rol: UsuarioRol): void {
    if (
      !this.puedeGestionarRoles() ||
      this.isLoading() ||
      this.isSaving() ||
      this.rolPendienteQuitar() !== null ||
      !this.rolesAsignados().some(
        (asignado) => asignado.id === rol.id,
      )
    ) {
      return;
    }

    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.rolPendienteQuitar.set(rol);
  }

  cancelarQuitarRol(): void {
    if (this.isSaving()) {
      return;
    }

    this.rolPendienteQuitar.set(null);
  }

  confirmarQuitarRol(): void {
    const rol = this.rolPendienteQuitar();

    if (
      !rol ||
      !this.puedeGestionarRoles() ||
      this.isLoading() ||
      this.isSaving()
    ) {
      return;
    }

    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.isSaving.set(true);

    this.usuarioService
      .quitarRol(this.usuario().id, rol.id)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: (respuesta) => {
          this.respuestaRoles.update((actual) => {
            if (!actual) {
              return actual;
            }

            const roles = actual.roles.filter(
              (asignado) => asignado.id !== rol.id,
            );

            return {
              ...actual,
              cantidadRoles: roles.length,
              roles,
            };
          });

          this.rolPendienteQuitar.set(null);
          this.successMessage.set(respuesta.mensaje);
        },
        error: (error: unknown) => {
          this.errorMessage.set(
            this.obtenerMensajeError(
              error,
              'No se pudo quitar el rol.',
            ),
          );
        },
      });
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

  cerrar(): void {
    if (this.isSaving()) {
      return;
    }

    this.cerrado.emit();
  }

  private obtenerMensajeError(
    error: unknown,
    mensajePredeterminado: string,
  ): string {
    if (error instanceof HttpErrorResponse) {
      if (error.status === 401) {
        return 'Su sesión no es válida. Inicie sesión nuevamente.';
      }

      if (error.status === 403) {
        return 'No tiene autorización para realizar esta operación.';
      }

      if (error.status === 0) {
        return 'No se pudo conectar con el servidor.';
      }

      if (
        typeof error.error === 'string' &&
        error.error.trim()
      ) {
        return error.error;
      }

      if (
        typeof error.error?.mensaje === 'string' &&
        error.error.mensaje.trim()
      ) {
        return error.error.mensaje;
      }

      if (error.status === 409) {
        return 'Existe un conflicto con la asignación del rol.';
      }

      if (error.status === 404) {
        return 'No se encontró el usuario o el rol solicitado.';
      }
    }

    return mensajePredeterminado;
  }
}