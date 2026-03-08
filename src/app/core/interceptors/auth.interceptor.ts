/**
 * ============================================================
 *  INTERCEPTOR: AuthInterceptor
 *  Agrega automáticamente el token JWT a todas las peticiones
 *  HTTP que se hagan al backend.
 *
 *  Sin este interceptor habría que agregar el header manualmente
 *  en cada llamada:
 *    headers: { Authorization: 'Bearer ' + token }
 *
 *  Con el interceptor, se agrega automáticamente a todas.
 * ============================================================
 */
import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { AuthService } from '../services/auth.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth  = inject(AuthService);
  const token = auth.getToken();

  // Si hay token, clonar el request y agregar el header Authorization
  if (token) {
    const authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
      },
    });
    return next(authReq); // continuar con el request modificado
  }

  // Sin token, dejar pasar el request sin modificar (ej: login)
  return next(req);
};
