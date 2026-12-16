import { describe, it, expect } from 'vitest';

import { routes } from './app.routes';
import { authGuard } from './core/guards/auth.guard';
import { ComprasComponent } from './features/compras/compras.component';

describe('AppRoutes', () => {
  const rutaPrincipal = routes.find(
    ruta => ruta.path === '' && ruta.children
  );

  const rutaCompras = rutaPrincipal?.children?.find(
    ruta => ruta.path === 'compras'
  );

  it('debe definir las rutas de la aplicación', () => {
    expect(routes.length).toBeGreaterThan(0);
  });

  it('debe redirigir la ruta inicial al login', () => {
    const ruta = routes.find(
      ruta => ruta.path === '' && ruta.redirectTo === 'login'
    );

    expect(ruta).toBeDefined();
    expect(ruta?.pathMatch).toBe('full');
  });

  it('debe definir la ruta de inicio de sesión', () => {
    expect(
      routes.some(ruta => ruta.path === 'login')
    ).toBe(true);
  });

  it('debe definir una ruta principal protegida', () => {
    expect(rutaPrincipal).toBeDefined();
  });

  it('debe proteger la ruta principal mediante authGuard', () => {
    expect(rutaPrincipal?.canActivate).toContain(authGuard);
  });

  it('debe proteger las rutas hijas mediante authGuard', () => {
    expect(rutaPrincipal?.canActivateChild).toContain(authGuard);
  });

  it('debe registrar la ruta de Compras', () => {
    expect(rutaCompras).toBeDefined();
    expect(rutaCompras?.path).toBe('compras');
  });

  it('debe registrar una guarda para la ruta de Compras', () => {
    expect(rutaCompras?.canActivate).toBeDefined();
    expect(rutaCompras?.canActivate?.length).toBeGreaterThan(0);
  });

  it('debe utilizar carga diferida para Compras', () => {
    expect(rutaCompras?.loadComponent).toBeDefined();
    expect(rutaCompras?.component).toBeUndefined();
  });

  it('debe cargar ComprasComponent correctamente', async () => {
    const componente = await rutaCompras?.loadComponent?.();

    expect(componente).toBe(ComprasComponent);
  });

  it('debe definir una ruta para direcciones desconocidas', () => {
    const ruta = routes.find(
      ruta => ruta.path === '**'
    );

    expect(ruta).toBeDefined();
    expect(ruta?.redirectTo).toBe('login');
  });

  it('debe mantener la ruta comodín al final', () => {
    expect(routes[routes.length - 1].path).toBe('**');
  });
});