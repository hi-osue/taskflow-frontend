/**
 * ============================================================
 *  SERVICIOS DE DATOS
 *  CompanyService — CRUD de empresas
 *  UserService    — CRUD de usuarios
 *
 *  NOTA IMPORTANTE sobre el mapeo de campos:
 *  La BD usa nombres en español (nombre, telefono, company_id)
 *  El frontend usa nombres en inglés (name, phone, companyId)
 *  Estos servicios hacen la conversión en ambas direcciones.
 * ============================================================
 */
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { CacheService } from './cache.service';
import { User, Company } from '../../shared/models/models';
import { environment } from '../../../environments/environment';

// ══════════════════════════════════════════════════════════════
//  COMPANY SERVICE
//  BD: companies(id, nombre, email, telefono)
// ══════════════════════════════════════════════════════════════
@Injectable({ providedIn: 'root' })
export class CompanyService {
  private readonly API = `${environment.apiUrl}/companies`;

  constructor(private http: HttpClient, private cache: CacheService) {}

  /**
   * Convierte la respuesta del backend (campos en español)
   * al formato que usa el frontend (campos en inglés).
   */
  private mapCompany(c: any): any {
    return {
      id:               c.id,
      name:             c.nombre,
      email:            c.email,
      phone:            c.telefono,
      active:           c.estado ?? 'activo',
      cantidadUsuarios: c.total_usuarios ?? 0,
      totalTareas:      c.total_tareas   ?? 0,
    };
  }

  /** Obtiene todas las empresas con conteo de usuarios y tareas */
  getAll(): Observable<Company[]> {
    return this.cache.fetch('companies',
      () => this.http.get<any>(this.API).pipe(map(res => res.data.map((c: any) => this.mapCompany(c))))
    );
  }

  /** Obtiene una empresa por su ID */
  getById(id: number): Observable<Company> {
    return this.http.get<any>(`${this.API}/${id}`)
      .pipe(map(res => this.mapCompany(res.data)));
  }

  /**
   * Crea una nueva empresa.
   * Convierte los campos del frontend al formato que espera el backend.
   */
  create(company: any): Observable<any> {
    this.cache.clear('companies');
    return this.http.post<any>(this.API, {
      nombre:   company.name,
      email:    company.email,
      telefono: company.phone || company.telefono,
      estado:   company.active ?? 'activo',
    });
  }

  update(id: number, company: any): Observable<any> {
    this.cache.clear('companies');
    return this.http.put<any>(`${this.API}/${id}`, {
      nombre:   company.name,
      email:    company.email,
      telefono: company.phone || company.telefono,
      estado:   company.active ?? 'activo',
    });
  }

  /** Elimina una empresa por su ID */
  delete(id: number): Observable<any> {
    this.cache.clear('companies');
    return this.http.delete<any>(`${this.API}/${id}`);
  }
}

// ══════════════════════════════════════════════════════════════
//  USER SERVICE
//  BD: usuarios(id, nombre, apellido, cedula, edad, ciudad,
//               email, password, rol, company_id)
// ══════════════════════════════════════════════════════════════
@Injectable({ providedIn: 'root' })
export class UserService {
  private readonly API = `${environment.apiUrl}/users`;

  constructor(private http: HttpClient, private cache: CacheService) {}

  /**
   * Convierte la respuesta del backend al formato del frontend.
   * Mapea campos del backend (español) al frontend (inglés).
   */
  private mapUser(u: any): User {
    return {
      id:          u.id,
      name:        u.nombre,
      apellido:    u.apellido,
      cedula:      u.cedula,
      edad:        u.edad,
      ciudad:      u.ciudad,
      email:       u.email,
      role:        u.rol,  // backend devuelve: 'admin' | 'gerente' | 'empleado'
      companyId:   u.company_id,
      companyName: u.company_name,
      status:      'activo' as any,
    } as User;
  }

  /** Obtiene todos los usuarios (el backend filtra por rol si es gerente) */
  getAll(): Observable<User[]> {
    return this.cache.fetch('users',
      () => this.http.get<any>(this.API).pipe(map(res => res.data.map((u: any) => this.mapUser(u))))
    );
  }

  /** Obtiene usuarios de una empresa específica */
  getByCompany(companyId: number): Observable<User[]> {
    return this.cache.fetch(`users_company_${companyId}`,
      () => this.http.get<any>(`${this.API}/company/${companyId}`).pipe(map(res => res.data.map((u: any) => this.mapUser(u))))
    );
  }

  /** Alias de getByCompany — usado en componentes del gerente */
  getEmployeesByCompany(companyId: number): Observable<User[]> {
    return this.getByCompany(companyId);
  }

  /** Obtiene un usuario por su ID */
  getById(id: number): Observable<User> {
    return this.http.get<any>(`${this.API}/${id}`)
      .pipe(map(res => this.mapUser(res.data)));
  }

  /**
   * Crea un nuevo usuario.
   * Convierte los campos del frontend al formato del backend.
   * El rol se envía tal cual: 'admin' | 'gerente' | 'empleado'.
   */
  create(user: any): Observable<any> {
    this.cache.clearPrefix('users');
    return this.http.post<any>(this.API, {
      nombre:     user.name,
      apellido:   user.apellido,
      cedula:     user.cedula     || null,
      edad:       user.edad       || null,
      ciudad:     user.ciudad     || null,
      email:      user.email,
      password:   user.password,
      rol:        user.role || 'empleado',
      company_id: user.companyId  || null,
    });
  }

  /**
   * Actualiza un usuario (sin cambiar el password).
   * Para cambiar el password usar updatePassword().
   */
  update(id: number, user: any): Observable<any> {
    this.cache.clearPrefix('users');
    return this.http.put<any>(`${this.API}/${id}`, {
      nombre:     user.name,
      apellido:   user.apellido   || null,
      cedula:     user.cedula     || null,
      edad:       user.edad       || null,
      ciudad:     user.ciudad     || null,
      email:      user.email,
      rol:        user.role || 'empleado',
      company_id: user.companyId  || null,
    });
  }

  /**
   * Endpoint separado para cambiar contraseña.
   * El backend valida: mínimo 8 chars, una mayúscula, un número.
   */
  updatePassword(id: number, password: string): Observable<any> {
    return this.http.put<any>(`${this.API}/${id}/password`, { password });
  }

  /** Elimina un usuario por su ID */
  delete(id: number): Observable<any> {
    this.cache.clearPrefix('users');
    return this.http.delete<any>(`${this.API}/${id}`);
  }
}
