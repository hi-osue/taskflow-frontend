// Definición de todas las rutas de la aplicación con lazy loading
import { Routes } from '@angular/router';
import { authGuard, roleGuard } from './core/guards/auth.guard';

export const routes: Routes = [
  // Redirigir la ruta raíz al login
  { path: '', redirectTo: 'login', pathMatch: 'full' },

  {
    path: 'login',
    // Carga diferida (lazy): el módulo solo se descarga cuando el usuario navega aquí
    loadComponent: () =>
      import('./modules/auth/components/login/login.component').then(m => m.LoginComponent)
  },

  {
    path: 'unauthorized',
    // Página de acceso denegado cuando un rol no tiene permiso
    loadComponent: () =>
      import('./modules/auth/components/unauthorized/unauthorized.component').then(m => m.UnauthorizedComponent)
  },

  // ── RUTAS ADMIN ──────────────────────────────────────────────────────────
  // Solo accesible si el usuario está autenticado Y tiene rol 'admin'
  {
    path: 'admin',
    canActivate: [authGuard, roleGuard(['admin'])],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard',        loadComponent: () => import('./modules/admin/components/dashboard/admin-dashboard.component').then(m => m.AdminDashboardComponent) },
      { path: 'empresas',         loadComponent: () => import('./modules/admin/components/empresas/empresas.component').then(m => m.EmpresasComponent) },
      { path: 'empresas/nueva',   loadComponent: () => import('./modules/admin/components/agregar-empresa/agregar-empresa.component').then(m => m.AgregarEmpresaComponent) },
      { path: 'equipo',           loadComponent: () => import('./modules/admin/components/equipo/equipo.component').then(m => m.EquipoComponent) },
      { path: 'equipo/nuevo',     loadComponent: () => import('./modules/admin/components/agregar-personal/agregar-personal.component').then(m => m.AgregarPersonalComponent) },
      { path: 'tareas',           loadComponent: () => import('./modules/admin/components/tareas/admin-tareas.component').then(m => m.AdminTareasComponent) },
    ]
  },

  // ── RUTAS GERENTE ────────────────────────────────────────────────────────
  // Solo accesible si el usuario está autenticado Y tiene rol 'gerente'
  {
    path: 'gerente',
    canActivate: [authGuard, roleGuard(['gerente'])],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard',          loadComponent: () => import('./modules/gerente/components/dashboard/gerente-dashboard.component').then(m => m.GerenteDashboardComponent) },
      { path: 'tareas',             loadComponent: () => import('./modules/gerente/components/lista-tareas/lista-tareas.component').then(m => m.ListaTareasComponent) },
      { path: 'equipo',             loadComponent: () => import('./modules/gerente/components/lista-usuarios/lista-usuarios.component').then(m => m.ListaUsuariosComponent) },
      // Ruta con parámetro :id — muestra las tareas de un empleado específico
      { path: 'equipo/:id/tareas',  loadComponent: () => import('./modules/gerente/components/tareas-personal/tareas-personal.component').then(m => m.TareasPersonalComponent) },
      { path: 'kanban',             loadComponent: () => import('./modules/gerente/components/kanban/kanban.component').then(m => m.KanbanComponent) },
    ]
  },

  // ── RUTAS EMPLEADO ───────────────────────────────────────────────────────
  // Solo accesible si el usuario está autenticado Y tiene rol 'empleado'
  {
    path: 'empleado',
    canActivate: [authGuard, roleGuard(['empleado'])],
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      { path: 'dashboard',    loadComponent: () => import('./modules/empleado/components/dashboard/empleado-dashboard.component').then(m => m.EmpleadoDashboardComponent) },
      { path: 'tareas/nueva', loadComponent: () => import('./modules/empleado/components/crear-tarea/empleado-crear-tarea.component').then(m => m.EmpleadoCrearTareaComponent) },
    ]
  },

  // Ruta comodín: cualquier URL desconocida redirige al login
  { path: '**', redirectTo: 'login' }
];
