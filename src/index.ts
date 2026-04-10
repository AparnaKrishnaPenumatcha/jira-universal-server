#!/usr/bin/env node
import { randomUUID } from "node:crypto";
import { createServer, type IncomingMessage, type ServerResponse } from "node:http";
import { isInitializeRequest } from "@modelcontextprotocol/sdk/types.js";

function isInitializeBody(body: unknown): boolean {
  if (Array.isArray(body)) {
    return body.length === 1 && isInitializeRequest(body[0]);
  }
  return isInitializeRequest(body);
}
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import { loadServerConfig } from "./config.js";
import { createJiraClients, type JiraClients } from "./jira/client.js";
import { parseApiVersionFromMcpRequest } from "./init-version.js";
import { createJiraUniversalServer } from "./server.js";

function readJsonBody(req: IncomingMessage): Promise<unknown> {
  return new Promise((resolve, reject) => {
    const chunks: Buffer[] = [];
    req.on("data", chunk => chunks.push(chunk));
    req.on("end", () => {
      const raw = Buffer.concat(chunks).toString("utf8");
      if (!raw.trim()) {
        resolve(undefined);
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new SyntaxError("Invalid JSON body"));
      }
    });
    req.on("error", reject);
  });
}

const jiraConfig = loadServerConfig();
const sessionClients = new Map<string, JiraClients>();
const transports: Record<string, StreamableHTTPServerTransport> = {};

function getClients(sessionId?: string): JiraClients | undefined {
  if (!sessionId) return undefined;
  return sessionClients.get(sessionId);
}

async function handleMcpPost(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const sessionHeader = req.headers["mcp-session-id"];
  const sessionId = Array.isArray(sessionHeader) ? sessionHeader[0] : sessionHeader;

  let parsedBody: unknown;
  try {
    parsedBody = await readJsonBody(req);
  } catch {
    res.writeHead(400, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ jsonrpc: "2.0", error: { code: -32700, message: "Parse error" }, id: null }));
    return;
  }

  try {
    let transport: StreamableHTTPServerTransport;

    if (sessionId && transports[sessionId]) {
      transport = transports[sessionId];
    } else if (!sessionId && parsedBody !== undefined && isInitializeBody(parsedBody)) {
      const resolvedVersion = parseApiVersionFromMcpRequest(parsedBody, req.url);

      transport = new StreamableHTTPServerTransport({
        sessionIdGenerator: () => randomUUID(),
        onsessioninitialized: sid => {
          sessionClients.set(sid, createJiraClients(jiraConfig, resolvedVersion));
          transports[sid] = transport;
        },
      });

      transport.onclose = () => {
        const sid = transport.sessionId;
        if (sid) {
          delete transports[sid];
          sessionClients.delete(sid);
        }
      };

      const mcp = createJiraUniversalServer(jiraConfig, getClients);
      await mcp.connect(transport);
      await transport.handleRequest(req, res, parsedBody);
      return;
    } else {
      res.writeHead(400, { "Content-Type": "application/json" });
      res.end(
        JSON.stringify({
          jsonrpc: "2.0",
          error: { code: -32000, message: "Bad Request: missing Mcp-Session-Id or invalid initialize payload" },
          id: null,
        })
      );
      return;
    }

    await transport.handleRequest(req, res, parsedBody);
  } catch (err) {
    console.error(err);
    if (!res.headersSent) {
      res.writeHead(500, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ jsonrpc: "2.0", error: { code: -32603, message: "Internal error" }, id: null }));
    }
  }
}

async function handleMcpGetOrDelete(req: IncomingMessage, res: ServerResponse): Promise<void> {
  const sessionHeader = req.headers["mcp-session-id"];
  const sessionId = Array.isArray(sessionHeader) ? sessionHeader[0] : sessionHeader;
  if (!sessionId || !transports[sessionId]) {
    res.writeHead(400, { "Content-Type": "text/plain" });
    res.end("Invalid or missing Mcp-Session-Id");
    return;
  }
  try {
    await transports[sessionId].handleRequest(req, res);
  } catch (err) {
    console.error(err);
    if (!res.headersSent) {
      res.writeHead(500).end();
    }
  }
}

const httpServer = createServer(async (req, res) => {
  const hostUrl = new URL(req.url || "/", `http://${req.headers.host || "localhost"}`);
  if (hostUrl.pathname !== "/mcp") {
    res.writeHead(404, { "Content-Type": "application/json" });
    res.end(JSON.stringify({ error: "Not Found", hint: "MCP endpoint is POST/GET/DELETE /mcp" }));
    return;
  }

  if (req.method === "POST") {
    await handleMcpPost(req, res);
    return;
  }
  if (req.method === "GET" || req.method === "DELETE") {
    await handleMcpGetOrDelete(req, res);
    return;
  }
  res.writeHead(405, { Allow: "POST, GET, DELETE" });
  res.end();
});

httpServer.listen(jiraConfig.port, () => {
  console.error(`jira-universal-server listening on http://localhost:${jiraConfig.port}/mcp`);
});

process.on("SIGINT", async () => {
  for (const sid of Object.keys(transports)) {
    try {
      await transports[sid]?.close();
    } catch {
      /* ignore */
    }
    delete transports[sid];
    sessionClients.delete(sid);
  }
  httpServer.close();
  process.exit(0);
});
