/**
 * ============================================================
 *  COMPONENTE: GerenteDashboardComponent
 *  Ruta:    /gerente/dashboard
 *  Función: Panel principal del gerente.
 *           Muestra estadísticas solo de SU empresa,
 *           donut de tareas y rendimiento de cada miembro del equipo.
 * ============================================================
 */
import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { SidebarComponent } from '../../../../shared/components/sidebar/sidebar.component';
import { TaskService } from '../../../../core/services/task.service';
import { UserService } from '../../../../core/services/data.service';
import { AuthService } from '../../../../core/services/auth.service';
import { BadgeStatusComponent } from '../../../../shared/components/badge-status/badge-status.component';
import { ReportService } from '../../../../core/services/report.service';

/** Estadísticas de rendimiento de un miembro del equipo */
interface MemberStat {
  id:        number;
  name:      string;
  initial:   string; // primera letra del nombre para el avatar
  color:     string; // color del avatar
  completed: number; // tareas completadas
  total:     number; // total de tareas asignadas
  pct:       number; // % de completado
}

/** Segmento del gráfico donut */
interface TaskSlice {
  label: string; value: number; color: string;
  pct: number; offset: number; dash: number;
}

@Component({
  selector: 'app-gerente-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, SidebarComponent, BadgeStatusComponent],
  templateUrl: './gerente-dashboard.component.html',
  styleUrl: './gerente-dashboard.component.css'
})
export class GerenteDashboardComponent implements OnInit {
  @ViewChild('sidebar') sidebarRef!: SidebarComponent;

  // ── KPIs de tareas de la empresa ──────────────────────────
  stats = { completadas: 0, enProceso: 0, revision: 0, pendientes: 0, correcciones: 0, creadas: 0, total: 0 };
  members: MemberStat[] = []; // rendimiento por miembro del equipo
  totalMiembros = 0;

  // ── Donut chart (solo tareas de la empresa del gerente) ───
  donutSlices:   TaskSlice[] = [];
  completadasPct = 0;
  totalTareas    = 0;
  readonly CIRCUM = 2 * Math.PI * 54; // circunferencia SVG (radio = 54)

  // ── Paleta de colores para los estados del donut ──────────
  readonly COLORS: Record<string, string> = {
    creadas:      '#94a3b8',
    en_proceso:   '#2563eb',
    pendientes:   '#f59e0b',
    en_revision:  '#7c3aed',
    correcciones: '#ef4444',
    completadas:  '#10b981',
  };

  // ── Etiquetas para la leyenda del donut ───────────────────
  readonly LABELS: Record<string, string> = {
    creadas:      'Creadas',
    en_proceso:   'En Proceso',
    pendientes:   'Pendiente',
    en_revision:  'En Revision',
    correcciones: 'Correcciones',
    completadas:  'Completadas',
  };

  // ── Colores para los avatares de miembros ─────────────────
  MEMBER_COLORS = ['var(--success)', 'var(--primary)', 'var(--warning)', 'var(--danger)', '#7c3aed', 'var(--accent)'];

  descargando = false; // spinner del botón de reporte

  constructor(
    private taskSvc:   TaskService,
    private userSvc:   UserService,
    private auth:      AuthService,
    private reportSvc: ReportService,
  ) {}

  /** Descarga el reporte Excel de la empresa del gerente */
  descargarReporte(): void {
    this.descargando = true;
    setTimeout(() => {
      this.reportSvc.descargarReporteGerente();
      this.descargando = false;
    }, 300);
  }

  ngOnInit(): void {
    const user      = this.auth.currentUser();
    const companyId = user?.companyId ?? 1; // usar la empresa del gerente autenticado

    // ── Cargar stats de tareas filtradas por empresa ──────────
    this.taskSvc.getStatsByCompany(companyId).subscribe(s => {
      this.stats = {
        completadas:  +s.completadas,
        enProceso:    +s.en_proceso,
        revision:     +s.en_revision,
        pendientes:   +s.pendientes,
        correcciones: +s.correcciones,
        creadas:      +s.creadas,
        total:        +s.total,
      };
      this.totalTareas    = +s.total;
      // Calcular % completado (evitar división por 0)
      this.completadasPct = this.totalTareas
        ? Math.round((+s.completadas / this.totalTareas) * 100) : 0;
      this.buildDonut(s); // calcular segmentos SVG con los datos
    });

    // ── Cargar miembros del equipo y sus tareas ───────────────
    this.userSvc.getEmployeesByCompany(companyId).subscribe(employees => {
      this.totalMiembros = employees.length;
      // Para cada empleado, cargar sus tareas asignadas y calcular rendimiento
      employees.forEach((u, i) => {
        this.taskSvc.getByAssignee(u.id).subscribe(tasks => {
          const completed = tasks.filter(t => t.status === 'completada').length;
          const total     = tasks.length || 1; // evitar división por 0
          this.members.push({
            id:       u.id,
            name:     `${u.name} ${u.apellido ?? ''}`.trim(),
            initial:  u.name.charAt(0),
            color:    this.MEMBER_COLORS[i % this.MEMBER_COLORS.length],
            completed, total,
            pct: Math.round((completed / total) * 100)
          });
        });
      });
    });
  }

  /**
   * Calcula los segmentos del donut a partir de las estadísticas.
   * stroke-dasharray y stroke-dashoffset controlan cada arco del SVG.
   */
  buildDonut(s: any): void {
    const keys  = ['completadas','en_proceso','en_revision','pendientes','correcciones','creadas'];
    const total = keys.reduce((a, k) => a + (+s[k] || 0), 0) || 1;
    let offset  = 0;
    this.donutSlices = keys
      .map(k => {
        const val  = +s[k] || 0;
        const pct  = val / total;
        const dash = pct * this.CIRCUM;   // longitud del trazo proporcional
        const sl: TaskSlice = {
          label:  this.LABELS[k],
          value:  val,
          color:  this.COLORS[k],
          pct:    Math.round(pct * 100),
          offset: this.CIRCUM - offset,  // stroke-dashoffset para posicionar
          dash,
        };
        offset += dash; // acumular offset para el siguiente segmento
        return sl;
      })
      .filter(sl => sl.value > 0); // omitir estados vacíos
  }

  /** Clase CSS de la barra de progreso según el porcentaje */
  progressClass(pct: number): string {
    if (pct >= 80) return 'bg-success';
    if (pct >= 50) return 'bg-primary';
    return 'bg-warning';
  }
}
