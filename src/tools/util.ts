import type { JiraMcpError } from "../jira/errors.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";

export function jsonResult(data: unknown): CallToolResult {
  return {
    content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
  };
}

export function errorResult(message: string): CallToolResult {
  return {
    isError: true,
    content: [{ type: "text", text: message }],
  };
}

export function catchToToolResult(err: unknown, fallback = "Tool failed"): CallToolResult {
  if (err && typeof err === "object" && "message" in err) {
    const je = err as JiraMcpError;
    return errorResult(typeof je.message === "string" ? je.message : fallback);
  }
  return errorResult(fallback);
}
