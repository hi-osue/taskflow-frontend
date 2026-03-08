/**
 * ============================================================
 *  GUARDS DE RUTA
 *  authGuard  — Verifica que el usuario esté autenticado
 *  roleGuard  — Verifica que el usuario tenga el rol requerido
 *
 *  Uso en app.routes.ts:
 *    { path: 'admin', canActivate: [authGuard, roleGuard(['admin'])] }
 * ============================================================
 */
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { UserRole } from '../../shared/models/models';

/**
 * Guard que protege rutas que requieren autenticación.
 * Si el usuario no está autenticado, redirige al login.
 */
export const authGuard: CanActivateFn = () => {
  const auth   = inject(AuthService);
  const router = inject(Router);

  // Verificar si hay sesión activa con token válido
  if (auth.isAuthenticated()) return true;

  // Sin sesión: redirigir al login
  router.navigate(['/login']);
  return false;
};

/**
 * Factory que genera un guard de rol dinámico.
 * Verifica que el usuario tenga uno de los roles permitidos.
 * Si no tiene acceso, redirige a /unauthorized.
 *
 * @param allowedRoles - Array de roles que pueden acceder a la ruta
 */
export const roleGuard = (allowedRoles: UserRole[]): CanActivateFn => {
  return () => {
    const auth   = inject(AuthService);
    const router = inject(Router);

    const role = auth.getRole(); // obtener rol del usuario actual

    // Verificar que el rol esté en la lista de roles permitidos
    if (role && allowedRoles.includes(role)) return true;

    // Sin el rol requerido: redirigir a página de acceso denegado
    router.navigate(['/unauthorized']);
    return false;
  };
};
