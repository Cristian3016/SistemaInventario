import { Routes } from '@angular/router';

import { authGuard } from './core/guards/auth.guard';
import { permisoGuard } from './core/guards/permiso.guard';
import { Permisos } from './core/constants/permisos.constants';
import { permissionGuard } from './core/guards/permission.guard';
import { anyPermissionGuard } from './core/guards/any-permission.guard';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'login',
    pathMatch: 'full',
  },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login.component')
        .then(m => m.LoginComponent),
  },
  {
    path: '',
    canActivate: [authGuard],
    canActivateChild: [authGuard],
    loadComponent: () =>
      import('./core/layouts/main-layout/main-layout.component')
        .then(m => m.MainLayoutComponent),
    children: [
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard.component')
            .then(m => m.DashboardComponent),
      },
      {
        path: 'productos',
        canActivate: [
          permisoGuard(Permisos.ProductosVer),
        ],
        loadComponent: () =>
          import('./features/productos/productos.component')
            .then(m => m.ProductosComponent),
      },
      {
        path: 'categorias',
        canActivate: [
          permissionGuard(Permisos.CategoriasGestionar),
        ],
        loadComponent: () =>
          import('./features/categorias/categorias.component')
            .then(m => m.CategoriasComponent),
      },
      {
        path: 'marcas',
        canActivate: [
          permissionGuard(Permisos.MarcasGestionar),
        ],
        loadComponent: () =>
          import('./features/marcas/marcas.component')
            .then(m => m.MarcasComponent),
      },
      {
        path: 'unidades-medida',
        canActivate: [
          permissionGuard(Permisos.UnidadesGestionar),
        ],
        loadComponent: () =>
          import('./features/unidades-medida/unidades-medida.component')
            .then(m => m.UnidadesMedidaComponent),
      },
      {
        path: 'proveedores',
        canActivate: [
          permissionGuard(Permisos.ProveedoresGestionar),
        ],
        loadComponent: () =>
          import('./features/proveedores/proveedores.component')
            .then(m => m.ProveedoresComponent),
      },
      {
        path: 'inventario',
        canActivate: [
          permissionGuard(Permisos.StockGestionar),
        ],
        loadComponent: () =>
          import('./features/inventario/inventario.component')
            .then(m => m.InventarioComponent),
      },
      {
        path: 'clientes',
        canActivate: [
          permissionGuard(Permisos.ClientesGestionar),
        ],
        loadComponent: () =>
          import('./features/clientes/clientes.component')
            .then(m => m.ClientesComponent),
      },
      {
        path: 'compras',
        canActivate: [
          permissionGuard(Permisos.ComprasGestionar),
        ],
        loadComponent: () =>
          import('./features/compras/compras.component')
            .then(m => m.ComprasComponent),
      },
      {
        path: 'ventas',
        canActivate: [
          permissionGuard(Permisos.VentasVer),
        ],
        loadComponent: () =>
          import('./features/ventas/ventas.component')
            .then(m => m.VentasComponent),
      },
      {
        path: 'caja',
        canActivate: [
          permissionGuard(Permisos.CajaGestionar),
        ],
        loadComponent: () =>
          import('./features/caja/caja.component')
            .then(m => m.CajaComponent),
      },
      {
        path: 'reportes',
        canActivate: [
          permissionGuard(Permisos.ReportesVer),
        ],
        loadComponent: () =>
          import('./features/reportes/reportes.component')
            .then(m => m.ReportesComponent),
      },
      {
        path: 'usuarios',
        canActivate: [
          permissionGuard(Permisos.UsuariosGestionar),
        ],
        loadComponent: () =>
          import('./features/usuarios/usuarios.component')
            .then(m => m.UsuariosComponent),
      },
      {
        path: 'roles-permisos',
        canActivate: [
          anyPermissionGuard(
            Permisos.RolesGestionar,
            Permisos.PermisosGestionar,
          ),
        ],
        loadComponent: () =>
          import('./features/roles-permisos/roles-permisos.component')
            .then(m => m.RolesPermisosComponent),
      },
      {
  path: 'auditoria',
  canActivate: [
    permissionGuard(Permisos.AuditoriaVer),
  ],
  loadComponent: () =>
    import('./features/auditoria/auditoria.component')
      .then(m => m.AuditoriaComponent),
},
    ],
  },
  {
    path: '**',
    redirectTo: 'login',
  },
];