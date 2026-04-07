import { Component, OnInit, Output, EventEmitter, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, ReactiveFormsModule, FormBuilder, FormGroup, Validators } from '@angular/forms';
import { ActivityService } from '../../../../core/services/activity.service';
import { UserService } from '../../../students/services/user.service';
import { User } from '../../../../core/models/user.model';
import { ApiService } from '../../../../core/services/api.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { ActivityCsvPreviewComponent } from '../activity-csv-preview/activity-csv-preview.component';
import { ActivitySkippedRowsModalComponent } from '../activity-skipped-rows-modal/activity-skipped-rows-modal.component';
import { ActivityCsvRow } from '../activity-csv-preview/activity-csv-row.model';

export interface ActivityCreateRequest {
  name: string;
  description: string;
  category: string;
  presidentId: number;
  webmanagerId?: number;
}

@Component({
  selector: 'app-activity-create',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, ActivityCsvPreviewComponent, ActivitySkippedRowsModalComponent],
  templateUrl: './activity-create.component.html',
})
export class ActivityCreateComponent implements OnInit {
  @Output() activityCreated = new EventEmitter<void>();
  @Output() dialogClosed = new EventEmitter<void>();
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  activityForm: FormGroup;
  loading = false;
  error: string | null = null;

  // Activity Import properties
  importing = false;
  importResult: any = null;
  importError: string | null = null;
  private destroy$ = new Subject<void>();

  // CSV Preview properties
  showCsvPreview = false;
  csvRows: ActivityCsvRow[] = [];
  skippedRows: any[] = [];
  showSkippedRowsModal = false;
  categories = [
    { name: 'Technology', value: 'technology' },
    { name: 'Sports', value: 'sports' },
    { name: 'Arts', value: 'arts' },
    { name: 'Academic', value: 'academic' },
    { name: 'Social', value: 'social' },
    { name: 'Cultural', value: 'cultural' }
  ];
  students: User[] = [];
  studentsLoading = false;

  constructor(
    private fb: FormBuilder,
    private activityService: ActivityService,
    private userService: UserService,
    private apiService: ApiService
  ) {
    this.activityForm = this.fb.group({
      name: ['', [Validators.required, Validators.minLength(3)]],
      description: ['', [Validators.required, Validators.minLength(10)]],
      category: ['technology', Validators.required],
      presidentId: [null, Validators.required],
      webmanagerId: [null] // Optional field
    });
  }

  ngOnInit(): void {
    this.loadStudents();
  }

  loadStudents(): void {
    this.studentsLoading = true;
    this.userService.getStudents().subscribe({
      next: (students) => {
        this.students = students;
        this.studentsLoading = false;
      },
      error: (error) => {
        console.error('Error loading students:', error);
        this.error = 'Failed to load students. Please try again.';
        this.studentsLoading = false;
      }
    });
  }

  onSubmit(): void {
    if (this.activityForm.invalid) {
      this.markFormGroupTouched(this.activityForm);
      return;
    }

    this.loading = true;
    this.error = null;

    const activityData: ActivityCreateRequest = {
      name: this.activityForm.value.name,
      description: this.activityForm.value.description,
      category: this.activityForm.value.category,
      presidentId: this.activityForm.value.presidentId,
      webmanagerId: this.activityForm.value.webmanagerId || undefined
    };

    this.activityService.createActivity(activityData).subscribe({
      next: () => {
        this.loading = false;
        this.activityCreated.emit();
        this.closeDialog();
      },
      error: (err) => {
        this.loading = false;
        this.error = err.error?.message || 'Failed to create activity. Please try again.';
      }
    });
  }

  closeDialog(): void {
    this.dialogClosed.emit();
  }

  private markFormGroupTouched(formGroup: FormGroup): void {
    Object.values(formGroup.controls).forEach(control => {
      control.markAsTouched();
      if (control instanceof FormGroup) {
        this.markFormGroupTouched(control);
      }
    });
  }

  get name() { return this.activityForm.get('name'); }
  get description() { return this.activityForm.get('description'); }
  get category() { return this.activityForm.get('category'); }
  get presidentId() { return this.activityForm.get('presidentId'); }
  get webmanagerId() { return this.activityForm.get('webmanagerId'); }

  // Activity Skipped Rows Modal Methods
  viewSkippedRows(): void {
    this.showSkippedRowsModal = true;
  }

  onSkippedRowsModalClose(): void {
    this.showSkippedRowsModal = false;
  }

  onSkippedRowsImportComplete(): void {
    // Import completed successfully
    console.log('Skipped rows import completed');
  }

