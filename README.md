# jira-universal-server

Remote [Model Context Protocol](https://modelcontextprotocol.io) server for **Jira Cloud** and **Jira Data Center / Server**. It speaks to Jira over REST using your instance base URL (no hard‑coded cloud assumptions), exposes tools for issues, search, projects, users, and Agile boards/sprints, and serves MCP over **Streamable HTTP** (`POST /mcp` with **SSE** on `GET /mcp` for compatible clients).

## Installation

```bash
npm install -g jira-universal-server
```

Or run from a checkout:

```bash
npm install
npm run build
npm start
```

## Quick start

Create a `.env` (see [`.env.example`](./.env.example)) or export variables.

### Jira Cloud (basic auth — API token)

```env
JIRA_BASE_URL=https://yourcompany.atlassian.net
JIRA_AUTH_TYPE=basic
JIRA_EMAIL=you@company.com
JIRA_API_TOKEN=your_atlassian_api_token
JIRA_API_VERSION=3
PORT=3000
```

### Jira Cloud (PAT)

```env
JIRA_BASE_URL=https://yourcompany.atlassian.net
JIRA_AUTH_TYPE=pat
JIRA_PAT=your_personal_access_token
PORT=3000
```

### Jira Data Center (basic)

```env
JIRA_BASE_URL=https://jira.yourcompany.com
JIRA_AUTH_TYPE=basic
JIRA_EMAIL=you@company.com
JIRA_API_TOKEN=your_password_or_token_as_configured
JIRA_API_VERSION=2
PORT=3000
```

Use API **version 2** on many Data Center deployments; try **3** if your platform supports it.

### Jira Data Center (PAT)

```env
JIRA_BASE_URL=https://jira.yourcompany.com
JIRA_AUTH_TYPE=pat
JIRA_PAT=your_personal_access_token
JIRA_API_VERSION=2
PORT=3000
```

Start the server:

```bash
jira-universal-server
# or: npx jira-universal-server
```

MCP endpoint: `http://localhost:3000/mcp` (or your `PORT`).

## Auth guide

| Strategy | Header | When to use |
|----------|--------|-------------|
| **basic** | `Authorization: Basic base64(email:token)` | **Cloud:** Atlassian account email + [API token](https://support.atlassian.com/atlassian-account/docs/manage-api-tokens-for-your-atlassian-account/). **Data Center:** Often the same pattern if your admin documents it; some sites use username + password or token — follow your Jira docs. |
| **pat** | `Authorization: Bearer <PAT>` | **Cloud** and **Data Center** when PATs are enabled. Create in Jira under profile/security or admin PAT settings (product‑dependent). |
| **oauth2** | `Bearer` (planned) | **Stub only** in this release; use `basic` or `pat`. |

**basic** is the usual choice for Cloud API tokens. **pat** avoids embedding the email and matches setups that only issue bearer tokens.

## REST API version

Only the **core** REST path `/rest/api/{version}` is negotiable (supported **2** and **3**). **Agile** is always `/rest/agile/1.0`.

Precedence (first match wins):

1. MCP initialize payload: `params.initializationOptions.apiVersion` (string or number, `"2"` or `"3"`)
2. Query parameter on the MCP URL: `?apiVersion=2`
3. Environment variable: `JIRA_API_VERSION`
4. Default: **3**

**When to use v2 vs v3**

- **Jira Cloud** today is typically **v3** (richer payloads, ADF for some text fields).
- **Data Center** often still documents **v2** for the platform REST API; use **v2** if **v3** returns 404 or errors.

## Environment variables

| Name | Required | Default | Description |
|------|----------|---------|-------------|
| `JIRA_BASE_URL` | **Yes** | — | Instance root, e.g. `https://company.atlassian.net` or `https://jira.company.com` (no trailing slash required). |
| `JIRA_AUTH_TYPE` | No | `basic` | `basic`, `pat`, or `oauth2` (oauth2 stub). |
| `JIRA_EMAIL` | If `basic` | — | Account email (basic). |
| `JIRA_API_TOKEN` | If `basic` | — | API token or password as required by your server (basic). |
| `JIRA_PAT` | If `pat` | — | Personal access token (pat). |
| `JIRA_OAUTH_ACCESS_TOKEN` | No | — | Reserved for future OAuth2 support. |
| `JIRA_API_VERSION` | No | `3` | Default REST API version when not overridden by client. |
| `PORT` | No | `3000` | HTTP listen port. |

## Claude Desktop (remote HTTP)

Point your client at the Streamable HTTP URL. Example configuration (adjust to your client’s schema; field names vary by Claude Desktop version):

```json
{
  "mcpServers": {
    "jira": {
      "url": "http://localhost:3000/mcp"
    }
  }
}
```

If your app requires an explicit transport hint, use the options your client documents for **Streamable HTTP** / **HTTP+SSE** remote servers.

## Claude Code

```bash
claude mcp add --transport http http://localhost:3000/mcp
```

## MCP tools

Responses are **JSON text** in the MCP content field, with **flattened** objects (not raw Jira payloads). Jira **401** / **403** are turned into clear messages referencing your configured auth type.

### Issues

| Tool | Inputs | Example output (shape) |
|------|--------|-------------------------|
| `get_issue` | `issueKey` | `{ id, key, summary, status, assignee, … }` |
| `create_issue` | `projectKey`, `summary`, `issueType`, `description?` | `{ id, key, self }` |
| `update_issue` | `issueKey`, `fields` (map) | `{ ok: true, issueKey }` |
| `delete_issue` | `issueKey` | `{ ok: true, issueKey }` |
| `get_transitions` | `issueKey` | `{ issueKey, transitions: [{ id, name, toStatus }] }` |
| `transition_issue` | `issueKey`, `transitionId` | `{ ok: true, issueKey, transitionId }` |
| `add_comment` | `issueKey`, `body` | `{ id, author, body, created, … }` |
| `get_comments` | `issueKey` | `{ issueKey, comments: [...] }` |
| `assign_issue` | `issueKey`, `accountId` | `{ ok: true, issueKey, accountId }` |

### Search

| Tool | Inputs | Example output |
|------|--------|----------------|
| `search_issues` | `jql`, `fields?`, `maxResults?`, `startAt?` | `{ total, startAt, maxResults, issues: [...] }` |
| `get_my_issues` | _(none)_ | Same as search with fixed JQL for current user’s unresolved work |

### Projects

| Tool | Inputs | Example output |
|------|--------|----------------|
| `list_projects` | _(none)_ | `{ projects: [{ id, key, name, … }], count }` |
| `get_project` | `projectKey` | Project summary object |
| `get_project_statuses` | `projectKey` | `{ projectKey, issueTypes: [{ issueTypeName, statuses }] }` |

### Users

| Tool | Inputs | Example output |
|------|--------|----------------|
| `get_current_user` | _(none)_ | `{ accountId, displayName, email?, … }` |
| `find_users` | `query` | `{ query, users: [...], count }` |

### Boards / Sprints (Agile 1.0)

| Tool | Inputs | Example output |
|------|--------|----------------|
| `list_boards` | `projectKey?` | `{ boards: [{ id, name, type }], count }` or agile‑unavailable message |
| `list_sprints` | `boardId`, `state?` | `{ boardId, sprints: [...], count }` or agile‑unavailable message |
| `get_sprint_issues` | `sprintId` | `{ sprintId, issues: [...], total, … }` or agile‑unavailable message |

On **404** from Agile endpoints, tools return a **clear message** that Jira Software / Agile REST may not be installed or enabled (common on some Data Center setups).

## Data Center notes

- Prefer **`JIRA_API_VERSION=2`** unless your version documents REST v3.
- **Agile** tools require the **Jira Software** application and REST **Agile** endpoints. If the plugin is missing or URLs differ, you may see the graceful “agile unavailable” style response instead of a hard crash.

## Example JQL (`search_issues`)

```text
project = PROJ AND status = "In Progress"
assignee = currentUser() AND sprint in openSprints()
created >= -7d ORDER BY created DESC
type = Bug AND priority = High
text ~ "regression" AND updated >= -30d
```

## Development

```bash
npm run dev    # tsx src/index.ts
npm run build
npm start
```

## License

MIT
