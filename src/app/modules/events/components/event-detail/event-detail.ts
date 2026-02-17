import { Component, OnInit } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { EventService } from '../../services/event.service';
import { Event } from '../../../../core/models/event.model';
import { HeaderComponent } from '../../../../shared/components/header/header.component';

@Component({
  selector: 'app-event-detail',
  standalone: true,
  imports: [CommonModule, DatePipe, RouterModule, HeaderComponent],
  templateUrl: './event-detail.html',
  styleUrl: './event-detail.css',
})
export class EventDetail implements OnInit {
  event: Event | null = null;
  loading = true;
  error: string | null = null;

  // Mock data for registration as it's not in the core model yet
  maxSpots = 200;
  registeredCount = 156;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private eventService: EventService
  ) { }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.loadEventDetails(+id);
    } else {
      this.error = 'Event ID not found';
      this.loading = false;
    }
  }

  loadEventDetails(id: number): void {
    this.loading = true;
    this.eventService.getEventById(id).subscribe({
      next: (data) => {
        this.event = data;
        this.loading = false;
        // If the backend doesn't provide registered count, we use the mock
        if (data.registeredCount) {
          this.registeredCount = data.registeredCount;
        }
        if (data.maxSpots) {
          this.maxSpots = data.maxSpots;
        }
      },
      error: (err) => {
        console.error('Error loading event:', err);
        this.error = 'Failed to load event details';
        this.loading = false;
      }
    });
  }

  getRegistrationProgress(): number {
    return (this.registeredCount / this.maxSpots) * 100;
  }

  getStatusColor(status: string): string {
    if (!status) return '#8B5CF6';
    const s = status.toLowerCase();
    switch (s) {
      case 'upcoming': return '#8B5CF6';
      case 'live': return '#10B981';
      case 'finished': return '#6B7280';
      default: return '#8B5CF6';
    }
  }

  getStatusText(status: string): string {
    if (!status) return 'Upcoming';
    const s = status.toLowerCase();
    switch (s) {
      case 'upcoming': return 'Upcoming';
      case 'live': return 'Live';
      case 'finished': return 'Finished';
      default: return status.charAt(0).toUpperCase() + status.slice(1);
    }
  }

  goBack(): void {
    this.router.navigate(['/events']);
  }
}
