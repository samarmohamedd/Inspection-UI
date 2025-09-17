import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';

// Angular Material Modules
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatDividerModule } from '@angular/material/divider';

import { AuthService } from '../../../core/services/auth.service';

interface NavigationItem {
  label: string;
  icon: string;
  route: string;
  description?: string;
  adminOnly?: boolean;
}

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    MatSidenavModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    MatToolbarModule,
    MatDividerModule
  ],
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.scss']
})
export class SidebarComponent implements OnInit, OnDestroy {
  isAuthenticated = false;
  currentUser: any = null;

  private destroy$ = new Subject<void>();

  allNavigationItems: NavigationItem[] = [
    {
      label: 'Dashboard',
      icon: 'dashboard',
      route: '/dashboard',
      description: 'Overview and statistics',
      adminOnly: true
    },
    {
      label: 'Entities',
      icon: 'business',
      route: '/entities',
      description: 'Manage entities to inspect',
      adminOnly: true
    },
    // {
    //   label: 'Inspectors',
    //   icon: 'people',
    //   route: '/inspectors',
    //   description: 'Manage inspector accounts',
    //   adminOnly: true
    // },
    {
      label: 'Inspector Visits',
      icon: 'assignment',
      route: '/visits',
      description: 'Manage inspection visits'
    }
  ];

  navigationItems: NavigationItem[] = [];

  constructor(
    private authService: AuthService,
    private router: Router
  ) {}

  ngOnInit(): void {
    // Subscribe to authentication state
    this.authService.authState$
      .pipe(takeUntil(this.destroy$))
      .subscribe(authState => {
        this.isAuthenticated = authState.isAuthenticated;
        this.currentUser = authState.user;
        this.updateNavigationItems();
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private updateNavigationItems(): void {
    if (this.isAuthenticated && this.currentUser) {
      this.navigationItems = this.allNavigationItems.filter(item => {
        // If item is admin-only, check if user is admin
        if (item.adminOnly) {
          return this.isAdmin();
        }
        // Otherwise, show the item
        return true;
      });
    } else {
      this.navigationItems = [];
    }
  }

  private isAdmin(): boolean {
    if (!this.currentUser) return false;

    // Check if user role is admin (case-insensitive)
    const userRole = this.currentUser.roleName || this.currentUser.role?.name || '';
    return userRole.toLowerCase() === 'administrator' || userRole.toLowerCase() === 'admin';
  }

  onNavigate(route: string): void {
    this.router.navigate([route]);
  }

  onLogout(): void {
    this.authService.logout();
  }
}
