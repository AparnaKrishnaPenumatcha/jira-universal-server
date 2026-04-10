import axios, { type AxiosInstance } from "axios";
import type { JiraServerConfig, SupportedApiVersion } from "../config.js";
import { authHeaderForConfig } from "../config.js";

export interface JiraClients {
  core: AxiosInstance;
  agile: AxiosInstance;
  apiVersion: SupportedApiVersion;
  authType: JiraServerConfig["authType"];
}

export function createJiraClients(serverConfig: JiraServerConfig, apiVersion: SupportedApiVersion): JiraClients {
  const auth = authHeaderForConfig(serverConfig);
  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };
  if (auth) headers.Authorization = auth;

  const coreBase = `${serverConfig.baseUrl}/rest/api/${apiVersion}`;
  const agileBase = `${serverConfig.baseUrl}/rest/agile/1.0`;

  const core = axios.create({ baseURL: coreBase, headers });
  const agile = axios.create({ baseURL: agileBase, headers });

  return { core, agile, apiVersion, authType: serverConfig.authType };
}
