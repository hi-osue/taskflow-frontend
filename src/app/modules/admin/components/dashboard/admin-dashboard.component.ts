/**
 * ============================================================
 *  COMPONENTE: AdminDashboardComponent
 *  Ruta:    /admin/dashboard
 *  Función: Panel principal del administrador.
 *           Muestra KPIs globales, gráfico donut de tareas,
 *           tabla de empresas y modales de creación rápida.
 * ============================================================
 */
import { Component, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { SidebarComponent } from '../../../../shared/components/sidebar/sidebar.component';
import { CompanyService, UserService } from '../../../../core/services/data.service';
import { TaskService } from '../../../../core/services/task.service';
import { Company } from '../../../../shared/models/models';
import { cedulaEcuatoriana, passwordSegura, soloNumeros, VALIDATION_MSGS } from '../../../../core/validators/custom.validators';
import { ReportService } from '../../../../core/services/report.service';

/** Representa un segmento del gráfico donut de tareas */
export interface TaskSlice {
  label:  string;
  value:  number;
  color:  string;
  pct:    number;
  offset: number; // desplazamiento acumulado para posicionar el segmento en el SVG
  dash:   number; // longitud del trazo del segmento (stroke-dasharray)
}

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, ReactiveFormsModule, SidebarComponent],
  templateUrl: './admin-dashboard.component.html',
  styleUrl: './admin-dashboard.component.css'
})
export class AdminDashboardComponent implements OnInit {
  @ViewChild('sidebar') sidebarRef!: SidebarComponent;

  // ── KPIs principales ─────────────────────────────────────
  totalEmpresas     = 0;
  totalUsuarios     = 0;
  totalTareas       = 0;
  tareasCompletadas = 0;
  completadasPct    = 0; // porcentaje de tareas completadas sobre el total

  // ── Datos para el donut chart ─────────────────────────────
  statsRaw: any = {};           // respuesta cruda del endpoint /tasks/stats
  donutSlices: TaskSlice[] = []; // segmentos calculados para el SVG
  readonly CIRCUM = 2 * Math.PI * 54; // circunferencia del círculo SVG (radio = 54)

  // ── Lista de empresas para la tabla del dashboard ─────────
  companiesList: Company[] = [];

  // ── Formularios de creación rápida ────────────────────────
  formEmpresa:  FormGroup;
  formPersonal: FormGroup;
  submittedE = false; // indica si se intentó enviar el form de empresa
  submittedP = false; // indica si se intentó enviar el form de personal
  savingE    = false; // spinner del botón guardar empresa
  savingP    = false; // spinner del botón guardar personal
  saveErrE   = '';   // mensaje de error al guardar empresa
  saveErrP   = '';   // mensaje de error al guardar personal

  // ── Paleta de colores para el donut (por estado) ──────────
  readonly COLORS: Record<string, string> = {
    creadas:     '#94a3b8',
    en_proceso:  '#2563eb',
    pendientes:  '#f59e0b',
    en_revision: '#7c3aed',
    correcciones:'#ef4444',
    completadas: '#10b981',
  };

  // ── Etiquetas legibles para cada estado en la leyenda ─────
  readonly LABELS: Record<string, string> = {
    creadas:      'Creadas',
    en_proceso:   'En Proceso',
    pendientes:   'Pendiente',
    en_revision:  'En Revisión',
    correcciones: 'Correcciones',
    completadas:  'Completadas',
  };

  constructor(
    private companySvc: CompanyService,
    private userSvc:    UserService,
    private tasksSvc:   TaskService,
    private fb:         FormBuilder,
    private reportSvc:  ReportService,
  ) {
    // Formulario de creación rápida de empresa con validaciones
    this.formEmpresa = this.fb.group({
      name:     ['', [Validators.required, Validators.minLength(2)]],
      email:    ['', [Validators.required, Validators.email]],
      telefono: ['', [Validators.required, Validators.minLength(7), Validators.maxLength(15), soloNumeros]],
      estado:   ['activo'] // valor por defecto: empresa activa
    });
    // Formulario de creación rápida de personal con validaciones
    this.formPersonal = this.fb.group({
      cedula:    ['', [Validators.required, cedulaEcuatoriana]], // validador personalizado cédula EC
      edad:      ['', [Validators.min(18), Validators.max(80)]],
      name:      ['', [Validators.required, Validators.minLength(2)]],
      apellido:  ['', [Validators.required, Validators.minLength(2)]],
      ciudad:    [''],
      email:     ['', [Validators.required, Validators.email]],
      password:  ['', [Validators.required, passwordSegura]], // validador personalizado password
      role:      ['empleado'], // rol por defecto
      companyId: [null]
    });
  }

