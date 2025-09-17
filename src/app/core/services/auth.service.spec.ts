import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { of, throwError } from 'rxjs';

import { AuthService } from './auth.service';
import { ApiClient } from '../../services/api-client.generated';
import { AuthError, LoginRequest, RegisterRequest } from '../models/auth.models';

describe('AuthService', () => {
  let service: AuthService;
  let mockApiClient: jasmine.SpyObj<ApiClient>;
  let mockRouter: jasmine.SpyObj<Router>;
  let mockHttpClient: jasmine.SpyObj<HttpClient>;

  const mockUser = {
    id: '1',
    fullName: 'Test User',
    email: 'test@example.com',
    phone: '+1234567890',
    roleId: 'role1',
    roleName: 'Admin',
    isActive: true
  };

  const mockLoginResponse = {
    token: 'mock-jwt-token',
    user: mockUser
  };

  beforeEach(() => {
    const apiClientSpy = jasmine.createSpyObj('ApiClient', ['login', 'register', 'roles']);
    const routerSpy = jasmine.createSpyObj('Router', ['navigate']);
    const httpClientSpy = jasmine.createSpyObj('HttpClient', ['get', 'post']);

    TestBed.configureTestingModule({
      providers: [
        AuthService,
        { provide: ApiClient, useValue: apiClientSpy },
        { provide: Router, useValue: routerSpy },
        { provide: HttpClient, useValue: httpClientSpy }
      ]
    });

    service = TestBed.inject(AuthService);
    mockApiClient = TestBed.inject(ApiClient) as jasmine.SpyObj<ApiClient>;
    mockRouter = TestBed.inject(Router) as jasmine.SpyObj<Router>;
    mockHttpClient = TestBed.inject(HttpClient) as jasmine.SpyObj<HttpClient>;
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('login', () => {
    it('should login successfully and update auth state', (done) => {
      const loginRequest: LoginRequest = {
        email: 'test@example.com',
        password: 'password123'
      };

      mockApiClient.login.and.returnValue(of(mockLoginResponse));

      service.login(loginRequest).subscribe({
        next: (user) => {
          expect(user).toEqual(mockUser);
          expect(service.isAuthenticated()).toBe(true);
          expect(service.getCurrentUser()).toEqual(mockUser);
          expect(service.getToken()).toBe('mock-jwt-token');
          done();
        }
      });
    });

    it('should handle login failure', (done) => {
      const loginRequest: LoginRequest = {
        email: 'test@example.com',
        password: 'wrongpassword'
      };

      const errorResponse = { status: 401, message: 'Unauthorized' };
      mockApiClient.login.and.returnValue(throwError(() => errorResponse));

      service.login(loginRequest).subscribe({
        error: (error) => {
          expect(error).toBeInstanceOf(AuthError);
          expect(error.message).toBe('Invalid email or password');
          expect(service.isAuthenticated()).toBe(false);
          done();
        }
      });
    });

    it('should store auth data with remember me', (done) => {
      const loginRequest: LoginRequest = {
        email: 'test@example.com',
        password: 'password123',
        rememberMe: true
      };

      mockApiClient.login.and.returnValue(of(mockLoginResponse));
      spyOn(localStorage, 'setItem');

      service.login(loginRequest).subscribe({
        next: () => {
          expect(localStorage.setItem).toHaveBeenCalledWith('inspection_auth_token', 'mock-jwt-token');
          expect(localStorage.setItem).toHaveBeenCalledWith('inspection_auth_user', JSON.stringify(mockUser));
          expect(localStorage.setItem).toHaveBeenCalledWith('inspection_remember_me', 'true');
          done();
        }
      });
    });
  });

  describe('register', () => {
    it('should register successfully and auto-login', (done) => {
      const registerRequest: RegisterRequest = {
        fullName: 'Test User',
        email: 'test@example.com',
        phone: '+1234567890',
        password: 'password123',
        confirmPassword: 'password123',
        roleId: 'role1'
      };

      mockApiClient.register.and.returnValue(of(mockUser));
      mockApiClient.login.and.returnValue(of(mockLoginResponse));

      service.register(registerRequest).subscribe({
        next: (user) => {
          expect(user).toEqual(mockUser);
          expect(service.isAuthenticated()).toBe(true);
          done();
        }
      });
    });

    it('should handle password mismatch', (done) => {
      const registerRequest: RegisterRequest = {
        fullName: 'Test User',
        email: 'test@example.com',
        phone: '+1234567890',
        password: 'password123',
        confirmPassword: 'differentpassword',
        roleId: 'role1'
      };

      service.register(registerRequest).subscribe({
        error: (error) => {
          expect(error).toBeInstanceOf(AuthError);
          expect(error.message).toBe('Passwords do not match');
          done();
        }
      });
    });
  });

  describe('logout', () => {
    it('should logout and clear auth state', () => {
      // Set up authenticated state
      spyOn(localStorage, 'removeItem');
      spyOn(sessionStorage, 'removeItem');

      service.logout();

      expect(service.isAuthenticated()).toBe(false);
      expect(service.getCurrentUser()).toBeNull();
      expect(service.getToken()).toBeNull();
      expect(mockRouter.navigate).toHaveBeenCalledWith(['/login']);
      expect(localStorage.removeItem).toHaveBeenCalledWith('inspection_auth_token');
      expect(localStorage.removeItem).toHaveBeenCalledWith('inspection_auth_user');
      expect(localStorage.removeItem).toHaveBeenCalledWith('inspection_remember_me');
    });
  });

  describe('getRoles', () => {
    it('should fetch roles successfully', (done) => {
      const mockRoles = [
        { id: 'role1', name: 'Admin' },
        { id: 'role2', name: 'Inspector' }
      ];

      mockApiClient.roles.and.returnValue(of(mockRoles));

      service.getRoles().subscribe({
        next: (roles) => {
          expect(roles).toEqual(mockRoles);
          done();
        }
      });
    });

    it('should handle roles fetch failure', (done) => {
      mockApiClient.roles.and.returnValue(throwError(() => new Error('Network error')));

      service.getRoles().subscribe({
        next: (roles) => {
          expect(roles).toEqual([]);
          done();
        }
      });
    });
  });
});
