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
    row.valid = !!(row.data.fullName &&
      row.data.email &&
      row.data.collageId &&
      row.data.email.includes('@')); // Basic email validation
  }

  onClose(): void {
    this.close.emit();
  }

  onImport(): void {
    const selectedRows = this.csvRows.filter(row => this.selectedRows.has(row.rowNumber) && row.valid);
    this.import.emit(selectedRows);
  }

  onImportSelected(): void {
    const selectedRows = this.csvRows.filter(row => this.selectedRows.has(row.rowNumber));
    this.import.emit(selectedRows);
  }
}
