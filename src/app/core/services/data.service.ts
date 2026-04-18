import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of, tap } from 'rxjs';

@Injectable({
    providedIn: 'root'
})
export class DataService {

    private cachedData: any = null;

    constructor(private http: HttpClient) { }

    getData(): Observable<any> {
        if (this.cachedData) {
            return of(this.cachedData); // return cached data
        }

        return this.http.get('http://localhost:8080/api/data').pipe(
            tap(data => this.cachedData = data) // store it
        );
    }

    clearCache(): void {
        this.cachedData = null;
    }
}