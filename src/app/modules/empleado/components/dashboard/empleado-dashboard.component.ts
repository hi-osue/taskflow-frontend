/**
 * ============================================================
 *  COMPONENTE: EmpleadoDashboardComponent
 *  Ruta:    /empleado/dashboard
 *  Función: Panel del empleado. Muestra sus tareas asignadas,
 *           permite crear nuevas y cambiar el estado de cada una.
 * ============================================================
 */
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { SidebarComponent } from '../../../../shared/components/sidebar/sidebar.component';
import { BadgeStatusComponent } from '../../../../shared/components/badge-status/badge-status.component';
import { TaskService } from '../../../../core/services/task.service';
import { AuthService } from '../../../../core/services/auth.service';
import { Task, TaskStatus, TASK_STATUS_LABELS, TASK_STATUS_LABELS as LABELS } from '../../../../shared/models/models';

@Component({
  selector: 'app-empleado-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, ReactiveFormsModule, SidebarComponent, BadgeStatusComponent],
  templateUrl: './empleado-dashboard.component.html',
  styleUrl: './empleado-dashboard.component.css'
})
export class EmpleadoDashboardComponent implements OnInit {

  tasks:        Task[]   = [];  // todas las tareas asignadas al empleado
  statusMap:    Record<number, TaskStatus> = {}; // estado actual de cada tarea por id
  // Opciones para el dropdown de cambio de estado
  statuses    = Object.entries(TASK_STATUS_LABELS).map(([k, l]) => ({ key: k as TaskStatus, label: l }));
  form:         FormGroup;
  submitted     = false;   // true al enviar — activa errores de validación
  saving        = false;   // spinner del botón guardar
  loading       = true;
  saveError     = '';
  currentUserId = 0;       // ID del usuario autenticado

  // Modal de detalle/cambio de estado
  selTask:     Task | null = null;
  newStatus:   TaskStatus  = 'creada';
  savingStatus = false;    // spinner al guardar el estado

  constructor(
    private svc:   TaskService,
    private auth:  AuthService,
    private fb:    FormBuilder,
    private route: ActivatedRoute
  ) {
    // Formulario de nueva tarea (el empleado no puede asignar a otros)
    this.form = this.fb.group({
      title:       ['', Validators.required],
      description: [''],
      priority:    ['media'],
      dueDate:     ['']
    });
  }

  ngOnInit(): void {
    this.loadTasks();
    // Abrir el modal de nueva tarea si viene ?open=1 en la URL
    this.route.queryParams.subscribe(params => {
      if (params['open'] === '1') setTimeout(() => this.openModalNueva(), 300);
    });
  }

  /** Carga las tareas asignadas al empleado autenticado */
  loadTasks(): void {
    this.loading = true;
    const user = this.auth.currentUser();
    if (!user) return;
    this.currentUserId = user.id;
    // Filtrar tareas por el ID del empleado (asignado_id)
    this.svc.getByAssignee(user.id).subscribe({
      next: data => {
        this.tasks = data;
        // Construir mapa de estado para los selects del template
        this.tasks.forEach(t => this.statusMap[t.id] = t.status);
        this.loading = false;
      },
      error: () => this.loading = false
    });
  }

  // ── Modal Nueva Tarea ─────────────────────────────────────

  /** Abre el modal de creación de tarea */
  openModalNueva(): void {
    this.submitted = false;
    this.saveError = '';
    this.form.reset({ priority: 'media' }); // limpiar con prioridad por defecto
    const el = document.getElementById('modalNuevaTareaEmp');
    if (el) (window as any).bootstrap?.Modal.getOrCreateInstance(el).show();
  }

  /** Retorna true si el campo es inválido y debe mostrar el error */
  isInvalid(f: string): boolean {
    const c = this.form.get(f);
    return !!(c?.invalid && (c.touched || this.submitted));
  }

