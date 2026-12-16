import { A11yModule } from '@angular/cdk/a11y';
import { HttpErrorResponse } from '@angular/common/http';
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
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import {
  ActualizarUsuarioDto,
  CrearUsuarioDto,
  Usuario,
  UsuarioResponse,
} from '../../../models/usuario.model';
import { UsuarioService } from '../../../core/services/usuario.service';

type CampoUsuario =
  | 'nombre'
  | 'apellido'
  | 'nombreUsuario'
  | 'email'
  | 'password';

@Component({
  selector: 'app-usuario-formulario',
  standalone: true,
  imports: [ReactiveFormsModule, A11yModule],
  templateUrl: './usuario-formulario.component.html',
  styleUrl: './usuario-formulario.component.scss',
  host: {
    '(document:keydown.escape)': 'cerrar()',
  },
})
export class UsuarioFormularioComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly usuarioService = inject(UsuarioService);
  private readonly destroyRef = inject(DestroyRef);

  readonly usuario = input<Usuario | null>(null);

  readonly guardado = output<UsuarioResponse>();
  readonly cancelado = output<void>();

  readonly isSaving = signal(false);
  readonly errorMessage = signal<string | null>(null);
  readonly mostrarPassword = signal(false);

  readonly esEdicion = computed(() => this.usuario() !== null);

  readonly titulo = computed(() =>
    this.esEdicion() ? 'Editar usuario' : 'Nuevo usuario',
  );

  readonly form = this.fb.nonNullable.group({
    nombre: [
      '',
      [
        Validators.required,
        Validators.maxLength(100),
        Validators.pattern(/\S/),
      ],
    ],
    apellido: [
      '',
      [
        Validators.required,
        Validators.maxLength(100),
        Validators.pattern(/\S/),
      ],
    ],
    nombreUsuario: [
      '',
      [
        Validators.required,
        Validators.minLength(4),
        Validators.maxLength(50),
        Validators.pattern(/^[a-zA-Z0-9._-]+$/),
      ],
    ],
    email: [
      '',
      [
        Validators.required,
        Validators.email,
        Validators.maxLength(254),
        Validators.pattern(/^[^\s@]+@[^\s@]+\.[^\s@]+$/),
      ],
    ],
    password: [
      '',
      [
        Validators.required,
        Validators.minLength(12),
        Validators.maxLength(128),
        Validators.pattern(/\S/),
      ],
    ],
  });

  ngOnInit(): void {
    const usuario = this.usuario();

    if (usuario) {
      this.form.patchValue({
        nombre: usuario.nombre,
        apellido: usuario.apellido,
        nombreUsuario: usuario.nombreUsuario,
        email: usuario.email,
      });

      this.form.controls.password.clearValidators();
      this.form.controls.password.updateValueAndValidity();
    }
  }

  mostrarError(campo: CampoUsuario): boolean {
    const control = this.form.controls[campo];

    return control.invalid && control.touched;
  }

  alternarPassword(): void {
    if (this.isSaving()) {
      return;
    }

    this.mostrarPassword.update((valor) => !valor);
  }

  guardar(): void {
    if (this.isSaving()) {
      return;
    }

    this.errorMessage.set(null);
    this.form.markAllAsTouched();

    if (this.form.invalid) {
      return;
    }

    const valores = this.form.getRawValue();
    const usuarioActual = this.usuario();

    const datos: ActualizarUsuarioDto = {
      nombre: valores.nombre.trim(),
      apellido: valores.apellido.trim(),
      nombreUsuario: valores.nombreUsuario.trim().toLowerCase(),
      email: valores.email.trim().toLowerCase(),
    };

    this.isSaving.set(true);

    const solicitud = usuarioActual
      ? this.usuarioService.actualizarUsuario(usuarioActual.id, datos)
      : this.usuarioService.crearUsuario({
          ...datos,
          password: valores.password,
        } satisfies CrearUsuarioDto);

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
      if (error.status === 403) {
        return 'No tiene autorización para realizar esta operación.';
      }

      if (error.status === 401) {
        return 'Su sesión no es válida. Inicie sesión nuevamente.';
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
        return 'Existe un conflicto con los datos del usuario.';
      }

      if (error.status === 404) {
        return 'No se encontró el usuario solicitado.';
      }
    }

    return 'No se pudo guardar el usuario. Intente nuevamente.';
  }
}