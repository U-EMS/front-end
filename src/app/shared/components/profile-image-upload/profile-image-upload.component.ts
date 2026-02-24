import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { UserService, MessageResponse } from '../../../modules/students/services/user.service';

@Component({
  selector: 'app-profile-image-upload',
  templateUrl: './profile-image-upload.component.html',
  styleUrls: ['./profile-image-upload.component.css'],
  standalone: true,
  imports: [CommonModule]
})
export class ProfileImageUploadComponent {
  @Input() userId!: number;
  @Input() currentImageUrl?: string;
  @Input() size: 'small' | 'medium' | 'large' = 'medium';
  @Output() uploadSuccess = new EventEmitter<string>();
  @Output() uploadError = new EventEmitter<string>();

  isUploading = false;
  uploadProgress = 0;

  constructor(private userService: UserService) { }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files[0]) {
      const file = input.files[0];

      // Validate file type
      if (!file.type.startsWith('image/')) {
        this.uploadError.emit('Please select an image file');
        return;
      }

      // Validate file size (max 5MB)
      if (file.size > 5 * 1024 * 1024) {
        this.uploadError.emit('Image size must be less than 5MB');
        return;
      }

      this.uploadImage(file);
    }
  }

  private uploadImage(file: File): void {
    this.isUploading = true;
    this.uploadProgress = 0;

    this.userService.uploadProfileImage(this.userId, file).subscribe({
      next: (response: MessageResponse) => {
        this.isUploading = false;
        this.uploadProgress = 100;
        const newImageUrl = this.userService.getProfileImageUrl(this.userId);
        this.uploadSuccess.emit(newImageUrl);

        // Reset progress after a short delay
        setTimeout(() => {
          this.uploadProgress = 0;
        }, 1000);
      },
      error: (error) => {
        this.isUploading = false;
        this.uploadProgress = 0;
        const errorMessage = error.error?.message || 'Failed to upload image';
        this.uploadError.emit(errorMessage);
      }
    });
  }

  getSizeClass(): string {
    return `profile-image-${this.size}`;
  }

  getProfileImageUrl(): string {
    if (this.currentImageUrl) {
      return this.currentImageUrl;
    }
    return this.userService.getProfileImageUrl(this.userId);
  }
}
