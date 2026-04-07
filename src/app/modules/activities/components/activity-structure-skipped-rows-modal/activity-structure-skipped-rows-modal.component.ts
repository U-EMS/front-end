import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../../../core/services/api.service';
import { FormsModule } from '@angular/forms';

export interface ActivityStructureSkippedRow {
  rowNumber: number;
  committeeName: string;
  committeeDescription: string;
  directorCollageId: string;
  directorPositionName: string;
  directorJobDescription: string;
  headCollageId: string;
  memberCollageIds?: string;
  status: string;
  errorMessage: string;
}

@Component({
  selector: 'app-activity-structure-skipped-rows-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './activity-structure-skipped-rows-modal.component.html'
})
export class ActivityStructureSkippedRowsModalComponent {
  @Input() skippedRows: ActivityStructureSkippedRow[] = [];
  @Input() activityId: number = 0;
  @Output() close = new EventEmitter<void>();
  @Output() import = new EventEmitter<ActivityStructureSkippedRow[]>();
  @Output() resetLoading = new EventEmitter<void>();
  @Output() importComplete = new EventEmitter<void>();

  selectedRows: Set<number> = new Set<number>();
  editingRow: number | null = null;
  importing = false;

  constructor(private apiService: ApiService) { }

  toggleRowSelection(rowNumber: number): void {
    if (this.selectedRows.has(rowNumber)) {
      this.selectedRows.delete(rowNumber);
    } else {
      this.selectedRows.add(rowNumber);
    }
  }

  isRowSelected(rowNumber: number): boolean {
    return this.selectedRows.has(rowNumber);
  }

  toggleSelectAll(): void {
    if (this.areAllRowsSelected()) {
      this.selectedRows.clear();
    } else {
      this.skippedRows.forEach(row => this.selectedRows.add(row.rowNumber));
    }
  }

  areAllRowsSelected(): boolean {
    return this.skippedRows.length > 0 && this.skippedRows.every(row => this.selectedRows.has(row.rowNumber));
  }

  getSelectedCount(): number {
    return this.selectedRows.size;
  }

  editRow(row: ActivityStructureSkippedRow, field: keyof ActivityStructureSkippedRow, event: Event): void {
    const input = event.target as HTMLInputElement;
    (row as any)[field] = input.value;
  }

  onClose(): void {
    this.close.emit();
  }

  onImportSelected(): void {
    if (this.importing) return;

    const selectedSkippedRows = this.skippedRows.filter(row => this.selectedRows.has(row.rowNumber));
    this.importing = true;
    this.import.emit(selectedSkippedRows);

    // Note: Parent component will handle the actual API call and reset loading state
    // The importComplete event will be emitted from parent after API call completes
  }
}
