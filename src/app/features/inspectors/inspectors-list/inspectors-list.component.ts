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

import { InspectorService, InspectorListState } from '../services/inspector.service';
import { InspectorDto } from '../../../services/api-client.generated';
import { ConfirmDeleteDialogComponent } from '../../entities/entities-list/entities-list.component';

@Component({
  selector: 'app-inspectors-list',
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
  templateUrl: './inspectors-list.component.html',
  styleUrls: ['./inspectors-list.component.scss']
})
export class InspectorsListComponent implements OnInit, OnDestroy {
  displayedColumns: string[] = ['fullName', 'email', 'phone', 'isActive', 'createdAt', 'actions'];
  
  inspectors: InspectorDto[] = [];
  filteredInspectors: InspectorDto[] = [];
  loading = false;
  error: string | null = null;
  
  searchControl = new FormControl('');
  
  private destroy$ = new Subject<void>();

  constructor(
    private inspectorService: InspectorService,
    private router: Router,
    private dialog: MatDialog,
    private snackBar: MatSnackBar
  ) {}

  ngOnInit(): void {
    this.loadInspectors();
    this.setupSearch();
    this.subscribeToInspectorState();
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private loadInspectors(): void {
    this.inspectorService.loadInspectors()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (inspectors) => {
          // State is managed by the service
        },
        error: (error) => {
          console.error('Error loading inspectors:', error);
        }
      });
  }

  private subscribeToInspectorState(): void {
    this.inspectorService.inspectorsState$
      .pipe(takeUntil(this.destroy$))
      .subscribe((state: InspectorListState) => {
        this.inspectors = state.inspectors;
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
      this.filteredInspectors = [...this.inspectors];
    } else {
      this.filteredInspectors = this.inspectors.filter(inspector =>
        inspector.fullName?.toLowerCase().includes(filterValue) ||
        inspector.email?.toLowerCase().includes(filterValue) ||
        inspector.phone?.toLowerCase().includes(filterValue)
      );
    }
  }

  onCreateInspector(): void {
    this.router.navigate(['/inspectors/create']);
  }

  onEditInspector(inspector: InspectorDto): void {
    if (inspector.id) {
      this.router.navigate(['/inspectors/edit', inspector.id]);
    }
  }

  onDeleteInspector(inspector: InspectorDto): void {
    if (!inspector.id) return;

    const dialogRef = this.dialog.open(ConfirmDeleteDialogComponent, {
      width: '400px',
      data: { 
        title: 'Delete Inspector',
        message: `Are you sure you want to delete inspector "${inspector.fullName}"? This action cannot be undone.`,
        confirmText: 'Delete',
        cancelText: 'Cancel'
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result && inspector.id) {
        this.deleteInspector(inspector.id, inspector.fullName || 'Unknown');
      }
    });
  }

  private deleteInspector(id: number, name: string): void {
    this.inspectorService.deleteInspector(id)
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: () => {
          this.snackBar.open(`Inspector "${name}" deleted successfully`, 'Close', {
            duration: 3000,
            panelClass: ['success-snackbar']
          });
        },
        error: (error) => {
          console.error('Error deleting inspector:', error);
          this.snackBar.open('Failed to delete inspector. Please try again.', 'Close', {
            duration: 5000,
            panelClass: ['error-snackbar']
          });
        }
      });
  }

  onRefresh(): void {
    this.loadInspectors();
  }

  formatDate(date?: Date): string {
    if (!date) return 'N/A';
    return new Date(date).toLocaleDateString();
  }

  formatPhone(phone?: string): string {
    if (!phone) return 'N/A';
    // Simple phone formatting - you can enhance this based on your needs
    return phone;
  }
}
