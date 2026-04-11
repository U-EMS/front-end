import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ApiService } from '../../../core/services/api.service';
import { User } from '../../../core/models/user.model';

export interface MessageResponse {
  message: string;
}

@Injectable({
  providedIn: 'root'
})
export class UserService {
  constructor(private apiService: ApiService) { }

  getStudents(): Observable<User[]> {
    return this.apiService.get<User[]>('/admin/students');
  }

  // Public method to get students without admin privileges
  getPublicStudents(): Observable<User[]> {
    console.log('Calling admin students endpoint for all users: /admin/students');
    return this.apiService.get<User[]>('/admin/students');
  }

  getUserById(id: number): Observable<User | null> {
    // Use admin students endpoint and filter for specific user
    return this.apiService.get<User[]>('/admin/students').pipe(
      map((students: User[]) => {
        const foundUser = students.find((student: User) => student.id === id);
        return foundUser || null;
      })
    );
  }

  getAllUsers(): Observable<User[]> {
    return this.apiService.get<User[]>('/admin/users');
  }

  updateUserProfile(id: number, updateData: any): Observable<User> {
    return this.apiService.put<User>(`/users/profile/${id}`, updateData);
  }

  uploadProfileImage(userId: number, file: File): Observable<MessageResponse> {
    return this.apiService.uploadFile<MessageResponse>(`/users/${userId}/profile-image`, file);
  }

  getProfileImage(userId: number): Observable<Blob> {
    return this.apiService.get<Blob>(`/users/${userId}/profile-image`);
  }

  getProfileImageUrl(userId: number): string {
    return `${this.apiService['apiUrl']}/users/${userId}/profile-image`;
  }

  getProfileImageBlobUrl(userId: number): Observable<string> {
    return this.apiService.getBlob(`/users/${userId}/profile-image`).pipe(
      map(blob => {
        return URL.createObjectURL(blob);
      })
    );
  }
}
