import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { JiraClients } from "../jira/client.js";
import type { JiraServerConfig } from "../config.js";
import * as projects from "../jira/projects.js";
import { catchToToolResult, errorResult, jsonResult } from "./util.js";

function oauthMessage(cfg: JiraServerConfig): string | undefined {
  if (cfg.authType === "oauth2") {
    return "OAuth2 is not implemented yet for this server. Configure JIRA_AUTH_TYPE=basic or pat.";
  }
  return undefined;
}

export function registerProjectTools(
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
    "list_projects",
    {
      description: "List Jira projects visible to the current user.",
      inputSchema: z.object({}),
    },
    async (_args, extra) => {
      const g = guard(extra.sessionId);
      if (g) return errorResult(g);
      try {
        return jsonResult(await projects.listProjects(getClients(extra.sessionId)!));
      } catch (e) {
        return catchToToolResult(e);
      }
    }
  );

  server.registerTool(
    "get_project",
    {
      description: "Get a project by key.",
      inputSchema: { projectKey: z.string() },
    },
    async ({ projectKey }, extra) => {
      const g = guard(extra.sessionId);
      if (g) return errorResult(g);
      try {
        return jsonResult(await projects.getProject(getClients(extra.sessionId)!, projectKey));
      } catch (e) {
        return catchToToolResult(e);
      }
    }
  );

  server.registerTool(
    "get_project_statuses",
    {
      description: "Statuses grouped by issue type for a project.",
      inputSchema: { projectKey: z.string() },
    },
    async ({ projectKey }, extra) => {
      const g = guard(extra.sessionId);
      if (g) return errorResult(g);
      try {
        return jsonResult(await projects.getProjectStatuses(getClients(extra.sessionId)!, projectKey));
      } catch (e) {
        return catchToToolResult(e);
      }
    }
  );
}
