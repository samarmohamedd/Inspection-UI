import { Injectable } from '@angular/core';
import { Observable, BehaviorSubject, throwError } from 'rxjs';
import { map, catchError, tap, finalize } from 'rxjs/operators';

import { 
  ApiClient, 
  EntityToInspectDto, 
  CreateEntityToInspectDto, 
  UpdateEntityToInspectDto,
  EntityCategory 
} from '../../../services/api-client.generated';

export interface EntityListState {
  entities: EntityToInspectDto[];
  loading: boolean;
  error: string | null;
  total: number;
}

@Injectable({
  providedIn: 'root'
})
export class EntityService {
  private entitiesStateSubject = new BehaviorSubject<EntityListState>({
    entities: [],
    loading: false,
    error: null,
    total: 0
  });

  public entitiesState$ = this.entitiesStateSubject.asObservable();

  constructor(private apiClient: ApiClient) {}

  // Get all entities
  loadEntities(): Observable<EntityToInspectDto[]> {
    this.updateState({ loading: true, error: null });
    
    return this.apiClient.entitiesAll().pipe(
      tap(entities => {
        this.updateState({ 
          entities, 
          loading: false, 
          total: entities.length 
        });
      }),
      catchError(error => {
        console.error('Failed to load entities:', error);
        this.updateState({ 
          loading: false, 
          error: 'Failed to load entities. Please try again.' 
        });
        return throwError(() => error);
      })
    );
  }

  // Get entity by ID
  getEntity(id: number): Observable<EntityToInspectDto> {
    return this.apiClient.entitiesGET(id).pipe(
      catchError(error => {
        console.error('Failed to get entity:', error);
        return throwError(() => error);
      })
    );
  }

  // Create new entity
  createEntity(entityData: CreateEntityToInspectDto): Observable<EntityToInspectDto> {
    return this.apiClient.entitiesPOST(entityData).pipe(
      tap(newEntity => {
        // Add the new entity to the current state
        const currentState = this.entitiesStateSubject.value;
        this.updateState({
          entities: [...currentState.entities, newEntity],
          total: currentState.total + 1
        });
      }),
      catchError(error => {
        console.error('Failed to create entity:', error);
        return throwError(() => error);
      })
    );
  }

  // Update existing entity
  updateEntity(id: number, entityData: UpdateEntityToInspectDto): Observable<EntityToInspectDto> {
    return this.apiClient.entitiesPUT(id, entityData).pipe(
      tap(updatedEntity => {
        // Update the entity in the current state
        const currentState = this.entitiesStateSubject.value;
        const updatedEntities = currentState.entities.map(entity => 
          entity.id === id ? updatedEntity : entity
        );
        this.updateState({ entities: updatedEntities });
      }),
      catchError(error => {
        console.error('Failed to update entity:', error);
        return throwError(() => error);
      })
    );
  }

  // Delete entity
  deleteEntity(id: number): Observable<void> {
    return this.apiClient.entitiesDELETE(id).pipe(
      tap(() => {
        // Remove the entity from the current state
        const currentState = this.entitiesStateSubject.value;
        const filteredEntities = currentState.entities.filter(entity => entity.id !== id);
        this.updateState({
          entities: filteredEntities,
          total: currentState.total - 1
        });
      }),
      catchError(error => {
        console.error('Failed to delete entity:', error);
        return throwError(() => error);
      })
    );
  }

  // Get available categories
  getCategories(): Observable<string[]> {
    return this.apiClient.categories().pipe(
      catchError(error => {
        console.error('Failed to get categories:', error);
        // Return fallback categories
        return throwError(() => error);
      })
    );
  }

  // Get category enum values
  getCategoryOptions(): { value: EntityCategory; label: string }[] {
    return [
      { value: EntityCategory._1, label: 'Restaurant' },
      { value: EntityCategory._2, label: 'Hotel' },
      { value: EntityCategory._3, label: 'Retail Store' },
      { value: EntityCategory._4, label: 'Office Building' }
    ];
  }

  // Clear state
  clearState(): void {
    this.entitiesStateSubject.next({
      entities: [],
      loading: false,
      error: null,
      total: 0
    });
  }

  private updateState(partialState: Partial<EntityListState>): void {
    const currentState = this.entitiesStateSubject.value;
    this.entitiesStateSubject.next({ ...currentState, ...partialState });
  }
}
