import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-email-link-handler',
  template: `
    <div class="min-h-screen flex items-center justify-center bg-gray-50">
      <div class="text-center">
        @if (loading) {
          <div class="text-lg">
            <div class="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p>Processing reset link...</p>
          </div>
        }
        @if (error) {
          <div class="text-red-600">
            <h2 class="text-xl font-bold mb-2">Error</h2>
            <p>{{ error }}</p>
            <button (click)="goToForgotPassword()" class="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700">
              Request New Reset Link
            </button>
          </div>
        }
      </div>
    </div>
  `,
  standalone: true,
  imports: [CommonModule]
})
export class EmailLinkHandlerComponent implements OnInit {
  loading = true;
  error = '';

  constructor(
    private route: ActivatedRoute,
    private router: Router
  ) { }

  ngOnInit(): void {
    console.log('EmailLinkHandlerComponent initialized');
    console.log('Current URL:', window.location.href);

    // Extract token from current URL (could be backend URL)
    const queryParams = this.route.snapshot.queryParams;
    const paramMap = this.route.snapshot.paramMap;

    let token = queryParams['token'] ||
      paramMap.get('token') ||
      queryParams['resetToken'] ||
      paramMap.get('resetToken') || '';

    console.log('Extracted token:', token);

    // Also try to extract from URL hash or path
    if (!token) {
      const urlParams = new URLSearchParams(window.location.search);
      token = urlParams.get('token') || urlParams.get('resetToken') || '';
      console.log('Token from URL search:', token);
    }

    // Also try to extract from hash
    if (!token && window.location.hash) {
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      token = hashParams.get('token') || hashParams.get('resetToken') || '';
      console.log('Token from hash:', token);
    }

    if (token && token.length > 10) {
      console.log('Valid token found, redirecting to frontend reset page');
      // Redirect to proper frontend reset password page
      this.router.navigate(['/auth/reset-password'], {
        queryParams: { token: token }
      });
    } else {
      console.error('No valid token found in email link');
      this.error = 'Invalid or expired reset link. The link in your email may be pointing to the wrong server. Please request a new password reset.';
      this.loading = false;
    }
  }

  goToForgotPassword(): void {
    this.router.navigate(['/auth/forgot-password']);
  }
}
