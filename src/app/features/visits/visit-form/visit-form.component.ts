import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { Subject, takeUntil } from 'rxjs';

// Angular Material Modules
import { MatCardModule } from '@angular/material/card';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatSelectModule } from '@angular/material/select';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatNativeDateModule } from '@angular/material/core';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';

import { VisitService } from '../services/visit.service';
import {
  InspectionVisitDto,
  CreateInspectionVisitDto,
  UpdateInspectionVisitDto,
  EntityToInspectDto,
  InspectorDto,
  InspectionStatus
} from '../../../services/api-client.generated';

@Component({
  selector: 'app-visit-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatSelectModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatProgressSpinnerModule,
    MatSnackBarModule
  ],
  templateUrl: './visit-form.component.html',
  styleUrls: ['./visit-form.component.scss']
})
export class VisitFormComponent implements OnInit, OnDestroy {
  visitForm: FormGroup;
  isEditMode = false;
  visitId: number | null = null;
  loading = false;
  saving = false;
  
  entities: EntityToInspectDto[] = [];
  inspectors: InspectorDto[] = [];
  statusOptions = [
    { value: InspectionStatus._1, label: 'Scheduled' },
    { value: InspectionStatus._2, label: 'In Progress' },
    { value: InspectionStatus._3, label: 'Completed' },
    { value: InspectionStatus._4, label: 'Cancelled' }
  ];

  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private visitService: VisitService,
    private router: Router,
    private route: ActivatedRoute,
    private snackBar: MatSnackBar
  ) {
    this.visitForm = this.createForm();
  }

  ngOnInit(): void {
    // Check if inspector is trying to create a new visit (not allowed)
    if (!this.isEditMode && this.visitService.isCurrentUserInspector()) {
      this.snackBar.open('Inspectors cannot create new visits. Only administrators can schedule visits.', 'Close', {
        duration: 5000,
        panelClass: ['error-snackbar']
      });
      this.router.navigate(['/visits']);
      return;
    }

    this.checkEditMode();
    this.loadFormData();

    if (this.isEditMode && this.visitId) {
      this.loadVisit(this.visitId);
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private createForm(): FormGroup {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(9, 0, 0, 0); // Default to 9 AM
    const defaultDate = tomorrow.toISOString().slice(0, 16); // Format for datetime-local

    return this.fb.group({
      entityToInspectId: ['', [Validators.required]],
      inspectorId: ['', [Validators.required]],
      scheduledDate: [defaultDate, [Validators.required]],
      status: [InspectionStatus._1, [Validators.required]],
      notes: ['', [Validators.maxLength(500)]]
    });
  }

  private checkEditMode(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEditMode = true;
      this.visitId = parseInt(id, 10);
    }
  }

  private loadFormData(): void {
    this.visitService.getFormData()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (data) => {
          this.entities = data.entities.filter(entity => entity.isActive !== false);
          this.inspectors = data.inspectors.filter(inspector => inspector.isActive !== false);
        },
        error: (error) => {
          console.error('Error loading form data:', error);
          this.snackBar.open('Failed to load form data. Please refresh the page.', 'Close', {
            duration: 5000,
            panelClass: ['error-snackbar']
          });
        }
      });
  }

  private loadVisit(id: number): void {
    this.loading = true;

    this.visitService.getVisit(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (visit) => {
          // Check if inspector is trying to edit a visit that's not theirs
          if (!this.visitService.canUpdateVisit(visit)) {
            this.snackBar.open('You do not have permission to edit this visit.', 'Close', {
              duration: 5000,
              panelClass: ['error-snackbar']
            });
            this.router.navigate(['/visits']);
            return;
          }

          this.populateForm(visit);
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading visit:', error);
          this.loading = false;
          this.snackBar.open('Failed to load visit. Please try again.', 'Close', {
            duration: 5000,
            panelClass: ['error-snackbar']
          });
          this.router.navigate(['/visits']);
        }
      });
  }

  private populateForm(visit: InspectionVisitDto): void {
    // Format date for datetime-local input
    let formattedDate = '';
    if (visit.scheduledAt) {
      const date = new Date(visit.scheduledAt);
      formattedDate = date.toISOString().slice(0, 16); // Format: YYYY-MM-DDTHH:mm
    }

    this.visitForm.patchValue({
      entityToInspectId: visit.entityToInspectId || '',
      inspectorId: visit.inspectorId || '',
      scheduledDate: formattedDate,
      status: visit.status || InspectionStatus._1,
      notes: visit.notes || ''
    });
  }

  onSubmit(): void {
    if (this.visitForm.valid) {
      this.saving = true;
      
      if (this.isEditMode && this.visitId) {
        this.updateVisit();
      } else {
        this.createVisit();
      }
    } else {
      this.markFormGroupTouched();
    }
  }

  private createVisit(): void {
    const formValue = this.visitForm.value;
    const createDto = new CreateInspectionVisitDto({
      entityToInspectId: formValue.entityToInspectId,
      inspectorId: formValue.inspectorId,
      scheduledAt: new Date(formValue.scheduledDate),
      notes: formValue.notes || undefined
    });

    this.visitService.createVisit(createDto)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (visit) => {
          this.saving = false;
          this.snackBar.open('Visit scheduled successfully!', 'Close', {
            duration: 3000,
            panelClass: ['success-snackbar']
          });
          this.router.navigate(['/visits']);
        },
        error: (error) => {
          console.error('Error creating visit:', error);
          this.saving = false;
          this.snackBar.open('Failed to schedule visit. Please try again.', 'Close', {
            duration: 5000,
            panelClass: ['error-snackbar']
          });
        }
      });
  }

  private updateVisit(): void {
    if (!this.visitId) return;

    const formValue = this.visitForm.value;
    const updateDto = new UpdateInspectionVisitDto({
      entityToInspectId: formValue.entityToInspectId,
      inspectorId: formValue.inspectorId,
      scheduledAt: new Date(formValue.scheduledDate),
      status: formValue.status,
      notes: formValue.notes || undefined
    });

    this.visitService.updateVisit(this.visitId, updateDto)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (visit) => {
          this.saving = false;
          this.snackBar.open('Visit updated successfully!', 'Close', {
            duration: 3000,
            panelClass: ['success-snackbar']
          });
          this.router.navigate(['/visits']);
        },
        error: (error) => {
          console.error('Error updating visit:', error);
          this.saving = false;
          this.snackBar.open('Failed to update visit. Please try again.', 'Close', {
            duration: 5000,
            panelClass: ['error-snackbar']
          });
        }
      });
  }

  onCancel(): void {
    this.router.navigate(['/visits']);
  }

  private markFormGroupTouched(): void {
    Object.keys(this.visitForm.controls).forEach(key => {
      const control = this.visitForm.get(key);
      control?.markAsTouched();
    });
  }

  getFieldError(fieldName: string): string {
    const field = this.visitForm.get(fieldName);
    if (field?.errors && field.touched) {
      if (field.errors['required']) {
        return `${this.getFieldDisplayName(fieldName)} is required`;
      }
      if (field.errors['maxlength']) {
        return `${this.getFieldDisplayName(fieldName)} cannot exceed ${field.errors['maxlength'].requiredLength} characters`;
      }
    }
    return '';
  }

  hasFieldError(fieldName: string): boolean {
    const field = this.visitForm.get(fieldName);
    return !!(field?.errors && field.touched);
  }

  private getFieldDisplayName(fieldName: string): string {
    const displayNames: { [key: string]: string } = {
      entityToInspectId: 'Entity',
      inspectorId: 'Inspector',
      scheduledDate: 'Scheduled Date',
      status: 'Status',
      notes: 'Notes'
    };
    return displayNames[fieldName] || fieldName;
  }
}
