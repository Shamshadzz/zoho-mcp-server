// src/zoho-client.ts
import axios, { AxiosInstance } from 'axios';
import { ZohoConfig, ZohoAuthResponse, DSREntry, DSRSubmissionResponse } from './types';

export class ZohoClient {
  private config: ZohoConfig;
  private httpClient: AxiosInstance;
  private accessToken: string | null = null;
  private tokenExpiry: number = 0;

  constructor(config: ZohoConfig) {
    this.config = config;
    this.httpClient = axios.create({
      baseURL: config.baseUrl,
      timeout: 30000,
    });
  }

  private async refreshAccessToken(): Promise<string> {
    try {
      const response = await axios.post('https://accounts.zoho.com/oauth/v2/token', null, {
        params: {
          refresh_token: this.config.refreshToken,
          client_id: this.config.clientId,
          client_secret: this.config.clientSecret,
          grant_type: 'refresh_token',
        },
      });

      const authData: ZohoAuthResponse = response.data;
      this.accessToken = authData.access_token;
      this.tokenExpiry = Date.now() + (authData.expires_in * 1000);
      
      return this.accessToken;
    } catch (error) {
      throw new Error(`Failed to refresh access token: ${error}`);
    }
  }

  private async getValidAccessToken(): Promise<string> {
    if (!this.accessToken || Date.now() >= this.tokenExpiry) {
      return await this.refreshAccessToken();
    }
    return this.accessToken;
  }

  async submitDSR(entry: DSREntry): Promise<DSRSubmissionResponse> {
    try {
      const token = await this.getValidAccessToken();
      
      const dsrData = {
        date: entry.date,
        project: entry.projectName,
        task: entry.taskDescription,
        hours: entry.hoursWorked,
        status: entry.status,
        remarks: entry.remarks || '',
      };

      const response = await this.httpClient.post(
        `/api/v1/forms/P_Timesheet/records`,
        {
          data: dsrData,
        },
        {
          headers: {
            'Authorization': `Zoho-oauthtoken ${token}`,
            'Content-Type': 'application/json',
          },
          params: {
            orgId: this.config.orgId,
          },
        }
      );

      return {
        success: true,
        message: 'DSR submitted successfully',
        data: response.data,
      };
    } catch (error: any) {
      return {
        success: false,
        message: `Failed to submit DSR: ${error.response?.data?.message || error.message}`,
      };
    }
  }

  async getDSRHistory(startDate: string, endDate: string): Promise<any[]> {
    try {
      const token = await this.getValidAccessToken();
      
      const response = await this.httpClient.get(
        `/api/v1/forms/P_Timesheet/records`,
        {
          headers: {
            'Authorization': `Zoho-oauthtoken ${token}`,
          },
          params: {
            orgId: this.config.orgId,
            criteria: `date:equals:${startDate} AND date:equals:${endDate}`,
          },
        }
      );

      return response.data.data || [];
    } catch (error: any) {
      throw new Error(`Failed to fetch DSR history: ${error.response?.data?.message || error.message}`);
    }
  }

  async getProjects(): Promise<string[]> {
    try {
      const token = await this.getValidAccessToken();
      
      const response = await this.httpClient.get(
        `/api/v1/forms/P_Projects/records`,
        {
          headers: {
            'Authorization': `Zoho-oauthtoken ${token}`,
          },
          params: {
            orgId: this.config.orgId,
          },
        }
      );

      return response.data.data?.map((project: any) => project.ProjectName) || [];
    } catch (error: any) {
      throw new Error(`Failed to fetch projects: ${error.response?.data?.message || error.message}`);
    }
  }
}