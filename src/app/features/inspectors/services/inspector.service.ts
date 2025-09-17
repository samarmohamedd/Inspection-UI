import { Injectable } from '@angular/core';
import { Observable, BehaviorSubject, throwError } from 'rxjs';
import { map, catchError, tap, finalize } from 'rxjs/operators';

import { 
  ApiClient, 
  InspectorDto, 
  CreateInspectorDto, 
  UpdateInspectorDto 
} from '../../../services/api-client.generated';

export interface InspectorListState {
  inspectors: InspectorDto[];
  loading: boolean;
  error: string | null;
  total: number;
}

@Injectable({
  providedIn: 'root'
})
export class InspectorService {
  private inspectorsStateSubject = new BehaviorSubject<InspectorListState>({
    inspectors: [],
    loading: false,
    error: null,
    total: 0
  });

  public inspectorsState$ = this.inspectorsStateSubject.asObservable();

  constructor(private apiClient: ApiClient) {}

  // Get all inspectors
  loadInspectors(): Observable<InspectorDto[]> {
    this.updateState({ loading: true, error: null });
    
    return this.apiClient.inspectorsAll().pipe(
      tap(inspectors => {
        this.updateState({ 
          inspectors, 
          loading: false, 
          total: inspectors.length 
        });
      }),
      catchError(error => {
        console.error('Failed to load inspectors:', error);
        this.updateState({ 
          loading: false, 
          error: 'Failed to load inspectors. Please try again.' 
        });
        return throwError(() => error);
      })
    );
  }

  // Get inspector by ID
  getInspector(id: number): Observable<InspectorDto> {
    return this.apiClient.inspectorsGET(id).pipe(
      catchError(error => {
        console.error('Failed to get inspector:', error);
        return throwError(() => error);
      })
    );
  }

  // Create new inspector
  createInspector(inspectorData: CreateInspectorDto): Observable<void> {
    return this.apiClient.inspectorsPOST(inspectorData).pipe(
      tap(() => {
        // Reload the list after creation since the API returns void
        this.loadInspectors().subscribe();
      }),
      catchError(error => {
        console.error('Failed to create inspector:', error);
        return throwError(() => error);
      })
    );
  }

  // Update existing inspector
  updateInspector(id: number, inspectorData: UpdateInspectorDto): Observable<InspectorDto> {
    return this.apiClient.inspectorsPUT(id, inspectorData).pipe(
      tap(updatedInspector => {
        // Update the inspector in the current state
        const currentState = this.inspectorsStateSubject.value;
        const updatedInspectors = currentState.inspectors.map(inspector => 
          inspector.id === id ? updatedInspector : inspector
        );
        this.updateState({ inspectors: updatedInspectors });
      }),
      catchError(error => {
        console.error('Failed to update inspector:', error);
        return throwError(() => error);
      })
    );
  }

  // Delete inspector
  deleteInspector(id: number): Observable<void> {
    return this.apiClient.inspectorsDELETE(id).pipe(
      tap(() => {
        // Remove the inspector from the current state
        const currentState = this.inspectorsStateSubject.value;
        const filteredInspectors = currentState.inspectors.filter(inspector => inspector.id !== id);
        this.updateState({
          inspectors: filteredInspectors,
          total: currentState.total - 1
        });
      }),
      catchError(error => {
        console.error('Failed to delete inspector:', error);
        return throwError(() => error);
      })
    );
  }

  // Get available roles for inspectors
  getRoles(): Observable<any[]> {
    return this.apiClient.roles().pipe(
      map(roles => {
        console.log('Raw roles from API:', roles);
        if (!Array.isArray(roles)) {
          console.warn('Roles response is not an array:', roles);
          return [];
        }
        return roles.map(role => {
          // Handle different possible role structures
          if (typeof role === 'string') {
            return { id: role, name: role };
          }
          return { 
            id: role.id || role.Id || role.value || role, 
            name: role.name || role.Name || role.displayName || role.text || role 
          };
        });
      }),
      catchError(error => {
        console.error('Failed to get roles:', error);
        // Return fallback roles
        return throwError(() => error);
      })
    );
  }

  // Clear state
  clearState(): void {
    this.inspectorsStateSubject.next({
      inspectors: [],
      loading: false,
      error: null,
      total: 0
    });
  }

  private updateState(partialState: Partial<InspectorListState>): void {
    const currentState = this.inspectorsStateSubject.value;
    this.inspectorsStateSubject.next({ ...currentState, ...partialState });
  }
}
