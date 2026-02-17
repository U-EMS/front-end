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
  @Input() isVisible: boolean = false;
  @Input() activityId: number | null = null;
  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<DirectorRequest>();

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

  formData = {
    directorId: null as number | null,
    positionName: '',
    jobDescription: '',
    committeeId: null as number | null
  };

  constructor(private committeeService: CommitteeService, private apiService: ApiService) { }

  ngOnInit(): void {
    this.loadStudents();
    this.loadActivityCommittees();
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
    if (!this.activityId) return;

    this.loadingCommittees = true;
    this.committeeService.getCommitteesByActivity(this.activityId).subscribe({
      next: (committees: Committee[]) => {
        this.activityCommittees = committees || [];
        this.filteredActivityCommittees = committees || [];
        this.loadingCommittees = false;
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
          this.error = 'Failed to assign director to committee. Please try again.';
          this.loading = false;
        }
      });
    } else {
      // No committee selected, just save director assignment
      this.save.emit(directorData);
    }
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
    this.error = null;
    this.loading = false;
  }
}
