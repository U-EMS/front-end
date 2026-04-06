import { Component, Input, Output, EventEmitter, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CommitteeService } from '../activity-committees/services/committee.service';
import { ApiService } from '../../../../../core/services/api.service';
import { Observable } from 'rxjs';

export interface DirectorRequest {
  directorId: number;        // User ID of the director
  positionName: string;       // Position name/title (max 255 chars)
  jobDescription: string;     // Job description (max 2000 chars)
  committeeId: number | null; // Committee ID to assign director to
}

export interface Committee {
  id: number;
  name: string;
  description: string;
  memberCount?: number;
}

@Component({
  selector: 'app-add-director-dialog',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './add-director-dialog.component.html'
})
export class AddDirectorDialogComponent implements OnInit {
  @Input()
  set isVisible(value: boolean) {
    console.log('IsVisible setter called with:', value);
    this._isVisible = value;
    if (value && this.activityId) {
      console.log('Dialog opened with activityId, reloading committees:', this.activityId);
      this.loadActivityCommittees();
    }
  }
  get isVisible(): boolean {
    return this._isVisible;
  }
  private _isVisible: boolean = false;
  @Input()
  set activityId(value: number | null) {
    console.log('ActivityId setter called with:', value);
    this._activityId = value;
    if (value && this.isVisible) {
      console.log('Reloading committees with new activityId:', value);
      this.loadActivityCommittees();
    }
  }
  get activityId(): number | null {
    return this._activityId;
  }
  private _activityId: number | null = null;
  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<DirectorRequest>();
  @Output() saveError = new EventEmitter<string>(); // Add error output for parent component

  students: any[] = [];
  activityCommittees: Committee[] = [];
  filteredStudents: any[] = [];
  filteredActivityCommittees: Committee[] = [];
  loadingStudents = false;
  loadingCommittees = false;
  loading = false;
  error: string | null = null;
  studentSearchTerm: string = '';
  committeeSearchTerm: string = '';
  studentDropdownOpen: boolean = false;
  committeeDropdownOpen: boolean = false;
  selectedStudent: any = null;
  selectedCommittee: Committee | null = null;

  formData = {
    directorId: null as number | null,
    positionName: '',
    jobDescription: '',
    committeeId: null as number | null
  };

  constructor(private committeeService: CommitteeService, private apiService: ApiService) { }

  ngOnInit(): void {
    console.log('AddDirectorDialogComponent initialized');
    console.log('ActivityId received:', this._activityId);
    console.log('IsVisible:', this._isVisible);

    this.loadStudents();
    if (this._activityId) {
      this.loadActivityCommittees();
    }
  }

  loadStudents(): void {
    this.loadingStudents = true;
    this.error = null;

    // Try committee service first (for presidents)
    this.committeeService.getAllStudents().subscribe({
      next: (students: any[]) => {
        console.log('Students from committee service:', students);

        if (students && students.length > 0) {
          this.students = students;
          this.filteredStudents = students;
          this.loadingStudents = false;
        } else {
          // Fallback: Try admin endpoint if committee service returns empty
          this.loadStudentsFromAdmin();
        }
      },
      error: (err: any) => {
        console.error('Error loading students from committee service:', err);
        // Fallback: Try admin endpoint
        this.loadStudentsFromAdmin();
      }
    });
  }

  private loadStudentsFromAdmin(): void {
    console.log('Trying admin endpoint as fallback...');
    this.apiService.get<any[]>('/admin/students').subscribe({
      next: (students: any[]) => {
        console.log('Students from admin endpoint:', students);
        this.students = students || [];
        this.filteredStudents = students || [];
        this.loadingStudents = false;

        if (!students || students.length === 0) {
          this.error = 'No students available in the system. Please contact administrator.';
        }
      },
      error: (err: any) => {
        console.error('Error loading students from admin endpoint:', err);
        this.error = 'Unable to load students. Please try again or contact administrator.';
        this.loadingStudents = false;
      }
    });
  }

