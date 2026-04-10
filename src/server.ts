import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { JiraServerConfig } from "./config.js";
import type { JiraClients } from "./jira/client.js";
import { registerAgileTools } from "./tools/agile.js";
import { registerIssueTools } from "./tools/issues.js";
import { registerProjectTools } from "./tools/projects.js";
import { registerSearchTools } from "./tools/search.js";
import { registerUserTools } from "./tools/users.js";

export function createJiraUniversalServer(
  jiraConfig: JiraServerConfig,
  getClients: (sessionId?: string) => JiraClients | undefined
): McpServer {
  const server = new McpServer({
    name: "jira-universal-server",
    version: "0.1.0",
  });
  registerIssueTools(server, jiraConfig, getClients);
  registerSearchTools(server, jiraConfig, getClients);
  registerProjectTools(server, jiraConfig, getClients);
  registerUserTools(server, jiraConfig, getClients);
  registerAgileTools(server, jiraConfig, getClients);
  return server;
}
