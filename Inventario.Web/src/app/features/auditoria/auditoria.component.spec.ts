import { HttpErrorResponse } from '@angular/common/http';
import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';
import { Observable, of, Subject, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { Permisos } from '../../core/constants/permisos.constants';
import { AuthService } from '../../core/services/auth.service';
import { AuditoriaService } from '../../core/services/auditoria.service';
import { Overlay } from '@angular/cdk/overlay';
import {
  Auditoria,
  AuditoriaFiltros,
  AuditoriaRespuesta,
} from '../../models/auditoria.model';
import { AuditoriaComponent } from './auditoria.component';

describe('AuditoriaComponent', () => {
  let fixture: ComponentFixture<AuditoriaComponent>;
  let component: AuditoriaComponent;

  const auditoriaServiceMock = {
    getAuditorias: vi.fn<
      (filtros?: AuditoriaFiltros) => Observable<AuditoriaRespuesta>
    >(),
  };

  const authServiceMock = {
    hasPermission: vi.fn<(permiso: string) => boolean>(),
  };

  const registro: Auditoria = {
    id: 10385,
    usuarioId: 2,
    accion: 'INICIAR_SESION',
    entidad: 'SesionUsuario',
    entidadId: 'sesion-123',
    descripcion: 'Inicio de sesión exitoso.',
    fechaUtc: '2026-12-15T22:26:11Z',
  };

  const registroSinDatos: Auditoria = {
    id: 10384,
    usuarioId: null,
    accion: 'SISTEMA',
    entidad: 'Sistema',
    entidadId: null,
    descripcion: null,
    fechaUtc: '2026-12-15T22:21:24Z',
  };

  const crearRespuesta = (
    pagina = 1,
    tamanoPagina = 20,
    totalRegistros = 387,
    registros: Auditoria[] = [registro],
  ): AuditoriaRespuesta => {
    const totalPaginas = Math.ceil(
      totalRegistros / tamanoPagina,
    );

    return {
      pagina,
      tamanoPagina,
      totalRegistros,
      totalPaginas,
      tienePaginaAnterior: pagina > 1,
      tienePaginaSiguiente: pagina < totalPaginas,
      registros,
    };
  };

  const configurarRespuestaPaginada = (): void => {
    auditoriaServiceMock.getAuditorias.mockImplementation(
      filtros =>
        of(
          crearRespuesta(
            filtros?.pagina ?? 1,
            filtros?.tamanoPagina ?? 20,
          ),
        ),
    );
  };

  const iniciarComponente = (): void => {
    fixture.detectChanges();
  };

  beforeEach(async () => {
    vi.resetAllMocks();

    authServiceMock.hasPermission.mockReturnValue(true);

    configurarRespuestaPaginada();

    await TestBed.configureTestingModule({
      imports: [AuditoriaComponent],
      providers: [
        {
          provide: AuditoriaService,
          useValue: auditoriaServiceMock,
        },
        {
          provide: AuthService,
          useValue: authServiceMock,
        },
        {
  provide: Overlay,
  useValue: {
    scrollStrategies: {
      block: () => ({
        enable: vi.fn(),
        disable: vi.fn(),
      }),
    },
  },
},
      ],
    }).compileComponents();
    

    fixture = TestBed.createComponent(AuditoriaComponent);
    component = fixture.componentInstance;
  });

  it('debería crear el componente', () => {
    iniciarComponente();

    expect(component).toBeTruthy();
  });

  it('debería verificar el permiso de auditoría', () => {
    iniciarComponente();

    expect(authServiceMock.hasPermission).toHaveBeenCalledWith(
      Permisos.AuditoriaVer,
    );

    expect(component.puedeAcceder()).toBe(true);
  });

  it('debería consultar auditorías al inicializarse', () => {
    iniciarComponente();

    expect(
      auditoriaServiceMock.getAuditorias,
    ).toHaveBeenCalledExactlyOnceWith({
      pagina: 1,
      tamanoPagina: 20,
    });
  });

  it('no debería consultar auditorías sin permiso', () => {
    authServiceMock.hasPermission.mockReturnValue(false);

    iniciarComponente();

    expect(component.puedeAcceder()).toBe(false);

    expect(
      auditoriaServiceMock.getAuditorias,
    ).not.toHaveBeenCalled();
  });

  it('debería mostrar el mensaje de acceso denegado', () => {
    authServiceMock.hasPermission.mockReturnValue(false);

    iniciarComponente();

    expect(fixture.nativeElement.textContent).toContain(
      'No tenés los permisos necesarios',
    );
  });

  it('debería cargar los registros recibidos', () => {
    iniciarComponente();

    expect(component.registros()).toEqual([registro]);
  });

  it('debería calcular los indicadores generales', () => {
    iniciarComponente();

    expect(component.totalRegistros()).toBe(387);
    expect(component.totalPaginas()).toBe(20);
    expect(component.paginaActual()).toBe(1);
    expect(component.tamanoPagina()).toBe(20);
  });

  it('debería utilizar los tamaños de página permitidos', () => {
    iniciarComponente();

    expect(component.tamanosPagina).toEqual([
      10,
      20,
      50,
      100,
    ]);
  });

  it('debería calcular el rango visible de registros', () => {
    const registros = Array.from(
      { length: 20 },
      (_, indice) => ({
        ...registro,
        id: indice + 1,
      }),
    );

    auditoriaServiceMock.getAuditorias.mockReturnValue(
      of(crearRespuesta(2, 20, 387, registros)),
    );

    iniciarComponente();

    expect(component.primerRegistro()).toBe(21);
    expect(component.ultimoRegistro()).toBe(40);
  });

  it('debería calcular el rango de la última página', () => {
    const registros = Array.from(
      { length: 7 },
      (_, indice) => ({
        ...registro,
        id: indice + 1,
      }),
    );

    auditoriaServiceMock.getAuditorias.mockReturnValue(
      of(crearRespuesta(20, 20, 387, registros)),
    );

    iniciarComponente();

    expect(component.primerRegistro()).toBe(381);
    expect(component.ultimoRegistro()).toBe(387);
  });

  it('debería mostrar el estado de carga', () => {
    const solicitud = new Subject<AuditoriaRespuesta>();

    auditoriaServiceMock.getAuditorias.mockReturnValue(
      solicitud.asObservable(),
    );

    iniciarComponente();

    expect(component.isLoading()).toBe(true);

    expect(fixture.nativeElement.textContent).toContain(
      'Cargando registros de auditoría',
    );

    solicitud.next(crearRespuesta());
    solicitud.complete();

    expect(component.isLoading()).toBe(false);
  });

  it('debería bloquear solicitudes duplicadas durante la carga', () => {
    const solicitud = new Subject<AuditoriaRespuesta>();

    auditoriaServiceMock.getAuditorias.mockReturnValue(
      solicitud.asObservable(),
    );

    iniciarComponente();

    component.cargarAuditorias();
    component.aplicarFiltros();
    component.limpiarFiltros();
    component.cambiarTamanoPagina(50);

    expect(
      auditoriaServiceMock.getAuditorias,
    ).toHaveBeenCalledOnce();

    solicitud.next(crearRespuesta());
    solicitud.complete();
  });

  it('debería mostrar el estado vacío sin registros', () => {
    auditoriaServiceMock.getAuditorias.mockReturnValue(
      of(crearRespuesta(1, 20, 0, [])),
    );

    iniciarComponente();

    expect(component.registros()).toEqual([]);
    expect(component.totalRegistros()).toBe(0);
    expect(component.totalPaginas()).toBe(0);
    expect(component.primerRegistro()).toBe(0);
    expect(component.ultimoRegistro()).toBe(0);

    expect(fixture.nativeElement.textContent).toContain(
      'No se encontraron registros',
    );
  });

  it('debería mostrar los datos de auditoría en la tabla', () => {
    iniciarComponente();

    const contenido = fixture.nativeElement.textContent;

    expect(contenido).toContain('#10385');
    expect(contenido).toContain('Iniciar sesion');
    expect(contenido).toContain('SesionUsuario');
    expect(contenido).toContain('sesion-123');
    expect(contenido).toContain('Inicio de sesión exitoso.');
  });

  it('debería mostrar valores alternativos para campos nulos', () => {
    auditoriaServiceMock.getAuditorias.mockReturnValue(
      of(crearRespuesta(1, 20, 1, [registroSinDatos])),
    );

    iniciarComponente();

    const contenido = fixture.nativeElement.textContent;

    expect(contenido).toContain('Sistema');
    expect(contenido).toContain('Sin descripción');
  });

  it('debería actualizar los registros manualmente', () => {
    iniciarComponente();

    component.cargarAuditorias();

    expect(
      auditoriaServiceMock.getAuditorias,
    ).toHaveBeenCalledTimes(2);
  });

  const casosFiltrosTexto = [
    {
      campo: 'accion',
      valor: '  INICIAR_SESION  ',
      esperado: {
        accion: 'INICIAR_SESION',
      },
    },
    {
      campo: 'entidad',
      valor: '  Usuario  ',
      esperado: {
        entidad: 'Usuario',
      },
    },
    {
      campo: 'entidadId',
      valor: '  ABC-123  ',
      esperado: {
        entidadId: 'ABC-123',
      },
    },
  ] as const;

  for (const caso of casosFiltrosTexto) {
    it(`debería aplicar el filtro ${caso.campo}`, () => {
      iniciarComponente();

      component.filtros[caso.campo] = caso.valor;
      component.aplicarFiltros();

      expect(
        auditoriaServiceMock.getAuditorias,
      ).toHaveBeenLastCalledWith({
        ...caso.esperado,
        pagina: 1,
        tamanoPagina: 20,
      });

      expect(component.tieneFiltrosAplicados()).toBe(true);
    });
  }

  it('debería aplicar el filtro por usuario', () => {
    iniciarComponente();

    component.filtros.usuarioId = 3;
    component.aplicarFiltros();

    expect(
      auditoriaServiceMock.getAuditorias,
    ).toHaveBeenLastCalledWith({
      usuarioId: 3,
      pagina: 1,
      tamanoPagina: 20,
    });
  });

  it('debería aplicar todos los filtros de texto juntos', () => {
    iniciarComponente();

    component.filtros.usuarioId = 2;
    component.filtros.accion = 'QUITAR_PERMISO';
    component.filtros.entidad = 'Rol';
    component.filtros.entidadId = '8';

    component.aplicarFiltros();

    expect(
      auditoriaServiceMock.getAuditorias,
    ).toHaveBeenLastCalledWith({
      usuarioId: 2,
      accion: 'QUITAR_PERMISO',
      entidad: 'Rol',
      entidadId: '8',
      pagina: 1,
      tamanoPagina: 20,
    });
  });

  it('debería omitir los filtros de texto vacíos', () => {
    iniciarComponente();

    component.filtros.accion = '   ';
    component.filtros.entidad = '   ';
    component.filtros.entidadId = '   ';

    component.aplicarFiltros();

    expect(
      auditoriaServiceMock.getAuditorias,
    ).toHaveBeenLastCalledWith({
      pagina: 1,
      tamanoPagina: 20,
    });

    expect(component.tieneFiltrosAplicados()).toBe(false);
  });

  it('debería convertir la fecha desde a UTC', () => {
    iniciarComponente();

    component.filtros.desde = '2026-12-15';
    component.aplicarFiltros();

    expect(
      auditoriaServiceMock.getAuditorias,
    ).toHaveBeenLastCalledWith({
      desde: new Date(2026, 11, 15, 0, 0, 0).toISOString(),
      pagina: 1,
      tamanoPagina: 20,
    });
  });

  it('debería incluir el día completo de la fecha hasta', () => {
    iniciarComponente();

    component.filtros.hasta = '2026-12-15';
    component.aplicarFiltros();

    expect(
      auditoriaServiceMock.getAuditorias,
    ).toHaveBeenLastCalledWith({
      hasta: new Date(2026, 11, 16, 0, 0, 0).toISOString(),
      pagina: 1,
      tamanoPagina: 20,
    });
  });

  it('debería permitir buscar registros de un mismo día', () => {
    iniciarComponente();

    component.filtros.desde = '2026-12-15';
    component.filtros.hasta = '2026-12-15';

    component.aplicarFiltros();

    expect(component.errorFiltros()).toBeNull();

    expect(
      auditoriaServiceMock.getAuditorias,
    ).toHaveBeenLastCalledWith({
      desde: new Date(2026, 11, 15, 0, 0, 0).toISOString(),
      hasta: new Date(2026, 11, 16, 0, 0, 0).toISOString(),
      pagina: 1,
      tamanoPagina: 20,
    });
  });

  it('debería rechazar un intervalo de fechas invertido', () => {
    iniciarComponente();

    component.filtros.desde = '2026-12-16';
    component.filtros.hasta = '2026-12-15';

    component.aplicarFiltros();

    expect(component.errorFiltros()).toBeTruthy();

    expect(
      auditoriaServiceMock.getAuditorias,
    ).toHaveBeenCalledOnce();
  });

  for (const fecha of [
    'fecha-invalida',
    '2026-02-30',
    '2026-13-01',
    '2026-00-01',
  ]) {
    it(`debería rechazar la fecha inválida ${fecha}`, () => {
      iniciarComponente();

      component.filtros.desde = fecha;
      component.aplicarFiltros();

      expect(component.errorFiltros()).toBeTruthy();

      expect(
        auditoriaServiceMock.getAuditorias,
      ).toHaveBeenCalledOnce();
    });
  }

  for (const usuarioId of [0, -1, 1.5, NaN, Infinity]) {
    it(`debería rechazar el usuario inválido ${usuarioId}`, () => {
      iniciarComponente();

      component.filtros.usuarioId = usuarioId;
      component.aplicarFiltros();

      expect(component.errorFiltros()).toBeTruthy();

      expect(
        auditoriaServiceMock.getAuditorias,
      ).toHaveBeenCalledOnce();
    });
  }

  for (const campo of [
    'accion',
    'entidad',
    'entidadId',
  ] as const) {
    it(`debería rechazar ${campo} con más de 100 caracteres`, () => {
      iniciarComponente();

      component.filtros[campo] = 'A'.repeat(101);
      component.aplicarFiltros();

      expect(component.errorFiltros()).toBeTruthy();

      expect(
        auditoriaServiceMock.getAuditorias,
      ).toHaveBeenCalledOnce();
    });
  }

  it('debería aceptar filtros de exactamente 100 caracteres', () => {
    iniciarComponente();

    component.filtros.accion = 'A'.repeat(100);
    component.aplicarFiltros();

    expect(component.errorFiltros()).toBeNull();

    expect(
      auditoriaServiceMock.getAuditorias,
    ).toHaveBeenLastCalledWith({
      accion: 'A'.repeat(100),
      pagina: 1,
      tamanoPagina: 20,
    });
  });

  it('debería limpiar todos los filtros', () => {
    iniciarComponente();

    component.filtros.usuarioId = 2;
    component.filtros.accion = 'CREAR';
    component.filtros.entidad = 'Producto';
    component.filtros.entidadId = '32';
    component.filtros.desde = '2026-12-01';
    component.filtros.hasta = '2026-12-15';

    component.aplicarFiltros();
    component.limpiarFiltros();

    expect(component.filtros).toEqual({
      usuarioId: null,
      accion: '',
      entidad: '',
      entidadId: '',
      desde: '',
      hasta: '',
    });

    expect(component.tieneFiltrosAplicados()).toBe(false);
    expect(component.errorFiltros()).toBeNull();

    expect(
      auditoriaServiceMock.getAuditorias,
    ).toHaveBeenLastCalledWith({
      pagina: 1,
      tamanoPagina: 20,
    });
  });

  it('debería regresar a la primera página al filtrar', () => {
    iniciarComponente();

    component.irPagina(3);

    component.filtros.usuarioId = 2;
    component.aplicarFiltros();

    expect(component.paginaActual()).toBe(1);
  });

  it('debería conservar los filtros al cambiar de página', () => {
    iniciarComponente();

    component.filtros.usuarioId = 2;
    component.aplicarFiltros();
    component.irPaginaSiguiente();

    expect(
      auditoriaServiceMock.getAuditorias,
    ).toHaveBeenLastCalledWith({
      usuarioId: 2,
      pagina: 2,
      tamanoPagina: 20,
    });
  });

  it('debería conservar únicamente los filtros aplicados al actualizar', () => {
    iniciarComponente();

    component.filtros.usuarioId = 2;
    component.aplicarFiltros();

    component.filtros.usuarioId = 3;
    component.cargarAuditorias();

    expect(
      auditoriaServiceMock.getAuditorias,
    ).toHaveBeenLastCalledWith({
      usuarioId: 2,
      pagina: 1,
      tamanoPagina: 20,
    });
  });

  it('debería avanzar a la página siguiente', () => {
    iniciarComponente();

    component.irPaginaSiguiente();

    expect(component.paginaActual()).toBe(2);
  });

  it('debería retroceder a la página anterior', () => {
    iniciarComponente();

    component.irPagina(3);
    component.irPaginaAnterior();

    expect(component.paginaActual()).toBe(2);
  });

  it('debería navegar a la última página', () => {
    iniciarComponente();

    component.irUltimaPagina();

    expect(component.paginaActual()).toBe(20);
    expect(component.tienePaginaSiguiente()).toBe(false);
    expect(component.tienePaginaAnterior()).toBe(true);
  });

  it('debería navegar a la primera página', () => {
    iniciarComponente();

    component.irUltimaPagina();
    component.irPrimeraPagina();

    expect(component.paginaActual()).toBe(1);
    expect(component.tienePaginaAnterior()).toBe(false);
  });

  for (const pagina of [0, -1, 21, 1.5, NaN]) {
    it(`debería ignorar la página inválida ${pagina}`, () => {
      iniciarComponente();

      component.irPagina(pagina);

      expect(component.paginaActual()).toBe(1);

      expect(
        auditoriaServiceMock.getAuditorias,
      ).toHaveBeenCalledOnce();
    });
  }

  it('no debería volver a cargar la página actual', () => {
    iniciarComponente();

    component.irPagina(1);

    expect(
      auditoriaServiceMock.getAuditorias,
    ).toHaveBeenCalledOnce();
  });

  for (const tamano of [10, 50, 100]) {
    it(`debería cambiar el tamaño de página a ${tamano}`, () => {
      iniciarComponente();

      component.cambiarTamanoPagina(tamano);

      expect(component.tamanoPagina()).toBe(tamano);
      expect(component.paginaActual()).toBe(1);

      expect(
        auditoriaServiceMock.getAuditorias,
      ).toHaveBeenLastCalledWith({
        pagina: 1,
        tamanoPagina: tamano,
      });
    });
  }

  for (const tamano of [0, -1, 25, 101]) {
    it(`debería ignorar el tamaño no permitido ${tamano}`, () => {
      iniciarComponente();

      component.cambiarTamanoPagina(tamano);

      expect(component.tamanoPagina()).toBe(20);

      expect(
        auditoriaServiceMock.getAuditorias,
      ).toHaveBeenCalledOnce();
    });
  }

  it('debería conservar los filtros al cambiar el tamaño de página', () => {
    iniciarComponente();

    component.filtros.entidad = 'Usuario';
    component.aplicarFiltros();
    component.irPagina(3);
    component.cambiarTamanoPagina(50);

    expect(
      auditoriaServiceMock.getAuditorias,
    ).toHaveBeenLastCalledWith({
      entidad: 'Usuario',
      pagina: 1,
      tamanoPagina: 50,
    });
  });

  it('debería corregir una página superior a la última disponible', () => {
    auditoriaServiceMock.getAuditorias
      .mockReturnValueOnce(
        of(crearRespuesta(5, 20, 21, [])),
      )
      .mockReturnValueOnce(
        of(crearRespuesta(2, 20, 21, [registro])),
      );

    iniciarComponente();

    expect(component.paginaActual()).toBe(2);

    expect(
      auditoriaServiceMock.getAuditorias,
    ).toHaveBeenLastCalledWith({
      pagina: 2,
      tamanoPagina: 20,
    });
  });

  const casosErrores = [
    {
      status: 0,
      mensaje: 'No se pudo establecer conexión con el servidor.',
    },
    {
      status: 400,
      mensaje: 'Los filtros de búsqueda no son válidos.',
    },
    {
      status: 401,
      mensaje: 'La sesión ha expirado. Iniciá sesión nuevamente.',
    },
    {
      status: 403,
      mensaje: 'No tenés permisos para consultar la auditoría.',
    },
    {
      status: 500,
      mensaje: 'No se pudo cargar el historial de auditoría.',
    },
  ];

  for (const caso of casosErrores) {
    it(`debería gestionar el error HTTP ${caso.status}`, () => {
      auditoriaServiceMock.getAuditorias.mockReturnValue(
        throwError(
          () => new HttpErrorResponse({
            status: caso.status,
            error: null,
          }),
        ),
      );

      iniciarComponente();

      expect(component.errorMessage()).toBe(caso.mensaje);
      expect(component.isLoading()).toBe(false);
      expect(component.respuesta()).toBeNull();

      expect(fixture.nativeElement.textContent).toContain(
        caso.mensaje,
      );
    });
  }

  it('debería mostrar el mensaje de validación del backend', () => {
    auditoriaServiceMock.getAuditorias.mockReturnValue(
      throwError(
        () => new HttpErrorResponse({
          status: 400,
          error: 'La página debe ser mayor que cero.',
        }),
      ),
    );

    iniciarComponente();

    expect(component.errorMessage()).toBe(
      'La página debe ser mayor que cero.',
    );
  });

  it('debería gestionar errores inesperados', () => {
    auditoriaServiceMock.getAuditorias.mockReturnValue(
      throwError(() => new Error('Error inesperado')),
    );

    iniciarComponente();

    expect(component.errorMessage()).toBe(
      'No se pudo cargar el historial de auditoría.',
    );
  });

  it('debería recuperar los registros al reintentar', () => {
    auditoriaServiceMock.getAuditorias
      .mockReturnValueOnce(
        throwError(
          () => new HttpErrorResponse({ status: 500 }),
        ),
      )
      .mockReturnValueOnce(of(crearRespuesta()));

    iniciarComponente();

    expect(component.errorMessage()).toBeTruthy();

    component.cargarAuditorias();

    expect(component.errorMessage()).toBeNull();
    expect(component.registros()).toEqual([registro]);
    expect(component.isLoading()).toBe(false);
  });

  it('debería formatear una fecha válida', () => {
    const fecha = '2026-12-15T22:26:11Z';

    const esperado = new Intl.DateTimeFormat('es-AR', {
      dateStyle: 'short',
      timeStyle: 'medium',
      hourCycle: 'h23',
    }).format(new Date(fecha));

    expect(component.formatearFecha(fecha)).toBe(esperado);
  });

  it('debería mostrar un texto alternativo para fechas inválidas', () => {
    expect(component.formatearFecha('invalida')).toBe(
      'Fecha no disponible',
    );
  });

  const casosAcciones = [
    ['INICIAR_SESION', 'Iniciar sesion'],
    ['CERRAR_SESION', 'Cerrar sesion'],
    ['CREAR_PRODUCTO', 'Crear producto'],
    ['ACTUALIZAR_USUARIO', 'Actualizar usuario'],
    ['CAMBIAR_PASSWORD', 'Cambiar password'],
    ['QUITAR_PERMISO', 'Quitar permiso'],
    ['DESACTIVAR_ROL', 'Desactivar rol'],
    ['', 'Sin acción'],
  ];

  for (const [accion, esperado] of casosAcciones) {
    it(`debería formatear la acción ${accion || 'vacía'}`, () => {
      expect(component.formatearAccion(accion)).toBe(esperado);
    });
  }

  const casosClasesAcciones = [
    ['CREAR_PRODUCTO', 'action-badge--success'],
    ['REGISTRAR_COBRO', 'action-badge--success'],
    ['ASIGNAR_ROL', 'action-badge--success'],
    ['ACTIVAR_USUARIO', 'action-badge--success'],
    ['CONFIRMAR_VENTA', 'action-badge--success'],
    ['ELIMINAR_PRODUCTO', 'action-badge--danger'],
    ['DESACTIVAR_ROL', 'action-badge--danger'],
    ['QUITAR_PERMISO', 'action-badge--danger'],
    ['ANULAR_VENTA', 'action-badge--danger'],
    ['REVOCAR_SESION', 'action-badge--danger'],
    ['ACTUALIZAR_USUARIO', 'action-badge--warning'],
    ['MODIFICAR_PRODUCTO', 'action-badge--warning'],
    ['EDITAR_ROL', 'action-badge--warning'],
    ['CAMBIAR_PASSWORD', 'action-badge--warning'],
    ['INICIAR_SESION', 'action-badge--info'],
    ['CERRAR_SESION', 'action-badge--info'],
    ['RENOVAR_TOKEN', 'action-badge--info'],
    ['OTRA_ACCION', 'action-badge--neutral'],
  ];

  for (const [accion, clase] of casosClasesAcciones) {
    it(`debería clasificar visualmente ${accion}`, () => {
      expect(component.obtenerClaseAccion(accion)).toBe(clase);
    });
  }

  it('debería cancelar la suscripción al destruir el componente', () => {
    const cancelar = vi.fn();

    auditoriaServiceMock.getAuditorias.mockReturnValue(
      new Observable<AuditoriaRespuesta>(() => cancelar),
    );

    iniciarComponente();

    fixture.destroy();

    expect(cancelar).toHaveBeenCalledOnce();
  });
  it('debería iniciar sin detalle seleccionado', () => {
  iniciarComponente();

  expect(component.auditoriaSeleccionada()).toBeNull();
});

it('debería seleccionar un registro de auditoría', () => {
  iniciarComponente();

  component.abrirDetalle(registro);

  expect(component.auditoriaSeleccionada()).toEqual(registro);
});

it('debería limpiar la selección al cerrar el detalle', () => {
  iniciarComponente();

  component.abrirDetalle(registro);
  component.cerrarDetalle();

  expect(component.auditoriaSeleccionada()).toBeNull();
});

it('no debería abrir el detalle sin permiso', () => {
  authServiceMock.hasPermission.mockReturnValue(false);

  iniciarComponente();

  component.abrirDetalle(registro);

  expect(component.auditoriaSeleccionada()).toBeNull();
});

it('no debería abrir el detalle durante la carga', () => {
  const solicitud = new Subject<AuditoriaRespuesta>();

  auditoriaServiceMock.getAuditorias.mockReturnValue(
    solicitud.asObservable(),
  );

  iniciarComponente();

  component.abrirDetalle(registro);

  expect(component.auditoriaSeleccionada()).toBeNull();

  solicitud.next(crearRespuesta());
  solicitud.complete();
});

it('debería abrir el modal desde la tabla', async () => {
  iniciarComponente();

  const boton = fixture.nativeElement.querySelector(
    '.detail-button',
  );

  expect(boton).not.toBeNull();

  boton.click();

  fixture.detectChanges();
  await fixture.whenStable();

  expect(component.auditoriaSeleccionada()).toEqual(registro);

  expect(
    fixture.nativeElement.querySelector(
      'app-auditoria-detalle',
    ),
  ).not.toBeNull();
});

it('debería cerrar el modal desde su botón Cerrar', async () => {
  iniciarComponente();

  component.abrirDetalle(registro);

  fixture.detectChanges();
  await fixture.whenStable();

  const boton = fixture.nativeElement.querySelector(
    'app-auditoria-detalle .modal-footer button',
  );

  boton.click();

  fixture.detectChanges();

  expect(component.auditoriaSeleccionada()).toBeNull();

  expect(
    fixture.nativeElement.querySelector(
      'app-auditoria-detalle',
    ),
  ).toBeNull();
});

it('debería cerrar el modal al presionar Escape', async () => {
  iniciarComponente();

  component.abrirDetalle(registro);

  fixture.detectChanges();
  await fixture.whenStable();

  document.dispatchEvent(
    new KeyboardEvent('keydown', {
      key: 'Escape',
      bubbles: true,
      cancelable: true,
    }),
  );

  fixture.detectChanges();

  expect(component.auditoriaSeleccionada()).toBeNull();

  expect(
    fixture.nativeElement.querySelector(
      'app-auditoria-detalle',
    ),
  ).toBeNull();
});
it('debería conservar los registros mientras carga otra página', () => {
  iniciarComponente();

  const solicitud = new Subject<AuditoriaRespuesta>();

  auditoriaServiceMock.getAuditorias.mockReturnValueOnce(
    solicitud.asObservable(),
  );

  component.irPaginaSiguiente();
  fixture.detectChanges();

  expect(component.isLoading()).toBe(true);
  expect(component.registros()).toEqual([registro]);

  expect(
    fixture.nativeElement.querySelector('.auditoria-table'),
  ).not.toBeNull();

  const registroNuevo = {
    ...registro,
    id: 10386,
  };

  solicitud.next(
    crearRespuesta(2, 20, 387, [registroNuevo]),
  );

  solicitud.complete();
  fixture.detectChanges();

  expect(component.isLoading()).toBe(false);
  expect(component.registros()).toEqual([registroNuevo]);
  expect(component.paginaActual()).toBe(2);
});

it('debería conservar el rango visible hasta recibir la nueva página', () => {
  iniciarComponente();

  const solicitud = new Subject<AuditoriaRespuesta>();

  auditoriaServiceMock.getAuditorias.mockReturnValueOnce(
    solicitud.asObservable(),
  );

  component.irPaginaSiguiente();

  expect(component.primerRegistro()).toBe(1);
  expect(component.ultimoRegistro()).toBe(1);

  solicitud.next(
    crearRespuesta(2, 20, 387, [registro]),
  );

  solicitud.complete();

  expect(component.primerRegistro()).toBe(21);
  expect(component.ultimoRegistro()).toBe(21);
});

it('debería conservar la tabla al cambiar el tamaño de página', () => {
  iniciarComponente();

  const solicitud = new Subject<AuditoriaRespuesta>();

  auditoriaServiceMock.getAuditorias.mockReturnValueOnce(
    solicitud.asObservable(),
  );

  component.cambiarTamanoPagina(50);
  fixture.detectChanges();

  expect(component.isLoading()).toBe(true);
  expect(component.registros()).toEqual([registro]);

  expect(
    fixture.nativeElement.querySelector('.auditoria-table'),
  ).not.toBeNull();

  solicitud.next(
    crearRespuesta(1, 50, 387, [registro]),
  );

  solicitud.complete();

  expect(component.tamanoPagina()).toBe(50);
  expect(component.isLoading()).toBe(false);
});
});