  loadActivityCommittees(): void {
    console.log('loadActivityCommittees called with activityId:', this._activityId);
    if (!this._activityId) {
      console.log('No activityId provided, skipping committee load');
      return;
    }

    this.loadingCommittees = true;
    console.log('Loading committees for activity:', this._activityId);

    this.committeeService.getCommitteesByActivity(this._activityId).subscribe({
      next: (committees: Committee[]) => {
        console.log('Committees received:', committees);
        this.activityCommittees = committees || [];
        this.filteredActivityCommittees = committees || [];
        this.loadingCommittees = false;
        console.log('Final committees array:', this.activityCommittees);
        console.log('Final filtered committees array:', this.filteredActivityCommittees);
      },
      error: (err: any) => {
        console.error('Error loading activity committees:', err);
        this.loadingCommittees = false;
      }
    });
  }

  onSave(): void {
    if (!this.formData.directorId || !this.formData.positionName.trim() || !this.formData.jobDescription.trim()) {
      this.error = 'Please fill in all required fields.';
      return;
    }

    this.loading = true;
    this.error = null;

    const directorData: DirectorRequest = {
      directorId: this.formData.directorId,
      positionName: this.formData.positionName.trim(),
      jobDescription: this.formData.jobDescription.trim(),
      committeeId: this.formData.committeeId
    };

    // If committee is selected, assign director to committee first
    if (this.formData.committeeId) {
      this.committeeService.assignDirectorToCommittee(this.formData.committeeId, this.formData.directorId).subscribe({
        next: (response: any) => {
          console.log('Director assigned to committee:', response);
          // Then save the director assignment
          this.save.emit(directorData);
        },
        error: (err: any) => {
          console.error('Error assigning director to committee:', err);
          this.resetLoading();

          // Handle specific conflict error
          if (err.status === 409) {
            this.error = 'This director is already assigned to this committee or position. Please select a different director or committee.';
          } else if (err.status === 404) {
            this.error = 'Committee or director not found. Please refresh and try again.';
          } else if (err.status === 403) {
            this.error = 'You do not have permission to assign directors to this committee.';
          } else {
            this.error = 'Failed to assign director to committee. Please try again.';
          }
        }
      });
    } else {
      // No committee selected, just save director assignment
      this.save.emit(directorData);

      // Reset loading state after a short delay to allow parent component to handle the save
      // In case parent doesn't handle errors properly, we'll reset loading state
      setTimeout(() => {
        if (this.loading) {
          this.resetLoading();
          this.error = 'Failed to add director. Please try again.';
        }
      }, 3000); // Reset after 3 seconds if still loading
    }
  }

  resetLoading(): void {
    this.loading = false;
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

  filterCommittees(): void {
    const searchTerm = this.committeeSearchTerm.toLowerCase().trim();
    if (!searchTerm) {
      this.filteredActivityCommittees = this.activityCommittees;
    } else {
      this.filteredActivityCommittees = this.activityCommittees.filter(committee =>
        committee.name.toLowerCase().includes(searchTerm) ||
        committee.description.toLowerCase().includes(searchTerm)
      );
    }
  }

  toggleStudentDropdown(): void {
    this.studentDropdownOpen = !this.studentDropdownOpen;
    this.committeeDropdownOpen = false; // Close committee dropdown when opening student dropdown
  }

  toggleCommitteeDropdown(): void {
    this.committeeDropdownOpen = !this.committeeDropdownOpen;
    this.studentDropdownOpen = false; // Close student dropdown when opening committee dropdown
  }

  selectStudent(student: any): void {
    this.selectedStudent = student;
    this.formData.directorId = student.id;
    this.studentDropdownOpen = false;
    this.studentSearchTerm = '';
    this.filterStudents(); // Reset filter
  }

  selectCommittee(committee: Committee): void {
    this.selectedCommittee = committee;
    this.formData.committeeId = committee.id;
    this.committeeDropdownOpen = false;
    this.committeeSearchTerm = '';
    this.filterCommittees(); // Reset filter
  }

  // Close dropdowns when clicking outside
  closeDropdowns(): void {
    this.studentDropdownOpen = false;
    this.committeeDropdownOpen = false;
  }

  onClose(): void {
    this.close.emit();
    this.resetForm();
  }

  private resetForm(): void {
    this.formData = {
      directorId: null,
      positionName: '',
      jobDescription: '',
      committeeId: null
    };
    this.selectedStudent = null;
    this.selectedCommittee = null;
    this.studentDropdownOpen = false;
    this.committeeDropdownOpen = false;
    this.studentSearchTerm = '';
    this.committeeSearchTerm = '';
    this.filterStudents();
    this.filterCommittees();
    this.error = null;
    this.loading = false;
  }
}