  onSkippedRowsImport(selectedSkippedRows: any[]): void {
    console.log('Re-importing skipped activities:', selectedSkippedRows.length);

    if (selectedSkippedRows.length === 0) {
      this.importError = 'No rows selected for re-import';
      return;
    }

    // Convert skipped rows to ActivityCsvRow format
    const csvRows: ActivityCsvRow[] = selectedSkippedRows.map(row => ({
      rowNumber: row.rowNumber,
      data: {
        name: row.activityName || row.name,
        description: row.description,
        category: row.category,
        presidentCollageId: row.presidentCollageId,
        webManagerCollageId: row.webManagerCollageId || ''
      },
      valid: true, // Assume valid after editing
      editing: false
    }));

    // Create CSV from selected skipped rows
    const csvContent = this.createActivityCsvFromRows(csvRows);
    const blob = new Blob([csvContent], { type: 'text/csv' });

    // Create a FormData and upload selected skipped rows
    const formData = new FormData();
    const fileName = `skipped-activities-${Date.now()}.csv`;
    formData.append('file', blob, fileName);

    this.importing = true;
    this.importError = null;

    this.apiService.post('/admin/student-activities/import', formData).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (response: any) => {
        console.log('Skipped activities re-import successful:', response);
        this.importResult = response;
        this.importing = false;

        // Update skipped rows with new results
        if (response.skippedRows > 0) {
          this.skippedRows = response.results?.filter((r: any) => r.status === 'SKIPPED') || [];
        } else {
          this.skippedRows = [];
        }

        // Close modal and refresh activities list
        this.showSkippedRowsModal = false;
        this.activityCreated.emit();

        // Reset loading state in skipped rows modal
        // Note: This would require passing a reference or using a service
      },
      error: (error: any) => {
        console.error('Skipped activities re-import failed:', error);
        this.importError = error.error?.message || 'Failed to re-import skipped activities';
        this.importing = false;
      }
    });
  }

  // Activity Import Methods
  downloadTemplate(): void {
    // Create CSV content
    const csvContent = `name,description,category,presidentCollageId,webManagerCollageId
Robotics Club,Student activity focused on robotics projects and competitions,Technical,20230001,20230050
Photography Society,Student activity for photography workshops and campus coverage,Creative,20230002,
Debate Team,Competitive debate and public speaking activities,Academic,20230003,20230051`;

    // Create blob with CSV MIME type
    const blob = new Blob([csvContent], { type: 'text/csv' });

    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'student-activity-import-template.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    window.URL.revokeObjectURL(url);
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (input.files && input.files.length > 0) {
      const file = input.files[0];
      if (file.type === 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' ||
        file.type === 'application/vnd.ms-excel' ||
        file.type === 'text/csv' ||
        file.name.endsWith('.xlsx') ||
        file.name.endsWith('.xls') ||
        file.name.endsWith('.csv')) {
        this.parseActivityCsvFile(file);
      } else {
        this.importError = 'Please select a valid file (.xlsx, .xls, or .csv)';
        setTimeout(() => {
          this.importError = null;
        }, 5000);
      }
    }
  }

  parseActivityCsvFile(file: File): void {
    const reader = new FileReader();
    reader.onload = (e) => {
      const csvText = e.target?.result as string;
      this.csvRows = this.parseActivityCsv(csvText);
      this.showCsvPreview = true;
    };
    reader.readAsText(file);
  }

  parseActivityCsv(csvText: string): ActivityCsvRow[] {
    const lines = csvText.split('\n').filter(line => line.trim());
    const headers = lines[0].split(',').map(h => h.trim());

    return lines.slice(1).map((line, index) => {
      const values = line.split(',').map(v => v.trim());
      const rowData: ActivityCsvRow = {
        rowNumber: index + 2,
        data: {
          name: values[0] || '',
          description: values[1] || '',
          category: values[2] || '',
          presidentCollageId: values[3] || '',
          webManagerCollageId: values[4] || ''
        },
        valid: true,
        editing: false
      };

      // Validate row
      this.validateActivityRow(rowData);
      return rowData;
    });
  }

  validateActivityRow(row: ActivityCsvRow): void {
    const data = row.data;
    row.valid = !!(data.name && data.description && data.category && data.presidentCollageId);
  }

  createActivityCsvFromRows(rows: ActivityCsvRow[]): string {
    const headers = 'name,description,category,presidentCollageId,webManagerCollageId';
    const csvRows = rows.map(row =>
      `"${row.data.name}","${row.data.description}","${row.data.category}","${row.data.presidentCollageId}","${row.data.webManagerCollageId || ''}"`
    ).join('\n');
    return `${headers}\n${csvRows}`;
  }

  onCsvPreviewClose(): void {
    this.showCsvPreview = false;
    this.csvRows = [];
  }

  onCsvPreviewImport(selectedRows: ActivityCsvRow[]): void {
    console.log('Importing selected activities:', selectedRows.length);

    if (selectedRows.length === 0) {
      this.importError = 'No rows selected for import';
      return;
    }

    // Create CSV from selected rows
    const csvContent = this.createActivityCsvFromRows(selectedRows);
    const blob = new Blob([csvContent], { type: 'text/csv' });

    // Create a FormData and upload selected rows
    const formData = new FormData();
    const fileName = `selected-activities-${Date.now()}.csv`;
    formData.append('file', blob, fileName);

    this.importing = true;
    this.importError = null;

    this.apiService.post('/admin/student-activities/import', formData).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (response: any) => {
        console.log('Selected activities import successful:', response);
        this.importResult = response;
        this.importing = false;

        // Store skipped rows for viewing
        if (response.skippedRows > 0) {
          this.skippedRows = response.results?.filter((r: any) => r.status === 'SKIPPED') || [];
        }

        // Close preview and refresh activities list
        this.showCsvPreview = false;
        this.activityCreated.emit();
      },
      error: (error: any) => {
        console.error('Selected activities import failed:', error);
        this.importError = error.error?.message || 'Failed to import selected activities';
        this.importing = false;
      }
    });
  }

  uploadActivityFile(file: File): void {
    this.importing = true;
    this.importError = null;
    this.importResult = null;

    const formData = new FormData();
    formData.append('file', file);

    console.log('Uploading activity file:', file.name);

    this.apiService.post('/admin/student-activities/import', formData).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (response: any) => {
        console.log('Activity import successful:', response);
        this.importResult = response;
        this.importing = false;

        // Notify parent component to refresh activities list
        this.activityCreated.emit();

        // Clear file input
        if (this.fileInput) {
          this.fileInput.nativeElement.value = '';
        }
      },
      error: (error: any) => {
        console.error('Activity import failed:', error);
        this.importError = error.error?.message || 'Failed to import activity file';
        this.importing = false;

        // Clear file input
        if (this.fileInput) {
          this.fileInput.nativeElement.value = '';
        }
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
