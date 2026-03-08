/**
 * ============================================================
 *  SERVICIO: TaskService
 *  Responsabilidades:
 *    - CRUD completo de tareas
 *    - Mapeo de campos frontend ↔ backend
 *    - Limpieza de fecha_limite para MySQL DATEONLY
 *
 *  NOTA sobre fecha_limite:
 *  El input de Angular devuelve '2026-04-04T00:00:00.000Z' (ISO)
 *  MySQL DATEONLY espera '2026-04-04' (solo fecha)
 *  Por eso se usa .substring(0, 10) antes de enviar al backend.
 * ============================================================
 */
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { CacheService } from './cache.service';
import { Task, TaskStatus } from '../../shared/models/models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class TaskService {
  private readonly API = `${environment.apiUrl}/tasks`;

  constructor(private http: HttpClient, private cache: CacheService) {}

  /**
   * Limpia la fecha para que MySQL DATEONLY la acepte.
   * '2026-04-04T00:00:00.000Z' → '2026-04-04'
   */
  private cleanDate(date: any): string | null {
    return date ? date.toString().substring(0, 10) : null;
  }

  /** Obtiene todas las tareas (sin filtros) */
  getAll(): Observable<Task[]> {
    return this.cache.fetch('tasks_all',
      () => this.http.get<any>(this.API).pipe(map(res => res.data))
    );
  }

  /** Obtiene tareas de una empresa específica */
  getByCompany(companyId: number): Observable<Task[]> {
    return this.cache.fetch(`tasks_company_${companyId}`,
      () => this.http.get<any>(`${this.API}?company_id=${companyId}`).pipe(map(res => res.data))
    );
  }

  /** Obtiene tareas asignadas a un usuario específico */
  getByAssignee(userId: number): Observable<Task[]> {
    return this.cache.fetch(`tasks_user_${userId}`,
      () => this.http.get<any>(`${this.API}?asignado_id=${userId}`).pipe(map(res => res.data))
    );
  }

  /** Obtiene estadísticas globales de tareas — para el administrador */
  getStats(): Observable<any> {
    return this.cache.fetch('tasks_stats',
      () => this.http.get<any>(`${this.API}/stats`).pipe(map(res => res.data)),
      30_000 // stats se refrescan cada 30s
    );
  }

  /** Obtiene estadísticas filtradas por empresa — para el gerente */
  getStatsByCompany(companyId: number): Observable<any> {
    return this.cache.fetch(`tasks_stats_${companyId}`,
      () => this.http.get<any>(`${this.API}/stats?company_id=${companyId}`).pipe(map(res => res.data)),
      30_000
    );
  }

  /** Obtiene una tarea por su ID */
  getById(id: number): Observable<Task> {
    return this.http.get<any>(`${this.API}/${id}`)
      .pipe(map(res => res.data));
  }

  /**
   * Crea una nueva tarea.
   * Mapea los campos del frontend (inglés) al backend (español).
   */
  create(task: any): Observable<any> {
    this.cache.clearPrefix('tasks');
    return this.http.post<any>(this.API, {
      titulo:       task.title,
      descripcion:  task.description   || null,
      estado:       task.status        || 'creada',
      prioridad:    task.priority      || 'media',
      progreso:     task.progress      ?? 0,
      fecha_limite: this.cleanDate(task.dueDate),  // limpiar formato ISO
      company_id:   task.companyId     || null,
      creador_id:   task.createdBy     || null,
      asignado_id:  task.assignedTo    || null,
    });
  }

  /**
   * Actualiza una tarea existente.
   * No actualiza company_id ni creador_id (no deben cambiar).
   */
  update(id: number, task: any): Observable<any> {
    this.cache.clearPrefix('tasks');
    return this.http.put<any>(`${this.API}/${id}`, {
      titulo:       task.title,
      descripcion:  task.description   || null,
      estado:       task.status        || 'creada',
      prioridad:    task.priority      || 'media',
      progreso:     task.progress      ?? 0,
      fecha_limite: this.cleanDate(task.dueDate),  // limpiar formato ISO
      asignado_id:  task.assignedTo    || null,
    });
  }

  /**
   * Actualiza solo el estado de una tarea.
   * El backend calcula el progreso automáticamente según el nuevo estado.
   * Usado por el Kanban al arrastrar tarjetas.
   */
  /**
   * Actualiza solo el estado de una tarea.
   * Devuelve { ok, message, progreso } del backend.
   * El progreso se calcula automaticamente segun el nuevo estado.
   */
  updateStatus(id: number, status: TaskStatus): Observable<any> {
    this.cache.clearPrefix('tasks');
    return this.http.put<any>(`${this.API}/${id}/status`, { estado: status });
    // No usar .pipe(map()) aqui - el kanban necesita el objeto completo con 'progreso'
  }

  /** Elimina una tarea por su ID */
  delete(id: number): Observable<any> {
    this.cache.clearPrefix('tasks');
    return this.http.delete<any>(`${this.API}/${id}`);
  }
}
