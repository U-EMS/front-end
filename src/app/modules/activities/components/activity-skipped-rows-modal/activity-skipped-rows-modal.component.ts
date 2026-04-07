import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export interface ActivitySkippedRow {
  rowNumber: number;
  activityName: string;
  name?: string; // For backward compatibility
  description?: string;
  category?: string;
  presidentCollageId?: string;
  webManagerCollageId?: string;
  status: string;
  errorMessage: string;
}

@Component({
  selector: 'app-activity-skipped-rows-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './activity-skipped-rows-modal.component.html'
})
export class ActivitySkippedRowsModalComponent {
  @Input() skippedRows: ActivitySkippedRow[] = [];
  @Output() close = new EventEmitter<void>();
  @Output() import = new EventEmitter<ActivitySkippedRow[]>();
  @Output() importComplete = new EventEmitter<void>();

  selectedRows: Set<number> = new Set();
  importing = false;

  constructor() { }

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

  editRow(row: ActivitySkippedRow, field: keyof ActivitySkippedRow, event: Event): void {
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

    // Reset loading state after a delay (parent will handle the import)
    setTimeout(() => {
      this.importing = false;
      this.importComplete.emit();
    }, 1000);
  }
}
