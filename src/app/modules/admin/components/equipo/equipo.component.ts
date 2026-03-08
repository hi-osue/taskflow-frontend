/**
 * ============================================================
 *  COMPONENTE: EquipoComponent (Admin)
 *  Ruta:    /admin/equipo
 *  Función: Listado CRUD de todo el personal del sistema.
 *           El administrador puede crear, editar y eliminar usuarios.
 *
 *  Validaciones aplicadas:
 *    - Cédula: algoritmo oficial ecuatoriano (10 dígitos)
 *    - Password: mínimo 8 chars, 1 mayúscula, 1 número
 *    - Email: formato válido
 *    - Nombre y apellido: requeridos, entre 2 y 100 chars
 * ============================================================
 */
import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, ActivatedRoute } from '@angular/router';
import {
  FormsModule, ReactiveFormsModule,
  FormBuilder, FormGroup, Validators
} from '@angular/forms';
import { SidebarComponent } from '../../../../shared/components/sidebar/sidebar.component';
import { UserService, CompanyService } from '../../../../core/services/data.service';
import { User, Company } from '../../../../shared/models/models';
import { cedulaEcuatoriana, passwordSegura, VALIDATION_MSGS } from '../../../../core/validators/custom.validators';

@Component({
  selector: 'app-equipo',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, ReactiveFormsModule, SidebarComponent],
  templateUrl: './equipo.component.html',
  styleUrl:    './equipo.component.css'
})
export class EquipoComponent implements OnInit {
  users:     User[]    = [];
  companies: Company[] = [];
  searchQ       = '';
  filterRol     = '';   // '' = todos | 'admin' | 'gerente' | 'empleado'
  filterEmpresa = '';   // '' = todas | id de empresa
  submitted  = false;
  saving     = false;
  loading    = true;
  error      = '';
  saveError  = '';
  editingUser: User | null = null;

  // Mensajes de validación reutilizables en el template
  readonly MSGS = VALIDATION_MSGS;

  // Colores para los avatares de los usuarios
  COLORS = ['var(--primary)', 'var(--success)', 'var(--warning)', 'var(--danger)', '#7c3aed', 'var(--accent)'];

  form: FormGroup;

  /** Usuarios filtrados por búsqueda de texto y por rol seleccionado */
  get filtered(): User[] {
    const q = this.searchQ.toLowerCase();
    return this.users.filter(u => {
      const matchTexto = u.name.toLowerCase().includes(q) ||
        (u.apellido ?? '').toLowerCase().includes(q) ||
        (u.companyName ?? '').toLowerCase().includes(q);
      const matchRol     = !this.filterRol     || u.role === this.filterRol;
      const matchEmpresa = !this.filterEmpresa || String(u.companyId) === this.filterEmpresa;
      return matchTexto && matchRol && matchEmpresa;
    });
  }

  constructor(
    private svc:        UserService,
    private companySvc: CompanyService,
    private fb:         FormBuilder,
    private route:      ActivatedRoute
  ) {
    // Definir el formulario con sus validaciones
    this.form = this.fb.group({
      cedula:    ['', [Validators.required, cedulaEcuatoriana]],      // validador personalizado
      edad:      ['', [Validators.min(18), Validators.max(80)]],
      nombre:    ['', [Validators.required, Validators.minLength(2)]],
      apellido:  ['', [Validators.required, Validators.minLength(2)]],
      ciudad:    [''],
      email:     ['', [Validators.required, Validators.email]],
      password:  ['', [Validators.required, passwordSegura]],         // validador personalizado
      role:      ['empleado'],
      companyId: [null],
    });
  }

  ngOnInit(): void {
    this.loadUsers();
    this.loadCompanies();

    // Abrir el modal de crear si viene ?open=1 en la URL
    this.route.queryParams.subscribe(p => {
      if (p['open'] === '1') setTimeout(() => this.openModalCrear(), 300);
    });
  }

  loadUsers(): void {
    this.loading = true;
    this.svc.getAll().subscribe({
      next:  data => { this.users = data; this.loading = false; },
      error: ()   => { this.error = 'Error al cargar el personal'; this.loading = false; }
    });
  }

  loadCompanies(): void {
    this.companySvc.getAll().subscribe({
      next: data => this.companies = data
    });
  }

  /** Abre el modal en modo CREACIÓN — password es obligatorio */
  openModalCrear(): void {
    this.editingUser = null;
    this.submitted   = false;
    this.saveError   = '';

    // En creación el password es obligatorio
    this.form.get('password')?.setValidators([Validators.required, passwordSegura]);
    this.form.get('password')?.updateValueAndValidity();
    this.form.reset({ role: 'empleado', companyId: this.companies[0]?.id ?? null });
    this.showModal('modalPersonal');
  }

