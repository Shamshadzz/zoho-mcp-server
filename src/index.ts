
// src/index.ts
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ErrorCode,
  ListToolsRequestSchema,
  McpError,
} from '@modelcontextprotocol/sdk/types.js';
import { config } from 'dotenv';
import { ZohoClient } from './zoho-client';
import { ZohoConfig, DSREntry } from './types';

// Load environment variables
config();

const server = new Server({
  name: "sequential-thinking-server",
  version: "0.2.0",
});

// Initialize Zoho client
const zohoConfig: ZohoConfig = {
  clientId: process.env.ZOHO_CLIENT_ID!,
  clientSecret: process.env.ZOHO_CLIENT_SECRET!,
  refreshToken: process.env.ZOHO_REFRESH_TOKEN!,
  orgId: process.env.ZOHO_ORG_ID!,
  baseUrl: process.env.ZOHO_BASE_URL || 'https://people.zoho.com',
};

const zohoClient = new ZohoClient(zohoConfig);

// List available tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: 'submit_dsr',
        description: 'Submit a Daily Status Report (DSR) to Zoho People',
        inputSchema: {
          type: 'object',
          properties: {
            date: {
              type: 'string',
              description: 'Date in YYYY-MM-DD format',
            },
            projectName: {
              type: 'string',
              description: 'Name of the project',
            },
            taskDescription: {
              type: 'string',
              description: 'Description of the task performed',
            },
            hoursWorked: {
              type: 'number',
              description: 'Number of hours worked on the task',
            },
            status: {
              type: 'string',
              enum: ['Completed', 'In Progress', 'Pending'],
              description: 'Status of the task',
            },
            remarks: {
              type: 'string',
              description: 'Additional remarks (optional)',
            },
          },
          required: ['date', 'projectName', 'taskDescription', 'hoursWorked', 'status'],
        },
      },
      {
        name: 'get_dsr_history',
        description: 'Get DSR history for a date range',
        inputSchema: {
          type: 'object',
          properties: {
            startDate: {
              type: 'string',
              description: 'Start date in YYYY-MM-DD format',
            },
            endDate: {
              type: 'string',
              description: 'End date in YYYY-MM-DD format',
            },
          },
          required: ['startDate', 'endDate'],
        },
      },
      {
        name: 'get_projects',
        description: 'Get list of available projects from Zoho People',
        inputSchema: {
          type: 'object',
          properties: {},
        },
      },
      {
        name: 'auto_fill_dsr',
        description: 'Automatically fill DSR based on common patterns and previous entries',
        inputSchema: {
          type: 'object',
          properties: {
            date: {
              type: 'string',
              description: 'Date in YYYY-MM-DD format (defaults to today)',
            },
            workingHours: {
              type: 'number',
              description: 'Total working hours for the day (default: 8)',
              default: 8,
            },
            defaultProject: {
              type: 'string',
              description: 'Default project name to use',
            },
            taskTemplate: {
              type: 'string',
              description: 'Template for task description',
            },
          },
        },
      },
    ],
  };
});

// Handle tool calls
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'submit_dsr': {
        if (!args || typeof args !== 'object') {
          throw new McpError(ErrorCode.InvalidParams, 'Missing or invalid arguments for submit_dsr');
        }
        const { date, projectName, taskDescription, hoursWorked, status, remarks } = args as Record<string, unknown>;
        if (
          typeof date !== 'string' ||
          typeof projectName !== 'string' ||
          typeof taskDescription !== 'string' ||
          typeof hoursWorked !== 'number' ||
          typeof status !== 'string'
        ) {
          throw new McpError(ErrorCode.InvalidParams, 'Invalid argument types for submit_dsr');
        }
        const dsrEntry: DSREntry = {
          date,
          projectName,
          taskDescription,
          hoursWorked,
          status: status as 'Completed' | 'In Progress' | 'Pending',
          remarks: typeof remarks === 'string' ? remarks : undefined,
        };
        const result = await zohoClient.submitDSR(dsrEntry);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(result, null, 2),
            },
          ],
        };
      }
      case 'get_dsr_history': {
        if (!args || typeof args !== 'object') {
          throw new McpError(ErrorCode.InvalidParams, 'Missing or invalid arguments for get_dsr_history');
        }
        const { startDate, endDate } = args as Record<string, unknown>;
        if (typeof startDate !== 'string' || typeof endDate !== 'string') {
          throw new McpError(ErrorCode.InvalidParams, 'Invalid argument types for get_dsr_history');
        }
        const history = await zohoClient.getDSRHistory(startDate, endDate);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(history, null, 2),
            },
          ],
        };
      }
      case 'get_projects': {
        const projects = await zohoClient.getProjects();
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(projects, null, 2),
            },
          ],
        };
      }
      case 'auto_fill_dsr': {
        if (!args || typeof args !== 'object') {
          throw new McpError(ErrorCode.InvalidParams, 'Missing or invalid arguments for auto_fill_dsr');
        }
        const { date, workingHours, defaultProject, taskTemplate } = args as Record<string, unknown>;
        const today = new Date().toISOString().split('T')[0];
        const entryDate = typeof date === 'string' ? date : today;
        const hours = typeof workingHours === 'number' ? workingHours : 8;
        // Get available projects
        const projects = await zohoClient.getProjects();
        const project = typeof defaultProject === 'string' ? defaultProject : (projects[0] || 'General');
        // Create auto-filled DSR entry
        const autoEntry: DSREntry = {
          date: entryDate,
          projectName: project,
          taskDescription: typeof taskTemplate === 'string' ? taskTemplate : `Development and maintenance tasks for ${entryDate}`,
          hoursWorked: hours,
          status: 'Completed',
          remarks: 'Auto-generated DSR entry',
        };
        const result = await zohoClient.submitDSR(autoEntry);
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                autoFilledEntry: autoEntry,
                submissionResult: result,
              }, null, 2),
            },
          ],
        };
      }
      default:
        throw new McpError(ErrorCode.MethodNotFound, `Unknown tool: ${name}`);
    }
  } catch (error) {
    throw new McpError(ErrorCode.InternalError, `Tool execution failed: ${error}`);
  }
});

// Start the server
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error('Zoho People DSR MCP server running on stdio');
}

main().catch((error) => {
  console.error('Server failed to start:', error);
  process.exit(1);
});