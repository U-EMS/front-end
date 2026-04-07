export interface ActivityCsvRow {
  rowNumber: number;
  data: ActivityCsvRowData;
  valid: boolean;
  editing: boolean;
}

export interface ActivityCsvRowData {
  name: string;
  description: string;
  category: string;
  presidentCollageId: string;
  webManagerCollageId?: string;
}
