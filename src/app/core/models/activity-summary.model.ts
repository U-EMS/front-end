export interface ActivitySummaryDTO {
  activityId: number;
  activityName: string;
  president?: PersonSummary;
  webManager?: PersonSummary;
  directors: PersonSummary[];
  committees: CommitteeSummary[];
}

export interface PersonSummary {
  id: number;
  fullName: string;
}

export interface CommitteeSummary {
  committeeId: number;
  committeeName: string;
  head?: PersonSummary;
  members?: PersonSummary[];
}
