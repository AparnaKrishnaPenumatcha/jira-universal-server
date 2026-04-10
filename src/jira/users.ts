import type { JiraClients } from "./client.js";
import { handleAxiosError } from "./errors.js";
import { flattenUser } from "./mappers.js";

export async function getCurrentUser(clients: JiraClients): Promise<Record<string, unknown>> {
  try {
    const { data } = await clients.core.get("/myself");
    const base = flattenUser(data);
    return {
      ...base,
      displayName: data.displayName,
      active: data.active,
      timeZone: data.timeZone,
      locale: data.locale,
    };
  } catch (e) {
    handleAxiosError(e, clients.authType);
  }
}

export async function findUsers(clients: JiraClients, query: string): Promise<Record<string, unknown>> {
  try {
    const { data } = await clients.core.get("/user/search", { params: { query } });
    const users = (Array.isArray(data) ? data : []).map(
      (u: { accountId?: string; name?: string; displayName?: string; emailAddress?: string }) => flattenUser(u) ?? {}
    );
    return { query, users, count: users.length };
  } catch (e) {
    handleAxiosError(e, clients.authType);
  }
}
