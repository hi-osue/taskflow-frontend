/**
 * ============================================================
 *  MODELOS / INTERFACES DEL FRONTEND
 *
 *  NOTA sobre mapeo con el backend:
 *  El backend usa nombres en español (nombre, rol, company_id)
 *  El frontend usa nombres en inglés (name, role, companyId)
 *  Los servicios en data.service.ts hacen la conversión.
 * ============================================================
 */

// ── Tipos de rol (frontend) ───────────────────────────────────
// Roles: 'admin' | 'gerente' | 'empleado'  (coinciden con el ENUM de la BD)
export type UserRole   = 'admin' | 'gerente' | 'empleado';
export type UserStatus = 'activo' | 'inactivo'; // virtual, no existe en BD

/** Modelo de usuario del frontend */
export interface User {
  id:           number;
  name:         string;       // BD: nombre
  apellido?:    string;
  email:        string;
  role:         UserRole;     // BD: rol
  companyId?:   number;       // BD: company_id
  companyName?: string;       // BD: empresa.nombre (join)
  edad?:        number;
  ciudad?:      string;
  cedula?:      string;
  status:       UserStatus;   // virtual — no existe en BD
  createdAt?:   string;
}

/** Modelo de empresa del frontend */
export interface Company {
  id:               number;
  name:             string;   // BD: nombre
  email?:           string;
  phone?:           string;   // BD: telefono
  active?:          string;   // BD: estado ENUM('activo','inactivo')
  cantidadUsuarios?: number;  // BD: COUNT(usuarios)
  totalTareas?:     number;   // BD: COUNT(tareas)
  createdAt?:       string;
}

// ── Estados posibles de una tarea (deben coincidir con el ENUM de la BD) ──
export type TaskStatus =
  | 'creada'
  | 'en_proceso'
  | 'pendiente'
  | 'en_revision'
  | 'realizando_correcciones'
  | 'completada';

export type TaskPriority = 'alta' | 'media' | 'baja';

/** Modelo de tarea del frontend */
export interface Task {
  id:              number;
  title:           string;      // BD: titulo
  description?:    string;      // BD: descripcion
  status:          TaskStatus;  // BD: estado
  priority:        TaskPriority; // BD: prioridad
  progress:        number;      // BD: progreso (0-100), nunca undefined
  dueDate?:        string;      // BD: fecha_limite (DATEONLY)
  companyId?:      number;      // BD: company_id
  createdBy?:      number;      // BD: creador_id
  createdByName?:  string;      // BD: creador.nombre (join)
  assignedTo?:     number;      // BD: asignado_id
  assignedToName?: string;      // BD: asignado.nombre (join)
  createdAt?:      string;
  updatedAt?:      string;
}

// ── Labels y estilos para mostrar en la UI ───────────────────

/** Texto legible para cada estado de tarea */
export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  creada:                   'Creada',
  en_proceso:               'En Proceso',
  pendiente:                'Pendiente',
  en_revision:              'En Revisión',
  realizando_correcciones:  'Realizando Correcciones',
  completada:               'Completada',
};

/** Clase CSS de badge para cada estado */
export const TASK_STATUS_BADGE: Record<TaskStatus, string> = {
  creada:                   'badge-creada',
  en_proceso:               'badge-proceso',
  pendiente:                'badge-pendiente',
  en_revision:              'badge-revision',
  realizando_correcciones:  'badge-correccion',
  completada:               'badge-completada',
};

/** Texto legible para cada prioridad */
export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  alta:  'Alta',
  media: 'Media',
  baja:  'Baja',
};

/** Color hexadecimal para cada prioridad (usado en barras de progreso) */
export const TASK_PRIORITY_COLORS: Record<TaskPriority, string> = {
  alta:  '#ef4444',
  media: '#f59e0b',
  baja:  '#10b981',
};

/** Respuesta estándar del endpoint de login */
export interface AuthResponse {
  ok:    boolean;
  token: string;
  user:  any;
}

export interface LoginRequest {
  email:    string;
  password: string;
}
