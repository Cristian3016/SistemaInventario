import {
  ComponentFixture,
  TestBed,
} from '@angular/core/testing';

import { signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { vi } from 'vitest';
import { of } from 'rxjs';

import { ReportesComponent } from './reportes.component';
import { ReporteComercialComponent } from './reporte-comercial/reporte-comercial.component';
import { ReporteStockBajoDto } from '../../models/reporte.model';
import { AuthService } from '../../core/services/auth.service';
import { ReporteService } from '../../core/services/reporte.service';
import { Permisos } from '../../core/constants/permisos.constants';
import { ReporteProductosMasVendidosDto } from '../../models/reporte.model';
import { ReporteValorizacionInventarioDto } from '../../models/reporte.model';
import { ReporteCobrosPorMetodoDto } from '../../models/reporte.model';
import { ReporteCajasDto } from '../../models/reporte.model';
import {
  TipoReporte,
  ReporteResumenGeneralDto,
  ReporteVentasDto,
  ReporteComprasDto,
} from '../../models/reporte.model';

describe('ReportesComponent', () => {
  let component: ReportesComponent;
  let fixture: ComponentFixture<ReportesComponent>;

  const permiso = signal(true);

  const authServiceMock = {
    hasPermission: vi.fn(
      (_codigo: string) => permiso(),
    ),
  };
  const resumenMock: ReporteResumenGeneralDto = {
  productos: {
    total: 30,
    activos: 25,
    inactivos: 5,
    stockBajo: 8,
    sinStock: 4,
  },
  clientes: {
    activos: 10,
  },
  proveedores: {
    activos: 6,
  },
  ventas: {
    cantidad: 15,
    total: 350000,
    totalCobrado: 280000,
    saldoPendiente: 70000,
  },
  compras: {
    cantidad: 8,
    total: 200000,
  },
  caja: {
    abierta: false,
    datos: null,
  },
  fechaConsultaUtc: '2026-12-12T17:00:00Z',
};

const ventasMock: ReporteVentasDto = {
  desde: '2026-12-01T00:00:00Z',
  hasta: '2026-12-13T00:00:00Z',
  cantidadVentas: 5,
  totalVentas: 150000,
  promedioVenta: 30000,
  ventasPorDia: [
    {
      fecha: '2026-12-01',
      cantidad: 2,
      total: 50000,
    },
    {
      fecha: '2026-12-02',
      cantidad: 3,
      total: 100000,
    },
  ],
};

const comprasMock: ReporteComprasDto = {
  desde: '2026-12-01T00:00:00Z',
  hasta: '2026-12-13T00:00:00Z',
  cantidadCompras: 4,
  totalCompras: 200000,
  promedioCompra: 50000,
  comprasPorDia: [
    {
      fecha: '2026-12-01',
      cantidad: 1,
      total: 50000,
    },
    {
      fecha: '2026-12-02',
      cantidad: 3,
      total: 150000,
    },
  ],
};
const productosVendidosMock: ReporteProductosMasVendidosDto = {
  desde: '2026-12-01T00:00:00Z',
  hasta: '2026-12-13T00:00:00Z',
  limite: 10,
  cantidadProductos: 2,
  productos: [
    {
      productoId: 17,
      nombre: 'Tornillo hexagonal',
      codigoSku: 'TOR-HEX-001',
      cantidadVendida: 100,
      totalVendido: 35000,
      cantidadVentas: 5,
    },
    {
      productoId: 7,
      nombre: 'Cable unipolar',
      codigoSku: 'ELE-CAB-001',
      cantidadVendida: 25.625,
      totalVendido: 21794.06,
      cantidadVentas: 3,
    },
  ],
};
const stockBajoMock: ReporteStockBajoDto = {
  pagina: 1,
  tamanoPagina: 20,
  totalRegistros: 3,
  totalPaginas: 1,
  tienePaginaAnterior: false,
  tienePaginaSiguiente: false,
  productos: [
    {
      productoId: 16,
      nombre: 'Cinta aisladora',
      codigoSku: 'ELE-CIN-001',
      stock: 0,
      stockMinimo: 10,
      unidadMedidaId: 1,
      cantidadFaltante: 10,
      estado: 'Sin stock',
    },
    {
      productoId: 25,
      nombre: 'Disco de corte',
      codigoSku: 'HER-DIS-001',
      stock: 0,
      stockMinimo: 5,
      unidadMedidaId: null,
      cantidadFaltante: 5,
      estado: 'Sin stock',
    },
    {
      productoId: 7,
      nombre: 'Cable unipolar',
      codigoSku: 'ELE-CAB-001',
      stock: 2.625,
      stockMinimo: 10,
      unidadMedidaId: 2,
      cantidadFaltante: 7.375,
      estado: 'Stock bajo',
    },
  ],
};
const valorizacionMock: ReporteValorizacionInventarioDto = {
  cantidadProductos: 100,
  productosConStock: 80,
  valorizacionTotal: 5000000,
  productosActivos: {
    cantidad: 90,
    valorizacion: 4500000,
  },
  productosInactivos: {
    cantidad: 10,
    valorizacion: 500000,
  },
  fechaConsultaUtc: '2026-12-12T18:00:00Z',
};
const cobrosMock: ReporteCobrosPorMetodoDto = {
  desde: '2026-12-01T00:00:00Z',
  hasta: '2026-12-13T00:00:00Z',
  cantidadPagos: 5,
  totalCobrado: 100000,
  totalEfectivo: 40000,
  totalElectronico: 60000,
  metodosPago: [
    {
      metodoPagoId: 5,
      metodoPago: 'Transferencia bancaria',
      esEfectivo: false,
      cantidadPagos: 3,
      total: 60000,
      porcentaje: 60,
    },
    {
      metodoPagoId: 1,
      metodoPago: 'Efectivo',
      esEfectivo: true,
      cantidadPagos: 2,
      total: 40000,
      porcentaje: 40,
    },
  ],
};
const cajasMock: ReporteCajasDto = {
  desde: '2026-12-01T00:00:00Z',
  hasta: '2026-12-13T00:00:00Z',
  cantidadCajas: 2,
  cajasAbiertas: 1,
  cajasCerradas: 1,
  totalCobros: 28400,
  totalEfectivo: 10000,
  totalElectronico: 18400,
  totalIngresos: 5000,
  totalEgresos: 2000,
  cajasCuadradas: 1,
  cajasConSobrante: 0,
  cajasConFaltante: 0,
  diferenciaTotal: 0,
  cajas: [
    {
      cajaId: 4,
      estado: 'Abierta',
      fechaApertura: '2026-12-12T03:44:00Z',
      fechaCierre: null,
      montoInicial: 20000,
      totalCobros: 0,
      cobrosEfectivo: 0,
      cobrosElectronicos: 0,
      totalIngresos: 0,
      totalEgresos: 0,
      montoEsperado: 20000,
      montoReal: null,
      diferencia: null,
      resultadoArqueo: 'Pendiente',
    },
    {
      cajaId: 3,
      estado: 'Cerrada',
      fechaApertura: '2026-12-10T16:07:47Z',
      fechaCierre: '2026-12-12T03:40:00Z',
      montoInicial: 50000,
      totalCobros: 28400,
      cobrosEfectivo: 10000,
      cobrosElectronicos: 18400,
      totalIngresos: 5000,
      totalEgresos: 2000,
      montoEsperado: 63000,
      montoReal: 63000,
      diferencia: 0,
      resultadoArqueo: 'Caja cuadrada',
    },
  ],
};
const reporteServiceMock = {
  getResumenGeneral: vi.fn(() => of(resumenMock)),
  getReporteVentas: vi.fn(() => of(ventasMock)),
  getReporteCompras: vi.fn(() => of(comprasMock)),
  getProductosMasVendidos: vi.fn(
    () => of(productosVendidosMock),
  ),
  getReporteStockBajo: vi.fn(
    () => of(stockBajoMock),
  ),
  getValorizacionInventario: vi.fn(
    () => of(valorizacionMock),
  ),
  getCobrosPorMetodo: vi.fn(
    () => of(cobrosMock),
  ),
  getReporteCajas: vi.fn(
    () => of(cajasMock),
  ),
};
  const reportesEsperados = [
    ['resumen', 'Resumen general', 'General', false],
    ['ventas', 'Ventas', 'Gestión comercial', true],
    ['compras', 'Compras', 'Gestión comercial', true],
    [
      'productos-mas-vendidos',
      'Productos más vendidos',
      'Gestión comercial',
      true,
    ],
    ['stock-bajo', 'Stock bajo', 'Inventario', false],
    [
      'valorizacion-inventario',
      'Valorización de inventario',
      'Inventario',
      false,
    ],
    [
      'cobros-por-metodo',
      'Cobros por método de pago',
      'Finanzas',
      true,
    ],
    ['cajas', 'Reporte de cajas', 'Finanzas', true],
  ] as const;

  beforeEach(async () => {
    permiso.set(true);
    vi.clearAllMocks();

    await TestBed.configureTestingModule({
      imports: [ReportesComponent],
      providers: [
        {
          provide: AuthService,
          useValue: authServiceMock,
        },
        {
  provide: ReporteService,
  useValue: reporteServiceMock,
},
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(
      ReportesComponent,
    );

    component = fixture.componentInstance;
  });

  describe('Inicialización', () => {
    it('debe crear el componente', () => {
      expect(component).toBeTruthy();
    });

    it('debe seleccionar el resumen general inicialmente', () => {
      expect(component.reporteSeleccionado())
        .toBe('resumen');
    });

    it('debe obtener el reporte actual', () => {
      expect(component.reporteActual().nombre)
        .toBe('Resumen general');
    });

    it('debe tener ocho reportes disponibles', () => {
      expect(component.totalReportes()).toBe(8);
    });

    it('debe tener cuatro categorías', () => {
      expect(component.categorias).toHaveLength(4);
    });

    it('debe mantener el orden de los reportes', () => {
      expect(
        component.opcionesReportes.map(reporte => reporte.id),
      ).toEqual(
        reportesEsperados.map(reporte => reporte[0]),
      );
    });

    it('no debe tener reportes duplicados', () => {
      const ids = component.opcionesReportes.map(
        reporte => reporte.id,
      );

      expect(new Set(ids).size).toBe(ids.length);
    });

    it('debe tener descripciones para todos los reportes', () => {
      expect(
        component.opcionesReportes.every(
          reporte => reporte.descripcion.trim().length > 0,
        ),
      ).toBe(true);
    });
  });

  describe('Permisos', () => {
    it('debe comprobar el permiso de reportes', () => {
      expect(component.puedeVerReportes()).toBe(true);

      expect(authServiceMock.hasPermission)
        .toHaveBeenCalledWith(Permisos.ReportesVer);
    });

    it('debe detectar un usuario sin permiso', () => {
      permiso.set(false);

      expect(component.puedeVerReportes()).toBe(false);
    });

    it('debe bloquear la selección sin permiso', () => {
      permiso.set(false);

      component.seleccionarReporte('ventas');

      expect(component.reporteSeleccionado())
        .toBe('resumen');
    });

    it('debe reaccionar a los cambios de permisos', () => {
      expect(component.puedeVerReportes()).toBe(true);

      permiso.set(false);

      expect(component.puedeVerReportes()).toBe(false);

      permiso.set(true);

      expect(component.puedeVerReportes()).toBe(true);
    });
  });

  describe('Configuración de reportes', () => {
    it.each(reportesEsperados)(
      'debe configurar correctamente el reporte %s',
      (id, nombre, categoria, requierePeriodo) => {
        const reporte = component.opcionesReportes.find(
          opcion => opcion.id === id,
        );

        expect(reporte).toBeTruthy();

        expect(reporte).toEqual(
          expect.objectContaining({
            id,
            nombre,
            categoria,
            requierePeriodo,
          }),
        );
      },
    );

    it('debe tener cinco reportes con filtros de período', () => {
      const reportes = component.opcionesReportes.filter(
        reporte => reporte.requierePeriodo,
      );

      expect(reportes).toHaveLength(5);
    });

    it('debe tener tres reportes sin filtros de período', () => {
      const reportes = component.opcionesReportes.filter(
        reporte => !reporte.requierePeriodo,
      );

      expect(reportes).toHaveLength(3);
    });
  });

  describe('Agrupación', () => {
    it('debe generar cuatro grupos', () => {
      expect(component.gruposReportes()).toHaveLength(4);
    });

    it.each([
      ['General', 1],
      ['Gestión comercial', 3],
      ['Inventario', 2],
      ['Finanzas', 2],
    ] as const)(
      'debe agrupar correctamente los reportes de %s',
      (categoria, cantidad) => {
        const grupo = component.gruposReportes().find(
          elemento => elemento.categoria === categoria,
        );

        expect(grupo).toBeTruthy();
        expect(grupo?.reportes).toHaveLength(cantidad);

        expect(
          grupo?.reportes.every(
            reporte => reporte.categoria === categoria,
          ),
        ).toBe(true);
      },
    );

    it('debe incluir todos los reportes en los grupos', () => {
      const reportes = component.gruposReportes()
        .flatMap(grupo => grupo.reportes);

      expect(reportes).toHaveLength(8);
    });
  });

  describe('Selección de reportes', () => {
    it.each(reportesEsperados)(
      'debe permitir seleccionar el reporte %s',
      (id, nombre, categoria, requierePeriodo) => {
        component.seleccionarReporte(id);

        expect(component.reporteSeleccionado()).toBe(id);

        expect(component.reporteActual()).toEqual(
          expect.objectContaining({
            id,
            nombre,
            categoria,
            requierePeriodo,
          }),
        );
      },
    );

    it('debe rechazar un reporte inválido', () => {
      component.seleccionarReporte(
        'inexistente' as TipoReporte,
      );

      expect(component.reporteSeleccionado())
        .toBe('resumen');
    });

    it('debe conservar el reporte actual ante un valor inválido', () => {
      component.seleccionarReporte('ventas');

      component.seleccionarReporte(
        'inexistente' as TipoReporte,
      );

      expect(component.reporteSeleccionado())
        .toBe('ventas');
    });

    it('debe permitir regresar al resumen general', () => {
      component.seleccionarReporte('cajas');
      component.seleccionarReporte('resumen');

      expect(component.reporteSeleccionado())
        .toBe('resumen');
    });

    it('debe mantener el reporte al seleccionarlo nuevamente', () => {
      component.seleccionarReporte('compras');
      component.seleccionarReporte('compras');

      expect(component.reporteSeleccionado())
        .toBe('compras');
    });
  });

  describe('Interfaz', () => {
    it('debe mostrar el título Reportes', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('.page-heading h2')
          .textContent.trim(),
      ).toBe('Reportes');
    });

    it('debe mostrar los ocho botones de reportes', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelectorAll('.report-option')
          .length,
      ).toBe(8);
    });

    it('debe mostrar las cuatro categorías', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelectorAll('.group-label')
          .length,
      ).toBe(4);
    });

    it('debe mostrar una única opción activa', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelectorAll(
          '.report-option.active',
        ).length,
      ).toBe(1);
    });

    it('debe mostrar el resumen general como opción activa', () => {
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector(
          '.report-option.active',
        ).textContent.trim(),
      ).toBe('Resumen general');
    });

    it('debe actualizar el encabezado al seleccionar ventas', () => {
      fixture.detectChanges();

      component.seleccionarReporte('ventas');

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('#report-title')
          .textContent.trim(),
      ).toBe('Ventas');
    });

    it.each(reportesEsperados)(
      'debe seleccionar %s mediante su botón',
      (id, nombre) => {
        fixture.detectChanges();

        const botones: NodeListOf<HTMLButtonElement> =
          fixture.nativeElement.querySelectorAll(
            '.report-option',
          );

        const boton = Array.from(botones).find(
          item => item.textContent?.trim() === nombre,
        );

        expect(boton).toBeTruthy();

        boton!.click();
        fixture.detectChanges();

        expect(component.reporteSeleccionado()).toBe(id);

        expect(
          boton!.getAttribute('aria-pressed'),
        ).toBe('true');

        expect(
          boton!.classList.contains('active'),
        ).toBe(true);
      },
    );

    it('debe retirar la selección visual anterior', () => {
      fixture.detectChanges();

      const botonAnterior: HTMLButtonElement =
        fixture.nativeElement.querySelector(
          '.report-option.active',
        );

      component.seleccionarReporte('compras');

      fixture.detectChanges();

      expect(
        botonAnterior.classList.contains('active'),
      ).toBe(false);

      expect(
        botonAnterior.getAttribute('aria-pressed'),
      ).toBe('false');
    });

    it('debe identificar un reporte por período', () => {
      component.seleccionarReporte('ventas');

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector(
          '.report-type-badge',
        ).textContent.trim(),
      ).toBe('Por período');
    });

    it('debe identificar un reporte de estado actual', () => {
      component.seleccionarReporte('stock-bajo');

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector(
          '.report-type-badge',
        ).textContent.trim(),
      ).toBe('Estado actual');
    });

