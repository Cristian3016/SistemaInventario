import {
  Component,
  DestroyRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal
} from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators
} from '@angular/forms';
import { HttpErrorResponse } from '@angular/common/http';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';

import {
  Marca,
  CrearMarcaRequest,
  ActualizarMarcaRequest
} from '../../../models/marca.model';

import { MarcaService } from '../../../core/services/marca.service';

@Component({
  selector: 'app-marca-formulario',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './marca-formulario.component.html',
  styleUrl: './marca-formulario.component.scss'
})
export class MarcaFormularioComponent {
  private readonly fb = inject(FormBuilder);
  private readonly marcaService = inject(MarcaService);
  private readonly destroyRef = inject(DestroyRef);

  readonly marcaEditar = input<Marca | null>(null);

  readonly marcaCreada = output<Marca>();
  readonly marcaActualizada = output<Marca>();
  readonly cerrarFormulario = output<void>();

  readonly guardando = signal(false);
  readonly error = signal<string | null>(null);

  readonly modoEdicion = computed(
    () => this.marcaEditar() !== null
  );

  readonly formulario = this.fb.group({
    nombre: this.fb.nonNullable.control(
      '',
      [Validators.required]
    ),
    descripcion: this.fb.nonNullable.control('')
  });

  constructor() {
    effect(() => {
      const marca = this.marcaEditar();

      this.formulario.reset({
        nombre: marca?.nombre ?? '',
        descripcion: marca?.descripcion ?? ''
      });

      this.error.set(null);
    });
  }

  campoInvalido(
    campo: 'nombre' | 'descripcion'
  ): boolean {
    const control = this.formulario.controls[campo];

    return control.invalid &&
      (control.touched || control.dirty);
  }

  guardar(): void {
    if (this.guardando()) {
      return;
    }

    this.error.set(null);

    const nombre = this.formulario.controls.nombre.value.trim();

    if (!nombre) {
      this.formulario.controls.nombre.setValue('');
    }

    if (this.formulario.invalid) {
      this.formulario.markAllAsTouched();
      return;
    }

    const valores = this.formulario.getRawValue();

    const datos: CrearMarcaRequest = {
      nombre: valores.nombre.trim(),
      descripcion: valores.descripcion.trim()
    };

    const marcaActual = this.marcaEditar();

    if (marcaActual) {
      this.actualizarMarca(marcaActual.id, datos);
    } else {
      this.crearMarca(datos);
    }
  }

  cancelar(): void {
    if (this.guardando()) {
      return;
    }

    if (this.formulario.dirty) {
      const confirmar = window.confirm(
        'Hay cambios sin guardar. ¿Deseas cerrar el formulario?'
      );

      if (!confirmar) {
        return;
      }
    }

    this.cerrarFormulario.emit();
  }

  private crearMarca(datos: CrearMarcaRequest): void {
    this.guardando.set(true);
    this.formulario.disable();

    this.marcaService.crearMarca(datos)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.guardando.set(false);
          this.formulario.enable();
        })
      )
      .subscribe({
        next: marca => {
          this.marcaCreada.emit(marca);
        },
        error: (error: HttpErrorResponse) => {
          this.error.set(this.obtenerMensajeError(error));
        }
      });
  }

  private actualizarMarca(
    id: number,
    datos: ActualizarMarcaRequest
  ): void {
    this.guardando.set(true);
    this.formulario.disable();

    this.marcaService.actualizarMarca(id, datos)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.guardando.set(false);
          this.formulario.enable();
        })
      )
      .subscribe({
        next: () => {
          this.marcaActualizada.emit({
            id,
            ...datos
          });
        },
        error: (error: HttpErrorResponse) => {
          this.error.set(this.obtenerMensajeError(error));
        }
      });
  }

  private obtenerMensajeError(
    error: HttpErrorResponse
  ): string {
    switch (error.status) {
      case 0:
        return 'No se pudo establecer conexión con el servidor.';
      case 401:
        return 'Tu sesión ha expirado.';
      case 403:
        return 'No tienes permisos para gestionar marcas.';
      case 404:
        return 'La marca solicitada no existe.';
      case 400:
      case 409:
        return typeof error.error === 'string' && error.error.trim()
          ? error.error
          : 'No se pudo guardar la marca. Verificá los datos.';
      default:
        return this.modoEdicion()
          ? 'Ocurrió un error al actualizar la marca.'
          : 'Ocurrió un error al crear la marca.';
    }
  }
}