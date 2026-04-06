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
  @Output() openAddDirector = new EventEmitter<void>();

  formData = {
    name: '',
    description: '',
    headId: null as number | null,
    directorId: null as number | null
  };

  students: any[] = [];
  directors: any[] = [];
  filteredStudents: any[] = [];
  filteredDirectors: any[] = [];
  loadingStudents = false;
  loadingDirectors = false;
  studentSearchTerm: string = '';
  directorSearchTerm: string = '';
  showStudentDropdown = false;
  showDirectorDropdown = false;
  selectedStudent: any = null;
  selectedDirector: any = null;
  nameError: string = ''; // Add error message for name validation

  constructor(private committeeService: CommitteeService) { }

  ngOnInit(): void {
    this.loadStudents();
    this.loadDirectors();
  }

  loadStudents(): void {
    this.loadingStudents = true;
    this.committeeService.getAllStudents().subscribe({
      next: (students) => {
        this.students = students;
        this.filteredStudents = students;
        this.loadingStudents = false;
      },
      error: (err) => {
        console.error('Error loading students:', err);
        this.loadingStudents = false;
      }
    });
  }

  loadDirectors(): void {
    if (!this.activityId) return;

    this.loadingDirectors = true;
    this.committeeService.getDirectorsByActivity(this.activityId).subscribe({
      next: (directors: any[]) => {
        this.directors = directors || [];
        this.filteredDirectors = directors || [];
        this.loadingDirectors = false;
      },
      error: (err: any) => {
        console.error('Error loading directors:', err);
        this.loadingDirectors = false;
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

  openAddDirectorDialog(): void {
    this.openAddDirector.emit();
  }

  filterStudents(): void {
    const searchTerm = this.studentSearchTerm.toLowerCase().trim();
    if (!searchTerm) {
      this.filteredStudents = this.students;
    } else {
      this.filteredStudents = this.students.filter(student =>
        student.fullName.toLowerCase().includes(searchTerm) ||
        student.email.toLowerCase().includes(searchTerm)
      );
    }
  }

  filterDirectors(): void {
    const searchTerm = this.directorSearchTerm.toLowerCase().trim();
    if (!searchTerm) {
      this.filteredDirectors = this.directors;
    } else {
      this.filteredDirectors = this.directors.filter(director =>
        director.directorFullName.toLowerCase().includes(searchTerm) ||
        director.directorEmail.toLowerCase().includes(searchTerm)
      );
    }
  }

  selectStudent(student: any): void {
    this.selectedStudent = student;
    this.formData.headId = student.id;
    this.studentSearchTerm = `${student.fullName} (${student.email})`;
    this.showStudentDropdown = false;
  }

  toggleStudentDropdown(): void {
    this.showStudentDropdown = !this.showStudentDropdown;
  }

  selectDirector(director: any): void {
    this.selectedDirector = director;
    this.formData.directorId = director.directorId;
    this.directorSearchTerm = `${director.directorFullName} (${director.directorEmail})`;
    this.showDirectorDropdown = false;
  }

  toggleDirectorDropdown(): void {
    this.showDirectorDropdown = !this.showDirectorDropdown;
  }

  private resetForm(): void {
    this.formData = {
      name: '',
      description: '',
      headId: null,
      directorId: null
    };
    this.nameError = ''; // Clear error message
    this.selectedStudent = null;
    this.selectedDirector = null;
    this.studentSearchTerm = '';
    this.directorSearchTerm = '';
    this.showStudentDropdown = false;
    this.showDirectorDropdown = false;
  }
}
