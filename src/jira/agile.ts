import type { AxiosError } from "axios";
import type { JiraClients } from "./client.js";
import { handleAxiosError } from "./errors.js";

function agileUnavailableMessage(): Record<string, unknown> {
  return {
    ok: false,
    message:
      "Agile (boards/sprints) returned 404. The Jira Agile / Jira Software REST API may not be available on this instance (plugin not installed or endpoint disabled on Data Center).",
  };
}

export async function listBoards(clients: JiraClients, projectKey?: string): Promise<Record<string, unknown>> {
  try {
    const params = projectKey ? { projectKeyOrId: projectKey } : undefined;
    const { data } = await clients.agile.get("/board", { params });
    const values = (data.values ?? []).map((b: { id: number; name: string; type?: string }) => ({
      id: b.id,
      name: b.name,
      type: b.type,
    }));
    return { boards: values, count: values.length };
  } catch (e) {
    const ax = e as AxiosError;
    if (ax.response?.status === 404) return agileUnavailableMessage();
    handleAxiosError(e, clients.authType);
  }
}

export async function listSprints(
  clients: JiraClients,
  boardId: number,
  state?: string
): Promise<Record<string, unknown>> {
  try {
    const params = state ? { state } : undefined;
    const { data } = await clients.agile.get(`/board/${boardId}/sprint`, { params });
    const values = (data.values ?? []).map(
      (s: { id: number; name?: string; state?: string; startDate?: string; endDate?: string }) => ({
        id: s.id,
        name: s.name,
        state: s.state,
        startDate: s.startDate,
        endDate: s.endDate,
      })
    );
    return { boardId, sprints: values, count: values.length };
  } catch (e) {
    const ax = e as AxiosError;
    if (ax.response?.status === 404) return agileUnavailableMessage();
    handleAxiosError(e, clients.authType);
  }
}

export async function getSprintIssues(clients: JiraClients, sprintId: number): Promise<Record<string, unknown>> {
  try {
    const { data } = await clients.agile.get(`/sprint/${sprintId}/issue`, {
      params: { fields: "summary,status,assignee,issuetype" },
    });
    const issues = (data.issues ?? []).map(
      (i: { id: string; key: string; fields?: { summary?: string; status?: { name?: string }; assignee?: { displayName?: string } } }) => ({
        id: i.id,
        key: i.key,
        summary: i.fields?.summary,
        status: i.fields?.status?.name,
        assignee: i.fields?.assignee?.displayName,
      })
    );
    return {
      sprintId,
      issues,
      count: issues.length,
      total: data.total ?? issues.length,
      startAt: data.startAt,
      maxResults: data.maxResults,
    };
  } catch (e) {
    const ax = e as AxiosError;
    if (ax.response?.status === 404) return agileUnavailableMessage();
    handleAxiosError(e, clients.authType);
  }
}