it('debe tener todos los reportes integrados', () => {
  for (const reporte of component.opcionesReportes) {
    component.seleccionarReporte(reporte.id);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('.report-placeholder'),
    ).toBeNull();

    expect(
      fixture.nativeElement.textContent,
    ).not.toContain(
      'Este reporte está pendiente de integración.',
    );
  }
});

    it('debe mostrar el mensaje de acceso denegado', () => {
      permiso.set(false);

      fixture.detectChanges();

      expect(fixture.nativeElement.textContent)
        .toContain(
          'No tenés permisos para consultar reportes.',
        );
    });

    it('debe ocultar la navegación sin permiso', () => {
      permiso.set(false);

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector(
          '.report-navigation',
        ),
      ).toBeNull();
    });

    it('debe ocultar el contenido sin permiso', () => {
      permiso.set(false);

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector(
          '.report-content',
        ),
      ).toBeNull();
    });

    it('debe ocultar los reportes al perder el permiso', () => {
      fixture.detectChanges();

      permiso.set(false);

      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector(
          '.reportes-layout',
        ),
      ).toBeNull();
    });
  });
  describe('Integración del resumen general', () => {
  it('debe mostrar el componente de resumen inicialmente', () => {
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        'app-reporte-resumen',
      ),
    ).toBeTruthy();
  });

  it('debe consultar el resumen al inicializar', () => {
    fixture.detectChanges();

    expect(reporteServiceMock.getResumenGeneral)
      .toHaveBeenCalledTimes(1);
  });

  it('debe mostrar los indicadores comerciales', () => {
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent)
      .toContain('Indicadores comerciales');
  });

  it('debe ocultar el mensaje pendiente en el resumen', () => {
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        '.report-placeholder',
      ),
    ).toBeNull();
  });

  it('debe retirar el resumen al cambiar de reporte', () => {
    fixture.detectChanges();

    component.seleccionarReporte('ventas');

    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        'app-reporte-resumen',
      ),
    ).toBeNull();
  });

  it('debe volver a consultar el resumen al regresar', () => {
    fixture.detectChanges();

    component.seleccionarReporte('ventas');
    fixture.detectChanges();

    component.seleccionarReporte('resumen');
    fixture.detectChanges();

    expect(reporteServiceMock.getResumenGeneral)
      .toHaveBeenCalledTimes(2);
  });

  it('no debe consultar el resumen sin permiso', () => {
    permiso.set(false);

    fixture.detectChanges();

    expect(reporteServiceMock.getResumenGeneral)
      .not.toHaveBeenCalled();
  });

  it('debe retirar el resumen al perder el permiso', () => {
    fixture.detectChanges();

    permiso.set(false);

    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        'app-reporte-resumen',
      ),
    ).toBeNull();
  });
});
describe('Integración de reportes comerciales', () => {
  beforeEach(() => {
    fixture.detectChanges();
  });

  it('no debe mostrar el reporte comercial inicialmente', () => {
    expect(
      fixture.nativeElement.querySelector(
        'app-reporte-comercial',
      ),
    ).toBeNull();
  });

  it('no debe consultar ventas inicialmente', () => {
    expect(
      reporteServiceMock.getReporteVentas,
    ).not.toHaveBeenCalled();
  });

  it('no debe consultar compras inicialmente', () => {
    expect(
      reporteServiceMock.getReporteCompras,
    ).not.toHaveBeenCalled();
  });

  describe('Integración de ventas', () => {
    beforeEach(() => {
      component.seleccionarReporte('ventas');
      fixture.detectChanges();
    });

    it('debe mostrar el componente comercial', () => {
      expect(
        fixture.nativeElement.querySelector(
          'app-reporte-comercial',
        ),
      ).toBeTruthy();
    });

    it('debe configurar el componente como reporte de ventas', () => {
      const elemento = fixture.debugElement.query(
        By.directive(ReporteComercialComponent),
      );

      const reporte: ReporteComercialComponent =
        elemento.componentInstance;

      expect(reporte.tipo()).toBe('ventas');
    });

    it('debe consultar el reporte de ventas', () => {
      expect(
        reporteServiceMock.getReporteVentas,
      ).toHaveBeenCalledTimes(1);
    });

    it('no debe consultar compras', () => {
      expect(
        reporteServiceMock.getReporteCompras,
      ).not.toHaveBeenCalled();
    });

    it('debe mostrar los indicadores de ventas', () => {
      expect(
        fixture.nativeElement.textContent,
      ).toContain('Cantidad de ventas');
    });

    it('debe mostrar el importe total de ventas', () => {
      expect(
        fixture.nativeElement.textContent,
      ).toContain('150.000,00');
    });

    it('debe mostrar el gráfico de ventas', () => {
      expect(
        fixture.nativeElement.textContent,
      ).toContain('Evolución diaria de ventas');
    });

    it('debe mostrar los filtros de período', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.period-form',
        ),
      ).toBeTruthy();
    });

    it('no debe mostrar el mensaje de integración pendiente', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.report-placeholder',
        ),
      ).toBeNull();
    });

    it('no debe mostrar el resumen general', () => {
      expect(
        fixture.nativeElement.querySelector(
          'app-reporte-resumen',
        ),
      ).toBeNull();
    });

    it('no debe repetir la consulta al seleccionar ventas nuevamente', () => {
      component.seleccionarReporte('ventas');
      fixture.detectChanges();

      expect(
        reporteServiceMock.getReporteVentas,
      ).toHaveBeenCalledTimes(1);
    });
  });

  describe('Integración de compras', () => {
    beforeEach(() => {
      component.seleccionarReporte('compras');
      fixture.detectChanges();
    });

    it('debe mostrar el componente comercial', () => {
      expect(
        fixture.nativeElement.querySelector(
          'app-reporte-comercial',
        ),
      ).toBeTruthy();
    });

    it('debe configurar el componente como reporte de compras', () => {
      const elemento = fixture.debugElement.query(
        By.directive(ReporteComercialComponent),
      );

      const reporte: ReporteComercialComponent =
        elemento.componentInstance;

      expect(reporte.tipo()).toBe('compras');
    });

    it('debe consultar el reporte de compras', () => {
      expect(
        reporteServiceMock.getReporteCompras,
      ).toHaveBeenCalledTimes(1);
    });

    it('no debe consultar ventas', () => {
      expect(
        reporteServiceMock.getReporteVentas,
      ).not.toHaveBeenCalled();
    });

    it('debe mostrar los indicadores de compras', () => {
      expect(
        fixture.nativeElement.textContent,
      ).toContain('Cantidad de compras');
    });

    it('debe mostrar el importe total de compras', () => {
      expect(
        fixture.nativeElement.textContent,
      ).toContain('200.000,00');
    });

    it('debe mostrar el gráfico de compras', () => {
      expect(
        fixture.nativeElement.textContent,
      ).toContain('Evolución diaria de compras');
    });

    it('debe mostrar los filtros de período', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.period-form',
        ),
      ).toBeTruthy();
    });

    it('no debe mostrar el mensaje de integración pendiente', () => {
      expect(
        fixture.nativeElement.querySelector(
          '.report-placeholder',
        ),
      ).toBeNull();
    });

    it('no debe mostrar el resumen general', () => {
      expect(
        fixture.nativeElement.querySelector(
          'app-reporte-resumen',
        ),
      ).toBeNull();
    });

    it('no debe repetir la consulta al seleccionar compras nuevamente', () => {
      component.seleccionarReporte('compras');
      fixture.detectChanges();

      expect(
        reporteServiceMock.getReporteCompras,
      ).toHaveBeenCalledTimes(1);
    });
  });

  describe('Navegación entre reportes comerciales', () => {
    it('debe consultar compras al cambiar desde ventas', () => {
      component.seleccionarReporte('ventas');
      fixture.detectChanges();

      component.seleccionarReporte('compras');
      fixture.detectChanges();

      expect(
        reporteServiceMock.getReporteVentas,
      ).toHaveBeenCalledTimes(1);

      expect(
        reporteServiceMock.getReporteCompras,
      ).toHaveBeenCalledTimes(1);
    });

    it('debe consultar ventas al cambiar desde compras', () => {
      component.seleccionarReporte('compras');
      fixture.detectChanges();

      component.seleccionarReporte('ventas');
      fixture.detectChanges();

      expect(
        reporteServiceMock.getReporteVentas,
      ).toHaveBeenCalledTimes(1);

      expect(
        reporteServiceMock.getReporteCompras,
      ).toHaveBeenCalledTimes(1);
    });

it('debe actualizar los indicadores al cambiar de reporte', () => {
  component.seleccionarReporte('ventas');
  fixture.detectChanges();

  expect(
    fixture.nativeElement.querySelector('.stat-total')
      .textContent,
  ).toContain('150.000,00');

  component.seleccionarReporte('compras');
  fixture.detectChanges();

  const indicadorTotal =
    fixture.nativeElement.querySelector('.stat-total');

  expect(indicadorTotal.textContent)
    .toContain('Total de compras');

  expect(indicadorTotal.textContent)
    .toContain('200.000,00');

  expect(indicadorTotal.textContent)
    .not.toContain('150.000,00');
});

    it('debe mostrar un único componente comercial', () => {
      component.seleccionarReporte('ventas');
      fixture.detectChanges();

      component.seleccionarReporte('compras');
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelectorAll(
          'app-reporte-comercial',
        ).length,
      ).toBe(1);
    });

    it('debe volver a consultar ventas al regresar', () => {
      component.seleccionarReporte('ventas');
      fixture.detectChanges();

      component.seleccionarReporte('compras');
      fixture.detectChanges();

      component.seleccionarReporte('ventas');
      fixture.detectChanges();

      expect(
        reporteServiceMock.getReporteVentas,
      ).toHaveBeenCalledTimes(2);
    });

    it('debe volver a consultar compras al regresar', () => {
      component.seleccionarReporte('compras');
      fixture.detectChanges();

      component.seleccionarReporte('ventas');
      fixture.detectChanges();

      component.seleccionarReporte('compras');
      fixture.detectChanges();

      expect(
        reporteServiceMock.getReporteCompras,
      ).toHaveBeenCalledTimes(2);
    });

    it('debe retirar el componente comercial al regresar al resumen', () => {
      component.seleccionarReporte('ventas');
      fixture.detectChanges();

      component.seleccionarReporte('resumen');
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector(
          'app-reporte-comercial',
        ),
      ).toBeNull();

      expect(
        fixture.nativeElement.querySelector(
          'app-reporte-resumen',
        ),
      ).toBeTruthy();
    });

