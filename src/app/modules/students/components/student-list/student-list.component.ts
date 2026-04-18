import { Component, OnInit, OnDestroy, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { User } from '../../../../core/models/user.model';
import { UserService } from '../../services/user.service';
import { ApiService } from '../../../../core/services/api.service';
import { RoleService, CurrentUserRolesResponse } from '../../../../core/services/role.service';
import { AuthService } from '../../../../core/services/auth.service';
import { CacheManagerService } from '../../../../core/services/cache-manager.service';
import { HeaderComponent } from '../../../../shared/components/header/header.component';
import { CsvPreviewComponent } from '../csv-preview/csv-preview.component';
import { StudentSkippedRowsModalComponent } from '../student-skipped-rows-modal/student-skipped-rows-modal.component';
import { CsvRow, CsvRowData } from '../csv-preview/csv-row.model';

interface CsvImportResponse {
  totalRows: number;
  createdRows: number;
  skippedRows: number;
  results?: Array<{
    rowNumber: number;
    email: string;
    collageId: string;
    status: string;
    errorMessage: string;
  }>;
  [key: string]: any;
}

@Component({
  selector: 'app-student-list',
  standalone: true,
  imports: [CommonModule, FormsModule, HeaderComponent, CsvPreviewComponent, StudentSkippedRowsModalComponent],
  providers: [UserService],
  templateUrl: './student-list.component.html'
})
export class StudentListComponent implements OnInit, OnDestroy {
  students: User[] = [];
  allStudents: User[] = [];
  loading = true;
  error: string | null = null;
  searchTerm: string = '';
  private destroy$ = new Subject<void>();
  profileImageBlobUrls: { [key: number]: string } = {};

  // Admin properties
  isAdmin = false;
  loadingRoles = false;

  // CSV Import properties
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;
  importing = false;
  importResult: any = null;
  importError: string | null = null;
  showCsvPreview = false;
  csvRows: CsvRow[] = [];
  skippedRows: any[] = [];
  showSkippedRowsModal = false;

  constructor(
    private userService: UserService,
    private router: Router,
    private apiService: ApiService,
    private roleService: RoleService,
    private authService: AuthService,
    private cacheManager: CacheManagerService
  ) { }

  ngOnInit(): void {
    this.loadStudents();
    this.loadAdminStatus();
  }

  loadAdminStatus(): void {
    this.loadingRoles = true;
    this.roleService.getCurrentUserRoles().subscribe({
      next: (roleData) => {
        this.isAdmin = roleData.isAdmin;
        this.loadingRoles = false;
      },
      error: (err) => {
        console.error('Error checking admin status:', err);
        this.isAdmin = false;
        this.loadingRoles = false;
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
    // Cleanup blob URLs
    Object.values(this.profileImageBlobUrls).forEach(url => {
      URL.revokeObjectURL(url);
    });
  }

  loadStudents(): void {
    console.log('StudentListComponent: Starting to load students...');
    this.loading = true;
    this.error = null;

    this.userService.getPublicStudents().pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (students) => {
        console.log('Received students data:', students);
        this.allStudents = students;
        this.students = this.filterStudents(students);

        // Load profile images for each student
        students.forEach(student => {
          if (student.id) {
            this.loadProfileImage(student.id);
          }
        });

        this.loading = false;
      },
      error: (error) => {
        console.error('Error loading students:', error);
        this.error = 'Failed to load students';
        this.loading = false;
      }
    });
  }

  onSearchChange(): void {
    this.students = this.filterStudents(this.allStudents);
  }

  private filterStudents(students: User[]): User[] {
    const currentUser = this.authService.getCurrentUser();
    let filteredStudents = students;

    // Exclude current user from the list
    if (currentUser) {
      filteredStudents = students.filter(student => student.id !== currentUser.id);
    }

    if (!this.searchTerm.trim()) {
      return filteredStudents;
    }

    const searchLower = this.searchTerm.toLowerCase();
    return filteredStudents.filter(student =>
      (student.fullName?.toLowerCase() || '').includes(searchLower) ||
      (student.email?.toLowerCase() || '').includes(searchLower) ||
      (student.grade?.toLowerCase() || '').includes(searchLower)
    );
  }

  viewStudentProfile(student: User): void {
    this.router.navigate(['/students', student.id]);
  }

  loadProfileImage(userId: number): void {
    if (!this.profileImageBlobUrls[userId]) {
      this.userService.getProfileImageBlobUrl(userId).subscribe({
        next: (blobUrl) => {
          this.profileImageBlobUrls[userId] = blobUrl;
        },
        error: (error) => {
          console.error('Error loading profile image:', error);
          // Keep using default avatar on error
        }
      });
    }
  }

  getProfileImageUrl(userId: number): string {
    // First try loaded blob URL
    if (this.profileImageBlobUrls[userId]) {
      return this.profileImageBlobUrls[userId];
    }

    // Then try student's profile image URL
    const student = this.allStudents.find(s => s.id === userId);
    if (student?.profileImage) {
      return student.profileImage;
    }

    // Finally, use the default avatar
    return '/images/default-avatar.svg';
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    // If image fails to load, set it to default avatar
    if (img.src !== '/images/default-avatar.svg') {
      img.src = '/images/default-avatar.svg';
    }
  }

  // CSV Import Methods
  downloadTemplate(): void {
    const csvContent = `fullName,email,collageId,major,grade,phoneNumber,nationalNumber,dateOfBirth
Ahmed Mohamed,ahmed.student@ems.com,20240001,Computer Science,Third Year,01012345678,29801011234567,2002-01-01
Sara Ali,sara.student@ems.com,20240002,Information Systems,Second Year,01012345679,29802021234567,2003-02-02`;

    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'student-import-template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      if (file.type === 'text/csv' || file.name.endsWith('.csv')) {
        this.parseCsvFile(file);
      } else {
        this.importError = 'Please select a valid CSV file';
        setTimeout(() => {
          this.importError = null;
        }, 5000);
      }
    }
  }

  parseCsvFile(file: File): void {
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      const rows = this.parseCsvText(text);
      this.csvRows = rows;
      this.showCsvPreview = true;
    };
    reader.onerror = () => {
      this.importError = 'Failed to read CSV file';
    };
    reader.readAsText(file);
  }

  parseCsvText(text: string): CsvRow[] {
    const lines = text.split('\n').filter(line => line.trim());
    const headers = lines[0]?.split(',').map(h => h.trim());

    const rows: CsvRow[] = [];

    for (let i = 1; i < lines.length; i++) {
      const values = lines[i].split(',').map(v => v.trim());
      const rowData: CsvRowData = {};

      headers.forEach((header, index) => {
        rowData[header as keyof CsvRowData] = values[index] || '';
      });

      const csvRow: CsvRow = {
        rowNumber: i,
        data: rowData,
        valid: false,
        editing: false
      };

      this.validateCsvRow(csvRow);
      rows.push(csvRow);
    }

    return rows;
  }

  validateCsvRow(row: CsvRow): void {
    const { fullName, email, collageId } = row.data;
    row.valid = !!(fullName && email && collageId && email.includes('@'));
    row.error = row.valid ? '' : 'Missing required fields (fullName, email, collageId)';
  }

  uploadCsvFile(file: File): void {
    this.importing = true;
    this.importError = null;
    this.importResult = null;

    const formData = new FormData();

    // Create CSV from valid rows only
    const validRows = this.csvRows.filter(row => row.valid);
    const csvContent = this.createCsvFromRows(validRows);
    const blob = new Blob([csvContent], { type: 'text/csv' });
    formData.append('file', blob, file.name);

    console.log('Uploading CSV file with', validRows.length, 'valid rows');

    this.apiService.post('/admin/students/import', formData).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (response: any) => {
        console.log('CSV import successful:', response);
        this.importResult = response;
        this.importing = false;

        // Store skipped rows for viewing
        if (response.skippedRows > 0) {
          this.skippedRows = response.results?.filter((r: any) => r.status === 'SKIPPED') || [];
        }

        // Close preview and refresh students list
        this.showCsvPreview = false;
        this.userService.clearCacheAfterMutation();
        this.loadStudents();

        // Clear file input
        if (this.fileInput) {
          this.fileInput.nativeElement.value = '';
        }
      },
      error: (error) => {
        console.error('CSV import failed:', error);
        this.importError = error.error?.message || 'Failed to import CSV file';
        this.importing = false;

        // Clear file input
        if (this.fileInput) {
          this.fileInput.nativeElement.value = '';
        }
      }
    });
  }


  createCsvFromRows(rows: CsvRow[]): string {
    const headers = ['fullName', 'email', 'collageId', 'major', 'grade', 'phoneNumber', 'nationalNumber', 'dateOfBirth'];
    const csvLines = [headers.join(',')];

    rows.forEach(row => {
      const values = [
        row.data.fullName || '',
        row.data.email || '',
        row.data.collageId || '',
        row.data.major || '',
        row.data.grade || '',
        row.data.phoneNumber || '',
        row.data.nationalNumber || '',
        row.data.dateOfBirth || ''
      ];
      csvLines.push(values.join(','));
    });

    return csvLines.join('\n');
  }

  // CSV Preview Event Handlers
  onCsvPreviewClose(): void {
    this.showCsvPreview = false;
    this.csvRows = [];
    if (this.fileInput) {
      this.fileInput.nativeElement.value = '';
    }
  }

  onCsvPreviewImport(selectedRows: CsvRow[]): void {
    console.log('Importing selected rows from preview:', selectedRows.length);

    if (selectedRows.length === 0) {
      this.importError = 'No rows selected for import';
      return;
    }

    // Create CSV from selected rows
    const csvContent = this.createCsvFromRows(selectedRows);
    const blob = new Blob([csvContent], { type: 'text/csv' });

    // Create a FormData and upload the selected rows
    const formData = new FormData();
    const fileName = `selected-rows-${Date.now()}.csv`;
    formData.append('file', blob, fileName);

    this.importing = true;
    this.importError = null;
    this.importResult = null;

    this.apiService.post('/admin/students/import', formData).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (response: any) => {
        console.log('Selected rows import successful:', response);
        this.importResult = response;
        this.importing = false;

        // Store skipped rows for viewing
        if (response.skippedRows > 0) {
          this.skippedRows = response.results?.filter((r: any) => r.status === 'SKIPPED') || [];
        }

        // Close preview and refresh students list
        this.showCsvPreview = false;
        this.userService.clearCacheAfterMutation();
        this.loadStudents();

        // Clear file input
        if (this.fileInput) {
          this.fileInput.nativeElement.value = '';
        }
      },
      error: (error) => {
        console.error('Selected rows import failed:', error);
        this.importError = error.error?.message || 'Failed to import selected rows';
        this.importing = false;

        // Clear file input
        if (this.fileInput) {
          this.fileInput.nativeElement.value = '';
        }
      }
    });
  }

  // Skipped Rows Modal Methods
  viewSkippedRows(): void {
    this.showSkippedRowsModal = true;
  }

  onSkippedRowsModalClose(): void {
    this.showSkippedRowsModal = false;
  }

  onSkippedRowsImport(selectedSkippedRows: any[]): void {
    console.log('Re-importing skipped rows:', selectedSkippedRows.length);

    if (selectedSkippedRows.length === 0) {
      this.importError = 'No rows selected for re-import';
      return;
    }

    // Convert skipped rows to CsvRow format
    const csvRows: CsvRow[] = selectedSkippedRows.map(row => ({
      rowNumber: row.rowNumber,
      data: {
        fullName: row.full_name || row.fullName || '',
        email: row.email,
        collageId: row.collageId,
        major: '',
        grade: '',
        phoneNumber: '',
        nationalNumber: '',
        dateOfBirth: ''
      },
      valid: true, // Assume valid after editing
      editing: false
    }));

    // Create CSV from selected skipped rows
    const csvContent = this.createCsvFromRows(csvRows);
    const blob = new Blob([csvContent], { type: 'text/csv' });

    // Create a FormData and upload selected skipped rows
    const formData = new FormData();
    const fileName = `skipped-rows-${Date.now()}.csv`;
    formData.append('file', blob, fileName);

    this.importing = true;
    this.importError = null;

    this.apiService.post('/admin/students/import', formData).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (response: any) => {
        console.log('Skipped rows re-import successful:', response);
        this.importResult = response;
        this.importing = false;

        // Update skipped rows with new results
        if (response.skippedRows > 0) {
          this.skippedRows = response.results?.filter((r: any) => r.status === 'SKIPPED') || [];
        } else {
          this.skippedRows = [];
        }

        // Close modal and refresh students list
        this.showSkippedRowsModal = false;
        this.userService.clearCacheAfterMutation();
        this.loadStudents();
      },
      error: (error) => {
        console.error('Skipped rows re-import failed:', error);
        this.importError = error.error?.message || 'Failed to re-import skipped rows';
        this.importing = false;
      }
    });
  }

}
