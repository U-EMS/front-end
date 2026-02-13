import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { ApiService } from '../../../core/services/api.service';
import { User } from '../../../core/models/user.model';

@Injectable({
  providedIn: 'root'
})
export class UserService {
  constructor(private apiService: ApiService) { }

  getStudents(): Observable<User[]> {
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
}
