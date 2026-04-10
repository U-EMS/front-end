import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

export interface StudentSkippedRow {
  rowNumber: number;
  fullName?: string;
  full_name?: string; // API response field
  email?: string;
  collageId?: string;
  major?: string;
  grade?: string;
  phoneNumber?: string;
  status: string;
  errorMessage: string;
}

@Component({
  selector: 'app-student-skipped-rows-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './student-skipped-rows-modal.component.html'
})
export class StudentSkippedRowsModalComponent {
  @Input() skippedRows: StudentSkippedRow[] = [];
  @Output() close = new EventEmitter<void>();
  @Output() import = new EventEmitter<StudentSkippedRow[]>();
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

  editRow(row: StudentSkippedRow, field: keyof StudentSkippedRow, event: Event): void {
    const input = event.target as HTMLInputElement;
    (row as any)[field] = input.value;
  }

  validateNameInput(event: KeyboardEvent): void {
    const char = String.fromCharCode(event.which);
    if (!/^[a-zA-Z\s]$/.test(char)) {
      event.preventDefault();
    }
  }

  validatePhoneInput(event: KeyboardEvent): void {
    const char = String.fromCharCode(event.which);
    if (!/^[0-9]$/.test(char)) {
      event.preventDefault();
    }
  }

  updatePhoneField(row: StudentSkippedRow, event: Event): void {
    const input = event.target as HTMLInputElement;
    let value = input.value;

    // Remove any non-digit characters
    value = value.replace(/\D/g, '');

    // Limit to 11 digits
    if (value.length > 11) {
      value = value.slice(0, 11);
    }

    row.phoneNumber = value;
    input.value = value;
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
