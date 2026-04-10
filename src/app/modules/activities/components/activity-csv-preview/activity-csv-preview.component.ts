import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivityCsvRow } from './activity-csv-row.model';

@Component({
  selector: 'app-activity-csv-preview',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './activity-csv-preview.component.html'
})
export class ActivityCsvPreviewComponent {
  @Input() csvRows: ActivityCsvRow[] = [];
  @Output() close = new EventEmitter<void>();
  @Output() import = new EventEmitter<ActivityCsvRow[]>();

  selectedRows: Set<number> = new Set();
  showOnlySkipped = false;
  importing = false;

  constructor() { }

  toggleSelectAll(): void {
    if (this.areAllVisibleRowsSelected()) {
      this.getVisibleRows().forEach(row => this.selectedRows.delete(row.rowNumber));
    } else {
      this.getVisibleRows().forEach(row => this.selectedRows.add(row.rowNumber));
    }
  }

  toggleRowSelection(rowNumber: number): void {
    if (this.selectedRows.has(rowNumber)) {
      this.selectedRows.delete(rowNumber);
    } else {
      this.selectedRows.add(rowNumber);
    }
  }

  areAllVisibleRowsSelected(): boolean {
    const visibleRows = this.getVisibleRows();
    return visibleRows.length > 0 && visibleRows.every(row => this.selectedRows.has(row.rowNumber));
  }

  getVisibleRows(): ActivityCsvRow[] {
    let rows = this.csvRows;
    if (this.showOnlySkipped) {
      rows = rows.filter(row => !row.valid);
    }
    return rows;
  }

  toggleShowOnlySkipped(): void {
    this.showOnlySkipped = !this.showOnlySkipped;
  }

  isRowSelected(rowNumber: number): boolean {
    return this.selectedRows.has(rowNumber);
  }

  getSelectedCount(): number {
    return this.selectedRows.size;
  }

  editRow(row: ActivityCsvRow, field: keyof ActivityCsvRow['data'], event: Event): void {
    const input = event.target as HTMLInputElement;
    (row.data as any)[field] = input.value;
    this.validateRow(row);
  }

  validateRow(row: ActivityCsvRow): void {
    const data = row.data;
    row.valid = !!(data.name && data.description && data.category && data.presidentCollageId);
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
}
