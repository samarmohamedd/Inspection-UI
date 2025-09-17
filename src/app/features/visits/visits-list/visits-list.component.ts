import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { debounceTime, distinctUntilChanged } from 'rxjs/operators';

// Angular Material Modules
import { MatTableModule } from '@angular/material/table';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatCardModule } from '@angular/material/card';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatChipsModule } from '@angular/material/chips';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatDialogModule, MatDialog } from '@angular/material/dialog';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';

import { VisitService, VisitListState } from '../services/visit.service';
import { InspectionVisitDto, InspectionStatus } from '../../../services/api-client.generated';
import { ConfirmDeleteDialogComponent } from '../../../shared/components/confirm-delete-dialog/confirm-delete-dialog.component';
import { CompleteVisitDialogComponent } from '../complete-visit-dialog/complete-visit-dialog.component';

@Component({
  selector: 'app-visits-list',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatTableModule,
    MatButtonModule,
    MatIconModule,
    MatInputModule,
    MatFormFieldModule,
    MatCardModule,
    MatProgressSpinnerModule,
    MatChipsModule,
    MatTooltipModule,
    MatDialogModule,
    MatSnackBarModule
  ],
  templateUrl: './visits-list.component.html',
  styleUrls: ['./visits-list.component.scss']
})
export class VisitsListComponent implements OnInit, OnDestroy {
  displayedColumns: string[] = ['entity', 'inspector', 'scheduledDate', 'status', 'score', 'completedAt', 'actions'];

  visits: InspectionVisitDto[] = [];
  filteredVisits: InspectionVisitDto[] = [];
  loading = false;
  error: string | null = null;
  isInspector = false;

  searchControl = new FormControl('');

  private destroy$ = new Subject<void>();

  constructor(
    private visitService: VisitService,
    private router: Router,
    private dialog: MatDialog,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.isInspector = this.visitService.isCurrentUserInspector();
    this.loadVisits();
    this.setupSearch();
    this.subscribeToVisitState();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadVisits(): void {
    this.visitService.loadVisitsForCurrentUser()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (visits) => {
          // State is managed by the service
        },
        error: (error) => {
          console.error('Error loading visits:', error);
        }
      });
  }

  private subscribeToVisitState(): void {
    this.visitService.visitsState$
      .pipe(takeUntil(this.destroy$))
      .subscribe((state: VisitListState) => {
        this.visits = state.visits;
        this.loading = state.loading;
        this.error = state.error;
        this.applyFilter();
      });
  }

  private setupSearch(): void {
    this.searchControl.valueChanges
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        takeUntil(this.destroy$)
      )
      .subscribe(() => {
        this.applyFilter();
      });
  }

  private applyFilter(): void {
    const filterValue = this.searchControl.value?.toLowerCase() || '';
    
    if (!filterValue) {
      this.filteredVisits = [...this.visits];
    } else {
      this.filteredVisits = this.visits.filter(visit =>
        visit.entityToInspect?.name?.toLowerCase().includes(filterValue) ||
        visit.inspector?.fullName?.toLowerCase().includes(filterValue) ||
        this.getStatusLabel(visit.status).toLowerCase().includes(filterValue) ||
        visit.notes?.toLowerCase().includes(filterValue)
      );
    }
  }

  getStatusLabel(status?: InspectionStatus): string {
    return this.visitService.getStatusLabel(status);
  }

  getStatusColor(status?: InspectionStatus): string {
    return this.visitService.getStatusColor(status);
  }

  onCreateVisit(): void {
    this.router.navigate(['/visits/create']);
  }

  onEditVisit(visit: InspectionVisitDto): void {
    if (visit.id && this.canUpdateVisit(visit)) {
      this.router.navigate(['/visits/edit', visit.id]);
    }
  }

  onViewVisit(visit: InspectionVisitDto): void {
    if (visit.id) {
      this.router.navigate(['/visits/view', visit.id]);
    }
  }

  onCompleteVisit(visit: InspectionVisitDto): void {
    if (!visit.id || !this.canCompleteVisit(visit)) return;

    const visitDescription = `${visit.entityToInspect?.name || 'Unknown Entity'}`;

    const dialogRef = this.dialog.open(CompleteVisitDialogComponent, {
      width: '600px',
      data: {
        visit: visit,
        title: 'Complete Visit',
        message: `Complete the inspection visit for "${visitDescription}"`
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result && visit.id) {
        this.completeVisit(visit.id, result);
      }
    });
  }

  onDeleteVisit(visit: InspectionVisitDto): void {
    if (!visit.id) return;

    const visitDescription = `${visit.entityToInspect?.name || 'Unknown Entity'} - ${visit.inspector?.fullName || 'Unknown Inspector'}`;
    
    const dialogRef = this.dialog.open(ConfirmDeleteDialogComponent, {
      width: '400px',
      data: { 
        title: 'Delete Visit',
        message: `Are you sure you want to delete the visit for "${visitDescription}"? This action cannot be undone.`,
        confirmText: 'Delete',
        cancelText: 'Cancel'
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result && visit.id) {
        this.deleteVisit(visit.id, visitDescription);
      }
    });
  }

  private deleteVisit(id: number, description: string): void {
    this.visitService.deleteVisit(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.snackBar.open(`Visit "${description}" deleted successfully`, 'Close', {
            duration: 3000,
            panelClass: ['success-snackbar']
          });
        },
        error: (error) => {
          console.error('Error deleting visit:', error);
          this.snackBar.open('Failed to delete visit. Please try again.', 'Close', {
            duration: 5000,
            panelClass: ['error-snackbar']
          });
        }
      });
  }

  onRefresh(): void {
    this.loadVisits();
  }

  formatDate(date?: Date): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString();
  }

  formatDateTime(date?: Date): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString();
  }

  getEntityName(visit: InspectionVisitDto): string {
    return visit.entityToInspect?.name || 'Unknown Entity';
  }

  getInspectorName(visit: InspectionVisitDto): string {
    return visit.inspector?.fullName || 'Unknown Inspector';
  }

  private completeVisit(visitId: number, completeData: any): void {
    this.visitService.completeVisit(visitId, completeData)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.snackBar.open('Visit completed successfully!', 'Close', {
            duration: 3000,
            panelClass: ['success-snackbar']
          });
        },
        error: (error) => {
          console.error('Error completing visit:', error);
          this.snackBar.open('Failed to complete visit. Please try again.', 'Close', {
            duration: 5000,
            panelClass: ['error-snackbar']
          });
        }
      });
  }

  canCompleteVisit(visit: InspectionVisitDto): boolean {
    return this.visitService.canCompleteVisit(visit);
  }

  canUpdateVisit(visit: InspectionVisitDto): boolean {
    return this.visitService.canUpdateVisit(visit);
  }

  canDeleteVisit(visit: InspectionVisitDto): boolean {
    // Only non-inspectors (admins) can delete visits
    // Also check that the visit is not completed to prevent data integrity issues
    return !this.isInspector && visit.status !== InspectionStatus._3;
  }
}
