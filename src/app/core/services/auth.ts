import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { tap } from 'rxjs/operators';
import { BehaviorSubject, Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class Auth {
  // TODO: .env
  private API = 'http://localhost:8000/api/auth';

  private initialized$ = new BehaviorSubject<boolean>(false);

  setInitialized(v: boolean) { this.initialized$.next(v); }
  isInitialized(): boolean { return this.initialized$.value; }
  initializedChanges() { return this.initialized$.asObservable(); }

  // Access token solo en memoria
  private accessToken$ = new BehaviorSubject<string | null>(null);

  constructor(private http: HttpClient) { }

  setAccessToken(token: string | null) {
    this.accessToken$.next(token);
  }

  getAccessToken(): string | null {
    return this.accessToken$.value;
  }

  // (opcional) observable por si lo necesitas en componentes
  accessTokenChanges(): Observable<string | null> {
    return this.accessToken$.asObservable();
  }

  login(payload: { email: string; password: string }) {
    // Opción B: el backend setea refresh cookie (HttpOnly).
    // Aquí solo esperamos "access" en el body.
    return this.http
      .post<{ access: string }>(`${this.API}/login`, payload, { withCredentials: true })
      .pipe(tap(res => this.setAccessToken(res.access)));
  }

  signup(payload: { email: string; password: string; username?: string }) {
    return this.http.post(`${this.API}/signup`, payload);
  }

  refresh() {
    // El refresh token va en cookie HttpOnly, por eso body puede ser {}
    return this.http
      .post<{ access: string }>(`${this.API}/token/refresh`, {}, { withCredentials: true })
      .pipe(tap(res => this.setAccessToken(res.access)));
  }

  logout() {
    // Ideal: el backend borra/blacklistea refresh cookie y/o invalida refresh
    return this.http
      .post(`${this.API}/logout`, {}, { withCredentials: true })
      .pipe(tap(() => this.setAccessToken(null)));
  }

  clearSession() {
    this.setAccessToken(null);
  }
}