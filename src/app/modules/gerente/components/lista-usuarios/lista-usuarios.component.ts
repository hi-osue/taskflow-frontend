/**
 * ============================================================
 *  COMPONENTE: ListaUsuariosComponent (Gerente)
 *  Ruta:    /gerente/equipo
 *  Función: Listado de empleados de la empresa del gerente.
 *           Muestra las tareas activas (no completadas) de cada uno.
 *           Enlaza a /gerente/equipo/:id/tareas para ver el detalle.
 * ============================================================
 */
import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { SidebarComponent } from '../../../../shared/components/sidebar/sidebar.component';
import { UserService } from '../../../../core/services/data.service';
import { TaskService } from '../../../../core/services/task.service';
import { AuthService } from '../../../../core/services/auth.service';
import { User } from '../../../../shared/models/models';

@Component({
  selector: 'app-lista-usuarios',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, SidebarComponent],
  templateUrl: './lista-usuarios.component.html',
  styleUrl: './lista-usuarios.component.css'
})
export class ListaUsuariosComponent implements OnInit {
  @ViewChild('sidebar') sidebarRef!: SidebarComponent;

  users:      User[]                 = []; // empleados de la empresa
  taskCounts: Record<number, number> = {}; // tareas activas por userId
  searchQ   = '';
  loading   = true;
  COLORS    = ['var(--warning)', 'var(--success)', 'var(--danger)', 'var(--primary)', '#7c3aed'];

  /** Empleados filtrados por nombre o apellido */
  get filtered(): User[] {
    const q = this.searchQ.toLowerCase();
    return this.users.filter(u =>
      u.name.toLowerCase().includes(q) || (u.apellido ?? '').toLowerCase().includes(q)
    );
  }

  constructor(
    private userSvc: UserService,
    private taskSvc: TaskService,
    private auth:    AuthService
  ) {}

  ngOnInit(): void {
    const cid = this.auth.currentUser()?.companyId ?? 1; // empresa del gerente
    this.userSvc.getEmployeesByCompany(cid).subscribe({
      next: users => {
        this.users   = users;
        this.loading = false;
        // Para cada empleado, cargar sus tareas y contar las no completadas
        users.forEach(u => {
          this.taskSvc.getByAssignee(u.id).subscribe(tasks => {
            this.taskCounts[u.id] = tasks.filter(t => t.status !== 'completada').length;
          });
        });
      },
      error: () => { this.loading = false; }
    });
  }

  /** Color del avatar basado en la inicial del nombre */
  color(name: string): string { return this.COLORS[name.charCodeAt(0) % this.COLORS.length]; }

  /** Retorna el número de tareas activas del usuario (0 si aún no cargó) */
  activeTasks(userId: number): number { return this.taskCounts[userId] ?? 0; }
}
