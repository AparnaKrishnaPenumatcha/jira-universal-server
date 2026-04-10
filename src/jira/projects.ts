import type { JiraClients } from "./client.js";
import { handleAxiosError } from "./errors.js";
import { flattenProject } from "./mappers.js";

export async function listProjects(clients: JiraClients): Promise<Record<string, unknown>> {
  try {
    const { data } = await clients.core.get("/project");
    const projects = (Array.isArray(data) ? data : []).map((p: Parameters<typeof flattenProject>[0]) => flattenProject(p));
    return { projects, count: projects.length };
  } catch (e) {
    handleAxiosError(e, clients.authType);
  }
}

export async function getProject(clients: JiraClients, projectKey: string): Promise<Record<string, unknown>> {
  try {
    const { data } = await clients.core.get(`/project/${encodeURIComponent(projectKey)}`);
    return flattenProject(data);
  } catch (e) {
    handleAxiosError(e, clients.authType);
  }
}

export async function getProjectStatuses(clients: JiraClients, projectKey: string): Promise<Record<string, unknown>> {
  try {
    const { data } = await clients.core.get(`/project/${encodeURIComponent(projectKey)}/statuses`);
    const simplified = (Array.isArray(data) ? data : []).map(
      (issueType: { name?: string; statuses?: { id?: string; name?: string }[] }) => ({
        issueTypeName: issueType.name,
        statuses: (issueType.statuses ?? []).map(s => ({ id: s.id, name: s.name })),
      })
    );
    return { projectKey, issueTypes: simplified };
  } catch (e) {
    handleAxiosError(e, clients.authType);
  }
}
