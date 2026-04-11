export interface CommitteeMembership {
  committeeId: number;
  committeeName: string;
  committeeDescription: string;
  head: boolean;
  member: boolean;
  director: boolean;
}

export interface ActivityRoles {
  president: boolean;
  webManager: boolean;
  director: boolean;
  committeeHead: boolean;
  committeeMemberships: CommitteeMembership[];
}

export interface StudentActivityHistoryDTO {
  activityId: number;
  activityName: string;
  activityDescription?: string;
  activityCategory?: string;
  createdAt?: string;
  roles: ActivityRoles;
}
