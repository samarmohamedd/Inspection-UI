import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { Observable, map } from 'rxjs';
import { MatSnackBar } from '@angular/material/snack-bar';

import { AuthService } from '../services/auth.service';

@Injectable({
  providedIn: 'root'
})
export class AdminGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private router: Router,
    private snackBar: MatSnackBar
  ) {}

  canActivate(): Observable<boolean> {
    return this.authService.authState$.pipe(
      map(authState => {
        if (!authState.isAuthenticated || !authState.user) {
          // If not authenticated, redirect to login
          this.router.navigate(['/login']);
          return false;
        }

        // Check if user is admin
        const userRole = authState.user.roleName || '';
        const isAdmin = userRole.toLowerCase() === 'administrator' || userRole.toLowerCase() === 'admin';

        if (!isAdmin) {
          // If not admin, show error message and redirect to dashboard
          this.snackBar.open(
            'Access denied. Administrator privileges required.',
            'Close',
            {
              duration: 5000,
              panelClass: ['error-snackbar']
            }
          );
          this.router.navigate(['/dashboard']);
          return false;
        }

        return true;
      })
    );
  }
}
