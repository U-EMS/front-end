import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ApiService } from './api.service';

export interface RoleResponse {
  roles: string[];
  count: number;
}

export interface CurrentUserRolesResponse {
  userId: number;
  username: string;
  roles: string[];
  isAuthenticated: boolean;
  isAdmin: boolean;
  isStudent: boolean;
  isCommitteeMember: boolean;
  isCommitteeHead: boolean;
  isActivityDirector: boolean;
  isActivityPresident: boolean;
  isWebManager: boolean;
}

export interface RoleCheckResponse {
  role: string;
  hasRole: boolean;
  isAuthenticated: boolean;
  userRoles: string[];
}

export interface MultipleRoleCheckResponse {
  checkedRoles: string[];
  hasAnyRole: boolean;
  isAuthenticated: boolean;
  userRoles: string[];
}

export interface RoleHierarchyResponse {
  hierarchy: { [key: string]: number };
  descriptions: { [key: string]: string };
}

export interface RolePermissionsResponse {
  rolePermissions: { [key: string]: string[] };
}

@Injectable({
  providedIn: 'root'
})
export class RoleService {
  constructor(private apiService: ApiService) { }

  /**
   * Get all available roles in the system
   */
  getAllRoles(): Observable<RoleResponse> {
    return this.apiService.get<RoleResponse>('/roles/all');
  }

  /**
   * Get current user's roles and role flags
   */
  getCurrentUserRoles(): Observable<CurrentUserRolesResponse> {
    return this.apiService.get<CurrentUserRolesResponse>('/roles/current');
  }

  /**
   * Check if current user has a specific role
   */
  checkRole(role: string): Observable<RoleCheckResponse> {
    return this.apiService.get<RoleCheckResponse>(`/roles/check/${role}`);
  }

  /**
   * Check if current user has any of the specified roles
   */
  checkAnyRole(roles: string[]): Observable<MultipleRoleCheckResponse> {
    return this.apiService.post<MultipleRoleCheckResponse>('/roles/check-any', { roles });
  }

  /**
   * Check if current user has all of the specified roles
   */
  checkAllRoles(roles: string[]): Observable<MultipleRoleCheckResponse> {
    return this.apiService.post<MultipleRoleCheckResponse>('/roles/check-all', { roles });
  }

  /**
   * Get role hierarchy information
   */
  getRoleHierarchy(): Observable<RoleHierarchyResponse> {
    return this.apiService.get<RoleHierarchyResponse>('/roles/hierarchy');
  }

  /**
   * Get role permissions matrix
   */
  getRolePermissions(): Observable<RolePermissionsResponse> {
    return this.apiService.get<RolePermissionsResponse>('/roles/permissions');
  }

  /**
   * Convenience method to check if current user is admin
   */
  isAdmin(): Observable<boolean> {
    return this.checkRole('ADMIN').pipe(
      map(response => response.hasRole)
    );
  }

  /**
   * Convenience method to check if current user is student
   */
  isStudent(): Observable<boolean> {
    return this.checkRole('STUDENT').pipe(
      map(response => response.hasRole)
    );
  }

  /**
   * Convenience method to check if current user is committee head
   */
  isCommitteeHead(): Observable<boolean> {
    return this.checkRole('COMMITTEE_HEAD').pipe(
      map(response => response.hasRole)
    );
  }

  /**
   * Convenience method to check if current user is activity president
   */
  isActivityPresident(): Observable<boolean> {
    return this.checkRole('ACTIVITY_PRESIDENT').pipe(
      map(response => response.hasRole)
    );
  }

  /**
   * Convenience method to check if current user can manage activities (admin or activity director)
   */
  canManageActivities(): Observable<boolean> {
    return this.checkAnyRole(['ADMIN', 'ACTIVITY_DIRECTOR']).pipe(
      map(response => response.hasAnyRole)
    );
  }

  /**
   * Convenience method to check if current user is web manager
   */
  isWebManager(): Observable<boolean> {
    return this.checkRole('WEB_MANAGER').pipe(
      map(response => response.hasRole)
    );
  }

  /**
   * Convenience method to check if current user can manage committees (admin, activity director, or committee head)
   */
  canManageCommittees(): Observable<boolean> {
    return this.checkAnyRole(['ADMIN', 'ACTIVITY_DIRECTOR', 'COMMITTEE_HEAD']).pipe(
      map(response => response.hasAnyRole)
    );
  }

  /**
   * Check if current user can disable polls (activity president or web manager)
   */
  canDisablePoll(): Observable<boolean> {
    return this.checkAnyRole(['ACTIVITY_PRESIDENT', 'WEB_MANAGER']).pipe(
      map(response => response.hasAnyRole)
    );
  }

  /**
   * Check if current user can delete polls (activity president or web manager)
   */
  canDeletePoll(): Observable<boolean> {
    return this.checkAnyRole(['ACTIVITY_PRESIDENT', 'WEB_MANAGER']).pipe(
      map(response => response.hasAnyRole)
    );
  }
}
