import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, BehaviorSubject, throwError } from 'rxjs';
import { catchError, filter, switchMap, take } from 'rxjs/operators';
import { finalize } from 'rxjs/operators';
import { Auth } from '../services/auth';

// Estado compartido del interceptor (a nivel de módulo)
let isRefreshing = false;
const refreshTokenSubject = new BehaviorSubject<string | null>(null);

function isAuthEndpoint(url: string): boolean {
  // Evita bucles: si falla login/refresh/logout no intentamos refresh otra vez
  return (
    url.includes('/api/auth/login') ||
    url.includes('/api/auth/signup') ||
    url.includes('/api/auth/token/refresh') ||
    url.includes('/api/auth/logout')
  );
}

function addAuthHeader(req: any, token: string) {
  return req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(Auth);
  const router = inject(Router);

  const token = auth.getAccessToken();
  const authReq = token ? addAuthHeader(req, token) : req;

  return next(authReq).pipe(
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse)) {
        return throwError(() => error);
      }

      // Si no es 401, no hacemos nada especial
      if (error.status !== 401) {
        return throwError(() => error);
      }

      // Si el 401 viene de endpoints de auth, no intentamos refresh
      if (isAuthEndpoint(req.url)) {
        // Aquí normalmente significa: refresh caducado/invalidado -> fuera sesión
        auth.clearSession();
        router.navigate(['/login']);
        return throwError(() => error);
      }

      // Si ya estamos refrescando, esperamos al nuevo token y reintentamos
      if (isRefreshing) {
        return refreshTokenSubject.pipe(
          filter((t): t is string => t !== null),
          take(1),
          switchMap((newToken) => next(addAuthHeader(req, newToken)))
        );
      }

      // Iniciamos refresh
      isRefreshing = true;
      refreshTokenSubject.next(null);

      return auth.refresh().pipe(
        switchMap(() => {
          const newToken = auth.getAccessToken();
          if (!newToken) throw new Error('Refresh succeeded but no access token was set.');

          refreshTokenSubject.next(newToken);
          return next(addAuthHeader(req, newToken));
        }),
        catchError((refreshErr) => {
          auth.clearSession();
          router.navigate(['/login']);
          return throwError(() => refreshErr);
        }),
        finalize(() => {
          isRefreshing = false;
        })
      );
    })
  );
};
