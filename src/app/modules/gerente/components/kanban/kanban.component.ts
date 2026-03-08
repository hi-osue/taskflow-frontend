/**
 * ============================================================
 *  COMPONENTE: KanbanComponent (Gerente)
 *  Ruta:    /gerente/kanban
 *  Función: Tablero Kanban con 6 columnas (una por estado).
 *           Permite arrastrar tarjetas entre columnas (drag & drop).
 *           Al soltar, actualiza el estado vía PUT /tasks/:id/status.
 * ============================================================
 */
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { SidebarComponent } from '../../../../shared/components/sidebar/sidebar.component';
import { TaskService } from '../../../../core/services/task.service';
import { UserService } from '../../../../core/services/data.service';
import { AuthService } from '../../../../core/services/auth.service';
import { Task, TaskStatus, TASK_STATUS_LABELS } from '../../../../shared/models/models';

/** Representa una columna del tablero Kanban */
export interface KanbanColumn {
  status:     TaskStatus;
  label:      string;
  color:      string;    // color del encabezado de columna
  dotColor:   string;    // color del punto indicador
  tasks:      Task[];    // tarjetas en esta columna
  isDragOver: boolean;   // true cuando una tarjeta está sobre la columna
}

@Component({
  selector: 'app-kanban',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, SidebarComponent],
  templateUrl: './kanban.component.html',
  styleUrl: './kanban.component.css'
})
export class KanbanComponent implements OnInit {

  // ── 6 columnas del flujo de trabajo ──────────────────────
  columns: KanbanColumn[] = [
    { status: 'creada',                  label: 'Creada',       color: '#475569', dotColor: '#94a3b8', tasks: [], isDragOver: false },
    { status: 'en_proceso',              label: 'En Proceso',   color: '#2563eb', dotColor: '#60a5fa', tasks: [], isDragOver: false },
    { status: 'pendiente',               label: 'Pendiente',    color: '#f59e0b', dotColor: '#fbbf24', tasks: [], isDragOver: false },
    { status: 'en_revision',             label: 'En Revision',  color: '#7c3aed', dotColor: '#a78bfa', tasks: [], isDragOver: false },
    { status: 'realizando_correcciones', label: 'Correcciones', color: '#ef4444', dotColor: '#f87171', tasks: [], isDragOver: false },
    { status: 'completada',              label: 'Completada',   color: '#10b981', dotColor: '#34d399', tasks: [], isDragOver: false },
  ];

  draggingTask:  Task | null = null;         // tarea que se está arrastrando
  sourceColumn:  KanbanColumn | null = null; // columna de origen del drag
  sel:           Task | null = null;         // tarea seleccionada en el modal detalle
  editing        = false;                    // true si el modal está en modo edición
  ed:            any = {};                   // copia editable de la tarea seleccionada
  toastMsg       = '';
  employees:     any[] = [];                 // empleados de la empresa (para el select de asignado)
  loading        = true;

  // Datos para el formulario de nueva tarea
  nw: { title: string; description: string; status: TaskStatus; priority: string; assignedTo: number; dueDate: string } = {
    title: '', description: '', status: 'creada', priority: 'media', assignedTo: 0, dueDate: ''
  };

  /** Total de tareas en el tablero (suma de todas las columnas) */
  get totalTasks(): number { return this.columns.reduce((a, c) => a + c.tasks.length, 0); }

  constructor(private taskSvc: TaskService, private userSvc: UserService, private auth: AuthService) {}

  ngOnInit(): void {
    this.loadTasks();
    this.loadEmployees();
  }

  /** Carga tareas de la empresa y las distribuye en sus columnas */
  loadTasks(): void {
    this.loading = true;
    const cid = this.auth.currentUser()?.companyId ?? 1;
    this.taskSvc.getByCompany(cid).subscribe({
      next: all => {
        // Filtrar cada tarea a su columna por status
        this.columns.forEach(col => col.tasks = all.filter(t => t.status === col.status));
        this.loading = false;
      },
      error: () => this.loading = false
    });
  }

  /** Carga empleados de la empresa para el select "Asignar a" */
  loadEmployees(): void {
    const cid = this.auth.currentUser()?.companyId ?? 1;
    this.userSvc.getByCompany(cid).subscribe({
      next: users => {
        // Solo empleados (no gerentes ni admins)
        this.employees = users.filter(u => u.role === 'empleado');
        if (this.employees.length) this.nw.assignedTo = this.employees[0].id;
      }
    });
  }

  // ── DRAG & DROP ──────────────────────────────────────────

  /** Inicia el drag: guarda la tarea y columna de origen */
  onDragStart(e: DragEvent, task: Task, col: KanbanColumn): void {
    this.draggingTask = task;
    this.sourceColumn = col;
    e.dataTransfer?.setData('text/plain', task.id.toString());
  }

