// Usage, after npm run build, with the database running:
//   node dist/mcp-stdio.js
// Serves the portfolio tools over stdio, for an MCP client that starts this process.
// stdout carries the protocol, so the logs go to stderr.
import { NestFactory } from '@nestjs/core';
import { McpStdioLogger, McpStdioServer } from '@nestjs/mcp';
import { AppModule } from './app.module.js';

const app = await NestFactory.createApplicationContext(AppModule, {
  logger: new McpStdioLogger(),
});
await app.get(McpStdioServer).listen();
await app.close();
