import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../../core/services/auth.service';
import { ReactiveFormsModule } from '@angular/forms';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-reset-password',
  templateUrl: './reset-password.component.html',
  styleUrls: ['./reset-password.component.scss'],
  imports: [ReactiveFormsModule, CommonModule]
})
export class ResetPasswordComponent implements OnInit {
  resetPasswordForm!: FormGroup;
  loading = false;
  submitted = false;
  error = '';
  success = '';
  token = '';
  isTokenValid = false;
  tokenValidated = false;

  constructor(
    private formBuilder: FormBuilder,
    private authService: AuthService,
    private router: Router,
    private route: ActivatedRoute
  ) { }

  ngOnInit(): void {
    console.log('ResetPasswordComponent initialized');

    this.resetPasswordForm = this.formBuilder.group({
      newPassword: ['', [Validators.required, Validators.minLength(6)]],
      confirmPassword: ['', Validators.required]
    }, {
      validator: this.mustMatch('newPassword', 'confirmPassword')
    });

    // Get token from URL parameters (from email links)
    const queryParams = this.route.snapshot.queryParams;
    const paramMap = this.route.snapshot.paramMap;

    console.log('Query params:', queryParams);
    console.log('Param map:', paramMap);

    // Try multiple ways to get the token
    this.token = queryParams['token'] ||
      paramMap.get('token') ||
      queryParams['resetToken'] ||
      paramMap.get('resetToken') || '';

    console.log('Extracted token:', this.token);
    console.log('Full URL:', window.location.href);

    if (this.token && this.token.length > 10) {
      console.log('Valid token found, proceeding with reset');
      this.validateToken();
    } else {
      console.error('No valid token found in URL');
      console.log('Available params:', Object.keys(queryParams));
      this.error = 'Invalid reset link. Please request a new password reset or use the Account Activation flow.';
    }
  }

  get f() { return this.resetPasswordForm.controls; }

  mustMatch(controlName: string, matchingControlName: string) {
    return (formGroup: FormGroup) => {
      const control = formGroup.controls[controlName];
      const matchingControl = formGroup.controls[matchingControlName];

      if (matchingControl.errors && !matchingControl.errors['mustMatch']) {
        return;
      }

      if (control.value !== matchingControl.value) {
        matchingControl.setErrors({ mustMatch: true });
      } else {
        matchingControl.setErrors(null);
      }
    };
  }

  validateToken(): void {
    this.authService.validateResetToken(this.token).subscribe({
      next: (response) => {
        this.isTokenValid = response.valid;
        this.tokenValidated = true;
        if (!this.isTokenValid) {
          this.error = 'This reset link has expired or is invalid. Please request a new password reset.';
        }
      },
      error: (error) => {
        this.error = 'Invalid reset token. Please request a new password reset.';
        this.tokenValidated = true;
      }
    });
  }

  navigateToLogin(): void {
    this.router.navigate(['/auth/login']);
  }

  onSubmit(): void {
    this.submitted = true;
    this.error = '';
    this.success = '';

    if (this.resetPasswordForm.invalid || !this.isTokenValid) {
      return;
    }

    this.loading = true;

    this.authService.resetPassword(this.token, this.f['newPassword'].value, this.f['confirmPassword'].value).subscribe({
      next: () => {
        this.success = 'Password reset successfully! Redirecting to login...';
        this.loading = false;
        setTimeout(() => {
          this.router.navigate(['/auth/login']);
        }, 2000);
      },
      error: (error) => {
        this.error = error.message || 'Failed to reset password. Please try again.';
        this.loading = false;
      }
    });
  }
}
