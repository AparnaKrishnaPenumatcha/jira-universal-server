import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { JiraClients } from "../jira/client.js";
import type { JiraServerConfig } from "../config.js";
import * as search from "../jira/search.js";
import { catchToToolResult, errorResult, jsonResult } from "./util.js";

function oauthMessage(cfg: JiraServerConfig): string | undefined {
  if (cfg.authType === "oauth2") {
    return "OAuth2 is not implemented yet for this server. Configure JIRA_AUTH_TYPE=basic or pat.";
  }
  return undefined;
}

export function registerSearchTools(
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
    "search_issues",
    {
      description: "Search issues with JQL (POST /search). Pagination via startAt and maxResults.",
      inputSchema: {
        jql: z.string(),
        fields: z.array(z.string()).optional().describe("Field ids to return"),
        maxResults: z.number().int().positive().max(500).optional(),
        startAt: z.number().int().min(0).optional(),
      },
    },
    async (args, extra) => {
      const g = guard(extra.sessionId);
      if (g) return errorResult(g);
      try {
        return jsonResult(await search.searchIssues(getClients(extra.sessionId)!, args));
      } catch (e) {
        return catchToToolResult(e);
      }
    }
  );

  server.registerTool(
    "get_my_issues",
    {
      description: "Unresolved issues assigned to the current user.",
      inputSchema: z.object({}),
    },
    async (_args, extra) => {
      const g = guard(extra.sessionId);
      if (g) return errorResult(g);
      try {
        return jsonResult(await search.getMyIssues(getClients(extra.sessionId)!));
      } catch (e) {
        return catchToToolResult(e);
      }
    }
  );
}
