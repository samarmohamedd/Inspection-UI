import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatGridListModule } from '@angular/material/grid-list';
import { Subject, takeUntil } from 'rxjs';

import { AuthService } from '../../core/services/auth.service';
import { AuthUser } from '../../core/models/auth.models';
import { DashboardService } from './services/dashboard.service';
import { DashboardDto, VisitCountsByStatus, RecentVisitDto } from '../../services/api-client.generated';

interface DashboardStats {
  totalEntitiesInspected: number;
  totalActiveInspectors: number;
  totalVisitsThisMonth: number;
  averageScoreThisMonth: number;
  visitCounts: {
    scheduled: number;
    inProgress: number;
    completed: number;
    cancelled: number;
    total: number;
  };
  recentVisits: RecentVisitDto[];
  completionRate: number;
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
    totalEntitiesInspected: 0,
    totalActiveInspectors: 0,
    totalVisitsThisMonth: 0,
    averageScoreThisMonth: 0,
    visitCounts: {
      scheduled: 0,
      inProgress: 0,
      completed: 0,
      cancelled: 0,
      total: 0
    },
    recentVisits: [],
    completionRate: 0
  };

  private destroy$ = new Subject<void>();

  constructor(
    private authService: AuthService,
    private dashboardService: DashboardService,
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

    this.dashboardService.getDashboardData()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (dashboardData) => {
          this.processStats(dashboardData);
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading dashboard data:', error);
          this.error = 'Failed to load dashboard data. Please try again.';
          this.loading = false;
        }
      });
  }

  private processStats(dashboardData: DashboardDto): void {
    // Extract data from dashboard API response
    this.stats.totalEntitiesInspected = dashboardData.totalEntitiesInspected || 0;
    this.stats.totalActiveInspectors = dashboardData.totalActiveInspectors || 0;
    this.stats.totalVisitsThisMonth = dashboardData.totalVisitsThisMonth || 0;
    this.stats.averageScoreThisMonth = dashboardData.averageScoreThisMonth || 0;

    // Process visit counts
    this.stats.visitCounts = this.dashboardService.getVisitStatusCounts(dashboardData.visitCountsByStatus);

    // Process recent visits
    this.stats.recentVisits = this.dashboardService.formatRecentVisits(dashboardData.recentVisits);

    // Calculate completion rate
    this.stats.completionRate = this.dashboardService.getCompletionRate(dashboardData.visitCountsByStatus);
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

  getFormattedAverageScore(): string {
    return this.dashboardService.getFormattedAverageScore(this.stats.averageScoreThisMonth);
  }

  getVisitStatusLabel(status?: number): string {
    switch (status) {
      case 1: return 'Planned';
      case 2: return 'In Progress';
      case 3: return 'Completed';
      case 4: return 'Cancelled';
      default: return 'Unknown';
    }
  }
}
