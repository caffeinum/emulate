import {
  buildSchema,
  graphql
} from "./chunk-ECR4XQS2.js";
import "./chunk-G3PMV62Z.js";

// ../@emulators/linear/dist/index.js
import { randomBytes, randomUUID } from "crypto";
import { randomBytes as randomBytes2 } from "crypto";
import { createHmac } from "crypto";
import { createHash } from "crypto";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { timingSafeEqual } from "crypto";
function getLinearStore(store) {
  return {
    organizations: store.collection("linear.organizations", ["linear_id", "url_key"]),
    users: store.collection("linear.users", ["linear_id", "email"]),
    teams: store.collection("linear.teams", ["linear_id", "key"]),
    workflowStates: store.collection("linear.workflow_states", ["linear_id", "team_id", "name"]),
    issueLabels: store.collection("linear.issue_labels", ["linear_id", "team_id", "name"]),
    projects: store.collection("linear.projects", ["linear_id", "team_id", "name"]),
    cycles: store.collection("linear.cycles", ["linear_id", "team_id"]),
    issues: store.collection("linear.issues", ["linear_id", "identifier", "team_id", "state_id"]),
    comments: store.collection("linear.comments", ["linear_id", "issue_id"]),
    oauthApps: store.collection("linear.oauth_apps", ["linear_id", "client_id"]),
    tokens: store.collection("linear.tokens", ["token", "user_id", "app_id"]),
    webhooks: store.collection("linear.webhooks", ["linear_id", "team_id"]),
    webhookDeliveries: store.collection("linear.webhook_deliveries", [
      "linear_id",
      "webhook_id"
    ]),
    agentSessions: store.collection("linear.agent_sessions", [
      "linear_id",
      "issue_id",
      "comment_id"
    ]),
    agentActivities: store.collection("linear.agent_activities", ["linear_id", "session_id"])
  };
}
function linearId() {
  return randomUUID();
}
function token(prefix) {
  return `${prefix}_${randomBytes(24).toString("base64url")}`;
}
function slugify(value) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
function connectionFromArray(items, args = {}) {
  const beforeIndex = args.before ? decodeCursor(args.before) : items.length;
  const afterIndex = args.after ? decodeCursor(args.after) + 1 : 0;
  let start = Math.max(0, afterIndex);
  let end = Math.min(items.length, beforeIndex);
  if (typeof args.first === "number") {
    end = Math.min(end, start + Math.max(0, args.first));
  } else if (typeof args.last === "number") {
    start = Math.max(start, end - Math.max(0, args.last));
  } else {
    end = Math.min(end, start + 50);
  }
  const slice = items.slice(start, end);
  const edges = slice.map((node, offset) => ({
    node,
    cursor: encodeCursor(start + offset)
  }));
  return {
    nodes: slice,
    edges,
    pageInfo: {
      hasNextPage: end < items.length,
      hasPreviousPage: start > 0,
      startCursor: edges[0]?.cursor ?? null,
      endCursor: edges[edges.length - 1]?.cursor ?? null
    }
  };
}
function encodeCursor(index) {
  return Buffer.from(`linear:${index}`, "utf-8").toString("base64url");
}
function decodeCursor(cursor) {
  try {
    const decoded = Buffer.from(cursor, "base64url").toString("utf-8");
    const [, index] = decoded.split(":");
    const parsed = Number(index);
    return Number.isFinite(parsed) ? parsed : -1;
  } catch {
    return -1;
  }
}
function currentUser(store, c) {
  const ls = getLinearStore(store);
  const authUser = c.get("authUser");
  if (authUser) {
    const byLogin = resolveUser(store, authUser.login);
    if (byLogin) return byLogin;
  }
  const token2 = c.get("authToken");
  if (token2) {
    const record = ls.tokens.findOneBy("token", token2);
    if (record?.user_id) {
      const user = ls.users.findOneBy("linear_id", record.user_id);
      if (user) return user;
    }
  }
  return ls.users.all().find((user) => user.admin && !user.app) ?? ls.users.all().find((user) => !user.app) ?? ls.users.all()[0];
}
function tokenScopes(store, c) {
  const token2 = c.get("authToken");
  if (token2) {
    const record = getLinearStore(store).tokens.findOneBy("token", token2);
    if (record && record.type !== "oauth_refresh" && !record.revoked) return record.scopes;
  }
  return c.get("authScopes") ?? [];
}
function requireLinearScopes(store, c, scopes) {
  const strict = store.getData("linear.strict_scopes") ?? false;
  if (!strict || scopes.length === 0) return;
  const provided = new Set(tokenScopes(store, c));
  if (provided.has("admin")) return;
  const missing = scopes.filter((scope) => !hasLinearScope(provided, scope));
  if (missing.length === 0) return;
  throw new Error(`Missing required Linear scope: ${missing.join(", ")}`);
}
function hasLinearScope(provided, scope) {
  if (provided.has(scope)) return true;
  if (scope === "issues:create" || scope === "comments:create") return provided.has("write");
  return false;
}
var DEFAULT_STATE_COLORS = {
  backlog: "#bec2c8",
  unstarted: "#e2e2e2",
  started: "#f2c94c",
  completed: "#5e6ad2",
  canceled: "#95a2b3"
};
function workflowStateColor(state) {
  return state.color ?? DEFAULT_STATE_COLORS[state.type] ?? DEFAULT_STATE_COLORS.unstarted;
}
var ACTIVITY_TYPES = [
  "thought",
  "elicitation",
  "action",
  "response",
  "error",
  "prompt"
];
var SIGNALS = ["auth", "continue", "select", "stop"];
var PLAN_STATUSES = ["pending", "inProgress", "completed", "canceled"];
var MAX_BODY_LENGTH = 25e4;
var UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
var UUID_V4 = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
var CONTENT_TYPENAMES = {
  action: "AgentActivityActionContent",
  elicitation: "AgentActivityElicitationContent",
  error: "AgentActivityErrorContent",
  prompt: "AgentActivityPromptContent",
  response: "AgentActivityResponseContent",
  thought: "AgentActivityThoughtContent"
};
function isRecord(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function markdown(value, field) {
  if (typeof value !== "string" || !value.trim()) throw new Error(`${field} is required`);
  if (value.length > MAX_BODY_LENGTH) throw new Error(`${field} must be at most ${MAX_BODY_LENGTH} characters`);
  return value;
}
function activityType(value, field) {
  if (typeof value === "string" && ACTIVITY_TYPES.includes(value)) {
    return value;
  }
  throw new Error(`${field} must be one of: ${ACTIVITY_TYPES.join(", ")}`);
}
function parseActivityContent(value) {
  if (!isRecord(value)) throw new Error("content is required");
  const type = activityType(value.type, "content.type");
  switch (type) {
    case "action": {
      if (typeof value.action !== "string" || !value.action.trim()) throw new Error("content.action is required");
      if (typeof value.parameter !== "string") throw new Error("content.parameter is required");
      const content = { type, action: value.action, parameter: value.parameter };
      if (value.result !== void 0 && value.result !== null)
        content.result = markdown(value.result, "content.result");
      return content;
    }
    case "error": {
      const content = { type, body: markdown(value.body, "content.body") };
      if (typeof value.reasonCode === "string" && value.reasonCode) content.reasonCode = value.reasonCode;
      return content;
    }
    case "prompt": {
      const content = { type, body: markdown(value.body, "content.body") };
      if (typeof value.title === "string" && value.title) content.title = value.title;
      return content;
    }
    default:
      return { type, body: markdown(value.body, "content.body") };
  }
}
function legacyActivityContent(typeValue, body) {
  const type = activityType(typeValue, "type");
  const text = markdown(body, "body");
  if (type === "action") return { type, action: text, parameter: "" };
  return { type, body: text };
}
function activityBody(content) {
  return content.type === "action" ? content.action : content.body;
}
function activityContentForGraphQL(content) {
  const fields = { __typename: CONTENT_TYPENAMES[content.type], ...content };
  if (content.type === "action") fields.result = content.result ?? null;
  if (content.type === "error") fields.reasonCode = content.reasonCode ?? null;
  if (content.type === "prompt") fields.title = content.title ?? null;
  return fields;
}
function parseSignal(type, signalValue, metadataValue, fromAgent) {
  if (signalValue === void 0 || signalValue === null) {
    if (metadataValue !== void 0 && metadataValue !== null) throw new Error("signalMetadata requires signal");
    return { signal: null, signalMetadata: null };
  }
  if (typeof signalValue !== "string" || !SIGNALS.includes(signalValue)) {
    throw new Error(`signal must be one of: ${SIGNALS.join(", ")}`);
  }
  const signal = signalValue;
  if (signal === "stop") {
    if (fromAgent) throw new Error("The stop signal is reserved for user prompts");
    if (type !== "prompt") throw new Error("The stop signal can only be used with a prompt");
  }
  if (signal === "continue" && type !== "response")
    throw new Error("The continue signal can only be used with a response");
  if ((signal === "auth" || signal === "select") && type !== "elicitation") {
    throw new Error(`The ${signal} signal can only be used with an elicitation`);
  }
  if (signal === "auth") {
    if (!isRecord(metadataValue) || typeof metadataValue.url !== "string" || !URL.canParse(metadataValue.url)) {
      throw new Error("The auth signal requires signalMetadata.url");
    }
    const metadata = { url: metadataValue.url };
    if (metadataValue.userId !== void 0) {
      if (typeof metadataValue.userId !== "string" || !UUID.test(metadataValue.userId)) {
        throw new Error("signalMetadata.userId must be a UUID");
      }
      metadata.userId = metadataValue.userId;
    }
    if (typeof metadataValue.providerName === "string") metadata.providerName = metadataValue.providerName;
    return { signal, signalMetadata: metadata };
  }
  if (signal === "select") {
    const options = isRecord(metadataValue) ? metadataValue.options : void 0;
    if (!Array.isArray(options) || options.length < 1 || options.length > 100) {
      throw new Error("The select signal requires signalMetadata.options with 1 to 100 options");
    }
    return {
      signal,
      signalMetadata: {
        options: options.map((option, index) => {
          const valid = (text) => typeof text === "string" && text.length > 0 && text.length <= 256;
          if (!isRecord(option) || !valid(option.value) || option.label !== void 0 && !valid(option.label)) {
            throw new Error(
              `signalMetadata.options[${index}] needs a value and an optional label of up to 256 characters`
            );
          }
          return option.label === void 0 ? { value: option.value } : { label: option.label, value: option.value };
        })
      }
    };
  }
  if (metadataValue !== void 0 && metadataValue !== null) {
    throw new Error(`The ${signal} signal does not take signalMetadata`);
  }
  return { signal, signalMetadata: null };
}
function parseEphemeral(type, value, fallback = false) {
  const ephemeral = typeof value === "boolean" ? value : fallback;
  if (ephemeral && type !== "thought" && type !== "action") {
    throw new Error("Only thought and action activities can be ephemeral");
  }
  return ephemeral;
}
function parseActivityId(value, store) {
  if (value === void 0 || value === null) return void 0;
  if (typeof value !== "string" || !UUID_V4.test(value)) throw new Error("id must be a UUID v4");
  if (getLinearStore(store).agentActivities.findOneBy("linear_id", value)) {
    throw new Error(`Agent activity already exists: ${value}`);
  }
  return value;
}
function parsePlan(value, now) {
  if (value === null) return null;
  if (typeof value === "string") return value;
  if (!Array.isArray(value) || value.length < 1 || value.length > 100) {
    throw new Error("plan must be an array of 1 to 100 entries");
  }
  const entries = value.map((entry, index) => {
    const keys = isRecord(entry) ? Object.keys(entry) : [];
    if (!isRecord(entry) || keys.some((key) => key !== "content" && key !== "status") || typeof entry.content !== "string" || entry.content.length < 1 || entry.content.length > 1e4 || !PLAN_STATUSES.includes(entry.status)) {
      throw new Error(
        `plan[${index}] must contain only content (1 to 10000 characters) and status (${PLAN_STATUSES.join(", ")})`
      );
    }
    return { content: entry.content, status: entry.status };
  });
  return { entries, updatedAt: now };
}
function parseSummary(value) {
  if (value === null) return null;
  if (typeof value !== "string" || value.length < 1 || value.length > 255 || !value.trim() || /[\r\n\0]/.test(value)) {
    throw new Error("summary must be 1 to 255 characters on one line");
  }
  return value;
}
function parseLinkList(value, field) {
  if (!Array.isArray(value)) throw new Error(`${field} must be a list`);
  const links = value.map((link, index) => {
    if (!isRecord(link) || typeof link.label !== "string" || typeof link.url !== "string" || !URL.canParse(link.url)) {
      throw new Error(`${field}[${index}] needs a label and a valid url`);
    }
    return { label: link.label, url: link.url };
  });
  if (new Set(links.map((link) => link.url)).size !== links.length) throw new Error(`${field} URLs must be unique`);
  return links;
}
function applyExternalLinks(current, input, agentName) {
  let links = [...current.external_links];
  let externalLink = current.external_link;
  const replacing = input.externalUrls !== void 0 && input.externalUrls !== null;
  const added = input.addedExternalUrls ? parseLinkList(input.addedExternalUrls, "addedExternalUrls") : [];
  const removed = input.removedExternalUrls === void 0 || input.removedExternalUrls === null ? [] : input.removedExternalUrls;
  if (!Array.isArray(removed) || removed.some((url) => typeof url !== "string")) {
    throw new Error("removedExternalUrls must be a list of URLs");
  }
  if (replacing) {
    if (added.length > 0 || removed.length > 0) {
      throw new Error("externalUrls cannot be combined with addedExternalUrls or removedExternalUrls");
    }
    links = parseLinkList(input.externalUrls, "externalUrls");
  } else {
    if (added.some((link) => removed.includes(link.url))) {
      throw new Error("A URL cannot be added and removed in the same request");
    }
    for (const link of added) {
      const index = links.findIndex((existing) => existing.url === link.url);
      if (index === -1) links.push(link);
      else links[index] = link;
    }
    links = links.filter((link) => !removed.includes(link.url));
  }
  if (input.externalLink !== void 0) {
    if (input.externalLink === null) {
      externalLink = null;
    } else if (typeof input.externalLink === "string" && URL.canParse(input.externalLink)) {
      externalLink = input.externalLink;
      if (!links.some((link) => link.url === externalLink)) links.push({ label: agentName, url: externalLink });
    } else {
      throw new Error("externalLink must be a valid URL");
    }
  }
  return { external_link: externalLink, external_links: links };
}
function sessionChangesForActivity(session, content, signal, now) {
  const becomeActive = () => session.status === "active" ? {} : { status: "active", started_at: now, ended_at: null };
  switch (content.type) {
    case "thought":
    case "action":
      return becomeActive();
    case "elicitation":
      return { status: "awaitingInput" };
    case "response":
      return signal === "continue" ? becomeActive() : { status: "complete", ended_at: now };
    case "error":
      return { status: "error", plan: null };
    case "prompt":
      return signal === "stop" ? { status: "stopping", ended_at: null } : becomeActive();
  }
}
function legacySessionState(session) {
  if (session.dismissed_at) return "canceled";
  if (session.status === "pending") return "pending";
  if (session.status === "complete") return "completed";
  if (session.status === "error") return "failed";
  return "active";
}
function legacyStateChanges(value, actor, now) {
  switch (value) {
    case "pending":
      return { status: "pending", dismissed_at: null, dismissed_by_id: null };
    case "active":
      return { status: "active", started_at: now, ended_at: null, dismissed_at: null, dismissed_by_id: null };
    case "completed":
      return { status: "complete", ended_at: now };
    case "failed":
      return { status: "error", plan: null };
    case "canceled":
      return { status: "complete", ended_at: now, dismissed_at: now, dismissed_by_id: actor.linear_id };
    default:
      return {};
  }
}
function userUrl(user) {
  return `https://linear.app/user/${encodeURIComponent(user.email)}`;
}
function userChildPayload(user) {
  return { id: user.linear_id, name: user.name, email: user.email, avatarUrl: user.avatar_url, url: userUrl(user) };
}
function commentChildPayload(comment) {
  return {
    id: comment.linear_id,
    body: comment.body,
    userId: comment.user_id,
    issueId: comment.issue_id,
    documentContentId: null,
    initiativeUpdateId: null,
    projectUpdateId: null
  };
}
function agentSessionWebhookPayload(store, session) {
  const ls = getLinearStore(store);
  const issue = session.issue_id ? ls.issues.findOneBy("linear_id", session.issue_id) : void 0;
  const team = issue ? ls.teams.findOneBy("linear_id", issue.team_id) : void 0;
  const comment = session.comment_id ? ls.comments.findOneBy("linear_id", session.comment_id) : void 0;
  const creator = session.creator_id ? ls.users.findOneBy("linear_id", session.creator_id) : void 0;
  return {
    id: session.linear_id,
    appUserId: session.agent_user_id,
    organizationId: ls.organizations.all()[0]?.linear_id ?? null,
    issueId: session.issue_id,
    issue: issue ? {
      id: issue.linear_id,
      identifier: issue.identifier,
      title: issue.title,
      description: issue.description,
      url: issue.url,
      teamId: issue.team_id,
      team: team ? { id: team.linear_id, key: team.key, name: team.name } : null
    } : null,
    commentId: session.comment_id,
    comment: comment ? commentChildPayload(comment) : null,
    creatorId: session.creator_id,
    creator: creator ? userChildPayload(creator) : null,
    sourceCommentId: null,
    sourceMetadata: null,
    status: session.status,
    type: "commentThread",
    summary: session.summary,
    url: issue?.url ?? null,
    startedAt: session.started_at,
    endedAt: session.ended_at,
    archivedAt: session.archived_at,
    createdAt: session.created_at,
    updatedAt: session.updated_at
  };
}
function agentActivityWebhookPayload(store, activity) {
  const user = getLinearStore(store).users.findOneBy("linear_id", activity.user_id);
  return {
    id: activity.linear_id,
    agentSessionId: activity.session_id,
    content: activity.content,
    signal: activity.signal,
    signalMetadata: activity.signal_metadata,
    sourceCommentId: null,
    userId: activity.user_id,
    user: user ? userChildPayload(user) : null,
    createdAt: activity.created_at,
    updatedAt: activity.updated_at,
    archivedAt: activity.archived_at
  };
}
function escapeXml(value) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function promptTime(iso) {
  return iso.slice(0, 19).replace("T", " ");
}
function commentXml(store, comment) {
  const author = comment.user_id ? getLinearStore(store).users.findOneBy("linear_id", comment.user_id) : void 0;
  return `<comment author="${escapeXml(author?.name ?? "Unknown")}" created-at="${promptTime(comment.created_at)}">${escapeXml(comment.body)}</comment>`;
}
function agentSessionPromptContext(store, session) {
  const ls = getLinearStore(store);
  const issue = session.issue_id ? ls.issues.findOneBy("linear_id", session.issue_id) : void 0;
  if (!issue) return null;
  const team = ls.teams.findOneBy("linear_id", issue.team_id);
  const project = issue.project_id ? ls.projects.findOneBy("linear_id", issue.project_id) : void 0;
  const lines = [`<issue identifier="${escapeXml(issue.identifier)}">`, `<title>${escapeXml(issue.title)}</title>`];
  if (issue.description) lines.push(`<description>${escapeXml(issue.description)}</description>`);
  if (team) lines.push(`<team name="${escapeXml(team.name)}"/>`);
  for (const labelId of issue.label_ids) {
    const label = ls.issueLabels.findOneBy("linear_id", labelId);
    if (label) lines.push(`<label>${escapeXml(label.name)}</label>`);
  }
  if (project)
    lines.push(`<project name="${escapeXml(project.name)}">${escapeXml(project.description ?? "")}</project>`);
  lines.push("</issue>");
  const sections = [lines.join("\n")];
  const comments = [...ls.comments.findBy("issue_id", issue.linear_id)].sort(
    (a, b) => a.created_at.localeCompare(b.created_at)
  );
  const directive = comments.find((comment) => comment.linear_id === session.comment_id);
  if (directive) {
    sections.push(
      `<primary-directive-thread comment-id="${directive.linear_id}">${commentXml(store, directive)}</primary-directive-thread>`
    );
  }
  for (const comment of comments) {
    if (comment === directive) continue;
    sections.push(`<other-thread comment-id="${comment.linear_id}">
${commentXml(store, comment)}
</other-thread>`);
  }
  return sections.join("\n\n");
}
function oauthClientIdForAgent(store, agentUserId) {
  return getLinearStore(store).oauthApps.findOneBy("app_user_id", agentUserId)?.linear_id ?? null;
}
function isScalarOrScalarList(value) {
  if (value === null || typeof value !== "object") return true;
  return Array.isArray(value) && value.every((entry) => entry === null || typeof entry !== "object");
}
function updatedFromValues(previous, data) {
  const current = data && typeof data === "object" ? data : {};
  const changed = {};
  for (const [key, value] of Object.entries(current)) {
    if (!isScalarOrScalarList(value) || !isScalarOrScalarList(previous[key])) continue;
    if (JSON.stringify(previous[key] ?? null) !== JSON.stringify(value ?? null)) changed[key] = previous[key] ?? null;
  }
  if (Object.keys(changed).length > 0 && "updatedAt" in previous && !("updatedAt" in changed)) {
    changed.updatedAt = previous.updatedAt ?? null;
  }
  return changed;
}
async function dispatchLinearWebhook(store, event) {
  const ls = getLinearStore(store);
  const organization = ls.organizations.all()[0];
  const webhooks = ls.webhooks.all().filter((webhook) => {
    if (!webhook.enabled) return false;
    if (!webhook.resource_types.includes(event.type) && !webhook.resource_types.includes("*")) return false;
    if (webhook.all_public_teams) {
      const team = event.teamId ? ls.teams.findOneBy("linear_id", event.teamId) : void 0;
      return !team?.private;
    }
    return webhook.team_id === event.teamId;
  });
  for (const webhook of webhooks) {
    const webhookTimestamp = Date.now();
    const payload = event.fields ? {
      action: event.action,
      type: event.type,
      ...event.fields,
      createdAt: (/* @__PURE__ */ new Date()).toISOString(),
      organizationId: organization?.linear_id ?? null,
      webhookTimestamp,
      webhookId: webhook.linear_id
    } : entityPayload(event, organization?.linear_id ?? null, webhook.linear_id, webhookTimestamp);
    const body = JSON.stringify(payload);
    const headers = {
      "Accept-Charset": "utf-8",
      "Content-Type": "application/json; charset=utf-8",
      "Linear-Delivery": linearId(),
      "Linear-Event": event.type,
      "Linear-Timestamp": String(webhookTimestamp),
      "User-Agent": "Linear-Webhook"
    };
    if (webhook.secret) {
      headers["Linear-Signature"] = createHmac("sha256", webhook.secret).update(body).digest("hex");
    }
    let status = null;
    let error = null;
    try {
      const res = await fetch(webhook.url, {
        method: "POST",
        headers,
        body,
        signal: AbortSignal.timeout(1e4)
      });
      status = res.status;
    } catch (err) {
      error = err instanceof Error ? err.message : String(err);
    }
    ls.webhookDeliveries.insert({
      linear_id: linearId(),
      webhook_id: webhook.linear_id,
      event: event.type,
      action: event.action,
      url: webhook.url,
      status,
      error,
      payload,
      headers
    });
  }
}
function entityPayload(event, organizationId, webhookId, webhookTimestamp) {
  return {
    action: event.action,
    type: event.type,
    actor: event.actor ? {
      id: event.actor.linear_id,
      type: "user",
      name: event.actor.name,
      displayName: event.actor.display_name,
      email: event.actor.email
    } : null,
    data: event.data,
    url: event.url ?? null,
    createdAt: (/* @__PURE__ */ new Date()).toISOString(),
    organizationId,
    webhookTimestamp,
    webhookId,
    ...event.previous ? { updatedFrom: updatedFromValues(event.previous, event.data) } : {}
  };
}
var PRIORITY_LABELS = ["No priority", "Urgent", "High", "Medium", "Low"];
var schema = buildSchema(`
  scalar TeamFilter
  scalar PaginationOrderBy
  scalar JSON
  scalar JSONObject

  type Query {
    viewer: User!
    organization: Organization!
    users(first: Int, after: String, last: Int, before: String, filter: UserFilter): UserConnection!
    user(id: String!): User
    teams(
      first: Int
      after: String
      last: Int
      before: String
      filter: TeamFilter
      includeArchived: Boolean
      orderBy: PaginationOrderBy
    ): TeamConnection!
    team(id: String!): Team
    workflowStates(first: Int, after: String, last: Int, before: String): WorkflowStateConnection!
    workflowState(id: String!): WorkflowState
    issues(first: Int, after: String, last: Int, before: String, filter: IssueFilter, orderBy: String): IssueConnection!
    issue(id: String!): Issue
    comments(first: Int, after: String, last: Int, before: String): CommentConnection!
    comment(id: String!): Comment
    issueLabels(first: Int, after: String, last: Int, before: String): IssueLabelConnection!
    issueLabel(id: String!): IssueLabel
    projects(first: Int, after: String, last: Int, before: String): ProjectConnection!
    project(id: String!): Project
    cycles(first: Int, after: String, last: Int, before: String): CycleConnection!
    cycle(id: String!): Cycle
    webhooks(first: Int, after: String, last: Int, before: String): WebhookConnection!
    webhook(id: String!): Webhook
    agentSessions(
      first: Int
      after: String
      last: Int
      before: String
      includeArchived: Boolean
      orderBy: PaginationOrderBy
    ): AgentSessionConnection!
    agentSession(id: String!): AgentSession
    agentActivities(
      first: Int
      after: String
      last: Int
      before: String
      filter: AgentActivityFilter
      includeArchived: Boolean
      orderBy: PaginationOrderBy
    ): AgentActivityConnection!
    agentActivity(id: String!): AgentActivity
  }

  type Mutation {
    issueCreate(input: IssueCreateInput!): IssuePayload!
    issueUpdate(id: String, input: IssueUpdateInput!): IssuePayload!
    issueDelete(id: String!, permanentlyDelete: Boolean): IssueArchivePayload!
    issueArchive(id: String!, trash: Boolean): IssueArchivePayload!
    issueUnarchive(id: String!): IssueArchivePayload!
    commentCreate(input: CommentCreateInput!): CommentPayload!
    commentUpdate(id: String, input: CommentUpdateInput!, skipEditedAt: Boolean): CommentPayload!
    commentDelete(id: String!): DeletePayload!
    issueLabelCreate(input: IssueLabelCreateInput!, replaceTeamLabels: Boolean): IssueLabelPayload!
    issueLabelUpdate(id: String, input: IssueLabelUpdateInput!, replaceTeamLabels: Boolean): IssueLabelPayload!
    issueLabelDelete(id: String!): DeletePayload!
    issueAddLabel(id: String!, labelId: String!): IssuePayload!
    issueRemoveLabel(id: String!, labelId: String!): IssuePayload!
    webhookCreate(input: WebhookCreateInput!): WebhookPayload!
    webhookDelete(id: String!): DeletePayload!
    agentSessionCreateOnIssue(input: AgentSessionCreateOnIssue!): AgentSessionPayload!
    agentSessionCreateOnComment(input: AgentSessionCreateOnComment!): AgentSessionPayload!
    agentSessionUpdate(id: String, input: AgentSessionUpdateInput!): AgentSessionPayload!
    agentSessionUpdateExternalUrl(id: String!, input: AgentSessionUpdateExternalUrlInput!): AgentSessionPayload!
    agentActivityCreate(input: AgentActivityCreateInput!): AgentActivityPayload!
  }

  type Organization {
    id: String!
    name: String!
    urlKey: String!
    url: String!
    createdAt: String!
    updatedAt: String!
    users(first: Int, after: String, last: Int, before: String): UserConnection!
    teams(
      first: Int
      after: String
      last: Int
      before: String
      filter: TeamFilter
      includeArchived: Boolean
      orderBy: PaginationOrderBy
    ): TeamConnection!
  }

  type User {
    id: String!
    name: String!
    displayName: String!
    email: String!
    description: String
    avatarUrl: String
    createdIssueCount: Int!
    avatarBackgroundColor: String
    statusUntilAt: String
    statusEmoji: String
    initials: String!
    lastSeen: String
    timezone: String
    disableReason: String
    statusLabel: String
    archivedAt: String
    gitHubUserId: String
    title: String
    url: String!
    active: Boolean!
    isAssignable: Boolean!
    guest: Boolean!
    admin: Boolean!
    owner: Boolean!
    app: Boolean!
    isMentionable: Boolean!
    isMe: Boolean!
    supportsAgentSessions: Boolean!
    canAccessAnyPublicTeam: Boolean!
    calendarHash: String
    inviteHash: String
    createdAt: String!
    updatedAt: String!
    assignedIssues(first: Int, after: String, last: Int, before: String): IssueConnection!
    createdIssues(first: Int, after: String, last: Int, before: String): IssueConnection!
  }

  type Team {
    id: String!
    key: String!
    name: String!
    description: String
    private: Boolean!
    url: String!
    createdAt: String!
    updatedAt: String!
    cycleIssueAutoAssignCompleted: Boolean
    cycleLockToActive: Boolean
    cycleIssueAutoAssignStarted: Boolean
    cycleCalenderUrl: String
    upcomingCycleCount: Int
    autoArchivePeriod: Int
    autoClosePeriod: Int
    securitySettings: String
    integrationsSettings: NodeRef
    activeCycle: Cycle
    triageResponsibility: NodeRef
    scimGroupName: String
    autoCloseStateId: String
    cycleCooldownTime: Int
    cycleStartDay: Int
    defaultTemplateForMembers: NodeRef
    defaultTemplateForNonMembers: NodeRef
    defaultProjectTemplate: NodeRef
    defaultIssueState: WorkflowState
    cycleDuration: Int
    icon: String
    defaultTemplateForMembersId: String
    defaultTemplateForNonMembersId: String
    issueEstimationType: String
    displayName: String
    color: String
    parent: Team
    archivedAt: String
    retiredAt: String
    timezone: String
    issueCount: Int
    visibility: String
    mergeWorkflowState: WorkflowState
    draftWorkflowState: WorkflowState
    startWorkflowState: WorkflowState
    mergeableWorkflowState: WorkflowState
    reviewWorkflowState: WorkflowState
    markedAsDuplicateWorkflowState: WorkflowState
    triageIssueState: WorkflowState
    defaultIssueEstimate: Int
    setIssueSortOrderOnStateChange: Boolean
    allMembersCanJoin: Boolean
    requirePriorityToLeaveTriage: Boolean
    autoCloseChildIssues: Boolean
    autoCloseParentIssues: Boolean
    scimManaged: Boolean
    inheritIssueEstimation: Boolean
    inheritWorkflowStatuses: Boolean
    cyclesEnabled: Boolean
    issueEstimationExtended: Boolean
    issueEstimationAllowZero: Boolean
    aiDiscussionSummariesEnabled: Boolean
    aiThreadSummariesEnabled: Boolean
    groupIssueHistory: Boolean
    slackIssueComments: Boolean
    slackNewIssue: Boolean
    slackIssueStatuses: Boolean
    triageEnabled: Boolean
    inviteHash: String
    issueOrderingNoPriorityFirst: Boolean
    issueSortOrderDefaultToBottom: Boolean
    states(first: Int, after: String, last: Int, before: String): WorkflowStateConnection!
    issues(first: Int, after: String, last: Int, before: String, filter: IssueFilter): IssueConnection!
    labels(first: Int, after: String, last: Int, before: String): IssueLabelConnection!
    projects(first: Int, after: String, last: Int, before: String): ProjectConnection!
    cycles(first: Int, after: String, last: Int, before: String): CycleConnection!
    webhooks(first: Int, after: String, last: Int, before: String): WebhookConnection!
  }

  type WorkflowState {
    id: String!
    name: String!
    type: String!
    color: String!
    position: Int!
    createdAt: String!
    updatedAt: String!
    team: Team!
    issues(first: Int, after: String, last: Int, before: String): IssueConnection!
  }

  type Issue {
    id: String!
    identifier: String!
    number: Int!
    title: String!
    description: String
    priority: Int!
    priorityLabel: String!
    url: String!
    createdAt: String!
    updatedAt: String!
    archivedAt: String
    canceledAt: String
    completedAt: String
    startedAt: String
    dueDate: String
    createAsUser: String
    displayIconUrl: String
    team: Team!
    state: WorkflowState!
    assignee: User
    creator: User
    delegate: User
    labels(first: Int, after: String, last: Int, before: String): IssueLabelConnection!
    comments(first: Int, after: String, last: Int, before: String): CommentConnection!
    project: Project
    cycle: Cycle
  }

  type Comment {
    id: String!
    body: String!
    createdAt: String!
    updatedAt: String!
    createAsUser: String
    displayIconUrl: String
    issue: Issue!
    user: User
  }

  type IssueLabel {
    id: String!
    name: String!
    color: String!
    description: String
    createdAt: String!
    updatedAt: String!
    team: Team
    issues(first: Int, after: String, last: Int, before: String): IssueConnection!
  }

  type Project {
    id: String!
    name: String!
    description: String
    state: String!
    createdAt: String!
    updatedAt: String!
    team: Team
    issues(first: Int, after: String, last: Int, before: String): IssueConnection!
  }

  type Cycle {
    id: String!
    name: String!
    number: Int!
    startsAt: String
    endsAt: String
    createdAt: String!
    updatedAt: String!
    team: Team!
    issues(first: Int, after: String, last: Int, before: String): IssueConnection!
  }

  type Webhook {
    id: String!
    label: String!
    url: String!
    enabled: Boolean!
    resourceTypes: [String!]!
    allPublicTeams: Boolean!
    secret: String
    createdAt: String!
    updatedAt: String!
    team: Team
  }

  enum AgentSessionStatus {
    active
    awaitingInput
    complete
    error
    pending
    stale
    stopping
  }

  enum AgentSessionType {
    commentThread
  }

  enum AgentActivityType {
    action
    elicitation
    error
    prompt
    response
    thought
  }

  enum AgentActivitySignal {
    auth
    continue
    select
    stop
  }

  type AgentSessionExternalLink {
    label: String!
    url: String!
  }

  type AgentSession {
    id: String!
    status: AgentSessionStatus!
    plan: JSON
    summary: String
    externalLink: String
    externalLinks: [AgentSessionExternalLink!]!
    externalUrls: JSON!
    context: JSON!
    sourceMetadata: JSON
    slugId: String!
    url: String
    type: AgentSessionType
    appUser: User!
    creator: User
    issue: Issue
    comment: Comment
    sourceComment: Comment
    dismissedAt: String
    dismissedBy: User
    startedAt: String
    endedAt: String
    archivedAt: String
    createdAt: String!
    updatedAt: String!
    activities(
      first: Int
      after: String
      last: Int
      before: String
      filter: AgentActivityFilter
      includeArchived: Boolean
      orderBy: PaginationOrderBy
    ): AgentActivityConnection!
    "Emulator-only: the earlier emulator session state (pending, active, completed, failed, or canceled)."
    state: String!
    "Emulator-only: alias of externalLink."
    externalUrl: String
    "Emulator-only: alias of appUser."
    agentUser: User!
  }

  type AgentActivityThoughtContent {
    type: AgentActivityType!
    body: String!
  }

  type AgentActivityElicitationContent {
    type: AgentActivityType!
    body: String!
  }

  type AgentActivityResponseContent {
    type: AgentActivityType!
    body: String!
  }

  type AgentActivityErrorContent {
    type: AgentActivityType!
    body: String!
    reasonCode: String
  }

  type AgentActivityPromptContent {
    type: AgentActivityType!
    body: String!
    title: String
  }

  type AgentActivityActionContent {
    type: AgentActivityType!
    action: String!
    parameter: String!
    result: String
  }

  union AgentActivityContent =
    | AgentActivityActionContent
    | AgentActivityElicitationContent
    | AgentActivityErrorContent
    | AgentActivityPromptContent
    | AgentActivityResponseContent
    | AgentActivityThoughtContent

  type AgentActivity {
    id: String!
    agentSession: AgentSession!
    content: AgentActivityContent!
    ephemeral: Boolean!
    signal: AgentActivitySignal
    signalMetadata: JSON
    sourceMetadata: JSON
    sourceComment: Comment
    user: User!
    promptAuthor: User
    archivedAt: String
    createdAt: String!
    updatedAt: String!
    "Emulator-only: content.type."
    type: String!
    "Emulator-only: content.body, or content.action for actions."
    body: String!
    "Emulator-only: alias of agentSession."
    session: AgentSession!
  }

  type NodeRef {
    id: String!
  }

  type PageInfo {
    hasNextPage: Boolean!
    hasPreviousPage: Boolean!
    startCursor: String
    endCursor: String
  }

  type UserEdge { node: User! cursor: String! }
  type TeamEdge { node: Team! cursor: String! }
  type WorkflowStateEdge { node: WorkflowState! cursor: String! }
  type IssueEdge { node: Issue! cursor: String! }
  type CommentEdge { node: Comment! cursor: String! }
  type IssueLabelEdge { node: IssueLabel! cursor: String! }
  type ProjectEdge { node: Project! cursor: String! }
  type CycleEdge { node: Cycle! cursor: String! }
  type WebhookEdge { node: Webhook! cursor: String! }
  type AgentSessionEdge { node: AgentSession! cursor: String! }
  type AgentActivityEdge { node: AgentActivity! cursor: String! }

  type UserConnection { nodes: [User!]! edges: [UserEdge!]! pageInfo: PageInfo! }
  type TeamConnection { nodes: [Team!]! edges: [TeamEdge!]! pageInfo: PageInfo! }
  type WorkflowStateConnection { nodes: [WorkflowState!]! edges: [WorkflowStateEdge!]! pageInfo: PageInfo! }
  type IssueConnection { nodes: [Issue!]! edges: [IssueEdge!]! pageInfo: PageInfo! }
  type CommentConnection { nodes: [Comment!]! edges: [CommentEdge!]! pageInfo: PageInfo! }
  type IssueLabelConnection { nodes: [IssueLabel!]! edges: [IssueLabelEdge!]! pageInfo: PageInfo! }
  type ProjectConnection { nodes: [Project!]! edges: [ProjectEdge!]! pageInfo: PageInfo! }
  type CycleConnection { nodes: [Cycle!]! edges: [CycleEdge!]! pageInfo: PageInfo! }
  type WebhookConnection { nodes: [Webhook!]! edges: [WebhookEdge!]! pageInfo: PageInfo! }
  type AgentSessionConnection { nodes: [AgentSession!]! edges: [AgentSessionEdge!]! pageInfo: PageInfo! }
  type AgentActivityConnection { nodes: [AgentActivity!]! edges: [AgentActivityEdge!]! pageInfo: PageInfo! }

  type IssuePayload { success: Boolean! lastSyncId: Float issue: Issue }
  type CommentPayload { success: Boolean! lastSyncId: Float comment: Comment }
  type IssueLabelPayload { success: Boolean! lastSyncId: Float issueLabel: IssueLabel }
  type WebhookPayload { success: Boolean! lastSyncId: Float webhook: Webhook }
  type AgentSessionPayload { success: Boolean! lastSyncId: Float agentSession: AgentSession }
  type AgentActivityPayload { success: Boolean! lastSyncId: Float agentActivity: AgentActivity }
  type IssueArchivePayload { success: Boolean! lastSyncId: Float entity: Issue }
  type DeletePayload { success: Boolean! lastSyncId: Float entityId: String }

  input StringComparator {
    eq: String
    neq: String
    in: [String!]
    nin: [String!]
    contains: String
    startsWith: String
    endsWith: String
    eqIgnoreCase: String
    neqIgnoreCase: String
    null: Boolean
  }

  input IssueFilter {
    id: StringComparator
    identifier: StringComparator
    title: StringComparator
    team: StringComparator
    state: StringComparator
    assignee: StringComparator
    creator: StringComparator
    project: StringComparator
    cycle: StringComparator
    labels: StringComparator
    or: [IssueFilter!]
  }

  input UserFilter {
    id: StringComparator
    email: StringComparator
    name: StringComparator
    active: Boolean
    admin: Boolean
  }

  input IssueCreateInput {
    teamId: String!
    title: String!
    description: String
    priority: Int
    stateId: String
    assigneeId: String
    delegateId: String
    labelIds: [String!]
    projectId: String
    cycleId: String
    createAsUser: String
    displayIconUrl: String
    dueDate: String
  }

  input IssueUpdateInput {
    id: String
    title: String
    description: String
    priority: Int
    stateId: String
    assigneeId: String
    delegateId: String
    labelIds: [String!]
    projectId: String
    cycleId: String
    archivedAt: String
    dueDate: String
  }

  input CommentCreateInput {
    issueId: String!
    body: String!
    createAsUser: String
    displayIconUrl: String
  }

  input CommentUpdateInput {
    id: String
    body: String!
  }

  input IssueLabelCreateInput {
    name: String!
    color: String
    description: String
    teamId: String
  }

  input IssueLabelUpdateInput {
    id: String
    name: String
    color: String
    description: String
  }

  input WebhookCreateInput {
    url: String!
    label: String
    resourceTypes: [String!]
    teamId: String
    allPublicTeams: Boolean
    secret: String
    enabled: Boolean
  }

  input AgentSessionExternalUrlInput {
    label: String!
    url: String!
  }

  input AgentSessionCreateOnIssue {
    issueId: String!
    externalLink: String
    externalUrls: [AgentSessionExternalUrlInput!]
    "Emulator-only: the app user that owns the session when a human token creates it."
    agentUserId: String
    "Emulator-only: an initial free-form plan."
    plan: JSON
    "Emulator-only: alias of externalLink."
    externalUrl: String
  }

  input AgentSessionCreateOnComment {
    commentId: String!
    externalLink: String
    externalUrls: [AgentSessionExternalUrlInput!]
    "Emulator-only: the app user that owns the session when a human token creates it."
    agentUserId: String
    "Emulator-only: an initial free-form plan."
    plan: JSON
    "Emulator-only: alias of externalLink."
    externalUrl: String
  }

  input AgentSessionUpdateInput {
    addedExternalUrls: [AgentSessionExternalUrlInput!]
    externalLink: String
    externalUrls: [AgentSessionExternalUrlInput!]
    plan: JSONObject
    removedExternalUrls: [String!]
    summary: String
    "Emulator-only: the session ID, when the id argument is omitted."
    id: String
    "Emulator-only: sets the earlier emulator state (pending, active, completed, failed, or canceled)."
    state: String
    "Emulator-only: alias of externalLink."
    externalUrl: String
  }

  input AgentSessionUpdateExternalUrlInput {
    addedExternalUrls: [AgentSessionExternalUrlInput!]
    externalLink: String
    externalUrls: [AgentSessionExternalUrlInput!]
    removedExternalUrls: [String!]
  }

  input AgentActivityCreateInput {
    agentSessionId: String
    content: JSONObject
    contextualMetadata: JSONObject
    ephemeral: Boolean
    id: String
    signal: AgentActivitySignal
    signalMetadata: JSONObject
    "Emulator-only flat input: the session ID."
    sessionId: String
    "Emulator-only flat input: the activity type."
    type: String
    "Emulator-only flat input: the activity body."
    body: String
  }

  input AgentActivityFilter {
    agentSessionId: StringComparator
    id: StringComparator
    type: StringComparator
    and: [AgentActivityFilter!]
    or: [AgentActivityFilter!]
  }
`);
function graphqlRoutes(ctx) {
  const { app, store, baseUrl } = ctx;
  app.get("/graphql", async (c) => {
    const result = await runGraphQL(c.req.query("query") ?? "", {
      variables: parseVariables(c.req.query("variables")),
      operationName: c.req.query("operationName") ?? void 0,
      context: { store, c, baseUrl }
    });
    return c.json(result, result.errors ? 400 : 200);
  });
  app.post("/graphql", async (c) => {
    const body = await readGraphQLBody(c);
    const result = await runGraphQL(body.query, {
      variables: body.variables,
      operationName: body.operationName,
      context: { store, c, baseUrl }
    });
    return c.json(result, result.errors ? 400 : 200);
  });
}
async function runGraphQL(query, opts) {
  if (!query) {
    return { errors: [{ message: "GraphQL query is required" }] };
  }
  return graphql({
    schema,
    source: query,
    rootValue: createRoot(opts.context),
    contextValue: opts.context,
    variableValues: opts.variables,
    operationName: opts.operationName
  });
}
async function readGraphQLBody(c) {
  const contentType = c.req.header("content-type") ?? "";
  if (contentType.includes("application/x-www-form-urlencoded")) {
    const body2 = await c.req.parseBody();
    return {
      query: bodyStr(body2.query),
      variables: parseVariables(bodyStr(body2.variables)),
      operationName: bodyStr(body2.operationName) || void 0
    };
  }
  const body = await c.req.json().catch(() => ({}));
  return {
    query: typeof body.query === "string" ? body.query : "",
    variables: isRecord2(body.variables) ? body.variables : void 0,
    operationName: typeof body.operationName === "string" ? body.operationName : void 0
  };
}
function createRoot(context) {
  const { store, c, baseUrl } = context;
  const ls = () => getLinearStore(store);
  const requireRead = () => requireLinearScopes(store, c, ["read"]);
  return {
    viewer: () => {
      requireRead();
      return formatUser(context, requireCurrentUser(context));
    },
    organization: () => {
      requireRead();
      return formatOrganization(context);
    },
    users: (args) => {
      requireRead();
      return connectUsers(context, filterUsers(context, ls().users.all(), args.filter), args);
    },
    user: ({ id }) => {
      requireRead();
      const user = resolveUser(store, id);
      return user ? formatUser(context, user) : null;
    },
    teams: (args) => {
      requireRead();
      return connectTeams(context, filteredTeams(context, args.filter, args.includeArchived, args.orderBy), args);
    },
    team: ({ id }) => {
      requireRead();
      const team = resolveTeam(store, id);
      return team ? formatTeam(context, team) : null;
    },
    workflowStates: (args) => {
      requireRead();
      return connectStates(context, sortByPosition(ls().workflowStates.all()), args);
    },
    workflowState: ({ id }) => {
      requireRead();
      const state = resolveState(store, id);
      return state ? formatState(context, state) : null;
    },
    issues: (args) => {
      requireRead();
      return connectIssues(context, filteredIssues(context, args.filter, args.orderBy), args);
    },
    issue: ({ id }) => {
      requireRead();
      const issue = resolveIssue(store, id);
      return issue ? formatIssue(context, issue) : null;
    },
    comments: (args) => {
      requireRead();
      return connectComments(context, sortByCreated(ls().comments.all()), args);
    },
    comment: ({ id }) => {
      requireRead();
      const comment = ls().comments.findOneBy("linear_id", id);
      return comment ? formatComment(context, comment) : null;
    },
    issueLabels: (args) => {
      requireRead();
      return connectLabels(context, sortByCreated(ls().issueLabels.all()), args);
    },
    issueLabel: ({ id }) => {
      requireRead();
      const label = resolveLabel(store, id);
      return label ? formatLabel(context, label) : null;
    },
    projects: (args) => {
      requireRead();
      return connectProjects(context, sortByCreated(ls().projects.all()), args);
    },
    project: ({ id }) => {
      requireRead();
      const project = resolveProject(store, id);
      return project ? formatProject(context, project) : null;
    },
    cycles: (args) => {
      requireRead();
      return connectCycles(context, sortByCreated(ls().cycles.all()), args);
    },
    cycle: ({ id }) => {
      requireRead();
      const cycle = resolveCycle(store, id);
      return cycle ? formatCycle(context, cycle) : null;
    },
    webhooks: (args) => {
      requireLinearScopes(store, c, ["admin"]);
      return connectWebhooks(context, sortByCreated(ls().webhooks.all()), args);
    },
    webhook: ({ id }) => {
      requireLinearScopes(store, c, ["admin"]);
      const webhook = ls().webhooks.findOneBy("linear_id", id);
      return webhook ? formatWebhook(context, webhook) : null;
    },
    agentSessions: (args) => {
      requireRead();
      const sessions = ls().agentSessions.all().filter((session) => args.includeArchived || !session.archived_at);
      return connectAgentSessions(context, sortByOrder(sessions, args.orderBy), args);
    },
    agentSession: ({ id }) => {
      requireRead();
      const session = ls().agentSessions.findOneBy("linear_id", id);
      return session ? formatAgentSession(context, session) : null;
    },
    agentActivities: (args) => {
      requireRead();
      return connectAgentActivities(context, ls().agentActivities.all(), args);
    },
    agentActivity: ({ id }) => {
      requireRead();
      const activity = ls().agentActivities.findOneBy("linear_id", id);
      return activity ? formatAgentActivity(context, activity) : null;
    },
    issueCreate: async ({ input }) => {
      requireLinearScopes(store, c, ["issues:create"]);
      const actor = requireCurrentUser(context);
      const team = requireTeam(store, input.teamId);
      const requestedStateId = stringInput(input.stateId);
      const state = requestedStateId ? resolveState(store, requestedStateId, team.linear_id) : resolveState(store, "Todo", team.linear_id) ?? ls().workflowStates.findBy("team_id", team.linear_id)[0];
      if (requestedStateId && !state) throw new Error(`Workflow state not found: ${requestedStateId}`);
      if (!state) throw new Error("No workflow state exists for the selected team");
      const labelIds = resolveIssueLabelIds(store, input.labelIds, team.linear_id);
      const title = requiredString(input.title, "title");
      const description = nullableString(input.description);
      const priority = normalizePriority(input.priority);
      const assigneeId = resolveNullableUserId(store, input.assigneeId, "assigneeId");
      const delegateId = resolveNullableUserId(store, input.delegateId, "delegateId");
      const projectId = resolveNullableProjectId(store, input.projectId, team.linear_id);
      const cycleId = resolveNullableCycleId(store, input.cycleId, team.linear_id);
      const dueDate = nullableString(input.dueDate);
      const createAsUser = nullableString(input.createAsUser);
      const displayIconUrl = nullableString(input.displayIconUrl);
      const number = nextIssueNumber(store, team.linear_id);
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const issue = ls().issues.insert({
        linear_id: linearId(),
        identifier: `${team.key}-${number}`,
        number,
        team_id: team.linear_id,
        title,
        description,
        priority,
        state_id: state.linear_id,
        assignee_id: assigneeId,
        creator_id: actor.linear_id,
        delegate_id: delegateId,
        project_id: projectId,
        cycle_id: cycleId,
        label_ids: labelIds,
        url: `${baseUrl}/issue/${team.key}-${number}`,
        archived_at: null,
        canceled_at: state.type === "canceled" ? now : null,
        completed_at: state.type === "completed" ? now : null,
        started_at: state.type === "started" ? now : null,
        due_date: dueDate,
        create_as_user: createAsUser,
        display_icon_url: displayIconUrl
      });
      await dispatchLinearWebhook(store, {
        type: "Issue",
        action: "create",
        data: issueWebhookPayload(context, issue),
        actor,
        teamId: issue.team_id,
        url: issue.url
      });
      if (issue.delegate_id) {
        await createAgentSessionForIssue(context, issue, requireUser(store, issue.delegate_id), actor);
      }
      return mutationPayload({ success: true, issue: formatIssue(context, issue) });
    },
    issueUpdate: async ({ id, input }) => {
      requireLinearScopes(store, c, ["write"]);
      const actor = requireCurrentUser(context);
      const issue = requireIssue(store, id ?? input.id);
      const before = issueWebhookPayload(context, issue);
      const patch = {};
      if ("title" in input) patch.title = requiredString(input.title, "title");
      if ("description" in input) patch.description = nullableString(input.description);
      if ("priority" in input) patch.priority = normalizePriority(input.priority);
      if ("stateId" in input) {
        const state = resolveState(store, stringInput(input.stateId), issue.team_id);
        if (!state) throw new Error("Workflow state not found");
        const now = (/* @__PURE__ */ new Date()).toISOString();
        patch.state_id = state.linear_id;
        patch.started_at = state.type === "started" ? issue.started_at ?? now : state.type === "completed" ? issue.started_at : null;
        patch.completed_at = state.type === "completed" ? issue.completed_at ?? now : null;
        patch.canceled_at = state.type === "canceled" ? issue.canceled_at ?? now : null;
      }
      if ("assigneeId" in input) patch.assignee_id = resolveNullableUserId(store, input.assigneeId, "assigneeId");
      if ("delegateId" in input) patch.delegate_id = resolveNullableUserId(store, input.delegateId, "delegateId");
      if ("projectId" in input) patch.project_id = resolveNullableProjectId(store, input.projectId, issue.team_id);
      if ("cycleId" in input) patch.cycle_id = resolveNullableCycleId(store, input.cycleId, issue.team_id);
      if ("labelIds" in input) patch.label_ids = resolveIssueLabelIds(store, input.labelIds, issue.team_id);
      if ("archivedAt" in input) patch.archived_at = nullableString(input.archivedAt);
      if ("dueDate" in input) patch.due_date = nullableString(input.dueDate);
      const updated = ls().issues.update(issue.id, patch);
      if (!updated) throw new Error("Issue not found");
      await dispatchLinearWebhook(store, {
        type: "Issue",
        action: "update",
        data: issueWebhookPayload(context, updated),
        actor,
        teamId: updated.team_id,
        url: updated.url,
        previous: before
      });
      if (updated.delegate_id && updated.delegate_id !== issue.delegate_id) {
        await createAgentSessionForIssue(context, updated, requireUser(store, updated.delegate_id), actor);
      }
      return mutationPayload({ success: true, issue: formatIssue(context, updated) });
    },
    issueDelete: async ({ id }) => {
      requireLinearScopes(store, c, ["write"]);
      const issue = requireIssue(store, id);
      const actor = requireCurrentUser(context);
      const issueComments = ls().comments.findBy("issue_id", issue.linear_id);
      const issueSessions = ls().agentSessions.findBy("issue_id", issue.linear_id);
      const issueSessionIds = new Set(issueSessions.map((session) => session.linear_id));
      for (const activity of ls().agentActivities.all()) {
        if (issueSessionIds.has(activity.session_id)) ls().agentActivities.delete(activity.id);
      }
      for (const comment of issueComments) ls().comments.delete(comment.id);
      for (const session of issueSessions) ls().agentSessions.delete(session.id);
      ls().issues.delete(issue.id);
      await dispatchLinearWebhook(store, {
        type: "Issue",
        action: "remove",
        data: issueWebhookPayload(context, issue),
        actor,
        teamId: issue.team_id,
        url: issue.url
      });
      return issueArchivePayload(context, issue);
    },
    issueArchive: async ({ id }) => {
      requireLinearScopes(store, c, ["write"]);
      const issue = requireIssue(store, id);
      const updated = ls().issues.update(issue.id, { archived_at: (/* @__PURE__ */ new Date()).toISOString() });
      await dispatchLinearWebhook(store, {
        type: "Issue",
        action: "archive",
        data: issueWebhookPayload(context, updated),
        actor: requireCurrentUser(context),
        teamId: updated.team_id,
        url: updated.url
      });
      return issueArchivePayload(context, updated);
    },
    issueUnarchive: async ({ id }) => {
      requireLinearScopes(store, c, ["write"]);
      const issue = requireIssue(store, id);
      const updated = ls().issues.update(issue.id, { archived_at: null });
      await dispatchLinearWebhook(store, {
        type: "Issue",
        action: "unarchive",
        data: issueWebhookPayload(context, updated),
        actor: requireCurrentUser(context),
        teamId: updated.team_id,
        url: updated.url
      });
      return issueArchivePayload(context, updated);
    },
    commentCreate: async ({ input }) => {
      requireLinearScopes(store, c, ["comments:create"]);
      const actor = requireCurrentUser(context);
      const issue = requireIssue(store, input.issueId);
      const comment = ls().comments.insert({
        linear_id: linearId(),
        issue_id: issue.linear_id,
        user_id: actor.linear_id,
        body: requiredString(input.body, "body"),
        create_as_user: nullableString(input.createAsUser),
        display_icon_url: nullableString(input.displayIconUrl)
      });
      await dispatchLinearWebhook(store, {
        type: "Comment",
        action: "create",
        data: commentWebhookPayload(context, comment),
        actor,
        teamId: issue.team_id,
        url: issue.url
      });
      if (mentionsAppUser(context, comment.body)) {
        const appUser = ls().users.all().find((user) => user.app && comment.body.includes(user.display_name));
        if (appUser) await createAgentSessionForComment(context, comment, appUser, actor);
      }
      return mutationPayload({ success: true, comment: formatComment(context, comment) });
    },
    commentUpdate: async ({ id, input }) => {
      requireLinearScopes(store, c, ["write"]);
      const comment = requireComment(store, id ?? input.id);
      const before = commentWebhookPayload(context, comment);
      const updated = ls().comments.update(comment.id, { body: requiredString(input.body, "body") });
      const issue = requireIssue(store, updated.issue_id);
      await dispatchLinearWebhook(store, {
        type: "Comment",
        action: "update",
        data: commentWebhookPayload(context, updated),
        actor: requireCurrentUser(context),
        teamId: issue.team_id,
        url: issue.url,
        previous: before
      });
      return mutationPayload({ success: true, comment: formatComment(context, updated) });
    },
    commentDelete: async ({ id }) => {
      requireLinearScopes(store, c, ["write"]);
      const comment = requireComment(store, id);
      const issue = requireIssue(store, comment.issue_id);
      const commentSessions = ls().agentSessions.findBy("comment_id", comment.linear_id);
      const commentSessionIds = new Set(commentSessions.map((session) => session.linear_id));
      for (const activity of ls().agentActivities.all()) {
        if (commentSessionIds.has(activity.session_id)) ls().agentActivities.delete(activity.id);
      }
      for (const session of commentSessions) ls().agentSessions.delete(session.id);
      ls().comments.delete(comment.id);
      await dispatchLinearWebhook(store, {
        type: "Comment",
        action: "remove",
        data: commentWebhookPayload(context, comment),
        actor: requireCurrentUser(context),
        teamId: issue.team_id,
        url: issue.url
      });
      return deletePayload(comment.linear_id);
    },
    issueLabelCreate: async ({ input }) => {
      requireLinearScopes(store, c, ["write"]);
      const teamRef = stringInput(input.teamId);
      const team = teamRef ? resolveTeam(store, teamRef) : void 0;
      if (teamRef && !team) throw new Error(`Team not found: ${teamRef}`);
      const label = ls().issueLabels.insert({
        linear_id: linearId(),
        team_id: team?.linear_id ?? null,
        name: requiredString(input.name, "name"),
        color: stringInput(input.color) ?? "#64748b",
        description: nullableString(input.description)
      });
      await dispatchLinearWebhook(store, {
        type: "IssueLabel",
        action: "create",
        data: labelWebhookPayload(context, label),
        actor: requireCurrentUser(context),
        teamId: label.team_id
      });
      return mutationPayload({ success: true, issueLabel: formatLabel(context, label) });
    },
    issueLabelUpdate: async ({ id, input }) => {
      requireLinearScopes(store, c, ["write"]);
      const label = requireLabel(store, id ?? input.id);
      const before = labelWebhookPayload(context, label);
      const updated = ls().issueLabels.update(label.id, {
        name: stringInput(input.name) ?? label.name,
        color: stringInput(input.color) ?? label.color,
        description: "description" in input ? nullableString(input.description) : label.description
      });
      await dispatchLinearWebhook(store, {
        type: "IssueLabel",
        action: "update",
        data: labelWebhookPayload(context, updated),
        actor: requireCurrentUser(context),
        teamId: updated.team_id,
        previous: before
      });
      return mutationPayload({ success: true, issueLabel: formatLabel(context, updated) });
    },
    issueLabelDelete: async ({ id }) => {
      requireLinearScopes(store, c, ["write"]);
      const label = requireLabel(store, id);
      for (const issue of ls().issues.all()) {
        if (issue.label_ids.includes(label.linear_id)) {
          ls().issues.update(issue.id, { label_ids: issue.label_ids.filter((labelId) => labelId !== label.linear_id) });
        }
      }
      ls().issueLabels.delete(label.id);
      await dispatchLinearWebhook(store, {
        type: "IssueLabel",
        action: "remove",
        data: labelWebhookPayload(context, label),
        actor: requireCurrentUser(context),
        teamId: label.team_id
      });
      return deletePayload(label.linear_id);
    },
    issueAddLabel: async ({ id, labelId }) => {
      requireLinearScopes(store, c, ["write"]);
      const issue = requireIssue(store, id);
      const label = requireTeamLabel(store, labelId, issue.team_id);
      const before = issueWebhookPayload(context, issue);
      const actor = requireCurrentUser(context);
      const next = Array.from(/* @__PURE__ */ new Set([...issue.label_ids, label.linear_id]));
      const updated = ls().issues.update(issue.id, { label_ids: next });
      await dispatchLinearWebhook(store, {
        type: "Issue",
        action: "update",
        data: issueWebhookPayload(context, updated),
        actor,
        teamId: updated.team_id,
        url: updated.url,
        previous: before
      });
      return mutationPayload({ success: true, issue: formatIssue(context, updated) });
    },
    issueRemoveLabel: async ({ id, labelId }) => {
      requireLinearScopes(store, c, ["write"]);
      const issue = requireIssue(store, id);
      const label = requireTeamLabel(store, labelId, issue.team_id);
      const before = issueWebhookPayload(context, issue);
      const actor = requireCurrentUser(context);
      const updated = ls().issues.update(issue.id, {
        label_ids: issue.label_ids.filter((existing) => existing !== label.linear_id)
      });
      await dispatchLinearWebhook(store, {
        type: "Issue",
        action: "update",
        data: issueWebhookPayload(context, updated),
        actor,
        teamId: updated.team_id,
        url: updated.url,
        previous: before
      });
      return mutationPayload({ success: true, issue: formatIssue(context, updated) });
    },
    webhookCreate: ({ input }) => {
      requireLinearScopes(store, c, ["admin"]);
      const teamRef = stringInput(input.teamId);
      const team = teamRef ? resolveTeam(store, teamRef) : void 0;
      if (teamRef && !team) throw new Error(`Team not found: ${teamRef}`);
      const webhook = ls().webhooks.insert({
        linear_id: linearId(),
        label: stringInput(input.label) ?? "Local webhook",
        url: requiredString(input.url, "url"),
        enabled: typeof input.enabled === "boolean" ? input.enabled : true,
        resource_types: arrayInput(input.resourceTypes, ["Issue", "Comment"]),
        team_id: team?.linear_id ?? null,
        all_public_teams: typeof input.allPublicTeams === "boolean" ? input.allPublicTeams : !team,
        secret: nullableString(input.secret),
        creator_id: requireCurrentUser(context).linear_id
      });
      return mutationPayload({ success: true, webhook: formatWebhook(context, webhook) });
    },
    webhookDelete: ({ id }) => {
      requireLinearScopes(store, c, ["admin"]);
      const webhook = requireWebhook(store, id);
      ls().webhooks.delete(webhook.id);
      return deletePayload(webhook.linear_id);
    },
    agentSessionCreateOnIssue: async ({ input }) => {
      requireLinearScopes(store, c, ["write"]);
      const issue = requireIssue(store, input.issueId);
      const actor = requireCurrentUser(context);
      const agentUser = sessionAgentUser(context, actor, input.agentUserId);
      const session = await createAgentSessionForIssue(context, issue, agentUser, actor, input);
      return mutationPayload({ success: true, agentSession: formatAgentSession(context, session) });
    },
    agentSessionCreateOnComment: async ({ input }) => {
      requireLinearScopes(store, c, ["write"]);
      const comment = requireComment(store, input.commentId);
      const actor = requireCurrentUser(context);
      const agentUser = sessionAgentUser(context, actor, input.agentUserId);
      const session = await createAgentSessionForComment(context, comment, agentUser, actor, input);
      return mutationPayload({ success: true, agentSession: formatAgentSession(context, session) });
    },
    agentSessionUpdate: ({ id, input }) => {
      requireLinearScopes(store, c, ["write"]);
      const actor = requireCurrentUser(context);
      const session = requireAgentSession(store, id ?? input.id);
      requireSessionOwner(actor, session);
      const now = (/* @__PURE__ */ new Date()).toISOString();
      const changes = {
        ...applyExternalLinks(session, linkInput(input), requireUser(store, session.agent_user_id).name)
      };
      if (input.summary !== void 0) changes.summary = parseSummary(input.summary);
      if (input.plan !== void 0) {
        const plan = parsePlan(input.plan, now);
        if (plan === null || session.status !== "error") changes.plan = plan;
      }
      const acknowledges = Object.keys(input).some((key) => key !== "summary" && key !== "id" && key !== "state");
      if (acknowledges && (session.status === "pending" || session.status === "stale")) {
        Object.assign(changes, { status: "active", started_at: now, ended_at: null });
      }
      if (input.state !== void 0) Object.assign(changes, legacyStateChanges(input.state, actor, now));
      const updated = ls().agentSessions.update(session.id, changes);
      return mutationPayload({ success: true, agentSession: formatAgentSession(context, updated) });
    },
    agentSessionUpdateExternalUrl: ({ id, input }) => {
      requireLinearScopes(store, c, ["write"]);
      const session = requireAgentSession(store, id);
      requireSessionOwner(requireCurrentUser(context), session);
      const links = applyExternalLinks(session, input, requireUser(store, session.agent_user_id).name);
      const updated = ls().agentSessions.update(session.id, links);
      return mutationPayload({ success: true, agentSession: formatAgentSession(context, updated) });
    },
    agentActivityCreate: async ({ input }) => {
      requireLinearScopes(store, c, ["write"]);
      const actor = requireCurrentUser(context);
      const legacy = input.content === void 0 || input.content === null;
      const session = legacy ? requireAgentSession(store, input.sessionId, "sessionId") : requireAgentSession(store, input.agentSessionId, "agentSessionId");
      const content = legacy ? legacyActivityContent(input.type, input.body) : parseActivityContent(input.content);
      if (actor.app) {
        requireSessionOwner(actor, session);
        if (content.type === "prompt") {
          throw new Error("Agents cannot create prompt activities. Linear creates them from user messages.");
        }
      }
      const { signal, signalMetadata } = parseSignal(content.type, input.signal, input.signalMetadata, actor.app);
      const ephemeral = parseEphemeral(
        content.type,
        input.ephemeral,
        legacy && (content.type === "thought" || content.type === "action")
      );
      const linearIdInput = parseActivityId(input.id, store);
      const activity = ls().agentActivities.insert({
        linear_id: linearIdInput ?? linearId(),
        session_id: session.linear_id,
        user_id: actor.linear_id,
        content,
        ephemeral,
        signal,
        signal_metadata: signalMetadata,
        contextual_metadata: isRecord2(input.contextualMetadata) ? input.contextualMetadata : null,
        archived_at: null
      });
      const updated = ls().agentSessions.update(
        session.id,
        sessionChangesForActivity(session, content, signal, activity.created_at)
      );
      if (content.type === "prompt") {
        await dispatchAgentSessionEvent(context, updated, "prompted", {
          agentActivity: agentActivityWebhookPayload(store, activity)
        });
      }
      return mutationPayload({ success: true, agentActivity: formatAgentActivity(context, activity) });
    }
  };
}
function jsonString(value) {
  return value === null || value === void 0 ? null : JSON.stringify(value);
}
function mutationPayload(payload) {
  return { lastSyncId: Date.now(), ...payload };
}
function deletePayload(entityId) {
  return mutationPayload({ success: true, entityId });
}
function issueArchivePayload(context, issue) {
  return mutationPayload({ success: true, entity: formatIssue(context, issue) });
}
function formatOrganization(context) {
  const org = getLinearStore(context.store).organizations.all()[0];
  if (!org) throw new Error("Linear organization has not been seeded");
  return {
    id: org.linear_id,
    name: org.name,
    urlKey: org.url_key,
    url: org.url,
    createdAt: org.created_at,
    updatedAt: org.updated_at,
    users: (args) => connectUsers(context, sortByCreated(getLinearStore(context.store).users.all()), args),
    teams: (args) => connectTeams(context, filteredTeams(context, args.filter, args.includeArchived, args.orderBy), args)
  };
}
function formatUser(context, user) {
  return {
    id: user.linear_id,
    name: user.name,
    displayName: user.display_name,
    email: user.email,
    description: null,
    avatarUrl: user.avatar_url,
    createdIssueCount: getLinearStore(context.store).issues.count((issue) => issue.creator_id === user.linear_id),
    avatarBackgroundColor: null,
    statusUntilAt: null,
    statusEmoji: null,
    initials: initials(user.display_name || user.name),
    lastSeen: user.active ? user.updated_at : null,
    timezone: "UTC",
    disableReason: null,
    statusLabel: null,
    archivedAt: null,
    gitHubUserId: null,
    title: null,
    url: userUrl(user),
    active: user.active,
    isAssignable: user.active,
    guest: false,
    admin: user.admin,
    owner: user.admin,
    app: user.app,
    isMentionable: user.active,
    isMe: currentUser(context.store, context.c)?.linear_id === user.linear_id,
    supportsAgentSessions: user.app,
    canAccessAnyPublicTeam: true,
    calendarHash: null,
    inviteHash: null,
    createdAt: user.created_at,
    updatedAt: user.updated_at,
    assignedIssues: (args) => connectIssues(
      context,
      sortByCreated(getLinearStore(context.store).issues.findBy("assignee_id", user.linear_id)),
      args
    ),
    createdIssues: (args) => connectIssues(
      context,
      sortByCreated(getLinearStore(context.store).issues.findBy("creator_id", user.linear_id)),
      args
    )
  };
}
function formatTeam(context, team) {
  const ls = getLinearStore(context.store);
  const teamStates = () => ls.workflowStates.findBy("team_id", team.linear_id);
  const stateByType = (type) => teamStates().find((state) => state.type === type);
  const formatOptionalState = (state) => state ? formatState(context, state) : null;
  return {
    id: team.linear_id,
    key: team.key,
    name: team.name,
    description: team.description,
    private: team.private,
    url: team.url,
    createdAt: team.created_at,
    updatedAt: team.updated_at,
    cycleIssueAutoAssignCompleted: false,
    cycleLockToActive: false,
    cycleIssueAutoAssignStarted: false,
    cycleCalenderUrl: null,
    upcomingCycleCount: 0,
    autoArchivePeriod: null,
    autoClosePeriod: null,
    securitySettings: null,
    integrationsSettings: null,
    activeCycle: () => {
      const activeCycle = ls.cycles.findBy("team_id", team.linear_id)[0];
      return activeCycle ? formatCycle(context, activeCycle) : null;
    },
    triageResponsibility: null,
    scimGroupName: null,
    autoCloseStateId: null,
    cycleCooldownTime: 0,
    cycleStartDay: 1,
    defaultTemplateForMembers: null,
    defaultTemplateForNonMembers: null,
    defaultProjectTemplate: null,
    defaultIssueState: () => formatOptionalState(stateByType("unstarted") ?? teamStates()[0]),
    cycleDuration: 2,
    icon: null,
    defaultTemplateForMembersId: null,
    defaultTemplateForNonMembersId: null,
    issueEstimationType: "notUsed",
    displayName: team.name,
    color: "#5e6ad2",
    parent: null,
    archivedAt: null,
    retiredAt: null,
    timezone: "UTC",
    issueCount: () => ls.issues.count((issue) => issue.team_id === team.linear_id),
    visibility: team.private ? "private" : "public",
    mergeWorkflowState: () => formatOptionalState(stateByType("completed")),
    draftWorkflowState: () => formatOptionalState(stateByType("backlog")),
    startWorkflowState: () => formatOptionalState(stateByType("started")),
    mergeableWorkflowState: () => formatOptionalState(stateByType("started")),
    reviewWorkflowState: () => formatOptionalState(stateByType("started")),
    markedAsDuplicateWorkflowState: () => formatOptionalState(stateByType("canceled")),
    triageIssueState: () => formatOptionalState(stateByType("unstarted") ?? teamStates()[0]),
    defaultIssueEstimate: null,
    setIssueSortOrderOnStateChange: false,
    allMembersCanJoin: !team.private,
    requirePriorityToLeaveTriage: false,
    autoCloseChildIssues: false,
    autoCloseParentIssues: false,
    scimManaged: false,
    inheritIssueEstimation: false,
    inheritWorkflowStatuses: false,
    cyclesEnabled: true,
    issueEstimationExtended: false,
    issueEstimationAllowZero: true,
    aiDiscussionSummariesEnabled: false,
    aiThreadSummariesEnabled: false,
    groupIssueHistory: false,
    slackIssueComments: false,
    slackNewIssue: false,
    slackIssueStatuses: false,
    triageEnabled: false,
    inviteHash: null,
    issueOrderingNoPriorityFirst: false,
    issueSortOrderDefaultToBottom: false,
    states: (args) => connectStates(context, sortByPosition(ls.workflowStates.findBy("team_id", team.linear_id)), args),
    issues: (args) => connectIssues(
      context,
      filteredIssues(context, args.filter).filter((issue) => issue.team_id === team.linear_id),
      args
    ),
    labels: (args) => connectLabels(
      context,
      sortByCreated(
        ls.issueLabels.all().filter((label) => label.team_id === team.linear_id || label.team_id === null)
      ),
      args
    ),
    projects: (args) => connectProjects(
      context,
      sortByCreated(
        ls.projects.all().filter((project) => project.team_id === team.linear_id || project.team_id === null)
      ),
      args
    ),
    cycles: (args) => connectCycles(context, sortByCreated(ls.cycles.findBy("team_id", team.linear_id)), args),
    webhooks: (args) => {
      requireLinearScopes(context.store, context.c, ["admin"]);
      return connectWebhooks(
        context,
        sortByCreated(
          ls.webhooks.all().filter((webhook) => webhook.team_id === team.linear_id || webhook.all_public_teams)
        ),
        args
      );
    }
  };
}
function formatState(context, state) {
  return {
    id: state.linear_id,
    name: state.name,
    type: state.type,
    color: workflowStateColor(state),
    position: state.position,
    createdAt: state.created_at,
    updatedAt: state.updated_at,
    team: () => formatTeam(context, requireTeam(context.store, state.team_id)),
    issues: (args) => connectIssues(
      context,
      sortByCreated(getLinearStore(context.store).issues.findBy("state_id", state.linear_id)),
      args
    )
  };
}
function formatIssue(context, issue) {
  const ls = getLinearStore(context.store);
  return {
    id: issue.linear_id,
    identifier: issue.identifier,
    number: issue.number,
    title: issue.title,
    description: issue.description,
    priority: issue.priority,
    priorityLabel: priorityLabelFor(issue.priority),
    url: issue.url,
    createdAt: issue.created_at,
    updatedAt: issue.updated_at,
    archivedAt: issue.archived_at,
    canceledAt: issue.canceled_at,
    completedAt: issue.completed_at,
    startedAt: issue.started_at,
    dueDate: issue.due_date,
    createAsUser: issue.create_as_user,
    displayIconUrl: issue.display_icon_url,
    team: () => formatTeam(context, requireTeam(context.store, issue.team_id)),
    state: () => formatState(context, requireState(context.store, issue.state_id)),
    assignee: () => issue.assignee_id ? formatUser(context, requireUser(context.store, issue.assignee_id)) : null,
    creator: () => issue.creator_id ? formatUser(context, requireUser(context.store, issue.creator_id)) : null,
    delegate: () => issue.delegate_id ? formatUser(context, requireUser(context.store, issue.delegate_id)) : null,
    labels: (args) => connectLabels(
      context,
      issue.label_ids.map((labelId) => ls.issueLabels.findOneBy("linear_id", labelId)).filter((label) => Boolean(label)),
      args
    ),
    comments: (args) => connectComments(context, sortByCreated(ls.comments.findBy("issue_id", issue.linear_id)), args),
    project: () => issue.project_id ? formatProject(context, requireProject(context.store, issue.project_id)) : null,
    cycle: () => issue.cycle_id ? formatCycle(context, requireCycle(context.store, issue.cycle_id)) : null
  };
}
function formatComment(context, comment) {
  return {
    id: comment.linear_id,
    body: comment.body,
    createdAt: comment.created_at,
    updatedAt: comment.updated_at,
    createAsUser: comment.create_as_user,
    displayIconUrl: comment.display_icon_url,
    issue: () => formatIssue(context, requireIssue(context.store, comment.issue_id)),
    user: () => comment.user_id ? formatUser(context, requireUser(context.store, comment.user_id)) : null
  };
}
function formatLabel(context, label) {
  return {
    id: label.linear_id,
    name: label.name,
    color: label.color,
    description: label.description,
    createdAt: label.created_at,
    updatedAt: label.updated_at,
    team: () => label.team_id ? formatTeam(context, requireTeam(context.store, label.team_id)) : null,
    issues: (args) => connectIssues(
      context,
      sortByCreated(
        getLinearStore(context.store).issues.all().filter((issue) => issue.label_ids.includes(label.linear_id))
      ),
      args
    )
  };
}
function formatProject(context, project) {
  return {
    id: project.linear_id,
    name: project.name,
    description: project.description,
    state: project.state,
    createdAt: project.created_at,
    updatedAt: project.updated_at,
    team: () => project.team_id ? formatTeam(context, requireTeam(context.store, project.team_id)) : null,
    issues: (args) => connectIssues(
      context,
      sortByCreated(getLinearStore(context.store).issues.findBy("project_id", project.linear_id)),
      args
    )
  };
}
function formatCycle(context, cycle) {
  return {
    id: cycle.linear_id,
    name: cycle.name,
    number: cycle.number,
    startsAt: cycle.starts_at,
    endsAt: cycle.ends_at,
    createdAt: cycle.created_at,
    updatedAt: cycle.updated_at,
    team: () => formatTeam(context, requireTeam(context.store, cycle.team_id)),
    issues: (args) => connectIssues(
      context,
      sortByCreated(getLinearStore(context.store).issues.findBy("cycle_id", cycle.linear_id)),
      args
    )
  };
}
function formatWebhook(context, webhook) {
  return {
    id: webhook.linear_id,
    label: webhook.label,
    url: webhook.url,
    enabled: webhook.enabled,
    resourceTypes: webhook.resource_types,
    allPublicTeams: webhook.all_public_teams,
    secret: webhook.secret,
    createdAt: webhook.created_at,
    updatedAt: webhook.updated_at,
    team: () => webhook.team_id ? formatTeam(context, requireTeam(context.store, webhook.team_id)) : null
  };
}
function formatAgentSession(context, session) {
  const issue = session.issue_id ? requireIssue(context.store, session.issue_id) : null;
  const appUser = () => formatUser(context, requireUser(context.store, session.agent_user_id));
  const optionalUser = (id) => id ? formatUser(context, requireUser(context.store, id)) : null;
  const activities = (args) => connectAgentActivities(
    context,
    getLinearStore(context.store).agentActivities.findBy("session_id", session.linear_id),
    args
  );
  return {
    id: session.linear_id,
    status: session.status,
    // Linear returns JSON fields as JSON-encoded strings, which @linear/sdk parses. A free-form plan from the earlier
    // emulator input is returned as it was given.
    plan: typeof session.plan === "string" ? session.plan : jsonString(session.plan),
    summary: session.summary,
    externalLink: session.external_link,
    externalLinks: session.external_links,
    externalUrls: JSON.stringify(session.external_links),
    context: "[]",
    sourceMetadata: null,
    slugId: session.slug_id,
    url: issue?.url ?? null,
    type: "commentThread",
    appUser,
    creator: () => optionalUser(session.creator_id),
    issue: () => issue ? formatIssue(context, issue) : null,
    comment: () => session.comment_id ? formatComment(context, requireComment(context.store, session.comment_id)) : null,
    sourceComment: null,
    dismissedAt: session.dismissed_at,
    dismissedBy: () => optionalUser(session.dismissed_by_id),
    startedAt: session.started_at,
    endedAt: session.ended_at,
    archivedAt: session.archived_at,
    createdAt: session.created_at,
    updatedAt: session.updated_at,
    activities,
    state: legacySessionState(session),
    externalUrl: session.external_link,
    agentUser: appUser
  };
}
function formatAgentActivity(context, activity) {
  const session = () => formatAgentSession(context, requireAgentSession(context.store, activity.session_id));
  const user = () => formatUser(context, requireUser(context.store, activity.user_id));
  return {
    id: activity.linear_id,
    agentSession: session,
    content: activityContentForGraphQL(activity.content),
    ephemeral: activity.ephemeral,
    signal: activity.signal,
    signalMetadata: jsonString(activity.signal_metadata),
    sourceMetadata: null,
    sourceComment: null,
    user,
    promptAuthor: () => activity.content.type === "prompt" ? user() : null,
    archivedAt: activity.archived_at,
    createdAt: activity.created_at,
    updatedAt: activity.updated_at,
    type: activity.content.type,
    body: activityBody(activity.content),
    session
  };
}
function connectUsers(context, items, args) {
  return mapConnection(items, args, (item) => formatUser(context, item));
}
function connectTeams(context, items, args) {
  return mapConnection(items, args, (item) => formatTeam(context, item));
}
function connectStates(context, items, args) {
  return mapConnection(items, args, (item) => formatState(context, item));
}
function connectIssues(context, items, args) {
  return mapConnection(items, args, (item) => formatIssue(context, item));
}
function connectComments(context, items, args) {
  return mapConnection(items, args, (item) => formatComment(context, item));
}
function connectLabels(context, items, args) {
  return mapConnection(items, args, (item) => formatLabel(context, item));
}
function connectProjects(context, items, args) {
  return mapConnection(items, args, (item) => formatProject(context, item));
}
function connectCycles(context, items, args) {
  return mapConnection(items, args, (item) => formatCycle(context, item));
}
function connectWebhooks(context, items, args) {
  return mapConnection(items, args, (item) => formatWebhook(context, item));
}
function connectAgentSessions(context, items, args) {
  return mapConnection(items, args, (item) => formatAgentSession(context, item));
}
function connectAgentActivities(context, items, args) {
  const matching = items.filter(
    (activity) => (args.includeArchived || !activity.archived_at) && activityMatchesFilter(activity, args.filter)
  );
  return mapConnection(sortByOrder(matching, args.orderBy), args, (item) => formatAgentActivity(context, item));
}
function activityMatchesFilter(activity, filter) {
  if (!filter) return true;
  if (!comparatorMatches(activity.session_id, filter.agentSessionId)) return false;
  if (!comparatorMatches(activity.linear_id, filter.id)) return false;
  if (!comparatorMatches(activity.content.type, filter.type)) return false;
  if (Array.isArray(filter.and) && !filter.and.every((part) => activityMatchesFilter(activity, part))) return false;
  if (Array.isArray(filter.or) && filter.or.length > 0) {
    return filter.or.some((part) => activityMatchesFilter(activity, part));
  }
  return true;
}
function mapConnection(items, args, mapper) {
  const mapped = connectionFromArray(items, args);
  return {
    nodes: mapped.nodes.map(mapper),
    edges: mapped.edges.map((edge) => ({ cursor: edge.cursor, node: mapper(edge.node) })),
    pageInfo: mapped.pageInfo
  };
}
var ISSUE_FILTER_FIELDS = [
  "id",
  "identifier",
  "title",
  "team",
  "state",
  "assignee",
  "creator",
  "project",
  "cycle",
  "labels"
];
function filteredIssues(context, filter, orderBy) {
  let issues = sortByCreated(getLinearStore(context.store).issues.all());
  if (orderBy === "updatedAt") {
    issues = [...issues].sort((a, b) => a.updated_at.localeCompare(b.updated_at));
  }
  if (!filter) return issues;
  return issues.filter((issue) => issueMatchesFilter(context, issue, filter));
}
function filteredTeams(context, filter, _includeArchived, orderBy) {
  let teams = sortByCreated(getLinearStore(context.store).teams.all());
  if (isRecord2(orderBy)) {
    const field = typeof orderBy.field === "string" ? orderBy.field : Object.keys(orderBy)[0];
    const direction = typeof orderBy.direction === "string" ? orderBy.direction : field && typeof orderBy[field] === "string" ? orderBy[field] : void 0;
    const multiplier = direction?.toLowerCase().startsWith("desc") ? -1 : 1;
    if (field === "key" || field === "name" || field === "createdAt" || field === "updatedAt") {
      teams = [...teams].sort((a, b) => teamOrderValue(a, field).localeCompare(teamOrderValue(b, field)) * multiplier);
    }
  }
  if (!isRecord2(filter)) return teams;
  return teams.filter((team) => teamMatchesFilter(team, filter));
}
function teamOrderValue(team, field) {
  if (field === "key") return team.key;
  if (field === "name") return team.name;
  if (field === "updatedAt") return team.updated_at;
  return team.created_at;
}
function teamMatchesFilter(team, filter) {
  const checks = [
    aliasComparatorMatches([team.linear_id, team.key, team.name], filter.id),
    comparatorMatches(team.key, filter.key),
    comparatorMatches(team.name, filter.name),
    comparatorMatches(team.name, filter.displayName),
    typeof filter.private !== "boolean" || team.private === filter.private
  ];
  const orFilters = Array.isArray(filter.or) ? filter.or.filter(isRecord2) : [];
  const hasOwnPredicate = ["id", "key", "name", "displayName", "private"].some((field) => filter[field] != null);
  const ownMatch = hasOwnPredicate ? checks.every(Boolean) : orFilters.length === 0;
  return ownMatch || orFilters.some((orFilter) => teamMatchesFilter(team, orFilter));
}
function issueMatchesFilter(context, issue, filter) {
  const ls = getLinearStore(context.store);
  const team = ls.teams.findOneBy("linear_id", issue.team_id);
  const state = ls.workflowStates.findOneBy("linear_id", issue.state_id);
  const assignee = issue.assignee_id ? ls.users.findOneBy("linear_id", issue.assignee_id) : void 0;
  const creator = issue.creator_id ? ls.users.findOneBy("linear_id", issue.creator_id) : void 0;
  const project = issue.project_id ? ls.projects.findOneBy("linear_id", issue.project_id) : void 0;
  const cycle = issue.cycle_id ? ls.cycles.findOneBy("linear_id", issue.cycle_id) : void 0;
  const labels = issue.label_ids.map((labelId) => ls.issueLabels.findOneBy("linear_id", labelId)).filter((label) => Boolean(label));
  const checks = [
    comparatorMatches(issue.linear_id, filter.id),
    comparatorMatches(issue.identifier, filter.identifier),
    comparatorMatches(issue.title, filter.title),
    aliasComparatorMatches([team?.linear_id, team?.key, team?.name], filter.team),
    aliasComparatorMatches([state?.linear_id, state?.name, state?.type], filter.state),
    aliasComparatorMatches([assignee?.linear_id, assignee?.email, assignee?.name], filter.assignee),
    aliasComparatorMatches([creator?.linear_id, creator?.email, creator?.name], filter.creator),
    aliasComparatorMatches([project?.linear_id, project?.name], filter.project),
    aliasComparatorMatches([cycle?.linear_id, cycle?.name], filter.cycle),
    aliasComparatorMatches(
      labels.flatMap((label) => [label.linear_id, label.name]),
      filter.labels
    )
  ];
  const orFilters = Array.isArray(filter.or) ? filter.or.filter(isRecord2) : [];
  const ownMatch = issueFilterHasOwnPredicates(filter) ? checks.every(Boolean) : orFilters.length === 0;
  return ownMatch || orFilters.some((orFilter) => issueMatchesFilter(context, issue, orFilter));
}
function issueFilterHasOwnPredicates(filter) {
  return ISSUE_FILTER_FIELDS.some((field) => filter[field] != null);
}
function filterUsers(context, users, filter) {
  if (!filter) return sortByCreated(users);
  return sortByCreated(users).filter(
    (user) => comparatorMatches(user.linear_id, filter.id) && comparatorMatches(user.email, filter.email) && comparatorMatches(user.name, filter.name) && (typeof filter.active !== "boolean" || user.active === filter.active) && (typeof filter.admin !== "boolean" || user.admin === filter.admin)
  );
}
function comparatorMatches(value, input) {
  if (!input || !isRecord2(input)) return true;
  if ("null" in input && typeof input.null === "boolean") return input.null ? value == null : value != null;
  if (value == null) return false;
  const val = String(value);
  if (typeof input.eq === "string" && val !== input.eq) return false;
  if (typeof input.neq === "string" && val === input.neq) return false;
  if (Array.isArray(input.in) && !input.in.includes(val)) return false;
  if (Array.isArray(input.nin) && input.nin.includes(val)) return false;
  if (typeof input.contains === "string" && !val.includes(input.contains)) return false;
  if (typeof input.startsWith === "string" && !val.startsWith(input.startsWith)) return false;
  if (typeof input.endsWith === "string" && !val.endsWith(input.endsWith)) return false;
  if (typeof input.eqIgnoreCase === "string" && val.toLowerCase() !== input.eqIgnoreCase.toLowerCase()) return false;
  if (typeof input.neqIgnoreCase === "string" && val.toLowerCase() === input.neqIgnoreCase.toLowerCase()) return false;
  return true;
}
function aliasComparatorMatches(values, input) {
  if (!input || !isRecord2(input)) return true;
  const candidates = values.filter((value) => value != null);
  if ("null" in input && typeof input.null === "boolean") {
    return input.null ? candidates.length === 0 : candidates.length > 0;
  }
  if (candidates.length === 0) return false;
  const neq = typeof input.neq === "string" ? input.neq : void 0;
  const nin = Array.isArray(input.nin) ? input.nin : void 0;
  const neqIgnoreCase = typeof input.neqIgnoreCase === "string" ? input.neqIgnoreCase : void 0;
  if (neq !== void 0 && candidates.some((value) => value === neq)) return false;
  if (nin && candidates.some((value) => nin.includes(value))) return false;
  if (neqIgnoreCase !== void 0 && candidates.some((value) => value.toLowerCase() === neqIgnoreCase.toLowerCase())) {
    return false;
  }
  if (!hasPositiveComparator(input)) return true;
  return candidates.some((value) => positiveComparatorMatches(value, input));
}
function hasPositiveComparator(input) {
  return typeof input.eq === "string" || Array.isArray(input.in) || typeof input.contains === "string" || typeof input.startsWith === "string" || typeof input.endsWith === "string" || typeof input.eqIgnoreCase === "string";
}
function positiveComparatorMatches(value, input) {
  if (typeof input.eq === "string" && value !== input.eq) return false;
  if (Array.isArray(input.in) && !input.in.includes(value)) return false;
  if (typeof input.contains === "string" && !value.includes(input.contains)) return false;
  if (typeof input.startsWith === "string" && !value.startsWith(input.startsWith)) return false;
  if (typeof input.endsWith === "string" && !value.endsWith(input.endsWith)) return false;
  if (typeof input.eqIgnoreCase === "string" && value.toLowerCase() !== input.eqIgnoreCase.toLowerCase()) return false;
  return true;
}
function sortByCreated(items) {
  return [...items].sort((a, b) => a.created_at.localeCompare(b.created_at));
}
function sortByOrder(items, orderBy) {
  const field = orderBy === "updatedAt" ? "updated_at" : "created_at";
  return [...items].sort((a, b) => a[field].localeCompare(b[field]));
}
function sortByPosition(items) {
  return [...items].sort((a, b) => a.position - b.position || a.created_at.localeCompare(b.created_at));
}
function requireCurrentUser(context) {
  const user = currentUser(context.store, context.c);
  if (!user) throw new Error("Linear user not found");
  return user;
}
function requireUser(store, id) {
  const user = resolveUser(store, id);
  if (!user) throw new Error(`User not found: ${id}`);
  return user;
}
function requireTeam(store, id) {
  const team = resolveTeam(store, requiredString(id, "teamId"));
  if (!team) throw new Error(`Team not found: ${String(id)}`);
  return team;
}
function requireState(store, id) {
  const state = resolveState(store, id);
  if (!state) throw new Error(`Workflow state not found: ${id}`);
  return state;
}
function requireIssue(store, id) {
  const issue = resolveIssue(store, requiredString(id, "id"));
  if (!issue) throw new Error(`Issue not found: ${String(id)}`);
  return issue;
}
function requireComment(store, id) {
  const ref = requiredString(id, "id");
  const comment = getLinearStore(store).comments.findOneBy("linear_id", ref);
  if (!comment) throw new Error(`Comment not found: ${ref}`);
  return comment;
}
function requireLabel(store, id) {
  const label = resolveLabel(store, requiredString(id, "id"));
  if (!label) throw new Error(`Issue label not found: ${String(id)}`);
  return label;
}
function requireTeamLabel(store, id, teamId) {
  const ref = requiredString(id, "labelId");
  const label = resolveLabel(store, ref, teamId);
  if (!label) throw new Error(`Issue label not found for team: ${ref}`);
  return label;
}
function requireProject(store, id) {
  const project = resolveProject(store, id);
  if (!project) throw new Error(`Project not found: ${id}`);
  return project;
}
function requireCycle(store, id) {
  const cycle = resolveCycle(store, id);
  if (!cycle) throw new Error(`Cycle not found: ${id}`);
  return cycle;
}
function requireWebhook(store, id) {
  const webhook = getLinearStore(store).webhooks.findOneBy("linear_id", id);
  if (!webhook) throw new Error(`Webhook not found: ${id}`);
  return webhook;
}
function requireAgentSession(store, id, field = "id") {
  const ref = requiredString(id, field);
  const session = getLinearStore(store).agentSessions.findOneBy("linear_id", ref);
  if (!session) throw new Error(`Agent session not found: ${ref}`);
  return session;
}
function resolveNullableUserId(store, value, field) {
  const ref = stringInput(value);
  if (!ref) return null;
  const user = resolveUser(store, ref);
  if (!user) throw new Error(`User not found for ${field}: ${ref}`);
  return user.linear_id;
}
function resolveNullableProjectId(store, value, teamId) {
  const ref = stringInput(value);
  if (!ref) return null;
  const project = resolveProject(store, ref);
  if (!project || project.team_id !== null && project.team_id !== teamId) {
    throw new Error(`Project not found for team: ${ref}`);
  }
  return project.linear_id;
}
function resolveNullableCycleId(store, value, teamId) {
  const ref = stringInput(value);
  if (!ref) return null;
  const cycle = resolveCycle(store, ref, teamId);
  if (!cycle) throw new Error(`Cycle not found for team: ${ref}`);
  return cycle.linear_id;
}
function resolveIssueLabelIds(store, value, teamId) {
  return arrayInput(value).map((labelId) => {
    const label = resolveLabel(store, labelId, teamId);
    if (!label) throw new Error(`Issue label not found for team: ${labelId}`);
    return label.linear_id;
  });
}
function sessionAgentUser(context, actor, agentUserId) {
  if (actor.app) return actor;
  const ref = stringInput(agentUserId);
  if (ref) return requireUser(context.store, ref);
  return getLinearStore(context.store).users.all().find((user) => user.app) ?? actor;
}
function requireSessionOwner(actor, session) {
  if (actor.app && session.agent_user_id !== actor.linear_id) {
    throw new Error(`Agent session ${session.linear_id} belongs to another agent`);
  }
}
function linkInput(input) {
  if (input.externalLink !== void 0 || input.externalUrl === void 0) return input;
  return { ...input, externalLink: nullableString(input.externalUrl) };
}
async function createAgentSessionForIssue(context, issue, agentUser, actor, input = {}) {
  const existing = getLinearStore(context.store).agentSessions.findBy("issue_id", issue.linear_id).find(
    (session) => session.agent_user_id === agentUser.linear_id && !session.comment_id && session.status !== "complete"
  );
  if (existing) return existing;
  return createAgentSession(context, issue, null, agentUser, actor, input);
}
async function createAgentSessionForComment(context, comment, agentUser, actor, input = {}) {
  const issue = requireIssue(context.store, comment.issue_id);
  return createAgentSession(context, issue, comment, agentUser, actor, input);
}
async function createAgentSession(context, issue, comment, agentUser, actor, input) {
  const links = applyExternalLinks({ external_link: null, external_links: [] }, linkInput(input), agentUser.name);
  const session = getLinearStore(context.store).agentSessions.insert({
    linear_id: linearId(),
    slug_id: randomBytes2(6).toString("hex"),
    issue_id: issue.linear_id,
    comment_id: comment?.linear_id ?? null,
    agent_user_id: agentUser.linear_id,
    creator_id: actor.app ? null : actor.linear_id,
    status: "pending",
    plan: input.plan === void 0 || input.plan === null ? null : parsePlan(input.plan, (/* @__PURE__ */ new Date()).toISOString()),
    summary: null,
    ...links,
    started_at: null,
    ended_at: null,
    dismissed_at: null,
    dismissed_by_id: null,
    archived_at: null
  });
  await dispatchAgentSessionEvent(context, session, "created", {
    promptContext: agentSessionPromptContext(context.store, session)
  });
  return session;
}
async function dispatchAgentSessionEvent(context, session, action, fields) {
  const issue = session.issue_id ? getLinearStore(context.store).issues.findOneBy("linear_id", session.issue_id) : null;
  await dispatchLinearWebhook(context.store, {
    type: "AgentSessionEvent",
    action,
    teamId: issue?.team_id ?? null,
    fields: {
      agentSession: agentSessionWebhookPayload(context.store, session),
      ...fields,
      appUserId: session.agent_user_id,
      oauthClientId: oauthClientIdForAgent(context.store, session.agent_user_id)
    }
  });
}
function issueWebhookPayload(context, issue) {
  const state = getLinearStore(context.store).workflowStates.findOneBy("linear_id", issue.state_id);
  return {
    id: issue.linear_id,
    identifier: issue.identifier,
    title: issue.title,
    description: issue.description,
    priority: issue.priority,
    teamId: issue.team_id,
    stateId: issue.state_id,
    state: state ? { id: state.linear_id, name: state.name, type: state.type, color: workflowStateColor(state) } : null,
    assigneeId: issue.assignee_id,
    delegateId: issue.delegate_id,
    projectId: issue.project_id,
    cycleId: issue.cycle_id,
    dueDate: issue.due_date,
    startedAt: issue.started_at,
    completedAt: issue.completed_at,
    canceledAt: issue.canceled_at,
    url: issue.url,
    createdAt: issue.created_at,
    updatedAt: issue.updated_at,
    archivedAt: issue.archived_at,
    labelIds: issue.label_ids,
    labels: issue.label_ids.map((labelId) => getLinearStore(context.store).issueLabels.findOneBy("linear_id", labelId)).filter(Boolean).map((label) => ({ id: label.linear_id, name: label.name }))
  };
}
function commentWebhookPayload(context, comment) {
  return {
    id: comment.linear_id,
    body: comment.body,
    issueId: comment.issue_id,
    userId: comment.user_id,
    createdAt: comment.created_at,
    updatedAt: comment.updated_at
  };
}
function labelWebhookPayload(_context, label) {
  return {
    id: label.linear_id,
    name: label.name,
    color: label.color,
    description: label.description,
    teamId: label.team_id,
    createdAt: label.created_at,
    updatedAt: label.updated_at
  };
}
function mentionsAppUser(context, body) {
  return getLinearStore(context.store).users.all().some((user) => user.app && body.includes(user.display_name));
}
function normalizePriority(value) {
  if (typeof value !== "number") return 0;
  if (value <= 0) return 0;
  if (value >= 4) return 4;
  return value;
}
function priorityLabelFor(priority) {
  return PRIORITY_LABELS[Math.round(priority)] ?? PRIORITY_LABELS[0];
}
function requiredString(value, field) {
  if (typeof value === "string" && value.trim()) return value;
  throw new Error(`${field} is required`);
}
function nullableString(value) {
  return typeof value === "string" && value.length > 0 ? value : null;
}
function stringInput(value) {
  return typeof value === "string" && value.length > 0 ? value : void 0;
}
function arrayInput(value, fallback = []) {
  return Array.isArray(value) ? value.filter((item) => typeof item === "string" && item.length > 0) : fallback;
}
function isRecord2(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function bodyStr(v) {
  if (typeof v === "string") return v;
  if (Array.isArray(v) && typeof v[0] === "string") return v[0];
  return "";
}
function parseVariables(value) {
  if (isRecord2(value)) return value;
  if (typeof value !== "string" || !value.trim()) return void 0;
  try {
    const parsed = JSON.parse(value);
    return isRecord2(parsed) ? parsed : void 0;
  } catch {
    return void 0;
  }
}
function initials(value) {
  const parts = value.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return parts.slice(0, 2).map((part) => part[0]?.toUpperCase() ?? "").join("");
}
var MAX_MESSAGE_BYTES = 32 * 1024 * 1024;
function createErrorHandler(documentationUrl) {
  return async (c, next) => {
    if (documentationUrl) {
      c.set("docsUrl", documentationUrl);
    }
    await next();
  };
}
var errorHandler = createErrorHandler();
var isDebug = typeof process !== "undefined" && (process.env.DEBUG === "1" || process.env.DEBUG === "true" || process.env.EMULATE_DEBUG === "1");
var __dirname = dirname(fileURLToPath(import.meta.url));
var FONTS = {
  "geist-sans.woff2": readFileSync(join(__dirname, "fonts", "geist-sans.woff2")),
  "GeistPixel-Square.woff2": readFileSync(join(__dirname, "fonts", "GeistPixel-Square.woff2"))
};
var FAVICON = readFileSync(join(__dirname, "fonts", "favicon.ico"));
function escapeHtml(s) {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
function escapeAttr(s) {
  return escapeHtml(s).replace(/'/g, "&#39;");
}
var CSS = `
.inspector-json{white-space:pre-wrap;overflow-wrap:anywhere;font-size:.8125rem;line-height:1.6;max-height:70vh;overflow:auto}
.inspector-detail{padding:14px 0;border-bottom:1px solid #0a3300}
.inspector-detail summary{cursor:pointer;overflow-wrap:anywhere}
.inspector-action{display:inline-block;margin-top:12px;padding:8px 12px;border:1px solid #0a3300;border-radius:6px;background:#001a00;color:#33ff00;font:inherit;font-size:.8125rem;cursor:pointer}
.inspector-action:hover{background:#0a3300}
.inspector-scroll{overflow-x:auto}
@font-face{
  font-family:'Geist';font-style:normal;font-weight:100 900;font-display:swap;
  src:url('/_emulate/fonts/geist-sans.woff2') format('woff2');
}
@font-face{
  font-family:'Geist Pixel';font-style:normal;font-weight:400;font-display:swap;
  src:url('/_emulate/fonts/GeistPixel-Square.woff2') format('woff2');
}
*{box-sizing:border-box;margin:0;padding:0}
body{
  font-family:'Geist',-apple-system,BlinkMacSystemFont,sans-serif;
  background:#000;color:#33ff00;min-height:100vh;
  -webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;
}
.emu-bar{
  border-bottom:1px solid #0a3300;padding:10px 20px;
  display:flex;align-items:center;gap:10px;font-size:.8125rem;color:#1a8c00;
}
.emu-bar-title{font-weight:600;color:#33ff00;font-family:'Geist Pixel',monospace;}
.emu-bar-links{margin-left:auto;display:flex;gap:16px;}
.emu-bar-links a{
  color:#1a8c00;font-size:.75rem;text-decoration:none;transition:color .15s;
}
.emu-bar-links a:hover{color:#33ff00;}
.emu-bar-links a .full{display:inline;}
.emu-bar-links a .short{display:none;}
@media(max-width:600px){
  .emu-bar-links a .full{display:none;}
  .emu-bar-links a .short{display:inline;}
}

.content{
  display:flex;align-items:center;justify-content:center;
  min-height:calc(100vh - 42px);padding:24px 16px;
}
.content-inner{width:100%;max-width:420px;}
.card-title{
  font-family:'Geist Pixel',monospace;
  font-size:1.125rem;font-weight:600;margin-bottom:4px;color:#33ff00;
}
.card-subtitle{color:#1a8c00;font-size:.8125rem;margin-bottom:18px;line-height:1.45;}
.powered-by{
  position:fixed;bottom:0;left:0;right:0;
  text-align:center;padding:12px;font-size:.6875rem;color:#0a3300;
  font-family:'Geist Pixel',monospace;
}
.powered-by a{color:#1a8c00;text-decoration:none;transition:color .15s;}
.powered-by a:hover{color:#33ff00;}

.error-title{
  font-family:'Geist Pixel',monospace;
  color:#ff4444;font-size:1.125rem;font-weight:600;margin-bottom:8px;
}
.error-msg{color:#1a8c00;font-size:.875rem;line-height:1.5;}
.error-card{text-align:center;}

.user-form{margin-bottom:8px;}
.user-form:last-of-type{margin-bottom:0;}
.user-btn{
  width:100%;display:flex;align-items:center;gap:12px;
  padding:10px 12px;border:1px solid #0a3300;border-radius:8px;
  background:#000;color:inherit;cursor:pointer;text-align:left;
  font:inherit;transition:border-color .15s;
}
.user-btn:hover{border-color:#33ff00;}
.avatar{
  width:36px;height:36px;border-radius:50%;
  background:#0a3300;color:#33ff00;font-weight:600;font-size:.875rem;
  display:flex;align-items:center;justify-content:center;flex-shrink:0;
  font-family:'Geist Pixel',monospace;
}
.user-text{min-width:0;}
.user-login{font-weight:600;font-size:.875rem;display:block;color:#33ff00;}
.user-meta{color:#1a8c00;font-size:.75rem;margin-top:1px;}
.user-email{font-size:.6875rem;color:#116600;word-break:break-all;margin-top:1px;}

.settings-layout{
  max-width:920px;margin:0 auto;padding:28px 20px;
  display:flex;gap:28px;
}
.settings-sidebar{width:200px;flex-shrink:0;}
.settings-sidebar a{
  display:block;padding:6px 10px;border-radius:6px;color:#1a8c00;
  text-decoration:none;font-size:.8125rem;transition:color .15s;
}
.settings-sidebar a:hover{color:#33ff00;}
.settings-sidebar a.active{color:#33ff00;font-weight:600;}
.settings-main{flex:1;min-width:0;}

.s-card{
  padding:18px 0;margin-bottom:14px;border-bottom:1px solid #0a3300;
}
.s-card:last-child{border-bottom:none;}
.s-card-header{display:flex;align-items:center;gap:14px;margin-bottom:14px;}
.s-icon{
  width:42px;height:42px;border-radius:8px;
  background:#0a3300;display:flex;align-items:center;justify-content:center;
  font-size:1.125rem;font-weight:700;color:#116600;flex-shrink:0;
  font-family:'Geist Pixel',monospace;
}
.s-title{
  font-family:'Geist Pixel',monospace;
  font-size:1.25rem;font-weight:600;color:#33ff00;
}
.s-subtitle{font-size:.75rem;color:#1a8c00;margin-top:2px;}
.section-heading{
  font-size:.9375rem;font-weight:600;margin-bottom:10px;color:#33ff00;
  display:flex;align-items:center;justify-content:space-between;
}
.perm-list{list-style:none;}
.perm-list li{padding:5px 0;font-size:.8125rem;display:flex;align-items:center;gap:6px;color:#1a8c00;}
.check{color:#33ff00;}
.org-row{
  display:flex;align-items:center;gap:8px;padding:7px 0;
  border-bottom:1px solid #0a3300;font-size:.8125rem;
}
.org-row:last-child{border-bottom:none;}
.org-icon{
  width:22px;height:22px;border-radius:4px;background:#0a3300;
  display:flex;align-items:center;justify-content:center;
  font-size:.625rem;font-weight:700;color:#116600;flex-shrink:0;
  font-family:'Geist Pixel',monospace;
}
.org-name{font-weight:600;color:#33ff00;}
.badge{font-size:.6875rem;padding:1px 7px;border-radius:999px;font-weight:500;}
.badge-granted{background:#0a3300;color:#33ff00;}
.badge-denied{background:#1a0a0a;color:#ff4444;}
.badge-requested{background:#0a3300;color:#1a8c00;}
.btn-revoke{
  display:inline-block;padding:5px 14px;border-radius:6px;
  border:1px solid #0a3300;background:transparent;color:#ff4444;
  font-size:.75rem;font-weight:600;cursor:pointer;transition:border-color .15s;
}
.btn-revoke:hover{border-color:#ff4444;}
.info-text{color:#1a8c00;font-size:.75rem;line-height:1.5;margin-top:10px;}
.app-link{
  display:flex;align-items:center;gap:12px;padding:12px;
  border:1px solid #0a3300;border-radius:8px;background:#000;
  text-decoration:none;color:inherit;margin-bottom:8px;transition:border-color .15s;
}
.app-link:hover{border-color:#33ff00;}
.app-link-name{font-weight:600;font-size:.875rem;color:#33ff00;}
.app-link-scopes{font-size:.6875rem;color:#1a8c00;margin-top:1px;}
.empty{color:#1a8c00;text-align:center;padding:28px 0;font-size:.875rem;}

.inspector-layout{max-width:960px;margin:0 auto;padding:28px 20px;}
.inspector-tabs{display:flex;gap:4px;margin-bottom:20px;}
.inspector-tabs a{
  padding:7px 16px;border-radius:6px;text-decoration:none;
  font-size:.8125rem;color:#1a8c00;border:1px solid transparent;
  transition:color .15s,border-color .15s;
}
.inspector-tabs a:hover{color:#33ff00;}
.inspector-tabs a.active{color:#33ff00;font-weight:600;border-color:#0a3300;background:#0a3300;}
.inspector-section{margin-bottom:24px;}
.inspector-section h2{
  font-family:'Geist Pixel',monospace;
  font-size:1rem;font-weight:600;color:#33ff00;margin-bottom:10px;
}
.inspector-section h3{
  font-family:'Geist Pixel',monospace;
  font-size:.875rem;font-weight:600;color:#1a8c00;margin:16px 0 8px;
}
.inspector-table{width:100%;border-collapse:collapse;margin-bottom:12px;}
.inspector-table th,.inspector-table td{
  text-align:left;padding:8px 12px;border-bottom:1px solid #0a3300;
  font-size:.8125rem;
}
.inspector-table th{color:#1a8c00;font-weight:600;font-size:.75rem;text-transform:uppercase;letter-spacing:.04em;}
.inspector-table td{color:#33ff00;}
.inspector-table tbody tr{transition:background .1s;}
.inspector-table tbody tr:hover{background:#0a3300;}
.inspector-empty{color:#1a8c00;text-align:center;padding:20px 0;font-size:.8125rem;}

.checkout-layout{
  display:flex;min-height:calc(100vh - 42px);
}
.checkout-summary{
  flex:1;background:#020;padding:48px 40px 48px 10%;
  display:flex;flex-direction:column;justify-content:center;
  border-right:1px solid #0a3300;
}
.checkout-form-side{
  flex:1;background:#000;padding:48px 10% 48px 40px;
  display:flex;flex-direction:column;justify-content:center;
}
.checkout-merchant{
  display:flex;align-items:center;gap:10px;margin-bottom:6px;
}
.checkout-merchant-name{
  font-family:'Geist Pixel',monospace;
  font-size:.9375rem;font-weight:600;color:#33ff00;
}
.checkout-test-badge{
  font-size:.625rem;font-weight:700;letter-spacing:.04em;text-transform:uppercase;
  background:#0a3300;color:#1a8c00;padding:2px 8px;border-radius:4px;
}
.checkout-total{
  font-family:'Geist Pixel',monospace;
  font-size:2rem;font-weight:700;color:#33ff00;margin:8px 0 28px;
}
.checkout-line-item{
  display:flex;align-items:center;gap:14px;padding:14px 0;
  border-bottom:1px solid #0a3300;
}
.checkout-line-item:first-child{border-top:1px solid #0a3300;}
.checkout-item-icon{
  width:42px;height:42px;border-radius:6px;background:#0a3300;
  display:flex;align-items:center;justify-content:center;flex-shrink:0;
  font-family:'Geist Pixel',monospace;font-size:.875rem;font-weight:700;color:#116600;
}
.checkout-item-details{flex:1;min-width:0;}
.checkout-item-name{font-size:.875rem;font-weight:600;color:#33ff00;}
.checkout-item-qty{font-size:.75rem;color:#1a8c00;margin-top:2px;}
.checkout-item-price{
  font-size:.875rem;font-weight:600;color:#33ff00;text-align:right;white-space:nowrap;
}
.checkout-item-unit{font-size:.6875rem;color:#1a8c00;text-align:right;margin-top:2px;}
.checkout-totals{margin-top:20px;}
.checkout-totals-row{
  display:flex;justify-content:space-between;padding:6px 0;
  font-size:.8125rem;color:#1a8c00;
}
.checkout-totals-row.total{
  border-top:1px solid #0a3300;margin-top:8px;padding-top:14px;
  font-size:.9375rem;font-weight:600;color:#33ff00;
}
.checkout-form-section{margin-bottom:24px;}
.checkout-form-label{
  font-size:.8125rem;font-weight:600;color:#33ff00;margin-bottom:8px;display:block;
}
.checkout-input{
  width:100%;padding:10px 12px;border:1px solid #0a3300;border-radius:6px;
  background:#020;color:#33ff00;font:inherit;font-size:.875rem;
  transition:border-color .15s;outline:none;
}
.checkout-input:focus{border-color:#33ff00;}
.checkout-input::placeholder{color:#116600;}
.checkout-card-box{
  border:1px solid #0a3300;border-radius:6px;padding:14px;
  background:#020;
}
.checkout-card-row{
  display:flex;gap:12px;margin-top:10px;
}
.checkout-card-row .checkout-input{flex:1;}
.checkout-sim-note{
  font-size:.6875rem;color:#1a8c00;margin-top:10px;text-align:center;
  font-style:italic;
}
.checkout-pay-btn{
  width:100%;padding:14px;border:none;border-radius:8px;
  background:#33ff00;color:#000;font:inherit;font-size:.9375rem;font-weight:700;
  cursor:pointer;transition:background .15s;
  font-family:'Geist Pixel',monospace;
}
.checkout-pay-btn:hover{background:#44ff22;}
.checkout-cancel{
  text-align:center;margin-top:14px;
}
.checkout-cancel a{
  color:#1a8c00;text-decoration:none;font-size:.8125rem;
  transition:color .15s;
}
.checkout-cancel a:hover{color:#33ff00;}
@media(max-width:768px){
  .checkout-layout{flex-direction:column;}
  .checkout-summary{padding:32px 20px;border-right:none;border-bottom:1px solid #0a3300;}
  .checkout-form-side{padding:32px 20px;}
}
`;
var POWERED_BY = `<div class="powered-by">Powered by <a href="https://emulate.dev" target="_blank" rel="noopener">emulate</a></div>`;
function emuBar(service) {
  const title = service ? `${escapeHtml(service)} Emulator` : "Emulator";
  return `<div class="emu-bar">
  <span class="emu-bar-title">${title}</span>
  <nav class="emu-bar-links">
    <a href="https://github.com/vercel-labs/emulate/issues" target="_blank" rel="noopener"><span class="full">Report Issue</span><span class="short">Report</span></a>
    <a href="https://github.com/vercel-labs/emulate" target="_blank" rel="noopener"><span class="full">Source Code</span><span class="short">Source</span></a>
    <a href="https://emulate.dev" target="_blank" rel="noopener"><span class="full">Learn More</span><span class="short">Learn</span></a>
  </nav>
</div>`;
}
function head(title) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width,initial-scale=1"/>
<link rel="icon" href="/_emulate/favicon.ico"/>
<title>${escapeHtml(title)} | emulate</title>
<style>${CSS}</style>
</head>`;
}
function renderCardPage(title, subtitle, body, service) {
  return `${head(title)}
<body>
${emuBar(service)}
<div class="content">
  <div class="content-inner">
    <div class="card-title">${escapeHtml(title)}</div>
    <div class="card-subtitle">${subtitle}</div>
    ${body}
  </div>
</div>
${POWERED_BY}
</body></html>`;
}
function renderErrorPage(title, message, service) {
  return `${head(title)}
<body>
${emuBar(service)}
<div class="content">
  <div class="content-inner error-card">
    <div class="error-title">${escapeHtml(title)}</div>
    <div class="error-msg">${escapeHtml(message)}</div>
  </div>
</div>
${POWERED_BY}
</body></html>`;
}
function renderInspectorPage(title, tabs, activeTab, body, service) {
  const tabLinks = tabs.map(
    (t) => `<a href="${escapeAttr(t.href)}" class="${t.id === activeTab ? "active" : ""}">${escapeHtml(t.label)}</a>`
  ).join("");
  return `${head(title)}
<body>
${emuBar(service)}
<div class="inspector-layout">
  <nav class="inspector-tabs">${tabLinks}</nav>
  ${body}
</div>
${POWERED_BY}
</body></html>`;
}
function renderUserButton(opts) {
  const hiddens = Object.entries(opts.hiddenFields).map(([k, v]) => `<input type="hidden" name="${escapeAttr(k)}" value="${escapeAttr(v)}"/>`).join("");
  const nameLine = opts.name ? `<div class="user-meta">${escapeHtml(opts.name)}</div>` : "";
  const emailLine = opts.email ? `<div class="user-email">${escapeHtml(opts.email)}</div>` : "";
  return `<form class="user-form" method="post" action="${escapeAttr(opts.formAction)}">
${hiddens}
<button type="submit" class="user-btn">
  <span class="avatar">${escapeHtml(opts.letter)}</span>
  <span class="user-text">
    <span class="user-login">${escapeHtml(opts.login)}</span>
    ${nameLine}${emailLine}
  </span>
</button>
</form>`;
}
function normalizeUri(uri) {
  try {
    const u = new URL(uri);
    return `${u.origin}${u.pathname.replace(/\/+$/, "")}`;
  } catch {
    return uri.replace(/\/+$/, "").split("?")[0];
  }
}
function matchesRedirectUri(incoming, registered) {
  const normalized = normalizeUri(incoming);
  return registered.some((r) => normalizeUri(r) === normalized);
}
function constantTimeSecretEqual(a, b) {
  const bufA = Buffer.from(a, "utf-8");
  const bufB = Buffer.from(b, "utf-8");
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}
function bodyStr2(v) {
  if (typeof v === "string") return v;
  if (Array.isArray(v) && typeof v[0] === "string") return v[0];
  return "";
}
var SERVICE_LABEL = "Linear";
var CODE_TTL_MS = 10 * 60 * 1e3;
var ACCESS_TOKEN_TTL_SECONDS = 3600;
function pendingCodes(store) {
  let map = store.getData("linear.oauth.pending_codes");
  if (!map) {
    map = /* @__PURE__ */ new Map();
    store.setData("linear.oauth.pending_codes", map);
  }
  return map;
}
function oauthRoutes({ app, store, tokenMap }) {
  const ls = () => getLinearStore(store);
  app.get("/oauth/authorize", (c) => {
    const clientId = c.req.query("client_id") ?? "";
    const redirectUri = c.req.query("redirect_uri") ?? "";
    const responseType = c.req.query("response_type") ?? "code";
    const state = c.req.query("state") ?? "";
    const scope = c.req.query("scope") ?? "read";
    const requestedActor = normalizeActor(c.req.query("actor"));
    const codeChallenge = c.req.query("code_challenge") ?? "";
    const codeChallengeMethod = c.req.query("code_challenge_method") ?? "";
    if (responseType !== "code") {
      return c.html(
        renderErrorPage("Unsupported response_type", "Only response_type=code is supported.", SERVICE_LABEL),
        400
      );
    }
    if (!redirectUri) {
      return c.html(
        renderErrorPage("Missing redirect URI", "The redirect_uri parameter is required.", SERVICE_LABEL),
        400
      );
    }
    const oauthApp = resolveOAuthApp(clientId);
    if (ls().oauthApps.all().length > 0) {
      if (!oauthApp) {
        return c.html(
          renderErrorPage("Application not found", `The client_id '${clientId}' is not registered.`, SERVICE_LABEL),
          400
        );
      }
      if (!matchesRedirectUri(redirectUri, oauthApp.redirect_uris)) {
        return c.html(
          renderErrorPage("Redirect URI mismatch", "The redirect_uri is not registered for this app.", SERVICE_LABEL),
          400
        );
      }
    }
    const actor = requestedActor ?? oauthApp?.actor ?? "user";
    if (requestedActor && oauthApp && requestedActor !== oauthApp.actor) {
      return c.html(
        renderErrorPage("Invalid actor", `This app is configured for actor=${oauthApp.actor}.`, SERVICE_LABEL),
        400
      );
    }
    const requestedScopes = normalizeScopes(scope, oauthApp?.scopes ?? ["read"]);
    const invalidScopes = scopesOutsideApp(requestedScopes, oauthApp);
    if (invalidScopes.length > 0) {
      return c.html(
        renderErrorPage(
          "Invalid scope",
          `The app is not registered for scopes: ${invalidScopes.join(", ")}.`,
          SERVICE_LABEL
        ),
        400
      );
    }
    const title = actor === "app" ? "Install Linear App" : "Authorize Linear App";
    const appName = oauthApp?.name ?? "Linear App";
    const buttons = actor === "app" ? renderUserButton({
      letter: "L",
      login: appName,
      name: `Install ${appName}`,
      email: requestedScopes.join(", "),
      formAction: "/oauth/authorize/callback",
      hiddenFields: {
        user_ref: oauthApp?.app_user_id ?? "",
        actor,
        redirect_uri: redirectUri,
        scope: requestedScopes.join(" "),
        state,
        client_id: clientId,
        code_challenge: codeChallenge,
        code_challenge_method: codeChallengeMethod
      }
    }) : ls().users.all().filter((user) => !user.app && user.active).map(
      (user) => renderUserButton({
        letter: (user.display_name[0] ?? "U").toUpperCase(),
        login: user.email,
        name: user.display_name,
        email: user.email,
        formAction: "/oauth/authorize/callback",
        hiddenFields: {
          user_ref: user.linear_id,
          actor,
          redirect_uri: redirectUri,
          scope: requestedScopes.join(" "),
          state,
          client_id: clientId,
          code_challenge: codeChallenge,
          code_challenge_method: codeChallengeMethod
        }
      })
    ).join("\n");
    return c.html(
      renderCardPage(
        title,
        `Continue to <strong>${escapeHtml(appName)}</strong> with scopes <strong>${escapeHtml(requestedScopes.join(", "))}</strong>.`,
        buttons || '<p class="empty">No users in the Linear emulator store.</p>',
        SERVICE_LABEL
      )
    );
  });
  app.post("/oauth/authorize/callback", async (c) => {
    const body = await c.req.parseBody();
    const clientId = bodyStr2(body.client_id);
    const redirectUri = bodyStr2(body.redirect_uri);
    const state = bodyStr2(body.state);
    const scopes = normalizeScopes(bodyStr2(body.scope), ["read"]);
    const requestedActor = normalizeActor(bodyStr2(body.actor));
    const userRef = bodyStr2(body.user_ref);
    const codeChallenge = bodyStr2(body.code_challenge);
    const codeChallengeMethod = bodyStr2(body.code_challenge_method);
    const oauthApp = resolveOAuthApp(clientId);
    if (ls().oauthApps.all().length > 0) {
      if (!oauthApp) {
        return c.html(renderErrorPage("Application not found", "The OAuth app is not registered.", SERVICE_LABEL), 400);
      }
      if (!matchesRedirectUri(redirectUri, oauthApp.redirect_uris)) {
        return c.html(
          renderErrorPage("Redirect URI mismatch", "The redirect_uri is not registered for this app.", SERVICE_LABEL),
          400
        );
      }
    }
    const actor = requestedActor ?? oauthApp?.actor ?? "user";
    if (requestedActor && oauthApp && requestedActor !== oauthApp.actor) {
      return c.html(
        renderErrorPage("Invalid actor", `This app is configured for actor=${oauthApp.actor}.`, SERVICE_LABEL),
        400
      );
    }
    const invalidScopes = scopesOutsideApp(scopes, oauthApp);
    if (invalidScopes.length > 0) {
      return c.html(
        renderErrorPage(
          "Invalid scope",
          `The app is not registered for scopes: ${invalidScopes.join(", ")}.`,
          SERVICE_LABEL
        ),
        400
      );
    }
    const user = userRef && actor === "app" ? ls().users.findOneBy("linear_id", userRef) : ls().users.findOneBy("linear_id", userRef) ?? ls().users.all().find((u) => !u.app);
    const appUser = actor === "app" ? oauthApp?.app_user_id ? ls().users.findOneBy("linear_id", oauthApp.app_user_id) : user : user;
    if (!appUser) {
      return c.html(
        renderErrorPage("No Linear actor", "No matching user or app actor is available.", SERVICE_LABEL),
        400
      );
    }
    const code = token("lin_code");
    pendingCodes(store).set(code, {
      appId: oauthApp?.linear_id ?? null,
      clientId,
      redirectUri,
      scopes,
      userId: appUser.linear_id,
      actor,
      codeChallenge: codeChallenge || null,
      codeChallengeMethod: codeChallengeMethod || null,
      createdAt: Date.now()
    });
    const url = new URL(redirectUri);
    url.searchParams.set("code", code);
    if (state) url.searchParams.set("state", state);
    return c.redirect(url.toString());
  });
  app.post("/oauth/token", async (c) => {
    const body = await c.req.parseBody();
    const grantType = bodyStr2(body.grant_type);
    const clientAuth = clientCredentials(c.req.header("Authorization"), body);
    const oauthApp = resolveOAuthApp(clientAuth.clientId);
    if (ls().oauthApps.all().length > 0) {
      if (!oauthApp) return oauthError("invalid_client", "The OAuth app is not registered.");
      if (!constantTimeSecretEqual(clientAuth.clientSecret, oauthApp.client_secret)) {
        return oauthError("invalid_client", "Invalid client credentials.");
      }
    }
    if (grantType === "authorization_code") {
      const code = bodyStr2(body.code);
      const pending = pendingCodes(store).get(code);
      if (!pending) return oauthError("invalid_grant", "Authorization code is invalid.");
      if (Date.now() - pending.createdAt > CODE_TTL_MS) {
        pendingCodes(store).delete(code);
        return oauthError("invalid_grant", "Authorization code has expired.");
      }
      if (pending.redirectUri !== bodyStr2(body.redirect_uri)) {
        return oauthError("invalid_grant", "redirect_uri does not match the authorization request.");
      }
      if (pending.clientId !== clientAuth.clientId) {
        return oauthError("invalid_grant", "client_id does not match the authorization request.");
      }
      const invalidScopes = scopesOutsideApp(pending.scopes, oauthApp);
      if (invalidScopes.length > 0) {
        return oauthError("invalid_scope", `The app is not registered for scopes: ${invalidScopes.join(", ")}.`);
      }
      if (!verifyPkce(pending, bodyStr2(body.code_verifier))) {
        return oauthError("invalid_grant", "PKCE verification failed.");
      }
      pendingCodes(store).delete(code);
      return c.json(issueTokens(pending.userId, pending.appId, pending.actor, pending.scopes));
    }
    if (grantType === "refresh_token") {
      const refreshToken = bodyStr2(body.refresh_token);
      const existing = ls().tokens.findOneBy("token", refreshToken);
      if (!existing || existing.type !== "oauth_refresh" || existing.revoked) {
        return oauthError("invalid_grant", "Refresh token is invalid.");
      }
      if (existing.app_id !== (oauthApp?.linear_id ?? null)) {
        return oauthError("invalid_grant", "Refresh token was not issued to this OAuth app.");
      }
      ls().tokens.update(existing.id, { revoked: true });
      return c.json(issueTokens(existing.user_id, existing.app_id, existing.actor_type, existing.scopes));
    }
    if (grantType === "client_credentials") {
      if (oauthApp && oauthApp.actor !== "app") {
        return oauthError("unauthorized_client", "The OAuth app is not configured for app actor tokens.");
      }
      const scopes = normalizeScopes(bodyStr2(body.scope), oauthApp?.scopes ?? ["read"]);
      const invalidScopes = scopesOutsideApp(scopes, oauthApp);
      if (invalidScopes.length > 0) {
        return oauthError("invalid_scope", `The app is not registered for scopes: ${invalidScopes.join(", ")}.`);
      }
      const appUserId = oauthApp?.app_user_id ?? ls().users.all().find((user) => user.app)?.linear_id ?? null;
      return c.json(issueTokens(appUserId, oauthApp?.linear_id ?? null, "app", scopes, false));
    }
    return oauthError(
      "unsupported_grant_type",
      "Only authorization_code, refresh_token, and client_credentials are supported."
    );
  });
  app.post("/oauth/revoke", async (c) => {
    const body = await c.req.parseBody();
    const value = bodyStr2(body.token) || bodyStr2(body.access_token) || bodyStr2(body.refresh_token);
    if (value) {
      const record = ls().tokens.findOneBy("token", value);
      if (record) {
        ls().tokens.update(record.id, { revoked: true });
        tokenMap?.delete(value);
      }
    }
    return c.body(null, 200);
  });
  function issueTokens(userId, appId, actor, scopes, includeRefresh = true) {
    const accessToken = token("lin");
    const refreshToken = includeRefresh ? token("lin_refresh") : null;
    const expiresAt = new Date(Date.now() + ACCESS_TOKEN_TTL_SECONDS * 1e3).toISOString();
    const access = ls().tokens.insert({
      token: accessToken,
      type: actor === "app" && !includeRefresh ? "client_credentials" : "oauth_access",
      actor_type: actor,
      user_id: userId,
      app_id: appId,
      scopes,
      expires_at: expiresAt,
      revoked: false,
      refresh_token: refreshToken
    });
    tokenMap?.set(accessToken, {
      login: userId ? ls().users.findOneBy("linear_id", userId)?.email ?? userId : appId ?? "linear-app",
      id: access.id,
      scopes
    });
    if (refreshToken) {
      ls().tokens.insert({
        token: refreshToken,
        type: "oauth_refresh",
        actor_type: actor,
        user_id: userId,
        app_id: appId,
        scopes,
        expires_at: null,
        revoked: false,
        refresh_token: null
      });
    }
    return {
      access_token: accessToken,
      token_type: "Bearer",
      expires_in: ACCESS_TOKEN_TTL_SECONDS,
      scope: scopes.join(" "),
      ...refreshToken ? { refresh_token: refreshToken } : {}
    };
  }
  function resolveOAuthApp(clientId) {
    return ls().oauthApps.findOneBy("client_id", clientId);
  }
}
function oauthError(error, description) {
  return new Response(JSON.stringify({ error, error_description: description }), {
    status: 400,
    headers: { "Content-Type": "application/json" }
  });
}
function clientCredentials(authHeader, body) {
  if (authHeader?.startsWith("Basic ")) {
    try {
      const decoded = Buffer.from(authHeader.slice("Basic ".length), "base64").toString("utf-8");
      const separator = decoded.indexOf(":");
      if (separator < 0) return { clientId: "", clientSecret: "" };
      return {
        clientId: decodeURIComponent(decoded.slice(0, separator)),
        clientSecret: decodeURIComponent(decoded.slice(separator + 1))
      };
    } catch {
      return { clientId: "", clientSecret: "" };
    }
  }
  return {
    clientId: bodyStr2(body.client_id),
    clientSecret: bodyStr2(body.client_secret)
  };
}
function normalizeActor(value) {
  if (value === "app" || value === "user") return value;
  return void 0;
}
function scopesOutsideApp(scopes, oauthApp) {
  if (!oauthApp) return [];
  const allowed = new Set(oauthApp.scopes);
  return scopes.filter((scope) => !allowed.has(scope));
}
function verifyPkce(code, verifier) {
  if (!code.codeChallenge) return true;
  if (!verifier) return false;
  if (code.codeChallengeMethod === "S256") {
    const hashed = createHash("sha256").update(verifier).digest("base64url");
    return hashed === code.codeChallenge;
  }
  return verifier === code.codeChallenge;
}
var SERVICE_LABEL2 = "Linear";
var TABS = [
  { id: "issues", label: "Issues", href: "/?tab=issues" },
  { id: "teams", label: "Teams", href: "/?tab=teams" },
  { id: "users", label: "Users", href: "/?tab=users" },
  { id: "projects", label: "Projects", href: "/?tab=projects" },
  { id: "agents", label: "Agents", href: "/?tab=agents" },
  { id: "auth", label: "Auth", href: "/?tab=auth" },
  { id: "webhooks", label: "Webhooks", href: "/?tab=webhooks" }
];
function inspectorRoutes({ app, store }) {
  const ls = () => getLinearStore(store);
  app.get("/", (c) => {
    const requested = c.req.query("tab") ?? "issues";
    const active = TABS.some((tab) => tab.id === requested) ? requested : "issues";
    const body = active === "teams" ? teamsView() : active === "users" ? usersView() : active === "projects" ? projectsView() : active === "agents" ? agentsView() : active === "auth" ? authView() : active === "webhooks" ? webhooksView() : issuesView();
    return c.html(renderInspectorPage("Linear Inspector", TABS, active, body, SERVICE_LABEL2));
  });
  function issuesView() {
    const rows = ls().issues.all().sort((a, b) => a.identifier.localeCompare(b.identifier)).map((issue) => {
      const team = ls().teams.findOneBy("linear_id", issue.team_id);
      const state = ls().workflowStates.findOneBy("linear_id", issue.state_id);
      const assignee = issue.assignee_id ? ls().users.findOneBy("linear_id", issue.assignee_id) : void 0;
      const delegate = issue.delegate_id ? ls().users.findOneBy("linear_id", issue.delegate_id) : void 0;
      const labels = issue.label_ids.map((labelId) => ls().issueLabels.findOneBy("linear_id", labelId)?.name).filter((name) => Boolean(name)).join(", ");
      return [
        linkCell(`/?tab=issues&issue=${encodeURIComponent(issue.linear_id)}`, issue.identifier),
        escapeHtml(issue.title),
        escapeHtml(team?.key ?? issue.team_id),
        escapeHtml(state?.name ?? issue.state_id),
        escapeHtml(userLabel(assignee)),
        escapeHtml(userLabel(delegate)),
        escapeHtml(labels),
        escapeHtml(issue.updated_at)
      ];
    });
    return section(
      "Issues",
      table(["ID", "Title", "Team", "State", "Assignee", "Delegate", "Labels", "Updated"], rows, "No issues.")
    );
  }
  function teamsView() {
    const rows = ls().teams.all().sort((a, b) => a.key.localeCompare(b.key)).map((team) => {
      const stateNames = ls().workflowStates.findBy("team_id", team.linear_id).sort((a, b) => a.position - b.position).map((state) => state.name).join(", ");
      const issueCount = ls().issues.count((issue) => issue.team_id === team.linear_id);
      return [
        escapeHtml(team.key),
        escapeHtml(team.name),
        escapeHtml(String(issueCount)),
        escapeHtml(stateNames),
        escapeHtml(team.private ? "private" : "public")
      ];
    });
    return section("Teams", table(["Key", "Name", "Issues", "States", "Access"], rows, "No teams."));
  }
  function usersView() {
    const rows = ls().users.all().sort((a, b) => a.email.localeCompare(b.email)).map((user) => [
      escapeHtml(user.display_name),
      escapeHtml(user.email),
      escapeHtml(user.app ? "app" : "user"),
      escapeHtml(user.admin ? "admin" : "member"),
      escapeHtml(user.active ? "active" : "inactive"),
      escapeHtml(String(ls().issues.count((issue) => issue.assignee_id === user.linear_id)))
    ]);
    return section("Users", table(["Name", "Email", "Kind", "Role", "Status", "Assigned"], rows, "No users."));
  }
  function projectsView() {
    const projectRows = ls().projects.all().map((project) => [
      escapeHtml(project.name),
      escapeHtml(project.state),
      escapeHtml(
        project.team_id ? ls().teams.findOneBy("linear_id", project.team_id)?.key ?? project.team_id : "workspace"
      ),
      escapeHtml(String(ls().issues.count((issue) => issue.project_id === project.linear_id)))
    ]);
    const cycleRows = ls().cycles.all().map((cycle) => [
      escapeHtml(cycle.name),
      escapeHtml(String(cycle.number)),
      escapeHtml(ls().teams.findOneBy("linear_id", cycle.team_id)?.key ?? cycle.team_id),
      escapeHtml(String(ls().issues.count((issue) => issue.cycle_id === cycle.linear_id)))
    ]);
    return section("Projects", table(["Name", "State", "Team", "Issues"], projectRows, "No projects.")) + section("Cycles", table(["Name", "Number", "Team", "Issues"], cycleRows, "No cycles."));
  }
  function agentsView() {
    const rows = ls().agentSessions.all().map((session) => {
      const issue = session.issue_id ? ls().issues.findOneBy("linear_id", session.issue_id) : void 0;
      const agent = ls().users.findOneBy("linear_id", session.agent_user_id);
      return [
        escapeHtml(session.linear_id),
        escapeHtml(session.status),
        escapeHtml(issue?.identifier ?? ""),
        escapeHtml(userLabel(agent)),
        escapeHtml(String(ls().agentActivities.count((activity) => activity.session_id === session.linear_id))),
        escapeHtml(session.updated_at)
      ];
    });
    return section(
      "Agent Sessions",
      table(["ID", "Status", "Issue", "Agent", "Activities", "Updated"], rows, "No agent sessions.")
    );
  }
  function authView() {
    const appRows = ls().oauthApps.all().map((oauthApp) => [
      escapeHtml(oauthApp.name),
      escapeHtml(oauthApp.client_id),
      escapeHtml(oauthApp.actor),
      escapeHtml(oauthApp.scopes.join(", ")),
      escapeHtml(oauthApp.app_user_id ? userLabel(ls().users.findOneBy("linear_id", oauthApp.app_user_id)) : "")
    ]);
    const tokenRows = ls().tokens.all().map((token2) => [
      escapeHtml(maskToken(token2.token)),
      escapeHtml(token2.type),
      escapeHtml(token2.actor_type),
      escapeHtml(token2.user_id ? userLabel(ls().users.findOneBy("linear_id", token2.user_id)) : token2.app_id ?? ""),
      escapeHtml(token2.scopes.join(", ")),
      escapeHtml(token2.revoked ? "revoked" : token2.expires_at ?? "active")
    ]);
    return section("OAuth Apps", table(["Name", "Client ID", "Actor", "Scopes", "App User"], appRows, "No OAuth apps.")) + section("Tokens", table(["Token", "Type", "Actor", "Subject", "Scopes", "Status"], tokenRows, "No tokens."));
  }
  function webhooksView() {
    const webhookRows = ls().webhooks.all().map((webhook) => [
      escapeHtml(webhook.label),
      escapeHtml(webhook.url),
      escapeHtml(webhook.enabled ? "enabled" : "disabled"),
      escapeHtml(webhook.resource_types.join(", ")),
      escapeHtml(
        webhook.team_id ? ls().teams.findOneBy("linear_id", webhook.team_id)?.key ?? webhook.team_id : "all public teams"
      )
    ]);
    const deliveryRows = ls().webhookDeliveries.all().slice(-30).reverse().map((delivery) => [
      escapeHtml(delivery.event),
      escapeHtml(delivery.action),
      escapeHtml(String(delivery.status ?? "")),
      escapeHtml(delivery.error ?? ""),
      escapeHtml(delivery.url),
      escapeHtml(delivery.created_at)
    ]);
    return section(
      "Webhook Subscriptions",
      table(["Label", "URL", "Status", "Resources", "Scope"], webhookRows, "No webhooks.")
    ) + section(
      "Webhook Deliveries",
      table(["Event", "Action", "Status", "Error", "URL", "Created"], deliveryRows, "No deliveries.")
    );
  }
}
function section(title, body) {
  return `<section class="inspector-section">
  <h2>${escapeHtml(title)}</h2>
  ${body}
</section>`;
}
function table(headers, rows, empty) {
  if (rows.length === 0) return `<p class="inspector-empty">${escapeHtml(empty)}</p>`;
  const headerHtml = headers.map((header) => `<th>${escapeHtml(header)}</th>`).join("");
  const rowHtml = rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("\n");
  return `<table class="inspector-table">
  <thead><tr>${headerHtml}</tr></thead>
  <tbody>
${rowHtml}
  </tbody>
</table>`;
}
function linkCell(href, label) {
  return `<a href="${escapeAttr(href)}">${escapeHtml(label)}</a>`;
}
function userLabel(user) {
  return user?.display_name ?? user?.email ?? "";
}
function maskToken(value) {
  if (value.length <= 12) return value;
  return `${value.slice(0, 8)}...${value.slice(-4)}`;
}
var DEFAULT_SCOPES = ["read", "write", "issues:create", "comments:create", "admin"];
function seedDefaults(store, baseUrl) {
  const ls = getLinearStore(store);
  if (!ls.organizations.all()[0]) {
    ls.organizations.insert({
      linear_id: linearId(),
      name: "Emulate",
      url_key: "emulate",
      url: "https://linear.app/emulate"
    });
  }
  let admin = ls.users.findOneBy("email", "admin@linear.local");
  if (!admin) {
    admin = ls.users.insert({
      linear_id: linearId(),
      email: "admin@linear.local",
      name: "Admin User",
      display_name: "Admin",
      avatar_url: null,
      active: true,
      admin: true,
      app: false
    });
  }
  let developer = ls.users.findOneBy("email", "dev@linear.local");
  if (!developer) {
    developer = ls.users.insert({
      linear_id: linearId(),
      email: "dev@linear.local",
      name: "Developer",
      display_name: "Developer",
      avatar_url: null,
      active: true,
      admin: false,
      app: false
    });
  }
  let team = ls.teams.findOneBy("key", "ENG");
  if (!team) {
    team = ls.teams.insert({
      linear_id: linearId(),
      key: "ENG",
      name: "Engineering",
      description: "Default engineering team",
      private: false,
      url: "https://linear.app/emulate/team/ENG",
      issue_sequence: 0
    });
  }
  ensureDefaultStates(store, team.linear_id);
  const todo = resolveState(store, "Todo", team.linear_id) ?? resolveState(store, "Todo");
  const bug = ensureLabel(store, { name: "Bug", color: "#d92d20", teamId: team.linear_id });
  ensureLabel(store, { name: "Feature", color: "#2563eb", teamId: team.linear_id });
  const project = ensureProject(store, { name: "Local Project", teamId: team.linear_id });
  const cycle = ensureCycle(store, { name: "Cycle 1", number: 1, teamId: team.linear_id });
  if (ls.issues.all().length === 0 && todo) {
    const number = nextIssueNumber(store, team.linear_id);
    const issue = ls.issues.insert({
      linear_id: linearId(),
      identifier: `${team.key}-${number}`,
      number,
      team_id: team.linear_id,
      title: "Ship Linear emulator",
      description: "Use local Linear state in tests without calling the real Linear API.",
      priority: 3,
      state_id: todo.linear_id,
      assignee_id: developer.linear_id,
      creator_id: admin.linear_id,
      delegate_id: null,
      project_id: project.linear_id,
      cycle_id: cycle.linear_id,
      label_ids: [bug.linear_id],
      url: `${baseUrl}/issue/${team.key}-${number}`,
      archived_at: null,
      canceled_at: null,
      completed_at: null,
      started_at: null,
      due_date: null,
      create_as_user: null,
      display_icon_url: null
    });
    ls.comments.insert({
      linear_id: linearId(),
      issue_id: issue.linear_id,
      user_id: admin.linear_id,
      body: "This issue was seeded by the Linear emulator.",
      create_as_user: null,
      display_icon_url: null
    });
  }
  if (!ls.oauthApps.findOneBy("client_id", "lin_example_client_id")) {
    ls.oauthApps.insert({
      linear_id: linearId(),
      client_id: "lin_example_client_id",
      client_secret: "example_client_secret",
      name: "My Linear App",
      redirect_uris: ["http://localhost:3000/api/auth/callback/linear"],
      scopes: DEFAULT_SCOPES,
      actor: "user",
      assignable: false,
      mentionable: false,
      app_user_id: null
    });
  }
  if (!ls.tokens.findOneBy("token", "lin_test_admin")) {
    ls.tokens.insert({
      token: "lin_test_admin",
      type: "personal",
      actor_type: "user",
      user_id: admin.linear_id,
      app_id: null,
      scopes: DEFAULT_SCOPES,
      expires_at: null,
      revoked: false,
      refresh_token: null
    });
  }
}
function seedFromConfig(store, baseUrl, config) {
  const ls = getLinearStore(store);
  if (config.organization) {
    const existing = ls.organizations.all()[0];
    const name = config.organization.name ?? existing?.name ?? "Emulate";
    const urlKey = config.organization.url_key ?? existing?.url_key ?? slugify(name);
    if (existing) {
      ls.organizations.update(existing.id, {
        name,
        url_key: urlKey,
        url: `https://linear.app/${urlKey}`
      });
    } else {
      ls.organizations.insert({
        linear_id: linearId(),
        name,
        url_key: urlKey,
        url: `https://linear.app/${urlKey}`
      });
    }
  }
  if (config.users) {
    for (const userCfg of config.users) {
      const existing = ls.users.findOneBy("email", userCfg.email);
      if (existing) continue;
      const name = userCfg.name ?? userCfg.display_name ?? userCfg.email.split("@")[0];
      ls.users.insert({
        linear_id: userCfg.id ?? linearId(),
        email: userCfg.email,
        name,
        display_name: userCfg.display_name ?? name,
        avatar_url: userCfg.avatar_url ?? null,
        active: userCfg.active ?? true,
        admin: userCfg.admin ?? false,
        app: false
      });
    }
  }
  if (config.teams) {
    for (const teamCfg of config.teams) {
      let team = ls.teams.findOneBy("key", teamCfg.key);
      if (!team) {
        team = ls.teams.insert({
          linear_id: teamCfg.id ?? linearId(),
          key: teamCfg.key,
          name: teamCfg.name,
          description: teamCfg.description ?? null,
          private: teamCfg.private ?? false,
          url: `https://linear.app/${ls.organizations.all()[0]?.url_key ?? "emulate"}/team/${teamCfg.key}`,
          issue_sequence: 0
        });
      }
      if (teamCfg.states) {
        for (let i = 0; i < teamCfg.states.length; i++) {
          const stateCfg = teamCfg.states[i];
          if (ls.workflowStates.findBy("team_id", team.linear_id).some((state) => state.name === stateCfg.name)) {
            continue;
          }
          ls.workflowStates.insert({
            linear_id: stateCfg.id ?? linearId(),
            team_id: team.linear_id,
            name: stateCfg.name,
            type: stateCfg.type ?? inferStateType(stateCfg.name),
            position: stateCfg.position ?? i + 1,
            ...stateCfg.color ? { color: stateCfg.color } : {}
          });
        }
      } else {
        ensureDefaultStates(store, team.linear_id);
      }
    }
  }
  if (config.labels) {
    for (const labelCfg of config.labels) {
      const teamId = labelCfg.team ? resolveTeam(store, labelCfg.team)?.linear_id ?? null : null;
      ensureLabel(store, {
        id: labelCfg.id,
        name: labelCfg.name,
        color: labelCfg.color ?? "#64748b",
        description: labelCfg.description,
        teamId
      });
    }
  }
  if (config.projects) {
    for (const projectCfg of config.projects) {
      const teamId = projectCfg.team ? resolveTeam(store, projectCfg.team)?.linear_id ?? null : null;
      ensureProject(store, {
        id: projectCfg.id,
        name: projectCfg.name,
        description: projectCfg.description,
        state: projectCfg.state,
        teamId
      });
    }
  }
  if (config.cycles) {
    for (const cycleCfg of config.cycles) {
      const team = resolveTeam(store, cycleCfg.team);
      if (!team) continue;
      ensureCycle(store, {
        id: cycleCfg.id,
        name: cycleCfg.name,
        number: cycleCfg.number,
        teamId: team.linear_id,
        startsAt: cycleCfg.starts_at,
        endsAt: cycleCfg.ends_at
      });
    }
  }
  if (config.oauth_apps) {
    for (const appCfg of config.oauth_apps) {
      const existing = ls.oauthApps.findOneBy("client_id", appCfg.client_id);
      const actor = appCfg.actor ?? existing?.actor ?? "user";
      const assignable = appCfg.assignable ?? existing?.assignable ?? false;
      const mentionable = appCfg.mentionable ?? existing?.mentionable ?? false;
      let appUserId = existing?.app_user_id ?? null;
      if (actor === "app" || assignable || mentionable) {
        appUserId = appUserId ?? ensureAppUser(store, appCfg.name).linear_id;
      } else {
        appUserId = null;
      }
      const oauthApp = {
        client_secret: appCfg.client_secret,
        name: appCfg.name,
        redirect_uris: appCfg.redirect_uris,
        scopes: normalizeScopes(appCfg.scopes, existing?.scopes ?? DEFAULT_SCOPES),
        actor,
        assignable,
        mentionable,
        app_user_id: appUserId
      };
      if (existing) {
        ls.oauthApps.update(existing.id, oauthApp);
        continue;
      }
      ls.oauthApps.insert({
        linear_id: appCfg.id ?? linearId(),
        client_id: appCfg.client_id,
        ...oauthApp
      });
    }
  }
  if (config.issues) {
    for (const issueCfg of config.issues) {
      const team = resolveTeam(store, issueCfg.team);
      if (!team) continue;
      const existing = ls.issues.all().find((issue) => issue.title === issueCfg.title && issue.team_id === team.linear_id);
      if (existing) continue;
      const state = (issueCfg.state ? resolveState(store, issueCfg.state, team.linear_id) : void 0) ?? resolveState(store, "Todo", team.linear_id) ?? ls.workflowStates.findBy("team_id", team.linear_id)[0];
      if (!state) continue;
      const number = nextIssueNumber(store, team.linear_id);
      const labelIds = (issueCfg.labels ?? []).map((label) => resolveLabel(store, label, team.linear_id)?.linear_id).filter((id) => Boolean(id));
      const now = (/* @__PURE__ */ new Date()).toISOString();
      ls.issues.insert({
        linear_id: issueCfg.id ?? linearId(),
        identifier: `${team.key}-${number}`,
        number,
        team_id: team.linear_id,
        title: issueCfg.title,
        description: issueCfg.description ?? null,
        priority: issueCfg.priority ?? 0,
        state_id: state.linear_id,
        assignee_id: issueCfg.assignee ? resolveUser(store, issueCfg.assignee)?.linear_id ?? null : null,
        creator_id: issueCfg.creator ? resolveUser(store, issueCfg.creator)?.linear_id ?? null : ls.users.all()[0]?.linear_id ?? null,
        delegate_id: issueCfg.delegate ? resolveUser(store, issueCfg.delegate)?.linear_id ?? null : null,
        project_id: issueCfg.project ? resolveProject(store, issueCfg.project)?.linear_id ?? null : null,
        cycle_id: issueCfg.cycle ? resolveCycle(store, issueCfg.cycle, team.linear_id)?.linear_id ?? null : null,
        label_ids: labelIds,
        url: `${baseUrl}/issue/${team.key}-${number}`,
        archived_at: null,
        canceled_at: state.type === "canceled" ? now : null,
        completed_at: state.type === "completed" ? now : null,
        started_at: state.type === "started" ? now : null,
        due_date: issueCfg.due_date ?? null,
        create_as_user: null,
        display_icon_url: null
      });
    }
  }
  if (config.comments) {
    for (const commentCfg of config.comments) {
      const issue = resolveIssue(store, commentCfg.issue);
      if (!issue) continue;
      ls.comments.insert({
        linear_id: commentCfg.id ?? linearId(),
        issue_id: issue.linear_id,
        user_id: commentCfg.user ? resolveUser(store, commentCfg.user)?.linear_id ?? null : ls.users.all()[0]?.linear_id ?? null,
        body: commentCfg.body,
        create_as_user: null,
        display_icon_url: null
      });
    }
  }
  if (config.tokens) {
    for (const tokenCfg of config.tokens) {
      const existing = ls.tokens.findOneBy("token", tokenCfg.token);
      const app = tokenCfg.app ? ls.oauthApps.findOneBy("client_id", tokenCfg.app) ?? ls.oauthApps.findOneBy("linear_id", tokenCfg.app) : void 0;
      const user = tokenCfg.user ? resolveUser(store, tokenCfg.user) : void 0;
      const tokenRecord = {
        type: tokenCfg.type ?? existing?.type ?? "personal",
        actor_type: tokenCfg.actor ?? (app ? "app" : existing?.actor_type ?? "user"),
        user_id: user?.linear_id ?? app?.app_user_id ?? existing?.user_id ?? ls.users.all()[0]?.linear_id ?? null,
        app_id: tokenCfg.app ? app?.linear_id ?? null : existing?.app_id ?? null,
        scopes: normalizeScopes(tokenCfg.scopes, existing?.scopes ?? DEFAULT_SCOPES),
        expires_at: null,
        revoked: false,
        refresh_token: null
      };
      if (existing) {
        ls.tokens.update(existing.id, tokenRecord);
        continue;
      }
      ls.tokens.insert({
        token: tokenCfg.token,
        ...tokenRecord
      });
    }
  }
  if (config.webhooks) {
    for (const whCfg of config.webhooks) {
      const team = whCfg.team ? resolveTeam(store, whCfg.team) : void 0;
      ls.webhooks.insert({
        linear_id: whCfg.id ?? linearId(),
        label: whCfg.label ?? "Local webhook",
        url: whCfg.url,
        enabled: whCfg.enabled ?? true,
        resource_types: normalizeScopes(whCfg.resource_types, ["Issue", "Comment"]),
        team_id: team?.linear_id ?? null,
        all_public_teams: whCfg.all_public_teams ?? !team,
        secret: whCfg.secret ?? null,
        creator_id: ls.users.all()[0]?.linear_id ?? null
      });
    }
  }
  if (config.strict_scopes !== void 0) {
    store.setData("linear.strict_scopes", config.strict_scopes);
  }
}
var linearPlugin = {
  name: "linear",
  register(app, store, webhooks, baseUrl, tokenMap) {
    app.use("*", async (c, next) => {
      const authError = applyLinearTokenAuth(c, store);
      if (authError) return authError;
      await next();
    });
    const ctx = { app, store, webhooks, baseUrl, tokenMap };
    graphqlRoutes(ctx);
    oauthRoutes(ctx);
    inspectorRoutes(ctx);
  },
  seed(store, baseUrl) {
    seedDefaults(store, baseUrl);
  }
};
var index_default = linearPlugin;
function normalizeScopes(value, fallback = []) {
  if (Array.isArray(value)) return value.map((scope) => scope.trim()).filter(Boolean);
  if (typeof value === "string") {
    return value.split(/[,\s]+/).map((scope) => scope.trim()).filter(Boolean);
  }
  return [...fallback];
}
function resolveUser(store, ref) {
  if (!ref) return void 0;
  const ls = getLinearStore(store);
  return ls.users.findOneBy("linear_id", ref) ?? ls.users.findOneBy("email", ref) ?? ls.users.all().find((user) => user.name === ref || user.display_name === ref);
}
function resolveTeam(store, ref) {
  if (!ref) return void 0;
  const ls = getLinearStore(store);
  return ls.teams.findOneBy("linear_id", ref) ?? ls.teams.findOneBy("key", ref) ?? ls.teams.findOneBy("name", ref);
}
function resolveState(store, ref, teamId) {
  if (!ref) return void 0;
  const ls = getLinearStore(store);
  const states = teamId ? ls.workflowStates.findBy("team_id", teamId) : ls.workflowStates.all();
  return states.find((state) => state.linear_id === ref || state.name === ref || state.type === ref);
}
function resolveIssue(store, ref) {
  if (!ref) return void 0;
  const ls = getLinearStore(store);
  return ls.issues.findOneBy("linear_id", ref) ?? ls.issues.findOneBy("identifier", ref);
}
function resolveLabel(store, ref, teamId) {
  if (!ref) return void 0;
  const ls = getLinearStore(store);
  const labels = teamId ? ls.issueLabels.all().filter((label) => label.team_id === teamId || label.team_id === null) : ls.issueLabels.all();
  return labels.find((label) => label.linear_id === ref || label.name === ref);
}
function resolveProject(store, ref) {
  if (!ref) return void 0;
  const ls = getLinearStore(store);
  return ls.projects.findOneBy("linear_id", ref) ?? ls.projects.findOneBy("name", ref);
}
function resolveCycle(store, ref, teamId) {
  if (!ref) return void 0;
  const ls = getLinearStore(store);
  const cycles = teamId ? ls.cycles.findBy("team_id", teamId) : ls.cycles.all();
  return cycles.find((cycle) => cycle.linear_id === ref || cycle.name === ref || String(cycle.number) === ref);
}
function nextIssueNumber(store, teamId) {
  const ls = getLinearStore(store);
  const team = ls.teams.findOneBy("linear_id", teamId);
  if (!team) return 1;
  const next = team.issue_sequence + 1;
  ls.teams.update(team.id, { issue_sequence: next });
  return next;
}
function applyLinearTokenAuth(c, store) {
  const requestToken = linearRequestToken(c);
  if (!requestToken) return;
  const record = getLinearStore(store).tokens.findOneBy("token", requestToken);
  if (!record) return;
  if (record.type === "oauth_refresh") {
    return linearAuthError(c, "OAuth refresh tokens cannot be used as Linear API access tokens.");
  }
  if (record.revoked) return linearAuthError(c, "Linear token has been revoked.");
  if (record.expires_at && new Date(record.expires_at).getTime() <= Date.now()) {
    return linearAuthError(c, "Linear token has expired.");
  }
  const user = record.user_id ? getLinearStore(store).users.findOneBy("linear_id", record.user_id) : void 0;
  c.set("authToken", record.token);
  c.set("authScopes", record.scopes);
  c.set("authUser", {
    login: user?.email ?? record.user_id ?? record.app_id ?? "linear-app",
    id: record.id,
    scopes: record.scopes
  });
}
function linearAuthError(c, message) {
  return c.json(
    {
      message,
      documentation_url: c.get("docsUrl") ?? "https://emulate.dev/linear"
    },
    401
  );
}
function linearRequestToken(c) {
  const authHeader = c.req.header("Authorization");
  if (!authHeader) return void 0;
  const token2 = authHeader.replace(/^(Bearer|token)\s+/i, "").trim();
  return token2 || void 0;
}
function ensureDefaultStates(store, teamId) {
  const defaults = [
    { name: "Backlog", type: "backlog", position: 1 },
    { name: "Todo", type: "unstarted", position: 2 },
    { name: "In Progress", type: "started", position: 3 },
    { name: "Done", type: "completed", position: 4 }
  ];
  const ls = getLinearStore(store);
  for (const state of defaults) {
    if (ls.workflowStates.findBy("team_id", teamId).some((existing) => existing.name === state.name)) continue;
    ls.workflowStates.insert({
      linear_id: linearId(),
      team_id: teamId,
      ...state
    });
  }
}
function inferStateType(name) {
  const lower = name.toLowerCase();
  if (lower.includes("backlog")) return "backlog";
  if (lower.includes("progress") || lower.includes("started")) return "started";
  if (lower.includes("done") || lower.includes("complete")) return "completed";
  if (lower.includes("cancel")) return "canceled";
  return "unstarted";
}
function ensureLabel(store, input) {
  const ls = getLinearStore(store);
  const existing = ls.issueLabels.all().find((label) => label.name === input.name && (label.team_id === input.teamId || label.team_id === null));
  if (existing) return existing;
  return ls.issueLabels.insert({
    linear_id: input.id ?? linearId(),
    team_id: input.teamId,
    name: input.name,
    color: input.color,
    description: input.description ?? null
  });
}
function ensureProject(store, input) {
  const ls = getLinearStore(store);
  const existing = ls.projects.all().find((project) => project.name === input.name && project.team_id === input.teamId);
  if (existing) return existing;
  return ls.projects.insert({
    linear_id: input.id ?? linearId(),
    team_id: input.teamId,
    name: input.name,
    description: input.description ?? null,
    state: input.state ?? "planned"
  });
}
function ensureCycle(store, input) {
  const ls = getLinearStore(store);
  const existing = ls.cycles.findBy("team_id", input.teamId).find((cycle) => cycle.name === input.name);
  if (existing) return existing;
  const number = input.number ?? ls.cycles.findBy("team_id", input.teamId).length + 1;
  return ls.cycles.insert({
    linear_id: input.id ?? linearId(),
    team_id: input.teamId,
    name: input.name,
    number,
    starts_at: input.startsAt ?? null,
    ends_at: input.endsAt ?? null
  });
}
function ensureAppUser(store, appName) {
  const ls = getLinearStore(store);
  const email = `${slugify(appName) || "linear-app"}@apps.linear.local`;
  const existing = ls.users.findOneBy("email", email);
  if (existing) return existing;
  return ls.users.insert({
    linear_id: linearId(),
    email,
    name: appName,
    display_name: appName,
    avatar_url: null,
    active: true,
    admin: false,
    app: true
  });
}
export {
  index_default as default,
  getLinearStore,
  linearPlugin,
  nextIssueNumber,
  normalizeScopes,
  resolveCycle,
  resolveIssue,
  resolveLabel,
  resolveProject,
  resolveState,
  resolveTeam,
  resolveUser,
  seedFromConfig
};
/*!
 * This HTTP compatibility layer builds on Hono's API and design.
 * https://github.com/honojs/hono
 * Copyright (c) 2021 - present, Yusuke Wada and Hono contributors
 * MIT license: see THIRD_PARTY_NOTICES.md in the repository and npm packages.
 */
//# sourceMappingURL=dist-HNZH7YG2.js.map