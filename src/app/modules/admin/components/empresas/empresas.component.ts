/**
 * ============================================================
 *  COMPONENTE: EmpresasComponent (Admin)
 *  Ruta:    /admin/empresas
 *  Función: Listado CRUD de empresas del sistema.
 *
 *  Validaciones aplicadas:
 *    - Nombre: requerido, entre 2 y 150 chars
 *    - Email: formato válido
 *    - Teléfono: solo números/guiones, entre 7 y 15 chars
 * ============================================================
 */
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import {
  FormsModule, ReactiveFormsModule,
  FormBuilder, FormGroup, Validators
} from '@angular/forms';
import { SidebarComponent } from '../../../../shared/components/sidebar/sidebar.component';
import { CompanyService } from '../../../../core/services/data.service';
import { Company } from '../../../../shared/models/models';
import { VALIDATION_MSGS } from '../../../../core/validators/custom.validators';

@Component({
  selector: 'app-empresas',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, ReactiveFormsModule, SidebarComponent],
  templateUrl: './empresas.component.html',
  styleUrl:    './empresas.component.css'
})
export class EmpresasComponent implements OnInit {
  companies: Company[] = [];
  searchQ      = '';
  filterEstado = '';   // '' = todas | 'activo' | 'inactivo'
  toDelete:  Company | null = null;
  editingCompany: Company | null = null;
  submitted  = false;
  saving     = false;
  loading    = true;
  error      = '';
  saveError  = '';

  // Mensajes de validación centralizados
  readonly MSGS = VALIDATION_MSGS;

  form: FormGroup;

  /** Empresas filtradas por el término de búsqueda */
  get filtered(): Company[] {
    const q = this.searchQ.toLowerCase();
    return this.companies.filter(c => {
      const matchTexto  = c.name.toLowerCase().includes(q) || (c.email ?? '').toLowerCase().includes(q);
      const matchEstado = !this.filterEstado || c.active === this.filterEstado;
      return matchTexto && matchEstado;
    });
  }

  constructor(private svc: CompanyService, private fb: FormBuilder) {
    // Definir formulario con validaciones
    this.form = this.fb.group({
      nombre:   ['', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],
      email:    ['', [Validators.required, Validators.email]],
      telefono: ['', [
        Validators.required,
        Validators.minLength(7),
        Validators.maxLength(15),
        Validators.pattern(/^[0-9+\-\s]+$/),
      ]],
      estado:   ['activo'],
    });
  }

  ngOnInit(): void { this.loadCompanies(); }

  loadCompanies(): void {
    this.loading = true;
    this.svc.getAll().subscribe({
      next:  data => { this.companies = data; this.loading = false; },
      error: ()   => { this.error = 'Error al cargar las empresas'; this.loading = false; }
    });
  }

  /** Abre el modal en modo CREACIÓN */
  openModalCrear(): void {
    this.editingCompany = null;
    this.submitted      = false;
    this.saveError      = '';
    this.form.reset();
    this.showModal('modalEmpresa');
  }

  /** Abre el modal en modo EDICIÓN con datos pre-cargados */
  openModalEditar(c: Company): void {
    this.editingCompany = c;
    this.submitted      = false;
    this.saveError      = '';
    this.form.patchValue({ nombre: c.name, email: c.email, telefono: c.phone, estado: c.active ?? 'activo' });
    this.showModal('modalEmpresa');
  }

  /**
   * Verifica si un campo es inválido para mostrar el error.
   * Muestra el error solo si el campo fue tocado o el formulario fue enviado.
   */
  isInvalid(field: string): boolean {
    const c = this.form.get(field);
    return !!(c?.invalid && (c.touched || this.submitted));
  }

  /** Obtiene el primer mensaje de error de un campo */
  getError(field: string): string {
    const control = this.form.get(field);
    if (!control?.errors) return '';
    const firstError = Object.keys(control.errors)[0];
    // Mensajes específicos por tipo de error
    const mensajes: Record<string, string> = {
      required:   'Este campo es requerido',
      email:      'El correo electrónico no es válido',
      minlength:  `Mínimo ${control.errors['minlength']?.requiredLength} caracteres`,
      maxlength:  `Máximo ${control.errors['maxlength']?.requiredLength} caracteres`,
      pattern:    'Solo se permiten números, guiones y el símbolo +',
    };
    return mensajes[firstError] || 'Campo inválido';
  }

  /** Guarda la empresa (crea o actualiza) */
  guardar(): void {
    this.submitted = true;
    if (this.form.invalid) return;

    this.saving    = true;
    this.saveError = '';
    const v = this.form.value;
    const payload = { name: v.nombre, email: v.email, phone: v.telefono, active: v.estado };

    if (this.editingCompany) {
      this.svc.update(this.editingCompany.id, payload).subscribe({
        next:  () => { this.saving = false; this.hideModal('modalEmpresa'); this.loadCompanies(); this.toast(`Empresa "${payload.name}" actualizada`); },
        error: err => { this.saving = false; this.saveError = err?.error?.message || 'Error al actualizar'; },
      });
    } else {
      this.svc.create(payload).subscribe({
        next:  () => { this.saving = false; this.hideModal('modalEmpresa'); this.loadCompanies(); this.toast('Empresa creada correctamente'); },
        error: err => { this.saving = false; this.saveError = err?.error?.message || 'Error al guardar'; },
      });
    }
  }

  confirmarEliminar(c: Company): void {
    this.openConfirm(
      'Eliminar empresa',
      `¿Deseas eliminar "${c.name}"? Esta accion no se puede deshacer.`,
      () => this.svc.delete(c.id).subscribe({
        next:  () => { this.loadCompanies(); this.toast(`"${c.name}" eliminada`); },
        error: () => this.toast('Error al eliminar la empresa', true),
      })
    );
  }

  // ── Toast y modal de confirmacion ──────────────────────
  toastMsg   = '';
  toastError = false;
  confirmVisible = false;
  confirmTitle   = '';
  confirmMsg     = '';
  private confirmAction: (() => void) | null = null;

  toast(msg: string, error = false): void {
    this.toastMsg = msg; this.toastError = error;
    setTimeout(() => this.toastMsg = '', 3000);
  }

  openConfirm(title: string, msg: string, action: () => void): void {
    this.confirmTitle   = title;
    this.confirmMsg     = msg;
    this.confirmAction  = action;
    this.confirmVisible = true;
  }

  doConfirm(): void { this.confirmVisible = false; this.confirmAction?.(); }
  cancelConfirm(): void { this.confirmVisible = false; this.confirmAction = null; }

  /** Genera el estilo inline del logo de empresa */
  logoStyle(name: string): string {
    const colors     = ['var(--primary-light)', '#d1fae5', '#fef3c7', '#ede9fe'];
    const textColors = ['var(--primary)', 'var(--success)', 'var(--warning)', '#7c3aed'];
    const i = name.charCodeAt(0) % 4;
    return `width:34px;height:34px;border-radius:8px;background:${colors[i]};color:${textColors[i]};font-size:.8rem;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-weight:700;`;
  }

  // ── Helpers para Bootstrap Modals ────────────────────────
  private showModal(id: string): void {
    const el = document.getElementById(id);
    if (el) (window as any).bootstrap?.Modal.getOrCreateInstance(el).show();
  }
  private hideModal(id: string): void {
    const el = document.getElementById(id);
    if (el) (window as any).bootstrap?.Modal.getOrCreateInstance(el).hide();
  }

  soloNumerosKeypress(event: KeyboardEvent): boolean {
    return /[0-9]/.test(event.key);
  }
}