  /** Habilita el drop y resalta la columna destino */
  onDragOver(e: DragEvent, col: KanbanColumn): void { e.preventDefault(); col.isDragOver = true; }

  /** Quita el resaltado al salir de la columna */
  onDragLeave(col: KanbanColumn): void { col.isDragOver = false; }

  /** Procesa el drop: mueve la tarea y actualiza el estado en el backend */
  onDrop(e: DragEvent, target: KanbanColumn): void {
    e.preventDefault();
    target.isDragOver = false;
    if (!this.draggingTask || !this.sourceColumn) return;
    // Ignorar si se suelta en la misma columna
    if (this.sourceColumn.status === target.status) return;

    const task = this.draggingTask;
    // Actualización optimista: mover la tarjeta visualmente antes de confirmar el backend
    this.sourceColumn.tasks = this.sourceColumn.tasks.filter(t => t.id !== task.id);
    task.status = target.status;
    target.tasks = [...target.tasks, task];

    this.taskSvc.updateStatus(task.id, target.status).subscribe({
      next: res => {
        // El backend devuelve { ok, message, progreso } — actualizar el progreso local
        task.progress = res.progreso ?? task.progress;
        this.toast('"' + task.title + '" movida a ' + target.label);
      },
      error: err => {
        // Revertir el movimiento visual si el backend falla
        target.tasks = target.tasks.filter(t => t.id !== task.id);
        task.status = this.sourceColumn?.status ?? task.status;
        if (this.sourceColumn) this.sourceColumn.tasks = [...this.sourceColumn.tasks, task];
        console.error('Error al mover tarea:', err?.error?.message || err);
      }
    });

    this.draggingTask = null;
    this.sourceColumn = null;
  }

  /** Limpia estado del drag al terminar (con o sin drop) */
  onDragEnd(): void {
    this.draggingTask = null;
    this.columns.forEach(c => c.isDragOver = false);
  }

  // ── MODAL DETALLE ────────────────────────────────────────

  /** Abre el modal de detalle de una tarea */
  openDetalle(task: Task, e: MouseEvent): void {
    if (this.draggingTask) return; // no abrir si estamos arrastrando
    e.stopPropagation();           // evitar que el click se propague al contenedor
    this.sel     = { ...task };    // copia para mostrar/editar sin modificar el original
    this.editing = false;
    this.ed      = { ...task };
    const el = document.getElementById('modalDetalle');
    if (el) (window as any).bootstrap?.Modal.getOrCreateInstance(el).show();
  }

  /** Alterna entre modo vista y modo edición en el modal detalle */
  toggleEdit(): void {
    this.editing = !this.editing;
    if (this.editing) this.ed = { ...this.sel }; // restaurar copia al entrar a editar
  }

  /** Guarda los cambios de la tarea editada */
  guardar(): void {
    if (!this.sel) return;
    const emp = this.employees.find(e => e.id === +this.ed.assignedTo);
    const updated: Partial<Task> = {
      title:          this.ed.title,
      description:    this.ed.description,
      priority:       this.ed.priority,
      dueDate:        this.ed.dueDate,
      progress:       +this.ed.progress,
      assignedTo:     +this.ed.assignedTo,
      assignedToName: emp ? (emp.name + ' ' + (emp.apellido ?? '')).trim() : this.sel.assignedToName,
      status:         this.sel.status, // el estado no cambia aquí (usa el kanban)
    };
    this.taskSvc.update(this.sel.id, updated).subscribe({
      next: () => {
        // Actualizar la tarjeta en la columna sin recargar todo
        const col = this.columns.find(c => c.status === this.sel!.status);
        if (col) {
          const i = col.tasks.findIndex(t => t.id === this.sel!.id);
          if (i !== -1) col.tasks[i] = { ...col.tasks[i], ...updated };
        }
        this.sel     = { ...this.sel!, ...updated };
        this.editing = false;
        this.toast('Tarea "' + this.sel.title + '" actualizada');
      }
    });
  }

  /** Elimina la tarea seleccionada y la quita de la columna */
  eliminar(): void {
    if (!this.sel) return;
    this.taskSvc.delete(this.sel.id).subscribe({
      next: () => {
        // Quitar la tarjeta de su columna sin recargar
        const col = this.columns.find(c => c.status === this.sel!.status);
        if (col) col.tasks = col.tasks.filter(t => t.id !== this.sel!.id);
        this.toast('Tarea eliminada');
        this.sel = null;
      }
    });
  }

  // ── MODAL NUEVA TAREA ────────────────────────────────────

