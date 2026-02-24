export interface Activity {
  id: number;
  name: string;
  description: string;
  category: string;
  memberCount: number;
  joinDate: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  isActive: boolean;
  enabled: boolean;
  maxMembers?: number;
  meetingSchedule?: string;
  requirements?: string[];
  imageUrl?: string;
  presidentId?: number;
  presidentName?: string;
  president?: {
    id: number;
    fullName: string;
    email: string;
  };
  vision?: string;
  mission?: string;
  eventCount?: number;
}

export interface ActivityCategory {
  id: number;
  name: string;
  description: string;
  color: string;
}
