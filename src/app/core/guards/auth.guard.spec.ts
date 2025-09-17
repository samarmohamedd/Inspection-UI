import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { ActivatedRouteSnapshot, RouterStateSnapshot } from '@angular/router';
import { of } from 'rxjs';

import { AuthGuard, NoAuthGuard } from './auth.guard';
import { AuthService } from '../services/auth.service';
import { AuthState } from '../models/auth.models';

describe('AuthGuard', () => {
  let guard: AuthGuard;
  let mockAuthService: jasmine.SpyObj<AuthService>;
  let mockRouter: jasmine.SpyObj<Router>;
  let mockRoute: ActivatedRouteSnapshot;
  let mockState: RouterStateSnapshot;

  beforeEach(() => {
    const authServiceSpy = jasmine.createSpyObj('AuthService', [], {
      authState$: of({} as AuthState)
    });
    const routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    TestBed.configureTestingModule({
      providers: [
        AuthGuard,
        { provide: AuthService, useValue: authServiceSpy },
        { provide: Router, useValue: routerSpy }
      ]
    });

    guard = TestBed.inject(AuthGuard);
    mockAuthService = TestBed.inject(AuthService) as jasmine.SpyObj<AuthService>;
    mockRouter = TestBed.inject(Router) as jasmine.SpyObj<Router>;
    
    mockRoute = {} as ActivatedRouteSnapshot;
    mockState = { url: '/dashboard' } as RouterStateSnapshot;
  });

  it('should be created', () => {
    expect(guard).toBeTruthy();
  });

  it('should allow access when user is authenticated', (done) => {
    const authenticatedState: AuthState = {
      isAuthenticated: true,
      user: {
        id: '1',
        fullName: 'Test User',
        email: 'test@example.com',
        phone: '+1234567890',
        roleId: 'role1',
        roleName: 'Admin',
        isActive: true
      },
      token: 'mock-token',
      loading: false,
      error: null
    };

    Object.defineProperty(mockAuthService, 'authState$', {
      value: of(authenticatedState)
    });

    guard.canActivate(mockRoute, mockState).subscribe({
      next: (result) => {
        expect(result).toBe(true);
        expect(mockRouter.navigate).not.toHaveBeenCalled();
        done();
      }
    });
  });

  it('should redirect to login when user is not authenticated', (done) => {
    const unauthenticatedState: AuthState = {
      isAuthenticated: false,
      user: null,
      token: null,
      loading: false,
      error: null
    };

    Object.defineProperty(mockAuthService, 'authState$', {
      value: of(unauthenticatedState)
    });

    guard.canActivate(mockRoute, mockState).subscribe({
      next: (result) => {
        expect(result).toBe(false);
        expect(mockRouter.navigate).toHaveBeenCalledWith(['/login'], {
          queryParams: { returnUrl: '/dashboard' }
        });
        done();
      }
    });
  });

  it('should work with canActivateChild', (done) => {
    const authenticatedState: AuthState = {
      isAuthenticated: true,
      user: {
        id: '1',
        fullName: 'Test User',
        email: 'test@example.com',
        phone: '+1234567890',
        roleId: 'role1',
        roleName: 'Admin',
        isActive: true
      },
      token: 'mock-token',
      loading: false,
      error: null
    };

    Object.defineProperty(mockAuthService, 'authState$', {
      value: of(authenticatedState)
    });

    guard.canActivateChild(mockRoute, mockState).subscribe({
      next: (result) => {
        expect(result).toBe(true);
        done();
      }
    });
  });
});

describe('NoAuthGuard', () => {
  let guard: NoAuthGuard;
  let mockAuthService: jasmine.SpyObj<AuthService>;
  let mockRouter: jasmine.SpyObj<Router>;
  let mockRoute: ActivatedRouteSnapshot;
  let mockState: RouterStateSnapshot;

  beforeEach(() => {
    const authServiceSpy = jasmine.createSpyObj('AuthService', [], {
      authState$: of({} as AuthState)
    });
    const routerSpy = jasmine.createSpyObj('Router', ['navigate']);

    TestBed.configureTestingModule({
      providers: [
        NoAuthGuard,
        { provide: AuthService, useValue: authServiceSpy },
        { provide: Router, useValue: routerSpy }
      ]
    });

    guard = TestBed.inject(NoAuthGuard);
    mockAuthService = TestBed.inject(AuthService) as jasmine.SpyObj<AuthService>;
    mockRouter = TestBed.inject(Router) as jasmine.SpyObj<Router>;
    
    mockRoute = {} as ActivatedRouteSnapshot;
    mockState = { url: '/login' } as RouterStateSnapshot;
  });

  it('should be created', () => {
    expect(guard).toBeTruthy();
  });

  it('should allow access when user is not authenticated', (done) => {
    const unauthenticatedState: AuthState = {
      isAuthenticated: false,
      user: null,
      token: null,
      loading: false,
      error: null
    };

    Object.defineProperty(mockAuthService, 'authState$', {
      value: of(unauthenticatedState)
    });

    guard.canActivate(mockRoute, mockState).subscribe({
      next: (result) => {
        expect(result).toBe(true);
        expect(mockRouter.navigate).not.toHaveBeenCalled();
        done();
      }
    });
  });

  it('should redirect to dashboard when user is authenticated', (done) => {
    const authenticatedState: AuthState = {
      isAuthenticated: true,
      user: {
        id: '1',
        fullName: 'Test User',
        email: 'test@example.com',
        phone: '+1234567890',
        roleId: 'role1',
        roleName: 'Admin',
        isActive: true
      },
      token: 'mock-token',
      loading: false,
      error: null
    };

    Object.defineProperty(mockAuthService, 'authState$', {
      value: of(authenticatedState)
    });

    guard.canActivate(mockRoute, mockState).subscribe({
      next: (result) => {
        expect(result).toBe(false);
        expect(mockRouter.navigate).toHaveBeenCalledWith(['/dashboard']);
        done();
      }
    });
  });
});