  ngOnInit(): void {
    this.loadAll(); // cargar todos los datos al iniciar el componente
  }

  descargando = false; // spinner del botón de reporte

  /** Descarga el reporte Excel del administrador vía el backend */
  descargarReporte(): void {
    this.descargando = true;
    // Pequeño delay para que el spinner sea visible antes de la descarga
    setTimeout(() => {
      this.reportSvc.descargarReporteAdmin();
      this.descargando = false;
    }, 300);
  }

  /** Carga empresas, usuarios y estadísticas de tareas en paralelo */
  loadAll(): void {
    // Cargar empresas para la tabla y el select de personal
    this.companySvc.getAll().subscribe(data => {
      this.companiesList = data;
      this.totalEmpresas = data.length;
    });
    // Cargar total de usuarios del sistema
    this.userSvc.getAll().subscribe(data => {
      this.totalUsuarios = data.length;
    });
    // Cargar estadísticas de tareas y construir el donut
    this.tasksSvc.getStats().subscribe(s => {
      this.statsRaw          = s;
      this.totalTareas       = +s.total;
      this.tareasCompletadas = +s.completadas;
      // Calcular % completado (evitar división por 0)
      this.completadasPct    = this.totalTareas
        ? Math.round((this.tareasCompletadas / this.totalTareas) * 100) : 0;
      this.buildDonut(s); // calcular segmentos SVG
    });
  }

  /**
   * Calcula los segmentos del gráfico donut a partir de las estadísticas.
   * Cada segmento tiene: dash (longitud del trazo) y offset (posición de inicio).
   */
  buildDonut(s: any): void {
    const keys = ['completadas','en_proceso','en_revision','pendientes','correcciones','creadas'];
    const total = keys.reduce((a, k) => a + (+s[k] || 0), 0) || 1; // evitar división por 0
    let offset = 0;
    this.donutSlices = keys
      .map(k => {
        const val  = +s[k] || 0;
        const pct  = val / total;
        const dash = pct * this.CIRCUM; // longitud proporcional del trazo
        const sl: TaskSlice = {
          label:  this.LABELS[k],
          value:  val,
          color:  this.COLORS[k],
          pct:    Math.round(pct * 100),
          offset: this.CIRCUM - offset, // stroke-dashoffset para posicionar
          dash,
        };
        offset += dash; // acumular para el siguiente segmento
        return sl;
      })
      .filter(s => s.value > 0); // omitir estados con 0 tareas
  }

  // ── Apertura de modales Bootstrap ────────────────────────

  /** Abre el modal de creación rápida de empresa */
  openModalEmpresa(): void {
    this.submittedE = false; this.saveErrE = '';
    this.formEmpresa.reset();
    const el = document.getElementById('dashModalEmpresa');
    if (el) (window as any).bootstrap?.Modal.getOrCreateInstance(el).show();
  }

  /** Abre el modal de creación rápida de personal */
  openModalPersonal(): void {
    this.submittedP = false; this.saveErrP = '';
    // Pre-seleccionar la primera empresa disponible
    this.formPersonal.reset({ role: 'empleado', companyId: this.companiesList[0]?.id ?? null });
    const el = document.getElementById('dashModalPersonal');
    if (el) (window as any).bootstrap?.Modal.getOrCreateInstance(el).show();
  }

  // ── Mensajes de validación centralizados ─────────────────
  readonly MSGS = VALIDATION_MSGS;

  /** Retorna true si el campo del formulario empresa es inválido y debe mostrarse el error */
  isInvE(f: string): boolean {
    const c = this.formEmpresa.get(f);
    return !!(c?.invalid && (c.touched || this.submittedE));
  }
  /** Retorna true si el campo del formulario personal es inválido y debe mostrarse el error */
  isInvP(f: string): boolean {
    const c = this.formPersonal.get(f);
    return !!(c?.invalid && (c.touched || this.submittedP));
  }

