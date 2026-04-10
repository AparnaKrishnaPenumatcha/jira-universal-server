import type { SupportedApiVersion } from "../config.js";

/** Minimal ADF paragraph for Cloud REST v3 description/comment bodies. */
export function plainTextToAdf(text: string): object {
  return {
    type: "doc",
    version: 1,
    content: [
      {
        type: "paragraph",
        content: [{ type: "text", text }],
      },
    ],
  };
}

export function formatDescriptionForCreate(apiVersion: SupportedApiVersion, description: string | undefined): unknown {
  if (description === undefined) return undefined;
  if (apiVersion === 3) return plainTextToAdf(description);
  return description;
}

export function formatCommentBody(apiVersion: SupportedApiVersion, body: string): object {
  if (apiVersion === 3) {
    return { body: plainTextToAdf(body) };
  }
  return { body };
}

export function flattenUser(raw: { accountId?: string; name?: string; displayName?: string; emailAddress?: string } | null | undefined): {
  accountId?: string;
  name?: string;
  displayName?: string;
  email?: string;
} | null {
  if (!raw) return null;
  return {
    accountId: raw.accountId,
    name: raw.name,
    displayName: raw.displayName,
    email: raw.emailAddress,
  };
}

export function flattenStatus(status: { name?: string; id?: string; statusCategory?: { name?: string } } | undefined): object | null {
  if (!status) return null;
  return {
    id: status.id,
    name: status.name,
    category: status.statusCategory?.name,
  };
}

export function flattenIssueSummary(issue: {
  id: string;
  key: string;
  fields?: {
    summary?: string;
    status?: { name?: string; id?: string; statusCategory?: { name?: string } };
    assignee?: { accountId?: string; name?: string; displayName?: string; emailAddress?: string };
    issuetype?: { name?: string; id?: string };
    priority?: { name?: string; id?: string };
    description?: unknown;
  };
}): Record<string, unknown> {
  const f = issue.fields ?? {};
  return {
    id: issue.id,
    key: issue.key,
    summary: f.summary,
    status: flattenStatus(f.status),
    assignee: flattenUser(f.assignee),
    issueType: f.issuetype ? { id: f.issuetype.id, name: f.issuetype.name } : null,
    priority: f.priority ? { id: f.priority.id, name: f.priority.name } : null,
    description: f.description,
  };
}

export function flattenIssueDetail(issue: {
  id: string;
  key: string;
  self?: string;
  fields?: Record<string, unknown>;
}): Record<string, unknown> {
  const f = issue.fields ?? {};
  const assignee = f.assignee as { accountId?: string; name?: string; displayName?: string; emailAddress?: string } | undefined;
  const status = f.status as { name?: string; id?: string; statusCategory?: { name?: string } } | undefined;
  const issuetype = f.issuetype as { name?: string; id?: string } | undefined;
  const priority = f.priority as { name?: string; id?: string } | undefined;
  const project = f.project as { key?: string; id?: string; name?: string } | undefined;

  return {
    id: issue.id,
    key: issue.key,
    self: issue.self,
    summary: f.summary,
    description: f.description,
    status: flattenStatus(status),
    assignee: flattenUser(assignee),
    reporter: flattenUser(f.reporter as typeof assignee),
    issueType: issuetype ? { id: issuetype.id, name: issuetype.name } : null,
    priority: priority ? { id: priority.id, name: priority.name } : null,
    project: project ? { key: project.key, id: project.id, name: project.name } : null,
    labels: f.labels,
    created: f.created,
    updated: f.updated,
  };
}

export function flattenTransition(t: { id?: string; name?: string; to?: { name?: string; id?: string } }): Record<string, unknown> {
  return {
    id: t.id,
    name: t.name,
    toStatus: t.to ? { id: t.to.id, name: t.to.name } : null,
  };
}

export function flattenComment(c: {
  id?: string;
  author?: { displayName?: string; accountId?: string; name?: string };
  body?: unknown;
  created?: string;
  updated?: string;
}): Record<string, unknown> {
  return {
    id: c.id,
    author: flattenUser(c.author),
    body: c.body,
    created: c.created,
    updated: c.updated,
  };
}

export function flattenProject(p: {
  id: string;
  key: string;
  name?: string;
  projectTypeKey?: string;
  simplified?: boolean;
}): Record<string, unknown> {
  return {
    id: p.id,
    key: p.key,
    name: p.name,
    projectTypeKey: p.projectTypeKey,
    simplified: p.simplified,
  };
}