it('debe retirar el componente comercial al seleccionar el reporte de cajas', () => {
  component.seleccionarReporte('compras');
  fixture.detectChanges();

  component.seleccionarReporte('cajas');
  fixture.detectChanges();

  expect(
    fixture.nativeElement.querySelector('app-reporte-comercial'),
  ).toBeNull();

  expect(
    fixture.nativeElement.querySelector('app-reporte-cajas'),
  ).toBeTruthy();
});
  });

  describe('Permisos de reportes comerciales', () => {
    it('no debe consultar ventas si no tiene permiso', () => {
      permiso.set(false);

      component.seleccionarReporte('ventas');
      fixture.detectChanges();

      expect(
        reporteServiceMock.getReporteVentas,
      ).not.toHaveBeenCalled();
    });

    it('no debe consultar compras si no tiene permiso', () => {
      permiso.set(false);

      component.seleccionarReporte('compras');
      fixture.detectChanges();

      expect(
        reporteServiceMock.getReporteCompras,
      ).not.toHaveBeenCalled();
    });

    it('debe retirar el reporte comercial al perder el permiso', () => {
      component.seleccionarReporte('ventas');
      fixture.detectChanges();

      permiso.set(false);
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector(
          'app-reporte-comercial',
        ),
      ).toBeNull();
    });
  });
});
describe('Integración de productos más vendidos', () => {
  function seleccionarRanking(): void {
    component.seleccionarReporte('productos-mas-vendidos');
    fixture.detectChanges();
  }

  it('no debe consultar el ranking inicialmente', () => {
    fixture.detectChanges();

    expect(
      reporteServiceMock.getProductosMasVendidos,
    ).not.toHaveBeenCalled();
  });

  it('debe mostrar el componente del ranking', () => {
    seleccionarRanking();

    expect(
      fixture.nativeElement.querySelector(
        'app-reporte-productos-vendidos',
      ),
    ).toBeTruthy();
  });

  it('debe consultar el ranking al seleccionarlo', () => {
    seleccionarRanking();

    expect(
      reporteServiceMock.getProductosMasVendidos,
    ).toHaveBeenCalledTimes(1);
  });

  it('debe consultar diez productos inicialmente', () => {
    seleccionarRanking();

    expect(
      reporteServiceMock.getProductosMasVendidos,
    ).toHaveBeenCalledWith(
      expect.objectContaining({
        limite: 10,
      }),
    );
  });

  it('debe mostrar los filtros del ranking', () => {
    seleccionarRanking();

    expect(fixture.nativeElement.textContent)
      .toContain('Filtros del ranking');
  });

  it('debe mostrar el producto líder', () => {
    seleccionarRanking();

    expect(
      fixture.nativeElement.querySelector('.leader-name')
        .textContent,
    ).toContain('Tornillo hexagonal');
  });

  it('debe mostrar el importe total del ranking', () => {
    seleccionarRanking();

    expect(
      fixture.nativeElement.querySelector('.stat-total')
        .textContent,
    ).toContain('56.794,06');
  });

  it('debe mostrar los dos productos del ranking', () => {
    seleccionarRanking();

    expect(
      fixture.nativeElement.querySelectorAll('tbody tr')
        .length,
    ).toBe(2);
  });

  it('debe mostrar las cantidades fraccionarias', () => {
    seleccionarRanking();

    expect(fixture.nativeElement.textContent)
      .toContain('25,625');
  });

  it('debe mostrar el gráfico de productos', () => {
    seleccionarRanking();

    expect(
      fixture.nativeElement.querySelectorAll('.chart-bar')
        .length,
    ).toBe(2);
  });

  it('no debe mostrar el mensaje de integración pendiente', () => {
    seleccionarRanking();

    expect(
      fixture.nativeElement.querySelector(
        '.report-placeholder',
      ),
    ).toBeNull();
  });

  it('no debe mostrar el resumen general', () => {
    seleccionarRanking();

    expect(
      fixture.nativeElement.querySelector(
        'app-reporte-resumen',
      ),
    ).toBeNull();
  });

  it('debe retirar el reporte comercial al seleccionar el ranking', () => {
    component.seleccionarReporte('ventas');
    fixture.detectChanges();

    seleccionarRanking();

    expect(
      fixture.nativeElement.querySelector(
        'app-reporte-comercial',
      ),
    ).toBeNull();
  });

  it('debe retirar el ranking al seleccionar otro reporte', () => {
    seleccionarRanking();

    component.seleccionarReporte('compras');
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        'app-reporte-productos-vendidos',
      ),
    ).toBeNull();
  });

  it('no debe repetir la consulta al seleccionar nuevamente el ranking', () => {
    seleccionarRanking();
    seleccionarRanking();

    expect(
      reporteServiceMock.getProductosMasVendidos,
    ).toHaveBeenCalledTimes(1);
  });

  it('debe volver a consultar el ranking al regresar', () => {
    seleccionarRanking();

    component.seleccionarReporte('resumen');
    fixture.detectChanges();

    seleccionarRanking();

    expect(
      reporteServiceMock.getProductosMasVendidos,
    ).toHaveBeenCalledTimes(2);
  });

  it('no debe consultar el ranking sin permiso', () => {
    permiso.set(false);

    seleccionarRanking();

    expect(
      reporteServiceMock.getProductosMasVendidos,
    ).not.toHaveBeenCalled();
  });

  it('debe retirar el ranking al perder el permiso', () => {
    seleccionarRanking();

    permiso.set(false);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        'app-reporte-productos-vendidos',
      ),
    ).toBeNull();
  });
});
describe('Integración del reporte de stock bajo', () => {
  function seleccionarStockBajo(): void {
    component.seleccionarReporte('stock-bajo');
    fixture.detectChanges();
  }

  it('no debe consultar stock bajo inicialmente', () => {
    fixture.detectChanges();

    expect(
      reporteServiceMock.getReporteStockBajo,
    ).not.toHaveBeenCalled();
  });

  it('debe mostrar el componente de stock bajo', () => {
    seleccionarStockBajo();

    expect(
      fixture.nativeElement.querySelector(
        'app-reporte-stock-bajo',
      ),
    ).toBeTruthy();
  });

  it('debe consultar el reporte al seleccionarlo', () => {
    seleccionarStockBajo();

    expect(
      reporteServiceMock.getReporteStockBajo,
    ).toHaveBeenCalledTimes(1);
  });

  it('debe consultar la primera página inicialmente', () => {
    seleccionarStockBajo();

    expect(
      reporteServiceMock.getReporteStockBajo,
    ).toHaveBeenCalledWith({
      pagina: 1,
      tamanoPagina: 20,
    });
  });

  it('debe mostrar el encabezado del inventario', () => {
    seleccionarStockBajo();

    expect(fixture.nativeElement.textContent)
      .toContain('Estado del inventario');
  });

  it('debe mostrar el total de productos afectados', () => {
    seleccionarStockBajo();

    expect(
      fixture.nativeElement.querySelector(
        '.stat-total strong',
      ).textContent.trim(),
    ).toBe('3');
  });

  it('debe mostrar los productos sin stock', () => {
    seleccionarStockBajo();

    expect(
      fixture.nativeElement.querySelector(
        '.stat-empty strong',
      ).textContent.trim(),
    ).toBe('2');
  });

  it('debe mostrar los productos con stock bajo', () => {
    seleccionarStockBajo();

    expect(
      fixture.nativeElement.querySelector(
        '.stat-low strong',
      ).textContent.trim(),
    ).toBe('1');
  });

  it('debe mostrar las tres filas de productos', () => {
    seleccionarStockBajo();

    expect(
      fixture.nativeElement.querySelectorAll(
        'tbody tr',
      ).length,
    ).toBe(3);
  });

  it('debe mostrar los estados sin stock', () => {
    seleccionarStockBajo();

    expect(
      fixture.nativeElement.querySelectorAll(
        '.status-empty',
      ).length,
    ).toBe(2);
  });

  it('debe mostrar los estados de stock bajo', () => {
    seleccionarStockBajo();

    expect(
      fixture.nativeElement.querySelectorAll(
        '.status-low',
      ).length,
    ).toBe(1);
  });

  it('debe mostrar las cantidades fraccionarias', () => {
    seleccionarStockBajo();

    expect(fixture.nativeElement.textContent)
      .toContain('2,625');

    expect(fixture.nativeElement.textContent)
      .toContain('7,375');
  });

  it('debe mostrar las barras de nivel de stock', () => {
    seleccionarStockBajo();

    expect(
      fixture.nativeElement.querySelectorAll(
        '.stock-bar',
      ).length,
    ).toBe(3);
  });

  it('debe mostrar los controles de paginación', () => {
    seleccionarStockBajo();

    expect(
      fixture.nativeElement.querySelector(
        '.pagination-controls',
      ),
    ).toBeTruthy();
  });

  it('debe mostrar el selector de tamaño de página', () => {
    seleccionarStockBajo();

    expect(
      fixture.nativeElement.querySelectorAll(
        '#stock-tamano-pagina option',
      ).length,
    ).toBe(4);
  });

  it('no debe mostrar el mensaje de integración pendiente', () => {
    seleccionarStockBajo();

    expect(
      fixture.nativeElement.querySelector(
        '.report-placeholder',
      ),
    ).toBeNull();
  });

  it('debe retirar el resumen general al seleccionar stock bajo', () => {
    fixture.detectChanges();

    seleccionarStockBajo();

    expect(
      fixture.nativeElement.querySelector(
        'app-reporte-resumen',
      ),
    ).toBeNull();
  });

  it('debe retirar el ranking al seleccionar stock bajo', () => {
    component.seleccionarReporte('productos-mas-vendidos');
    fixture.detectChanges();

    seleccionarStockBajo();

    expect(
      fixture.nativeElement.querySelector(
        'app-reporte-productos-vendidos',
      ),
    ).toBeNull();
  });

  it('debe retirar stock bajo al seleccionar otro reporte', () => {
    seleccionarStockBajo();

    component.seleccionarReporte('ventas');
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        'app-reporte-stock-bajo',
      ),
    ).toBeNull();
  });

  it('no debe repetir la consulta al seleccionar nuevamente stock bajo', () => {
    seleccionarStockBajo();
    seleccionarStockBajo();

    expect(
      reporteServiceMock.getReporteStockBajo,
    ).toHaveBeenCalledTimes(1);
  });

  it('debe volver a consultar stock bajo al regresar', () => {
    seleccionarStockBajo();

    component.seleccionarReporte('resumen');
    fixture.detectChanges();

    seleccionarStockBajo();

    expect(
      reporteServiceMock.getReporteStockBajo,
    ).toHaveBeenCalledTimes(2);
  });

  it('no debe consultar stock bajo sin permiso', () => {
    permiso.set(false);

    seleccionarStockBajo();

    expect(
      reporteServiceMock.getReporteStockBajo,
    ).not.toHaveBeenCalled();
  });

  it('debe retirar el reporte al perder el permiso', () => {
    seleccionarStockBajo();

    permiso.set(false);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        'app-reporte-stock-bajo',
      ),
    ).toBeNull();
  });
});
describe('Integración del reporte de valorización', () => {
  function seleccionarValorizacion(): void {
    component.seleccionarReporte('valorizacion-inventario');
    fixture.detectChanges();
  }

  it('no debe consultar la valorización inicialmente', () => {
    fixture.detectChanges();

    expect(
      reporteServiceMock.getValorizacionInventario,
    ).not.toHaveBeenCalled();
  });

  it('debe mostrar el componente de valorización', () => {
    seleccionarValorizacion();

    expect(
      fixture.nativeElement.querySelector(
        'app-reporte-valorizacion',
      ),
    ).toBeTruthy();
  });

  it('debe consultar la valorización al seleccionarla', () => {
    seleccionarValorizacion();

    expect(
      reporteServiceMock.getValorizacionInventario,
    ).toHaveBeenCalledTimes(1);
  });

  it('debe consultar la valorización sin filtros', () => {
    seleccionarValorizacion();

    expect(
      reporteServiceMock.getValorizacionInventario,
    ).toHaveBeenCalledWith();
  });

  it('debe actualizar el encabezado del reporte', () => {
    seleccionarValorizacion();

    expect(
      fixture.nativeElement.querySelector(
        '#report-title',
      ).textContent.trim(),
    ).toBe('Valorización de inventario');
  });

  it('debe identificar el reporte como estado actual', () => {
    seleccionarValorizacion();

    expect(
      fixture.nativeElement.querySelector(
        '.report-type-badge',
      ).textContent.trim(),
    ).toBe('Estado actual');
  });

  it('debe mostrar la valorización total', () => {
    seleccionarValorizacion();

    expect(
      fixture.nativeElement.querySelector(
        '.hero-content strong',
      ).textContent,
    ).toContain('5.000.000,00');
  });

  it('debe mostrar la cantidad total de productos', () => {
    seleccionarValorizacion();

    expect(
      fixture.nativeElement.querySelector(
        '.stat-products strong',
      ).textContent.trim(),
    ).toBe('100');
  });

  it('debe mostrar los productos con stock', () => {
    seleccionarValorizacion();

    expect(
      fixture.nativeElement.querySelector(
        '.stat-in-stock strong',
      ).textContent.trim(),
    ).toBe('80');
  });

  it('debe mostrar los productos sin stock', () => {
    seleccionarValorizacion();

    expect(
      fixture.nativeElement.querySelector(
        '.stat-out-of-stock strong',
      ).textContent.trim(),
    ).toBe('20');
  });

  it('debe mostrar la valorización de productos activos', () => {
    seleccionarValorizacion();

    expect(
      fixture.nativeElement.querySelector(
        'tbody tr:first-child .amount',
      ).textContent,
    ).toContain('4.500.000,00');
  });

  it('debe mostrar la valorización de productos inactivos', () => {
    seleccionarValorizacion();

    expect(
      fixture.nativeElement.querySelector(
        'tbody tr:last-child .amount',
      ).textContent,
    ).toContain('500.000,00');
  });

  it('debe mostrar el gráfico de distribución', () => {
    seleccionarValorizacion();

    expect(
      fixture.nativeElement.querySelector(
        '.distribution-track',
      ),
    ).toBeTruthy();
  });

  it('debe mostrar los segmentos de distribución', () => {
    seleccionarValorizacion();

    expect(
      fixture.nativeElement.querySelectorAll(
        '.distribution-segment',
      ).length,
    ).toBe(2);
  });

  it('debe mostrar el gráfico de disponibilidad', () => {
    seleccionarValorizacion();

    expect(
      fixture.nativeElement.querySelector(
        '.availability-chart',
      ),
    ).toBeTruthy();
  });

  it('debe mostrar el porcentaje de disponibilidad', () => {
    seleccionarValorizacion();

    expect(
      fixture.nativeElement.querySelector(
        '.chart-center strong',
      ).textContent.trim(),
    ).toBe('80,0 %');
  });

  it('debe mostrar el detalle de valorización', () => {
    seleccionarValorizacion();

    expect(
      fixture.nativeElement.querySelectorAll(
        'tbody tr',
      ).length,
    ).toBe(2);
  });

  it('debe aclarar que la valorización utiliza el precio de venta', () => {
    seleccionarValorizacion();

    expect(
      fixture.nativeElement.textContent,
    ).toContain('No representa el costo de adquisición.');
  });

  it('debe mostrar la fecha de consulta', () => {
    seleccionarValorizacion();

    expect(
      fixture.nativeElement.querySelector(
        '.update-information',
      ).textContent,
    ).toContain('15:00');
  });

  it('no debe mostrar el mensaje de integración pendiente', () => {
    seleccionarValorizacion();

    expect(
      fixture.nativeElement.querySelector(
        '.report-placeholder',
      ),
    ).toBeNull();
  });

  it('debe retirar el resumen al seleccionar valorización', () => {
    fixture.detectChanges();

    seleccionarValorizacion();

    expect(
      fixture.nativeElement.querySelector(
        'app-reporte-resumen',
      ),
    ).toBeNull();
  });

  it('debe retirar stock bajo al seleccionar valorización', () => {
    component.seleccionarReporte('stock-bajo');
    fixture.detectChanges();

    seleccionarValorizacion();

    expect(
      fixture.nativeElement.querySelector(
        'app-reporte-stock-bajo',
      ),
    ).toBeNull();
  });

  it('debe retirar la valorización al seleccionar otro reporte', () => {
    seleccionarValorizacion();

    component.seleccionarReporte('ventas');
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        'app-reporte-valorizacion',
      ),
    ).toBeNull();
  });

  it('no debe repetir la consulta al seleccionar nuevamente valorización', () => {
    seleccionarValorizacion();
    seleccionarValorizacion();

    expect(
      reporteServiceMock.getValorizacionInventario,
    ).toHaveBeenCalledTimes(1);
  });

  it('debe volver a consultar la valorización al regresar', () => {
    seleccionarValorizacion();

    component.seleccionarReporte('resumen');
    fixture.detectChanges();

    seleccionarValorizacion();

    expect(
      reporteServiceMock.getValorizacionInventario,
    ).toHaveBeenCalledTimes(2);
  });

  it('debe actualizar la valorización mediante el botón Actualizar', () => {
    seleccionarValorizacion();

    const boton: HTMLButtonElement =
      fixture.nativeElement.querySelector(
        'app-reporte-valorizacion .button-secondary',
      );

    boton.click();

    expect(
      reporteServiceMock.getValorizacionInventario,
    ).toHaveBeenCalledTimes(2);
  });

  it('no debe consultar la valorización sin permiso', () => {
    permiso.set(false);

    seleccionarValorizacion();

    expect(
      reporteServiceMock.getValorizacionInventario,
    ).not.toHaveBeenCalled();
  });

  it('debe retirar la valorización al perder el permiso', () => {
    seleccionarValorizacion();

    permiso.set(false);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector(
        'app-reporte-valorizacion',
      ),
    ).toBeNull();
  });
});
describe('Integración del reporte de cobros', () => {
  function seleccionarCobros(): void {
    component.seleccionarReporte('cobros-por-metodo');
    fixture.detectChanges();
  }

  it('no debe consultar cobros inicialmente', () => {
    fixture.detectChanges();

    expect(reporteServiceMock.getCobrosPorMetodo)
      .not.toHaveBeenCalled();
  });

  it('debe mostrar el componente de cobros', () => {
    seleccionarCobros();

    expect(
      fixture.nativeElement.querySelector(
        'app-reporte-cobros',
      ),
    ).toBeTruthy();
  });

  it('debe consultar los cobros al seleccionar el reporte', () => {
    seleccionarCobros();

    expect(reporteServiceMock.getCobrosPorMetodo)
      .toHaveBeenCalledTimes(1);
  });

  it('debe enviar un período de treinta días', () => {
    seleccionarCobros();

    const filtros = reporteServiceMock.getCobrosPorMetodo
      .mock.calls as unknown as Array<
        [{ desde: string; hasta: string }]
      >;

    const periodo = filtros[0][0];

    expect(
      (new Date(periodo.hasta).getTime() -
        new Date(periodo.desde).getTime()) / 86400000,
    ).toBe(30);
  });

  it('debe actualizar el encabezado', () => {
    seleccionarCobros();

    expect(
      fixture.nativeElement.querySelector('#report-title')
        .textContent.trim(),
    ).toBe('Cobros por método de pago');
  });

  it('debe identificar el reporte por período', () => {
    seleccionarCobros();

    expect(
      fixture.nativeElement.querySelector('.report-type-badge')
        .textContent.trim(),
    ).toBe('Por período');
  });

  it('debe mostrar los cuatro indicadores', () => {
    seleccionarCobros();

    expect(
      fixture.nativeElement.querySelectorAll('.stat-card').length,
    ).toBe(4);
  });

  it.each([
    ['.stat-total', '100.000,00'],
    ['.stat-payments strong', '5'],
    ['.stat-cash', '40.000,00'],
    ['.stat-electronic', '60.000,00'],
  ])('debe mostrar el indicador %s', (selector, valor) => {
    seleccionarCobros();

    expect(
      fixture.nativeElement.querySelector(selector).textContent,
    ).toContain(valor);
  });

  it('debe mostrar los filtros de período', () => {
    seleccionarCobros();

    expect(
      fixture.nativeElement.querySelector('.period-form'),
    ).toBeTruthy();
  });

  it('debe mostrar los métodos de pago', () => {
    seleccionarCobros();

    expect(fixture.nativeElement.textContent)
      .toContain('Transferencia bancaria');

    expect(fixture.nativeElement.textContent)
      .toContain('Efectivo');
  });

  it('debe mostrar las dos filas de resultados', () => {
    seleccionarCobros();

    expect(
      fixture.nativeElement.querySelectorAll('tbody tr').length,
    ).toBe(2);
  });

  it('debe mostrar las dos barras del gráfico', () => {
    seleccionarCobros();

    expect(
      fixture.nativeElement.querySelectorAll('.chart-bar').length,
    ).toBe(2);
  });

  it('debe representar la participación de efectivo', () => {
    seleccionarCobros();

    const barra: HTMLElement =
      fixture.nativeElement.querySelector('.cash-bar');

    expect(barra.style.width).toBe('40%');
  });

  it('debe mostrar el total de la tabla', () => {
    seleccionarCobros();

    expect(
      fixture.nativeElement.querySelector('tfoot .amount')
        .textContent,
    ).toContain('100.000,00');
  });

  it('no debe mostrar el mensaje de integración pendiente', () => {
    seleccionarCobros();

    expect(
      fixture.nativeElement.querySelector('.report-placeholder'),
    ).toBeNull();
  });

  it('debe retirar el resumen al seleccionar cobros', () => {
    fixture.detectChanges();
    seleccionarCobros();

    expect(
      fixture.nativeElement.querySelector('app-reporte-resumen'),
    ).toBeNull();
  });

  it('debe retirar la valorización al seleccionar cobros', () => {
    component.seleccionarReporte('valorizacion-inventario');
    fixture.detectChanges();

    seleccionarCobros();

    expect(
      fixture.nativeElement.querySelector(
        'app-reporte-valorizacion',
      ),
    ).toBeNull();
  });

  it('debe retirar cobros al seleccionar otro reporte', () => {
    seleccionarCobros();

    component.seleccionarReporte('ventas');
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('app-reporte-cobros'),
    ).toBeNull();
  });

  it('no debe repetir la consulta al seleccionar nuevamente cobros', () => {
    seleccionarCobros();
    seleccionarCobros();

    expect(reporteServiceMock.getCobrosPorMetodo)
      .toHaveBeenCalledTimes(1);
  });

  it('debe volver a consultar cobros al regresar', () => {
    seleccionarCobros();

    component.seleccionarReporte('resumen');
    fixture.detectChanges();

    seleccionarCobros();

    expect(reporteServiceMock.getCobrosPorMetodo)
      .toHaveBeenCalledTimes(2);
  });

  it('debe permitir restablecer el período', () => {
    seleccionarCobros();

    fixture.nativeElement
      .querySelector('app-reporte-cobros .button-secondary')
      .click();

    expect(reporteServiceMock.getCobrosPorMetodo)
      .toHaveBeenCalledTimes(2);
  });

  it('no debe consultar cobros sin permiso', () => {
    permiso.set(false);
    seleccionarCobros();

    expect(reporteServiceMock.getCobrosPorMetodo)
      .not.toHaveBeenCalled();
  });

  it('debe retirar el reporte al perder el permiso', () => {
    seleccionarCobros();

    permiso.set(false);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('app-reporte-cobros'),
    ).toBeNull();
  });
});
describe('Integración del reporte de cajas', () => {
  function seleccionarCajas(): void {
    component.seleccionarReporte('cajas');
    fixture.detectChanges();
  }

  it('no debe consultar cajas inicialmente', () => {
    fixture.detectChanges();

    expect(reporteServiceMock.getReporteCajas)
      .not.toHaveBeenCalled();
  });

  it('debe mostrar el componente de cajas', () => {
    seleccionarCajas();

    expect(
      fixture.nativeElement.querySelector('app-reporte-cajas'),
    ).toBeTruthy();
  });

  it('debe consultar las cajas al seleccionar el reporte', () => {
    seleccionarCajas();

    expect(reporteServiceMock.getReporteCajas)
      .toHaveBeenCalledTimes(1);
  });

  it('debe enviar los filtros del período', () => {
    seleccionarCajas();

    expect(reporteServiceMock.getReporteCajas)
      .toHaveBeenCalledWith(
        expect.objectContaining({
          desde: expect.any(String),
          hasta: expect.any(String),
        }),
      );
  });

  it('debe actualizar el encabezado', () => {
    seleccionarCajas();

    expect(
      fixture.nativeElement.querySelector('#report-title')
        .textContent.trim(),
    ).toBe('Reporte de cajas');
  });

  it('debe identificar el reporte por período', () => {
    seleccionarCajas();

    expect(
      fixture.nativeElement.querySelector('.report-type-badge')
        .textContent.trim(),
    ).toBe('Por período');
  });

  it('debe mostrar los seis indicadores', () => {
    seleccionarCajas();

    expect(
      fixture.nativeElement.querySelectorAll('.stat-card').length,
    ).toBe(6);
  });

  it.each([
    ['.stat-total strong', '2'],
    ['.stat-open strong', '1'],
    ['.stat-closed strong', '1'],
    ['.stat-collections strong', '28.400,00'],
    ['.stat-incomes strong', '5.000,00'],
    ['.stat-expenses strong', '2.000,00'],
  ])('debe mostrar correctamente el indicador %s', (selector, valor) => {
    seleccionarCajas();

    expect(
      fixture.nativeElement.querySelector(selector).textContent,
    ).toContain(valor);
  });

  it('debe mostrar la distribución de cobros', () => {
    seleccionarCajas();

    expect(
      fixture.nativeElement.querySelector('.distribution-content'),
    ).toBeTruthy();

    expect(
      fixture.nativeElement.querySelectorAll('.chart-bar').length,
    ).toBe(2);
  });

  it('debe mostrar los resultados de arqueos', () => {
    seleccionarCajas();

    expect(fixture.nativeElement.textContent)
      .toContain('Resultados de arqueos');
  });

  it('debe mostrar una diferencia total de cero', () => {
    seleccionarCajas();

    expect(
      fixture.nativeElement.querySelector('.audit-total strong')
        .textContent,
    ).toContain('0,00');
  });

  it('debe mostrar las dos cajas', () => {
    seleccionarCajas();

    expect(
      fixture.nativeElement.querySelectorAll('tbody tr').length,
    ).toBe(2);
  });

  it('debe identificar la caja abierta', () => {
    seleccionarCajas();

    expect(
      fixture.nativeElement.querySelector('.status-open')
        .textContent.trim(),
    ).toBe('Abierta');
  });

  it('debe identificar la caja cerrada', () => {
    seleccionarCajas();

    expect(
      fixture.nativeElement.querySelector('.status-closed')
        .textContent.trim(),
    ).toBe('Cerrada');
  });

  it('debe identificar la caja cuadrada', () => {
    seleccionarCajas();

    expect(
      fixture.nativeElement.querySelector('.status-balanced')
        .textContent.trim(),
    ).toBe('Caja cuadrada');
  });

  it('debe identificar el arqueo pendiente', () => {
    seleccionarCajas();

    expect(
      fixture.nativeElement.querySelector('.status-pending')
        .textContent.trim(),
    ).toBe('Pendiente');
  });

  it('debe mostrar el filtro por estado', () => {
    seleccionarCajas();

    expect(
      fixture.nativeElement.querySelectorAll('#cajas-estado option')
        .length,
    ).toBe(3);
  });

  it('no debe mostrar el mensaje de integración pendiente', () => {
    seleccionarCajas();

    expect(
      fixture.nativeElement.querySelector('.report-placeholder'),
    ).toBeNull();
  });

  it('debe retirar el resumen al seleccionar cajas', () => {
    fixture.detectChanges();
    seleccionarCajas();

    expect(
      fixture.nativeElement.querySelector('app-reporte-resumen'),
    ).toBeNull();
  });

  it('debe retirar cobros al seleccionar cajas', () => {
    component.seleccionarReporte('cobros-por-metodo');
    fixture.detectChanges();

    seleccionarCajas();

    expect(
      fixture.nativeElement.querySelector('app-reporte-cobros'),
    ).toBeNull();
  });

  it('debe retirar cajas al seleccionar otro reporte', () => {
    seleccionarCajas();

    component.seleccionarReporte('ventas');
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('app-reporte-cajas'),
    ).toBeNull();
  });

  it('no debe repetir la consulta al seleccionar nuevamente cajas', () => {
    seleccionarCajas();
    seleccionarCajas();

    expect(reporteServiceMock.getReporteCajas)
      .toHaveBeenCalledTimes(1);
  });

  it('debe volver a consultar cajas al regresar', () => {
    seleccionarCajas();

    component.seleccionarReporte('resumen');
    fixture.detectChanges();

    seleccionarCajas();

    expect(reporteServiceMock.getReporteCajas)
      .toHaveBeenCalledTimes(2);
  });

  it('debe permitir restablecer el período', () => {
    seleccionarCajas();

    fixture.nativeElement
      .querySelector('app-reporte-cajas .button-secondary')
      .click();

    expect(reporteServiceMock.getReporteCajas)
      .toHaveBeenCalledTimes(2);
  });

  it('no debe consultar cajas sin permiso', () => {
    permiso.set(false);
    seleccionarCajas();

    expect(reporteServiceMock.getReporteCajas)
      .not.toHaveBeenCalled();
  });

  it('debe retirar el reporte al perder el permiso', () => {
    seleccionarCajas();

    permiso.set(false);
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('app-reporte-cajas'),
    ).toBeNull();
  });
});
});