  /** Retorna el mensaje de error del campo de empresa */
  getErrorE(f: string): string {
    const ctrl = this.formEmpresa.get(f);
    if (!ctrl?.errors) return '';
    // Angular incluye el largo requerido en el objeto de error minlength/maxlength
    if (ctrl.errors['minlength']) return `Minimo ${ctrl.errors['minlength'].requiredLength} caracteres`;
    if (ctrl.errors['maxlength']) return `Maximo ${ctrl.errors['maxlength'].requiredLength} caracteres`;
    const key = Object.keys(ctrl.errors)[0];
    return this.MSGS[key] || 'Campo invalido';
  }

  /** Retorna el mensaje de error del campo de personal — para password muestra todos los errores */
  getErrorP(f: string): string {
    const ctrl = this.formPersonal.get(f);
    if (!ctrl?.errors) return '';
    if (f === 'password') {
      // passwordSegura puede tener múltiples errores simultáneos
      return Object.keys(ctrl.errors)
        .map(k => this.MSGS[k] || ctrl.errors![k] || 'Campo invalido')
        .join(' | ');
    }
    if (ctrl.errors['minlength']) return `Minimo ${ctrl.errors['minlength'].requiredLength} caracteres requeridos`;
    if (ctrl.errors['maxlength']) return `Maximo ${ctrl.errors['maxlength'].requiredLength} caracteres`;
    const key = Object.keys(ctrl.errors)[0];
    return this.MSGS[key] || 'Campo invalido';
  }

  /** Guarda la empresa desde el modal rápido */
  guardarEmpresa(): void {
    this.submittedE = true;
    if (this.formEmpresa.invalid) return; // detener si hay errores
    this.savingE = true; this.saveErrE = '';
    const v = this.formEmpresa.value;
    this.companySvc.create({ name: v.name, email: v.email, phone: v.telefono, estado: v.estado }).subscribe({
      next: () => {
        this.savingE = false;
        // Cerrar modal y recargar datos
        const el = document.getElementById('dashModalEmpresa');
        if (el) (window as any).bootstrap?.Modal.getOrCreateInstance(el).hide();
        this.loadAll();
      },
      error: err => { this.savingE = false; this.saveErrE = err?.error?.message || 'Error al guardar'; }
    });
  }

  /** Guarda el usuario desde el modal rápido */
  guardarPersonal(): void {
    this.submittedP = true;
    if (this.formPersonal.invalid) return; // detener si hay errores
    this.savingP = true; this.saveErrP = '';
    const v = this.formPersonal.value;
    this.userSvc.create({
      cedula: v.cedula, name: v.name, apellido: v.apellido,
      edad: v.edad, ciudad: v.ciudad, email: v.email,
      password: v.password, role: v.role, companyId: v.companyId
    }).subscribe({
      next: () => {
        this.savingP = false;
        const el = document.getElementById('dashModalPersonal');
        if (el) (window as any).bootstrap?.Modal.getOrCreateInstance(el).hide();
        this.loadAll();
      },
      error: err => { this.savingP = false; this.saveErrP = err?.error?.message || 'Error al guardar'; }
    });
  }

  /** Genera un color de avatar determinista basado en la inicial del nombre */
  avatarBg(name: string): string {
    const palette = ['#2563eb','#10b981','#f59e0b','#7c3aed','#ef4444','#0ea5e9'];
    return palette[name.charCodeAt(0) % palette.length];
  }

  /** Calcula el % de ocupación de una empresa (tareas / usuarios * 3) */
  getOcupacionPct(c: any): number {
    const u = c.cantidadUsuarios ?? 0;
    const t = c.totalTareas     ?? 0;
    if (!u) return 0;
    return Math.min(100, Math.round((t / (u * 3)) * 100)); // máximo 100%
  }

  /** Color del indicador de ocupación: verde < 50%, amarillo < 80%, rojo >= 80% */
  getOcupacionColor(c: any): string {
    const pct = this.getOcupacionPct(c);
    if (pct >= 80) return '#ef4444'; // rojo: muy ocupado
    if (pct >= 50) return '#f59e0b'; // amarillo: ocupación media
    return '#10b981';                 // verde: poca ocupación
  }

  /**
   * Bloquea la tecla si no es un dígito numérico.
   * Usado en inputs de cédula, edad y teléfono para evitar letras.
   */
  soloNumerosKeypress(event: KeyboardEvent): boolean {
    return /[0-9]/.test(event.key);
  }
}
