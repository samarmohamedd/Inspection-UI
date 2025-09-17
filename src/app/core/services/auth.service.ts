import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, throwError, of } from 'rxjs';
import { map, catchError, tap, finalize, switchMap } from 'rxjs/operators';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';

import { ApiClient, LoginDto, CreateUserDto } from '../../services/api-client.generated';
import { 
  AuthState, 
  AuthUser, 
  LoginRequest, 
  RegisterRequest, 
  Role, 
  AuthError,
  mapUserDtoToAuthUser 
} from '../models/auth.models';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly TOKEN_KEY = 'inspection_auth_token';
  private readonly USER_KEY = 'inspection_auth_user';
  private readonly REMEMBER_ME_KEY = 'inspection_remember_me';

  private authStateSubject = new BehaviorSubject<AuthState>({
    isAuthenticated: false,
    user: null,
    token: null,
    loading: false,
    error: null
  });

  public authState$ = this.authStateSubject.asObservable();

  constructor(
    private apiClient: ApiClient,
    private router: Router,
    private http: HttpClient
  ) {
    this.initializeAuthState();
  }

  private initializeAuthState(): void {
    const token = this.getStoredToken();
    const user = this.getStoredUser();
    
    if (token && user) {
      this.authStateSubject.next({
        isAuthenticated: true,
        user,
        token,
        loading: false,
        error: null
      });
    }
  }

  login(request: LoginRequest): Observable<AuthUser> {
    this.setLoading(true);
    this.clearError();

    const loginDto = new LoginDto({
      email: request.email,
      password: request.password
    });

    return this.apiClient.login(loginDto).pipe(
      map(response => {
        if (!response.token || !response.user) {
          throw new AuthError('Invalid login response', 'INVALID_RESPONSE');
        }

        const user = mapUserDtoToAuthUser(response.user);
        const token = response.token;

        // Store authentication data
        this.storeAuthData(token, user, request.rememberMe);

        // Update auth state
        this.authStateSubject.next({
          isAuthenticated: true,
          user,
          token,
          loading: false,
          error: null
        });

        return user;
      }),
      catchError(error => {
        const authError = this.handleAuthError(error);
        this.setError(authError.message);
        return throwError(() => authError);
      }),
      finalize(() => this.setLoading(false))
    );
  }

  register(request: RegisterRequest): Observable<AuthUser> {
    this.setLoading(true);
    this.clearError();

    if (request.password !== request.confirmPassword) {
      const error = new AuthError('Passwords do not match', 'PASSWORD_MISMATCH');
      this.setError(error.message);
      return throwError(() => error);
    }

    const createUserDto = new CreateUserDto({
      fullName: request.fullName,
      email: request.email,
      phone: request.phone,
      password: request.password,
      roleId: request.roleId
    });

    return this.apiClient.register(createUserDto).pipe(
      switchMap(response => {
        // After successful registration, automatically log in
        return this.login({
          email: request.email,
          password: request.password
        });
      }),
      catchError(error => {
        const authError = this.handleAuthError(error);
        this.setError(authError.message);
        return throwError(() => authError);
      }),
      finalize(() => this.setLoading(false))
    );
  }

  logout(): void {
    this.clearAuthData();
    this.authStateSubject.next({
      isAuthenticated: false,
      user: null,
      token: null,
      loading: false,
      error: null
    });
    this.router.navigate(['/login']);
  }

  getRoles(): Observable<Role[]> {
    return this.apiClient.roles().pipe(
      map(roles => {
        console.log('Raw roles from API:', roles);
        if (!Array.isArray(roles)) {
          console.warn('Roles response is not an array:', roles);
          return [];
        }
        return roles.map(role => {
          // Handle different possible role structures
          if (typeof role === 'string') {
            return { id: role, name: role };
          }
          return {
            id: role.id || role.Id || role.value || role,
            name: role.name || role.Name || role.displayName || role.text || role
          };
        });
      }),
      catchError(error => {
        console.error('Failed to fetch roles:', error);
        return of([]);
      })
    );
  }

  isAuthenticated(): boolean {
    return this.authStateSubject.value.isAuthenticated;
  }

  getCurrentUser(): AuthUser | null {
    return this.authStateSubject.value.user;
  }

  getToken(): string | null {
    return this.authStateSubject.value.token;
  }

  private storeAuthData(token: string, user: AuthUser, rememberMe?: boolean): void {
    const storage = rememberMe ? localStorage : sessionStorage;
    
    storage.setItem(this.TOKEN_KEY, token);
    storage.setItem(this.USER_KEY, JSON.stringify(user));
    
    if (rememberMe) {
      localStorage.setItem(this.REMEMBER_ME_KEY, 'true');
    }
  }

  private getStoredToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY) || sessionStorage.getItem(this.TOKEN_KEY);
  }

  private getStoredUser(): AuthUser | null {
    const userStr = localStorage.getItem(this.USER_KEY) || sessionStorage.getItem(this.USER_KEY);
    if (userStr) {
      try {
        return JSON.parse(userStr);
      } catch {
        return null;
      }
    }
    return null;
  }

  private clearAuthData(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.USER_KEY);
    localStorage.removeItem(this.REMEMBER_ME_KEY);
    sessionStorage.removeItem(this.TOKEN_KEY);
    sessionStorage.removeItem(this.USER_KEY);
  }

  private setLoading(loading: boolean): void {
    const currentState = this.authStateSubject.value;
    this.authStateSubject.next({ ...currentState, loading });
  }

  private setError(error: string): void {
    const currentState = this.authStateSubject.value;
    this.authStateSubject.next({ ...currentState, error, loading: false });
  }

  private clearError(): void {
    const currentState = this.authStateSubject.value;
    this.authStateSubject.next({ ...currentState, error: null });
  }

  private handleAuthError(error: any): AuthError {
    if (error.status === 401) {
      return new AuthError('Invalid email or password', 'INVALID_CREDENTIALS', 401);
    } else if (error.status === 400) {
      return new AuthError('Invalid request data', 'INVALID_REQUEST', 400);
    } else if (error.status === 409) {
      return new AuthError('Email already exists', 'EMAIL_EXISTS', 409);
    } else if (error.status === 0) {
      return new AuthError('Unable to connect to server', 'CONNECTION_ERROR', 0);
    } else {
      return new AuthError(
        error.message || 'An unexpected error occurred',
        'UNKNOWN_ERROR',
        error.status
      );
    }
  }
}
