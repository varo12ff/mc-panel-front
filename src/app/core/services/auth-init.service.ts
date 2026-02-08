import { Injectable } from '@angular/core';
import { Auth } from './auth';
import { firstValueFrom } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class AuthInitService {
    constructor(private auth: Auth) { }

    async init(): Promise<void> {
        // Intentamos refrescar para recuperar sesión desde cookie HttpOnly.
        try {
            await firstValueFrom(this.auth.refresh());
        } catch {
            this.auth.clearSession();
        } finally {
            this.auth.setInitialized(true);
        }
    }
}
