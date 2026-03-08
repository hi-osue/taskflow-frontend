/**
 * ============================================================
 *  SERVICIO: ReportService
 *  Descarga reportes Excel (.xlsx) reales generados por el
 *  backend usando ExcelJS. Sin XML client-side.
 *
 *  Endpoints:
 *    GET /api/v1/reports/admin              → reporte global
 *    GET /api/v1/reports/gerente?company_id → reporte empresa
 * ============================================================
 */
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { AuthService } from './auth.service';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ReportService {

  private readonly API = `${environment.apiUrl}/reports`;

  constructor(
    private http: HttpClient,
    private auth: AuthService,
  ) {}

  // ── ADMIN: reporte global ─────────────────────────────
  descargarReporteAdmin(): void {
    const url = `${this.API}/admin`;
    this.descargarArchivo(url, `Reporte_Admin_${this.fechaHoy()}.xlsx`);
  }

  // ── GERENTE: reporte por empresa ──────────────────────
  descargarReporteGerente(): void {
    const companyId = this.auth.currentUser()?.companyId;
    const url = `${this.API}/gerente${companyId ? '?company_id=' + companyId : ''}`;
    this.descargarArchivo(url, `Reporte_Gerente_${this.fechaHoy()}.xlsx`);
  }

  // ── Descarga binaria con Blob ─────────────────────────
  private descargarArchivo(url: string, filename: string): void {
    this.http.get(url, { responseType: 'blob' }).subscribe({
      next: (blob) => {
        const objectUrl = URL.createObjectURL(blob);
        const a         = document.createElement('a');
        a.href          = objectUrl;
        a.download      = filename;
        a.click();
        URL.revokeObjectURL(objectUrl);
      },
      error: (err) => {
        console.error('Error al descargar el reporte:', err);
      }
    });
  }

  private fechaHoy(): string {
    return new Date().toISOString().substring(0, 10);
  }
}
