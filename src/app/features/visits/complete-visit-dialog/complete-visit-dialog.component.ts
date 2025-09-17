import { Component, Inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormArray } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef, MatDialogModule } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatIconModule } from '@angular/material/icon';
import { MatCardModule } from '@angular/material/card';
import { MatDividerModule } from '@angular/material/divider';
import { MatTooltipModule } from '@angular/material/tooltip';
import { MatProgressSpinnerModule } from '@angular/material/progress-spinner';

import { VisitService } from '../services/visit.service';
import {
  InspectionVisitDto,
  CompleteInspectionVisitDto,
  CreateViolationDto,
  ViolationSeverity
} from '../../../services/api-client.generated';

export interface CompleteVisitDialogData {
  visit: InspectionVisitDto;
  title: string;
  message: string;
}

@Component({
  selector: 'app-complete-visit-dialog',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    MatDialogModule,
    MatButtonModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatIconModule,
    MatCardModule,
    MatDividerModule,
    MatTooltipModule,
    MatProgressSpinnerModule
  ],
  templateUrl: './complete-visit-dialog.component.html',
  styleUrls: ['./complete-visit-dialog.component.scss']
})
export class CompleteVisitDialogComponent implements OnInit {
  completeForm: FormGroup;
  severityOptions: { value: ViolationSeverity; label: string; color: string }[] = [];
  isSubmitting = false;

  constructor(
    private fb: FormBuilder,
    private visitService: VisitService,
    public dialogRef: MatDialogRef<CompleteVisitDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: CompleteVisitDialogData
  ) {
    this.completeForm = this.createForm();
  }

  ngOnInit(): void {
    this.severityOptions = this.visitService.getViolationSeverityOptions();
  }

  get violationsArray(): FormArray {
    return this.completeForm.get('violations') as FormArray;
  }

  get violations(): FormArray {
    return this.violationsArray;
  }

  private createForm(): FormGroup {
    return this.fb.group({
      score: [null, [Validators.required, Validators.min(0), Validators.max(100)]],
      notes: ['', [Validators.maxLength(1000)]],
      violations: this.fb.array([])
    });
  }

  addViolation(): void {
    const violationGroup = this.fb.group({
      code: [''],
      description: [''],
      severity: [ViolationSeverity._1]
    });
    
    this.violationsArray.push(violationGroup);
  }

  removeViolation(index: number): void {
    this.violationsArray.removeAt(index);
  }

  onComplete(): void {
    if (this.completeForm.valid && !this.isSubmitting) {
      this.isSubmitting = true;
      const formValue = this.completeForm.value;

      const completeData = new CompleteInspectionVisitDto({
        score: formValue.score,
        notes: formValue.notes || undefined,
        violations: formValue.violations?.length > 0 ?
          formValue.violations.map((v: any) => new CreateViolationDto({
            code: v.code || undefined,
            description: v.description || undefined,
            severity: v.severity
          })) : undefined
      });

      // Call the complete visit API
      this.visitService.completeVisit(this.data.visit.id!, completeData).subscribe({
        next: (completedVisit) => {
          this.isSubmitting = false;
          this.dialogRef.close(completedVisit); // Return the completed visit
        },
        error: (error) => {
          console.error('Error completing visit:', error);
          this.isSubmitting = false;
          // You could show an error message here
          // For now, we'll just keep the dialog open
        }
      });
    }
  }

  onCancel(): void {
    this.dialogRef.close();
  }

  formatDateTime(date?: Date): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString();
  }
}
