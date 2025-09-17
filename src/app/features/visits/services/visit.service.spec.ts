import { TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { of } from 'rxjs';

import { VisitService } from './visit.service';
import { AuthService } from '../../../core/services/auth.service';
import { ApiClient, InspectionVisitDto, InspectionStatus } from '../../../services/api-client.generated';

describe('VisitService', () => {
  let service: VisitService;
  let mockApiClient: jasmine.SpyObj<ApiClient>;
  let mockAuthService: jasmine.SpyObj<AuthService>;

  const mockVisit: InspectionVisitDto = {
    id: 1,
    entityToInspectId: 1,
    inspectorId: 1,
    scheduledAt: new Date(),
    status: InspectionStatus._1,
    notes: 'Test visit',
    createdAt: new Date()
  };

  const mockInspectorUser = {
    id: '1',
    fullName: 'Test Inspector',
    email: 'inspector@test.com',
    phone: '123-456-7890',
    roleId: 'inspector-role',
    roleName: 'Inspector',
    isActive: true
  };

  const mockAdminUser = {
    id: '2',
    fullName: 'Test Admin',
    email: 'admin@test.com',
    phone: '123-456-7890',
    roleId: 'admin-role',
    roleName: 'Administrator',
    isActive: true
  };

  beforeEach(() => {
    const apiClientSpy = jasmine.createSpyObj('ApiClient', [
      'inspectionVisitsGET',
      'myVisits',
      'complete',
      'inspectionVisitsPUT'
    ]);
    const authServiceSpy = jasmine.createSpyObj('AuthService', ['getCurrentUser']);

    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule],
      providers: [
        VisitService,
        { provide: ApiClient, useValue: apiClientSpy },
        { provide: AuthService, useValue: authServiceSpy }
      ]
    });

    service = TestBed.inject(VisitService);
    mockApiClient = TestBed.inject(ApiClient) as jasmine.SpyObj<ApiClient>;
    mockAuthService = TestBed.inject(AuthService) as jasmine.SpyObj<AuthService>;
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('isInspector', () => {
    it('should return true for inspector role', () => {
      expect(service.isInspector('Inspector')).toBe(true);
      expect(service.isInspector('inspector')).toBe(true);
      expect(service.isInspector('INSPECTOR')).toBe(true);
    });

    it('should return false for non-inspector roles', () => {
      expect(service.isInspector('Administrator')).toBe(false);
      expect(service.isInspector('Admin')).toBe(false);
      expect(service.isInspector('User')).toBe(false);
      expect(service.isInspector(undefined)).toBe(false);
    });
  });

  describe('isCurrentUserInspector', () => {
    it('should return true when current user is inspector', () => {
      mockAuthService.getCurrentUser.and.returnValue(mockInspectorUser);
      expect(service.isCurrentUserInspector()).toBe(true);
    });

    it('should return false when current user is not inspector', () => {
      mockAuthService.getCurrentUser.and.returnValue(mockAdminUser);
      expect(service.isCurrentUserInspector()).toBe(false);
    });

    it('should return false when no current user', () => {
      mockAuthService.getCurrentUser.and.returnValue(null);
      expect(service.isCurrentUserInspector()).toBe(false);
    });
  });

  describe('canCompleteVisit', () => {
    it('should return true for inspector with their own scheduled visit', () => {
      mockAuthService.getCurrentUser.and.returnValue(mockInspectorUser);
      const visit = { ...mockVisit, inspectorId: 1, status: InspectionStatus._1 };
      expect(service.canCompleteVisit(visit)).toBe(true);
    });

    it('should return true for inspector with their own in-progress visit', () => {
      mockAuthService.getCurrentUser.and.returnValue(mockInspectorUser);
      const visit = { ...mockVisit, inspectorId: 1, status: InspectionStatus._2 };
      expect(service.canCompleteVisit(visit)).toBe(true);
    });

    it('should return false for inspector with completed visit', () => {
      mockAuthService.getCurrentUser.and.returnValue(mockInspectorUser);
      const visit = { ...mockVisit, inspectorId: 1, status: InspectionStatus._3 };
      expect(service.canCompleteVisit(visit)).toBe(false);
    });

    it('should return false for inspector with another inspector\'s visit', () => {
      mockAuthService.getCurrentUser.and.returnValue(mockInspectorUser);
      const visit = { ...mockVisit, inspectorId: 2, status: InspectionStatus._1 };
      expect(service.canCompleteVisit(visit)).toBe(false);
    });

    it('should return false for non-inspector user', () => {
      mockAuthService.getCurrentUser.and.returnValue(mockAdminUser);
      const visit = { ...mockVisit, inspectorId: 1, status: InspectionStatus._1 };
      expect(service.canCompleteVisit(visit)).toBe(false);
    });
  });

  describe('canUpdateVisit', () => {
    it('should return true for admin with any visit', () => {
      mockAuthService.getCurrentUser.and.returnValue(mockAdminUser);
      const visit = { ...mockVisit, inspectorId: 2, status: InspectionStatus._1 };
      expect(service.canUpdateVisit(visit)).toBe(true);
    });

    it('should return true for inspector with their own non-completed visit', () => {
      mockAuthService.getCurrentUser.and.returnValue(mockInspectorUser);
      const visit = { ...mockVisit, inspectorId: 1, status: InspectionStatus._1 };
      expect(service.canUpdateVisit(visit)).toBe(true);
    });

    it('should return false for inspector with their own completed visit', () => {
      mockAuthService.getCurrentUser.and.returnValue(mockInspectorUser);
      const visit = { ...mockVisit, inspectorId: 1, status: InspectionStatus._3 };
      expect(service.canUpdateVisit(visit)).toBe(false);
    });

    it('should return false for inspector with another inspector\'s visit', () => {
      mockAuthService.getCurrentUser.and.returnValue(mockInspectorUser);
      const visit = { ...mockVisit, inspectorId: 2, status: InspectionStatus._1 };
      expect(service.canUpdateVisit(visit)).toBe(false);
    });
  });

  describe('loadVisitsForCurrentUser', () => {
    it('should call myVisits for inspector user', () => {
      mockAuthService.getCurrentUser.and.returnValue(mockInspectorUser);
      mockApiClient.myVisits.and.returnValue(of([mockVisit]));

      service.loadVisitsForCurrentUser().subscribe();

      expect(mockApiClient.myVisits).toHaveBeenCalled();
      expect(mockApiClient.inspectionVisitsGET).not.toHaveBeenCalled();
    });

    it('should call inspectionVisitsGET for non-inspector user', () => {
      mockAuthService.getCurrentUser.and.returnValue(mockAdminUser);
      mockApiClient.inspectionVisitsGET.and.returnValue(of({ items: [mockVisit] }));

      service.loadVisitsForCurrentUser().subscribe();

      expect(mockApiClient.inspectionVisitsGET).toHaveBeenCalled();
      expect(mockApiClient.myVisits).not.toHaveBeenCalled();
    });
  });
});
