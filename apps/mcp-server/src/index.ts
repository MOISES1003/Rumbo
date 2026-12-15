import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  GetPromptRequestSchema,
  ListPromptsRequestSchema,
  ListResourcesRequestSchema,
  ListToolsRequestSchema,
  ReadResourceRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { getMcpUserId } from "./context";
import { getPrompt, promptDefinitions } from "./prompts/prompts";
import { listResources, readResource } from "./resources/resources";
import { callTool, toolDefinitions } from "./tools/tools";

/**
 * Thin MCP adapter (spec M10): delegates every tool/resource/prompt to the
 * same @rumbo/core services the web app uses. The user context is explicit
 * (RUMBO_MCP_USER_ID); writes additionally require RUMBO_MCP_ALLOW_WRITES=1.
 */
const server = new Server(
  { name: "rumbo-mcp-server", version: "0.1.0" },
  { capabilities: { tools: {}, resources: {}, prompts: {} } },
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: toolDefinitions }));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  try {
    const userId = getMcpUserId();
    return await callTool(request.params.name, request.params.arguments, userId);
  } catch (error) {
    return {
      content: [{ type: "text" as const, text: JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }, null, 2) }],
      isError: true,
    };
  }
});

server.setRequestHandler(ListResourcesRequestSchema, async () => listResources(getMcpUserId()));

server.setRequestHandler(ReadResourceRequestSchema, async (request) => readResource(request.params.uri, getMcpUserId()));

server.setRequestHandler(ListPromptsRequestSchema, async () => ({ prompts: promptDefinitions }));

server.setRequestHandler(GetPromptRequestSchema, async (request) => getPrompt(request.params.name, request.params.arguments, getMcpUserId()));

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Rumbo MCP Server running on stdio");
}

void main().catch((error) => {
  console.error("Fatal error in main():", error);
  process.exit(1);
});
