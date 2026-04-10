import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import type { JiraClients } from "../jira/client.js";
import type { JiraServerConfig } from "../config.js";
import * as issues from "../jira/issues.js";
import { catchToToolResult, errorResult, jsonResult } from "./util.js";

function oauthMessage(cfg: JiraServerConfig): string | undefined {
  if (cfg.authType === "oauth2") {
    return "OAuth2 is not implemented yet for this server. Configure JIRA_AUTH_TYPE=basic or pat.";
  }
  return undefined;
}

export function registerIssueTools(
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
    "get_issue",
    {
      description: "Fetch a Jira issue by key (e.g. PROJ-123).",
      inputSchema: { issueKey: z.string().describe("Issue key") },
    },
    async ({ issueKey }, extra) => {
      const g = guard(extra.sessionId);
      if (g) return errorResult(g);
      try {
        return jsonResult(await issues.getIssue(getClients(extra.sessionId)!, issueKey));
      } catch (e) {
        return catchToToolResult(e);
      }
    }
  );

  server.registerTool(
    "create_issue",
    {
      description: "Create a Jira issue in a project.",
      inputSchema: {
        projectKey: z.string(),
        summary: z.string(),
        issueType: z.string().describe("Issue type name, e.g. Task, Bug, Story"),
        description: z.string().optional(),
      },
    },
    async (args, extra) => {
      const g = guard(extra.sessionId);
      if (g) return errorResult(g);
      try {
        return jsonResult(await issues.createIssue(getClients(extra.sessionId)!, args));
      } catch (e) {
        return catchToToolResult(e);
      }
    }
  );

  server.registerTool(
    "update_issue",
    {
      description: "Update issue fields (Jira field JSON shape for your API version).",
      inputSchema: {
        issueKey: z.string(),
        fields: z.record(z.string(), z.unknown()).describe("Field id/name → value map"),
      },
    },
    async ({ issueKey, fields }, extra) => {
      const g = guard(extra.sessionId);
      if (g) return errorResult(g);
      try {
        return jsonResult(await issues.updateIssue(getClients(extra.sessionId)!, issueKey, fields));
      } catch (e) {
        return catchToToolResult(e);
      }
    }
  );

  server.registerTool(
    "delete_issue",
    {
      description: "Delete a Jira issue.",
      inputSchema: { issueKey: z.string() },
    },
    async ({ issueKey }, extra) => {
      const g = guard(extra.sessionId);
      if (g) return errorResult(g);
      try {
        return jsonResult(await issues.deleteIssue(getClients(extra.sessionId)!, issueKey));
      } catch (e) {
        return catchToToolResult(e);
      }
    }
  );

  server.registerTool(
    "get_transitions",
    {
      description: "List available workflow transitions for an issue.",
      inputSchema: { issueKey: z.string() },
    },
    async ({ issueKey }, extra) => {
      const g = guard(extra.sessionId);
      if (g) return errorResult(g);
      try {
        return jsonResult(await issues.getTransitions(getClients(extra.sessionId)!, issueKey));
      } catch (e) {
        return catchToToolResult(e);
      }
    }
  );

  server.registerTool(
    "transition_issue",
    {
      description: "Move an issue through a workflow transition.",
      inputSchema: {
        issueKey: z.string(),
        transitionId: z.string().describe("Transition id from get_transitions"),
      },
    },
    async ({ issueKey, transitionId }, extra) => {
      const g = guard(extra.sessionId);
      if (g) return errorResult(g);
      try {
        return jsonResult(await issues.transitionIssue(getClients(extra.sessionId)!, issueKey, transitionId));
      } catch (e) {
        return catchToToolResult(e);
      }
    }
  );

  server.registerTool(
    "add_comment",
    {
      description: "Add a comment to an issue (plain text; formatted for v2 vs v3 automatically).",
      inputSchema: { issueKey: z.string(), body: z.string() },
    },
    async ({ issueKey, body }, extra) => {
      const g = guard(extra.sessionId);
      if (g) return errorResult(g);
      try {
        return jsonResult(await issues.addComment(getClients(extra.sessionId)!, issueKey, body));
      } catch (e) {
        return catchToToolResult(e);
      }
    }
  );

  server.registerTool(
    "get_comments",
    {
      description: "List comments on an issue.",
      inputSchema: { issueKey: z.string() },
    },
    async ({ issueKey }, extra) => {
      const g = guard(extra.sessionId);
      if (g) return errorResult(g);
      try {
        return jsonResult(await issues.getComments(getClients(extra.sessionId)!, issueKey));
      } catch (e) {
        return catchToToolResult(e);
      }
    }
  );

  server.registerTool(
    "assign_issue",
    {
      description: "Assign an issue by account id (Cloud) or compatible id for your instance.",
      inputSchema: { issueKey: z.string(), accountId: z.string() },
    },
    async ({ issueKey, accountId }, extra) => {
      const g = guard(extra.sessionId);
      if (g) return errorResult(g);
      try {
        return jsonResult(await issues.assignIssue(getClients(extra.sessionId)!, issueKey, accountId));
      } catch (e) {
        return catchToToolResult(e);
      }
    }
  );
}
