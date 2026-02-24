import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { UserService } from '../../../services/user.service';
import { CvService } from '../../../../../core/services/cv.service';
import { ProfileImageUploadComponent } from '../../../../../shared/components/profile-image-upload/profile-image-upload.component';

@Component({
  selector: 'app-edit-profile-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule, ProfileImageUploadComponent],
  templateUrl: './edit-profile-dialog.component.html',
  styleUrls: ['./edit-profile-dialog.component.scss']
})
export class EditProfileDialogComponent {
  @Input() isVisible = false;
  @Input() userData: any = null;
  @Output() close = new EventEmitter<void>();
  @Output() profileUpdated = new EventEmitter<void>();

  formData = {
    fullName: '',
    phoneNumber: '',
    nationalNumber: '',
    grade: '',
    major: '',
    dateOfBirth: '',
    collageId: ''
  };

  loading = false;
  error: string | null = null;
  isFormValid = false;
  selectedCvFile: File | null = null;
  cvUploadProgress = 0;
  profileImageUploadSuccess = false;
  profileImageUploadError: string | null = null;

  constructor(
    private userService: UserService,
    private cvService: CvService
  ) { }

  ngOnInit(): void {
    if (this.isVisible && this.userData) {
      this.initializeFormData();
    }
  }

  ngOnChanges(): void {
    if (this.isVisible && this.userData) {
      this.initializeFormData();
    }
  }

  private initializeFormData(): void {
    if (this.userData) {
      this.formData = {
        fullName: this.userData.fullName || '',
        phoneNumber: this.userData.phoneNumber || '',
        nationalNumber: this.userData.nationalNumber || '',
        grade: this.userData.grade || '',
        major: this.userData.major || '',
        dateOfBirth: this.formatDateForInput(this.userData.dateOfBirth),
        collageId: this.userData.collageId || ''
      };
      this.validateForm();
    }
  }

  private formatDateForInput(dateString: string): string {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toISOString().split('T')[0]; // Format as YYYY-MM-DD
  }

  getCurrentDate(): string {
    return new Date().toISOString().split('T')[0];
  }

  getMinDate(): string {
    const today = new Date();
    const minDate = new Date(today.getFullYear() - 17, today.getMonth(), today.getDate());
    return minDate.toISOString().split('T')[0];
  }

  validateForm(): void {
    const fullNameValid = this.formData.fullName.trim().length > 0 && /^[A-Za-z\s]+$/.test(this.formData.fullName);
    const phoneValid = !this.formData.phoneNumber || /^[0-9]{11}$/.test(this.formData.phoneNumber);
    const nationalNumberValid = !this.formData.nationalNumber || /^[0-9]{16}$/.test(this.formData.nationalNumber);
    const gradeValid = !this.formData.grade || /^[0-9]+$/.test(this.formData.grade);
    const majorValid = !this.formData.major || /^[A-Za-z\s]+$/.test(this.formData.major);
    const dateValid = !this.formData.dateOfBirth || this.isAgeValid(this.formData.dateOfBirth);
    const collegeIdValid = !this.formData.collageId || /^[A-Za-z0-9]+$/.test(this.formData.collageId);

    this.isFormValid = fullNameValid && phoneValid && nationalNumberValid && gradeValid && majorValid && dateValid && collegeIdValid;
  }

