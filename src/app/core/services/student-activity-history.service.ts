import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api.service';
import { StudentActivityHistoryDTO } from '../models/student-activity-history.model';

@Injectable({
  providedIn: 'root'
})
export class StudentActivityHistoryService {

  constructor(private apiService: ApiService) { }

  /**
   * Get Activity History for Specific User
   * GET /api/student-activity-history/user/{userId}
   * @param userId - ID of the user
   * @returns Array of StudentActivityHistoryDTO objects
   */
  getActivityHistoryForUser(userId: number): Observable<StudentActivityHistoryDTO[]> {
    return this.apiService.get<StudentActivityHistoryDTO[]>(`/student-activity-history/user/${userId}`);
  }

  /**
   * Get Current User's Activity History
   * GET /api/student-activity-history/current
   * @returns Array of StudentActivityHistoryDTO objects
   */
  getCurrentUserActivityHistory(): Observable<StudentActivityHistoryDTO[]> {
    return this.apiService.get<StudentActivityHistoryDTO[]>('/student-activity-history/current');
  }
}
