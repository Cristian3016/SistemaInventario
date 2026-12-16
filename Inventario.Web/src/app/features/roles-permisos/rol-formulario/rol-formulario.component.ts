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
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { finalize } from 'rxjs';
import { Permisos } from '../../../core/constants/permisos.constants';
import { AuthService } from '../../../core/services/auth.service';
import { RolService } from '../../../core/services/rol.service';
import {
  CrearRolRequest,
  Rol,
  RolRespuesta,
} from '../../../models/rol.model';

type CampoRol = 'nombre' | 'descripcion';

@Component({
  selector: 'app-rol-formulario',
  standalone: true,
  imports: [ReactiveFormsModule, A11yModule],
  templateUrl: './rol-formulario.component.html',
  styleUrl: './rol-formulario.component.scss',
  host: {
    '(document:keydown.escape)': 'cerrar()',
  },
})
export class RolFormularioComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly rolService = inject(RolService);
  private readonly authService = inject(AuthService);
  private readonly destroyRef = inject(DestroyRef);

  readonly rol = input<Rol | null>(null);

  readonly guardado = output<RolRespuesta>();
  readonly cancelado = output<void>();

  readonly isSaving = signal(false);
  readonly errorMessage = signal<string | null>(null);

  readonly esEdicion = computed(() => this.rol() !== null);

  readonly titulo = computed(() =>
    this.esEdicion() ? 'Editar rol' : 'Nuevo rol',
  );

  readonly motivoBloqueo = computed(() => {
    if (
      !this.authService.hasPermission(Permisos.RolesGestionar) ||
      !this.authService.hasRole('Administrador')
    ) {
      return 'No tiene autorización para realizar esta operación.';
    }

    const rol = this.rol();

    if (rol?.id === 1) {
      return 'No se puede modificar el rol Administrador.';
    }

    if (rol && !rol.activo) {
      return 'No se puede modificar un rol inactivo.';
    }

    return null;
  });

  readonly form = this.fb.nonNullable.group({
    nombre: [
      '',
      [
        Validators.required,
        Validators.maxLength(100),
        Validators.pattern(/\S/),
      ],
    ],
    descripcion: [
      '',
      [
        Validators.required,
        Validators.maxLength(300),
        Validators.pattern(/\S/),
      ],
    ],
  });

  ngOnInit(): void {
    const rol = this.rol();

    if (rol) {
      this.form.patchValue({
        nombre: rol.nombre,
        descripcion: rol.descripcion,
      });
    }
  }

  mostrarError(campo: CampoRol): boolean {
    const control = this.form.controls[campo];

    return control.invalid && control.touched;
  }

  guardar(): void {
    if (this.isSaving() || this.motivoBloqueo()) {
      return;
    }

    this.errorMessage.set(null);
    this.form.markAllAsTouched();

    if (this.form.invalid) {
      return;
    }

    const valores = this.form.getRawValue();
    const rolActual = this.rol();

    const datos: CrearRolRequest = {
      nombre: valores.nombre.trim(),
      descripcion: valores.descripcion.trim(),
    };

    this.isSaving.set(true);

    const solicitud = rolActual
      ? this.rolService.actualizarRol(rolActual.id, datos)
      : this.rolService.crearRol(datos);

    solicitud
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.isSaving.set(false)),
      )
      .subscribe({
        next: (respuesta) => {
          this.guardado.emit(respuesta);
        },
        error: (error: unknown) => {
          this.errorMessage.set(this.obtenerMensajeError(error));
        },
      });
  }

  cerrar(): void {
    if (this.isSaving()) {
      return;
    }

    this.cancelado.emit();
  }

  private obtenerMensajeError(error: unknown): string {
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

      if ([400, 404, 409].includes(error.status)) {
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

        if (error.status === 400) {
          return 'Los datos del rol no son válidos.';
        }

        if (error.status === 404) {
          return 'No se encontró el rol solicitado.';
        }

        if (error.status === 409) {
          return 'Existe un conflicto con los datos del rol.';
        }
      }
    }

    return 'No se pudo guardar el rol. Intente nuevamente.';
  }
}