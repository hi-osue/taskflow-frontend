/**
 * ============================================================
 *  COMPONENTE: AgregarPersonalComponent (Admin)
 *  Ruta:    /admin/equipo/nuevo
 *  Función: Formulario de página completa para crear un usuario.
 *           Carga las empresas para el select y redirige al guardar.
 * ============================================================
 */
import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, Router } from '@angular/router';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { SidebarComponent } from '../../../../shared/components/sidebar/sidebar.component';
import { UserService, CompanyService } from '../../../../core/services/data.service';
import { Company } from '../../../../shared/models/models';

@Component({
  selector: 'app-agregar-personal',
  standalone: true,
  imports: [CommonModule, RouterLink, ReactiveFormsModule, SidebarComponent],
  templateUrl: './agregar-personal.component.html',
  styleUrl: './agregar-personal.component.css'
})
export class AgregarPersonalComponent implements OnInit {
  @ViewChild('sidebar') sidebarRef!: SidebarComponent;

  form:      FormGroup;
  submitted  = false;          // true al pulsar Guardar — activa errores de validación
  companies: Company[] = [];   // lista de empresas para el select

  constructor(
    private fb:         FormBuilder,
    private userSvc:    UserService,
    private companySvc: CompanyService,
    private router:     Router
  ) {
    // Definir el formulario con campos y validaciones del usuario
    this.form = this.fb.group({
      cedula:    ['', Validators.required],
      edad:      [''],
      name:      ['', Validators.required],
      apellido:  ['', Validators.required],
      ciudad:    [''],
      email:     ['', [Validators.required, Validators.email]],
      role:      ['empleado'], // rol por defecto
      companyId: [null]        // empresa asignada (se pre-selecciona la primera)
    });
  }

  ngOnInit(): void {
    // Cargar empresas para el select y pre-seleccionar la primera
    this.companySvc.getAll().subscribe(data => {
      this.companies = data;
      if (data.length) this.form.patchValue({ companyId: data[0].id });
    });
  }

  /** Retorna true si el campo es inválido y debe mostrar el error */
  isInvalid(f: string): boolean {
    const c = this.form.get(f);
    return !!(c?.invalid && (c.touched || this.submitted));
  }

  /** Envía el formulario al backend y redirige al listado de equipo */
  submit(): void {
    this.submitted = true;
    if (this.form.invalid) return; // detener si hay errores
    const v       = this.form.value;
    // Buscar el nombre de la empresa para enviarlo junto con el id
    const company = this.companies.find(c => c.id === +v.companyId);
    this.userSvc.create({
      name: v.name, apellido: v.apellido, email: v.email,
      password: v.password, role: v.role, companyId: +v.companyId,
      companyName: company?.name,           // nombre para mostrar en la UI
      edad: +v.edad, ciudad: v.ciudad, cedula: v.cedula
    }).subscribe({
      next:  () => this.router.navigate(['/admin/equipo']), // redirigir al listado
      error: err => console.error('Error al crear usuario:', err?.error?.message)
    });
  }

  /**
   * Bloquea teclas no numéricas en campos de edad.
   * Retorna false para cancelar el evento si la tecla no es dígito.
   */
  soloNumerosKeypress(event: KeyboardEvent): boolean {
    return /[0-9]/.test(event.key);
  }
}
