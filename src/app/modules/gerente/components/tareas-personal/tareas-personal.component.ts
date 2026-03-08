/**
 * ============================================================
 *  COMPONENTE: TareasPersonalComponent (Gerente)
 *  Ruta:    /gerente/equipo/:id/tareas
 *  Función: Muestra todas las tareas asignadas a un empleado específico.
 *           El :id viene de la URL (parámetro de ruta).
 * ============================================================
 */
import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, ActivatedRoute } from '@angular/router';
import { SidebarComponent } from '../../../../shared/components/sidebar/sidebar.component';
import { BadgeStatusComponent } from '../../../../shared/components/badge-status/badge-status.component';
import { TaskService } from '../../../../core/services/task.service';
import { UserService } from '../../../../core/services/data.service';
import { Task, User } from '../../../../shared/models/models';

@Component({
  selector: 'app-tareas-personal',
  standalone: true,
  imports: [CommonModule, RouterLink, SidebarComponent, BadgeStatusComponent],
  templateUrl: './tareas-personal.component.html',
  styleUrl: './tareas-personal.component.css'
})
export class TareasPersonalComponent implements OnInit {
  @ViewChild('sidebar') sidebarRef!: SidebarComponent;

  tasks:    Task[] = [];         // tareas del empleado
  employee: User | undefined;    // datos del empleado (para mostrar nombre en el título)
  loading   = true;

  constructor(
    private route:   ActivatedRoute,
    private taskSvc: TaskService,
    private userSvc: UserService
  ) {}

  ngOnInit(): void {
    // Obtener el ID del empleado desde el parámetro de la URL (:id)
    const id = +this.route.snapshot.paramMap.get('id')!;

    // Cargar datos del empleado para el encabezado de la página
    this.userSvc.getById(id).subscribe({
      next: user => { this.employee = user; }
    });

    // Cargar tareas asignadas a este empleado
    this.taskSvc.getByAssignee(id).subscribe({
      next:  tasks => { this.tasks = tasks; this.loading = false; },
      error: ()    => { this.loading = false; }
    });
  }

  /** Color del badge de prioridad */
  pColor(p: string): string { return p === 'alta' ? 'var(--danger)' : p === 'media' ? 'var(--warning)' : 'var(--success)'; }
}
