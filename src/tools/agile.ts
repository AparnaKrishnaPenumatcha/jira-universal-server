import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { JiraClients } from "../jira/client.js";
import type { JiraServerConfig } from "../config.js";
import * as agile from "../jira/agile.js";
import { catchToToolResult, errorResult, jsonResult } from "./util.js";

function oauthMessage(cfg: JiraServerConfig): string | undefined {
  if (cfg.authType === "oauth2") {
    return "OAuth2 is not implemented yet for this server. Configure JIRA_AUTH_TYPE=basic or pat.";
  }
  return undefined;
}

export function registerAgileTools(
  server: McpServer,
  jiraConfig: JiraServerConfig,
  getClients: (sessionId?: string) => JiraClients | undefined
): void {
  const guard = (sessionId?: string) => {
    const o = oauthMessage(jiraConfig);
    if (o) return o;
    const c = getClients(sessionId);
    if (!c) return "No Jira API session for this MCP connection. Re-initialize the client.";
    return undefined;
  };

  server.registerTool(
    "list_boards",
    {
      description: "List agile boards (optional project key filter). May be unavailable without Jira Software.",
      inputSchema: { projectKey: z.string().optional().describe("Filter boards by project key or id") },
    },
    async ({ projectKey }, extra) => {
      const g = guard(extra.sessionId);
      if (g) return errorResult(g);
      try {
        return jsonResult(await agile.listBoards(getClients(extra.sessionId)!, projectKey));
      } catch (e) {
        return catchToToolResult(e);
      }
    }
  );

  server.registerTool(
    "list_sprints",
    {
      description: "List sprints on a board.",
      inputSchema: {
        boardId: z.number().int(),
        state: z.enum(["future", "active", "closed"]).optional(),
      },
    },
    async ({ boardId, state }, extra) => {
      const g = guard(extra.sessionId);
      if (g) return errorResult(g);
      try {
        return jsonResult(await agile.listSprints(getClients(extra.sessionId)!, boardId, state));
      } catch (e) {
        return catchToToolResult(e);
      }
    }
  );

  server.registerTool(
    "get_sprint_issues",
    {
      description: "Issues in a sprint.",
      inputSchema: { sprintId: z.number().int() },
    },
    async ({ sprintId }, extra) => {
      const g = guard(extra.sessionId);
      if (g) return errorResult(g);
      try {
        return jsonResult(await agile.getSprintIssues(getClients(extra.sessionId)!, sprintId));
      } catch (e) {
        return catchToToolResult(e);
      }
    }
  );
}
