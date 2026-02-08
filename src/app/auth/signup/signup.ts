import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { Auth } from '../../core/services/auth';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-signup',
  standalone: true,
  imports: [FormsModule, RouterModule, CommonModule],
  templateUrl: './signup.html',
})
export class Signup {
  email = '';
  username = '';
  password = '';
  confirmPassword = '';

  isSubmitting = false;
  errorMsg: string | null = null;

  constructor(private auth: Auth, private router: Router) {}

  submit() {
    this.errorMsg = null;

    if (this.password !== this.confirmPassword) {
      this.errorMsg = 'Las contraseñas no coinciden.';
      return;
    }

    this.isSubmitting = true;

    // 1) Signup
    this.auth
      .signup({
        email: this.email,
        username: this.username,
        password: this.password,
      })
      .subscribe({
        next: () => {
          // 2) Auto-login para obtener refresh cookie + access
          this.auth
            .login({ email: this.email, password: this.password })
            .subscribe({
              next: () => {
                this.isSubmitting = false;
                this.router.navigate(['/home']); // si aún no tienes dashboard, pon /login
              },
              error: (err) => {
                this.isSubmitting = false;
                this.errorMsg =
                  err?.error?.detail ||
                  'Registro OK, pero falló el login automático. Prueba a entrar manualmente.';
                this.router.navigate(['/login']);
              },
            });
        },
        error: (err) => {
          this.isSubmitting = false;

          // DRF suele devolver errores en formato {field: ["msg"]} o {detail: "..."}
          const e = err?.error;

          if (e?.email?.[0]) this.errorMsg = e.email[0];
          else if (e?.password?.[0]) this.errorMsg = e.password[0];
          else if (e?.detail) this.errorMsg = e.detail;
          else this.errorMsg = 'No se pudo crear la cuenta. Revisa los datos.';
        },
      });
  }
}
