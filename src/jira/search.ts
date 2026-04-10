import type { JiraClients } from "./client.js";
import { handleAxiosError } from "./errors.js";
import { flattenIssueSummary } from "./mappers.js";

export async function searchIssues(
  clients: JiraClients,
  input: {
    jql: string;
    fields?: string[];
    maxResults?: number;
    startAt?: number;
  }
): Promise<Record<string, unknown>> {
  const fields = input.fields?.length ? input.fields : ["summary", "status", "assignee", "issuetype", "priority"];
  const body = {
    jql: input.jql,
    fields,
    maxResults: input.maxResults ?? 50,
    startAt: input.startAt ?? 0,
  };
  try {
    const { data } = await clients.core.post("/search", body);
    const issues = (data.issues ?? []).map((i: Parameters<typeof flattenIssueSummary>[0]) => flattenIssueSummary(i));
    return {
      total: data.total ?? issues.length,
      startAt: data.startAt ?? body.startAt,
      maxResults: data.maxResults ?? body.maxResults,
      issues,
    };
  } catch (e) {
    handleAxiosError(e, clients.authType);
  }
}

export async function getMyIssues(clients: JiraClients): Promise<Record<string, unknown>> {
  return searchIssues(clients, {
    jql: "assignee = currentUser() AND resolution = Unresolved",
    maxResults: 50,
    startAt: 0,
  });
}
