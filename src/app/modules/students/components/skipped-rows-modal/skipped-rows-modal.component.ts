import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export interface SkippedRow {
  rowNumber: number;
  email: string;
  collageId: string;
  full_name?: string;
  fullName?: string; // Keep for backward compatibility
  status: string;
  errorMessage: string;
}

@Component({
  selector: 'app-skipped-rows-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './skipped-rows-modal.component.html'
})
export class SkippedRowsModalComponent {
  @Input() skippedRows: SkippedRow[] = [];
  @Output() close = new EventEmitter<void>();
  @Output() import = new EventEmitter<SkippedRow[]>();

  selectedRows: Set<number> = new Set();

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

  editRow(row: SkippedRow, field: keyof SkippedRow, event: Event): void {
    const input = event.target as HTMLInputElement;
    (row as any)[field] = input.value;
  }

  onClose(): void {
    this.close.emit();
  }

  onImportSelected(): void {
    const selectedSkippedRows = this.skippedRows.filter(row => this.selectedRows.has(row.rowNumber));
    this.import.emit(selectedSkippedRows);
  }
}
