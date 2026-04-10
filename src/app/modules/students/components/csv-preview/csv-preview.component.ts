import { Component, OnInit, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CsvRow } from './csv-row.model';

@Component({
  selector: 'app-csv-preview',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './csv-preview.component.html'
})
export class CsvPreviewComponent implements OnInit {
  @Output() close = new EventEmitter<void>();
  @Output() import = new EventEmitter<CsvRow[]>();

  @Input() csvRows: CsvRow[] = [];
  validRows = 0;
  invalidRows = 0;
  selectedRows: Set<number> = new Set();
  showOnlySkipped = false;
  importing = false;

  constructor() { }

  ngOnInit(): void {
    this.calculateStats();
  }

  setCsvRows(rows: CsvRow[]): void {
    this.csvRows = rows;
    this.calculateStats();
  }

  calculateStats(): void {
    this.validRows = this.csvRows.filter(row => row.valid).length;
    this.invalidRows = this.csvRows.filter(row => !row.valid).length;
  }

  toggleSelectAll(): void {
    const visibleRows = this.getVisibleRows();
    if (this.areAllVisibleRowsSelected()) {
      // Deselect all visible rows
      visibleRows.forEach(row => this.selectedRows.delete(row.rowNumber));
    } else {
      // Select all visible rows
      visibleRows.forEach(row => this.selectedRows.add(row.rowNumber));
    }
  }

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

  areAllVisibleRowsSelected(): boolean {
    const visibleRows = this.getVisibleRows();
    return visibleRows.length > 0 && visibleRows.every(row => this.selectedRows.has(row.rowNumber));
  }

  getSelectedCount(): number {
    return this.selectedRows.size;
  }

  getVisibleRows(): CsvRow[] {
    if (this.showOnlySkipped) {
      return this.csvRows.filter(row => !row.valid);
    }
    return this.csvRows;
  }

  toggleShowOnlySkipped(): void {
    this.showOnlySkipped = !this.showOnlySkipped;
  }

  editRow(row: CsvRow): void {
    row.editing = true;
    row.originalData = { ...row.data };
  }

  updateField(row: CsvRow, fieldName: string, event: Event): void {
    const input = event.target as HTMLInputElement;
    row.data[fieldName as keyof CsvRow['data']] = input.value;
    this.validateRow(row);
    this.calculateStats();
  }

  saveRow(row: CsvRow): void {
    row.editing = false;
    this.validateRow(row);
    this.calculateStats();
  }

  cancelEdit(row: CsvRow): void {
    row.editing = false;
    row.data = { ...row.originalData };
    this.validateRow(row);
    this.calculateStats();
  }

  deleteRow(row: CsvRow): void {
    const index = this.csvRows.indexOf(row);
    if (index > -1) {
      this.csvRows.splice(index, 1);
      this.calculateStats();
    }
  }

  validateRow(row: CsvRow): void {
    // Required fields validation
    const isNameValid = row.data.fullName && /^[a-zA-Z\s]+$/.test(row.data.fullName);
    const isEmailValid = row.data.email && row.data.email.includes('@');
    const isCollegeIdValid = !!row.data.collageId;

    // Optional fields validation (if provided, must be valid)
    let isPhoneValid = true;
    if (row.data.phoneNumber) {
      isPhoneValid = /^\d{11}$/.test(row.data.phoneNumber);
    }
    let isMajorValid = true;
    if (row.data.major) {
      // Add major validation logic here
    }
    let isGradeValid = true;
    if (row.data.grade) {
      // Add grade validation logic here
    }

    // Row is valid if all required fields are valid and optional fields (if provided) are valid
    row.valid = !!(isNameValid && isEmailValid && isCollegeIdValid && isPhoneValid && isMajorValid && isGradeValid);
  }

  validateNameInput(event: KeyboardEvent): void {
    const char = String.fromCharCode(event.which);
    if (!/^[a-zA-Z\s]$/.test(char)) {
      event.preventDefault();
    }
  }

  validateNumberInput(event: KeyboardEvent): void {
    const char = String.fromCharCode(event.which);
    if (!/^[0-9]$/.test(char)) {
      event.preventDefault();
    }
  }

  validatePhoneInput(event: KeyboardEvent): void {
    const char = String.fromCharCode(event.which);
    if (!/^[0-9]$/.test(char)) {
      event.preventDefault();
    }
  }

  updatePhoneField(row: CsvRow, event: Event): void {
    const input = event.target as HTMLInputElement;
    let value = input.value;

    // Remove any non-digit characters
    value = value.replace(/\D/g, '');

    // Limit to 11 digits
    if (value.length > 11) {
      value = value.slice(0, 11);
    }

    row.data.phoneNumber = value;
    input.value = value;
    this.validateRow(row);
    this.calculateStats();
  }

  validatePhoneLength(row: CsvRow): void {
    if (row.data.phoneNumber && row.data.phoneNumber.length > 11) {
      row.data.phoneNumber = row.data.phoneNumber.slice(0, 11);
    }
    this.validateRow(row);
  }

  onClose(): void {
    this.close.emit();
  }

  onImport(): void {
    this.importing = true;
    const selectedRows = this.csvRows.filter(row => this.selectedRows.has(row.rowNumber));
    this.import.emit(selectedRows);

    // Reset loading state after a delay to show the loading animation
    setTimeout(() => {
      this.importing = false;
    }, 1000);
  }

  onImportSelected(): void {
    const selectedRows = this.csvRows.filter(row => this.selectedRows.has(row.rowNumber));
    this.import.emit(selectedRows);
  }
}
