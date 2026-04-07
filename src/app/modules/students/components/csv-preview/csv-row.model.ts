export interface CsvRowData {
  fullName?: string;
  email?: string;
  collageId?: string;
  major?: string;
  grade?: string;
  phoneNumber?: string;
  nationalNumber?: string;
  dateOfBirth?: string;
}

export interface CsvRow {
  rowNumber: number;
  data: CsvRowData;
  originalData?: CsvRowData;
  valid: boolean;
  editing: boolean;
  error?: string;
}
