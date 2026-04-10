import type { SupportedApiVersion } from "./config.js";
import { resolveApiVersionFromSources } from "./config.js";

/**
 * Read apiVersion from raw initialize JSON-RPC (before Zod strips initializationOptions)
 * and URL query, with env + default fallback.
 */
export function parseApiVersionFromMcpRequest(parsedBody: unknown, requestUrl: string | undefined): SupportedApiVersion {
  let fromInit: string | undefined;
  const msg = Array.isArray(parsedBody) ? parsedBody[0] : parsedBody;
  if (msg && typeof msg === "object" && "method" in msg && (msg as { method: string }).method === "initialize") {
    const params = (msg as { params?: Record<string, unknown> }).params;
    const initOpts = params?.initializationOptions as Record<string, unknown> | undefined;
    if (initOpts?.apiVersion !== undefined && initOpts?.apiVersion !== null) {
      fromInit = String(initOpts.apiVersion);
    }
  }
  const q = requestUrl ? new URL(requestUrl, "http://127.0.0.1").searchParams.get("apiVersion") : null;
  return resolveApiVersionFromSources({
    fromInitializationOptions: fromInit,
    fromQuery: q,
    fromEnv: process.env.JIRA_API_VERSION,
  });
}
