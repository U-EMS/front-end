import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { ApiService } from './api.service';
import { Activity, ActivityCategory } from '../models/activity.model';
import { ActivityDirector } from '../models/activity-director.model';

export interface ActivityCreateRequest {
  name: string;
  description: string;
  category: string;
  presidentId: number;
}

@Injectable({
  providedIn: 'root'
})
export class ActivityService {
  // Cache properties
  private cachedActivities: Map<string, Activity[]> = new Map();
  private cachedActivityById: Map<number, Activity> = new Map();
  private cachedCategories: ActivityCategory[] | null = null;
  private cachedActivitiesCount: number | null = null;
  private cachedDirectors: Map<number, ActivityDirector[]> = new Map();
  private cachedMembers: Map<number, any[]> = new Map();
  private cachedMemberCounts: Map<number, { memberCount: number }> = new Map();

  constructor(private apiService: ApiService) { }

  getActivities(category?: string): Observable<Activity[]> {
    const cacheKey = category || 'all';
    if (this.cachedActivities.has(cacheKey)) {
      return of(this.cachedActivities.get(cacheKey)!);
    }
    const endpoint = category ? `/student-activities?category=${category}` : '/student-activities';
    return this.apiService.get<Activity[]>(endpoint).pipe(
      tap(activities => this.cachedActivities.set(cacheKey, activities))
    );
  }

  getActivityById(id: number): Observable<Activity> {
    if (this.cachedActivityById.has(id)) {
      return of(this.cachedActivityById.get(id)!);
    }
    return this.apiService.get<Activity>(`/student-activities/${id}`).pipe(
      tap(activity => this.cachedActivityById.set(id, activity))
    );
  }

  createActivity(activity: ActivityCreateRequest): Observable<any> {
    return this.apiService.post<any>('/admin/student-activities', activity);
  }

  addDirector(activityId: number, directorData: any): Observable<any> {
    return this.apiService.post<any>(`/student-activities/${activityId}/directors`, directorData);
  }

  removeDirector(activityId: number, directorId: number): Observable<any> {
    return this.apiService.delete<any>(`/student-activities/${activityId}/directors/${directorId}`);
  }

  updateActivity(id: number, activity: Partial<Activity>): Observable<Activity> {
    return this.apiService.put<Activity>(`/student-activities/${id}`, activity);
  }

  deleteActivity(id: number): Observable<void> {
    return this.apiService.delete<void>(`/student-activities/${id}`);
  }

  getActivityCategories(): Observable<ActivityCategory[]> {
    if (this.cachedCategories !== null) {
      return of(this.cachedCategories);
    }
    return this.apiService.get<ActivityCategory[]>('/student-activities/categories').pipe(
      tap(categories => this.cachedCategories = categories)
    );
  }

  joinActivity(activityId: number): Observable<void> {
    return this.apiService.post<void>(`/student-activities/${activityId}/join`, {});
  }

  leaveActivity(activityId: number): Observable<void> {
    return this.apiService.post<void>(`/student-activities/${activityId}/leave`, {});
  }

  getActivityMembers(activityId: number): Observable<any[]> {
    if (this.cachedMembers.has(activityId)) {
      return of(this.cachedMembers.get(activityId)!);
    }
    return this.apiService.get<any[]>(`/student-activities/${activityId}/members`).pipe(
      tap(members => this.cachedMembers.set(activityId, members))
    );
  }

  getActivitiesCount(): Observable<number> {
    if (this.cachedActivitiesCount !== null) {
      return of(this.cachedActivitiesCount);
    }
    return this.apiService.get<number>('/student-activities/count').pipe(
      tap(count => this.cachedActivitiesCount = count)
    );
  }

  getDirectorsByActivity(activityId: number): Observable<ActivityDirector[]> {
    if (this.cachedDirectors.has(activityId)) {
      return of(this.cachedDirectors.get(activityId)!);
    }
    return this.apiService.get<ActivityDirector[]>(`/student-activities/${activityId}/directors`).pipe(
      tap(directors => this.cachedDirectors.set(activityId, directors))
    );
  }

  updateActivityEnabledStatus(activityId: number, enabled: boolean): Observable<Activity> {
    if (!enabled) {
      // Use soft delete endpoint for disabling
      return this.apiService.delete<Activity>(`/admin/student-activities/${activityId}`);
    } else {
      // For enabling, use PUT endpoint (if available)
      return this.apiService.put<Activity>(`/student-activities/${activityId}/enabled`, { enabled });
    }
  }

  getMemberCount(activityId: number): Observable<{ memberCount: number }> {
    if (this.cachedMemberCounts.has(activityId)) {
      return of(this.cachedMemberCounts.get(activityId)!);
    }
    const url = `/student-activities/${activityId}/member-count`;
    console.log('Calling member count API:', url);
    return this.apiService.get<{ memberCount: number }>(url).pipe(
      tap(result => this.cachedMemberCounts.set(activityId, result)),
      catchError((error: any) => {
        console.error('Member count API error:', error);
        console.error('Full error details:', JSON.stringify(error, null, 2));
        throw error;
      })
    );
  }

  // Cache management methods
  clearCache(): void {
    this.cachedActivities.clear();
    this.cachedActivityById.clear();
    this.cachedCategories = null;
    this.cachedActivitiesCount = null;
    this.cachedDirectors.clear();
    this.cachedMembers.clear();
    this.cachedMemberCounts.clear();
  }

  clearActivityCache(activityId?: number): void {
    if (activityId) {
      this.cachedActivityById.delete(activityId);
      this.cachedDirectors.delete(activityId);
      this.cachedMembers.delete(activityId);
      this.cachedMemberCounts.delete(activityId);
    } else {
      this.cachedActivityById.clear();
      this.cachedDirectors.clear();
      this.cachedMembers.clear();
      this.cachedMemberCounts.clear();
    }
  }

  clearActivitiesListCache(category?: string): void {
    if (category) {
      this.cachedActivities.delete(category);
    } else {
      this.cachedActivities.clear();
    }
  }
}
