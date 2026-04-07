export interface ActivityStructureCsvRow {
  rowNumber: number;
  data: {
    committeeName: string;
    committeeDescription: string;
    directorCollageId: string;
    directorPositionName: string;
    directorJobDescription: string;
    headCollageId: string;
    memberCollageIds: string;
  };
  valid: boolean;
  editing: boolean;
}
