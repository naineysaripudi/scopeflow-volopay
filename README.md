# ScopeFlow

ScopeFlow turns a rough client conversation into a structured, editable project brief. Claude performs the writing and reasoning. ScopeFlow saves the result, keeps it live, and lets a human edit, approve, print, or share it.

## Run locally

```powershell
npm install
npm start
```

Open `http://localhost:3000`.

## Public assignment deployment

- Live app: https://scopeflow-volopay.onrender.com
- MCP endpoint: https://scopeflow-volopay.onrender.com/mcp
- Source: https://github.com/naineysaripudi/scopeflow-volopay

## Connect Claude through MCP

### Claude Desktop / local stdio

Add this entry to your Claude Desktop MCP configuration:

```json
{
  "mcpServers": {
    "scopeflow": {
      "command": "node",
      "args": ["C:\\absolute\\path\\to\\scopeflow\\mcp.js"]
    }
  }
}
```

Restart Claude, then ask:

> "Create a ScopeFlow project brief for Acme Retail. They need a 10-week customer support portal, budget $24,000. Objectives: cut response time by 40%, add a customer knowledge base, and give managers a support dashboard. Deliverables: discovery, UX prototype, portal, dashboard, and launch handoff."

### Claude on the web / hosted HTTP

Set `PUBLIC_URL` and deploy the app, then connect the MCP endpoint:

```text
https://YOUR-DOMAIN/mcp
```

Use Streamable HTTP MCP support in Claude.

## MCP tools

- `list_briefs` — list all briefs
- `get_brief` — fetch a brief by ID
- `create_brief` — create a structured brief
- `update_brief` — update an existing brief

## No AI inside the app

ScopeFlow contains no AI provider SDK, API key, model call, or inference endpoint. Claude creates the content through MCP; ScopeFlow only stores and serves it.
