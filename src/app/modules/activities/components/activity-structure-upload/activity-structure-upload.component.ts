import { Component, Input, Output, EventEmitter, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../../../core/services/api.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { ActivityStructureCsvPreviewComponent } from '../activity-structure-csv-preview/activity-structure-csv-preview.component';
import { ActivityStructureSkippedRowsModalComponent } from '../activity-structure-skipped-rows-modal/activity-structure-skipped-rows-modal.component';
import { ActivityStructureCsvRow } from '../activity-structure-csv-preview/activity-structure-csv-row.model';

@Component({
  selector: 'app-activity-structure-upload',
  standalone: true,
  imports: [CommonModule, FormsModule, ActivityStructureCsvPreviewComponent, ActivityStructureSkippedRowsModalComponent],
  templateUrl: './activity-structure-upload.component.html'
})
export class ActivityStructureUploadComponent {
  @Input() activityId: number = 0;
  @Input() activityName: string = '';
  @Output() close = new EventEmitter<void>();
  @Output() structureUploaded = new EventEmitter<void>();
  @Output() importComplete = new EventEmitter<void>();
  @ViewChild('fileInput') fileInput!: ElementRef<HTMLInputElement>;

  // Upload properties
  importing = false;
  parsingFile = false;
  importResult: any = null;
  importError: string | null = null;
  private destroy$ = new Subject<void>();

  // CSV Preview properties
  showCsvPreview = false;
  csvRows: ActivityStructureCsvRow[] = [];
  skippedRows: any[] = [];
  showSkippedRowsModal = false;
  selectedSkippedRowsCount = 0;
  selectedRowsCount = 0;

  constructor(private apiService: ApiService) { }

  closeDialog(): void {
    this.close.emit();
  }

  // Activity Structure Upload Methods
  downloadTemplate(): void {
    // Create CSV content for activity structure template
    const csvContent = `committeeName,committeeDescription,directorCollageId,directorPositionName,directorJobDescription,headCollageId,memberCollageIds
Media Committee,Handles media coverage and content creation,,,Optional - Director ID,Optional - Director Position,Optional - Director Job Description,20230120,"20230121,20230122,20230123"
Operations Committee,Handles event logistics and execution,,,Optional - Director ID,Optional - Director Position,Optional - Director Job Description,20230124,"20230125,20230126"
Technical Committee,Manages technical aspects and equipment,,,Optional - Director ID,Optional - Director Position,Optional - Director Job Description,20230127,"20230128,20230129"`;

    // Create blob with CSV MIME type and BOM for Excel compatibility
    const BOM = '\uFEFF';
    const blob = new Blob([BOM + csvContent], { type: 'text/csv;charset=utf-8' });

    // Create download link
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'activity-structure-template.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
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
        this.parsingFile = true;
        this.importError = null;
        this.parseActivityStructureCsvFile(file);
      } else {
        this.importError = 'Please select a valid file (.xlsx, .xls, or .csv)';
        setTimeout(() => {
          this.importError = null;
        }, 5000);
      }
    }
  }

  parseActivityStructureCsvFile(file: File): void {
    const reader = new FileReader();
    reader.onload = (e) => {
      const csvText = e.target?.result as string;
      this.csvRows = this.parseActivityStructureCsv(csvText);
      this.parsingFile = false;
      this.selectedRowsCount = 0;
      this.showCsvPreview = true;
    };
    reader.readAsText(file);
  }

  parseActivityStructureCsv(csvText: string): ActivityStructureCsvRow[] {
    const lines = csvText.split('\n').filter(line => line.trim());
    const headers = lines[0].split(',').map(h => h.trim());

    return lines.slice(1).map((line, index) => {
      const values = line.split(',').map(v => v.trim().replace(/^"|"$/g, ''));
      const rowData = {
        committeeName: values[0] || '',
        committeeDescription: values[1] || '',
        directorCollageId: values[2] || '',
        directorPositionName: values[3] || '',
        directorJobDescription: values[4] || '',
        headCollageId: values[5] || '',
        memberCollageIds: values[6] || ''
      };

      const row: ActivityStructureCsvRow = {
        rowNumber: index + 2, // +2 because we skip header and start from row 2
        data: rowData,
        valid: true,
        editing: false
      };

      // Validate row
      this.validateActivityStructureRow(row);
      return row;
    });
  }

  validateActivityStructureRow(row: ActivityStructureCsvRow): void {
    const data = row.data;

    // Check if any director field is provided
    const hasAnyDirectorField = !!(data.directorCollageId || data.directorPositionName || data.directorJobDescription);

    // If any director field is provided, all must be provided
    const directorFieldsValid = !hasAnyDirectorField || !!(
      data.directorCollageId &&
      data.directorPositionName &&
      data.directorJobDescription
    );

    row.valid = !!(
      data.committeeName &&
      data.committeeDescription &&
      data.headCollageId &&
      directorFieldsValid
    );
  }

  createActivityStructureCsvFromRows(rows: ActivityStructureCsvRow[]): string {
    const headers = 'committeeName,committeeDescription,directorCollageId,directorPositionName,directorJobDescription,headCollageId,memberCollageIds';
    const csvRows = rows.map(row =>
      `"${row.data.committeeName}","${row.data.committeeDescription}","${row.data.directorCollageId}","${row.data.directorPositionName}","${row.data.directorJobDescription}","${row.data.headCollageId}","${row.data.memberCollageIds || ''}"`
    ).join('\n');
    return `${headers}\n${csvRows}`;
  }

  onCsvPreviewClose(): void {
    this.showCsvPreview = false;
    this.csvRows = [];
    this.selectedRowsCount = 0;
  }

  onSelectionChange(count: number): void {
    this.selectedRowsCount = count;
  }

  onCsvPreviewImport(selectedRows: ActivityStructureCsvRow[]): void {
    console.log('Importing selected activity structure:', selectedRows.length);

    if (selectedRows.length === 0) {
      this.importError = 'No rows selected for import';
      return;
    }

    this.importing = true;
    this.importError = null;

    // Create CSV content from selected rows
    const csvContent = this.createActivityStructureCsvFromRows(selectedRows);
    const blob = new Blob([csvContent], { type: 'text/csv' });

    // Create a FormData and upload
    const formData = new FormData();
    const fileName = `activity-structure-${Date.now()}.csv`;
    formData.append('file', blob, fileName);

    this.apiService.post(`/student-activities/${this.activityId}/structure/import`, formData).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (response: any) => {
        console.log('Activity structure import successful:', response);
        console.log('Response processedRows:', response.processedRows);
        console.log('Response skippedRows:', response.skippedRows);
        console.log('Response totalRows:', response.totalRows);

        this.importResult = response;
        this.importing = false;

        // Store skipped rows for viewing
        const skippedCount = response.skippedRows || 0;
        console.log('Skipped count:', skippedCount);
        console.log('Response results:', response.results);
        if (skippedCount > 0 && response.results && Array.isArray(response.results)) {
          // Convert API results to our skipped rows format
          this.skippedRows = response.results
            .filter((r: any) => r.status === 'SKIPPED')
            .map((r: any) => ({
              rowNumber: r.rowNumber,
              committeeName: r.committeeName || 'Unknown',
              committeeDescription: r.committeeDescription || 'Unknown',
              directorCollageId: r.directorCollageId || 'Unknown',
              directorPositionName: r.directorPositionName || 'Unknown',
              directorJobDescription: r.directorJobDescription || 'Unknown',
              headCollageId: r.headCollageId || 'Unknown',
              memberCollageIds: r.memberCollageIds || '',
              status: 'SKIPPED',
              errorMessage: r.errorMessage || 'Row was skipped during import'
            }));
        } else {
          this.skippedRows = [];
        }

        // Close preview but keep dialog open to show results
        this.showCsvPreview = false;
        // Don't emit structureUploaded yet - let user see results first
      },
      error: (error: any) => {
        console.error('Activity structure import failed:', error);
        this.importError = error.error?.message || 'Failed to import activity structure';
        this.importing = false;
      }
    });
  }

  // Activity Structure Skipped Rows Modal Methods
  onDone(): void {
    this.structureUploaded.emit();
  }

  viewSkippedRows(): void {
    this.showSkippedRowsModal = true;
  }

  onSkippedRowsImportComplete(): void {
    this.importing = false;
    this.showSkippedRowsModal = false;

    const importedCount = this.selectedSkippedRowsCount || 0;
    this.skippedRows = [];
    this.selectedSkippedRowsCount = 0;

    // Show success message for re-import
    this.importResult = {
      message: 'Activity structure re-import completed successfully!',
      importedCount: importedCount,
      skippedCount: 0
    };

    setTimeout(() => {
      this.importResult = null;
    }, 5000);
  }

  onSkippedRowsModalClose(): void {
    this.showSkippedRowsModal = false;
  }

  onSkippedRowsImport(selectedSkippedRows: any[]): void {
    console.log('Re-importing skipped activity structure:', selectedSkippedRows.length);

    if (selectedSkippedRows.length === 0) {
      this.importError = 'No rows selected for re-import';
      return;
    }

    this.selectedSkippedRowsCount = selectedSkippedRows.length;
    this.importing = true; // Set loading state

    // Convert skipped rows to ActivityStructureCsvRow format
    const csvRows: ActivityStructureCsvRow[] = selectedSkippedRows.map(row => ({
      rowNumber: row.rowNumber,
      data: {
        committeeName: row.committeeName,
        committeeDescription: row.committeeDescription,
        directorCollageId: row.directorCollageId,
        directorPositionName: row.directorPositionName,
        directorJobDescription: row.directorJobDescription,
        headCollageId: row.headCollageId,
        memberCollageIds: row.memberCollageIds
      },
      valid: true,
      editing: false
    }));

    // Create CSV content and upload
    const csvContent = this.createActivityStructureCsvFromRows(csvRows);
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const formData = new FormData();
    formData.append('file', blob, 'activity-structure.csv');

    this.apiService.post(`/student-activities/${this.activityId}/structure/import`, formData).pipe(
      takeUntil(this.destroy$)
    ).subscribe({
      next: (response: any) => {
        console.log('Activity structure re-import successful:', response);
        this.importResult = response;
        this.importing = false; // Reset loading state

        // Store skipped rows for viewing
        const skippedCount = response.skippedRows || 0;
        if (skippedCount > 0 && response.results && Array.isArray(response.results)) {
          // Convert API results to our skipped rows format
          this.skippedRows = response.results
            .filter((r: any) => r.status === 'SKIPPED')
            .map((r: any) => ({
              rowNumber: r.rowNumber,
              committeeName: r.committeeName || 'Unknown',
              committeeDescription: r.committeeDescription || 'Unknown',
              directorCollageId: r.directorCollageId || 'Unknown',
              directorPositionName: r.directorPositionName || 'Unknown',
              directorJobDescription: r.directorJobDescription || 'Unknown',
              headCollageId: r.headCollageId || 'Unknown',
              memberCollageIds: r.memberCollageIds || '',
              status: 'SKIPPED',
              errorMessage: r.errorMessage || 'Row was skipped during import'
            }));
        } else {
          this.skippedRows = [];
        }

        // Notify skipped rows modal to reset loading state
        this.importComplete.emit();
      },
      error: (error: any) => {
        console.error('Activity structure re-import failed:', error);
        this.importError = error.error?.message || 'Failed to re-import activity structure';
        this.importing = false; // Reset loading state
        this.importComplete.emit(); // Reset modal loading state
      }
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }
}
