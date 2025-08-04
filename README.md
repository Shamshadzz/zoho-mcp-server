# Zoho MCP Server

This project provides a Model Context Protocol (MCP) server for interacting with Zoho People, allowing you to submit and retrieve Daily Status Reports (DSR) and manage projects via a standardized interface.

## Features

- Submit DSR entries to Zoho People
- Retrieve DSR history for a date range
- List available projects
- Auto-fill DSR entries based on patterns and previous entries

## Prerequisites

- Node.js (v18 or higher recommended)
- npm (comes with Node.js)
- Zoho People API credentials (Client ID, Client Secret, Refresh Token, Org ID)

## Setup

1. **Clone the repository**

   ```sh
   git clone <your-repo-url>
   cd zoho-mcp-server
   ```

2. **Install dependencies**

   ```sh
   npm install
   ```

3. **Configure environment variables**
   Create a `.env` file in the root directory with the following content:
   ```env
   ZOHO_CLIENT_ID=your_zoho_client_id
   ZOHO_CLIENT_SECRET=your_zoho_client_secret
   ZOHO_REFRESH_TOKEN=your_zoho_refresh_token
   ZOHO_ORG_ID=your_zoho_org_id
   ZOHO_BASE_URL=https://people.zoho.com  # Optional, defaults to this value
   ```

## Running the Server

To start the MCP server:

```sh
npm start
```

Or, if you want to run directly with ts-node (for development):

```sh
npx ts-node src/index.ts
```

The server will run using stdio transport and is ready to accept MCP requests.

## Project Structure

- `src/index.ts` - Main server entry point
- `src/zoho-client.ts` - Zoho People API client logic
- `src/types.ts` - Type definitions

## License

MIT
