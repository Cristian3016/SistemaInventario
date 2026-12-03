import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { of, throwError, Subject } from 'rxjs';
import {
  describe,
  it,
  expect,
  beforeEach,
  afterEach,
  vi
} from 'vitest';

import { ProveedoresComponent } from './proveedores.component';
import { ProveedorService } from '../../core/services/proveedor.service';
import { Proveedor } from '../../models/proveedor.model';

describe('ProveedoresComponent', () => {
  let component: ProveedoresComponent;
  let fixture: ComponentFixture<ProveedoresComponent>;

  const proveedorActivo: Proveedor = {
    id: 1,
    razonSocial: 'Distribuidora Industrial SRL',
    nombreFantasia: 'Industrial',
    cuit: '30712345671',
    email: 'ventas@example.com',
    telefono: '3511234567',
    direccion: 'Córdoba',
    contacto: 'Juan Pérez',
    activo: true,
    fechaCreacion: '2026-12-03T00:00:00Z'
  };

  const proveedorInactivo: Proveedor = {
    ...proveedorActivo,
    id: 2,
    razonSocial: 'Ferretería Mayorista SA',
    nombreFantasia: 'Mayorista',
    cuit: null,
    email: null,
    telefono: null,
    direccion: null,
    contacto: null,
    activo: false
  };

  const proveedorServiceMock = {
    obtenerProveedores: vi.fn(),
    obtenerProveedorPorId: vi.fn(),
    crearProveedor: vi.fn(),
    actualizarProveedor: vi.fn(),
    activarProveedor: vi.fn(),
    desactivarProveedor: vi.fn()
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    proveedorServiceMock.obtenerProveedores.mockReturnValue(
      of([proveedorActivo, proveedorInactivo])
    );

    await TestBed.configureTestingModule({
      imports: [ProveedoresComponent],
      providers: [
        {
          provide: ProveedorService,
          useValue: proveedorServiceMock
        }
      ]
    })
      .overrideComponent(ProveedoresComponent, {
        set: {
          template: ''
        }
      })
      .compileComponents();

    fixture = TestBed.createComponent(ProveedoresComponent);
    component = fixture.componentInstance;

    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('debería crear el componente', () => {
    expect(component).toBeTruthy();
  });

  it('debería cargar los proveedores al iniciar', () => {
    expect(
      proveedorServiceMock.obtenerProveedores
    ).toHaveBeenCalledTimes(1);

    expect(component.proveedores().length).toBe(2);
  });

  it('debería calcular el total de proveedores', () => {
    expect(component.totalProveedores()).toBe(2);
  });

  it('debería calcular los proveedores activos', () => {
    expect(component.totalActivos()).toBe(1);
  });

  it('debería calcular los proveedores inactivos', () => {
    expect(component.totalInactivos()).toBe(1);
  });

  it('debería buscar por razón social', () => {
    component.cambiarBusqueda('Industrial');

    expect(component.proveedoresFiltrados()).toEqual([
      proveedorActivo
    ]);
  });

  it('debería buscar por nombre de fantasía', () => {
    component.cambiarBusqueda('Mayorista');

    expect(component.proveedoresFiltrados()).toEqual([
      proveedorInactivo
    ]);
  });

  it('debería buscar por CUIT', () => {
    component.cambiarBusqueda('30712345671');

    expect(component.totalFiltrados()).toBe(1);
  });

  it('debería buscar por correo electrónico', () => {
    component.cambiarBusqueda('ventas@example.com');

    expect(component.totalFiltrados()).toBe(1);
  });

  it('debería buscar por teléfono', () => {
    component.cambiarBusqueda('3511234567');

    expect(component.totalFiltrados()).toBe(1);
  });

  it('debería buscar por persona de contacto', () => {
    component.cambiarBusqueda('Juan Pérez');

    expect(component.totalFiltrados()).toBe(1);
  });

  it('debería ignorar mayúsculas y minúsculas', () => {
    component.cambiarBusqueda('INDUSTRIAL');

    expect(component.totalFiltrados()).toBe(1);
  });

  it('debería buscar sin distinguir acentos', () => {
    component.cambiarBusqueda('ferreteria');

    expect(component.proveedoresFiltrados()).toEqual([
      proveedorInactivo
    ]);
  });

  it('debería ignorar espacios externos en la búsqueda', () => {
    component.cambiarBusqueda('  Industrial  ');

    expect(component.totalFiltrados()).toBe(1);
  });

  it('debería retornar cero coincidencias', () => {
    component.cambiarBusqueda('Proveedor inexistente');

    expect(component.totalFiltrados()).toBe(0);
    expect(component.registroInicial()).toBe(0);
    expect(component.registroFinal()).toBe(0);
  });

  it('debería filtrar proveedores activos', () => {
    component.cambiarFiltroEstado('activos');

    expect(component.proveedoresFiltrados()).toEqual([
      proveedorActivo
    ]);
  });

  it('debería filtrar proveedores inactivos', () => {
    component.cambiarFiltroEstado('inactivos');

    expect(component.proveedoresFiltrados()).toEqual([
      proveedorInactivo
    ]);
  });

  it('debería rechazar filtros de estado inválidos', () => {
    component.cambiarFiltroEstado('incorrecto');

    expect(component.filtroEstado()).toBe('todos');
  });

  it('debería combinar búsqueda y estado', () => {
    component.cambiarBusqueda('Industrial');
    component.cambiarFiltroEstado('inactivos');

    expect(component.totalFiltrados()).toBe(0);
  });

  it('debería detectar filtros activos', () => {
    expect(component.hayFiltrosActivos()).toBe(false);

    component.cambiarBusqueda('Industrial');

    expect(component.hayFiltrosActivos()).toBe(true);
  });

  it('debería limpiar los filtros', () => {
    component.cambiarBusqueda('Industrial');
    component.cambiarFiltroEstado('activos');

    component.limpiarFiltros();

    expect(component.busqueda()).toBe('');
    expect(component.filtroEstado()).toBe('todos');
    expect(component.paginaActual()).toBe(1);
    expect(component.totalFiltrados()).toBe(2);
  });

  it('debería ordenar los proveedores por razón social', () => {
    component.proveedores.set([
      proveedorInactivo,
      proveedorActivo
    ]);

    expect(component.proveedoresFiltrados()[0]).toEqual(
      proveedorActivo
    );
  });

  it('debería utilizar diez registros por página inicialmente', () => {
    expect(component.tamanoPagina()).toBe(10);
  });

  it('debería cambiar el tamaño de página', () => {
    component.cambiarTamanoPagina(5);

    expect(component.tamanoPagina()).toBe(5);
    expect(component.paginaActual()).toBe(1);
  });

  it('debería rechazar tamaños de página inválidos', () => {
    component.cambiarTamanoPagina(99);

    expect(component.tamanoPagina()).toBe(10);
  });

  it('debería calcular correctamente la paginación', () => {
    component.proveedores.set(
      Array.from({ length: 25 }, (_, indice) => ({
        ...proveedorActivo,
        id: indice + 1,
        razonSocial: `Proveedor ${indice + 1}`
      }))
    );

    expect(component.totalPaginas()).toBe(3);
    expect(component.proveedoresPaginados().length).toBe(10);

    component.paginaSiguiente();

    expect(component.paginaActual()).toBe(2);
    expect(component.registroInicial()).toBe(11);
    expect(component.registroFinal()).toBe(20);
  });

  it('debería navegar hasta la última página', () => {
    component.proveedores.set(
      Array.from({ length: 25 }, (_, indice) => ({
        ...proveedorActivo,
        id: indice + 1
      }))
    );

    component.ultimaPagina();

    expect(component.paginaActual()).toBe(3);
    expect(component.proveedoresPaginados().length).toBe(5);
  });

  it('debería regresar a la primera página', () => {
    component.proveedores.set(
      Array.from({ length: 25 }, (_, indice) => ({
        ...proveedorActivo,
        id: indice + 1
      }))
    );

    component.ultimaPagina();
    component.primeraPagina();

    expect(component.paginaActual()).toBe(1);
  });

  it('debería impedir páginas fuera del rango', () => {
    component.irAPagina(0);
    component.irAPagina(99);

    expect(component.paginaActual()).toBe(1);
  });

  it('debería abrir el formulario de creación', () => {
    component.abrirFormulario();

    expect(component.formularioAbierto()).toBe(true);
    expect(component.proveedorSeleccionado()).toBeNull();
  });

  it('debería abrir el formulario de edición', () => {
    component.editarProveedor(proveedorActivo);

    expect(component.formularioAbierto()).toBe(true);
    expect(component.proveedorSeleccionado()).toEqual(
      proveedorActivo
    );
  });

  it('debería impedir editar un proveedor inactivo', () => {
    component.editarProveedor(proveedorInactivo);

    expect(component.formularioAbierto()).toBe(false);
  });

  it('debería cerrar el formulario', () => {
    component.editarProveedor(proveedorActivo);
    component.alCerrarFormulario();

    expect(component.formularioAbierto()).toBe(false);
    expect(component.proveedorSeleccionado()).toBeNull();
  });

  it('debería actualizar el listado después de crear', () => {
    component.abrirFormulario();
    component.alProveedorCreado();

    expect(component.formularioAbierto()).toBe(false);
    expect(component.mensajeExito()).toBe(
      'Proveedor creado correctamente.'
    );

    expect(
      proveedorServiceMock.obtenerProveedores
    ).toHaveBeenCalledTimes(2);
  });

  it('debería actualizar el listado después de editar', () => {
    component.editarProveedor(proveedorActivo);
    component.alProveedorActualizado();

    expect(component.formularioAbierto()).toBe(false);
    expect(component.mensajeExito()).toBe(
      'Proveedor actualizado correctamente.'
    );

    expect(
      proveedorServiceMock.obtenerProveedores
    ).toHaveBeenCalledTimes(2);
  });

  it('debería abrir el detalle de un proveedor', () => {
    component.verDetalle(proveedorActivo);

    expect(component.detalleAbierto()).toBe(true);
    expect(component.proveedorSeleccionado()).toEqual(
      proveedorActivo
    );
  });

  it('debería permitir consultar un proveedor inactivo', () => {
    component.verDetalle(proveedorInactivo);

    expect(component.detalleAbierto()).toBe(true);
  });

  it('debería cerrar el detalle', () => {
    component.verDetalle(proveedorActivo);
    component.cerrarDetalle();

    expect(component.detalleAbierto()).toBe(false);
    expect(component.proveedorSeleccionado()).toBeNull();
  });

  it('debería desactivar un proveedor', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    proveedorServiceMock.desactivarProveedor.mockReturnValue(
      of({
        mensaje: 'Proveedor desactivado.',
        proveedorId: 1,
        razonSocial: proveedorActivo.razonSocial,
        activo: false
      })
    );

    component.cambiarEstadoProveedor(proveedorActivo);

    expect(
      proveedorServiceMock.desactivarProveedor
    ).toHaveBeenCalledWith(1);

    expect(component.totalActivos()).toBe(0);
    expect(component.totalInactivos()).toBe(2);
  });

  it('debería activar un proveedor', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    proveedorServiceMock.activarProveedor.mockReturnValue(
      of({
        mensaje: 'Proveedor activado.',
        proveedorId: 2,
        razonSocial: proveedorInactivo.razonSocial,
        activo: true
      })
    );

    component.cambiarEstadoProveedor(proveedorInactivo);

    expect(
      proveedorServiceMock.activarProveedor
    ).toHaveBeenCalledWith(2);

    expect(component.totalActivos()).toBe(2);
  });

  it('debería cancelar un cambio de estado', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(false);

    component.cambiarEstadoProveedor(proveedorActivo);

    expect(
      proveedorServiceMock.desactivarProveedor
    ).not.toHaveBeenCalled();
  });

  it('debería manejar errores al cambiar el estado', () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);

    proveedorServiceMock.desactivarProveedor.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 409,
        error: 'Conflicto al desactivar.'
      }))
    );

    component.cambiarEstadoProveedor(proveedorActivo);

    expect(component.errorOperacion()).toBe(
      'Conflicto al desactivar.'
    );

    expect(component.cambiandoEstado()).toBeNull();
    expect(component.totalActivos()).toBe(1);
  });

  it('debería manejar errores de permisos', () => {
    proveedorServiceMock.obtenerProveedores.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 403
      }))
    );

    component.cargarProveedores();

    expect(component.error()).toBe(
      'No tiene permisos para realizar esta operación.'
    );

    expect(component.cargando()).toBe(false);
  });

  it('debería manejar errores de conexión', () => {
    proveedorServiceMock.obtenerProveedores.mockReturnValue(
      throwError(() => new HttpErrorResponse({
        status: 0
      }))
    );

    component.cargarProveedores();

    expect(component.error()).toBe(
      'No se pudo establecer conexión con el servidor.'
    );
  });

  it('debería impedir cargas simultáneas', () => {
    const solicitud = new Subject<Proveedor[]>();

    proveedorServiceMock.obtenerProveedores.mockReturnValue(
      solicitud.asObservable()
    );

    component.cargarProveedores();
    component.cargarProveedores();

    expect(
      proveedorServiceMock.obtenerProveedores
    ).toHaveBeenCalledTimes(2);

    expect(component.cargando()).toBe(true);

    solicitud.next([proveedorActivo]);
    solicitud.complete();

    expect(component.cargando()).toBe(false);
  });

  it('debería bloquear operaciones con el formulario abierto', () => {
    component.abrirFormulario();

    expect(component.operacionBloqueada()).toBe(true);
  });

  it('debería cerrar el mensaje de éxito', () => {
    component.mensajeExito.set('Operación correcta');

    component.cerrarMensajeExito();

    expect(component.mensajeExito()).toBeNull();
  });

  it('debería cerrar el mensaje de error', () => {
    component.errorOperacion.set('Error de prueba');

    component.cerrarErrorOperacion();

    expect(component.errorOperacion()).toBeNull();
  });
});