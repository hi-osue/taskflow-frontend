/**
 * ============================================================
 *  SERVICIO: CacheService
 *  Guarda respuestas de la API en memoria durante la sesión.
 *  Evita recargar los mismos datos al navegar entre páginas.
 *
 *  TTL por defecto: 60 segundos
 *  Uso:
 *    this.cache.get('companies') ?? this.svc.getAll()
 *    this.cache.set('companies', data)
 *    this.cache.clear('companies')  ← después de crear/editar/borrar
 *    this.cache.clearAll()          ← al hacer logout
 * ============================================================
 */
import { Injectable } from '@angular/core';
import { Observable, of, tap } from 'rxjs';

interface CacheEntry<T> {
  data:      T;
  expiresAt: number;
}

@Injectable({ providedIn: 'root' })
export class CacheService {

  private store = new Map<string, CacheEntry<any>>();
  private readonly DEFAULT_TTL_MS = 60_000; // 60 segundos

  /**
   * Devuelve los datos cacheados si existen y no expiraron.
   * Retorna null si el cache es inválido.
   */
  get<T>(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) return null;
    if (Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return entry.data as T;
  }

  /** Guarda datos en el cache con TTL opcional (ms) */
  set<T>(key: string, data: T, ttlMs = this.DEFAULT_TTL_MS): void {
    this.store.set(key, { data, expiresAt: Date.now() + ttlMs });
  }

  /** Verifica si hay datos válidos en cache */
  has(key: string): boolean {
    return this.get(key) !== null;
  }

  /**
   * Operador RxJS: si hay cache lo devuelve inmediatamente,
   * si no ejecuta el observable y guarda el resultado.
   *
   * Uso:
   *   this.svc.getAll().pipe(this.cache.wrap('companies'))
   *   // o con atajo:
   *   this.cache.fetch('companies', () => this.svc.getAll())
   */
  fetch<T>(key: string, fetcher: () => Observable<T>, ttlMs = this.DEFAULT_TTL_MS): Observable<T> {
    const cached = this.get<T>(key);
    if (cached !== null) return of(cached);
    return fetcher().pipe(tap(data => this.set(key, data, ttlMs)));
  }

  /** Invalida una entrada específica */
  clear(key: string): void {
    this.store.delete(key);
  }

  /** Invalida todas las entradas que empiecen con un prefijo */
  clearPrefix(prefix: string): void {
    this.store.forEach((_, key) => {
      if (key.startsWith(prefix)) this.store.delete(key);
    });
  }

  /** Limpia todo el cache (usar al hacer logout) */
  clearAll(): void {
    this.store.clear();
  }
}
