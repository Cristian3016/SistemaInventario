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
  Categoria,
  CrearCategoriaRequest,
  ActualizarCategoriaRequest
} from '../../../models/categoria.model';

import { CategoriaService } from '../../../core/services/categoria.service';

@Component({
  selector: 'app-categoria-formulario',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './categoria-formulario.component.html',
  styleUrl: './categoria-formulario.component.scss'
})
export class CategoriaFormularioComponent {
  private readonly fb = inject(FormBuilder);
  private readonly categoriaService = inject(CategoriaService);
  private readonly destroyRef = inject(DestroyRef);

  readonly categorias = input<Categoria[]>([]);
  readonly categoriaEditar = input<Categoria | null>(null);

  readonly categoriaCreada = output<Categoria>();
  readonly categoriaActualizada = output<Categoria>();
  readonly cerrarFormulario = output<void>();

  readonly guardando = signal(false);
  readonly error = signal<string | null>(null);

  readonly modoEdicion = computed(
    () => this.categoriaEditar() !== null
  );

  readonly formulario = this.fb.group({
    nombre: this.fb.nonNullable.control(
      '',
      [Validators.required]
    ),
    descripcion: this.fb.nonNullable.control(''),
    categoriaPadreId: this.fb.control<number | null>(null)
  });

  readonly categoriasPadreDisponibles = computed(() => {
    const categoriaActual = this.categoriaEditar();
    const categorias = this.categorias();

    if (!categoriaActual) {
      return [...categorias].sort(
        (a, b) => a.nombre.localeCompare(b.nombre, 'es-AR')
      );
    }

    const idsExcluidos = this.obtenerIdsDescendientes(
      categoriaActual.id,
      categorias
    );

    idsExcluidos.add(categoriaActual.id);

    return categorias
      .filter(categoria => !idsExcluidos.has(categoria.id))
      .sort(
        (a, b) => a.nombre.localeCompare(b.nombre, 'es-AR')
      );
  });

  constructor() {
    effect(() => {
      const categoria = this.categoriaEditar();

      this.formulario.reset({
        nombre: categoria?.nombre ?? '',
        descripcion: categoria?.descripcion ?? '',
        categoriaPadreId: categoria?.categoriaPadreId ?? null
      });

      this.error.set(null);
    });
  }

  campoInvalido(
    campo: 'nombre' | 'descripcion' | 'categoriaPadreId'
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

    const datos: CrearCategoriaRequest = {
      nombre: valores.nombre.trim(),
      descripcion: valores.descripcion.trim(),
      categoriaPadreId: valores.categoriaPadreId
    };

    if (
      datos.categoriaPadreId !== null &&
      !this.categoriasPadreDisponibles().some(
        categoria => categoria.id === datos.categoriaPadreId
      )
    ) {
      this.error.set(
        'La categoría padre seleccionada no es válida.'
      );

      return;
    }

    const categoriaActual = this.categoriaEditar();

    if (categoriaActual) {
      this.actualizarCategoria(categoriaActual.id, datos);
    } else {
      this.crearCategoria(datos);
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

  private crearCategoria(datos: CrearCategoriaRequest): void {
    this.guardando.set(true);
    this.formulario.disable();

    this.categoriaService.crearCategoria(datos)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.guardando.set(false);
          this.formulario.enable();
        })
      )
      .subscribe({
        next: categoria => {
          this.categoriaCreada.emit(categoria);
        },
        error: (error: HttpErrorResponse) => {
          this.error.set(this.obtenerMensajeError(error));
        }
      });
  }

  private actualizarCategoria(
    id: number,
    datos: ActualizarCategoriaRequest
  ): void {
    this.guardando.set(true);
    this.formulario.disable();

    this.categoriaService.actualizarCategoria(id, datos)
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => {
          this.guardando.set(false);
          this.formulario.enable();
        })
      )
      .subscribe({
        next: () => {
          this.categoriaActualizada.emit({
            id,
            ...datos
          });
        },
        error: (error: HttpErrorResponse) => {
          this.error.set(this.obtenerMensajeError(error));
        }
      });
  }

  private obtenerIdsDescendientes(
    categoriaId: number,
    categorias: Categoria[]
  ): Set<number> {
    const descendientes = new Set<number>();
    const pendientes = [categoriaId];
    const visitados = new Set<number>();

    while (pendientes.length > 0) {
      const idActual = pendientes.pop()!;

      if (visitados.has(idActual)) {
        continue;
      }

      visitados.add(idActual);

      for (const categoria of categorias) {
        if (categoria.categoriaPadreId === idActual) {
          descendientes.add(categoria.id);
          pendientes.push(categoria.id);
        }
      }
    }

    return descendientes;
  }

  private obtenerMensajeError(error: HttpErrorResponse): string {
    switch (error.status) {
      case 0:
        return 'No se pudo establecer conexión con el servidor.';
      case 401:
        return 'Tu sesión ha expirado.';
      case 403:
        return 'No tienes permisos para gestionar categorías.';
      case 404:
        return 'La categoría solicitada no existe.';
      case 400:
      case 409:
        return typeof error.error === 'string' && error.error.trim()
          ? error.error
          : 'No se pudo guardar la categoría. Verificá los datos.';
      default:
        return this.modoEdicion()
          ? 'Ocurrió un error al actualizar la categoría.'
          : 'Ocurrió un error al crear la categoría.';
    }
  }
}