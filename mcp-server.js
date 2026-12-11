const { McpServer } = require('@modelcontextprotocol/sdk/server/mcp.js');
const { z } = require('zod');
const store = require('./store');

function createMcpServer() {
  const server = new McpServer({ name: 'scopeflow', version: '1.0.0' });

  server.registerTool('list_briefs', {
    title: 'List project briefs',
    description: 'List all project briefs saved in ScopeFlow.',
    inputSchema: {}
  }, async () => ({
    content: [{ type: 'text', text: JSON.stringify(store.readAll(), null, 2) }]
  }));

  server.registerTool('get_brief', {
    title: 'Get a project brief',
    description: 'Get one project brief by its ID.',
    inputSchema: { id: z.string().describe('The brief ID') }
  }, async ({ id }) => {
    const brief = store.readAll().find(item => item.id === id);
    if (!brief) throw new Error(`Brief not found: ${id}`);
    return { content: [{ type: 'text', text: JSON.stringify(brief, null, 2) }] };
  });

  server.registerTool('create_brief', {
    title: 'Create a project brief',
    description: 'Create a structured, editable project brief in ScopeFlow.',
    inputSchema: {
      title: z.string(),
      client: z.string().optional(),
      summary: z.string(),
      objectives: z.array(z.string()).optional(),
      deliverables: z.array(z.string()).optional(),
      timeline: z.string().optional(),
      budget: z.string().optional(),
      constraints: z.string().optional(),
      status: z.enum(['Draft', 'In review', 'Approved']).optional()
    }
  }, async (args) => {
    const briefs = store.readAll();
    const brief = store.normalize(args);
    briefs.unshift(brief);
    store.writeAll(briefs);
    const baseUrl = process.env.PUBLIC_URL || 'http://localhost:3000';
    return {
      content: [{ type: 'text', text: `Created "${brief.title}" in ScopeFlow.\nBrief ID: ${brief.id}\nOpen: ${baseUrl}/brief/${brief.id}` }]
    };
  });

  server.registerTool('update_brief', {
    title: 'Update a project brief',
    description: 'Update fields on an existing project brief.',
    inputSchema: {
      id: z.string(),
      title: z.string().optional(),
      client: z.string().optional(),
      summary: z.string().optional(),
      objectives: z.array(z.string()).optional(),
      deliverables: z.array(z.string()).optional(),
      timeline: z.string().optional(),
      budget: z.string().optional(),
      constraints: z.string().optional(),
      status: z.enum(['Draft', 'In review', 'Approved']).optional()
    }
  }, async ({ id, ...changes }) => {
    const briefs = store.readAll();
    const index = briefs.findIndex(item => item.id === id);
    if (index === -1) throw new Error(`Brief not found: ${id}`);
    briefs[index] = store.normalize(changes, briefs[index]);
    store.writeAll(briefs);
    return { content: [{ type: 'text', text: `Updated "${briefs[index].title}" successfully.` }] };
  });

  return server;
}

module.exports = { createMcpServer };
