import "dotenv/config";

export type JiraAuthType = "basic" | "pat" | "oauth2";

export type SupportedApiVersion = 2 | 3;

export interface JiraServerConfig {
  baseUrl: string;
  authType: JiraAuthType;
  /** Default / env API version (before per-session overrides). */
  envApiVersion: SupportedApiVersion;
  email?: string;
  apiToken?: string;
  pat?: string;
  oauthAccessToken?: string;
  port: number;
}

function normalizeBaseUrl(url: string): string {
  return url.replace(/\/+$/, "");
}

function parseApiVersion(raw: string | undefined): SupportedApiVersion | undefined {
  if (raw === undefined || raw === "") return undefined;
  if (raw === "2" || raw === "3") return Number(raw) as SupportedApiVersion;
  return undefined;
}

export function resolveApiVersionFromSources(options: {
  fromInitializationOptions?: string | number | undefined;
  fromQuery?: string | null | undefined;
  fromEnv?: string | undefined;
}): SupportedApiVersion {
  const candidates = [
    options.fromInitializationOptions !== undefined && options.fromInitializationOptions !== null
      ? String(options.fromInitializationOptions)
      : undefined,
    options.fromQuery ?? undefined,
    options.fromEnv,
  ];
  for (const c of candidates) {
    const v = parseApiVersion(c);
    if (v !== undefined) return v;
  }
  return 3;
}

export function loadServerConfig(): JiraServerConfig {
  const baseUrlRaw = process.env.JIRA_BASE_URL?.trim();
  if (!baseUrlRaw) {
    console.error("FATAL: JIRA_BASE_URL is required (e.g. https://yourcompany.atlassian.net or https://jira.yourcompany.com)");
    process.exit(1);
  }

  const authType = (process.env.JIRA_AUTH_TYPE?.trim().toLowerCase() || "basic") as JiraAuthType;
  if (!["basic", "pat", "oauth2"].includes(authType)) {
    console.error(`FATAL: JIRA_AUTH_TYPE must be basic, pat, or oauth2 (got: ${process.env.JIRA_AUTH_TYPE})`);
    process.exit(1);
  }

  if (authType === "basic") {
    const email = process.env.JIRA_EMAIL?.trim();
    const apiToken = process.env.JIRA_API_TOKEN?.trim();
    if (!email || !apiToken) {
      console.error("FATAL: JIRA_AUTH_TYPE=basic requires JIRA_EMAIL and JIRA_API_TOKEN");
      process.exit(1);
    }
    return {
      baseUrl: normalizeBaseUrl(baseUrlRaw),
      authType,
      envApiVersion: parseApiVersion(process.env.JIRA_API_VERSION) ?? 3,
      email,
      apiToken,
      port: Number(process.env.PORT) || 3000,
    };
  }

  if (authType === "pat") {
    const pat = process.env.JIRA_PAT?.trim();
    if (!pat) {
      console.error("FATAL: JIRA_AUTH_TYPE=pat requires JIRA_PAT");
      process.exit(1);
    }
    return {
      baseUrl: normalizeBaseUrl(baseUrlRaw),
      authType,
      envApiVersion: parseApiVersion(process.env.JIRA_API_VERSION) ?? 3,
      pat,
      port: Number(process.env.PORT) || 3000,
    };
  }

  // oauth2 — stubbed; optional token for future use
  const oauthAccessToken = process.env.JIRA_OAUTH_ACCESS_TOKEN?.trim();
  if (!oauthAccessToken) {
    console.warn("WARN: JIRA_AUTH_TYPE=oauth2 is not implemented yet. Set JIRA_OAUTH_ACCESS_TOKEN when supported. Tools will return a stub error until then.");
  }
  return {
    baseUrl: normalizeBaseUrl(baseUrlRaw),
    authType,
    envApiVersion: parseApiVersion(process.env.JIRA_API_VERSION) ?? 3,
    oauthAccessToken,
    port: Number(process.env.PORT) || 3000,
  };
}

export function authHeaderForConfig(config: JiraServerConfig): string {
  if (config.authType === "basic" && config.email && config.apiToken) {
    const token = Buffer.from(`${config.email}:${config.apiToken}`, "utf8").toString("base64");
    return `Basic ${token}`;
  }
  if (config.authType === "pat" && config.pat) {
    return `Bearer ${config.pat}`;
  }
  if (config.authType === "oauth2" && config.oauthAccessToken) {
    return `Bearer ${config.oauthAccessToken}`;
  }
  return "";
}
