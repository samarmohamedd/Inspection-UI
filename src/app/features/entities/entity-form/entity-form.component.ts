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
import { MatCheckboxModule } from '@angular/material/checkbox';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';

import { EntityService } from '../services/entity.service';
import { 
  EntityToInspectDto, 
  CreateEntityToInspectDto, 
  UpdateEntityToInspectDto, 
  EntityCategory 
} from '../../../services/api-client.generated';

@Component({
  selector: 'app-entity-form',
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
    MatCheckboxModule,
    MatProgressSpinnerModule,
    MatSnackBarModule
  ],
  templateUrl: './entity-form.component.html',
  styleUrls: ['./entity-form.component.scss']
})
export class EntityFormComponent implements OnInit, OnDestroy {
  entityForm: FormGroup;
  isEditMode = false;
  entityId: number | null = null;
  loading = false;
  saving = false;
  
  categoryOptions = [
    { value: EntityCategory._1, label: 'Restaurant' },
    { value: EntityCategory._2, label: 'Hotel' },
    { value: EntityCategory._3, label: 'Retail Store' },
    { value: EntityCategory._4, label: 'Office Building' }
  ];

  private destroy$ = new Subject<void>();

  constructor(
    private fb: FormBuilder,
    private entityService: EntityService,
    private router: Router,
    private route: ActivatedRoute,
    private snackBar: MatSnackBar
  ) {
    this.entityForm = this.createForm();
  }

  ngOnInit(): void {
    this.checkEditMode();
    if (this.isEditMode && this.entityId) {
      this.loadEntity(this.entityId);
    }
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private createForm(): FormGroup {
    return this.fb.group({
      name: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(100)]],
      address: ['', [Validators.required, Validators.minLength(5), Validators.maxLength(200)]],
      category: [EntityCategory._1, [Validators.required]],
      isActive: [true]
    });
  }

  private checkEditMode(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.isEditMode = true;
      this.entityId = parseInt(id, 10);
    }
  }

  private loadEntity(id: number): void {
    this.loading = true;
    
    this.entityService.getEntity(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (entity) => {
          this.populateForm(entity);
          this.loading = false;
        },
        error: (error) => {
          console.error('Error loading entity:', error);
          this.loading = false;
          this.snackBar.open('Failed to load entity. Please try again.', 'Close', {
            duration: 5000,
            panelClass: ['error-snackbar']
          });
          this.router.navigate(['/entities']);
        }
      });
  }

  private populateForm(entity: EntityToInspectDto): void {
    this.entityForm.patchValue({
      name: entity.name || '',
      address: entity.address || '',
      category: entity.category || EntityCategory._1,
      isActive: entity.isActive !== false // Default to true if undefined
    });
  }

  onSubmit(): void {
    if (this.entityForm.valid) {
      this.saving = true;
      
      if (this.isEditMode && this.entityId) {
        this.updateEntity();
      } else {
        this.createEntity();
      }
    } else {
      this.markFormGroupTouched();
    }
  }

  private createEntity(): void {
    const formValue = this.entityForm.value;
    const createDto = new CreateEntityToInspectDto({
      name: formValue.name,
      address: formValue.address,
      category: formValue.category
    });

    this.entityService.createEntity(createDto)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (entity) => {
          this.saving = false;
          this.snackBar.open('Entity created successfully!', 'Close', {
            duration: 3000,
            panelClass: ['success-snackbar']
          });
          this.router.navigate(['/entities']);
        },
        error: (error) => {
          console.error('Error creating entity:', error);
          this.saving = false;
          this.snackBar.open('Failed to create entity. Please try again.', 'Close', {
            duration: 5000,
            panelClass: ['error-snackbar']
          });
        }
      });
  }

  private updateEntity(): void {
    if (!this.entityId) return;

    const formValue = this.entityForm.value;
    const updateDto = new UpdateEntityToInspectDto({
      name: formValue.name,
      address: formValue.address,
      category: formValue.category,
      isActive: formValue.isActive
    });

    this.entityService.updateEntity(this.entityId, updateDto)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (entity) => {
          this.saving = false;
          this.snackBar.open('Entity updated successfully!', 'Close', {
            duration: 3000,
            panelClass: ['success-snackbar']
          });
          this.router.navigate(['/entities']);
        },
        error: (error) => {
          console.error('Error updating entity:', error);
          this.saving = false;
          this.snackBar.open('Failed to update entity. Please try again.', 'Close', {
            duration: 5000,
            panelClass: ['error-snackbar']
          });
        }
      });
  }

  onCancel(): void {
    this.router.navigate(['/entities']);
  }

  private markFormGroupTouched(): void {
    Object.keys(this.entityForm.controls).forEach(key => {
      const control = this.entityForm.get(key);
      control?.markAsTouched();
    });
  }

  getFieldError(fieldName: string): string {
    const field = this.entityForm.get(fieldName);
    if (field?.errors && field.touched) {
      if (field.errors['required']) {
        return `${this.getFieldDisplayName(fieldName)} is required`;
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
    const field = this.entityForm.get(fieldName);
    return !!(field?.errors && field.touched);
  }

  private getFieldDisplayName(fieldName: string): string {
    const displayNames: { [key: string]: string } = {
      name: 'Name',
      address: 'Address',
      category: 'Category'
    };
    return displayNames[fieldName] || fieldName;
  }
}
