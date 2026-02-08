import { Component } from '@angular/core';
import { Auth } from '../../core/services/auth';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-login',
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  email = '';
  password = '';
  isSubmitting = false;
  errorMsg: string | null = null;

  constructor(private auth: Auth, private router: Router) {}

  submit() {
    this.errorMsg = null;
    this.isSubmitting = true;

    this.auth.login({ email: this.email, password: this.password }).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.router.navigate(['/home']); // o la ruta que uses
      },
      error: (err) => {
        this.isSubmitting = false;
        this.errorMsg = err?.error?.detail || 'Credenciales incorrectas.';
      },
    });
  }
}
