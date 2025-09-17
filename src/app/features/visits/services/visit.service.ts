import { Injectable } from '@angular/core';
import { Observable, BehaviorSubject, throwError, forkJoin } from 'rxjs';
import { map, catchError, tap, finalize } from 'rxjs/operators';

import {
  ApiClient,
  InspectionVisitDto,
  CreateInspectionVisitDto,
  UpdateInspectionVisitDto,
  EntityToInspectDto,
  InspectorDto,
  InspectionStatus
} from '../../../services/api-client.generated';

export interface VisitListState {
  visits: InspectionVisitDto[];
  loading: boolean;
  error: string | null;
  total: number;
}

@Injectable({
  providedIn: 'root'
})
export class VisitService {
  private visitsStateSubject = new BehaviorSubject<VisitListState>({
    visits: [],
    loading: false,
    error: null,
    total: 0
  });

  public visitsState$ = this.visitsStateSubject.asObservable();

  constructor(private apiClient: ApiClient) {}

  // Get all visits
  loadVisits(): Observable<InspectionVisitDto[]> {
    this.updateState({ loading: true, error: null });

    return this.apiClient.inspectionVisitsGET(undefined, undefined, undefined, undefined, undefined, undefined, undefined).pipe(
      map(pagedResult => pagedResult.items || []),
      tap(visits => {
        this.updateState({
          visits,
          loading: false,
          total: visits.length
        });
      }),
      catchError(error => {
        console.error('Failed to load visits:', error);
        this.updateState({
          loading: false,
          error: 'Failed to load visits. Please try again.'
        });
        return throwError(() => error);
      })
    );
  }

  // Get visit by ID
  getVisit(id: number): Observable<InspectionVisitDto> {
    return this.apiClient.inspectionVisitsGET2(id).pipe(
      catchError(error => {
        console.error('Failed to get visit:', error);
        return throwError(() => error);
      })
    );
  }

  // Create new visit
  createVisit(visitData: CreateInspectionVisitDto): Observable<InspectionVisitDto> {
    return this.apiClient.inspectionVisitsPOST(visitData).pipe(
      tap(newVisit => {
        // Add the new visit to the current state
        const currentState = this.visitsStateSubject.value;
        this.updateState({
          visits: [...currentState.visits, newVisit],
          total: currentState.total + 1
        });
      }),
      catchError(error => {
        console.error('Failed to create visit:', error);
        return throwError(() => error);
      })
    );
  }

  // Update existing visit
  updateVisit(id: number, visitData: UpdateInspectionVisitDto): Observable<InspectionVisitDto> {
    return this.apiClient.inspectionVisitsPUT(id, visitData).pipe(
      tap(updatedVisit => {
        // Update the visit in the current state
        const currentState = this.visitsStateSubject.value;
        const updatedVisits = currentState.visits.map(visit => 
          visit.id === id ? updatedVisit : visit
        );
        this.updateState({ visits: updatedVisits });
      }),
      catchError(error => {
        console.error('Failed to update visit:', error);
        return throwError(() => error);
      })
    );
  }

  // Delete visit
  deleteVisit(id: number): Observable<void> {
    return this.apiClient.inspectionVisitsDELETE(id).pipe(
      tap(() => {
        // Remove the visit from the current state
        const currentState = this.visitsStateSubject.value;
        const filteredVisits = currentState.visits.filter(visit => visit.id !== id);
        this.updateState({
          visits: filteredVisits,
          total: currentState.total - 1
        });
      }),
      catchError(error => {
        console.error('Failed to delete visit:', error);
        return throwError(() => error);
      })
    );
  }

  // Get available entities for visits
  getEntities(): Observable<EntityToInspectDto[]> {
    return this.apiClient.entitiesAll().pipe(
      catchError(error => {
        console.error('Failed to get entities:', error);
        return throwError(() => error);
      })
    );
  }

  // Get available inspectors for visits
  getInspectors(): Observable<InspectorDto[]> {
    return this.apiClient.inspectorsAll().pipe(
      catchError(error => {
        console.error('Failed to get inspectors:', error);
        return throwError(() => error);
      })
    );
  }

  // Get form data (entities and inspectors) for visit form
  getFormData(): Observable<{ entities: EntityToInspectDto[], inspectors: InspectorDto[] }> {
    return forkJoin({
      entities: this.getEntities(),
      inspectors: this.getInspectors()
    }).pipe(
      catchError(error => {
        console.error('Failed to get form data:', error);
        return throwError(() => error);
      })
    );
  }

  // Get visit status options
  getStatusOptions(): { value: InspectionStatus; label: string; color: string }[] {
    return [
      { value: InspectionStatus._1, label: 'Scheduled', color: 'primary' },
      { value: InspectionStatus._2, label: 'In Progress', color: 'accent' },
      { value: InspectionStatus._3, label: 'Completed', color: '' },
      { value: InspectionStatus._4, label: 'Cancelled', color: 'warn' }
    ];
  }

  getStatusLabel(status?: InspectionStatus): string {
    const statusOptions = this.getStatusOptions();
    const option = statusOptions.find(opt => opt.value === status);
    return option?.label || 'Unknown';
  }

  getStatusColor(status?: InspectionStatus): string {
    const statusOptions = this.getStatusOptions();
    const option = statusOptions.find(opt => opt.value === status);
    return option?.color || '';
  }

  // Clear state
  clearState(): void {
    this.visitsStateSubject.next({
      visits: [],
      loading: false,
      error: null,
      total: 0
    });
  }

  private updateState(partialState: Partial<VisitListState>): void {
    const currentState = this.visitsStateSubject.value;
    this.visitsStateSubject.next({ ...currentState, ...partialState });
  }
}
