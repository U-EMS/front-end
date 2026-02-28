import { Component, Input, Output, EventEmitter, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';
import { map } from 'rxjs/operators';
import { ActivityService } from '../../services/activity.service';
import { ActivitySummaryDTO, PersonSummary, CommitteeSummary } from '../../../../core/models/activity-summary.model';
import { UserService } from '../../../students/services/user.service';

export interface TreeNode {
  id: string;
  name: string;
  role: string;
  avatar?: string;
  userId?: number;
  children?: TreeNode[];
  expanded?: boolean;
}

@Component({
  selector: 'app-activity-tree',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './activity-tree.component.html',
  styleUrls: ['./activity-tree.component.css']
})
export class ActivityTreeComponent implements OnInit, OnDestroy {
  @Input() activityId!: number;
  @Input() activityName: string = '';
  @Output() close = new EventEmitter<void>();

  treeData: TreeNode = {
    id: 'root',
    name: 'Activity Structure',
    role: 'Root',
    children: []
  };

  loading: boolean = false;
  error: string | null = null;
  profileImageBlobUrls: { [key: number]: string } = {};
  showLegend: boolean = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private activityService: ActivityService,
    private userService: UserService
  ) { }

  ngOnInit(): void {
    // Get route parameters
    this.route.paramMap.pipe(
      map(params => {
        this.activityId = +params.get('activityId')!;
        this.activityName = params.get('activityName') || 'Activity';
        return { activityId: this.activityId, activityName: this.activityName };
      })
    ).subscribe(() => {
      this.loadActivitySummary();
    });
  }

  loadActivitySummary(): void {
    if (!this.activityId) return;

    this.loading = true;
    this.error = null;

    console.log('Loading activity summary for ID:', this.activityId);

    // First, test if basic activity endpoint works
    this.activityService.getActivityById(this.activityId).subscribe({
      next: (basicActivity) => {
        console.log('Basic activity endpoint works:', basicActivity);

        // Now try the summary endpoint
        this.activityService.getActivitySummary(this.activityId).subscribe({
          next: (summary: ActivitySummaryDTO) => {
            console.log('Activity summary received:', summary);
            this.treeData = this.transformSummaryToTreeData(summary);
            this.loading = false;
          },
          error: (err) => {
            console.error('Error loading activity summary:', err);
            console.error('Full error details:', JSON.stringify(err, null, 2));
            console.error('Status:', err.status);
            console.error('Status Text:', err.statusText);
            console.error('URL:', err.url);

            // Try alternative endpoint
            console.log('Trying alternative /summaries endpoint...');
            this.tryAlternativeEndpoint(basicActivity);
          }
        });
      },
      error: (err) => {
        console.error('Even basic activity endpoint failed:', err);
        this.error = `Failed to load activity data (${err.status}): ${err.message || 'Unknown error'}`;
        this.loading = false;
      }
    });
  }

  tryAlternativeEndpoint(basicActivity: any): void {
    this.activityService.getAllActivitySummaries().subscribe({
      next: (allSummaries: ActivitySummaryDTO[]) => {
        console.log('All summaries received:', allSummaries);
        const targetSummary = allSummaries.find(summary => summary.activityId === this.activityId);
        if (targetSummary) {
          console.log('Found target summary:', targetSummary);
          this.treeData = this.transformSummaryToTreeData(targetSummary);
          this.error = 'Using data from /summaries endpoint';
        } else {
          console.log('Target activity not found in summaries');
          this.createFallbackTreeData(basicActivity);
          this.error = 'Activity not found in summaries - Using limited data';
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Alternative endpoint also failed:', err);
        this.createFallbackTreeData(basicActivity);
        this.error = `All endpoints failed - Using limited data (${err.status})`;
        this.loading = false;
      }
    });
  }

  createFallbackTreeData(basicActivity: any): void {
    const children: TreeNode[] = [];

    // Add basic president info if available
    if (basicActivity.president || basicActivity.presidentName) {
      const presidentNode: TreeNode = {
        id: `president-${basicActivity.president?.id || 'unknown'}`,
        name: basicActivity.president?.fullName || basicActivity.presidentName || 'President',
        role: 'President',
        expanded: true,
        children: []
      };
      children.push(presidentNode);
    }

    this.treeData = {
      id: 'root',
      name: basicActivity.name || 'Activity',
      role: 'Root',
      children: children
    };
  }

  transformSummaryToTreeData(summary: ActivitySummaryDTO): TreeNode {
    const children: TreeNode[] = [];

    // Add President if exists
    if (summary.president) {
      const presidentNode: TreeNode = {
        id: `president-${summary.president.id}`,
        name: summary.president.fullName,
        role: 'President',
        userId: summary.president.id,
        expanded: true,
        children: []
      };

      // Load president's profile image
      this.loadProfileImage(summary.president.id);

      // Add Web Manager as child of President
      if (summary.webManager) {
        presidentNode.children!.push({
          id: `webmanager-${summary.webManager.id}`,
          name: summary.webManager.fullName,
          role: 'Web Manager',
          userId: summary.webManager.id,
          expanded: true,
          children: []
        });

        // Load web manager's profile image
        this.loadProfileImage(summary.webManager.id);
      }

      // Add Directors as children of President with their committees
      summary.directors.forEach((director: any) => {
        const directorNode: TreeNode = {
          id: `director-${director.id}`,
          name: director.fullName || director.name,
          role: 'Director',
          userId: director.id,
          expanded: true,
          children: []
        };

        // Load director's profile image
        this.loadProfileImage(director.id);

        // Add Committees as children of each Director
        if (director.committees && director.committees.length > 0) {
          director.committees.forEach((committee: CommitteeSummary) => {
            const committeeNode: TreeNode = {
              id: `committee-${committee.committeeId}`,
              name: committee.committeeName,
              role: 'Committee',
              expanded: true,
              children: []
            };

            // Add Committee Head if exists
            if (committee.head) {
              // Attach head details directly to the Committee node instead of a separate node
              committeeNode.userId = committee.head.id;
              // Add a non-standard property just in case we need to know who the head is 
              // (but name should still be the committee name, so we use userId for the avatar)
              (committeeNode as any).headName = committee.head.fullName;

              // Load committee head's profile image
              this.loadProfileImage(committee.head.id);
            }

            // Add Committee Members directly as children of the Committee node
            if (committee.members && committee.members.length > 0) {
              committee.members.forEach((member: PersonSummary) => {
                committeeNode.children!.push({
                  id: `committee-member-${committee.committeeId}-${member.id}`,
                  name: member.fullName,
                  role: 'Committee Member',
                  userId: member.id,
                  children: []
                });

                // Load committee member's profile image
                this.loadProfileImage(member.id);
              });
            }

            directorNode.children!.push(committeeNode);
          });
        }

        presidentNode.children!.push(directorNode);
      });

      children.push(presidentNode);
    }

    return {
      id: 'root',
      name: summary.activityName,
      role: 'Root',
      children: children
    };
  }

  getInitials(name: string): string {
    if (!name) return '';
    const parts = name.split(' ');
    if (parts.length > 1) {
      return parts[0].charAt(0).toUpperCase() + parts[1].charAt(0).toUpperCase();
    } else if (parts.length === 1) {
      return parts[0].charAt(0).toUpperCase();
    }
    return '';
  }

  getAvatarColor(name: string, defaultColor?: string): string {
    if (defaultColor) return defaultColor;

    // Handle undefined/null name
    if (!name || typeof name !== 'string') {
      return '#6c757d'; // Default gray color for missing names
    }

    const colors = [
      '#FF5733', '#33FF57', '#3357FF', '#FF33F6', '#F6FF33', '#33FFF6',
      '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD'
    ];
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    const index = Math.abs(hash % colors.length);
    return colors[index];
  }

  toggleNode(node: TreeNode): void {
    node.expanded = !node.expanded;
  }

  getRoleIcon(role: string): string {
    switch (role.toLowerCase()) {
      case 'president':
        return '👑';
      case 'web manager':
        return '💻';
      case 'director':
        return '👔';
      case 'committee head':
        return '🎯';
      case 'committee member':
        return '👤';
      case 'committee':
        return '📋';
      default:
        return '📌';
    }
  }

  getRoleColor(role: string): string {
    switch (role.toLowerCase()) {
      case 'president':
        return '#FFD700';
      case 'web manager':
        return '#00CED1';
      case 'director':
        return '#4169E1';
      case 'committee head':
        return '#FF6347';
      case 'committee member':
        return '#32CD32';
      case 'committee':
        return '#9370DB';
      default:
        return '#708090';
    }
  }

  onClose(): void {
    this.close.emit();
    // Navigate back to activities
    this.router.navigate(['/activities']);
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.onClose();
    }
  }

  loadProfileImage(userId: number): void {
    if (!this.profileImageBlobUrls[userId]) {
      this.userService.getProfileImageBlobUrl(userId).subscribe({
        next: (blobUrl) => {
          this.profileImageBlobUrls[userId] = blobUrl;
        },
        error: (error) => {
          console.error('Error loading profile image:', error);
          // Keep using default avatar on error
        }
      });
    }
  }

  getProfileImageUrl(userId: number, fallbackUrl?: string): string {
    // First try loaded blob URL
    if (this.profileImageBlobUrls[userId]) {
      return this.profileImageBlobUrls[userId];
    }

    // Then try provided fallback URL from user data
    if (fallbackUrl) {
      return fallbackUrl;
    }

    // Finally, use the default avatar
    return '/images/default-avatar.svg';
  }

  extractUserId(nodeId: string): number | null {
    // Extract user ID from node ID format like "president-123" or "committee-member-456-789"
    const match = nodeId.match(/(\d+)/);
    return match ? parseInt(match[0], 10) : null;
  }

  onImageError(event: Event): void {
    const img = event.target as HTMLImageElement;
    // If image fails to load, set it to default avatar
    if (img.src !== '/images/default-avatar.svg') {
      img.src = '/images/default-avatar.svg';
    }
  }

  ngOnDestroy(): void {
    // Cleanup blob URLs to prevent memory leaks
    Object.values(this.profileImageBlobUrls).forEach(url => {
      URL.revokeObjectURL(url);
    });
  }
  // activity-tree.component.ts (updated methods)
  // Add these new methods for enhanced functionality

  getRoleBadgeColor(role: string): string {
    const roleMap: { [key: string]: string } = {
      'president': 'amber',
      'web manager': 'cyan',
      'director': 'blue',
      'committee head': 'purple',
      'committee member': 'emerald',
      'committee': 'indigo'
    };
    return roleMap[role.toLowerCase()] || 'gray';
  }

  getNodeLevel(level: number): string {
    return `level-${level}`;
  }

  hasChildren(node: TreeNode): boolean {
    return !!(node.children && node.children.length > 0);
  }

  getCommitteeStats(node: TreeNode): { total: number } {
    if (!node.children) return { total: 0 };

    const committees = node.children.filter(c => c.role === 'Committee');
    const total = committees.reduce((acc, c) => acc + (c.children?.length || 0), 0);

    return { total };
  }
  // activity-tree.component.ts (updated with helper methods)

  getRoleStyles(role: string): string {
    const styles: Record<string, string> = {
      'president': 'border-amber-400 shadow-amber-100',
      'web manager': 'border-cyan-400 shadow-cyan-100',
      'director': 'border-blue-400 shadow-blue-100',
      'committee head': 'border-purple-400 shadow-purple-100',
      'committee member': 'border-emerald-400 shadow-emerald-100',
      'committee': 'border-indigo-400 shadow-indigo-100'
    };
    return styles[role.toLowerCase()] || 'border-gray-300 shadow-gray-100';
  }

  getRoleBadgeClasses(role: string): string {
    const classes: Record<string, string> = {
      'president': 'bg-amber-100 text-amber-700 border-amber-200',
      'web manager': 'bg-cyan-100 text-cyan-700 border-cyan-200',
      'director': 'bg-blue-100 text-blue-700 border-blue-200',
      'committee head': 'bg-purple-100 text-purple-700 border-purple-200',
      'committee member': 'bg-emerald-100 text-emerald-700 border-emerald-200',
      'committee': 'bg-indigo-100 text-indigo-700 border-indigo-200'
    };
    return classes[role.toLowerCase()] || 'bg-gray-100 text-gray-700 border-gray-200';
  }
}
