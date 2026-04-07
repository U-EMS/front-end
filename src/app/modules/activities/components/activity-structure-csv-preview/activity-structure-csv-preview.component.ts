import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivityStructureCsvRow } from './activity-structure-csv-row.model';

@Component({
  selector: 'app-activity-structure-csv-preview',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './activity-structure-csv-preview.component.html'
})
export class ActivityStructureCsvPreviewComponent {
  @Input() csvRows: ActivityStructureCsvRow[] = [];
  @Output() close = new EventEmitter<void>();
  @Output() import = new EventEmitter<ActivityStructureCsvRow[]>();

  selectedRows: Set<number> = new Set();
  showOnlySkipped = false;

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

  getVisibleRows(): ActivityStructureCsvRow[] {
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

  editRow(row: ActivityStructureCsvRow, field: keyof ActivityStructureCsvRow['data'], event: Event): void {
    const input = event.target as HTMLInputElement;
    (row.data as any)[field] = input.value;
    this.validateRow(row);
  }

  validateRow(row: ActivityStructureCsvRow): void {
    const data = row.data;
    row.valid = !!(
      data.committeeName && 
      data.committeeDescription && 
      data.directorCollageId && 
      data.directorPositionName && 
      data.directorJobDescription && 
      data.headCollageId
    );
  }

  onClose(): void {
    this.close.emit();
  }

  onImport(): void {
    const selectedRows = this.csvRows.filter(row => this.selectedRows.has(row.rowNumber));
    this.import.emit(selectedRows);
  }
}