  /** Crea una nueva tarea y la auto-asigna al empleado autenticado */
  crearTarea(): void {
    this.submitted = true;
    if (this.form.invalid) return;
    this.saving    = true;
    this.saveError = '';
    const v    = this.form.value;
    const user = this.auth.currentUser()!;
    this.svc.create({
      title:          v.title,
      description:    v.description,
      status:         'creada',        // siempre inicia como 'creada'
      priority:       v.priority,
      dueDate:        v.dueDate,
      companyId:      user.companyId ?? 1,
      createdBy:      user.id,
      createdByName:  user.name,
      assignedTo:     user.id,         // el empleado se asigna a sí mismo
      assignedToName: user.name,
      progress:       0
    }).subscribe({
      next: () => {
        this.saving = false;
        // Cerrar modal, limpiar form y recargar lista
        const el = document.getElementById('modalNuevaTareaEmp');
        if (el) (window as any).bootstrap?.Modal.getOrCreateInstance(el).hide();
        this.form.reset({ priority: 'media' });
        this.loadTasks();
      },
      error: err => {
        this.saving    = false;
        this.saveError = err?.error?.message || 'Error al crear tarea';
      }
    });
  }

  // ── Modal Detalles ────────────────────────────────────────

  /** Abre el modal de detalle de una tarea */
  openDetalle(t: Task): void {
    this.selTask      = t;
    this.newStatus    = t.status; // pre-seleccionar el estado actual
    this.savingStatus = false;
    const el = document.getElementById('modalDetalleEmp');
    if (el) (window as any).bootstrap?.Modal.getOrCreateInstance(el).show();
  }

  /** Guarda el nuevo estado de la tarea y recarga la lista */
  guardarEstado(): void {
    if (!this.selTask) return;
    this.savingStatus = true;
    this.svc.updateStatus(this.selTask.id, this.newStatus).subscribe({
      next: () => {
        this.savingStatus = false;
        // Cerrar modal y recargar tareas
        const el = document.getElementById('modalDetalleEmp');
        if (el) (window as any).bootstrap?.Modal.getOrCreateInstance(el).hide();
        this.loadTasks();
      },
      error: () => { this.savingStatus = false; }
    });
  }

  // ── Helpers de estado y conteo ────────────────────────────

  /** Cuenta cuántas tareas tienen el estado indicado */
  count(s: TaskStatus): number { return this.tasks.filter(t => t.status === s).length; }

  /** Color del texto de prioridad */
  pColor(p: string): string {
    return p === 'alta' ? 'var(--danger)' : p === 'media' ? 'var(--warning)' : 'var(--success)';
  }

  /** Fondo semi-transparente del badge de prioridad */
  pBg(p: string): string {
    return p === 'alta' ? 'rgba(239,68,68,.1)' : p === 'media' ? 'rgba(245,158,11,.1)' : 'rgba(16,185,129,.1)';
  }

  /** Clase CSS de la barra de progreso */
  pbarClass(t: Task): string {
    const p = t.progress ?? 0;
    return p >= 80 ? 'bg-success' : p >= 50 ? 'bg-primary' : p >= 20 ? 'bg-warning' : 'bg-danger';
  }

  /** Etiqueta legible del estado */
  sLabel(s: TaskStatus): string { return LABELS[s] ?? s; }

  /** Fondo semi-transparente del badge de estado */
  sBg(s: TaskStatus): string {
    const map: Record<string, string> = {
      creada: 'rgba(71,85,105,.1)', en_proceso: 'rgba(37,99,235,.1)',
      pendiente: 'rgba(245,158,11,.1)', en_revision: 'rgba(124,58,237,.1)',
      realizando_correcciones: 'rgba(239,68,68,.1)', completada: 'rgba(16,185,129,.1)'
    };
    return map[s] ?? 'rgba(0,0,0,.05)';
  }

  /** Color del texto del badge de estado */
  sColor(s: TaskStatus): string {
    const map: Record<string, string> = {
      creada: '#475569', en_proceso: '#2563eb', pendiente: '#f59e0b',
      en_revision: '#7c3aed', realizando_correcciones: '#ef4444', completada: '#10b981'
    };
    return map[s] ?? '#1e293b';
  }

  /** Color de la barra de progreso según el porcentaje */
  progColor(p: number): string {
    return p >= 80 ? '#10b981' : p >= 50 ? '#2563eb' : p >= 20 ? '#f59e0b' : '#ef4444';
  }
}
