/**
 * ============================================================
 *  COMPONENTE: AdminTareasComponent (Admin)
 *  Ruta:    /admin/tareas
 *  Función: Listado global de todas las tareas del sistema.
 *           El administrador puede filtrar, cambiar estado y eliminar.
 * ============================================================
 */
import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { SidebarComponent } from '../../../../shared/components/sidebar/sidebar.component';
import { BadgeStatusComponent } from '../../../../shared/components/badge-status/badge-status.component';
import { TaskService } from '../../../../core/services/task.service';
import { Task, TaskStatus, TASK_STATUS_LABELS } from '../../../../shared/models/models';

@Component({
  selector: 'app-admin-tareas',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, SidebarComponent, BadgeStatusComponent],
  templateUrl: './admin-tareas.component.html',
  styleUrl: './admin-tareas.component.css'
})
export class AdminTareasComponent implements OnInit {
  @ViewChild('sidebar') sidebarRef!: SidebarComponent;

  tasks:        Task[]    = []; // todas las tareas cargadas del backend
  searchQ       = '';           // texto del campo de búsqueda
  filterStatus  = '';           // '' = todos los estados
  selectedTask: Task | null = null; // tarea seleccionada para el modal de estado
  newStatus:    TaskStatus  = 'creada'; // nuevo estado a aplicar en el modal
  loading = true;
  error   = '';

  // Construir array de opciones para el dropdown de estados
  statuses = Object.entries(TASK_STATUS_LABELS).map(([key, label]) => ({ key: key as TaskStatus, label }));

  /** Tareas filtradas por texto de búsqueda y por estado seleccionado */
  get filtered(): Task[] {
    const q = this.searchQ.toLowerCase();
    return this.tasks.filter(t =>
      // Buscar en título y en nombre del asignado
      (t.title.toLowerCase().includes(q) || (t.assignedToName ?? '').toLowerCase().includes(q)) &&
      // Filtro de estado (vacío = mostrar todos)
      (!this.filterStatus || t.status === this.filterStatus)
    );
  }

  constructor(private svc: TaskService) {}

  ngOnInit(): void { this.loadTasks(); }

  /** Carga todas las tareas del sistema desde el backend */
  loadTasks(): void {
    this.loading = true;
    this.svc.getAll().subscribe({
      next:  data => { this.tasks = data; this.loading = false; },
      error: ()   => { this.error = 'Error al cargar tareas'; this.loading = false; }
    });
  }

  /** Color de la barra/badge de prioridad */
  priorityColor(p: string): string {
    return p === 'alta' ? 'var(--danger)' : p === 'media' ? 'var(--warning)' : 'var(--success)';
  }

  /** Clase CSS de la barra de progreso según el porcentaje */
  progressClass(t: Task): string {
    const p = t.progress ?? 0;
    if (p >= 80) return 'bg-success';
    if (p >= 50) return 'bg-primary';
    if (p >= 20) return 'bg-warning';
    return 'bg-danger';
  }

  /** Abre el modal de cambio de estado con la tarea seleccionada */
  openModal(t: Task): void {
    this.selectedTask = t;
    this.newStatus    = t.status; // pre-seleccionar el estado actual
    const el = document.getElementById('modalEstado');
    if (el) (window as any).bootstrap?.Modal.getOrCreateInstance(el).show();
  }

  // ── Toast y modal de confirmación ────────────────────────
  toastMsg       = '';
  toastError     = false;
  confirmVisible = false;
  confirmTitle   = '';
  confirmMsg     = '';
  private confirmAction: (() => void) | null = null;

  /** Muestra un toast y lo oculta automáticamente a los 3 segundos */
  toast(msg: string, error = false): void {
    this.toastMsg = msg; this.toastError = error;
    setTimeout(() => this.toastMsg = '', 3000);
  }

  /** Abre el modal de confirmación con un callback para ejecutar si acepta */
  openConfirm(title: string, msg: string, action: () => void): void {
    this.confirmTitle   = title;
    this.confirmMsg     = msg;
    this.confirmAction  = action;
    this.confirmVisible = true;
  }

  doConfirm(): void { this.confirmVisible = false; this.confirmAction?.(); }
  cancelConfirm(): void { this.confirmVisible = false; this.confirmAction = null; }

  /** Guarda el nuevo estado de la tarea seleccionada */
  guardarEstado(): void {
    if (!this.selectedTask) return;
    const title = this.selectedTask.title;
    this.svc.updateStatus(this.selectedTask.id, this.newStatus).subscribe({
      next: () => {
        // Cerrar modal, recargar lista y mostrar confirmación
        const el = document.getElementById('modalEstado');
        if (el) (window as any).bootstrap?.Modal.getOrCreateInstance(el).hide();
        this.loadTasks();
        this.toast(`Tarea "${title}" actualizada`);
      },
      error: err => { console.error(err); this.toast('Error al actualizar la tarea', true); }
    });
  }

  /** Elimina una tarea con modal de confirmación previo */
  eliminar(t: Task): void {
    this.openConfirm(
      'Eliminar tarea',
      `¿Deseas eliminar "${t.title}"? Esta accion no se puede deshacer.`,
      () => this.svc.delete(t.id).subscribe({
        next:  () => { this.loadTasks(); this.toast(`Tarea "${t.title}" eliminada`); },
        error: () => this.toast('Error al eliminar la tarea', true),
      })
    );
  }
}
