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
import { MatDialogModule, MatDialog, MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';
import { Inject } from '@angular/core';
import { MatSnackBarModule, MatSnackBar } from '@angular/material/snack-bar';

import { EntityService, EntityListState } from '../services/entity.service';
import { EntityToInspectDto, EntityCategory } from '../../../services/api-client.generated';

@Component({
  selector: 'app-entities-list',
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
  templateUrl: './entities-list.component.html',
  styleUrls: ['./entities-list.component.scss']
})
export class EntitiesListComponent implements OnInit, OnDestroy {
  displayedColumns: string[] = ['name', 'address', 'category', 'isActive', 'createdAt', 'actions'];
  
  entities: EntityToInspectDto[] = [];
  filteredEntities: EntityToInspectDto[] = [];
  loading = false;
  error: string | null = null;
  
  searchControl = new FormControl('');
  
  private destroy$ = new Subject<void>();

  constructor(
    private entityService: EntityService,
    private router: Router,
    private dialog: MatDialog,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.loadEntities();
    this.setupSearch();
    this.subscribeToEntityState();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadEntities(): void {
    this.entityService.loadEntities()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (entities) => {
          // State is managed by the service
        },
        error: (error) => {
          console.error('Error loading entities:', error);
        }
      });
  }

  private subscribeToEntityState(): void {
    this.entityService.entitiesState$
      .pipe(takeUntil(this.destroy$))
      .subscribe((state: EntityListState) => {
        this.entities = state.entities;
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
      this.filteredEntities = [...this.entities];
    } else {
      this.filteredEntities = this.entities.filter(entity =>
        entity.name?.toLowerCase().includes(filterValue) ||
        entity.address?.toLowerCase().includes(filterValue) ||
        this.getCategoryLabel(entity.category).toLowerCase().includes(filterValue)
      );
    }
  }

  getCategoryLabel(category?: EntityCategory): string {
    const categoryOptions = this.entityService.getCategoryOptions();
    const option = categoryOptions.find(opt => opt.value === category);
    return option?.label || 'Unknown';
  }

  getCategoryChipColor(category?: EntityCategory): string {
    switch (category) {
      case EntityCategory._1: return 'primary';
      case EntityCategory._2: return 'accent';
      case EntityCategory._3: return 'warn';
      case EntityCategory._4: return '';
      default: return '';
    }
  }

  onCreateEntity(): void {
    this.router.navigate(['/entities/create']);
  }

  onEditEntity(entity: EntityToInspectDto): void {
    if (entity.id) {
      this.router.navigate(['/entities/edit', entity.id]);
    }
  }

  onDeleteEntity(entity: EntityToInspectDto): void {
    if (!entity.id) return;

    const dialogRef = this.dialog.open(ConfirmDeleteDialogComponent, {
      width: '400px',
      data: { 
        title: 'Delete Entity',
        message: `Are you sure you want to delete "${entity.name}"? This action cannot be undone.`,
        confirmText: 'Delete',
        cancelText: 'Cancel'
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result && entity.id) {
        this.deleteEntity(entity.id, entity.name || 'Unknown');
      }
    });
  }

  private deleteEntity(id: number, name: string): void {
    this.entityService.deleteEntity(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.snackBar.open(`Entity "${name}" deleted successfully`, 'Close', {
            duration: 3000,
            panelClass: ['success-snackbar']
          });
        },
        error: (error) => {
          console.error('Error deleting entity:', error);
          this.snackBar.open('Failed to delete entity. Please try again.', 'Close', {
            duration: 5000,
            panelClass: ['error-snackbar']
          });
        }
      });
  }

  onRefresh(): void {
    this.loadEntities();
  }

  formatDate(date?: Date): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString();
  }
}

// Simple confirmation dialog component
@Component({
  selector: 'app-confirm-delete-dialog',
  template: `
    <h2 mat-dialog-title>{{ data.title }}</h2>
    <mat-dialog-content>
      <p>{{ data.message }}</p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-button (click)="onCancel()">{{ data.cancelText }}</button>
      <button mat-raised-button color="warn" (click)="onConfirm()">{{ data.confirmText }}</button>
    </mat-dialog-actions>
  `,
  standalone: true,
  imports: [MatDialogModule, MatButtonModule]
})
export class ConfirmDeleteDialogComponent {
  constructor(
    public dialogRef: MatDialogRef<ConfirmDeleteDialogComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {}

  onConfirm(): void {
    this.dialogRef.close(true);
  }

  onCancel(): void {
    this.dialogRef.close(false);
  }
}
