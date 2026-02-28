export interface DashboardStats {
  totalActivities: number;
  totalEvents: number;
  upcomingEvents: number;
  activePolls: number;
}

export interface Activity {
  id: number;
  name: string;
  memberCount: number;
  joinDate: string;
}

export interface Event {
  id: number;
  name?: string;
  title?: string;
  club?: string;
  date?: Date | string;
  time?: string;
  location?: string;
  startAt?: string;
  eventColor?: string;
  bannerImage?: string;
}

export interface Poll {
  id: number;
  question: string;
  isPublic: boolean;
  totalVotes: number;
  endDate: Date;
}
