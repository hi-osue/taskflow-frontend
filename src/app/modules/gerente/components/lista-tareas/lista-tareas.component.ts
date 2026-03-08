/**
 * ============================================================
 *  COMPONENTE: ListaTareasComponent (Gerente)
 *  Ruta:    /gerente/tareas
 *  Función: Listado de tareas de la empresa del gerente.
 *           Permite filtrar, cambiar estado y eliminar tareas.
 * ============================================================
 */
import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { SidebarComponent } from '../../../../shared/components/sidebar/sidebar.component';
import { BadgeStatusComponent } from '../../../../shared/components/badge-status/badge-status.component';
import { TaskService } from '../../../../core/services/task.service';
import { AuthService } from '../../../../core/services/auth.service';
import { Task, TaskStatus, TASK_STATUS_LABELS } from '../../../../shared/models/models';

@Component({
  selector: 'app-lista-tareas',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, SidebarComponent, BadgeStatusComponent],
  templateUrl: './lista-tareas.component.html',
  styleUrl: './lista-tareas.component.css'
})
export class ListaTareasComponent implements OnInit {
  @ViewChild('sidebar') sidebarRef!: SidebarComponent;

  tasks:        Task[]   = [];   // tareas de la empresa del gerente
  searchQ       = '';            // texto de búsqueda
  filterStatus  = '';            // '' = todos los estados
  selectedTask: Task | null = null; // tarea seleccionada para cambiar estado
  newStatus:    TaskStatus  = 'creada';

  // Opciones del dropdown de estado
  statuses = Object.entries(TASK_STATUS_LABELS).map(([k, l]) => ({ key: k as TaskStatus, label: l }));

  // Paleta de colores para los avatares de asignados
  COLORS = ['var(--warning)', 'var(--success)', 'var(--danger)', 'var(--primary)', '#7c3aed'];

  /** Tareas filtradas por texto y por estado */
  get filtered(): Task[] {
    const q = this.searchQ.toLowerCase();
    return this.tasks.filter(t =>
      (t.title.toLowerCase().includes(q) || (t.assignedToName ?? '').toLowerCase().includes(q)) &&
      (!this.filterStatus || t.status === this.filterStatus)
    );
  }

  loading = true;

  constructor(private svc: TaskService, private auth: AuthService) {}

  ngOnInit(): void { this.loadTasks(); }

  /** Carga las tareas de la empresa del gerente autenticado */
  loadTasks(): void {
    this.loading = true;
    const cid = this.auth.currentUser()?.companyId ?? 1; // filtrar por empresa del gerente
    this.svc.getByCompany(cid).subscribe({
      next:  data => { this.tasks = data; this.loading = false; },
      error: ()   => { this.loading = false; }
    });
  }

  /** Color del badge de prioridad */
  pColor(p: string): string { return p === 'alta' ? 'var(--danger)' : p === 'media' ? 'var(--warning)' : 'var(--success)'; }
  /** Color del avatar basado en la inicial del nombre */
  avatarColor(name: string): string { return this.COLORS[name.charCodeAt(0) % this.COLORS.length]; }
  /** Clase CSS de la barra de progreso */
  pbarClass(t: Task): string {
    const p = t.progress ?? 0;
    return p >= 80 ? 'bg-success' : p >= 50 ? 'bg-primary' : p >= 20 ? 'bg-warning' : 'bg-danger';
  }

  /** Abre el modal de cambio de estado con la tarea pre-cargada */
  openModal(t: Task): void {
    this.selectedTask = t; this.newStatus = t.status;
    const el = document.getElementById('modalEstado');
    if (el) (window as any).bootstrap?.Modal.getOrCreateInstance(el).show();
  }

  /** Guarda el nuevo estado y recarga la lista */
  guardarEstado(): void {
    if (!this.selectedTask) return;
    this.svc.updateStatus(this.selectedTask.id, this.newStatus).subscribe({
      next: () => this.loadTasks()
    });
  }

  /** Elimina una tarea con confirmación nativa del navegador */
  eliminar(t: Task): void {
    if (confirm(`¿Eliminar "${t.title}"?`)) {
      this.svc.delete(t.id).subscribe({
        next: () => this.loadTasks()
      });
    }
  }
}
