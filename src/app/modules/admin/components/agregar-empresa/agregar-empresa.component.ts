/**
 * ============================================================
 *  COMPONENTE: AgregarEmpresaComponent (Admin)
 *  Ruta:    /admin/empresas/nueva
 *  Función: Formulario de página completa para crear una empresa.
 *           Al guardar exitosamente redirige a /admin/empresas.
 * ============================================================
 */
import { Component, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { SidebarComponent } from '../../../../shared/components/sidebar/sidebar.component';
import { CompanyService } from '../../../../core/services/data.service';

@Component({
  selector: 'app-agregar-empresa',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, SidebarComponent],
  templateUrl: './agregar-empresa.component.html',
  styleUrl: './agregar-empresa.component.css'
})
export class AgregarEmpresaComponent {
  @ViewChild('sidebar') sidebarRef!: SidebarComponent;

  form:      FormGroup;
  submitted  = false; // true al pulsar Guardar — activa la visualización de errores

  constructor(private fb: FormBuilder, private svc: CompanyService, private router: Router) {
    // Definir formulario con validaciones de empresa
    this.form = this.fb.group({
      name:     ['', [Validators.required, Validators.minLength(2)]],
      email:    ['', [Validators.required, Validators.email]],
      telefono: ['', [Validators.required, Validators.minLength(7), Validators.maxLength(15)]],
      estado:   ['activo'], // valor por defecto: empresa activa
    });
  }

  /** Retorna true si el campo es inválido y debe mostrar el error */
  isInvalid(f: string): boolean {
    const ctrl = this.form.get(f);
    return !!(ctrl?.invalid && (ctrl.touched || this.submitted));
  }

  /** Envía el formulario al backend y redirige si es exitoso */
  submit(): void {
    this.submitted = true;
    if (this.form.invalid) return; // detener si hay errores de validación
    const v = this.form.value;
    // Mapear campos del frontend (name, telefono) al formato del servicio
    this.svc.create({ name: v.name, email: v.email, phone: v.telefono, estado: v.estado }).subscribe({
      next:  () => this.router.navigate(['/admin/empresas']), // redirigir al listado
      error: err => console.error('Error al crear empresa:', err?.error?.message)
    });
  }

  /**
   * Bloquea teclas no numéricas en el campo teléfono.
   * Retorna false para cancelar el evento del teclado si no es dígito.
   */
  soloNumerosKeypress(event: KeyboardEvent): boolean {
    return /[0-9]/.test(event.key);
  }
}
