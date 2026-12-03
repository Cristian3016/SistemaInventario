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

import { MarcasComponent } from './marcas.component';
import { MarcaService } from '../../core/services/marca.service';
import { Marca } from '../../models/marca.model';

describe('MarcasComponent', () => {
  let component: MarcasComponent;
  let fixture: ComponentFixture<MarcasComponent>;

  const marcas: Marca[] = [
    {
      id: 1,
      nombre: 'Bosch',
      descripcion: 'Herramientas eléctricas'
    },
    {
      id: 2,
      nombre: 'Makita',
      descripcion: 'Herramientas profesionales'
    },
    {
      id: 3,
      nombre: 'DeWalt',
      descripcion: 'Herramientas industriales'
    },
    {
      id: 4,
      nombre: 'Stanley',
      descripcion: ''
    },
    {
      id: 5,
      nombre: 'Truper'
    }
  ];

  const marcaServiceMock = {
    obtenerMarcas: vi.fn(),
    obtenerMarcaPorId: vi.fn(),
    crearMarca: vi.fn(),
    actualizarMarca: vi.fn(),
    eliminarMarca: vi.fn()
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    marcaServiceMock.obtenerMarcas.mockReturnValue(
      of([...marcas])
    );

    marcaServiceMock.eliminarMarca.mockReturnValue(
      of(undefined)
    );

    await TestBed.configureTestingModule({
      imports: [MarcasComponent],
      providers: [
        {
          provide: MarcaService,
          useValue: marcaServiceMock
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(MarcasComponent);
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

  it('debería cargar las marcas al iniciar', () => {
    expect(marcaServiceMock.obtenerMarcas)
      .toHaveBeenCalledOnce();

    expect(component.marcas().length).toBe(5);
  });

  it('debería calcular el total de marcas', () => {
    expect(component.totalMarcas()).toBe(5);
  });

  it('debería calcular las marcas con descripción', () => {
    expect(component.totalMarcasConDescripcion()).toBe(3);
  });

  it('debería calcular las marcas sin descripción', () => {
    expect(component.totalMarcasSinDescripcion()).toBe(2);
  });

  it('debería considerar vacías las descripciones con espacios', () => {
    component.marcas.set([
      ...marcas,
      {
        id: 6,
        nombre: 'Marca adicional',
        descripcion: '   '
      }
    ]);

    expect(component.totalMarcasConDescripcion()).toBe(3);
    expect(component.totalMarcasSinDescripcion()).toBe(3);
  });

  it('debería ordenar las marcas alfabéticamente', () => {
    expect(
      component.marcasFiltradas().map(marca => marca.nombre)
    ).toEqual([
      'Bosch',
      'DeWalt',
      'Makita',
      'Stanley',
      'Truper'
    ]);
  });

  it('debería buscar marcas por nombre', () => {
    component.actualizarBusqueda('Makita');

    expect(component.marcasFiltradas().length).toBe(1);
    expect(component.marcasFiltradas()[0].id).toBe(2);
  });

  it('debería buscar sin distinguir mayúsculas', () => {
    component.actualizarBusqueda('BOSCH');

    expect(component.marcasFiltradas().length).toBe(1);
    expect(component.marcasFiltradas()[0].id).toBe(1);
  });

  it('debería buscar marcas por descripción', () => {
    component.actualizarBusqueda('industriales');

    expect(component.marcasFiltradas().length).toBe(1);
    expect(component.marcasFiltradas()[0].id).toBe(3);
  });

  it('debería buscar sin distinguir acentos', () => {
    component.actualizarBusqueda('electricas');

    expect(component.marcasFiltradas().length).toBe(1);
    expect(component.marcasFiltradas()[0].id).toBe(1);
  });

  it('debería ignorar espacios adicionales en la búsqueda', () => {
    component.actualizarBusqueda('  Bosch  ');

    expect(component.marcasFiltradas().length).toBe(1);
    expect(component.marcasFiltradas()[0].id).toBe(1);
  });

  it('debería devolver un listado vacío sin coincidencias', () => {
    component.actualizarBusqueda('Marca inexistente');

    expect(component.marcasFiltradas()).toEqual([]);
    expect(component.totalMarcasFiltradas()).toBe(0);
    expect(component.primerResultado()).toBe(0);
    expect(component.ultimoResultado()).toBe(0);
  });

  it('debería detectar una búsqueda activa', () => {
    expect(component.hayBusquedaActiva()).toBe(false);

    component.actualizarBusqueda('Bosch');

    expect(component.hayBusquedaActiva()).toBe(true);
  });

  it('debería limpiar la búsqueda', () => {
    component.actualizarBusqueda('Bosch');
    component.limpiarBusqueda();

    expect(component.busqueda()).toBe('');
    expect(component.marcasFiltradas().length).toBe(5);
    expect(component.paginaActual()).toBe(1);
  });

  it('debería cambiar el tamaño de página', () => {
    component.cambiarTamanoPagina(5);

    expect(component.tamanoPagina()).toBe(5);
    expect(component.paginaActual()).toBe(1);
  });

  it('debería rechazar tamaños de página inválidos', () => {
    component.cambiarTamanoPagina(999);

    expect(component.tamanoPagina()).toBe(10);
  });

  it('debería navegar correctamente entre páginas', () => {
    const registros: Marca[] = Array.from(
      { length: 12 },
      (_, index) => ({
        id: index + 1,
        nombre: `Marca ${index + 1}`,
        descripcion: ''
      })
    );

    component.marcas.set(registros);
    component.cambiarTamanoPagina(5);

    expect(component.totalPaginas()).toBe(3);

    component.paginaSiguiente();
    expect(component.paginaActual()).toBe(2);

    component.ultimaPagina();
    expect(component.paginaActual()).toBe(3);

    expect(component.marcasPaginadas().length).toBe(2);

    component.paginaAnterior();
    expect(component.paginaActual()).toBe(2);

    component.primeraPagina();
    expect(component.paginaActual()).toBe(1);
  });

  it('debería rechazar números de página inválidos', () => {
    component.irAPagina(0);
    component.irAPagina(999);
    component.irAPagina(1.5);

    expect(component.paginaActual()).toBe(1);
  });

  it('debería abrir el formulario de creación', () => {
    component.abrirFormulario();

    expect(component.formularioAbierto()).toBe(true);
    expect(component.marcaSeleccionada()).toBeNull();
  });

  it('debería cerrar el formulario', () => {
    component.abrirFormulario();
    component.alCerrarFormulario();

    expect(component.formularioAbierto()).toBe(false);
    expect(component.marcaSeleccionada()).toBeNull();
  });

  it('debería abrir el formulario de edición', () => {
    component.editarMarca(marcas[0]);

    expect(component.formularioAbierto()).toBe(true);
    expect(component.marcaSeleccionada()).toEqual(marcas[0]);
  });

  it('debería recargar el listado después de crear una marca', () => {
    component.abrirFormulario();

    component.alMarcaCreada({
      id: 6,
      nombre: 'Marca nueva',
      descripcion: 'Descripción de prueba'
    });

    expect(component.formularioAbierto()).toBe(false);

    expect(component.mensajeExito())
      .toContain('se creó correctamente');

    expect(marcaServiceMock.obtenerMarcas)
      .toHaveBeenCalledTimes(2);
  });

  it('debería recargar el listado después de editar una marca', () => {
    component.editarMarca(marcas[0]);

    component.alMarcaActualizada({
      ...marcas[0],
      nombre: 'Bosch Professional'
    });

    expect(component.formularioAbierto()).toBe(false);
    expect(component.marcaSeleccionada()).toBeNull();

    expect(component.mensajeExito())
      .toContain('se actualizó correctamente');

    expect(marcaServiceMock.obtenerMarcas)
      .toHaveBeenCalledTimes(2);
  });

  it('debería impedir abrir el formulario durante una eliminación', () => {
    component.eliminando.set(true);

    component.abrirFormulario();

    expect(component.formularioAbierto()).toBe(false);
  });

  it('debería cancelar la eliminación si el usuario no confirma', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);

    component.eliminarMarca(marcas[0]);

    expect(marcaServiceMock.eliminarMarca)
      .not.toHaveBeenCalled();
  });

  it('debería eliminar una marca correctamente', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    marcaServiceMock.obtenerMarcas.mockReturnValue(
      of(marcas.filter(marca => marca.id !== 5))
    );

    component.eliminarMarca(marcas[4]);

    expect(marcaServiceMock.eliminarMarca)
      .toHaveBeenCalledWith(5);

    expect(component.mensajeExito())
      .toContain('se eliminó correctamente');

    expect(component.totalMarcas()).toBe(4);
  });

  it('debería impedir eliminaciones simultáneas', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    const respuesta = new Subject<void>();

    marcaServiceMock.eliminarMarca.mockReturnValue(
      respuesta.asObservable()
    );

    component.eliminarMarca(marcas[0]);
    component.eliminarMarca(marcas[0]);

    expect(component.eliminando()).toBe(true);

    expect(marcaServiceMock.eliminarMarca)
      .toHaveBeenCalledOnce();

    respuesta.next();
    respuesta.complete();

    expect(component.eliminando()).toBe(false);
  });

  it('debería impedir eliminar mientras el formulario está abierto', () => {
    const confirmSpy = vi.spyOn(window, 'confirm')
      .mockReturnValue(true);

    component.abrirFormulario();
    component.eliminarMarca(marcas[0]);

    expect(confirmSpy).not.toHaveBeenCalled();

    expect(marcaServiceMock.eliminarMarca)
      .not.toHaveBeenCalled();
  });

  it('debería manejar conflictos por productos asociados', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    marcaServiceMock.eliminarMarca.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({
          status: 409,
          error: 'No se puede eliminar una marca que tiene productos asociados.'
        })
      )
    );

    component.eliminarMarca(marcas[0]);

    expect(component.errorEliminacion()).toBe(
      'No se puede eliminar una marca que tiene productos asociados.'
    );

    expect(component.eliminando()).toBe(false);
    expect(component.totalMarcas()).toBe(5);
  });

  it('debería manejar errores de permisos al eliminar', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    marcaServiceMock.eliminarMarca.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({
          status: 403
        })
      )
    );

    component.eliminarMarca(marcas[0]);

    expect(component.errorEliminacion()).toBe(
      'No tienes permisos para eliminar marcas.'
    );
  });

  it('debería cerrar la notificación de error', () => {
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
    marcaServiceMock.obtenerMarcas.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({
          status: 0
        })
      )
    );

    component.cargarMarcas();

    expect(component.error()).toBe(
      'No se pudo establecer conexión con el servidor.'
    );

    expect(component.cargando()).toBe(false);
  });

  it('debería manejar errores de permisos al cargar', () => {
    marcaServiceMock.obtenerMarcas.mockReturnValue(
      throwError(() =>
        new HttpErrorResponse({
          status: 403
        })
      )
    );

    component.cargarMarcas();

    expect(component.error()).toBe(
      'No tienes permisos para consultar las marcas.'
    );
  });

  it('debería impedir solicitudes simultáneas de carga', () => {
    const respuesta = new Subject<Marca[]>();

    marcaServiceMock.obtenerMarcas.mockReturnValue(
      respuesta.asObservable()
    );

    component.cargarMarcas();
    component.cargarMarcas();

    expect(component.cargando()).toBe(true);

    expect(marcaServiceMock.obtenerMarcas)
      .toHaveBeenCalledTimes(2);

    respuesta.next(marcas);
    respuesta.complete();

    expect(component.cargando()).toBe(false);
  });
});