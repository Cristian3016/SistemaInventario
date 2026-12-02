import {
  Component,
  DestroyRef,
  OnInit,
  computed,
  inject,
  output,
  signal
} from '@angular/core';
import {
  FormBuilder,
  ReactiveFormsModule,
  ValidatorFn,
  Validators
} from '@angular/forms';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize, forkJoin } from 'rxjs';
import { CategoriaService } from '../../../core/services/categoria.service';
import { MarcaService } from '../../../core/services/marca.service';
import { UnidadMedidaService } from '../../../core/services/unidad-medida.service';
import { ProductoService } from '../../../core/services/producto.service';
import {
  Categoria,
  GrupoCategoria
} from '../../../models/categoria.model';
import { Marca } from '../../../models/marca.model';
import { UnidadMedida } from '../../../models/unidad-medida.model';
import {
  Producto,
  CrearProducto
} from '../../../models/producto.model';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-producto-formulario',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './producto-formulario.component.html',
  styleUrl: './producto-formulario.component.scss'
})
export class ProductoFormularioComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly destroyRef = inject(DestroyRef);
  private readonly categoriaService = inject(CategoriaService);
  private readonly marcaService = inject(MarcaService);
  private readonly unidadMedidaService = inject(UnidadMedidaService);
  private readonly productoService = inject(ProductoService);

  readonly productoCreado = output<Producto>();

  private readonly validarCantidadEntera: ValidatorFn = control => {
    const valor = control.value;

    if (valor === null || valor === '') {
      return null;
    }

    return Number.isInteger(valor)
      ? null
      : { cantidadEntera: true };
  };

  readonly categorias = signal<Categoria[]>([]);
  readonly marcas = signal<Marca[]>([]);
  readonly unidadesMedida = signal<UnidadMedida[]>([]);

  readonly categoriasAgrupadas = computed<GrupoCategoria[]>(() => {
    const categorias = this.categorias();

    const comparar = (a: Categoria, b: Categoria): number =>
      a.nombre.localeCompare(b.nombre, 'es-AR', {
        sensitivity: 'base'
      });

    return categorias
      .filter(categoria => categoria.categoriaPadreId === null)
      .sort(comparar)
      .map(categoria => ({
        categoria,
        subcategorias: categorias
          .filter(subcategoria =>
            subcategoria.categoriaPadreId === categoria.id
          )
          .sort(comparar)
      }));
  });

  readonly cargandoClasificaciones = signal(false);
  readonly errorClasificaciones = signal<string | null>(null);
  readonly permiteFracciones = signal(false);

  readonly guardando = signal(false);
  readonly errorGuardado = signal<string | null>(null);

  readonly precioMaximo = 9_999_999_999_999.99;
  readonly cantidadMaxima = 999_999_999_999.999;

  readonly formulario = this.fb.nonNullable.group({
    nombre: [
      '',
      [
        Validators.required,
        Validators.pattern(/\S/)
      ]
    ],

    descripcion: [''],

    codigoSku: [
      '',
      [
        Validators.maxLength(50)
      ]
    ],

    precio: [
      0,
      [
        Validators.required,
        Validators.min(0),
        Validators.max(this.precioMaximo),
        Validators.pattern(/^\d+(?:\.\d{1,2})?$/)
      ]
    ],

    stock: [
      0,
      [
        Validators.required,
        Validators.min(0),
        Validators.max(this.cantidadMaxima),
        Validators.pattern(/^\d+(?:\.\d{1,3})?$/)
      ]
    ],

    stockMinimo: [
      5,
      [
        Validators.required,
        Validators.min(0),
        Validators.max(this.cantidadMaxima),
        Validators.pattern(/^\d+(?:\.\d{1,3})?$/)
      ]
    ],

    categoriaId: this.fb.control<number | null>(null),

    marcaId: this.fb.control<number | null>(null),

    unidadMedidaId: this.fb.control<number | null>(null)
  });

  ngOnInit(): void {
    this.configurarValidacionStock();
    this.cargarClasificaciones();
  }

  private configurarValidacionStock(): void {
    this.actualizarValidacionStock();

    this.formulario.controls.unidadMedidaId.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe(() => {
        this.actualizarValidacionStock();
      });
  }

  private actualizarValidacionStock(): void {
    const unidadId =
      this.formulario.controls.unidadMedidaId.value;

    const unidad = this.unidadesMedida().find(
      item => item.id === unidadId
    );

    const admiteFracciones =
      unidad?.permiteFracciones ?? false;

    this.permiteFracciones.set(admiteFracciones);

    const controlesStock = [
      this.formulario.controls.stock,
      this.formulario.controls.stockMinimo
    ];

    for (const control of controlesStock) {
      if (admiteFracciones) {
        control.removeValidators(this.validarCantidadEntera);
      } else {
        control.addValidators(this.validarCantidadEntera);
      }

      control.updateValueAndValidity({
        emitEvent: false
      });
    }
  }

  cargarClasificaciones(): void {
    if (this.cargandoClasificaciones()) {
      return;
    }

    this.cargandoClasificaciones.set(true);
    this.errorClasificaciones.set(null);

    forkJoin({
      categorias: this.categoriaService.obtenerCategorias(),
      marcas: this.marcaService.obtenerMarcas(),
      unidadesMedida: this.unidadMedidaService.obtenerUnidadesMedida()
    })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.cargandoClasificaciones.set(false))
      )
      .subscribe({
        next: resultado => {
          this.categorias.set(resultado.categorias);
          this.marcas.set(resultado.marcas);
          this.unidadesMedida.set(resultado.unidadesMedida);

          this.actualizarValidacionStock();
        },
        error: () => {
          this.errorClasificaciones.set(
            'No se pudieron cargar los datos de clasificación. Intente nuevamente.'
          );
        }
      });
  }

  reintentarClasificaciones(): void {
    this.cargarClasificaciones();
  }

  get controles() {
    return this.formulario.controls;
  }

  campoInvalido(
    campo: keyof typeof this.formulario.controls
  ): boolean {
    const control = this.formulario.controls[campo];

    return control.invalid &&
      (control.dirty || control.touched);
  }

  guardarProducto(): void {
  if (
    this.guardando() ||
    this.cargandoClasificaciones() ||
    this.errorClasificaciones()
  ) {
    return;
  }

  this.errorGuardado.set(null);

  if (this.formulario.invalid) {
    this.formulario.markAllAsTouched();
    return;
  }

  const valores = this.formulario.getRawValue();

  const nuevoProducto: CrearProducto = {
    nombre: valores.nombre.trim(),
    descripcion: valores.descripcion.trim(),
    codigoSku: valores.codigoSku.trim() || null,
    precio: valores.precio,
    stock: valores.stock,
    stockMinimo: valores.stockMinimo,
    categoriaId: valores.categoriaId,
    marcaId: valores.marcaId,
    unidadMedidaId: valores.unidadMedidaId
  };

  this.guardando.set(true);

  this.productoService.crearProducto(nuevoProducto)
    .pipe(
      takeUntilDestroyed(this.destroyRef),
      finalize(() => this.guardando.set(false))
    )
    .subscribe({
      next: producto => {
        this.productoCreado.emit(producto);
      },
      error: (error: HttpErrorResponse) => {
        this.errorGuardado.set(
          this.obtenerMensajeErrorGuardado(error)
        );
      }
    });
}
private obtenerMensajeErrorGuardado(
  error: HttpErrorResponse
): string {
  const respuesta = error.error;

  let mensajeBackend = '';

  if (typeof respuesta === 'string') {
    mensajeBackend = respuesta.trim();
  } else if (respuesta && typeof respuesta === 'object') {
    if (typeof respuesta.mensaje === 'string') {
      mensajeBackend = respuesta.mensaje.trim();
    } else if (typeof respuesta.message === 'string') {
      mensajeBackend = respuesta.message.trim();
    } else if (respuesta.errors) {
      mensajeBackend = Object.values(respuesta.errors)
        .flat()
        .filter(
          (mensaje): mensaje is string =>
            typeof mensaje === 'string'
        )
        .join(' ');
    }
  }

  switch (error.status) {
    case 0:
      return 'Se perdió la conexión con el servidor. Verificá si el producto fue registrado antes de volver a intentarlo.';

    case 400:
      return mensajeBackend ||
        'Los datos ingresados no son válidos. Revisá el formulario.';

    case 401:
      return 'Tu sesión no es válida o ha expirado. Iniciá sesión nuevamente.';

    case 403:
      return 'No tenés permisos para registrar productos.';

    case 409:
      return mensajeBackend ||
        'Existe un conflicto con los datos ingresados. Verificá que el código SKU no esté registrado.';

    case 500:
      return 'Ocurrió un error interno en el servidor.';

    default:
      return 'No se pudo registrar el producto. Intente nuevamente.';
  }
}

  limpiarFormulario(): void {
    if (this.guardando()) {
      return;
    }

    this.errorGuardado.set(null);

    this.formulario.reset({
      nombre: '',
      descripcion: '',
      codigoSku: '',
      precio: 0,
      stock: 0,
      stockMinimo: 5,
      categoriaId: null,
      marcaId: null,
      unidadMedidaId: null
    });

    this.actualizarValidacionStock();
  }
  tieneCambiosSinGuardar(): boolean {
  return this.formulario.dirty;
}
}