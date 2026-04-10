import type { JiraClients } from "./client.js";
import { handleAxiosError } from "./errors.js";
import {
  flattenComment,
  flattenIssueDetail,
  flattenIssueSummary,
  flattenTransition,
  formatCommentBody,
  formatDescriptionForCreate,
} from "./mappers.js";

export async function getIssue(clients: JiraClients, issueKey: string): Promise<Record<string, unknown>> {
  try {
    const { data } = await clients.core.get(`/issue/${encodeURIComponent(issueKey)}`, {
      params: { fields: "summary,status,assignee,reporter,description,issuetype,priority,project,labels,created,updated" },
    });
    return flattenIssueDetail(data);
  } catch (e) {
    handleAxiosError(e, clients.authType);
  }
}

export async function createIssue(
  clients: JiraClients,
  input: { projectKey: string; summary: string; issueType: string; description?: string }
): Promise<Record<string, unknown>> {
  const desc = formatDescriptionForCreate(clients.apiVersion, input.description);
  const fields: Record<string, unknown> = {
    project: { key: input.projectKey },
    summary: input.summary,
    issuetype: { name: input.issueType },
  };
  if (desc !== undefined) fields.description = desc;
  try {
    const { data } = await clients.core.post("/issue", { fields });
    return { id: data.id, key: data.key, self: data.self };
  } catch (e) {
    handleAxiosError(e, clients.authType);
  }
}

export async function updateIssue(
  clients: JiraClients,
  issueKey: string,
  fields: Record<string, unknown>
): Promise<Record<string, unknown>> {
  try {
    await clients.core.put(`/issue/${encodeURIComponent(issueKey)}`, { fields });
    return { ok: true, issueKey };
  } catch (e) {
    handleAxiosError(e, clients.authType);
  }
}

export async function deleteIssue(clients: JiraClients, issueKey: string): Promise<Record<string, unknown>> {
  try {
    await clients.core.delete(`/issue/${encodeURIComponent(issueKey)}`);
    return { ok: true, issueKey };
  } catch (e) {
    handleAxiosError(e, clients.authType);
  }
}

export async function getTransitions(clients: JiraClients, issueKey: string): Promise<Record<string, unknown>> {
  try {
    const { data } = await clients.core.get(`/issue/${encodeURIComponent(issueKey)}/transitions`);
    const transitions = (data.transitions ?? []).map((t: Parameters<typeof flattenTransition>[0]) => flattenTransition(t));
    return { issueKey, transitions };
  } catch (e) {
    handleAxiosError(e, clients.authType);
  }
}

export async function transitionIssue(
  clients: JiraClients,
  issueKey: string,
  transitionId: string
): Promise<Record<string, unknown>> {
  try {
    await clients.core.post(`/issue/${encodeURIComponent(issueKey)}/transitions`, {
      transition: { id: transitionId },
    });
    return { ok: true, issueKey, transitionId };
  } catch (e) {
    handleAxiosError(e, clients.authType);
  }
}

export async function addComment(clients: JiraClients, issueKey: string, body: string): Promise<Record<string, unknown>> {
  try {
    const payload = formatCommentBody(clients.apiVersion, body);
    const { data } = await clients.core.post(`/issue/${encodeURIComponent(issueKey)}/comment`, payload);
    return flattenComment(data);
  } catch (e) {
    handleAxiosError(e, clients.authType);
  }
}

export async function getComments(clients: JiraClients, issueKey: string): Promise<Record<string, unknown>> {
  try {
    const { data } = await clients.core.get(`/issue/${encodeURIComponent(issueKey)}/comment`);
    const comments = (data.comments ?? []).map((c: Parameters<typeof flattenComment>[0]) => flattenComment(c));
    return { issueKey, comments };
  } catch (e) {
    handleAxiosError(e, clients.authType);
  }
}

export async function assignIssue(
  clients: JiraClients,
  issueKey: string,
  accountId: string
): Promise<Record<string, unknown>> {
  try {
    await clients.core.put(`/issue/${encodeURIComponent(issueKey)}/assignee`, { accountId });
    return { ok: true, issueKey, accountId };
  } catch (e) {
    handleAxiosError(e, clients.authType);
  }
}
