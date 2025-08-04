// src/types.ts
export interface ZohoConfig {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
  orgId: string;
  baseUrl: string;
}

export interface DSREntry {
  date: string;
  projectName: string;
  taskDescription: string;
  hoursWorked: number;
  status: 'Completed' | 'In Progress' | 'Pending';
  remarks?: string;
}

export interface ZohoAuthResponse {
  access_token: string;
  expires_in: number;
  token_type: string;
}

export interface DSRSubmissionResponse {
  success: boolean;
  message: string;
  data?: any;
}
