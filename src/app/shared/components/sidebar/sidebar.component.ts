/**
 * ============================================================
 *  COMPONENTE: SidebarComponent
 *  Función: Barra de navegación lateral responsiva.
 *           - Genera los items de navegación según el rol del usuario
 *           - Guarda el estado abierto/cerrado en localStorage
 *           - En mobile siempre empieza cerrado
 *           - Aplica un atributo data-sidebar en el body para
 *             que el main-content ajuste su margin-left via CSS
 * ============================================================
 */
import { Component, OnInit, OnDestroy, HostListener } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';
import { UserRole } from '../../models/models';

/** Un item de navegación del sidebar */
interface NavItem {
  label:        string;
  icon:         string;
  route:        string;
  queryParams?: Record<string, string>;
}

/** Una sección del sidebar (puede tener múltiples items) */
interface NavSection {
  title: string;
  items: NavItem[];
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.css'
})
export class SidebarComponent implements OnInit, OnDestroy {

  isOpen      = false;  // estado actual del sidebar (abierto/cerrado)
  sections:   NavSection[] = []; // items de navegación según el rol
  brandColor  = '#2563eb'; // color del logo según el rol
  brandIcon   = 'bi-kanban-fill';
  roleLabel   = '';        // etiqueta del rol para mostrar en el sidebar
  userName    = '';
  userInitial = '';
  companyName = '';

  private readonly STORAGE_KEY = 'sidebar_open'; // clave en localStorage

  /** Retorna true si el viewport es >= 992px (Bootstrap lg breakpoint) */
  private get isDesktop(): boolean {
    return typeof window !== 'undefined' && window.innerWidth >= 992;
  }

  constructor(private auth: AuthService, private router: Router) {}

  /** Escuchar cambios de tamaño de ventana para adaptar el sidebar */
  @HostListener('window:resize')
  onResize(): void {
    if (this.isDesktop) {
      // En desktop: restaurar el estado guardado previamente
      const saved = localStorage.getItem(this.STORAGE_KEY);
      this.isOpen = saved !== 'closed';
    } else {
      // En mobile: siempre cerrado al hacer resize
      this.isOpen = false;
    }
    this.applyBodyMargin(); // actualizar atributo del body
  }

  ngOnInit(): void {
    const user = this.auth.currentUser();
    if (!user) return;

    // Cargar datos del usuario para el pie del sidebar
    this.userName    = user.name;
    this.userInitial = user.name.charAt(0).toUpperCase();
    this.companyName = user.companyName ?? 'Sistema';

    // Generar navegación según el rol del usuario
    switch (user.role as UserRole) {
      case 'admin':
        this.roleLabel  = 'Administrador';
        this.brandColor = '#2563eb';
        this.brandIcon  = 'bi-kanban-fill';
        this.sections   = [
          { title: 'Principal', items: [
            { label: 'Inicio',    icon: 'bi-grid-1x2-fill', route: '/admin/dashboard' },
          ]},
          { title: 'Gestion', items: [
            { label: 'Mi Equipo', icon: 'bi-people-fill',   route: '/admin/equipo' },
            { label: 'Empresas',  icon: 'bi-building',      route: '/admin/empresas' },
            { label: 'Tareas',    icon: 'bi-check2-square', route: '/admin/tareas' },
          ]}
        ];
        break;

      case 'gerente':
        this.roleLabel  = 'Gerente';
        this.brandColor = '#10b981';
        this.brandIcon  = 'bi-briefcase-fill';
        this.sections   = [
          { title: 'Principal', items: [
            { label: 'Inicio',           icon: 'bi-grid-1x2-fill', route: '/gerente/dashboard' },
            { label: 'Kanban',           icon: 'bi-kanban',        route: '/gerente/kanban' },
            { label: 'Mi Equipo',        icon: 'bi-people-fill',   route: '/gerente/equipo' },
            { label: 'Tareas Asignadas', icon: 'bi-check2-square', route: '/gerente/tareas' },
          ]},
        ];
        break;

      case 'empleado':
        this.roleLabel  = 'Empleado';
        this.brandColor = '#0ea5e9';
        this.brandIcon  = 'bi-person-workspace';
        this.sections   = [
          { title: 'Principal', items: [
            { label: 'Mis Tareas', icon: 'bi-list-task', route: '/empleado/dashboard' },
          ]}
        ];
        break;
    }

    // Restaurar estado guardado; en mobile siempre empieza cerrado
    if (this.isDesktop) {
      const saved = localStorage.getItem(this.STORAGE_KEY);
      this.isOpen = saved !== 'closed'; // abierto por defecto si no hay nada guardado
    } else {
      this.isOpen = false;
    }
    this.applyBodyMargin();
  }

  ngOnDestroy(): void {
    // Limpiar la variable CSS al destruir el componente
    document.body.style.removeProperty('--sidebar-margin');
  }

  /**
   * Aplica data-sidebar="open|closed" al body para que el CSS
   * ajuste el margin-left del main-content mediante el selector
   * [data-sidebar="open"] .main-content { margin-left: 260px; }
   */
  private applyBodyMargin(): void {
    if (this.isOpen && this.isDesktop) {
      document.body.setAttribute('data-sidebar', 'open');
    } else {
      document.body.setAttribute('data-sidebar', 'closed');
    }
  }

  /** Alterna el estado del sidebar y lo persiste en localStorage */
  toggle(): void {
    this.isOpen = !this.isOpen;
    localStorage.setItem(this.STORAGE_KEY, this.isOpen ? 'open' : 'closed');
    this.applyBodyMargin();
  }

  /** Cierra el sidebar (usado en mobile al hacer click en un link) */
  close(): void {
    this.isOpen = false;
    // En mobile no guardamos el estado — siempre empieza cerrado
    if (this.isDesktop) {
      localStorage.setItem(this.STORAGE_KEY, 'closed');
    }
    this.applyBodyMargin();
  }

  /** Cierra sesión y redirige al login */
  logout(): void {
    this.auth.logout(); // limpia localStorage y cache
    this.router.navigate(['/login']);
  }
}
