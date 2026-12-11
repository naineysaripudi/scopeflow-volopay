const express = require('express');
const fs = require('fs');
const path = require('path');
const { randomUUID } = require('crypto');
const { StreamableHTTPServerTransport } = require('@modelcontextprotocol/sdk/server/streamableHttp.js');
const { createMcpServer } = require('./mcp-server');
const store = require('./store');

const app = express();
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'ScopeFlow', aiInsideApp: false });
});

app.get('/api/briefs', (req, res) => res.json(store.readAll()));

app.get('/api/briefs/:id', (req, res) => {
  const brief = store.readAll().find(item => item.id === req.params.id);
  if (!brief) return res.status(404).json({ error: 'Brief not found' });
  res.json(brief);
});

app.post('/api/briefs', (req, res) => {
  const briefs = store.readAll();
  const brief = store.normalize(req.body);
  briefs.unshift(brief);
  store.writeAll(briefs);
  res.status(201).json(brief);
});

app.put('/api/briefs/:id', (req, res) => {
  const briefs = store.readAll();
  const index = briefs.findIndex(item => item.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Brief not found' });
  briefs[index] = store.normalize(req.body, briefs[index]);
  store.writeAll(briefs);
  res.json(briefs[index]);
});

app.delete('/api/briefs/:id', (req, res) => {
  const briefs = store.readAll();
  const index = briefs.findIndex(item => item.id === req.params.id);
  if (index === -1) return res.status(404).json({ error: 'Brief not found' });
  briefs.splice(index, 1);
  store.writeAll(briefs);
  res.status(204).end();
});

const mcpSessions = new Map();

app.all('/mcp', async (req, res) => {
  try {
    const sessionId = req.headers['mcp-session-id'];
    let transport = sessionId ? mcpSessions.get(sessionId) : undefined;

    if (!transport && req.method === 'POST' && req.body?.method === 'initialize') {
      transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: randomUUID,
        onsessioninitialized: id => mcpSessions.set(id, transport)
      });
      const mcpServer = createMcpServer();
      await mcpServer.connect(transport);
    }

    if (!transport) {
      if (req.method === 'DELETE') return res.status(404).end();
      return res.status(400).json({
        jsonrpc: '2.0',
        error: { code: -32000, message: 'Missing or invalid MCP session. Initialize first.' },
        id: null
      });
    }

    await transport.handleRequest(req, res, req.body);
  } catch (error) {
    console.error(error);
    if (!res.headersSent) res.status(500).json({ error: 'MCP request failed' });
  }
});

app.get('/brief/:id', (req, res) => {
  res.type('html').send(fs.readFileSync(path.join(__dirname, 'public', 'index.html')));
});

app.get('/share/:id', (req, res) => {
  res.type('html').send(fs.readFileSync(path.join(__dirname, 'public', 'index.html')));
});

const port = process.env.PORT || 3000;
app.listen(port, () => {
  console.log(`ScopeFlow running at http://localhost:${port}`);
  console.log(`MCP endpoint at http://localhost:${port}/mcp`);
});
