import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError, Subject } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { UnidadesMedidaComponent } from './unidades-medida.component';
import { UnidadMedidaService } from '../../core/services/unidad-medida.service';
import { UnidadMedida } from '../../models/unidad-medida.model';

describe('UnidadesMedidaComponent', () => {
  let component: UnidadesMedidaComponent;
  let fixture: ComponentFixture<UnidadesMedidaComponent>;

  const unidades: UnidadMedida[] = [
    {
      id: 1,
      nombre: 'Unidad',
      abreviatura: 'un',
      permiteFracciones: false
    },
    {
      id: 2,
      nombre: 'Kilogramo',
      abreviatura: 'kg',
      permiteFracciones: true
    },
    {
      id: 3,
      nombre: 'Metro cúbico',
      abreviatura: 'm³',
      permiteFracciones: true
    },
    {
      id: 4,
      nombre: 'Caja',
      abreviatura: 'caja',
      permiteFracciones: false
    }
  ];

  const servicioMock = {
    obtenerUnidadesMedida: vi.fn(),
    obtenerUnidadMedidaPorId: vi.fn(),
    crearUnidadMedida: vi.fn(),
    actualizarUnidadMedida: vi.fn(),
    eliminarUnidadMedida: vi.fn()
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    servicioMock.obtenerUnidadesMedida.mockReturnValue(of(unidades));
    servicioMock.eliminarUnidadMedida.mockReturnValue(of(undefined));

    await TestBed.configureTestingModule({
      imports: [UnidadesMedidaComponent],
      providers: [
        {
          provide: UnidadMedidaService,
          useValue: servicioMock
        }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(UnidadesMedidaComponent);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('debe crear el componente', () => {
    expect(component).toBeTruthy();
  });

  it('debe cargar las unidades al inicializar', () => {
    expect(servicioMock.obtenerUnidadesMedida).toHaveBeenCalledTimes(1);
    expect(component.unidades()).toEqual(unidades);
  });

  it('debe calcular el total de unidades', () => {
    expect(component.totalUnidades()).toBe(4);
  });

  it('debe calcular las unidades con fracciones', () => {
    expect(component.totalConFracciones()).toBe(2);
  });

  it('debe calcular las unidades sin fracciones', () => {
    expect(component.totalSinFracciones()).toBe(2);
  });

  it('debe ordenar las unidades alfabéticamente', () => {
    expect(component.unidadesFiltradas().map(u => u.nombre)).toEqual([
      'Caja',
      'Kilogramo',
      'Metro cúbico',
      'Unidad'
    ]);
  });

  it('debe buscar por nombre', () => {
    component.cambiarBusqueda('Kilogramo');

    expect(component.totalFiltradas()).toBe(1);
    expect(component.unidadesFiltradas()[0].id).toBe(2);
  });

  it('debe buscar por abreviatura', () => {
    component.cambiarBusqueda('kg');

    expect(component.totalFiltradas()).toBe(1);
    expect(component.unidadesFiltradas()[0].id).toBe(2);
  });

  it('debe buscar sin distinguir mayúsculas', () => {
    component.cambiarBusqueda('KILOGRAMO');

    expect(component.totalFiltradas()).toBe(1);
  });

  it('debe buscar sin distinguir acentos', () => {
    component.cambiarBusqueda('metro cubico');

    expect(component.totalFiltradas()).toBe(1);
    expect(component.unidadesFiltradas()[0].id).toBe(3);
  });

  it('debe devolver un listado vacío si no hay coincidencias', () => {
    component.cambiarBusqueda('Inexistente');

    expect(component.totalFiltradas()).toBe(0);
  });

  it('debe filtrar unidades con fracciones', () => {
    component.cambiarFiltroFracciones('con-fracciones');

    expect(component.totalFiltradas()).toBe(2);
    expect(
      component.unidadesFiltradas().every(u => u.permiteFracciones)
    ).toBe(true);
  });

  it('debe filtrar unidades sin fracciones', () => {
    component.cambiarFiltroFracciones('sin-fracciones');

    expect(component.totalFiltradas()).toBe(2);
    expect(
      component.unidadesFiltradas().every(u => !u.permiteFracciones)
    ).toBe(true);
  });

  it('debe combinar búsqueda y filtro', () => {
    component.cambiarBusqueda('kg');
    component.cambiarFiltroFracciones('con-fracciones');

    expect(component.totalFiltradas()).toBe(1);
  });

  it('debe limpiar todos los filtros', () => {
    component.cambiarBusqueda('kg');
    component.cambiarFiltroFracciones('con-fracciones');

    component.limpiarFiltros();

    expect(component.busqueda()).toBe('');
    expect(component.filtroFracciones()).toBe('todas');
    expect(component.totalFiltradas()).toBe(4);
    expect(component.paginaActual()).toBe(1);
  });

  it('debe cambiar el tamaño de página', () => {
    component.cambiarTamanoPagina(5);

    expect(component.tamanoPagina()).toBe(5);
    expect(component.paginaActual()).toBe(1);
  });

  it('debe rechazar tamaños de página inválidos', () => {
    component.cambiarTamanoPagina(99);

    expect(component.tamanoPagina()).toBe(10);
  });

  it('debe calcular correctamente la paginación', () => {
    component.unidades.set(
      Array.from({ length: 12 }, (_, index) => ({
        id: index + 1,
        nombre: `Unidad ${index + 1}`,
        abreviatura: `u${index + 1}`,
        permiteFracciones: false
      }))
    );

    component.cambiarTamanoPagina(5);

    expect(component.totalPaginas()).toBe(3);
    expect(component.unidadesPaginadas().length).toBe(5);

    component.paginaSiguiente();

    expect(component.paginaActual()).toBe(2);
    expect(component.registroInicial()).toBe(6);
    expect(component.registroFinal()).toBe(10);

    component.paginaSiguiente();

    expect(component.unidadesPaginadas().length).toBe(2);
    expect(component.registroFinal()).toBe(12);

    component.paginaAnterior();

    expect(component.paginaActual()).toBe(2);
  });

  it('debe impedir navegar a páginas inválidas', () => {
    component.irAPagina(0);
    component.irAPagina(99);

    expect(component.paginaActual()).toBe(1);
  });

  it('debe calcular los registros cuando no hay resultados', () => {
    component.cambiarBusqueda('Inexistente');

    expect(component.registroInicial()).toBe(0);
    expect(component.registroFinal()).toBe(0);
    expect(component.totalPaginas()).toBe(1);
  });

  it('debe abrir el formulario de creación', () => {
    component.abrirFormulario();

    expect(component.formularioAbierto()).toBe(true);
    expect(component.unidadSeleccionada()).toBeNull();
  });

  it('debe abrir el formulario de edición', () => {
    component.editarUnidad(unidades[0]);

    expect(component.formularioAbierto()).toBe(true);
    expect(component.unidadSeleccionada()).toEqual(unidades[0]);
  });

  it('debe cerrar el formulario', () => {
    component.editarUnidad(unidades[0]);
    component.alCerrarFormulario();

    expect(component.formularioAbierto()).toBe(false);
    expect(component.unidadSeleccionada()).toBeNull();
  });

  it('debe recargar el listado después de crear una unidad', () => {
    component.abrirFormulario();
    component.alUnidadCreada();

    expect(component.formularioAbierto()).toBe(false);
    expect(component.mensajeExito()).toBe(
      'Unidad de medida creada correctamente.'
    );
    expect(servicioMock.obtenerUnidadesMedida).toHaveBeenCalledTimes(2);
  });

  it('debe recargar el listado después de actualizar una unidad', () => {
    component.editarUnidad(unidades[0]);
    component.alUnidadActualizada();

    expect(component.formularioAbierto()).toBe(false);
    expect(component.mensajeExito()).toBe(
      'Unidad de medida actualizada correctamente.'
    );
    expect(servicioMock.obtenerUnidadesMedida).toHaveBeenCalledTimes(2);
  });

  it('debe cerrar el mensaje de éxito', () => {
    component.mensajeExito.set('Operación exitosa');
    component.cerrarMensajeExito();

    expect(component.mensajeExito()).toBeNull();
  });

  it('debe eliminar una unidad después de confirmar', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    component.eliminarUnidad(unidades[0]);

    expect(servicioMock.eliminarUnidadMedida).toHaveBeenCalledWith(1);
    expect(component.mensajeExito()).toBe(
      'Unidad de medida eliminada correctamente.'
    );
    expect(component.eliminando()).toBeNull();
  });

  it('no debe eliminar una unidad si se cancela la confirmación', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);

    component.eliminarUnidad(unidades[0]);

    expect(servicioMock.eliminarUnidadMedida).not.toHaveBeenCalled();
  });

  it('debe manejar el conflicto al eliminar una unidad asociada', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    servicioMock.eliminarUnidadMedida.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 409,
        error: 'La unidad tiene productos asociados.'
      }))
    );

    component.eliminarUnidad(unidades[0]);

    expect(component.errorEliminacion()).toBe(
      'La unidad tiene productos asociados.'
    );
    expect(component.eliminando()).toBeNull();
  });

  it('debe cerrar el error de eliminación', () => {
    component.errorEliminacion.set('Error de eliminación');
    component.cerrarErrorEliminacion();

    expect(component.errorEliminacion()).toBeNull();
  });

  it('debe impedir eliminaciones simultáneas', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    const respuesta = new Subject<void>();

    servicioMock.eliminarUnidadMedida.mockReturnValue(respuesta);

    component.eliminarUnidad(unidades[0]);
    component.eliminarUnidad(unidades[1]);

    expect(servicioMock.eliminarUnidadMedida).toHaveBeenCalledTimes(1);
    expect(component.eliminando()).toBe(1);

    respuesta.next(undefined);
    respuesta.complete();

    expect(component.eliminando()).toBeNull();
  });

  it('debe manejar un error de conexión', () => {
    servicioMock.obtenerUnidadesMedida.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 0 }))
    );

    component.cargarUnidades();

    expect(component.error()).toBe(
      'No se pudo establecer conexión con el servidor.'
    );
    expect(component.cargando()).toBe(false);
  });

  it('debe manejar un error de sesión expirada', () => {
    servicioMock.obtenerUnidadesMedida.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 401 }))
    );

    component.cargarUnidades();

    expect(component.error()).toBe('Su sesión ha expirado.');
  });

  it('debe manejar un error de permisos', () => {
    servicioMock.obtenerUnidadesMedida.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 403 }))
    );

    component.cargarUnidades();

    expect(component.error()).toBe(
      'No tiene permisos para realizar esta operación.'
    );
  });

  it('debe manejar errores inesperados', () => {
    servicioMock.obtenerUnidadesMedida.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 500 }))
    );

    component.cargarUnidades();

    expect(component.error()).toBe(
      'Ocurrió un error inesperado. Intente nuevamente.'
    );
  });

  it('debe impedir cargas simultáneas', () => {
    const respuesta = new Subject<UnidadMedida[]>();

    servicioMock.obtenerUnidadesMedida.mockReturnValue(respuesta);

    component.cargarUnidades();
    component.cargarUnidades();

    expect(component.cargando()).toBe(true);
    expect(servicioMock.obtenerUnidadesMedida).toHaveBeenCalledTimes(2);

    respuesta.next(unidades);
    respuesta.complete();

    expect(component.cargando()).toBe(false);
  });
});