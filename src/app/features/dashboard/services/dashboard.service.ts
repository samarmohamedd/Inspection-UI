import { Injectable } from '@angular/core';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { 
  ApiClient, 
  DashboardDto,
  VisitCountsByStatus,
  RecentVisitDto
} from '../../../services/api-client.generated';

@Injectable({
  providedIn: 'root'
})
export class DashboardService {
  constructor(private apiClient: ApiClient) {}

  /**
   * Get dashboard data from the dedicated dashboard API endpoint
   * @returns Observable<DashboardDto> containing all dashboard statistics
   */
  getDashboardData(): Observable<DashboardDto> {
    return this.apiClient.dashboard().pipe(
      catchError(error => {
        console.error('Failed to load dashboard data:', error);
        return throwError(() => error);
      })
    );
  }

  /**
   * Helper method to get visit status counts
   * @param visitCounts VisitCountsByStatus object
   * @returns formatted visit counts
   */
  getVisitStatusCounts(visitCounts?: VisitCountsByStatus): {
    scheduled: number;
    inProgress: number;
    completed: number;
    cancelled: number;
    total: number;
  } {
    if (!visitCounts) {
      return {
        scheduled: 0,
        inProgress: 0,
        completed: 0,
        cancelled: 0,
        total: 0
      };
    }

    const scheduled = visitCounts.planned || 0;
    const inProgress = visitCounts.inProgress || 0;
    const completed = visitCounts.completed || 0;
    const cancelled = visitCounts.cancelled || 0;

    return {
      scheduled,
      inProgress,
      completed,
      cancelled,
      total: scheduled + inProgress + completed + cancelled
    };
  }

  /**
   * Helper method to format recent visits for display
   * @param recentVisits Array of RecentVisitDto
   * @returns formatted recent visits
   */
  formatRecentVisits(recentVisits?: RecentVisitDto[]): RecentVisitDto[] {
    return recentVisits || [];
  }

  /**
   * Helper method to calculate completion rate
   * @param visitCounts VisitCountsByStatus object
   * @returns completion rate as percentage
   */
  getCompletionRate(visitCounts?: VisitCountsByStatus): number {
    if (!visitCounts) return 0;

    const counts = this.getVisitStatusCounts(visitCounts);
    if (counts.total === 0) return 0;

    return Math.round((counts.completed / counts.total) * 100);
  }

  /**
   * Helper method to get average score display
   * @param averageScore Average score from dashboard data
   * @returns formatted average score
   */
  getFormattedAverageScore(averageScore?: number): string {
    if (averageScore === undefined || averageScore === null) {
      return 'N/A';
    }
    return averageScore.toFixed(1);
  }
}
