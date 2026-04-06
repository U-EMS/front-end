import { Component, Input, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StatsCardComponent, StatsCard } from '../stats-card/stats-card.component';
import { ParticipationPerYearDTO } from '../../../../core/models/dashboard.model';
import { DashboardService } from '../../services/dashboard.service';
import { catchError, of } from 'rxjs';

@Component({
  selector: 'app-stats-cards',
  standalone: true,
  imports: [CommonModule, StatsCardComponent],
  templateUrl: './stats-cards.component.html',
})
export class StatsCardsComponent implements OnInit {
  @Input() studentActivitiesCount: number = 0;
  @Input() dashboardStats: {
    totalEvents: number;
    upcomingEvents: number;
    totalActivities: number;
    activePolls: number;
  } = {
      totalEvents: 0,
      upcomingEvents: 0,
      totalActivities: 0,
      activePolls: 0
    };

  participationData: ParticipationPerYearDTO[] | null = null;

  constructor(private dashboardService: DashboardService) { }

  ngOnInit(): void {
    this.loadParticipationData();
  }

  private loadParticipationData(): void {
    this.dashboardService.getYearlyParticipation().pipe(
      catchError(error => {
        console.error('Error loading yearly participation data:', error);
        return of(null);
      })
    ).subscribe(data => {
      this.participationData = data;
    });
  }

  get statsCards(): StatsCard[] {
    const baseCards = [
      {
        title: 'Total Student Activities',
        value: this.studentActivitiesCount,
        icon: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
                 <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                 <circle cx="9" cy="7" r="4"></circle>
                 <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                 <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
               </svg>`,
        gradientClass: 'bg-gradient-to-br from-blue-700 to-blue-800'
      },
      {
        title: 'Total Events',
        value: this.dashboardStats.totalEvents,
        icon: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
                 <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                 <line x1="16" y1="2" x2="16" y2="6"></line>
                 <line x1="8" y1="2" x2="8" y2="6"></line>
                 <line x1="3" y1="10" x2="21" y2="10"></line>
               </svg>`,
        gradientClass: 'bg-gradient-to-br from-purple-500 to-purple-600'
      },
      {
        title: 'Upcoming Events',
        value: this.dashboardStats.upcomingEvents,
        icon: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
                 <circle cx="12" cy="12" r="10"></circle>
                 <polyline points="12 6 12 12 16 14"></polyline>
               </svg>`,
        gradientClass: 'bg-gradient-to-br from-pink-500 to-pink-600'
      }
    ];

    // Add participation card if data is available
    if (this.participationData) {
      const totalParticipation = this.getTotalParticipation();
      baseCards.push({
        title: 'Total Participation Events Per Year',
        value: totalParticipation,
        icon: `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2">
                 <path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"></path>
               </svg>`,
        gradientClass: 'bg-gradient-to-br from-green-500 to-green-600'
      });
    }

    return baseCards;
  }

  private getTotalParticipation(): number {
    if (!this.participationData) return 0;
    return this.participationData.reduce((sum: number, year: ParticipationPerYearDTO) => sum + year.totalParticipation, 0);
  }
}
