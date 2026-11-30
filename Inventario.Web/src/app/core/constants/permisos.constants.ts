export const Permisos = {
  ProductosVer: 'PRODUCTOS_VER',
  ProductosGestionar: 'PRODUCTOS_GESTIONAR',
  CategoriasGestionar: 'CATEGORIAS_GESTIONAR',
  UnidadesGestionar: 'UNIDADES_GESTIONAR',
  MarcasGestionar: 'MARCAS_GESTIONAR',
  ProveedoresGestionar: 'PROVEEDORES_GESTIONAR',
  StockGestionar: 'STOCK_GESTIONAR',
  ComprasGestionar: 'COMPRAS_GESTIONAR',
  ClientesGestionar: 'CLIENTES_GESTIONAR',
  VentasVer: 'VENTAS_VER',
  VentasGestionar: 'VENTAS_GESTIONAR',
  CajaGestionar: 'CAJA_GESTIONAR',
  CobrosRegistrar: 'COBROS_REGISTRAR',
  MetodosPagoGestionar: 'METODOS_PAGO_GESTIONAR',
  ReportesVer: 'REPORTES_VER',
  UsuariosGestionar: 'USUARIOS_GESTIONAR',
  RolesGestionar: 'ROLES_GESTIONAR',
  PermisosGestionar: 'PERMISOS_GESTIONAR',
  AuditoriaVer: 'AUDITORIA_VER'
} as const;

export type CodigoPermiso =
  typeof Permisos[keyof typeof Permisos];