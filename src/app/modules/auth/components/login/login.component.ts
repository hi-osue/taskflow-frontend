/**
 * ============================================================
 *  COMPONENTE: LoginComponent
 *  Ruta:    /login
 *  Función: Formulario de inicio de sesión.
 *
 *  Validaciones:
 *    - Email: requerido y formato válido
 *    - Password: requerido
 *
 *  Flujo post-login:
 *    admin   → /admin/dashboard
 *    gerente → /gerente/dashboard
 *    empleado→ /empleado/dashboard
 * ============================================================
 */
import { Component } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../../core/services/auth.service';

@Component({
  selector:    'app-login',
  standalone:  true,
  imports:     [CommonModule, ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrl:    './login.component.css'
})
export class LoginComponent {
  form:      FormGroup;
  submitted  = false;
  loading    = false;
  error      = '';
  showPwd    = false;

  demoUsers = [
    { label: 'Administrador', email: 'admin@taskadmin.com' },
    { label: 'Gerente',       email: 'gerente@taskadmin.com' },
    { label: 'Empleado',      email: 'empleado@taskadmin.com' },
  ];

  constructor(
    private fb:     FormBuilder,
    private auth:   AuthService,
    private router: Router
  ) {
    this.form = this.fb.group({
      email:    ['', [Validators.required, Validators.email]],
      password: ['', Validators.required],
    });
  }

  /** Rellena el formulario con credenciales de demo */
  fillDemo(demo: { email: string }): void {
    this.form.patchValue({ email: demo.email, password: 'Admin123!' });
  }

  /** Verifica si un campo es inválido para mostrar el error */
  isInvalid(field: string): boolean {
    const c = this.form.get(field);
    return !!(c?.invalid && (c.touched || this.submitted));
  }

  /** Envía el formulario de login */
  submit(): void {
    this.submitted = true;
    this.error     = '';

    // Detener si hay errores de validación en el formulario
    if (this.form.invalid) return;

    this.loading = true;
    const { email, password } = this.form.value;

    this.auth.login(email, password).subscribe({
      next: (res) => {
        this.loading = false;
        if (!res.ok) {
          this.error = 'Correo o contraseña incorrectos.';
          return;
        }

        // Redirigir según el rol del usuario autenticado
        const role = this.auth.getRole();
        if (role === 'admin')        this.router.navigate(['/admin/dashboard']);
        else if (role === 'gerente') this.router.navigate(['/gerente/dashboard']);
        else                         this.router.navigate(['/empleado/dashboard']);
      },
      error: () => {
        this.loading = false;
        this.error   = 'Correo o contraseña incorrectos.';
      },
    });
  }
}
