import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatGridListModule } from '@angular/material/grid-list';
import { Subject, takeUntil, forkJoin } from 'rxjs';

import { AuthService } from '../../core/services/auth.service';
import { AuthUser } from '../../core/models/auth.models';
import { EntityService } from '../entities/services/entity.service';
import { InspectorService } from '../inspectors/services/inspector.service';
import { VisitService } from '../visits/services/visit.service';

interface DashboardStats {
  totalEntities: number;
  activeEntities: number;
  totalInspectors: number;
  activeInspectors: number;
  totalVisits: number;
  scheduledVisits: number;
  completedVisits: number;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatToolbarModule,
    MatProgressSpinnerModule,
    MatGridListModule
  ],
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss']
})
export class DashboardComponent implements OnInit, OnDestroy {
  user: AuthUser | null = null;
  loading = true;
  error: string | null = null;
  isAdmin = false;

  stats: DashboardStats = {
    totalEntities: 0,
    activeEntities: 0,
    totalInspectors: 0,
    activeInspectors: 0,
    totalVisits: 0,
    scheduledVisits: 0,
    completedVisits: 0
  };

  private destroy$ = new Subject<void>();

  constructor(
    private authService: AuthService,
    private entityService: EntityService,
    private inspectorService: InspectorService,
    private visitService: VisitService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadCurrentUser();
    this.loadDashboardData();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadCurrentUser(): void {
    this.authService.authState$
      .pipe(takeUntil(this.destroy$))
      .subscribe(authState => {
        this.user = authState.user;
        this.isAdmin = this.checkIsAdmin();
      });
  }

  private checkIsAdmin(): boolean {
    if (!this.user) return false;

    // Check if user role is admin (case-insensitive)
    const userRole = this.user.roleName ||  '';
    return userRole.toLowerCase() === 'administrator' || userRole.toLowerCase() === 'admin';
  }

  private loadDashboardData(): void {
    this.loading = true;
    this.error = null;

    forkJoin({
      entities: this.entityService.loadEntities(),
      inspectors: this.inspectorService.loadInspectors(),
      visits: this.visitService.loadVisits()
    }).pipe(takeUntil(this.destroy$))
    .subscribe({
      next: (data) => {
        this.calculateStats(data);
        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading dashboard data:', error);
        this.error = 'Failed to load dashboard data. Please try again.';
        this.loading = false;
      }
    });
  }

  private calculateStats(data: any): void {
    // Entity stats
    this.stats.totalEntities = data.entities.length;
    this.stats.activeEntities = data.entities.filter((e: any) => e.isActive !== false).length;

    // Inspector stats
    this.stats.totalInspectors = data.inspectors.length;
    this.stats.activeInspectors = data.inspectors.filter((i: any) => i.isActive !== false).length;

    // Visit stats
    this.stats.totalVisits = data.visits.length;
    this.stats.scheduledVisits = data.visits.filter((v: any) => v.status === 0).length; // VisitStatus.Scheduled
    this.stats.completedVisits = data.visits.filter((v: any) => v.status === 2).length; // VisitStatus.Completed
  }

  onNavigateToEntities(): void {
    this.router.navigate(['/entities']);
  }

  onNavigateToInspectors(): void {
    this.router.navigate(['/inspectors']);
  }

  onNavigateToVisits(): void {
    this.router.navigate(['/visits']);
  }

  onCreateEntity(): void {
    this.router.navigate(['/entities/create']);
  }

  onCreateInspector(): void {
    this.router.navigate(['/inspectors/create']);
  }

  onScheduleVisit(): void {
    this.router.navigate(['/visits/create']);
  }

  onRefresh(): void {
    this.loadDashboardData();
  }

  getGreeting(): string {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good morning';
    if (hour < 17) return 'Good afternoon';
    return 'Good evening';
  }

  logout(): void {
    this.authService.logout();
  }
}
