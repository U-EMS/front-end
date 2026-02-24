import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProfileImageUploadComponent } from './profile-image-upload.component';

@Component({
  selector: 'app-profile-example',
  template: `
    <div class="example-container">
      <h3>Profile Image Upload Example</h3>
      
      <div class="example-section">
        <h4>Small Size</h4>
        <app-profile-image-upload
          [userId]="1"
          [size]="'small'"
          (uploadSuccess)="onUploadSuccess($event)"
          (uploadError)="onUploadError($event)">
        </app-profile-image-upload>
      </div>

      <div class="example-section">
        <h4>Medium Size</h4>
        <app-profile-image-upload
          [userId]="1"
          [size]="'medium'"
          (uploadSuccess)="onUploadSuccess($event)"
          (uploadError)="onUploadError($event)">
        </app-profile-image-upload>
      </div>

      <div class="example-section">
        <h4>Large Size</h4>
        <app-profile-image-upload
          [userId]="1"
          [size]="'large'"
          (uploadSuccess)="onUploadSuccess($event)"
          (uploadError)="onUploadError($event)">
        </app-profile-image-upload>
      </div>

      <div class="status-messages" *ngIf="successMessage || errorMessage">
        <div class="success" *ngIf="successMessage">
          {{ successMessage }}
        </div>
        <div class="error" *ngIf="errorMessage">
          {{ errorMessage }}
        </div>
      </div>
    </div>
  `,
  styles: [`
    .example-container {
      padding: 20px;
      max-width: 800px;
      margin: 0 auto;
    }

    .example-section {
      margin: 20px 0;
      padding: 15px;
      border: 1px solid #e5e7eb;
      border-radius: 8px;
    }

    .example-section h4 {
      margin: 0 0 15px 0;
      color: #374151;
    }

    .status-messages {
      margin-top: 20px;
    }

    .success {
      background-color: #d1fae5;
      color: #065f46;
      padding: 10px;
      border-radius: 4px;
      margin-bottom: 10px;
    }

    .error {
      background-color: #fee2e2;
      color: #991b1b;
      padding: 10px;
      border-radius: 4px;
      margin-bottom: 10px;
    }
  `],
  standalone: true,
  imports: [CommonModule, ProfileImageUploadComponent]
})
export class ProfileExampleComponent {
  successMessage: string | null = null;
  errorMessage: string | null = null;

  onUploadSuccess(imageUrl: string): void {
    this.successMessage = 'Profile image uploaded successfully!';
    this.errorMessage = null;
    
    // Clear success message after 3 seconds
    setTimeout(() => {
      this.successMessage = null;
    }, 3000);
  }

  onUploadError(error: string): void {
    this.errorMessage = error;
    this.successMessage = null;
    
    // Clear error message after 5 seconds
    setTimeout(() => {
      this.errorMessage = null;
    }, 5000);
  }
}
