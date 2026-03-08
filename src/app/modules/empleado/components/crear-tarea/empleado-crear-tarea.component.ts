/**
 * ============================================================
 *  COMPONENTE: EmpleadoCrearTareaComponent
 *  Ruta:    /empleado/tareas/nueva
 *  Función: Formulario de página completa para que el empleado
 *           cree una tarea que se le auto-asigna a sí mismo.
 *           Al guardar redirige al dashboard del empleado.
 * ============================================================
 */
import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { SidebarComponent } from '../../../../shared/components/sidebar/sidebar.component';
import { TaskService } from '../../../../core/services/task.service';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector: 'app-empleado-crear-tarea',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, SidebarComponent],
  templateUrl: './empleado-crear-tarea.component.html',
  styleUrl: './empleado-crear-tarea.component.css'
})
export class EmpleadoCrearTareaComponent {

  form:      FormGroup;
  submitted  = false;  // true al pulsar Guardar — activa errores de validación
  saving     = false;  // spinner del botón guardar
  error      = '';     // mensaje de error del backend

  constructor(
    private fb:      FormBuilder,
    private taskSvc: TaskService,
    private auth:    AuthService,
    private router:  Router
  ) {
    // El empleado solo puede definir título, descripción, prioridad y fecha límite
    this.form = this.fb.group({
      title:       ['', Validators.required],
      description: [''],
      priority:    ['media'], // prioridad por defecto
      dueDate:     ['']
    });
  }

  /** Retorna true si el campo es inválido y debe mostrar el error */
  isInvalid(f: string): boolean {
    const c = this.form.get(f);
    return !!(c?.invalid && (c.touched || this.submitted));
  }

  /** Envía el formulario al backend y redirige al dashboard */
  submit(): void {
    this.submitted = true;
    if (this.form.invalid) return; // detener si hay errores de validación
    this.saving = true;
    const v    = this.form.value;
    const user = this.auth.currentUser()!;
    // IMPORTANTE: .subscribe() es obligatorio para ejecutar el Observable HTTP
    // Sin subscribe() el Observable es "frío" y nunca ejecuta la petición
    this.taskSvc.create({
      title:       v.title,
      description: v.description || null,
      status:      'creada',           // siempre inicia como 'creada'
      priority:    v.priority,
      progress:    0,
      dueDate:     v.dueDate || null,
      companyId:   user.companyId ?? null,
      createdBy:   user.id,
      assignedTo:  user.id,            // el empleado se asigna a sí mismo
    }).subscribe({
      next:  () => this.router.navigate(['/empleado/dashboard']),
      error: err => { this.saving = false; this.error = err?.error?.message || 'Error al crear la tarea'; },
    });
  }
}
