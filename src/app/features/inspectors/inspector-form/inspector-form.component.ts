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
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';

import { InspectorService } from '../services/inspector.service';
import { 
  InspectorDto, 
  CreateInspectorDto, 
  UpdateInspectorDto 
} from '../../../services/api-client.generated';

@Component({
  selector: 'app-inspector-form',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatCardModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatCheckboxModule,
    MatProgressSpinnerModule,
    MatSnackBarModule
  ],
  templateUrl: './inspector-form.component.html',
  styleUrls: ['./inspector-form.component.scss']
})
export class InspectorFormComponent implements OnInit, OnDestroy {
  inspectorForm: FormGroup;
  isEditMode = false;
  inspectorId: number | null = null;
  loading = false;
  saving = false;

  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private inspectorService: InspectorService,
    private router: Router,
    private route: ActivatedRoute,
    private snackBar: MatSnackBar
  ) {
    this.inspectorForm = this.createForm();
  }

  ngOnInit(): void {
    this.checkEditMode();
    if (this.isEditMode && this.inspectorId) {
      this.loadInspector(this.inspectorId);
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private createForm(): FormGroup {
    return this.fb.group({
      fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(100)]],
      phone: ['', [Validators.maxLength(20)]],
      isActive: [true]
    });
  }

  private checkEditMode(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEditMode = true;
      this.inspectorId = parseInt(id, 10);
    }
  }

  private loadInspector(id: number): void {
    this.loading = true;
    
    this.inspectorService.getInspector(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (inspector) => {
          this.populateForm(inspector);
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading inspector:', error);
          this.loading = false;
          this.snackBar.open('Failed to load inspector. Please try again.', 'Close', {
            duration: 5000,
            panelClass: ['error-snackbar']
          });
          this.router.navigate(['/inspectors']);
        }
      });
  }

  private populateForm(inspector: InspectorDto): void {
    this.inspectorForm.patchValue({
      fullName: inspector.fullName || '',
      email: inspector.email || '',
      phone: inspector.phone || '',
      isActive: inspector.isActive !== false // Default to true if undefined
    });
  }

  onSubmit(): void {
    if (this.inspectorForm.valid) {
      this.saving = true;
      
      if (this.isEditMode && this.inspectorId) {
        this.updateInspector();
      } else {
        this.createInspector();
      }
    } else {
      this.markFormGroupTouched();
    }
  }

  private createInspector(): void {
    const formValue = this.inspectorForm.value;
    const createDto = new CreateInspectorDto({
      fullName: formValue.fullName,
      email: formValue.email,
      phone: formValue.phone || undefined
    });

    this.inspectorService.createInspector(createDto)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.saving = false;
          this.snackBar.open('Inspector created successfully!', 'Close', {
            duration: 3000,
            panelClass: ['success-snackbar']
          });
          this.router.navigate(['/inspectors']);
        },
        error: (error) => {
          console.error('Error creating inspector:', error);
          this.saving = false;
          this.snackBar.open('Failed to create inspector. Please try again.', 'Close', {
            duration: 5000,
            panelClass: ['error-snackbar']
          });
        }
      });
  }

  private updateInspector(): void {
    if (!this.inspectorId) return;

    const formValue = this.inspectorForm.value;
    const updateDto = new UpdateInspectorDto({
      fullName: formValue.fullName,
      email: formValue.email,
      phone: formValue.phone || undefined,
      isActive: formValue.isActive
    });

    this.inspectorService.updateInspector(this.inspectorId, updateDto)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (inspector) => {
          this.saving = false;
          this.snackBar.open('Inspector updated successfully!', 'Close', {
            duration: 3000,
            panelClass: ['success-snackbar']
          });
          this.router.navigate(['/inspectors']);
        },
        error: (error) => {
          console.error('Error updating inspector:', error);
          this.saving = false;
          this.snackBar.open('Failed to update inspector. Please try again.', 'Close', {
            duration: 5000,
            panelClass: ['error-snackbar']
          });
        }
      });
  }

  onCancel(): void {
    this.router.navigate(['/inspectors']);
  }

  private markFormGroupTouched(): void {
    Object.keys(this.inspectorForm.controls).forEach(key => {
      const control = this.inspectorForm.get(key);
      control?.markAsTouched();
    });
  }

  getFieldError(fieldName: string): string {
    const field = this.inspectorForm.get(fieldName);
    if (field?.errors && field.touched) {
      if (field.errors['required']) {
        return `${this.getFieldDisplayName(fieldName)} is required`;
      }
      if (field.errors['email']) {
        return 'Please enter a valid email address';
      }
      if (field.errors['minlength']) {
        return `${this.getFieldDisplayName(fieldName)} must be at least ${field.errors['minlength'].requiredLength} characters`;
      }
      if (field.errors['maxlength']) {
        return `${this.getFieldDisplayName(fieldName)} cannot exceed ${field.errors['maxlength'].requiredLength} characters`;
      }
    }
    return '';
  }

  hasFieldError(fieldName: string): boolean {
    const field = this.inspectorForm.get(fieldName);
    return !!(field?.errors && field.touched);
  }

  private getFieldDisplayName(fieldName: string): string {
    const displayNames: { [key: string]: string } = {
      fullName: 'Full Name',
      email: 'Email',
      phone: 'Phone'
    };
    return displayNames[fieldName] || fieldName;
  }
}
