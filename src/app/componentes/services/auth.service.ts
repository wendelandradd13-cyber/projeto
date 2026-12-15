
import { Injectable, Inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { BehaviorSubject, Observable } from 'rxjs';

export interface User {
  username: string;
  token: string;
  role: 'admin' | 'user';
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {

  private isBrowser: boolean;

  private currentUserSubject = new BehaviorSubject<User | null>(null);

  public currentUser$: Observable<User | null> =
    this.currentUserSubject.asObservable();

  constructor(@Inject(PLATFORM_ID) platformId: Object) {

    this.isBrowser = isPlatformBrowser(platformId);

    if (this.isBrowser) {
      const savedUser = localStorage.getItem('app_user');

      if (savedUser) {
        try {
          this.currentUserSubject.next(JSON.parse(savedUser));
        } catch (error) {
          console.error('Erro ao recuperar usuário:', error);
          localStorage.removeItem('app_user');
        }
      }
    }
  }

  login(username: string, password: string): boolean {

    if (username === 'admin' && password === '123456') {

      const mockUser: User = {
        username: username,
        token: 'token-jwt-ficticio-12345',
        role: 'admin'
      };

      if (this.isBrowser) {
        localStorage.setItem('app_user', JSON.stringify(mockUser));
      }

      this.currentUserSubject.next(mockUser);

      return true;
    }

    this.logout();

    return false;
  }

  logout(): void {

    if (this.isBrowser) {
      localStorage.removeItem('app_user');
    }

    this.currentUserSubject.next(null);
  }

  public get isAuthenticated(): boolean {
    return this.currentUserSubject.value !== null;
  }

  public get isAdmin(): boolean {
    const user = this.currentUserSubject.value;

    return user !== null && user.role === 'admin';
  }
}
