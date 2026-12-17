import {
  SignJWT,
  exportJWK,
  generateKeyPair
} from "./chunk-U6ISZSHV.js";
import "./chunk-G3PMV62Z.js";

// ../@emulators/microsoft/dist/index.js
import { randomUUID } from "crypto";
import { createHash, randomBytes } from "crypto";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { timingSafeEqual } from "crypto";
import { createHash as createHash2, createHmac, randomBytes as randomBytes2, randomUUID as randomUUID2, timingSafeEqual as timingSafeEqual2 } from "crypto";
function getMicrosoftStore(store) {
  return {
    users: store.collection("microsoft.users", ["oid", "email"]),
    oauthClients: store.collection("microsoft.oauth_clients", ["client_id"]),
    mailFolders: store.collection("microsoft.mail_folders", ["user_email", "folder_id"]),
    messages: store.collection("microsoft.messages", ["user_email", "graph_id", "folder_id"])
  };
}
var DEFAULT_TENANT_ID = "9188040d-6c67-4c5b-b112-36a304b66dad";
function generateOid() {
  return randomUUID();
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
function debug(label, ...args) {
  if (isDebug) {
    console.log(`[${label}]`, ...args);
  }
}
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
function isWebUrl(value) {
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}
function renderFormPostPage(action, fields, service) {
  if (!isWebUrl(action)) {
    return renderErrorPage(
      "Invalid redirect URI",
      "A form_post response can only be sent to an http or https address.",
      service
    );
  }
  const hiddens = Object.entries(fields).filter(([, v]) => v != null).map(([k, v]) => `<input type="hidden" name="${escapeAttr(k)}" value="${escapeAttr(v)}"/>`).join("\n");
  return `${head("Redirecting")}
<body onload="document.forms[0].submit()">
${emuBar(service)}
<div class="content">
  <div class="content-inner" style="text-align:center">
    <div class="card-subtitle">Redirecting&hellip;</div>
    <form method="POST" action="${escapeAttr(action)}">
${hiddens}
    <noscript><button type="submit" class="user-btn" style="margin-top:12px;justify-content:center">
      <span class="user-login">Continue</span>
    </button></noscript>
    </form>
  </div>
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
function bodyStr(v) {
  if (typeof v === "string") return v;
  if (Array.isArray(v) && typeof v[0] === "string") return v[0];
  return "";
}
var ACCESS_TOKENS_KEY = "microsoft.oauth.accessTokens";
var ACCESS_TOKEN_TTL_MS = 60 * 60 * 1e3;
var GRAPH_SCOPE_PREFIX = "https://graph.microsoft.com/";
function canonicalScope(value) {
  const trimmed = value.trim();
  const prefix = GRAPH_SCOPE_PREFIX.toLowerCase();
  const withoutPrefix = trimmed.toLowerCase().startsWith(prefix) ? trimmed.slice(prefix.length) : trimmed;
  return withoutPrefix.toLowerCase();
}
function canonicalMailRole(value) {
  const canonical = canonicalScope(value);
  if (canonical === "mail.read") return "Mail.Read";
  if (canonical === "mail.readwrite") return "Mail.ReadWrite";
  if (canonical === "mail.send") return "Mail.Send";
  return null;
}
function accessTokens(store) {
  let tokens = store.getData(ACCESS_TOKENS_KEY);
  if (!tokens) {
    tokens = /* @__PURE__ */ new Map();
    store.setData(ACCESS_TOKENS_KEY, tokens);
  }
  return tokens;
}
function pruneExpired(tokens) {
  const now = Date.now();
  for (const [token, record] of tokens) {
    if (record.expiresAt <= now) tokens.delete(token);
  }
}
function registerAccessToken(store, record) {
  const tokens = accessTokens(store);
  pruneExpired(tokens);
  const stored = {
    ...record,
    expiresAt: record.expiresAt ?? Date.now() + ACCESS_TOKEN_TTL_MS
  };
  tokens.set(stored.token, stored);
  store.setData(ACCESS_TOKENS_KEY, tokens);
  return stored;
}
function findAccessToken(store, token) {
  if (!token) return void 0;
  const tokens = accessTokens(store);
  const record = tokens.get(token);
  if (!record) return void 0;
  if (record.expiresAt <= Date.now()) {
    tokens.delete(token);
    store.setData(ACCESS_TOKENS_KEY, tokens);
    return void 0;
  }
  return record;
}
function revokeAccessToken(store, token) {
  const tokens = accessTokens(store);
  if (tokens.delete(token)) store.setData(ACCESS_TOKENS_KEY, tokens);
}
function mailRolesForClient(client) {
  if (!client) return [];
  const roles = /* @__PURE__ */ new Map();
  for (const role of client.app_roles ?? []) {
    const canonical = canonicalMailRole(role);
    if (canonical) roles.set(canonical.toLowerCase(), canonical);
  }
  return [...roles.values()];
}
var keyPairPromise = generateKeyPair("RS256");
var KID = "emulate-microsoft-1";
var PENDING_CODE_TTL_MS = 10 * 60 * 1e3;
function getPendingCodes(store) {
  let map = store.getData("microsoft.oauth.pendingCodes");
  if (!map) {
    map = /* @__PURE__ */ new Map();
    store.setData("microsoft.oauth.pendingCodes", map);
  }
  return map;
}
function getRefreshTokens(store) {
  let map = store.getData("microsoft.oauth.refreshTokens");
  if (!map) {
    map = /* @__PURE__ */ new Map();
    store.setData("microsoft.oauth.refreshTokens", map);
  }
  return map;
}
function isPendingCodeExpired(p) {
  return Date.now() - p.created_at > PENDING_CODE_TTL_MS;
}
var SERVICE_LABEL = "Microsoft";
async function createIdToken(user, clientId, nonce, baseUrl) {
  const { privateKey } = await keyPairPromise;
  const now = Math.floor(Date.now() / 1e3);
  const builder = new SignJWT({
    sub: user.oid,
    email: user.email,
    name: user.name,
    given_name: user.given_name,
    family_name: user.family_name,
    preferred_username: user.preferred_username,
    oid: user.oid,
    tid: user.tenant_id,
    ver: "2.0",
    ...user.xms_edov !== void 0 ? { xms_edov: user.xms_edov } : {},
    ...nonce ? { nonce } : {}
  }).setProtectedHeader({ alg: "RS256", kid: KID, typ: "JWT" }).setIssuer(`${baseUrl}/${user.tenant_id}/v2.0`).setAudience(clientId).setIssuedAt(now).setExpirationTime("1h");
  return builder.sign(privateKey);
}
function oauthRoutes({ app, store, baseUrl, tokenMap }) {
  const ms = getMicrosoftStore(store);
  const oidcConfig = (tenantId) => ({
    issuer: `${baseUrl}/${tenantId}/v2.0`,
    authorization_endpoint: `${baseUrl}/oauth2/v2.0/authorize`,
    token_endpoint: `${baseUrl}/oauth2/v2.0/token`,
    userinfo_endpoint: `${baseUrl}/oidc/userinfo`,
    end_session_endpoint: `${baseUrl}/oauth2/v2.0/logout`,
    jwks_uri: `${baseUrl}/discovery/v2.0/keys`,
    response_types_supported: ["code"],
    response_modes_supported: ["query", "fragment", "form_post"],
    subject_types_supported: ["pairwise"],
    id_token_signing_alg_values_supported: ["RS256"],
    scopes_supported: ["openid", "email", "profile", "offline_access", "User.Read", ".default"],
    grant_types_supported: ["authorization_code", "refresh_token", "client_credentials"],
    token_endpoint_auth_methods_supported: ["client_secret_post", "client_secret_basic"],
    claims_supported: [
      "sub",
      "iss",
      "aud",
      "exp",
      "iat",
      "nonce",
      "name",
      "email",
      "given_name",
      "family_name",
      "preferred_username",
      "oid",
      "tid",
      "ver"
    ],
    code_challenge_methods_supported: ["plain", "S256"]
  });
  app.get("/.well-known/openid-configuration", (c) => {
    return c.json(oidcConfig(DEFAULT_TENANT_ID));
  });
  app.get("/:tenant/v2.0/.well-known/openid-configuration", (c) => {
    const tenant = c.req.param("tenant");
    return c.json(
      oidcConfig(
        tenant === "common" || tenant === "organizations" || tenant === "consumers" ? DEFAULT_TENANT_ID : tenant
      )
    );
  });
  app.get("/discovery/v2.0/keys", async (c) => {
    const { publicKey } = await keyPairPromise;
    const jwk = await exportJWK(publicKey);
    return c.json({
      keys: [
        {
          ...jwk,
          kid: KID,
          use: "sig",
          alg: "RS256"
        }
      ]
    });
  });
  app.get("/oauth2/v2.0/authorize", (c) => {
    const client_id = c.req.query("client_id") ?? "";
    const redirect_uri = c.req.query("redirect_uri") ?? "";
    const scope = c.req.query("scope") ?? "";
    const state = c.req.query("state") ?? "";
    const nonce = c.req.query("nonce") ?? "";
    const response_mode = c.req.query("response_mode") ?? "query";
    const code_challenge = c.req.query("code_challenge") ?? "";
    const code_challenge_method = c.req.query("code_challenge_method") ?? "";
    const clientsConfigured = ms.oauthClients.all().length > 0;
    let clientName = "";
    if (clientsConfigured) {
      const client = ms.oauthClients.findOneBy("client_id", client_id);
      if (!client) {
        return c.html(
          renderErrorPage("Application not found", `The client_id '${client_id}' is not registered.`, SERVICE_LABEL),
          400
        );
      }
      if (redirect_uri && !matchesRedirectUri(redirect_uri, client.redirect_uris)) {
        return c.html(
          renderErrorPage(
            "Redirect URI mismatch",
            "The redirect_uri is not registered for this application.",
            SERVICE_LABEL
          ),
          400
        );
      }
      clientName = client.name;
    }
    const subtitleText = clientName ? `Sign in to <strong>${escapeHtml(clientName)}</strong> with your Microsoft account.` : "Choose a seeded user to continue.";
    const users = ms.users.all();
    const userButtons = users.map((user) => {
      return renderUserButton({
        letter: (user.email[0] ?? "?").toUpperCase(),
        login: user.email,
        name: user.name,
        email: user.email,
        formAction: "/oauth2/v2.0/authorize/callback",
        hiddenFields: {
          email: user.email,
          redirect_uri,
          scope,
          state,
          nonce,
          client_id,
          response_mode,
          code_challenge,
          code_challenge_method
        }
      });
    }).join("\n");
    const body = users.length === 0 ? '<p class="empty">No users in the emulator store.</p>' : userButtons;
    return c.html(renderCardPage("Sign in with Microsoft", subtitleText, body, SERVICE_LABEL));
  });
  app.post("/oauth2/v2.0/authorize/callback", async (c) => {
    const body = await c.req.parseBody();
    const email = bodyStr(body.email);
    const redirect_uri = bodyStr(body.redirect_uri);
    const scope = bodyStr(body.scope);
    const state = bodyStr(body.state);
    const client_id = bodyStr(body.client_id);
    const nonce = bodyStr(body.nonce);
    const response_mode = bodyStr(body.response_mode) || "query";
    const code_challenge = bodyStr(body.code_challenge);
    const code_challenge_method = bodyStr(body.code_challenge_method);
    const clientsConfigured = ms.oauthClients.all().length > 0;
    if (clientsConfigured) {
      const client = ms.oauthClients.findOneBy("client_id", client_id);
      if (!client) {
        return c.html(
          renderErrorPage("Application not found", `The client_id '${client_id}' is not registered.`, SERVICE_LABEL),
          400
        );
      }
      if (redirect_uri && !matchesRedirectUri(redirect_uri, client.redirect_uris)) {
        return c.html(
          renderErrorPage(
            "Redirect URI mismatch",
            "The redirect_uri is not registered for this application.",
            SERVICE_LABEL
          ),
          400
        );
      }
    }
    const code = randomBytes(20).toString("hex");
    getPendingCodes(store).set(code, {
      email,
      scope,
      redirectUri: redirect_uri,
      clientId: client_id,
      nonce: nonce || null,
      codeChallenge: code_challenge || null,
      codeChallengeMethod: code_challenge_method || null,
      created_at: Date.now()
    });
    debug("microsoft.oauth", `[Microsoft callback] code=${code.slice(0, 8)}... email=${email}`);
    if (response_mode === "form_post") {
      return c.html(renderFormPostPage(redirect_uri, { code, state }, SERVICE_LABEL));
    }
    const url = new URL(redirect_uri);
    url.searchParams.set("code", code);
    if (state) url.searchParams.set("state", state);
    return c.redirect(url.toString(), 302);
  });
  app.post("/oauth2/v2.0/token", async (c) => {
    const contentType = c.req.header("Content-Type") ?? "";
    const rawText = await c.req.text();
    let body;
    if (contentType.includes("application/json")) {
      try {
        body = JSON.parse(rawText);
      } catch {
        body = {};
      }
    } else {
      body = Object.fromEntries(new URLSearchParams(rawText));
    }
    const grant_type = typeof body.grant_type === "string" ? body.grant_type : "";
    const code = typeof body.code === "string" ? body.code : "";
    let client_id = typeof body.client_id === "string" ? body.client_id : "";
    let client_secret = typeof body.client_secret === "string" ? body.client_secret : "";
    const refresh_token = typeof body.refresh_token === "string" ? body.refresh_token : "";
    const redirect_uri = typeof body.redirect_uri === "string" ? body.redirect_uri : "";
    const code_verifier = typeof body.code_verifier === "string" ? body.code_verifier : void 0;
    const scope = typeof body.scope === "string" ? body.scope : "";
    const authHeader = c.req.header("Authorization") ?? "";
    if (authHeader.startsWith("Basic ")) {
      const decoded = Buffer.from(authHeader.slice(6), "base64").toString();
      const sep = decoded.indexOf(":");
      if (sep !== -1) {
        const headerId = decodeURIComponent(decoded.slice(0, sep));
        const headerSecret = decodeURIComponent(decoded.slice(sep + 1));
        if (!client_id) client_id = headerId;
        if (!client_secret) client_secret = headerSecret;
      }
    }
    const validateClientCredentials = () => {
      if (ms.oauthClients.all().length === 0) return null;
      const client = ms.oauthClients.findOneBy("client_id", client_id);
      if (!client) {
        return c.json({ error: "invalid_client", error_description: "The client_id is incorrect." }, 401);
      }
      if (!constantTimeSecretEqual(client_secret, client.client_secret)) {
        return c.json({ error: "invalid_client", error_description: "The client_secret is incorrect." }, 401);
      }
      return null;
    };
    if (grant_type === "authorization_code") {
      const clientError = validateClientCredentials();
      if (clientError) return clientError;
      const pendingMap = getPendingCodes(store);
      const pending = pendingMap.get(code);
      if (!pending) {
        return c.json({ error: "invalid_grant", error_description: "The code is incorrect or expired." }, 400);
      }
      if (isPendingCodeExpired(pending)) {
        pendingMap.delete(code);
        return c.json({ error: "invalid_grant", error_description: "The code is incorrect or expired." }, 400);
      }
      if (pending.redirectUri && redirect_uri && pending.redirectUri !== redirect_uri) {
        pendingMap.delete(code);
        return c.json(
          {
            error: "invalid_grant",
            error_description: "The redirect_uri does not match the one used in the authorization request."
          },
          400
        );
      }
      if (pending.codeChallenge !== null) {
        if (code_verifier === void 0) {
          return c.json({ error: "invalid_grant", error_description: "PKCE verification failed." }, 400);
        }
        const method = (pending.codeChallengeMethod ?? "plain").toLowerCase();
        if (method === "s256") {
          const expected = createHash("sha256").update(code_verifier).digest("base64url");
          if (expected !== pending.codeChallenge) {
            return c.json({ error: "invalid_grant", error_description: "PKCE verification failed." }, 400);
          }
        } else if (method === "plain") {
          if (code_verifier !== pending.codeChallenge) {
            return c.json({ error: "invalid_grant", error_description: "PKCE verification failed." }, 400);
          }
        } else {
          return c.json({ error: "invalid_grant", error_description: "PKCE verification failed." }, 400);
        }
      }
      pendingMap.delete(code);
      const user = ms.users.findOneBy("email", pending.email);
      if (!user) {
        return c.json({ error: "invalid_grant", error_description: "User not found." }, 400);
      }
      const accessToken = "microsoft_" + randomBytes(20).toString("base64url");
      const refreshToken = "r_microsoft_" + randomBytes(20).toString("base64url");
      const scopes = pending.scope ? pending.scope.split(/\s+/).filter(Boolean) : [];
      if (tokenMap) {
        tokenMap.set(accessToken, { login: user.email, id: user.id, scopes });
      }
      registerAccessToken(store, {
        token: accessToken,
        tokenType: "delegated",
        clientId: pending.clientId,
        tenantId: user.tenant_id,
        userOid: user.oid,
        userEmail: user.email,
        scopes,
        roles: []
      });
      getRefreshTokens(store).set(refreshToken, {
        email: user.email,
        clientId: pending.clientId,
        scope: pending.scope,
        nonce: pending.nonce
      });
      const idToken = await createIdToken(user, pending.clientId, pending.nonce, baseUrl);
      debug("microsoft.oauth", `[Microsoft token] issued token for ${user.email}`);
      return c.json({
        access_token: accessToken,
        token_type: "Bearer",
        expires_in: 3600,
        scope: pending.scope || "openid email profile",
        refresh_token: refreshToken,
        id_token: idToken
      });
    }
    if (grant_type === "refresh_token") {
      const clientError = validateClientCredentials();
      if (clientError) return clientError;
      const refreshMap = getRefreshTokens(store);
      const stored = refreshMap.get(refresh_token);
      if (!stored) {
        return c.json({ error: "invalid_grant", error_description: "The refresh_token is invalid." }, 400);
      }
      if (stored.clientId && stored.clientId !== client_id) {
        return c.json({ error: "invalid_grant", error_description: "The refresh_token is invalid." }, 400);
      }
      const user = ms.users.findOneBy("email", stored.email);
      if (!user) {
        return c.json({ error: "invalid_grant", error_description: "User not found." }, 400);
      }
      const accessToken = "microsoft_" + randomBytes(20).toString("base64url");
      const newRefreshToken = "r_microsoft_" + randomBytes(20).toString("base64url");
      const scopes = stored.scope ? stored.scope.split(/\s+/).filter(Boolean) : [];
      if (tokenMap) {
        tokenMap.set(accessToken, { login: user.email, id: user.id, scopes });
      }
      registerAccessToken(store, {
        token: accessToken,
        tokenType: "delegated",
        clientId: stored.clientId || client_id,
        tenantId: user.tenant_id,
        userOid: user.oid,
        userEmail: user.email,
        scopes,
        roles: []
      });
      refreshMap.delete(refresh_token);
      refreshMap.set(newRefreshToken, {
        email: stored.email,
        clientId: stored.clientId,
        scope: stored.scope,
        nonce: stored.nonce
      });
      const idToken = await createIdToken(user, stored.clientId || client_id, stored.nonce, baseUrl);
      debug("microsoft.oauth", `[Microsoft refresh] issued new token for ${user.email}`);
      return c.json({
        access_token: accessToken,
        token_type: "Bearer",
        expires_in: 3600,
        scope: stored.scope || "openid email profile",
        refresh_token: newRefreshToken,
        id_token: idToken
      });
    }
    if (grant_type === "client_credentials") {
      const clientError = validateClientCredentials();
      if (clientError) return clientError;
      const accessToken = "microsoft_" + randomBytes(20).toString("base64url");
      const scopes = scope ? scope.split(/\s+/).filter(Boolean) : [".default"];
      const client = ms.oauthClients.findOneBy("client_id", client_id);
      if (tokenMap) {
        tokenMap.set(accessToken, { login: client_id, id: 0, scopes });
      }
      registerAccessToken(store, {
        token: accessToken,
        tokenType: "application",
        clientId: client_id,
        tenantId: client?.tenant_id ?? DEFAULT_TENANT_ID,
        scopes,
        roles: mailRolesForClient(client)
      });
      debug("microsoft.oauth", `[Microsoft client_credentials] issued token for ${client_id}`);
      return c.json({
        access_token: accessToken,
        token_type: "Bearer",
        expires_in: 3600,
        scope: scope || ".default"
      });
    }
    return c.json(
      {
        error: "unsupported_grant_type",
        error_description: "Only authorization_code, refresh_token, and client_credentials are supported."
      },
      400
    );
  });
  app.get("/oidc/userinfo", (c) => {
    const authUser = c.get("authUser");
    if (!authUser) {
      return c.json({ error: "invalid_token", error_description: "Authentication required." }, 401);
    }
    const user = ms.users.findOneBy("email", authUser.login);
    if (!user) {
      return c.json({ error: "invalid_token", error_description: "User not found." }, 401);
    }
    return c.json({
      sub: user.oid,
      email: user.email,
      name: user.name,
      given_name: user.given_name,
      family_name: user.family_name,
      preferred_username: user.preferred_username
    });
  });
  app.get("/v1.0/me", (c) => {
    const authUser = c.get("authUser");
    if (!authUser) {
      return c.json({ error: { code: "InvalidAuthenticationToken", message: "Authentication required." } }, 401);
    }
    const user = ms.users.findOneBy("email", authUser.login);
    if (!user) {
      return c.json({ error: { code: "Request_ResourceNotFound", message: "User not found." } }, 404);
    }
    return c.json({
      "@odata.context": `${baseUrl}/v1.0/$metadata#users/$entity`,
      id: user.oid,
      displayName: user.name,
      givenName: user.given_name,
      surname: user.family_name,
      mail: user.email,
      userPrincipalName: user.preferred_username
    });
  });
  app.post("/:tenant/oauth2/token", async (c) => {
    const contentType = c.req.header("Content-Type") ?? "";
    const rawText = await c.req.text();
    let body;
    if (contentType.includes("application/json")) {
      try {
        body = JSON.parse(rawText);
      } catch {
        body = {};
      }
    } else {
      body = Object.fromEntries(new URLSearchParams(rawText));
    }
    const resource = typeof body.resource === "string" ? body.resource : "";
    if (resource && !body.scope) {
      const normalized = resource.endsWith("/") ? resource : resource + "/";
      body.scope = normalized + ".default";
    }
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(body)) {
      if (key !== "resource" && typeof value === "string") {
        params.set(key, value);
      }
    }
    const v2Req = new Request(`${baseUrl}/oauth2/v2.0/token`, {
      method: "POST",
      headers: new Headers({
        "Content-Type": "application/x-www-form-urlencoded",
        ...c.req.header("Authorization") ? { Authorization: c.req.header("Authorization") } : {}
      }),
      body: params.toString()
    });
    return app.fetch(v2Req);
  });
  app.get("/v1.0/users/:id", (c) => {
    const userId = c.req.param("id");
    const user = ms.users.findOneBy("oid", userId);
    if (!user) {
      return c.json(
        {
          error: {
            code: "Request_ResourceNotFound",
            message: `Resource '${userId}' does not exist or one of its queried reference-property objects are not present.`
          }
        },
        404
      );
    }
    return c.json({
      "@odata.context": `${baseUrl}/v1.0/$metadata#users/$entity`,
      id: user.oid,
      displayName: user.name,
      givenName: user.given_name,
      surname: user.family_name,
      mail: user.email,
      userPrincipalName: user.preferred_username
    });
  });
  app.get("/oauth2/v2.0/logout", (c) => {
    const post_logout_redirect_uri = c.req.query("post_logout_redirect_uri");
    if (post_logout_redirect_uri) {
      const allClients = ms.oauthClients.all();
      if (allClients.length > 0) {
        const allowed = allClients.some((client) => matchesRedirectUri(post_logout_redirect_uri, client.redirect_uris));
        if (!allowed) {
          return c.text("Invalid post_logout_redirect_uri", 400);
        }
      }
      return c.redirect(post_logout_redirect_uri, 302);
    }
    return c.text("Logged out", 200);
  });
  app.post("/oauth2/v2.0/revoke", async (c) => {
    const contentType = c.req.header("Content-Type") ?? "";
    const rawText = await c.req.text();
    let token;
    if (contentType.includes("application/json")) {
      try {
        const parsed = JSON.parse(rawText);
        token = typeof parsed.token === "string" ? parsed.token : "";
      } catch {
        token = "";
      }
    } else {
      const params = new URLSearchParams(rawText);
      token = params.get("token") ?? "";
    }
    if (token && tokenMap) {
      tokenMap.delete(token);
    }
    if (token) {
      revokeAccessToken(store, token);
    }
    if (token) {
      getRefreshTokens(store).delete(token);
    }
    return c.body(null, 200);
  });
}
var DELTA_SECRET_KEY = "microsoft.mail.deltaSecret";
var DELTA_SEQ_KEY = "microsoft.mail.deltaSeq";
var SNAPSHOT_ACCESS_KEY = "microsoft.mail.deltaSnapshotAccess";
var TOMBSTONE_KEY = "microsoft.mail.tombstones";
var EVICTED_KEY = "microsoft.mail.evictedTombstones";
var SNAPSHOT_KEY = "microsoft.mail.deltaSnapshots";
var MAX_TOMBSTONES = 5e3;
var DELTA_SNAPSHOT_TTL_MS = 15 * 60 * 1e3;
var MAX_DELTA_SNAPSHOTS = 32;
var MAX_DELTA_SNAPSHOTS_PER_MAILBOX = 8;
var MAX_DELTA_SNAPSHOT_ENTRIES = 8e3;
var MAX_DELTA_SNAPSHOT_ENTRIES_PER_MAILBOX = 2e3;
var MAX_DELTA_SNAPSHOT_BYTES = 2 * 1024 * 1024;
var MAX_DELTA_SNAPSHOT_BYTES_PER_MAILBOX = 512 * 1024;
var DELTA_SNAPSHOT_ENTRY_OVERHEAD_BYTES = 128;
var DELTA_SNAPSHOT_BASE_BYTES = 256;
var MAX_REQUEST_BODY_BYTES = 10 * 1024 * 1024;
var MAX_ATTACHMENT_COUNT = 20;
var MAX_ATTACHMENT_BYTES = 3 * 1024 * 1024;
var MAX_ATTACHMENTS_TOTAL_BYTES = 6 * 1024 * 1024;
var MAX_FILTER_LENGTH = 512;
var MAX_FILTER_CLAUSES = 8;
var MAX_SUBJECT_LENGTH = 4e3;
var MailQueryError = class extends Error {
};
var MailPayloadError = class extends Error {
};
var WELL_KNOWN_FOLDERS = [
  { wellKnownName: "inbox", displayName: "Inbox" },
  { wellKnownName: "drafts", displayName: "Drafts" },
  { wellKnownName: "sentitems", displayName: "Sent Items" },
  { wellKnownName: "deleteditems", displayName: "Deleted Items" },
  { wellKnownName: "archive", displayName: "Archive" },
  { wellKnownName: "junkemail", displayName: "Junk Email" },
  { wellKnownName: "outbox", displayName: "Outbox" }
];
function mailboxKey(email) {
  return email.trim().toLowerCase();
}
function folderIdFor(user, seed) {
  return "AAMkAD" + createHash2("sha256").update(`${user.oid}:${seed}`).digest("base64url");
}
function newMessageId() {
  return "AAMkAD" + randomBytes2(30).toString("base64url");
}
function newChangeKey() {
  return randomBytes2(12).toString("base64url");
}
function newAttachmentId() {
  return "AAMkAD" + randomBytes2(18).toString("base64url");
}
function findUserForMailbox(ms, identifier) {
  const needle = mailboxKey(identifier);
  return ms.users.all().find(
    (user) => user.oid === identifier || mailboxKey(user.email) === needle || mailboxKey(user.preferred_username) === needle
  );
}
function findUserByAddress(ms, address) {
  const needle = mailboxKey(address);
  return ms.users.all().find((user) => mailboxKey(user.email) === needle);
}
function findUserByOid(ms, oid) {
  return ms.users.all().find((user) => user.oid === oid);
}
function foldersFor(ms, user) {
  return ms.mailFolders.findBy("user_email", user.email);
}
function ensureMailbox(ms, user) {
  if (foldersFor(ms, user).length > 0) return;
  for (const definition of WELL_KNOWN_FOLDERS) {
    ms.mailFolders.insert({
      user_email: user.email,
      folder_id: folderIdFor(user, definition.wellKnownName),
      display_name: definition.displayName,
      parent_folder_id: null,
      well_known_name: definition.wellKnownName
    });
  }
}
function findMailFolder(ms, user, folderIdOrName) {
  const folders = foldersFor(ms, user);
  const needle = folderIdOrName.trim();
  const byId = folders.find((folder) => folder.folder_id === needle);
  if (byId) return byId;
  const lower = needle.toLowerCase();
  return folders.find((folder) => folder.well_known_name?.toLowerCase() === lower);
}
function childFoldersOf(ms, parent) {
  return ms.mailFolders.findBy("user_email", parent.user_email).filter((folder) => folder.parent_folder_id === parent.folder_id);
}
function messagesInFolder(ms, folder) {
  return ms.messages.findBy("user_email", folder.user_email).filter((message) => message.folder_id === folder.folder_id);
}
function messagesFor(ms, user) {
  return ms.messages.findBy("user_email", user.email);
}
function createFolderRecord(ms, user, displayName, parent) {
  const seed = parent ? `${parent.folder_id}:${randomUUID2()}` : `custom:${randomUUID2()}`;
  return ms.mailFolders.insert({
    user_email: user.email,
    folder_id: folderIdFor(user, seed),
    display_name: displayName,
    parent_folder_id: parent?.folder_id ?? null,
    well_known_name: null
  });
}
function formatMailFolder(ms, folder, select = null) {
  const messages = messagesInFolder(ms, folder);
  const resource = {
    id: folder.folder_id,
    displayName: folder.display_name,
    parentFolderId: folder.parent_folder_id,
    childFolderCount: childFoldersOf(ms, folder).length,
    totalItemCount: messages.length,
    unreadItemCount: messages.filter((message) => !message.is_read).length
  };
  if (folder.well_known_name) {
    resource.wellKnownName = folder.well_known_name;
  }
  return applySelect(resource, select);
}
function formatRecipient(recipient) {
  return { emailAddress: { name: recipient.name, address: recipient.address } };
}
function formatAttachment(attachment) {
  return {
    "@odata.type": "#microsoft.graph.fileAttachment",
    id: attachment.attachment_id,
    name: attachment.name,
    contentType: attachment.content_type,
    size: attachment.size,
    isInline: attachment.is_inline,
    contentBytes: attachment.content_bytes
  };
}
function formatMessage(message, options = {}) {
  const resource = {
    "@odata.etag": `W/"${message.change_key}"`,
    id: message.graph_id,
    createdDateTime: message.created_at,
    lastModifiedDateTime: message.updated_at,
    receivedDateTime: message.received_at,
    sentDateTime: message.sent_at,
    hasAttachments: message.has_attachments,
    subject: message.subject,
    bodyPreview: message.body_preview,
    importance: message.importance,
    isDraft: message.is_draft,
    isRead: message.is_read,
    changeKey: message.change_key,
    internetMessageId: message.internet_message_id,
    conversationId: message.conversation_id,
    parentFolderId: message.folder_id,
    body: { contentType: message.body_content_type, content: message.body_content },
    from: { emailAddress: { name: message.from_name, address: message.from_address } },
    sender: { emailAddress: { name: message.from_name, address: message.from_address } },
    toRecipients: message.to_recipients.map(formatRecipient),
    ccRecipients: message.cc_recipients.map(formatRecipient),
    bccRecipients: message.bcc_recipients.map(formatRecipient)
  };
  if (options.includeAttachments) {
    resource.attachments = message.attachments.map(formatAttachment);
  }
  return applySelect(resource, options.select ?? null);
}
function applySelect(resource, select) {
  if (!select || select.length === 0) return resource;
  const selected = {};
  for (const field of select) {
    if (Object.hasOwn(resource, field)) {
      selected[field] = resource[field];
    }
  }
  selected.id = resource.id;
  return selected;
}
function parseSelect(raw) {
  if (!raw) return null;
  const fields = raw.split(",").map((field) => field.trim()).filter(Boolean);
  return fields.length > 0 ? fields : null;
}
function parseTop(raw, fallback) {
  const parsed = Number.parseInt(raw ?? "", 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return Math.min(parsed, 1e3);
}
function parseSkip(raw) {
  const parsed = Number.parseInt(raw ?? "", 10);
  if (!Number.isFinite(parsed) || parsed <= 0) return 0;
  return parsed;
}
var CLAUSE_PATTERN = /^([A-Za-z][A-Za-z0-9_.]*)\s+(eq|ne|ge|gt|le|lt)\s+([\s\S]+)$/;
var BOOLEAN_VALUE = /^(true|false)$/i;
var NUMBER_VALUE = /^-?\d+(?:\.\d+)?$/;
var DATE_VALUE = /^\d{4}-\d{2}-\d{2}/;
function splitFilterClauses(filter) {
  const clauses = [];
  let start = 0;
  let inQuote = false;
  for (let index = 0; index < filter.length; index += 1) {
    const char = filter[index];
    if (char === "'") {
      if (inQuote && filter[index + 1] === "'") {
        index += 1;
        continue;
      }
      inQuote = !inQuote;
      continue;
    }
    if (inQuote) continue;
    if ((char === " " || char === "	") && filter.slice(index, index + 5).toLowerCase() === " and ") {
      clauses.push(filter.slice(start, index));
      start = index + 5;
      index += 4;
    }
  }
  if (inQuote) throw new MailQueryError("Unterminated string literal.");
  clauses.push(filter.slice(start));
  return clauses;
}
function parseStringLiteral(value) {
  let body = "";
  for (let index = 1; index < value.length; index += 1) {
    const char = value[index];
    if (char !== "'") {
      body += char;
      continue;
    }
    if (value[index + 1] === "'") {
      body += "'";
      index += 1;
      continue;
    }
    const trailing = value.slice(index + 1).trim();
    if (trailing) throw new MailQueryError(`Unsupported text '${trailing}' after a string literal.`);
    return body;
  }
  throw new MailQueryError("Unterminated string literal.");
}
function parseLiteral(raw) {
  const value = raw.trim();
  if (!value) throw new MailQueryError("Missing comparison value.");
  if (value.startsWith("'")) return parseStringLiteral(value);
  if (BOOLEAN_VALUE.test(value)) return value.toLowerCase() === "true";
  if (NUMBER_VALUE.test(value)) return value;
  if (DATE_VALUE.test(value)) return value;
  throw new MailQueryError(`Unsupported comparison value '${value}'.`);
}
function compileClause(rawClause) {
  const clause = rawClause.trim();
  if (!clause) throw new MailQueryError("Empty filter clause.");
  const match = CLAUSE_PATTERN.exec(clause);
  if (!match) throw new MailQueryError(`Unsupported filter clause '${clause}'.`);
  const field = match[1].toLowerCase();
  const operator = match[2].toLowerCase();
  const value = parseLiteral(match[3]);
  if (field === "isread" || field === "isdraft" || field === "hasattachments") {
    if (typeof value !== "boolean") throw new MailQueryError(`'${match[1]}' requires a boolean value.`);
    if (operator !== "eq" && operator !== "ne") {
      throw new MailQueryError(`'${match[1]}' only supports eq and ne.`);
    }
    return (message) => {
      const actual = field === "isread" ? message.is_read : field === "isdraft" ? message.is_draft : message.has_attachments;
      return operator === "eq" ? actual === value : actual !== value;
    };
  }
  if (field === "receiveddatetime") {
    if (typeof value !== "string") throw new MailQueryError("'receivedDateTime' requires a date/time value.");
    const expected = Date.parse(value);
    if (Number.isNaN(expected)) throw new MailQueryError(`'${value}' is not a valid date/time value.`);
    return (message) => {
      const actual = Date.parse(message.received_at);
      if (Number.isNaN(actual)) return true;
      if (operator === "ge") return actual >= expected;
      if (operator === "gt") return actual > expected;
      if (operator === "le") return actual <= expected;
      if (operator === "lt") return actual < expected;
      if (operator === "ne") return actual !== expected;
      return actual === expected;
    };
  }
  if (field === "subject") {
    if (typeof value !== "string") throw new MailQueryError("'subject' requires a string value.");
    if (operator !== "eq" && operator !== "ne") throw new MailQueryError("'subject' only supports eq and ne.");
    return (message) => operator === "eq" ? message.subject === value : message.subject !== value;
  }
  throw new MailQueryError(`Unsupported filter field '${match[1]}'.`);
}
function parseMessageFilter(raw) {
  const filter = (raw ?? "").trim();
  if (!filter) return null;
  if (filter.length > MAX_FILTER_LENGTH) {
    throw new MailQueryError(`The filter is longer than ${MAX_FILTER_LENGTH} characters.`);
  }
  const clauses = splitFilterClauses(filter).map((clause) => clause.trim()).filter(Boolean);
  if (clauses.length === 0) throw new MailQueryError("The filter has no clauses.");
  if (clauses.length > MAX_FILTER_CLAUSES) {
    throw new MailQueryError(`The filter has more than ${MAX_FILTER_CLAUSES} clauses.`);
  }
  const predicates = clauses.map(compileClause);
  return (message) => predicates.every((predicate) => predicate(message));
}
var ORDER_BY_FIELDS = {
  receiveddatetime: "received_at",
  sentdatetime: "sent_at",
  subject: "subject",
  isread: "is_read"
};
function parseOrderBy(raw) {
  const value = (raw ?? "").trim();
  if (!value) return { field: "received_at", direction: -1 };
  if (value.includes(",")) throw new MailQueryError("Only one $orderby field is supported.");
  const parts = value.split(/\s+/);
  if (parts.length > 2) throw new MailQueryError(`Unsupported $orderby expression '${value}'.`);
  const field = ORDER_BY_FIELDS[parts[0].toLowerCase()];
  if (!field) throw new MailQueryError(`Unsupported $orderby field '${parts[0]}'.`);
  const rawDirection = (parts[1] ?? "desc").toLowerCase();
  if (rawDirection !== "asc" && rawDirection !== "desc") {
    throw new MailQueryError(`Unsupported $orderby direction '${parts[1]}'.`);
  }
  return { field, direction: rawDirection === "asc" ? 1 : -1 };
}
function sortMessages(messages, orderBy) {
  return [...messages].sort((left, right) => {
    let comparison;
    if (orderBy.field === "subject") {
      comparison = left.subject.localeCompare(right.subject);
    } else if (orderBy.field === "is_read") {
      comparison = Number(left.is_read) - Number(right.is_read);
    } else {
      comparison = Date.parse(left[orderBy.field]) - Date.parse(right[orderBy.field]) || 0;
    }
    if (comparison === 0) comparison = left.delta_seq - right.delta_seq;
    return comparison * orderBy.direction;
  });
}
function deltaSecret(store) {
  let secret = store.getData(DELTA_SECRET_KEY);
  if (!secret) {
    secret = randomBytes2(32).toString("hex");
    store.setData(DELTA_SECRET_KEY, secret);
  }
  return secret;
}
function currentDeltaSeq(store) {
  return store.getData(DELTA_SEQ_KEY) ?? 0;
}
function allocateDeltaSeq(store) {
  const next = currentDeltaSeq(store) + 1;
  store.setData(DELTA_SEQ_KEY, next);
  return next;
}
function encodeDeltaToken(store, token) {
  const body = Buffer.from(JSON.stringify(token), "utf8").toString("base64url");
  const signature = createHmac("sha256", deltaSecret(store)).update(body).digest("base64url");
  return `${body}.${signature}`;
}
function decodeDeltaToken(store, raw) {
  const separator = raw.lastIndexOf(".");
  if (separator <= 0) return null;
  const body = raw.slice(0, separator);
  const signature = raw.slice(separator + 1);
  if (!body || !signature) return null;
  const expected = createHmac("sha256", deltaSecret(store)).update(body).digest();
  const provided = Buffer.from(signature, "base64url");
  if (provided.length !== expected.length || !timingSafeEqual2(provided, expected)) return null;
  let parsed;
  try {
    parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return null;
  const token = parsed;
  if (token.version !== 2) return null;
  if (token.kind !== "delta" && token.kind !== "next") return null;
  if (typeof token.mailbox !== "string" || token.mailbox.length === 0) return null;
  if (typeof token.folder !== "string" || token.folder.length === 0) return null;
  if (typeof token.snapshot !== "string") return null;
  if (token.kind === "next" && token.snapshot.length === 0) return null;
  if (token.kind === "delta" && token.snapshot.length !== 0) return null;
  if (typeof token.cursor !== "number" || !Number.isInteger(token.cursor) || token.cursor < 0) return null;
  if (typeof token.offset !== "number" || !Number.isInteger(token.offset) || token.offset < 0) return null;
  if (typeof token.filter !== "string") return null;
  if (typeof token.select !== "string") return null;
  if (typeof token.expand !== "string") return null;
  if (typeof token.top !== "number" || !Number.isInteger(token.top) || token.top <= 0) return null;
  return {
    version: 2,
    kind: token.kind,
    mailbox: token.mailbox,
    folder: token.folder,
    snapshot: token.snapshot,
    offset: token.offset,
    cursor: token.cursor,
    filter: token.filter,
    select: token.select,
    expand: token.expand,
    top: token.top
  };
}
function deltaSnapshots(store) {
  const cutoff = Date.now() - DELTA_SNAPSHOT_TTL_MS;
  const stored = store.getData(SNAPSHOT_KEY) ?? /* @__PURE__ */ new Map();
  let changed = false;
  for (const [id, snapshot] of stored) {
    if (snapshot.created_at < cutoff) {
      stored.delete(id);
      changed = true;
    }
  }
  if ([...stored.values()].some((snapshot) => typeof snapshot.access_seq !== "number")) {
    const ordered = [...stored.values()].sort(
      (left, right) => left.created_at - right.created_at || left.id.localeCompare(right.id)
    );
    let next = nextSnapshotAccessSeq(store);
    for (const snapshot of ordered) {
      if (typeof snapshot.access_seq !== "number") snapshot.access_seq = next++;
    }
    store.setData(SNAPSHOT_ACCESS_KEY, next);
    changed = true;
  }
  if (changed || store.getData(SNAPSHOT_KEY) === void 0) store.setData(SNAPSHOT_KEY, stored);
  return stored;
}
function nextSnapshotAccessSeq(store) {
  const next = (store.getData(SNAPSHOT_ACCESS_KEY) ?? 0) + 1;
  store.setData(SNAPSHOT_ACCESS_KEY, next);
  return next;
}
function touchDeltaSnapshot(store, snapshot) {
  snapshot.access_seq = nextSnapshotAccessSeq(store);
  snapshot.last_used_at = Date.now();
}
function utf8Bytes(value) {
  return value ? Buffer.byteLength(value, "utf8") : 0;
}
function estimateDeltaSnapshotBytes(snapshot) {
  let bytes = DELTA_SNAPSHOT_BASE_BYTES;
  bytes += utf8Bytes(snapshot.mailbox);
  bytes += utf8Bytes(snapshot.folder);
  bytes += utf8Bytes(snapshot.filter);
  for (const entry of snapshot.entries) {
    bytes += DELTA_SNAPSHOT_ENTRY_OVERHEAD_BYTES + utf8Bytes(entry.graph_id);
  }
  return bytes;
}
function retainDeltaSnapshot(store, draft) {
  const snapshots = deltaSnapshots(store);
  const now = Date.now();
  const snapshot = {
    ...draft,
    id: randomUUID2(),
    created_at: now,
    last_used_at: now,
    access_seq: nextSnapshotAccessSeq(store)
  };
  const entries = snapshot.entries.length;
  const bytes = estimateDeltaSnapshotBytes(snapshot);
  if (entries > MAX_DELTA_SNAPSHOT_ENTRIES_PER_MAILBOX || bytes > MAX_DELTA_SNAPSHOT_BYTES_PER_MAILBOX) return null;
  if (entries > MAX_DELTA_SNAPSHOT_ENTRIES || bytes > MAX_DELTA_SNAPSHOT_BYTES) return null;
  const measured = [...snapshots.values()].map((candidate) => ({
    candidate,
    bytes: estimateDeltaSnapshotBytes(candidate),
    sameMailbox: candidate.mailbox === snapshot.mailbox
  }));
  let globalCount = measured.length + 1;
  let globalEntries = measured.reduce((total, item) => total + item.candidate.entries.length, entries);
  let globalBytes = measured.reduce((total, item) => total + item.bytes, bytes);
  let mailboxCount = measured.reduce((total, item) => total + (item.sameMailbox ? 1 : 0), 1);
  let mailboxEntries = measured.reduce(
    (total, item) => total + (item.sameMailbox ? item.candidate.entries.length : 0),
    entries
  );
  let mailboxBytes = measured.reduce((total, item) => total + (item.sameMailbox ? item.bytes : 0), bytes);
  const mailboxOverLimit = () => mailboxCount > MAX_DELTA_SNAPSHOTS_PER_MAILBOX || mailboxEntries > MAX_DELTA_SNAPSHOT_ENTRIES_PER_MAILBOX || mailboxBytes > MAX_DELTA_SNAPSHOT_BYTES_PER_MAILBOX;
  const globalOverLimit = () => globalCount > MAX_DELTA_SNAPSHOTS || globalEntries > MAX_DELTA_SNAPSHOT_ENTRIES || globalBytes > MAX_DELTA_SNAPSHOT_BYTES;
  const byAccess = (left, right) => (left.candidate.access_seq ?? 0) - (right.candidate.access_seq ?? 0);
  const mailboxCandidates = measured.filter((item) => item.sameMailbox).sort(byAccess);
  const globalCandidates = [...measured].sort(byAccess);
  const evict = (item) => {
    if (!snapshots.delete(item.candidate.id)) return;
    globalCount -= 1;
    globalEntries -= item.candidate.entries.length;
    globalBytes -= item.bytes;
    if (item.sameMailbox) {
      mailboxCount -= 1;
      mailboxEntries -= item.candidate.entries.length;
      mailboxBytes -= item.bytes;
    }
  };
  for (const item of mailboxCandidates) {
    if (!mailboxOverLimit()) break;
    evict(item);
  }
  for (const item of globalCandidates) {
    if (!globalOverLimit()) break;
    evict(item);
  }
  if (mailboxOverLimit() || globalOverLimit()) return null;
  snapshots.set(snapshot.id, snapshot);
  store.setData(SNAPSHOT_KEY, snapshots);
  return snapshot;
}
function findDeltaSnapshot(store, id) {
  if (!id) return void 0;
  const snapshots = deltaSnapshots(store);
  const snapshot = snapshots.get(id);
  if (!snapshot) return void 0;
  touchDeltaSnapshot(store, snapshot);
  store.setData(SNAPSHOT_KEY, snapshots);
  return snapshot;
}
function findReusableDeltaSnapshot(store, key) {
  const snapshots = deltaSnapshots(store);
  let reusable;
  for (const snapshot of snapshots.values()) {
    if (snapshot.mailbox !== key.mailbox || snapshot.folder !== key.folder) continue;
    if (snapshot.cursor !== key.cursor || snapshot.high_water !== key.highWater) continue;
    if (snapshot.initial !== key.initial || snapshot.filter !== key.filter) continue;
    if (!reusable || (snapshot.access_seq ?? 0) > (reusable.access_seq ?? 0)) reusable = snapshot;
  }
  return reusable;
}
function listTombstones(store) {
  return store.getData(TOMBSTONE_KEY) ?? [];
}
function evictedWatermarks(store) {
  return store.getData(EVICTED_KEY) ?? {};
}
function watermarkKey(userEmail, folderId) {
  return `${mailboxKey(userEmail)}|${folderId}`;
}
function evictedTombstoneSeq(store, userEmail, folderId) {
  return evictedWatermarks(store)[watermarkKey(userEmail, folderId)] ?? 0;
}
function recordTombstone(store, entry) {
  const tombstones = listTombstones(store);
  tombstones.push({
    seq: entry.seq ?? allocateDeltaSeq(store),
    user_email: entry.user_email,
    folder_id: entry.folder_id,
    graph_id: entry.graph_id
  });
  if (tombstones.length > MAX_TOMBSTONES) {
    const evicted = tombstones.splice(0, tombstones.length - MAX_TOMBSTONES);
    const watermarks = evictedWatermarks(store);
    for (const tombstone of evicted) {
      const key = watermarkKey(tombstone.user_email, tombstone.folder_id);
      watermarks[key] = Math.max(watermarks[key] ?? 0, tombstone.seq);
    }
    store.setData(EVICTED_KEY, watermarks);
  }
  store.setData(TOMBSTONE_KEY, tombstones);
}
function collectFolderChanges(ms, store, folder, cursor, highWater) {
  const live = messagesInFolder(ms, folder);
  const liveIds = new Set(live.map((message) => message.graph_id));
  const changes = [];
  for (const message of live) {
    if (message.delta_seq > cursor && message.delta_seq <= highWater) {
      changes.push({ kind: "message", seq: message.delta_seq, message });
    }
  }
  const folderOwner = mailboxKey(folder.user_email);
  for (const tombstone of listTombstones(store)) {
    if (tombstone.folder_id !== folder.folder_id) continue;
    if (mailboxKey(tombstone.user_email) !== folderOwner) continue;
    if (tombstone.seq <= cursor || tombstone.seq > highWater) continue;
    if (liveIds.has(tombstone.graph_id)) continue;
    changes.push({ kind: "removed", seq: tombstone.seq, graph_id: tombstone.graph_id });
  }
  changes.sort((left, right) => left.seq - right.seq);
  return changes;
}
function collectDeltaSnapshotEntries(ms, store, folder, options) {
  const entries = [];
  if (options.initial) {
    const messages = messagesInFolder(ms, folder).filter((message) => !options.filter || options.filter(message));
    for (const message of sortMessages(messages, { field: "received_at", direction: -1 })) {
      entries.push({ kind: "message", graph_id: message.graph_id, seq: message.delta_seq });
    }
  } else {
    const changes = collectFolderChanges(ms, store, folder, options.cursor, options.highWater);
    for (const change of changes) {
      if (change.kind === "removed") {
        entries.push({ kind: "removed", graph_id: change.graph_id, seq: change.seq });
      } else if (!options.filter || options.filter(change.message)) {
        entries.push({ kind: "message", graph_id: change.message.graph_id, seq: change.seq });
      }
    }
  }
  return entries;
}
function createDeltaSnapshot(ms, store, folder, options) {
  const reusable = findReusableDeltaSnapshot(store, {
    mailbox: options.mailbox,
    folder: folder.folder_id,
    cursor: options.cursor,
    highWater: options.highWater,
    initial: options.initial,
    filter: options.filterKey
  });
  if (reusable) {
    if (reusable.entries.length > options.pageSize) {
      touchDeltaSnapshot(store, reusable);
      store.setData(SNAPSHOT_KEY, deltaSnapshots(store));
    }
    return reusable;
  }
  const now = Date.now();
  const draft = {
    mailbox: options.mailbox,
    folder: folder.folder_id,
    high_water: options.highWater,
    cursor: options.cursor,
    filter: options.filterKey,
    initial: options.initial,
    entries: collectDeltaSnapshotEntries(ms, store, folder, options)
  };
  if (draft.entries.length <= options.pageSize) {
    return { ...draft, id: "", created_at: now, last_used_at: now };
  }
  return retainDeltaSnapshot(store, draft);
}
function formatSnapshotEntry(ms, user, folder, entry, options = {}) {
  const message = entry.kind === "message" ? messagesFor(ms, user).find((item) => item.graph_id === entry.graph_id) : void 0;
  if (!message || message.folder_id !== folder.folder_id) {
    return { id: entry.graph_id, "@removed": { reason: "deleted" } };
  }
  return formatMessage(message, options);
}
var ADDRESS_PATTERN = /^[^\s@<>()[\],;:"]+@[^\s@<>()[\],;:"]+$/;
var MEDIA_TYPE_PATTERN = /^[A-Za-z0-9!#$&^_.+-]+\/[A-Za-z0-9!#$&^_.+-]+$/;
var BASE64_PATTERN = /^[A-Za-z0-9+/]*={0,2}$/;
function isValidAddress(address) {
  if (!address || address.length > 320) return false;
  if (/[\x00-\x1f\x7f]/.test(address)) return false;
  return ADDRESS_PATTERN.test(address);
}
function parseMediaType(value) {
  const trimmed = value.trim();
  if (!MEDIA_TYPE_PATTERN.test(trimmed)) return null;
  return trimmed.toLowerCase();
}
function asRecord(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return void 0;
  return value;
}
function stringValue(value) {
  return typeof value === "string" ? value : void 0;
}
function parseRecipients(value) {
  if (value === void 0 || value === null) return [];
  if (!Array.isArray(value)) throw new MailPayloadError("Recipient collections must be arrays.");
  const recipients = [];
  for (const raw of value) {
    const record = asRecord(raw);
    if (!record) throw new MailPayloadError("Each recipient must be an object.");
    const addressRecord = asRecord(record.emailAddress) ?? record;
    const address = stringValue(addressRecord.address)?.trim() ?? "";
    if (!isValidAddress(address)) {
      throw new MailPayloadError(`The recipient address '${address}' is not a valid email address.`);
    }
    recipients.push({ name: stringValue(addressRecord.name)?.trim() ?? "", address });
  }
  return recipients;
}
function decodeCanonicalBase64(value) {
  const cleaned = value.replace(/\s+/g, "");
  if (cleaned.length % 4 !== 0) return null;
  if (cleaned.length === 0) return Buffer.alloc(0);
  if (!BASE64_PATTERN.test(cleaned)) return null;
  const bytes = Buffer.from(cleaned, "base64");
  if (bytes.toString("base64") !== cleaned) return null;
  return bytes;
}
function sanitizeAttachmentName(value) {
  const name = (value ?? "").replace(/[\x00-\x1f\x7f]/g, " ").replace(/[\r\n]/g, " ").trim();
  return name || "attachment";
}
function parseAttachments(value) {
  if (value === void 0 || value === null) return [];
  if (!Array.isArray(value)) throw new MailPayloadError("The attachments property must be an array.");
  if (value.length > MAX_ATTACHMENT_COUNT) {
    throw new MailPayloadError(`A message can carry at most ${MAX_ATTACHMENT_COUNT} attachments.`);
  }
  const attachments = [];
  let totalBytes = 0;
  for (const raw of value) {
    const record = asRecord(raw);
    if (!record) throw new MailPayloadError("Each attachment must be an object.");
    const name = sanitizeAttachmentName(stringValue(record.name));
    const rawType = stringValue(record.contentType);
    const contentType = rawType ? parseMediaType(rawType) : "application/octet-stream";
    if (!contentType) {
      throw new MailPayloadError(`The attachment contentType '${rawType}' is not a valid media type.`);
    }
    const encoded = stringValue(record.contentBytes);
    if (encoded === void 0) throw new MailPayloadError(`The attachment '${name}' is missing contentBytes.`);
    const bytes = decodeCanonicalBase64(encoded);
    if (!bytes) throw new MailPayloadError(`The attachment '${name}' contentBytes is not canonical base64.`);
    if (bytes.byteLength > MAX_ATTACHMENT_BYTES) {
      throw new MailPayloadError(`The attachment '${name}' is larger than ${MAX_ATTACHMENT_BYTES} bytes.`);
    }
    totalBytes += bytes.byteLength;
    if (totalBytes > MAX_ATTACHMENTS_TOTAL_BYTES) {
      throw new MailPayloadError(`The attachments total more than ${MAX_ATTACHMENTS_TOTAL_BYTES} bytes.`);
    }
    const contentId = stringValue(record.contentId)?.trim();
    if (contentId && /[\x00-\x1f\x7f<>]/.test(contentId)) {
      throw new MailPayloadError(`The attachment '${name}' has an invalid contentId.`);
    }
    attachments.push({
      attachment_id: stringValue(record.id) ?? newAttachmentId(),
      name,
      content_type: contentType,
      size: bytes.byteLength,
      content_bytes: bytes.toString("base64"),
      is_inline: record.isInline === true,
      content_id: contentId || null
    });
  }
  return attachments;
}
function normalizeSubject(value) {
  if (!value) return "";
  return value.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, "").slice(0, MAX_SUBJECT_LENGTH);
}
function normalizeImportance(value) {
  const importance = (value ?? "").trim().toLowerCase();
  return importance === "low" || importance === "high" ? importance : "normal";
}
function parseMessageInput(body) {
  const bodyRecord = asRecord(body.body);
  const contentType = stringValue(bodyRecord?.contentType) ?? stringValue(body.contentType) ?? "text";
  return {
    subject: normalizeSubject(stringValue(body.subject)),
    bodyContentType: contentType.toLowerCase() === "html" ? "html" : "text",
    bodyContent: stringValue(bodyRecord?.content) ?? stringValue(body.content) ?? "",
    to: parseRecipients(body.toRecipients),
    cc: parseRecipients(body.ccRecipients),
    bcc: parseRecipients(body.bccRecipients),
    attachments: parseAttachments(body.attachments),
    isRead: body.isRead === true,
    importance: normalizeImportance(stringValue(body.importance)),
    internetMessageId: stringValue(body.internetMessageId)
  };
}
var MAX_PREVIEW_LENGTH = 255;
var MAX_PREVIEW_SCAN_CHARS = 64 * 1024;
var PREVIEW_ENTITIES = /* @__PURE__ */ new Map([
  ["amp", "&"],
  ["apos", "'"],
  ["gt", ">"],
  ["lt", "<"],
  ["nbsp", " "],
  ["quot", '"']
]);
var PREVIEW_SKIPPED_ELEMENTS = /* @__PURE__ */ new Set(["script", "style"]);
var MAX_ENTITY_NAME_CHARS = 10;
var MAX_TAG_NAME_CHARS = 16;
var DECIMAL_DIGITS = /^[0-9]+$/;
var HEX_DIGITS = /^[0-9a-fA-F]+$/;
function isPreviewWhitespace(code) {
  return code >= 9 && code <= 13 || code === 32 || code === 160 || code === 5760 || code >= 8192 && code <= 8202 || code === 8232 || code === 8233 || code === 8239 || code === 8287 || code === 12288 || code === 65279;
}
function isTagNameChar(code) {
  return code >= 97 && code <= 122 || code >= 65 && code <= 90 || code >= 48 && code <= 57 || code === 45 || code === 58;
}
function isTagOpening(content, index, end) {
  if (index + 1 >= end) return false;
  const code = content.charCodeAt(index + 1);
  if (code === 47 || code === 33 || code === 63) return true;
  return code >= 97 && code <= 122 || code >= 65 && code <= 90;
}
function decodePreviewEntity(name) {
  if (name.length < 2) return void 0;
  if (name[0] !== "#") return PREVIEW_ENTITIES.get(name);
  const hex = name[1] === "x" || name[1] === "X";
  const digits = name.slice(hex ? 2 : 1);
  if (digits.length === 0 || digits.length > 8) return void 0;
  if (!(hex ? HEX_DIGITS : DECIMAL_DIGITS).test(digits)) return void 0;
  const code = Number.parseInt(digits, hex ? 16 : 10);
  if (!Number.isFinite(code) || code <= 0 || code > 1114111) return void 0;
  if (code >= 55296 && code <= 57343) return void 0;
  return String.fromCodePoint(code);
}
function readPreviewEntity(content, start, end) {
  const stop = Math.min(end, start + MAX_ENTITY_NAME_CHARS + 2);
  for (let index = start + 1; index < stop; index += 1) {
    const code = content.charCodeAt(index);
    if (code === 59) {
      const value = decodePreviewEntity(content.slice(start + 1, index));
      return value === void 0 ? null : { value, next: index + 1 };
    }
    if (code === 38 || code === 60 || isPreviewWhitespace(code)) return null;
  }
  return null;
}
function previewBody(contentType, content) {
  const html = contentType === "html";
  const limit = Math.min(content.length, MAX_PREVIEW_SCAN_CHARS);
  const preview = [];
  let previewLength = 0;
  let pendingSpace = false;
  let inTag = false;
  let tagName = "";
  let tagNameDone = true;
  let tagClosing = false;
  let tagSelfClosing = false;
  let skippingElement = null;
  const appendText = (text) => {
    for (const ch of text) {
      if (isPreviewWhitespace(ch.charCodeAt(0))) {
        if (previewLength > 0) pendingSpace = true;
        continue;
      }
      if (previewLength + (pendingSpace ? 1 : 0) + ch.length > MAX_PREVIEW_LENGTH) return;
      if (pendingSpace) {
        preview.push(" ");
        previewLength += 1;
      }
      pendingSpace = false;
      preview.push(ch);
      previewLength += ch.length;
    }
  };
  for (let index = 0; index < limit; index += 1) {
    if (previewLength >= MAX_PREVIEW_LENGTH) break;
    const code = content.codePointAt(index) ?? 0;
    const ch = code > 65535 ? content.slice(index, index + 2) : content[index];
    if (code > 65535) index += 1;
    if (inTag) {
      if (tagNameDone) {
        const close = content.indexOf(">", index);
        if (close === -1 || close >= limit) break;
        if (close > index) {
          tagSelfClosing = content.charCodeAt(close - 1) === 47;
          index = close - 1;
          continue;
        }
      }
      if (ch === ">") {
        inTag = false;
        const name = tagName.toLowerCase();
        if (skippingElement === null) {
          if (previewLength > 0) pendingSpace = true;
          if (!tagClosing && !tagSelfClosing && PREVIEW_SKIPPED_ELEMENTS.has(name)) {
            skippingElement = name;
          }
        } else if (tagClosing && name === skippingElement) {
          skippingElement = null;
          if (previewLength > 0) pendingSpace = true;
        }
        tagName = "";
        tagNameDone = true;
        tagClosing = false;
        tagSelfClosing = false;
        continue;
      }
      if (!tagNameDone && tagName.length === 0 && !tagClosing && ch === "/") {
        tagClosing = true;
        continue;
      }
      if (!tagNameDone) {
        if (!isTagNameChar(ch.charCodeAt(0))) {
          tagNameDone = true;
        } else if (tagName.length < MAX_TAG_NAME_CHARS) {
          tagName += ch;
          tagSelfClosing = false;
          continue;
        }
      }
      tagSelfClosing = ch === "/";
      continue;
    }
    if (html && ch === "<" && isTagOpening(content, index, limit)) {
      inTag = true;
      tagName = "";
      tagNameDone = false;
      tagClosing = false;
      tagSelfClosing = false;
      continue;
    }
    if (skippingElement !== null) continue;
    if (html && ch === "&") {
      const entity = readPreviewEntity(content, index, limit);
      if (entity) {
        appendText(entity.value);
        index = entity.next - 1;
        continue;
      }
    }
    appendText(ch);
  }
  return preview.join("");
}
function cloneAttachments(attachments) {
  return attachments.map((attachment) => ({ ...attachment, attachment_id: newAttachmentId() }));
}
function insertMessage(ms, store, user, folder, input) {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const from = input.envelopeFrom ?? { name: user.name, address: user.email };
  return ms.messages.insert({
    user_email: user.email,
    graph_id: newMessageId(),
    folder_id: folder.folder_id,
    change_key: newChangeKey(),
    delta_seq: allocateDeltaSeq(store),
    internet_message_id: input.internetMessageId ?? `<${randomUUID2()}@emulate.local>`,
    conversation_id: randomUUID2(),
    subject: input.subject,
    body_content_type: input.bodyContentType,
    body_content: input.bodyContent,
    body_preview: previewBody(input.bodyContentType, input.bodyContent),
    from_name: from.name,
    from_address: from.address,
    to_recipients: input.to,
    cc_recipients: input.cc,
    bcc_recipients: input.bcc,
    received_at: input.receivedAt ?? now,
    sent_at: input.sentAt ?? now,
    is_read: input.isRead,
    is_draft: input.isDraft ?? false,
    has_attachments: input.attachments.length > 0,
    importance: input.importance,
    attachments: input.attachments
  });
}
function updateMessage(ms, store, message, patch) {
  const updated = ms.messages.update(message.id, {
    ...patch,
    change_key: newChangeKey(),
    delta_seq: allocateDeltaSeq(store)
  });
  if (!updated) {
    throw new Error(`Microsoft message ${message.graph_id} disappeared while updating`);
  }
  return updated;
}
function moveMessage(ms, store, message, destination) {
  recordTombstone(store, {
    user_email: message.user_email,
    folder_id: message.folder_id,
    graph_id: message.graph_id
  });
  return updateMessage(ms, store, message, { folder_id: destination.folder_id });
}
function sendDraft(ms, store, user, destination, message) {
  const settled = updateMessage(ms, store, message, {
    from_name: user.name,
    from_address: user.email,
    is_draft: false,
    sent_at: (/* @__PURE__ */ new Date()).toISOString()
  });
  return moveMessage(ms, store, settled, destination);
}
function removeMessage(ms, store, message) {
  recordTombstone(store, {
    user_email: message.user_email,
    folder_id: message.folder_id,
    graph_id: message.graph_id
  });
  ms.messages.delete(message.id);
}
function deliverMessage(ms, store, message) {
  const recipients = [...message.to_recipients, ...message.cc_recipients, ...message.bcc_recipients];
  const delivered = /* @__PURE__ */ new Set();
  const envelopeFrom = { name: message.from_name, address: message.from_address };
  for (const recipient of recipients) {
    const key = mailboxKey(recipient.address);
    if (delivered.has(key)) continue;
    const target = findUserByAddress(ms, recipient.address);
    if (!target) continue;
    delivered.add(key);
    ensureMailbox(ms, target);
    const inbox = findMailFolder(ms, target, "inbox");
    if (!inbox) continue;
    insertMessage(ms, store, target, inbox, {
      subject: message.subject,
      bodyContentType: message.body_content_type,
      bodyContent: message.body_content,
      to: message.to_recipients,
      cc: message.cc_recipients,
      bcc: [],
      attachments: cloneAttachments(message.attachments),
      isRead: false,
      isDraft: false,
      receivedAt: (/* @__PURE__ */ new Date()).toISOString(),
      sentAt: message.sent_at,
      importance: message.importance,
      envelopeFrom
    });
  }
}
var CRLF = "\r\n";
var ATTR_CHARS = /[A-Za-z0-9!#$&+.^_`|~-]/;
var DISPLAY_SPECIALS = /[()<>@,;:\\".[\]]/;
function wellFormed(value) {
  let output = "";
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code >= 55296 && code <= 56319) {
      const next = value.charCodeAt(index + 1);
      if (next >= 56320 && next <= 57343) {
        output += value[index] + value[index + 1];
        index += 1;
      } else {
        output += "\uFFFD";
      }
      continue;
    }
    if (code >= 56320 && code <= 57343) {
      output += "\uFFFD";
      continue;
    }
    output += value[index];
  }
  return output;
}
function sanitizeHeaderValue(value) {
  return wellFormed(value).replace(/[\x00-\x1f\x7f]/g, " ").replace(/\s+/g, " ").trim();
}
function encodeHeaderText(value) {
  const clean = sanitizeHeaderValue(value);
  if (/^[\x20-\x7e]*$/.test(clean)) return clean;
  const words = [];
  let current = "";
  for (const char of wellFormed(clean)) {
    if (current && Buffer.byteLength(current + char, "utf8") > 45) {
      words.push(current);
      current = "";
    }
    current += char;
  }
  if (current) words.push(current);
  return words.map((word) => `=?UTF-8?B?${Buffer.from(word, "utf8").toString("base64")}?=`).join(`${CRLF} `);
}
function quoteDisplayName(name) {
  const clean = sanitizeHeaderValue(name);
  if (!clean) return null;
  if (/[^\x20-\x7e]/.test(clean)) return encodeHeaderText(clean);
  if (DISPLAY_SPECIALS.test(clean)) return `"${clean.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
  return clean;
}
function formatAddress(name, address) {
  if (!isValidAddress(address)) return null;
  const display = quoteDisplayName(name);
  return display ? `${display} <${address}>` : `<${address}>`;
}
function formatAddressList(recipients) {
  const formatted = recipients.map((recipient) => formatAddress(recipient.name, recipient.address)).filter((value) => value !== null);
  return formatted.join(", ");
}
function sanitizeParameterValue(value) {
  return wellFormed(value).replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
}
function encodeExtendedValue(value) {
  let encoded = "";
  for (const byte of Buffer.from(wellFormed(value), "utf8")) {
    const char = String.fromCharCode(byte);
    encoded += ATTR_CHARS.test(char) ? char : `%${byte.toString(16).toUpperCase().padStart(2, "0")}`;
  }
  return encoded;
}
function serializeParameter(name, value) {
  const parts = [`${name}="${sanitizeParameterValue(value)}"`];
  if (/[^\x20-\x7e]/.test(value)) {
    parts.push(`${name}*=UTF-8''${encodeExtendedValue(value)}`);
  }
  return parts.join("; ");
}
function wrapBase64(value) {
  const chunks = value.match(/.{1,76}/g);
  return chunks ? chunks.join(CRLF) : "";
}
function canonicalBase64(value) {
  const bytes = decodeCanonicalBase64(value);
  return bytes ? bytes.toString("base64") : "";
}
function normalizeBody(value) {
  return value.replace(/\r\n/g, "\n").replace(/\r/g, "\n").split("\n").join(CRLF);
}
function formatDate(value) {
  const parsed = new Date(value);
  return (Number.isNaN(parsed.getTime()) ? /* @__PURE__ */ new Date() : parsed).toUTCString();
}
function buildRawMimeMessage(message) {
  const contentType = message.body_content_type === "html" ? "text/html" : "text/plain";
  const to = formatAddressList(message.to_recipients) || "undisclosed-recipients:;";
  const cc = formatAddressList(message.cc_recipients);
  const from = formatAddress(message.from_name, message.from_address);
  const headers = [
    `Date: ${formatDate(message.sent_at)}`,
    ...from ? [`From: ${from}`] : [],
    `To: ${to}`,
    ...cc ? [`Cc: ${cc}`] : [],
    `Subject: ${encodeHeaderText(message.subject)}`,
    `Message-ID: ${sanitizeHeaderValue(message.internet_message_id)}`,
    "MIME-Version: 1.0"
  ];
  const body = normalizeBody(message.body_content);
  if (message.attachments.length === 0) {
    const lines2 = [...headers, `Content-Type: ${contentType}; charset="utf-8"`, "Content-Transfer-Encoding: 8bit", ""];
    return Buffer.from(lines2.join(CRLF) + CRLF + body + CRLF, "utf8");
  }
  const boundary = `----=_emulate_${randomBytes2(12).toString("hex")}`;
  const lines = [...headers, `Content-Type: multipart/mixed; ${serializeParameter("boundary", boundary)}`, ""];
  lines.push(`--${boundary}`);
  lines.push(`Content-Type: ${contentType}; charset="utf-8"`);
  lines.push("Content-Transfer-Encoding: 8bit");
  lines.push("");
  lines.push(body);
  for (const attachment of message.attachments) {
    const disposition = attachment.is_inline ? "inline" : "attachment";
    const partType = parseMediaType(attachment.content_type) ?? "application/octet-stream";
    lines.push(`--${boundary}`);
    lines.push(`Content-Type: ${partType}; ${serializeParameter("name", attachment.name)}`);
    lines.push("Content-Transfer-Encoding: base64");
    lines.push(`Content-Disposition: ${disposition}; ${serializeParameter("filename", attachment.name)}`);
    if (attachment.content_id) {
      lines.push(`Content-ID: <${sanitizeHeaderValue(attachment.content_id)}>`);
    }
    lines.push("");
    lines.push(wrapBase64(canonicalBase64(attachment.content_bytes)));
  }
  lines.push(`--${boundary}--`);
  return Buffer.from(lines.join(CRLF) + CRLF, "utf8");
}
var DELEGATED_SCOPES = {
  read: ["mail.read", "mail.readwrite", "mail.read.shared", "mail.readwrite.shared"],
  write: ["mail.readwrite", "mail.readwrite.shared"],
  send: ["mail.send", "mail.send.shared"]
};
var APPLICATION_ROLES = {
  read: ["mail.read", "mail.readwrite"],
  write: ["mail.readwrite"],
  send: ["mail.send"]
};
function graphError(c, status, code, message) {
  return c.json({ error: { code, message } }, status);
}
function accessDenied(c, message = "Access is denied. Check credentials and try again.") {
  return graphError(c, 403, "ErrorAccessDenied", message);
}
function invalidToken(c, message = "The access token is invalid.") {
  return graphError(c, 401, "InvalidAuthenticationToken", message);
}
function invalidDeltaToken(c, message) {
  return graphError(c, 400, "InvalidDeltaToken", message);
}
function syncStateNotFound(c, message) {
  return graphError(c, 410, "SyncStateNotFound", message);
}
function deltaRoundTooLarge(c, message) {
  return graphError(c, 422, "DeltaRoundTooLarge", message);
}
function bearerToken(c) {
  const header = (c.req.header("Authorization") ?? "").trim();
  const match = /^(?:Bearer|token)\s+(.+)$/i.exec(header);
  return match ? match[1].trim() : "";
}
function delegatedScopesAllow(scopes, operation) {
  const granted = scopes.map(canonicalScope);
  return DELEGATED_SCOPES[operation].some((scope) => granted.includes(scope));
}
function applicationRolesAllow(roles, operation) {
  const granted = roles.map(canonicalScope);
  return APPLICATION_ROLES[operation].some((role) => granted.includes(role));
}
function authorize(c, ms, store, operation) {
  const presented = bearerToken(c);
  if (!presented) return invalidToken(c, "Access token is empty.");
  const token = findAccessToken(store, presented);
  if (!token) return invalidToken(c);
  const requested = (c.req.param("userId") || "me").trim();
  if (token.tokenType === "application") {
    const client = ms.oauthClients.findOneBy("client_id", token.clientId);
    if (!client) {
      return accessDenied(c, "Application tokens require a registered client with a mail app role.");
    }
    if (!applicationRolesAllow(token.roles, operation)) {
      return accessDenied(c, "The application is not granted a mail app role for this operation.");
    }
    if (requested.toLowerCase() === "me") {
      return graphError(c, 400, "BadRequest", "This API is not supported for application-only tokens.");
    }
    const user2 = findUserForMailbox(ms, requested);
    if (!user2) {
      return graphError(c, 404, "Request_ResourceNotFound", `Resource '${requested}' does not exist.`);
    }
    return { token, user: user2 };
  }
  if (!delegatedScopesAllow(token.scopes, operation)) {
    return accessDenied(c, "The access token does not carry a mail scope for this operation.");
  }
  const signedIn = token.userOid ? findUserByOid(ms, token.userOid) : void 0;
  if (!signedIn) return invalidToken(c);
  if (requested.toLowerCase() === "me") return { token, user: signedIn };
  const user = findUserForMailbox(ms, requested);
  if (!user) {
    return graphError(c, 404, "Request_ResourceNotFound", `Resource '${requested}' does not exist.`);
  }
  if (user.oid !== signedIn.oid) {
    return accessDenied(c);
  }
  return { token, user };
}
function resolveFolder(c, ms, user) {
  const folder = findMailFolder(ms, user, c.req.param("folderId") ?? "");
  if (!folder) {
    return graphError(c, 404, "ErrorItemNotFound", "The specified object was not found in the store.");
  }
  return folder;
}
function findMessage(ms, user, messageId) {
  return ms.messages.findBy("user_email", user.email).find((message) => message.graph_id === messageId);
}
function expandAttachments(c) {
  const expand = new URL(c.req.url).searchParams.get("$expand") ?? "";
  return expand.split(",").map((value) => value.trim().toLowerCase()).some((value) => value === "attachments" || value.startsWith("attachments("));
}
function queryFailure(c, parameter, error) {
  if (error instanceof MailQueryError || error instanceof MailPayloadError) {
    return graphError(c, 400, "BadRequest", `Invalid ${parameter}: ${error.message}`);
  }
  throw error;
}
function payloadFailure(c, error) {
  if (error instanceof MailPayloadError) {
    return graphError(c, 400, "BadRequest", error.message);
  }
  throw error;
}
function payloadTooLarge(c) {
  return graphError(c, 413, "RequestEntityTooLarge", "The request body is too large.");
}
async function readCappedText(c) {
  const declared = Number(c.req.header("Content-Length") ?? "");
  if (Number.isFinite(declared) && declared > MAX_REQUEST_BODY_BYTES) return payloadTooLarge(c);
  const stream = c.req.raw.body;
  if (!stream) return "";
  const reader = stream.getReader();
  const chunks = [];
  let total = 0;
  for (; ; ) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    total += value.byteLength;
    if (total > MAX_REQUEST_BODY_BYTES) {
      await reader.cancel().catch(() => void 0);
      return payloadTooLarge(c);
    }
    chunks.push(Buffer.from(value));
  }
  return Buffer.concat(chunks).toString("utf8");
}
async function readJsonBody(c) {
  const text = await readCappedText(c);
  if (text instanceof Response) return text;
  if (!text.trim()) return {};
  try {
    const parsed = JSON.parse(text);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed;
    }
  } catch {
  }
  return {};
}
function asRecord2(value) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return void 0;
  return value;
}
function literalDollar(url) {
  return url.replace(/%24/g, "$");
}
function withCursorParameter(rawUrl, name, value) {
  const url = new URL(rawUrl);
  url.searchParams.delete("$deltatoken");
  url.searchParams.delete("$skiptoken");
  url.searchParams.delete("$skip");
  url.searchParams.set(name, value);
  return literalDollar(url.toString());
}
function hasRecipients(message) {
  return message.to_recipients.length + message.cc_recipients.length + message.bcc_recipients.length > 0;
}
function mailRoutes({ app, store, baseUrl }) {
  const ms = getMicrosoftStore(store);
  for (const prefix of ["/v1.0/me", "/v1.0/users/:userId"]) {
    app.get(`${prefix}/mailFolders`, (c) => {
      const auth = authorize(c, ms, store, "read");
      if (auth instanceof Response) return auth;
      const user = auth.user;
      ensureMailbox(ms, user);
      const url = new URL(c.req.url);
      const top = parseTop(url.searchParams.get("$top"), 100);
      const select = parseSelect(url.searchParams.get("$select"));
      const folders = foldersFor(ms, user).filter((folder) => folder.parent_folder_id === null).sort((left, right) => left.display_name.localeCompare(right.display_name));
      return c.json({
        "@odata.context": `${baseUrl}/v1.0/$metadata#users('${user.email}')/mailFolders`,
        value: folders.slice(0, top).map((folder) => formatMailFolder(ms, folder, select))
      });
    });
    app.post(`${prefix}/mailFolders`, async (c) => {
      const auth = authorize(c, ms, store, "write");
      if (auth instanceof Response) return auth;
      const user = auth.user;
      ensureMailbox(ms, user);
      const body = await readJsonBody(c);
      if (body instanceof Response) return body;
      const displayName = typeof body.displayName === "string" ? body.displayName.trim() : "";
      if (!displayName) {
        return graphError(c, 400, "BadRequest", "The request body must contain a displayName property.");
      }
      let parent = null;
      if (typeof body.parentFolderId === "string" && body.parentFolderId.trim()) {
        const found = findMailFolder(ms, user, body.parentFolderId);
        if (!found) {
          return graphError(c, 404, "ErrorItemNotFound", "The specified parent folder was not found in the store.");
        }
        parent = found;
      }
      const folder = createFolderRecord(ms, user, displayName, parent);
      return c.json(
        {
          "@odata.context": `${baseUrl}/v1.0/$metadata#users('${user.email}')/mailFolders/$entity`,
          ...formatMailFolder(ms, folder)
        },
        201
      );
    });
    app.get(`${prefix}/mailFolders/:folderId`, (c) => {
      const auth = authorize(c, ms, store, "read");
      if (auth instanceof Response) return auth;
      const user = auth.user;
      ensureMailbox(ms, user);
      const folder = resolveFolder(c, ms, user);
      if (folder instanceof Response) return folder;
      const select = parseSelect(new URL(c.req.url).searchParams.get("$select"));
      return c.json({
        "@odata.context": `${baseUrl}/v1.0/$metadata#users('${user.email}')/mailFolders/$entity`,
        ...formatMailFolder(ms, folder, select)
      });
    });
    app.get(`${prefix}/mailFolders/:folderId/childFolders`, (c) => {
      const auth = authorize(c, ms, store, "read");
      if (auth instanceof Response) return auth;
      const user = auth.user;
      ensureMailbox(ms, user);
      const folder = resolveFolder(c, ms, user);
      if (folder instanceof Response) return folder;
      const url = new URL(c.req.url);
      const top = parseTop(url.searchParams.get("$top"), 100);
      const select = parseSelect(url.searchParams.get("$select"));
      const children = childFoldersOf(ms, folder).sort(
        (left, right) => left.display_name.localeCompare(right.display_name)
      );
      return c.json({
        "@odata.context": `${baseUrl}/v1.0/$metadata#users('${user.email}')/mailFolders('${folder.folder_id}')/childFolders`,
        value: children.slice(0, top).map((child) => formatMailFolder(ms, child, select))
      });
    });
    app.get(`${prefix}/mailFolders/:folderId/messages`, (c) => {
      const auth = authorize(c, ms, store, "read");
      if (auth instanceof Response) return auth;
      const user = auth.user;
      ensureMailbox(ms, user);
      const folder = resolveFolder(c, ms, user);
      if (folder instanceof Response) return folder;
      const url = new URL(c.req.url);
      const top = parseTop(url.searchParams.get("$top"), 10);
      const skip = parseSkip(url.searchParams.get("$skip"));
      const select = parseSelect(url.searchParams.get("$select"));
      const filterRaw = url.searchParams.get("$filter");
      const includeAttachments = expandAttachments(c);
      let filter;
      try {
        filter = parseMessageFilter(filterRaw);
      } catch (error) {
        return queryFailure(c, "$filter", error);
      }
      let orderBy;
      try {
        orderBy = parseOrderBy(url.searchParams.get("$orderby"));
      } catch (error) {
        return queryFailure(c, "$orderby", error);
      }
      const matching = sortMessages(
        messagesInFolder(ms, folder).filter((message) => !filter || filter(message)),
        orderBy
      );
      const page = matching.slice(skip, skip + top);
      const envelope = {
        "@odata.context": `${baseUrl}/v1.0/$metadata#users('${user.email}')/mailFolders('${folder.folder_id}')/messages`,
        value: page.map((message) => formatMessage(message, { select, includeAttachments }))
      };
      if (skip + top < matching.length) {
        const next = new URL(c.req.url);
        next.searchParams.set("$skip", String(skip + top));
        envelope["@odata.nextLink"] = literalDollar(next.toString());
      }
      return c.json(envelope);
    });
    app.get(`${prefix}/mailFolders/:folderId/messages/delta`, (c) => {
      const auth = authorize(c, ms, store, "read");
      if (auth instanceof Response) return auth;
      const user = auth.user;
      ensureMailbox(ms, user);
      const folder = resolveFolder(c, ms, user);
      if (folder instanceof Response) return folder;
      const url = new URL(c.req.url);
      const hasDeltaToken = url.searchParams.has("$deltatoken");
      const hasSkipToken = url.searchParams.has("$skiptoken");
      const deltaTokenValue = (url.searchParams.get("$deltatoken") ?? "").trim();
      const skipTokenValue = (url.searchParams.get("$skiptoken") ?? "").trim();
      if (hasDeltaToken && hasSkipToken) {
        return invalidDeltaToken(c, "Provide either $deltatoken or $skiptoken, not both.");
      }
      if (hasDeltaToken && !deltaTokenValue) return invalidDeltaToken(c, "The $deltatoken parameter is empty.");
      if (hasSkipToken && !skipTokenValue) return invalidDeltaToken(c, "The $skiptoken parameter is empty.");
      const top = parseTop(url.searchParams.get("$top"), 100);
      const select = parseSelect(url.searchParams.get("$select"));
      const includeAttachments = expandAttachments(c);
      const filterRaw = url.searchParams.get("$filter");
      let filter;
      try {
        filter = parseMessageFilter(filterRaw);
      } catch (error) {
        return queryFailure(c, "$filter", error);
      }
      const binding = {
        filter: (filterRaw ?? "").trim(),
        select: (select ?? []).join(","),
        expand: includeAttachments ? "attachments" : "",
        top
      };
      const rawToken = hasDeltaToken ? deltaTokenValue : hasSkipToken ? skipTokenValue : "";
      let cursor = 0;
      let offset = 0;
      let snapshot;
      if (rawToken) {
        const token = decodeDeltaToken(store, rawToken);
        if (!token) return invalidDeltaToken(c, "The delta token is invalid.");
        if (hasSkipToken && token.kind !== "next") {
          return invalidDeltaToken(c, "The $skiptoken value is not a continuation token.");
        }
        if (hasDeltaToken && token.kind !== "delta") {
          return invalidDeltaToken(c, "The $deltatoken value is not a delta token.");
        }
        if (token.mailbox !== user.oid) {
          return syncStateNotFound(c, "The delta token is no longer valid for this mailbox.");
        }
        if (token.folder !== folder.folder_id) {
          return syncStateNotFound(c, "The delta token is no longer valid for this folder.");
        }
        if (token.filter !== binding.filter || token.select !== binding.select || token.expand !== binding.expand || token.kind === "next" && token.top !== binding.top) {
          return invalidDeltaToken(c, "The delta token does not match the query parameters.");
        }
        if (token.cursor < evictedTombstoneSeq(store, user.email, folder.folder_id)) {
          return syncStateNotFound(c, "The delta token predates the change history that is still available.");
        }
        cursor = token.cursor;
        if (token.kind === "next") {
          snapshot = findDeltaSnapshot(store, token.snapshot);
          if (!snapshot) return syncStateNotFound(c, "The delta continuation token has expired.");
          offset = token.offset;
        }
      }
      if (!snapshot) {
        const created = createDeltaSnapshot(ms, store, folder, {
          mailbox: user.oid,
          cursor,
          highWater: currentDeltaSeq(store),
          initial: !rawToken,
          filter,
          filterKey: binding.filter,
          pageSize: top
        });
        if (!created) {
          return deltaRoundTooLarge(
            c,
            "This delta round holds more changes than the emulator retains for one mailbox, so it cannot be paged. Narrow the round with a $filter, or page through the folder with GET /v1.0/me/mailFolders/{folderId}/messages, then start a new sync."
          );
        }
        snapshot = created;
        offset = 0;
      }
      const page = snapshot.entries.slice(offset, offset + top);
      const envelope = {
        "@odata.context": `${baseUrl}/v1.0/$metadata#Collection(microsoft.graph.message)`,
        value: page.map((entry) => formatSnapshotEntry(ms, user, folder, entry, { select, includeAttachments }))
      };
      const nextOffset = offset + top;
      const common = {
        version: 2,
        mailbox: user.oid,
        folder: folder.folder_id,
        cursor: snapshot.high_water,
        ...binding
      };
      if (nextOffset < snapshot.entries.length) {
        const nextToken = {
          ...common,
          kind: "next",
          snapshot: snapshot.id,
          offset: nextOffset
        };
        envelope["@odata.nextLink"] = withCursorParameter(c.req.url, "$skiptoken", encodeDeltaToken(store, nextToken));
      } else {
        const deltaLink = {
          ...common,
          kind: "delta",
          snapshot: "",
          offset: 0
        };
        envelope["@odata.deltaLink"] = withCursorParameter(
          c.req.url,
          "$deltatoken",
          encodeDeltaToken(store, deltaLink)
        );
      }
      return c.json(envelope);
    });
    app.get(`${prefix}/messages/:messageId`, (c) => {
      const auth = authorize(c, ms, store, "read");
      if (auth instanceof Response) return auth;
      const user = auth.user;
      ensureMailbox(ms, user);
      const message = findMessage(ms, user, c.req.param("messageId") ?? "");
      if (!message) {
        return graphError(c, 404, "ErrorItemNotFound", "The specified object was not found in the store.");
      }
      const select = parseSelect(new URL(c.req.url).searchParams.get("$select"));
      return c.json({
        "@odata.context": `${baseUrl}/v1.0/$metadata#users('${user.email}')/messages/$entity`,
        ...formatMessage(message, { select, includeAttachments: expandAttachments(c) })
      });
    });
    app.get(`${prefix}/messages/:messageId/$value`, (c) => {
      const auth = authorize(c, ms, store, "read");
      if (auth instanceof Response) return auth;
      const user = auth.user;
      ensureMailbox(ms, user);
      const message = findMessage(ms, user, c.req.param("messageId") ?? "");
      if (!message) {
        return graphError(c, 404, "ErrorItemNotFound", "The specified object was not found in the store.");
      }
      const mime = buildRawMimeMessage(message);
      const bytes = new ArrayBuffer(mime.byteLength);
      new Uint8Array(bytes).set(mime);
      return c.body(bytes, 200, {
        "Content-Type": "message/rfc822",
        "Content-Length": String(mime.byteLength)
      });
    });
    app.post(`${prefix}/messages`, async (c) => {
      const auth = authorize(c, ms, store, "write");
      if (auth instanceof Response) return auth;
      const user = auth.user;
      ensureMailbox(ms, user);
      const drafts = findMailFolder(ms, user, "drafts");
      if (!drafts) {
        return graphError(c, 404, "ErrorItemNotFound", "The Drafts folder was not found in the store.");
      }
      const body = await readJsonBody(c);
      if (body instanceof Response) return body;
      let input;
      try {
        input = parseMessageInput(body);
      } catch (error) {
        return payloadFailure(c, error);
      }
      const message = insertMessage(ms, store, user, drafts, { ...input, isDraft: true });
      return c.json(
        {
          "@odata.context": `${baseUrl}/v1.0/$metadata#users('${user.email}')/messages/$entity`,
          ...formatMessage(message, { includeAttachments: true })
        },
        201
      );
    });
    app.post(`${prefix}/messages/:messageId/send`, (c) => {
      const auth = authorize(c, ms, store, "send");
      if (auth instanceof Response) return auth;
      const user = auth.user;
      ensureMailbox(ms, user);
      const message = findMessage(ms, user, c.req.param("messageId") ?? "");
      if (!message) {
        return graphError(c, 404, "ErrorItemNotFound", "The specified object was not found in the store.");
      }
      if (!message.is_draft) {
        return graphError(c, 400, "ErrorInvalidRequest", "Message is not a draft.");
      }
      if (!hasRecipients(message)) {
        return graphError(c, 400, "ErrorInvalidRecipients", "The message has no recipients.");
      }
      const sentItems = findMailFolder(ms, user, "sentitems");
      if (!sentItems) {
        return graphError(c, 404, "ErrorItemNotFound", "The Sent Items folder was not found in the store.");
      }
      const sent = sendDraft(ms, store, user, sentItems, message);
      deliverMessage(ms, store, sent);
      return c.body(null, 202);
    });
    app.post(`${prefix}/sendMail`, async (c) => {
      const auth = authorize(c, ms, store, "send");
      if (auth instanceof Response) return auth;
      const user = auth.user;
      ensureMailbox(ms, user);
      const body = await readJsonBody(c);
      if (body instanceof Response) return body;
      const messageBody = asRecord2(body.message) ?? body;
      let input;
      try {
        input = parseMessageInput(messageBody);
      } catch (error) {
        return payloadFailure(c, error);
      }
      if (input.to.length + input.cc.length + input.bcc.length === 0) {
        return graphError(c, 400, "ErrorInvalidRecipients", "The message has no recipients.");
      }
      const sentItems = findMailFolder(ms, user, "sentitems");
      if (!sentItems) {
        return graphError(c, 404, "ErrorItemNotFound", "The Sent Items folder was not found in the store.");
      }
      const sentAt = (/* @__PURE__ */ new Date()).toISOString();
      const message = insertMessage(ms, store, user, sentItems, {
        ...input,
        isDraft: false,
        sentAt,
        receivedAt: sentAt
      });
      deliverMessage(ms, store, message);
      if (body.saveToSentItems === false) {
        removeMessage(ms, store, message);
      }
      return c.body(null, 202);
    });
    app.patch(`${prefix}/messages/:messageId`, async (c) => {
      const auth = authorize(c, ms, store, "write");
      if (auth instanceof Response) return auth;
      const user = auth.user;
      ensureMailbox(ms, user);
      const message = findMessage(ms, user, c.req.param("messageId") ?? "");
      if (!message) {
        return graphError(c, 404, "ErrorItemNotFound", "The specified object was not found in the store.");
      }
      const body = await readJsonBody(c);
      if (body instanceof Response) return body;
      const patch = {};
      if (typeof body.isRead === "boolean") patch.is_read = body.isRead;
      if (typeof body.subject === "string") patch.subject = body.subject;
      if (typeof body.importance === "string") patch.importance = body.importance;
      const bodyRecord = asRecord2(body.body);
      if (bodyRecord) {
        const contentType = typeof bodyRecord.contentType === "string" && bodyRecord.contentType.toLowerCase() === "html" ? "html" : "text";
        const content = typeof bodyRecord.content === "string" ? bodyRecord.content : "";
        patch.body_content_type = contentType;
        patch.body_content = content;
        patch.body_preview = previewBody(contentType, content);
      }
      const updated = Object.keys(patch).length > 0 ? updateMessage(ms, store, message, patch) : message;
      return c.json({
        "@odata.context": `${baseUrl}/v1.0/$metadata#users('${user.email}')/messages/$entity`,
        ...formatMessage(updated)
      });
    });
    app.delete(`${prefix}/messages/:messageId`, (c) => {
      const auth = authorize(c, ms, store, "write");
      if (auth instanceof Response) return auth;
      const user = auth.user;
      ensureMailbox(ms, user);
      const message = findMessage(ms, user, c.req.param("messageId") ?? "");
      if (!message) {
        return graphError(c, 404, "ErrorItemNotFound", "The specified object was not found in the store.");
      }
      const deletedItems = findMailFolder(ms, user, "deleteditems");
      if (deletedItems && message.folder_id !== deletedItems.folder_id) {
        moveMessage(ms, store, message, deletedItems);
      } else {
        removeMessage(ms, store, message);
      }
      return c.body(null, 204);
    });
  }
}
function seedDefaults(store, _baseUrl) {
  const ms = getMicrosoftStore(store);
  ms.users.insert({
    oid: generateOid(),
    email: "testuser@outlook.com",
    name: "Test User",
    given_name: "Test",
    family_name: "User",
    email_verified: true,
    tenant_id: DEFAULT_TENANT_ID,
    preferred_username: "testuser@outlook.com"
  });
}
function seedFromConfig(store, _baseUrl, config) {
  const ms = getMicrosoftStore(store);
  if (config.users) {
    for (const u of config.users) {
      if (u.xms_edov !== void 0 && typeof u.xms_edov !== "boolean") {
        throw new Error(`Microsoft user "${u.email}" xms_edov must be a boolean`);
      }
      const existing = ms.users.findOneBy("email", u.email);
      if (existing) continue;
      const nameParts = (u.name ?? "").split(/\s+/);
      ms.users.insert({
        oid: generateOid(),
        email: u.email,
        name: u.name ?? u.email.split("@")[0],
        given_name: u.given_name ?? nameParts[0] ?? "",
        family_name: u.family_name ?? nameParts.slice(1).join(" ") ?? "",
        email_verified: true,
        tenant_id: u.tenant_id ?? DEFAULT_TENANT_ID,
        preferred_username: u.email,
        ...u.xms_edov !== void 0 ? { xms_edov: u.xms_edov } : {}
      });
    }
  }
  if (config.oauth_clients) {
    for (const client of config.oauth_clients) {
      const existing = ms.oauthClients.findOneBy("client_id", client.client_id);
      if (existing) continue;
      ms.oauthClients.insert({
        client_id: client.client_id,
        client_secret: client.client_secret,
        name: client.name,
        redirect_uris: client.redirect_uris,
        tenant_id: client.tenant_id ?? DEFAULT_TENANT_ID,
        ...client.app_roles ? { app_roles: client.app_roles } : {}
      });
    }
  }
}
var microsoftPlugin = {
  name: "microsoft",
  register(app, store, webhooks, baseUrl, tokenMap) {
    const ctx = { app, store, webhooks, baseUrl, tokenMap };
    oauthRoutes(ctx);
    mailRoutes(ctx);
  },
  seed(store, baseUrl) {
    seedDefaults(store, baseUrl);
  }
};
var index_default = microsoftPlugin;
export {
  index_default as default,
  getMicrosoftStore,
  microsoftPlugin,
  seedFromConfig
};
/*!
 * This HTTP compatibility layer builds on Hono's API and design.
 * https://github.com/honojs/hono
 * Copyright (c) 2021 - present, Yusuke Wada and Hono contributors
 * MIT license: see THIRD_PARTY_NOTICES.md in the repository and npm packages.
 */
//# sourceMappingURL=dist-2UDJA7TC.js.map