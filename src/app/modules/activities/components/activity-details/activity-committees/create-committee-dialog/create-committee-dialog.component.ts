import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CommitteeService } from '../services/committee.service';
import { Observable } from 'rxjs';

@Component({
  selector: 'app-create-committee-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './create-committee-dialog.component.html'
})
export class CreateCommitteeDialogComponent implements OnInit {
  @Input() isVisible: boolean = false;
  @Input() activityId: number | null = null;
  @Input() existingCommittees: any[] = []; // Add input for existing committees
  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<any>();

  formData = {
    name: '',
    description: '',
    headId: null as number | null,
    directorId: null as number | null
  };

  students: any[] = [];
  loadingStudents = false;
  nameError: string = ''; // Add error message for name validation

  constructor(private committeeService: CommitteeService) { }

  ngOnInit(): void {
    this.loadStudents();
  }

  loadStudents(): void {
    this.loadingStudents = true;
    this.committeeService.getAllStudents().subscribe({
      next: (students) => {
        this.students = students;
        this.loadingStudents = false;
      },
      error: (err) => {
        console.error('Error loading students:', err);
        this.loadingStudents = false;
      }
    });
  }

  validateCommitteeName(): void {
    const trimmedName = this.formData.name.trim();
    this.nameError = '';

    if (trimmedName) {
      // Check if name already exists (case-insensitive)
      const isDuplicate = this.existingCommittees.some(committee =>
        committee.name.toLowerCase() === trimmedName.toLowerCase()
      );

      if (isDuplicate) {
        this.nameError = 'A committee with this name already exists';
      }
    }
  }

  onNameChange(): void {
    this.validateCommitteeName();
  }

  onSave(): void {
    this.validateCommitteeName();

    if (this.formData.name.trim() &&
      this.formData.headId &&
      !this.nameError) {
      const committeeData = {
        name: this.formData.name.trim(),
        description: this.formData.description.trim(),
        activityId: this.activityId,
        headId: this.formData.headId,
        directorId: this.formData.directorId // Will be null if not selected
      };
      this.save.emit(committeeData);
    }
  }

  onClose(): void {
    this.close.emit();
    this.resetForm();
  }

  private resetForm(): void {
    this.formData = {
      name: '',
      description: '',
      headId: null,
      directorId: null
    };
    this.nameError = ''; // Clear error message
  }
}
