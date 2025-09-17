import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, ActivatedRoute } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';

// Angular Material Modules
import { MatCardModule } from '@angular/material/card';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';
import { MatChipsModule } from '@angular/material/chips';
import { MatDividerModule } from '@angular/material/divider';
import { MatListModule } from '@angular/material/list';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';

import { VisitService } from '../services/visit.service';
import { InspectionVisitDto, InspectionStatus, UpdateInspectionVisitDto } from '../../../services/api-client.generated';
import { CompleteVisitDialogComponent } from '../complete-visit-dialog/complete-visit-dialog.component';
import { ConfirmDeleteDialogComponent } from '../../../shared/components/confirm-delete-dialog/confirm-delete-dialog.component';

@Component({
  selector: 'app-visit-view',
  standalone: true,
  imports: [
    CommonModule,
    MatCardModule,
    MatButtonModule,
    MatIconModule,
    MatProgressSpinnerModule,
    MatSnackBarModule,
    MatChipsModule,
    MatDividerModule,
    MatListModule,
    MatDialogModule
  ],
  styleUrls: ['./visit-view.component.scss'],
  templateUrl: './visit-view.component.html'
})
export class VisitViewComponent implements OnInit, OnDestroy {
  visit: InspectionVisitDto | null = null;
  loading = false;
  error: string | null = null;
  visitId: number | null = null;
  isInspector = false;

  private destroy$ = new Subject<void>();

  constructor(
    private visitService: VisitService,
    private router: Router,
    private route: ActivatedRoute,
    private snackBar: MatSnackBar,
    private dialog: MatDialog
  ) {}

  ngOnInit(): void {
    this.isInspector = this.visitService.isCurrentUserInspector();

    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.visitId = parseInt(id, 10);
      this.loadVisit();
    } else {
      this.error = 'Invalid visit ID';
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  loadVisit(): void {
    if (!this.visitId) return;

    this.loading = true;
    this.error = null;

    this.visitService.getVisit(this.visitId)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (visit) => {
          this.visit = visit;
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading visit:', error);
          this.loading = false;
          this.error = 'Failed to load visit details. Please try again.';
        }
      });
  }

  onBack(): void {
    this.router.navigate(['/visits']);
  }

  onEdit(): void {
    if (this.visit?.id) {
      this.router.navigate(['/visits/edit', this.visit.id]);
    }
  }

  onComplete(): void {
    if (this.visit?.id) {
      // Navigate back to visits list where the complete functionality is available
      this.router.navigate(['/visits']);
      // Show a message to guide the user
      setTimeout(() => {
        this.snackBar.open('Use the complete button in the visits list to complete this visit.', 'Close', {
          duration: 5000,
          panelClass: ['info-snackbar']
        });
      }, 500);
    }
  }

  // Workflow Methods
  onStartVisit(): void {
    if (!this.visit?.id) return;

    this.updateVisitStatus(InspectionStatus._2, 'Visit started successfully!');
  }

  onCompleteVisit(): void {
    if (!this.visit?.id) return;

    const dialogRef = this.dialog.open(CompleteVisitDialogComponent, {
      width: '600px',
      data: { visit: this.visit }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.loadVisit(); // Reload to show updated data
        this.snackBar.open('Visit completed successfully!', 'Close', {
          duration: 3000,
          panelClass: ['success-snackbar']
        });
      }
    });
  }

  onCancelVisit(): void {
    if (!this.visit?.id) return;

    const dialogRef = this.dialog.open(ConfirmDeleteDialogComponent, {
      width: '400px',
      data: {
        title: 'Cancel Visit',
        message: 'Are you sure you want to cancel this visit? This action cannot be undone.',
        confirmText: 'Cancel Visit',
        cancelText: 'Keep Visit'
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.updateVisitStatus(InspectionStatus._4, 'Visit cancelled successfully!');
      }
    });
  }

  private updateVisitStatus(newStatus: InspectionStatus, successMessage: string): void {
    if (!this.visit?.id) return;

    this.loading = true;

    const updateDto = new UpdateInspectionVisitDto({
      entityToInspectId: this.visit.entityToInspectId,
      inspectorId: this.visit.inspectorId,
      scheduledAt: this.visit.scheduledAt,
      status: newStatus,
      notes: this.visit.notes
    });

    this.visitService.updateVisit(this.visit.id, updateDto)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.loading = false;
          this.loadVisit(); // Reload to show updated status
          this.snackBar.open(successMessage, 'Close', {
            duration: 3000,
            panelClass: ['success-snackbar']
          });
        },
        error: (error) => {
          console.error('Error updating visit status:', error);
          this.loading = false;
          this.snackBar.open('Failed to update visit status. Please try again.', 'Close', {
            duration: 5000,
            panelClass: ['error-snackbar']
          });
        }
      });
  }

  canUpdateVisit(): boolean {
    return this.visit ? this.visitService.canUpdateVisit(this.visit) : false;
  }

  canCompleteVisit(): boolean {
    return this.visit ? this.visitService.canCompleteVisit(this.visit) : false;
  }

  canManageWorkflow(): boolean {
    return this.isInspector && this.visit ? this.visitService.canUpdateVisit(this.visit) : false;
  }

  // Status helper methods for template
  getPlannedStatus(): InspectionStatus {
    return InspectionStatus._1;
  }

  getInProgressStatus(): InspectionStatus {
    return InspectionStatus._2;
  }

  getCompletedStatus(): InspectionStatus {
    return InspectionStatus._3;
  }

  getCancelledStatus(): InspectionStatus {
    return InspectionStatus._4;
  }

  getStatusLabel(status?: InspectionStatus): string {
    return this.visitService.getStatusLabel(status);
  }

  getStatusColor(status?: InspectionStatus): string {
    return this.visitService.getStatusColor(status);
  }

  getViolationSeverityLabel(severity?: any): string {
    return this.visitService.getViolationSeverityLabel(severity);
  }

  getViolationSeverityColor(severity?: any): string {
    const severityOptions = this.visitService.getViolationSeverityOptions();
    const option = severityOptions.find(opt => opt.value === severity);
    return option?.color || '';
  }

  getCategoryLabel(category?: any): string {
    // You can implement category label mapping here
    return category?.toString() || 'Unknown';
  }

  formatDate(date?: Date): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString();
  }

  formatDateTime(date?: Date): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString();
  }
}
