/**
 * ============================================================
 *  SERVICIO: AuthService
 *  Responsabilidades:
 *    - Login / Logout
 *    - Almacenar token JWT en localStorage
 *    - Proveer datos del usuario autenticado
 *    - Métodos de verificación de rol para guards
 * ============================================================
 */
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { CacheService } from './cache.service';
import { UserRole } from '../../shared/models/models';
import { environment } from '../../../environments/environment';

/** Estructura del usuario autenticado que se guarda en localStorage */
export interface CurrentUser {
  id:           number;
  name:         string;
  apellido?:    string;
  email:        string;
  role:         string;
  companyId?:   number;
  companyName?: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly API = `${environment.apiUrl}/auth`;

  // Usuario en memoria para acceso rápido sin parsear localStorage
  private _user: CurrentUser | null = null;

  constructor(private http: HttpClient, private cache: CacheService) {
    // Restaurar usuario de localStorage al iniciar la aplicación
    const saved = localStorage.getItem('taskadmin_user');
    if (saved) {
      try {
        this._user = JSON.parse(saved);
      } catch {
        // Si el JSON está corrupto, limpiar
        localStorage.removeItem('taskadmin_user');
      }
    }
  }

  /**
   * Autentica al usuario contra el backend.
   * Si el login es exitoso, guarda el token y datos del usuario.
   */
  login(email: string, password: string): Observable<any> {
    return this.http.post<any>(`${this.API}/login`, { email, password }).pipe(
      tap(res => {
        if (res.ok) {
          // Guardar JWT en localStorage
          localStorage.setItem('taskadmin_token', res.token);

          // Mapear la respuesta del backend al formato del frontend
          const u = res.user;
          this._user = {
            id:          u.id,
            name:        u.nombre,
            apellido:    u.apellido,
            email:       u.email,
            role:        u.rol,  // backend devuelve: 'admin' | 'gerente' | 'empleado'
            companyId:   u.company_id,
            companyName: u.companyName,
          };

          // Persistir usuario en localStorage para refrescos de página
          localStorage.setItem('taskadmin_user', JSON.stringify(this._user));
        }
      })
    );
  }

  /**
   * Cierra la sesión: limpia localStorage y navega al login.
   */
  logout(): void {
    localStorage.removeItem('taskadmin_token');
    localStorage.removeItem('taskadmin_user');
    this._user = null;
    this.cache.clearAll(); // limpiar cache al cerrar sesión
  }

  // ── Getters de datos del usuario ─────────────────────────
  currentUser(): CurrentUser | null { return this._user; }
  getToken(): string | null         { return localStorage.getItem('taskadmin_token'); }

  // ── Métodos de verificación (usados por Guards) ──────────

  /** Verifica si hay una sesión activa con token válido */
  isLoggedIn(): boolean      { return !!this.getToken() && !!this._user; }

  /** Alias de isLoggedIn() — requerido por authGuard */
  isAuthenticated(): boolean { return this.isLoggedIn(); }

  /**
   * Retorna el rol del usuario actual.
   * Usado por roleGuard para proteger rutas por rol.
   */
  getRole(): UserRole | null {
    return (this._user?.role as UserRole) ?? null;
  }

  /** Verifica si el usuario tiene uno de los roles indicados */
  hasRole(...roles: string[]): boolean {
    return !!this._user && roles.includes(this._user.role);
  }
}
