import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { tap } from 'rxjs/operators';
import { environments } from '../../../environments/environment';
import { TokenStorageService } from './token-storage.service';

@Injectable({
  providedIn: 'root'
})
export class CvService {
  private apiUrl = environments.apiUrl;

  // Cache properties
  private cachedCvUrls: Map<number, string> = new Map();

  constructor(
    private http: HttpClient,
    private tokenStorage: TokenStorageService
  ) { }

  private getHeaders(): HttpHeaders {
    const token = this.tokenStorage.getToken();
    let headers = new HttpHeaders({
      'Content-Type': 'application/json'
    });

    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }

    return headers;
  }

  private getFormDataHeaders(): HttpHeaders {
    const token = this.tokenStorage.getToken();
    let headers = new HttpHeaders();

    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }

    return headers;
  }

  uploadCv(userId: number, file: File): Observable<any> {
    const formData = new FormData();
    formData.append('file', file);

    return this.http.post(`${this.apiUrl}/users/${userId}/cv`, formData, {
      headers: this.getFormDataHeaders()
    });
  }

  getCv(userId: number): Observable<Blob> {
    const token = this.tokenStorage.getToken();
    let headers = new HttpHeaders();

    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }

    return this.http.get(`${this.apiUrl}/uploads/cv/${userId}/cv.pdf`, {
      headers: headers,
      responseType: 'blob'
    });
  }

  deleteCv(userId: number): Observable<void> {
    return this.http.delete<void>(`${this.apiUrl}/users/${userId}/cv`, {
      headers: this.getHeaders()
    });
  }

  getCvUrl(userId: number): string {
    if (this.cachedCvUrls.has(userId)) {
      return this.cachedCvUrls.get(userId)!;
    }
    const url = `${this.apiUrl}/uploads/cv/${userId}/cv.pdf`;
    this.cachedCvUrls.set(userId, url);
    return url;
  }

  // Cache management methods
  clearCache(): void {
    this.cachedCvUrls.clear();
  }

  clearCvCache(userId?: number): void {
    if (userId) {
      this.cachedCvUrls.delete(userId);
    } else {
      this.cachedCvUrls.clear();
    }
  }
}
