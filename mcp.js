const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const { createMcpServer } = require('./mcp-server');

async function main() {
  const server = createMcpServer();
  await server.connect(new StdioServerTransport());
}

main().catch(error => {
  console.error(error);
  process.exit(1);
});
