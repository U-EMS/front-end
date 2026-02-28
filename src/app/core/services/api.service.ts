import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Observable } from 'rxjs';
import { TokenStorageService } from './token-storage.service';
import { environments } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private apiUrl = environments.apiUrl;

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

  private getAuthHeaders(): HttpHeaders {
    const token = this.tokenStorage.getToken();
    let headers = new HttpHeaders();

    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }

    return headers;
  }

  get<T>(endpoint: string): Observable<T> {
    const fullUrl = `${this.apiUrl}${endpoint}`;
    const headers = this.getHeaders();
    console.log('API GET Request:', fullUrl);
    console.log('Request Headers:', headers.keys().map(key => `${key}: ${headers.get(key)}`));
    return this.http.get<T>(fullUrl, {
      headers
    });
  }

  post<T>(endpoint: string, data: any): Observable<T> {
    const headers = data instanceof FormData ? this.getAuthHeaders() : this.getHeaders();
    return this.http.post<T>(`${this.apiUrl}${endpoint}`, data, {
      headers
    });
  }

  put<T>(endpoint: string, data: any): Observable<T> {
    const headers = data instanceof FormData ? this.getAuthHeaders() : this.getHeaders();
    return this.http.put<T>(`${this.apiUrl}${endpoint}`, data, {
      headers
    });
  }

  delete<T>(endpoint: string): Observable<T> {
    return this.http.delete<T>(`${this.apiUrl}${endpoint}`, {
      headers: this.getHeaders()
    });
  }

  patch<T>(endpoint: string, data: any): Observable<T> {
    const headers = data instanceof FormData ? this.getAuthHeaders() : this.getHeaders();
    return this.http.patch<T>(`${this.apiUrl}${endpoint}`, data, {
      headers
    });
  }

  uploadFile<T>(endpoint: string, file: File): Observable<T> {
    const formData = new FormData();
    formData.append('file', file);

    return this.http.post<T>(`${this.apiUrl}${endpoint}`, formData, {
      headers: this.getAuthHeaders()
    });
  }

  getBlob(endpoint: string): Observable<Blob> {
    const token = this.tokenStorage.getToken();
    let headers = new HttpHeaders();

    if (token) {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }

    return this.http.get(`${this.apiUrl}${endpoint}`, {
      headers,
      responseType: 'blob'
    });
  }
}
