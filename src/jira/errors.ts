import type { AxiosError } from "axios";
import type { JiraAuthType } from "../config.js";

export class JiraMcpError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly code?: string
  ) {
    super(message);
    this.name = "JiraMcpError";
  }
}

function messageFor401(authType: JiraAuthType): string {
  if (authType === "basic") {
    return "Jira returned 401 Unauthorized. Check JIRA_EMAIL and JIRA_API_TOKEN (API token from Atlassian account).";
  }
  if (authType === "pat") {
    return "Jira returned 401 Unauthorized. Check JIRA_PAT (Personal Access Token).";
  }
  return "Jira returned 401 Unauthorized. OAuth2 is not implemented yet; use basic or PAT, or verify JIRA_OAUTH_ACCESS_TOKEN when supported.";
}

export function handleAxiosError(err: unknown, authType: JiraAuthType): never {
  const ax = err as AxiosError<{ errorMessages?: string[]; errors?: Record<string, string> }>;
  const status = ax.response?.status;
  const data = ax.response?.data;
  const jiraMsg =
    Array.isArray(data?.errorMessages) && data.errorMessages.length > 0
      ? data.errorMessages.join("; ")
      : data?.errors
        ? JSON.stringify(data.errors)
        : ax.message;

  if (status === 401) {
    throw new JiraMcpError(messageFor401(authType), 401);
  }
  if (status === 403) {
    throw new JiraMcpError(
      "Jira returned 403 Forbidden: your account does not have permission for this action.",
      403
    );
  }
  if (status === 404) {
    throw new JiraMcpError(jiraMsg || "Jira returned 404 Not Found.", 404);
  }
  throw new JiraMcpError(jiraMsg || "Jira request failed.", status);
}
