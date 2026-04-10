import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { JiraClients } from "../jira/client.js";
import type { JiraServerConfig } from "../config.js";
import * as users from "../jira/users.js";
import { catchToToolResult, errorResult, jsonResult } from "./util.js";

function oauthMessage(cfg: JiraServerConfig): string | undefined {
  if (cfg.authType === "oauth2") {
    return "OAuth2 is not implemented yet for this server. Configure JIRA_AUTH_TYPE=basic or pat.";
  }
  return undefined;
}

export function registerUserTools(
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
    "get_current_user",
    {
      description: "Return the authenticated Jira user (GET /myself).",
      inputSchema: z.object({}),
    },
    async (_args, extra) => {
      const g = guard(extra.sessionId);
      if (g) return errorResult(g);
      try {
        return jsonResult(await users.getCurrentUser(getClients(extra.sessionId)!));
      } catch (e) {
        return catchToToolResult(e);
      }
    }
  );

  server.registerTool(
    "find_users",
    {
      description: "Search users by query string (GET /user/search).",
      inputSchema: { query: z.string() },
    },
    async ({ query }, extra) => {
      const g = guard(extra.sessionId);
      if (g) return errorResult(g);
      try {
        return jsonResult(await users.findUsers(getClients(extra.sessionId)!, query));
      } catch (e) {
        return catchToToolResult(e);
      }
    }
  );
}