  isAgeValid(dateString: string): boolean {
    if (!dateString) return true;
    const birthDate = new Date(dateString);
    const today = new Date();
    const age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();

    if (monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate())) {
      return age - 1 >= 17;
    }
    return age >= 17;
  }

  onInputChange(): void {
    this.validateForm();
  }

  updateProfile(): void {
    if (!this.userData?.id || !this.formData.fullName.trim()) {
      return;
    }

    this.loading = true;
    this.error = null;

    const updateData = {
      fullName: this.formData.fullName.trim(),
      phoneNumber: this.formData.phoneNumber.trim() || null,
      nationalNumber: this.formData.nationalNumber.trim() || null,
      grade: this.formData.grade.trim() || null,
      major: this.formData.major.trim() || null,
      dateOfBirth: this.formData.dateOfBirth || null,
      collageId: this.formData.collageId.trim() || null
    };

    // Update profile first
    this.userService.updateUserProfile(this.userData.id, updateData).subscribe({
      next: () => {
        // Then upload CV if selected
        if (this.selectedCvFile) {
          this.uploadCv();
        } else {
          this.loading = false;
          this.profileUpdated.emit();
          this.closeDialog();
        }
      },
      error: (err: any) => {
        console.error('Error updating profile:', err);
        this.error = 'Failed to update profile. Please try again.';
        this.loading = false;
      }
    });
  }

  onCvSelected(event: any): void {
    const file = event.target.files[0];
    if (file && file.type === 'application/pdf') {
      this.selectedCvFile = file;
    } else if (file) {
      alert('Please select a PDF file for your CV.');
      event.target.value = '';
    }
  }

  uploadCv(): void {
    if (!this.selectedCvFile || !this.userData?.id) {
      return;
    }

    console.log('Uploading CV for user:', this.userData.id, 'File:', this.selectedCvFile.name);

    this.cvService.uploadCv(this.userData.id, this.selectedCvFile).subscribe({
      next: (response) => {
        console.log('CV upload successful:', response);

        // Manually update user data with CV URL
        const cvUrl = this.cvService.getCvUrl(this.userData.id);
        this.userData.cvAttachment = cvUrl;

        console.log('Updated user CV URL:', cvUrl);

        this.loading = false;
        this.profileUpdated.emit();
        this.closeDialog();

        // Reload page after successful CV upload
        setTimeout(() => {
          window.location.reload();
        }, 500);
      },
      error: (err: any) => {
        console.error('Error uploading CV:', err);
        this.error = 'Failed to upload CV. Please try again.';
        this.loading = false;
      }
    });
  }

  downloadCurrentCv(): void {
    if (!this.userData?.id) {
      return;
    }

    this.cvService.getCv(this.userData.id).subscribe({
      next: (blob: Blob) => {
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${this.userData.fullName}_CV.pdf`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        window.URL.revokeObjectURL(url);
      },
      error: (err: any) => {
        console.error('Error downloading CV:', err);
        alert('Failed to download CV. Please try again.');
      }
    });
  }

  onProfileImageUploadSuccess(imageUrl: string): void {
    this.profileImageUploadSuccess = true;
    this.profileImageUploadError = null;

    // Update the user data with new profile image URL
    if (this.userData) {
      this.userData.profileImage = imageUrl;
    }

    // Clear success message after 3 seconds
    setTimeout(() => {
      this.profileImageUploadSuccess = false;
    }, 3000);
  }

  onProfileImageUploadError(error: string): void {
    this.profileImageUploadError = error;
    this.profileImageUploadSuccess = false;

    // Clear error message after 5 seconds
    setTimeout(() => {
      this.profileImageUploadError = null;
    }, 5000);
  }

  closeDialog(): void {
    this.isVisible = false;
    this.error = null;
    this.selectedCvFile = null;
    this.profileImageUploadSuccess = false;
    this.profileImageUploadError = null;
    this.close.emit();
  }

  getInitials(name: string): string {
    if (!name) return '';
    const parts = name.split(' ');
    if (parts.length > 1) {
      return parts[0].charAt(0).toUpperCase() + parts[1].charAt(0).toUpperCase();
    } else if (parts.length === 1) {
      return parts[0].charAt(0).toUpperCase();
    }
    return '';
  }

  getAvatarColor(name: string): string {
    const colors = [
      '#FF5733', '#33FF57', '#3357FF', '#FF33F6', '#F6FF33', '#33FFF6',
      '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD'
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash % colors.length);
    return colors[index];
  }
}
