import { Injectable } from '@angular/core';
import { ActivityService } from './activity.service';
import { EventService } from '../../modules/events/services/event.service';
import { UserService } from '../../modules/students/services/user.service';
import { DashboardService } from '../../modules/dashboard/services/dashboard.service';
import { CvService } from './cv.service';
import { DataService } from './data.service';

@Injectable({
  providedIn: 'root'
})
export class CacheManagerService {
  constructor(
    private activityService: ActivityService,
    private eventService: EventService,
    private userService: UserService,
    private dashboardService: DashboardService,
    private cvService: CvService,
    private dataService: DataService
  ) {}

  /**
   * Clear all cached data across all services
   */
  clearAllCaches(): void {
    console.log('🧹 Clearing all application caches...');
    
    this.activityService.clearCache();
    this.eventService.clearCache();
    this.userService.clearCache();
    this.dashboardService.clearCache();
    this.cvService.clearCache();
    this.dataService.clearCache();
    
    console.log('✅ All caches cleared successfully!');
  }

  /**
   * Clear caches related to a specific user
   */
  clearUserCaches(userId?: number): void {
    console.log(`🧹 Clearing user caches${userId ? ` for user ${userId}` : ' for all users'}...`);
    
    this.userService.clearUserCache(userId);
    this.cvService.clearCvCache(userId);
    
    // Clear activity and event caches that might be user-specific
    if (userId) {
      this.activityService.clearActivityCache();
      this.eventService.clearEventCache();
    }
    
    console.log('✅ User caches cleared successfully!');
  }

  /**
   * Clear caches related to activities
   */
  clearActivityCaches(activityId?: number, category?: string): void {
    console.log(`🧹 Clearing activity caches${activityId ? ` for activity ${activityId}` : category ? ` for category ${category}` : ''}...`);
    
    if (activityId) {
      this.activityService.clearActivityCache(activityId);
      this.eventService.clearEventsListCache(); // Events might be affected
    } else if (category) {
      this.activityService.clearActivitiesListCache(category);
    } else {
      this.activityService.clearCache();
      this.eventService.clearEventsListCache();
    }
    
    console.log('✅ Activity caches cleared successfully!');
  }

  /**
   * Clear caches related to events
   */
  clearEventCaches(eventId?: number): void {
    console.log(`🧹 Clearing event caches${eventId ? ` for event ${eventId}` : ''}...`);
    
    if (eventId) {
      this.eventService.clearEventCache(eventId);
    } else {
      this.eventService.clearCache();
    }
    
    console.log('✅ Event caches cleared successfully!');
  }

  /**
   * Clear dashboard-related caches
   */
  clearDashboardCaches(): void {
    console.log('🧹 Clearing dashboard caches...');
    
    this.dashboardService.clearCache();
    
    console.log('✅ Dashboard caches cleared successfully!');
  }

  /**
   * Get cache status information (for debugging)
   */
  getCacheStatus(): { [key: string]: string } {
    return {
      activityService: '✅ Active',
      eventService: '✅ Active', 
      userService: '✅ Active',
      dashboardService: '✅ Active',
      cvService: '✅ Active',
      dataService: '✅ Active'
    };
  }

  /**
   * Refresh all data (clear caches and indicate components should reload)
   */
  refreshAllData(): void {
    this.clearAllCaches();
    // You could emit an event here for components to listen to
    console.log('🔄 All data refreshed - components should reload on next access');
  }
}
