import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError, Subject } from 'rxjs';
import {
  afterEach,
  beforeEach,
  describe,
  expect,
  it,
  vi
} from 'vitest';

import { CategoriasComponent } from './categorias.component';
import { CategoriaService } from '../../core/services/categoria.service';
import { Categoria } from '../../models/categoria.model';

describe('CategoriasComponent', () => {
  let component: CategoriasComponent;
  let fixture: ComponentFixture<CategoriasComponent>;

  const categorias: Categoria[] = [
    {
      id: 1,
      nombre: 'Herramientas',
      descripcion: 'Herramientas generales',
      categoriaPadreId: null
    },
    {
      id: 2,
      nombre: 'Herramientas eléctricas',
      descripcion: 'Taladros y amoladoras',
      categoriaPadreId: 1
    },
    {
      id: 3,
      nombre: 'Pinturas',
      descripcion: 'Pinturas y accesorios',
      categoriaPadreId: null
    },
    {
      id: 4,
      nombre: 'Electrónica',
      descripcion: 'Productos electrónicos',
      categoriaPadreId: null
    },
    {
      id: 5,
      nombre: 'Componentes electrónicos',
      descripcion: 'Componentes y repuestos',
      categoriaPadreId: 4
    }
  ];

  const categoriaServiceMock = {
    obtenerCategorias: vi.fn(),
    obtenerCategoriaPorId: vi.fn(),
    crearCategoria: vi.fn(),
    actualizarCategoria: vi.fn(),
    eliminarCategoria: vi.fn()
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    categoriaServiceMock.obtenerCategorias
      .mockReturnValue(of([...categorias]));

    categoriaServiceMock.eliminarCategoria
      .mockReturnValue(of(undefined));

    await TestBed.configureTestingModule({
      imports: [CategoriasComponent],
      providers: [
        {
          provide: CategoriaService,
          useValue: categoriaServiceMock
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(CategoriasComponent);
    component = fixture.componentInstance;

    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('debería crear el componente', () => {
    expect(component).toBeTruthy();
  });

  it('debería cargar las categorías al iniciar', () => {
    expect(categoriaServiceMock.obtenerCategorias)
      .toHaveBeenCalledOnce();

    expect(component.categorias().length).toBe(5);
  });

  it('debería calcular el total de categorías', () => {
    expect(component.totalCategorias()).toBe(5);
  });

  it('debería calcular las categorías principales', () => {
    expect(component.totalCategoriasPrincipales()).toBe(3);
  });

  it('debería calcular las subcategorías', () => {
    expect(component.totalSubcategorias()).toBe(2);
  });

  it('debería buscar categorías por nombre', () => {
    component.actualizarBusqueda('Pinturas');

    expect(component.categoriasFiltradas().length).toBe(1);
    expect(component.categoriasFiltradas()[0].id).toBe(3);
  });

  it('debería buscar categorías sin distinguir mayúsculas', () => {
    component.actualizarBusqueda('PINTURAS');

    expect(component.categoriasFiltradas().length).toBe(1);
  });

  it('debería buscar categorías sin distinguir acentos', () => {
    component.actualizarBusqueda('Electronica');

    const resultados = component.categoriasFiltradas();

    expect(resultados.some(c => c.id === 4)).toBe(true);
    expect(resultados.some(c => c.id === 5)).toBe(true);
  });

  it('debería buscar categorías por descripción', () => {
    component.actualizarBusqueda('amoladoras');

    expect(component.categoriasFiltradas().length).toBe(1);
    expect(component.categoriasFiltradas()[0].id).toBe(2);
  });

  it('debería buscar por nombre de categoría padre', () => {
    component.actualizarBusqueda('Herramientas');

    expect(component.categoriasFiltradas().length).toBe(2);
  });

  it('debería filtrar categorías principales', () => {
    component.actualizarFiltroTipo('principales');

    expect(component.categoriasFiltradas().length).toBe(3);

    expect(
      component.categoriasFiltradas().every(
        c => c.categoriaPadreId === null
      )
    ).toBe(true);
  });

  it('debería filtrar subcategorías', () => {
    component.actualizarFiltroTipo('subcategorias');

    expect(component.categoriasFiltradas().length).toBe(2);

    expect(
      component.categoriasFiltradas().every(
        c => c.categoriaPadreId !== null
      )
    ).toBe(true);
  });

  it('debería combinar búsqueda y filtro', () => {
    component.actualizarBusqueda('Electronica');
    component.actualizarFiltroTipo('subcategorias');

    expect(component.categoriasFiltradas().length).toBe(1);
    expect(component.categoriasFiltradas()[0].id).toBe(5);
  });

  it('debería limpiar la búsqueda', () => {
    component.actualizarBusqueda('Pinturas');
    component.limpiarBusqueda();

    expect(component.busqueda()).toBe('');
    expect(component.categoriasFiltradas().length).toBe(5);
  });

  it('debería limpiar todos los filtros', () => {
    component.actualizarBusqueda('Herramientas');
    component.actualizarFiltroTipo('principales');

    component.limpiarFiltros();

    expect(component.busqueda()).toBe('');
    expect(component.filtroTipo()).toBe('todas');
    expect(component.categoriasFiltradas().length).toBe(5);
  });

  it('debería detectar filtros activos', () => {
    expect(component.hayFiltrosActivos()).toBe(false);

    component.actualizarBusqueda('Pinturas');

    expect(component.hayFiltrosActivos()).toBe(true);
  });

  it('debería obtener el nombre de la categoría padre', () => {
    expect(component.obtenerNombreCategoriaPadre(1))
      .toBe('Herramientas');
  });

  it('debería identificar categorías sin padre', () => {
    expect(component.obtenerNombreCategoriaPadre(null))
      .toBe('Sin categoría padre');
  });

  it('debería manejar categorías padre inexistentes', () => {
    expect(component.obtenerNombreCategoriaPadre(999))
      .toBe('Categoría no encontrada');
  });

  it('debería cambiar la cantidad de registros por página', () => {
    component.cambiarTamanoPagina(5);

    expect(component.tamanoPagina()).toBe(5);
    expect(component.paginaActual()).toBe(1);
  });

  it('debería rechazar tamaños de página inválidos', () => {
    component.cambiarTamanoPagina(999);

    expect(component.tamanoPagina()).toBe(10);
  });

  it('debería navegar entre páginas', () => {
    const registros: Categoria[] = Array.from(
      { length: 12 },
      (_, index) => ({
        id: index + 1,
        nombre: `Categoria ${index + 1}`,
        descripcion: '',
        categoriaPadreId: null
      })
    );

    component.categorias.set(registros);
    component.cambiarTamanoPagina(5);

    expect(component.totalPaginas()).toBe(3);

    component.paginaSiguiente();
    expect(component.paginaActual()).toBe(2);

    component.ultimaPagina();
    expect(component.paginaActual()).toBe(3);

    expect(component.categoriasPaginadas().length).toBe(2);

    component.paginaAnterior();
    expect(component.paginaActual()).toBe(2);

    component.primeraPagina();
    expect(component.paginaActual()).toBe(1);
  });

  it('debería abrir el formulario de creación', () => {
    component.abrirFormulario();

    expect(component.formularioAbierto()).toBe(true);
    expect(component.categoriaSeleccionada()).toBeNull();
  });

  it('debería cerrar el formulario', () => {
    component.abrirFormulario();
    component.alCerrarFormulario();

    expect(component.formularioAbierto()).toBe(false);
  });

  it('debería recargar el listado después de crear una categoría', () => {
    component.abrirFormulario();
    component.alCategoriaCreada(categorias[0]);

    expect(component.formularioAbierto()).toBe(false);

    expect(component.mensajeExito())
      .toContain('se creó correctamente');

    expect(categoriaServiceMock.obtenerCategorias)
      .toHaveBeenCalledTimes(2);
  });

  it('debería abrir el formulario de edición', () => {
    component.editarCategoria(categorias[0]);

    expect(component.formularioAbierto()).toBe(true);

    expect(component.categoriaSeleccionada())
      .toEqual(categorias[0]);
  });

  it('debería recargar el listado después de editar', () => {
    component.editarCategoria(categorias[0]);

    component.alCategoriaActualizada({
      ...categorias[0],
      nombre: 'Herramientas profesionales'
    });

    expect(component.formularioAbierto()).toBe(false);
    expect(component.categoriaSeleccionada()).toBeNull();

    expect(component.mensajeExito())
      .toContain('se actualizó correctamente');

    expect(categoriaServiceMock.obtenerCategorias)
      .toHaveBeenCalledTimes(2);
  });

  it('debería impedir eliminar categorías con subcategorías', () => {
    const confirmSpy = vi.spyOn(window, 'confirm')
      .mockReturnValue(true);

    component.eliminarCategoria(categorias[0]);

    expect(component.errorEliminacion()).toBe(
      'No se puede eliminar una categoría que tiene subcategorías asociadas.'
    );

    expect(confirmSpy).not.toHaveBeenCalled();

    expect(categoriaServiceMock.eliminarCategoria)
      .not.toHaveBeenCalled();
  });

  it('debería cancelar la eliminación si el usuario no confirma', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);

    component.eliminarCategoria(categorias[2]);

    expect(categoriaServiceMock.eliminarCategoria)
      .not.toHaveBeenCalled();
  });

  it('debería eliminar una categoría sin dependencias', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    categoriaServiceMock.obtenerCategorias.mockReturnValue(
      of(categorias.filter(c => c.id !== 3))
    );

    component.eliminarCategoria(categorias[2]);

    expect(categoriaServiceMock.eliminarCategoria)
      .toHaveBeenCalledWith(3);

    expect(component.mensajeExito())
      .toContain('se eliminó correctamente');

    expect(component.totalCategorias()).toBe(4);
  });

  it('debería impedir eliminaciones simultáneas', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    const respuesta = new Subject<void>();

    categoriaServiceMock.eliminarCategoria
      .mockReturnValue(respuesta.asObservable());

    component.eliminarCategoria(categorias[2]);
    component.eliminarCategoria(categorias[2]);

    expect(component.eliminando()).toBe(true);

    expect(categoriaServiceMock.eliminarCategoria)
      .toHaveBeenCalledOnce();

    respuesta.next();
    respuesta.complete();

    expect(component.eliminando()).toBe(false);
  });

  it('debería manejar conflictos al eliminar categorías', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    categoriaServiceMock.eliminarCategoria.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({
          status: 409,
          error: 'La categoría tiene productos asociados.'
        })
      )
    );

    component.eliminarCategoria(categorias[2]);

    expect(component.errorEliminacion())
      .toBe('La categoría tiene productos asociados.');

    expect(component.eliminando()).toBe(false);
  });

  it('debería cerrar la notificación de eliminación', () => {
    component.errorEliminacion.set('Error de prueba');

    component.cerrarErrorEliminacion();

    expect(component.errorEliminacion()).toBeNull();
  });

  it('debería cerrar la notificación de éxito', () => {
    component.mensajeExito.set('Operación exitosa');

    component.cerrarMensajeExito();

    expect(component.mensajeExito()).toBeNull();
  });

  it('debería manejar errores de conexión al cargar', () => {
    categoriaServiceMock.obtenerCategorias.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({
          status: 0
        })
      )
    );

    component.cargarCategorias();

    expect(component.error()).toBe(
      'No se pudo establecer conexión con el servidor.'
    );

    expect(component.cargando()).toBe(false);
  });

  it('debería manejar errores de permisos al cargar', () => {
    categoriaServiceMock.obtenerCategorias.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({
          status: 403
        })
      )
    );

    component.cargarCategorias();

    expect(component.error()).toBe(
      'No tienes permisos para consultar las categorías.'
    );
  });
});