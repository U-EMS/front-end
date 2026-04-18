import { Injectable } from '@angular/core';
import { Observable, of } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import { ApiService } from '../../../core/services/api.service';
import { User } from '../../../core/models/user.model';

export interface MessageResponse {
  message: string;
}

@Injectable({
  providedIn: 'root'
})
export class UserService {
  // Cache properties
  private cachedStudents: User[] | null = null;
  private cachedAllUsers: User[] | null = null;
  private cachedUserById: Map<number, User | null> = new Map();
  private cachedProfileImageUrls: Map<number, string> = new Map();

  constructor(private apiService: ApiService) { }

  getStudents(): Observable<User[]> {
    if (this.cachedStudents !== null) {
      return of(this.cachedStudents);
    }
    return this.apiService.get<User[]>('/admin/students').pipe(
      tap(students => this.cachedStudents = students)
    );
  }

  // Public method to get students without admin privileges
  getPublicStudents(): Observable<User[]> {
    if (this.cachedStudents !== null) {
      return of(this.cachedStudents);
    }
    console.log('Calling admin students endpoint for all users: /admin/students');
    return this.apiService.get<User[]>('/admin/students').pipe(
      tap(students => this.cachedStudents = students)
    );
  }

  getUserById(id: number): Observable<User | null> {
    if (this.cachedUserById.has(id)) {
      return of(this.cachedUserById.get(id)!);
    }
    // Use admin students endpoint and filter for specific user
    return this.apiService.get<User[]>('/admin/students').pipe(
      map((students: User[]) => {
        const foundUser = students.find((student: User) => student.id === id);
        return foundUser || null;
      }),
      tap(user => this.cachedUserById.set(id, user))
    );
  }

  getAllUsers(): Observable<User[]> {
    if (this.cachedAllUsers !== null) {
      return of(this.cachedAllUsers);
    }
    return this.apiService.get<User[]>('/admin/users').pipe(
      tap(users => this.cachedAllUsers = users)
    );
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
    if (this.cachedProfileImageUrls.has(userId)) {
      return this.cachedProfileImageUrls.get(userId)!;
    }
    const url = `${this.apiService['apiUrl']}/users/${userId}/profile-image`;
    this.cachedProfileImageUrls.set(userId, url);
    return url;
  }

  getProfileImageBlobUrl(userId: number): Observable<string> {
    return this.apiService.getBlob(`/users/${userId}/profile-image`).pipe(
      map(blob => {
        return URL.createObjectURL(blob);
      })
    );
  }

  // Cache management methods
  clearCache(): void {
    this.cachedStudents = null;
    this.cachedAllUsers = null;
    this.cachedUserById.clear();
    this.cachedProfileImageUrls.clear();
  }

  clearUserCache(userId?: number): void {
    if (userId) {
      this.cachedUserById.delete(userId);
      this.cachedProfileImageUrls.delete(userId);
    } else {
      this.cachedUserById.clear();
      this.cachedProfileImageUrls.clear();
    }
  }

  clearUsersListCache(): void {
    this.cachedStudents = null;
    this.cachedAllUsers = null;
  }

  // Clear cache after mutations
  clearCacheAfterMutation(userId?: number): void {
    this.clearUsersListCache();
    if (userId) {
      this.cachedUserById.delete(userId);
    }
  }
}