  /** Abre el modal de nueva tarea con el estado pre-seleccionado */
  openNueva(status: TaskStatus = 'creada'): void {
    this.nw = { title: '', description: '', status, priority: 'media', assignedTo: this.employees[0]?.id ?? 0, dueDate: '' };
    const el = document.getElementById('modalNuevaTarea');
    if (el) (window as any).bootstrap?.Modal.getOrCreateInstance(el).show();
  }

  /** Crea una nueva tarea y recarga el tablero */
  crearTarea(): void {
    if (!this.nw.title.trim()) return; // no crear si el título está vacío
    const user = this.auth.currentUser()!;
    const emp  = this.employees.find(e => e.id === +this.nw.assignedTo);
    this.taskSvc.create({
      title:          this.nw.title,
      description:    this.nw.description,
      status:         this.nw.status,
      priority:       this.nw.priority as any,
      dueDate:        this.nw.dueDate,
      companyId:      user.companyId ?? 1,
      createdBy:      user.id,
      createdByName:  user.name,
      assignedTo:     +this.nw.assignedTo,
      assignedToName: emp ? (emp.name + ' ' + (emp.apellido ?? '')).trim() : '',
      progress:       0 // nueva tarea inicia con 0% de progreso
    }).subscribe({
      next: () => {
        // Recargar el tablero completo para que aparezca la nueva tarjeta
        this.loadTasks();
        this.toast('Tarea "' + this.nw.title + '" creada');
      }
    });
  }

  // ── Helpers de estilos ───────────────────────────────────

  /** Color del texto de prioridad */
  pColor(p: string):  string { return p==='alta'?'#ef4444':p==='media'?'#f59e0b':'#10b981'; }
  /** Fondo semi-transparente de prioridad */
  pBg(p: string):     string { return p==='alta'?'rgba(239,68,68,.15)':p==='media'?'rgba(245,158,11,.15)':'rgba(16,185,129,.15)'; }
  /** Color del avatar basado en la primera letra del nombre */
  aColor(name: string): string {
    const c = ['#6366f1','#8b5cf6','#06b6d4','#10b981','#f59e0b','#ef4444'];
    return c[(name.charCodeAt(0)||0) % c.length];
  }
  /** Iniciales para el avatar (máximo 2 letras) */
  initials(name?: string): string {
    if (!name) return '?';
    const p = name.trim().split(' ');
    return p.length >= 2 ? (p[0][0]+p[1][0]).toUpperCase() : name.substring(0,2).toUpperCase();
  }
  /** Formatea una fecha a "dd mmm" (ej: "04 abr") */
  fDate(d?: string): string {
    if (!d) return '';
    const dt = new Date(d);
    const m  = ['ene','feb','mar','abr','may','jun','jul','ago','sep','oct','nov','dic'];
    return dt.getDate() + ' ' + m[dt.getMonth()];
  }
  /** Retorna true si la fecha límite ya pasó */
  isOverdue(d?: string):   boolean { return !!d && new Date(d) < new Date(); }
  /** Color de la barra de progreso según el porcentaje */
  progColor(p: number):    string  { return p>=80?'#10b981':p>=50?'#2563eb':p>=20?'#f59e0b':'#ef4444'; }
  /** Etiqueta legible del estado */
  sLabel(s: TaskStatus):   string  { return TASK_STATUS_LABELS[s] ?? s; }
  /** Fondo semi-transparente del badge de estado */
  sBg(s: TaskStatus):      string  {
    const m: Record<string,string> = { creada:'rgba(148,163,184,.15)',en_proceso:'rgba(37,99,235,.15)',pendiente:'rgba(245,158,11,.15)',en_revision:'rgba(124,58,237,.15)',realizando_correcciones:'rgba(239,68,68,.15)',completada:'rgba(16,185,129,.15)' };
    return m[s] ?? 'rgba(148,163,184,.15)';
  }
  /** Color del texto del badge de estado */
  sColor(s: TaskStatus):   string  {
    const m: Record<string,string> = { creada:'#94a3b8',en_proceso:'#60a5fa',pendiente:'#fbbf24',en_revision:'#a78bfa',realizando_correcciones:'#f87171',completada:'#34d399' };
    return m[s] ?? '#94a3b8';
  }
  /** Icono Bootstrap Icons del estado */
  sIcon(s: TaskStatus):    string  {
    const m: Record<string,string> = { creada:'bi-plus-circle',en_proceso:'bi-play-circle',pendiente:'bi-pause-circle',en_revision:'bi-eye',realizando_correcciones:'bi-pencil-square',completada:'bi-check-circle-fill' };
    return m[s] ?? 'bi-circle';
  }
  /** Muestra un toast y lo oculta a los 3 segundos */
  toast(msg: string): void { this.toastMsg = msg; setTimeout(() => this.toastMsg = '', 3000); }
}
