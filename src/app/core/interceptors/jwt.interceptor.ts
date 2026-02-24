import { HttpInterceptorFn, HttpRequest, HttpHandlerFn, HttpEvent, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError, BehaviorSubject } from 'rxjs';
import { catchError, filter, take, switchMap } from 'rxjs/operators';
import { inject } from '@angular/core';
import { TokenStorageService } from '../services/token-storage.service';
import { ApiService } from '../services/api.service';
import { Router } from '@angular/router';

let isRefreshing = false;
let refreshTokenSubject: BehaviorSubject<string | null> = new BehaviorSubject<string | null>(null);

export const jwtInterceptor: HttpInterceptorFn = (
  req: HttpRequest<unknown>,
  next: HttpHandlerFn
): Observable<HttpEvent<unknown>> => {
  const tokenStorageService = inject(TokenStorageService);
  const apiService = inject(ApiService);
  const router = inject(Router);

  // Don't attach token to auth requests that don't need it (login, register, refresh)
  // But allow token refresh for /auth/me endpoint
  if (req.url.includes('/auth/signin') || req.url.includes('/auth/signup') || req.url.includes('/auth/refreshtoken')) {
    return next(req);
  }

  const token = tokenStorageService.getToken();
  let authReq = req;
  if (token) {
    authReq = addTokenToRequest(req, token);
  }

  return next(authReq).pipe(
    catchError((error: HttpErrorResponse) => {
      // Handle 401 errors for all endpoints except auth endpoints that shouldn't refresh
      if (error.status === 401 && !req.url.includes('/auth/signin') && !req.url.includes('/auth/signup') && !req.url.includes('/auth/refreshtoken')) {
        return handleTokenRefresh(authReq, next, tokenStorageService, apiService, router);
      }
      return throwError(() => error);
    })
  );
};

function addTokenToRequest(request: HttpRequest<unknown>, token: string): HttpRequest<unknown> {
  return request.clone({
    headers: request.headers.set('Authorization', `Bearer ${token}`)
  });
}

function handleTokenRefresh(
  request: HttpRequest<unknown>,
  next: HttpHandlerFn,
  tokenStorage: TokenStorageService,
  apiService: ApiService,
  router: Router
): Observable<HttpEvent<unknown>> {
  if (!isRefreshing) {
    isRefreshing = true;
    refreshTokenSubject.next(null);

    const refreshToken = tokenStorage.getRefreshToken();

    if (!refreshToken) {
      // No refresh token available — force logout
      isRefreshing = false;
      tokenStorage.signOut();
      router.navigate(['/auth/login']);
      return throwError(() => new Error('No refresh token available'));
    }

    return apiService.post<any>('/auth/refreshtoken', { refreshToken }).pipe(
      switchMap((response: any) => {
        isRefreshing = false;

        const newToken = response.accessToken || response.token;
        if (newToken) {
          tokenStorage.saveToken(newToken);

          // Save new refresh token if the backend returns one
          const newRefreshToken = response.refreshToken;
          if (newRefreshToken) {
            tokenStorage.saveRefreshToken(newRefreshToken);
          }

          refreshTokenSubject.next(newToken);

          // Retry the original request with the new token
          return next(addTokenToRequest(request, newToken));
        }

        // No token in response — force logout
        tokenStorage.signOut();
        router.navigate(['/auth/login']);
        return throwError(() => new Error('Failed to refresh token'));
      }),
      catchError((err) => {
        // Refresh failed — force logout
        isRefreshing = false;
        tokenStorage.signOut();
        router.navigate(['/auth/login']);
        return throwError(() => err);
      })
    );
  } else {
    // Another request is already refreshing the token — wait for it
    return refreshTokenSubject.pipe(
      filter(token => token !== null),
      take(1),
      switchMap(token => {
        return next(addTokenToRequest(request, token!));
      })
    );
  }
}