  /** Abre el modal en modo EDICIÓN — password es opcional */
  openModalEditar(u: User): void {
    this.editingUser = u;
    this.submitted   = false;
    this.saveError   = '';

    // En edición el password es opcional (vacío = no cambiar)
    // Pero si escribe algo, debe cumplir los requisitos de seguridad
    this.form.get('password')?.clearValidators();
    this.form.get('password')?.updateValueAndValidity();

    // Pre-llenar el formulario con los datos del usuario
    this.form.patchValue({
      cedula:    u.cedula   ?? '',
      edad:      u.edad     ?? '',
      nombre:    u.name,
      apellido:  u.apellido ?? '',
      ciudad:    u.ciudad   ?? '',
      email:     u.email,
      password:  '', // vacío al editar, no mostrar el hash
      role:      u.role,
      companyId: u.companyId ?? null,
    });

    // Reactivar validación de password si el usuario escribe algo
    this.form.get('password')?.valueChanges.subscribe(val => {
      const ctrl = this.form.get('password')!;
      if (val && val.trim().length > 0) {
        ctrl.setValidators([passwordSegura]);
      } else {
        ctrl.clearValidators();
      }
      ctrl.updateValueAndValidity({ emitEvent: false });
    });

    this.showModal('modalPersonal');
  }

  /**
   * Verifica si un campo es inválido para mostrar el error en el template.
   * Solo muestra error si el campo fue tocado O si se intentó enviar el formulario.
   */
  isInvalid(field: string): boolean {
    const c = this.form.get(field);
    return !!(c?.invalid && (c.touched || this.submitted));
  }

  /**
   * Obtiene el primer mensaje de error de un campo.
   * Para password retorna todos los errores concatenados.
   */
  getError(field: string): string {
    const control = this.form.get(field);
    if (!control?.errors) return '';

    // Password puede tener multiples errores simultaneos — mostrarlos todos
    if (field === 'password') {
      return Object.keys(control.errors)
        .map(k => this.MSGS[k] || control.errors![k] || 'Campo invalido')
        .join(' | ');
    }

    // Para minlength Angular incluye el detalle en el objeto de error
    if (control.errors['minlength']) {
      const req = control.errors['minlength'].requiredLength;
      return `Minimo ${req} caracteres requeridos`;
    }
    if (control.errors['maxlength']) {
      const req = control.errors['maxlength'].requiredLength;
      return `Maximo ${req} caracteres permitidos`;
    }

    const firstError = Object.keys(control.errors)[0];
    return this.MSGS[firstError] || control.errors[firstError] || 'Campo invalido';
  }

  /** Guarda el usuario (crea o actualiza según editingUser) */
  guardar(): void {
    this.submitted = true;
    if (this.form.invalid) return; // detener si hay errores de validación

    this.saving    = true;
    this.saveError = '';
    const v = this.form.value;

    if (this.editingUser) {
      // ── MODO EDICIÓN ─────────────────────────────────────
      this.svc.update(this.editingUser.id, {
        name:      v.nombre,
        apellido:  v.apellido,
        cedula:    v.cedula,
        edad:      v.edad    || null,
        ciudad:    v.ciudad  || null,
        email:     v.email,
        role:      v.role,
        companyId: v.companyId,
      }).subscribe({
        next: () => {
          // Si se proporcionó un nuevo password, actualizarlo también
          const pwd = v.password?.trim();
          if (pwd && pwd.length >= 8) {
            this.svc.updatePassword(this.editingUser!.id, pwd).subscribe({
              next:  () => this.done(),
              error: () => this.done(), // continuar aunque falle el password
            });
          } else {
            this.done();
          }
        },
        error: err => {
          this.saving    = false;
          this.saveError = err?.error?.message || 'Error al actualizar el usuario';
        },
      });
    } else {
      // ── MODO CREACIÓN ─────────────────────────────────────
      this.svc.create({
        name:      v.nombre,
        apellido:  v.apellido,
        cedula:    v.cedula,
        edad:      v.edad    || null,
        ciudad:    v.ciudad  || null,
        email:     v.email,
        password:  v.password,
        role:      v.role,
        companyId: v.companyId,
      }).subscribe({
        next:  () => this.done(),
        error: err => {
          this.saving    = false;
          this.saveError = err?.error?.message || 'Error al crear el usuario';
        },
      });
    }
  }

  // ── Toast y modal de confirmación ────────────────────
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
    this.confirmTitle  = title;
    this.confirmMsg    = msg;
    this.confirmAction = action;
    this.confirmVisible = true;
  }

  doConfirm(): void { this.confirmVisible = false; this.confirmAction?.(); }
  cancelConfirm(): void { this.confirmVisible = false; this.confirmAction = null; }

  private done(): void {
    this.saving = false;
    this.hideModal('modalPersonal');
    this.loadUsers();
    const msg = this.editingUser
      ? `Personal "${this.editingUser.name}" actualizado`
      : 'Personal creado correctamente';
    this.toast(msg);
  }

  /** Elimina un usuario con modal de confirmacion */
  eliminar(u: User): void {
    this.openConfirm(
      'Eliminar personal',
      `¿Deseas eliminar a ${u.name} ${u.apellido ?? ''}? Esta accion no se puede deshacer.`,
      () => this.svc.delete(u.id).subscribe({
        next:  () => { this.loadUsers(); this.toast(`"${u.name}" eliminado`); },
        error: () => this.toast('Error al eliminar el usuario', true),
      })
    );
  }

  /** Genera un color de avatar consistente basado en la inicial del nombre */
  avatarColor(name: string): string {
    return this.COLORS[name.charCodeAt(0) % this.COLORS.length];
  }

  /** Clase de badge según el rol del usuario */
  roleBadge(role: string): string {
    if (role === 'admin')   return 'badge-revision';
    if (role === 'gerente') return 'badge-proceso';
    return 'badge-pendiente';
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
