import "./chunk-G3PMV62Z.js";

// ../@emulators/expo/dist/index.js
import { Readable } from "stream";
import { createGunzip, createInflate } from "zlib";
import { isIP } from "net";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
var MAX_RECIPIENTS_PER_REQUEST = 100;
var MAX_RECEIPT_IDS = 1e3;
var MAX_PAYLOAD_BYTES = 4096;
var MAX_BODY_BYTES = 2 * 1024 * 1024;
var MAX_DECODED_BODY_BYTES = 4 * 1024 * 1024;
function requestError(c, status, code, message, details) {
  const error = { code, message, ...details === void 0 ? {} : { details } };
  if (status === 413) c.header("Connection", "close");
  return c.json({ errors: [error] }, status);
}
function isExpoPushToken(token) {
  if (typeof token !== "string") return false;
  const bracketed = (token.startsWith("ExponentPushToken[") || token.startsWith("ExpoPushToken[")) && token.endsWith("]");
  return bracketed || /^[a-z\d]{8}-[a-z\d]{4}-[a-z\d]{4}-[a-z\d]{4}-[a-z\d]{12}$/i.test(token);
}
function pushErrorMessage(error, token, stage) {
  switch (error) {
    case "DeviceNotRegistered":
      return stage === "ticket" ? `"${token}" is not a registered push notification recipient` : "The recipient device is not registered with the push provider.";
    case "MessageTooBig":
      return `Message too big: the total notification payload must be at most ${MAX_PAYLOAD_BYTES} bytes.`;
    case "MessageRateExceeded":
      return "Too many messages are being sent to this device. Retry with exponential backoff.";
    case "MismatchSenderId":
      return "The push token was registered with a different sender id than the credentials of this project.";
    case "InvalidCredentials":
      return "The push credentials of this project are invalid.";
  }
}
function tooLarge(message) {
  return { ok: false, status: 413, code: "PAYLOAD_TOO_LARGE", message };
}
function invalid(message) {
  return { ok: false, status: 400, code: "VALIDATION_ERROR", message };
}
async function readWireBody(c) {
  const stream = c.req.raw.body;
  if (!stream) return { ok: true, raw: Buffer.alloc(0) };
  const reader = stream.getReader();
  const chunks = [];
  let total = 0;
  for (; ; ) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value.byteLength === 0) continue;
    total += value.byteLength;
    if (total > MAX_BODY_BYTES) {
      await reader.cancel().catch(() => void 0);
      return tooLarge(`Request body must be at most ${MAX_BODY_BYTES} bytes`);
    }
    chunks.push(Buffer.from(value));
  }
  return { ok: true, raw: Buffer.concat(chunks, total) };
}
async function decodeBody(raw, encoding) {
  if (encoding === "" || encoding === "identity") return { ok: true, value: raw };
  if (encoding !== "gzip" && encoding !== "deflate") {
    return invalid(`Unsupported content-encoding "${encoding}"`);
  }
  const decoder = encoding === "gzip" ? createGunzip() : createInflate();
  const stream = Readable.from(raw.length === 0 ? [] : [raw]).pipe(decoder);
  const chunks = [];
  let total = 0;
  let overflow = false;
  try {
    for await (const chunk of stream) {
      total += chunk.byteLength;
      if (total > MAX_DECODED_BODY_BYTES) {
        overflow = true;
        break;
      }
      chunks.push(chunk);
    }
  } catch {
    if (!overflow) return invalid(`Request body is not valid ${encoding} data`);
  } finally {
    stream.destroy();
  }
  if (overflow) return tooLarge(`Decompressed request body must be at most ${MAX_DECODED_BODY_BYTES} bytes`);
  return { ok: true, value: Buffer.concat(chunks, total) };
}
async function readJsonBody(c) {
  const wire = await readWireBody(c);
  if (!wire.ok) return wire;
  const encoding = (c.req.header("content-encoding") ?? "").toLowerCase().trim();
  const decoded = await decodeBody(wire.raw, encoding);
  if (!decoded.ok) return decoded;
  if (decoded.value.length === 0) return invalid("Request body must be JSON");
  try {
    return { ok: true, value: JSON.parse(decoded.value.toString("utf8")) };
  } catch {
    return invalid("Request body must be valid JSON");
  }
}
function isPlainObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
var STRING_FIELDS = [
  "title",
  "body",
  "subtitle",
  "channelId",
  "categoryId",
  "icon",
  "targetContentId",
  "filterCriteria"
];
var NUMBER_FIELDS = ["ttl", "expiration", "badge", "relevanceScore"];
var BOOLEAN_FIELDS = ["mutableContent", "contentAvailable", "_contentAvailable"];
var PRIORITIES = ["default", "normal", "high"];
var INTERRUPTION_LEVELS = ["active", "critical", "passive", "time-sensitive"];
function validateMessage(message) {
  if (!isPlainObject(message)) return "Each message must be a JSON object";
  const to = message.to;
  if (to === void 0 || to === null) return `"to" is required`;
  if (typeof to !== "string" && !(Array.isArray(to) && to.length > 0 && to.every((t) => typeof t === "string"))) {
    return `"to" must be a string or a non-empty array of strings`;
  }
  for (const field of STRING_FIELDS) {
    if (message[field] !== void 0 && typeof message[field] !== "string") return `"${field}" must be a string`;
  }
  for (const field of NUMBER_FIELDS) {
    if (message[field] !== void 0 && (typeof message[field] !== "number" || !Number.isFinite(message[field]))) {
      return `"${field}" must be a number`;
    }
  }
  for (const field of BOOLEAN_FIELDS) {
    if (message[field] !== void 0 && typeof message[field] !== "boolean") return `"${field}" must be a boolean`;
  }
  const sound = message.sound;
  if (sound !== void 0 && sound !== null && typeof sound !== "string") {
    if (!isPlainObject(sound)) return `"sound" must be a string, null, or an object`;
    if (sound.critical !== void 0 && typeof sound.critical !== "boolean") {
      return `"sound.critical" must be a boolean`;
    }
    if (sound.name !== void 0 && sound.name !== null && typeof sound.name !== "string") {
      return `"sound.name" must be a string or null`;
    }
    if (sound.volume !== void 0 && (typeof sound.volume !== "number" || !Number.isFinite(sound.volume))) {
      return `"sound.volume" must be a number`;
    }
  }
  if (message.data !== void 0 && !isPlainObject(message.data)) return `"data" must be an object`;
  if (message.richContent !== void 0 && !isPlainObject(message.richContent)) {
    return `"richContent" must be an object`;
  }
  if (message.priority !== void 0 && !PRIORITIES.includes(message.priority)) {
    return `"priority" must be one of [${PRIORITIES.join(", ")}]`;
  }
  if (message.interruptionLevel !== void 0 && !INTERRUPTION_LEVELS.includes(message.interruptionLevel)) {
    return `"interruptionLevel" must be one of [${INTERRUPTION_LEVELS.join(", ")}]`;
  }
  return null;
}
function mix(state) {
  state = Math.imul(state ^ state >>> 15, 739982445) + 695872825 >>> 0;
  state = Math.imul(state ^ state >>> 12, 695872825) + 739982445 >>> 0;
  return (state ^ state >>> 15) >>> 0;
}
function hashText(text) {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i += 1) hash = Math.imul(hash ^ text.charCodeAt(i), 16777619) >>> 0;
  return hash;
}
function seededUuid(seed, ordinal) {
  let state = mix(seed >>> 0 ^ Math.imul(ordinal, 2654435761));
  const words = [];
  for (let i = 0; i < 4; i += 1) {
    state = mix(state + i + 1);
    words.push(state);
  }
  const hex = words.map((word) => word.toString(16).padStart(8, "0")).join("");
  const variant = (parseInt(hex[16], 16) & 3 | 8).toString(16);
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-4${hex.slice(13, 16)}-${variant}${hex.slice(17, 20)}-${hex.slice(20, 32)}`;
}
function variantIndex(seed, ruleId, hit, length) {
  if (length <= 1) return 0;
  let state = (seed ^ hashText(ruleId)) >>> 0;
  const order = Array.from({ length }, (_, index) => index);
  for (let index = length - 1; index > 0; index -= 1) {
    state = Math.imul(state ^ state >>> 15, 739982445) + 695872825 >>> 0;
    const swap = state % (index + 1);
    const value = order[index];
    order[index] = order[swap];
    order[swap] = value;
  }
  return order[hit % length];
}
var LOOPBACK_HOSTS = /* @__PURE__ */ new Set(["localhost", "127.0.0.1", "[::1]"]);
function parseUrl(value) {
  try {
    return new URL(value);
  } catch {
    return void 0;
  }
}
function trustedHostname(hostname, configuredHost) {
  return LOOPBACK_HOSTS.has(hostname) || hostname.endsWith(".localhost") || isIP(hostname.replace(/^\[|\]$/g, "")) !== 0 || hostname === configuredHost;
}
function originKey(url) {
  const host = LOOPBACK_HOSTS.has(url.hostname) ? "localhost" : url.hostname;
  return `${url.protocol}//${host}:${url.port}`;
}
function callerOf(c, configured) {
  const url = new URL(c.req.url);
  const authority = c.req.header("host") ?? url.host;
  const addressed = parseUrl(`${url.protocol}//${authority}`);
  if (!addressed || !trustedHostname(addressed.hostname, configured?.hostname)) return "untrusted-host";
  const origin = c.req.header("origin");
  if (!origin) return "direct";
  const parsed = parseUrl(origin);
  if (!parsed) return "foreign";
  const key = originKey(parsed);
  if (key === originKey(addressed) || configured !== void 0 && key === originKey(configured)) return "same-origin";
  return LOOPBACK_HOSTS.has(parsed.hostname) || parsed.hostname.endsWith(".localhost") ? "local" : "foreign";
}
function isControlRoute(path) {
  return path === "/_expo" || path.startsWith("/_expo/");
}
function refuses(caller, path) {
  if (caller === "untrusted-host" || caller === "foreign") return true;
  return caller === "local" && isControlRoute(path);
}
function refusal(caller, host) {
  if (caller === "untrusted-host") {
    return `The Expo service does not answer on host "${host}". Start the emulator with --base-url http://${host} to allow it.`;
  }
  return "Cross-origin requests are not allowed on this service. Call it from your app, from a page it serves, or from another page on this machine.";
}
function originGuard(ctx, baseUrlDerived = false) {
  const { app } = ctx;
  const configured = baseUrlDerived ? void 0 : parseUrl(ctx.baseUrl);
  app.use("*", async (c, next) => {
    const url = new URL(c.req.url);
    const host = c.req.header("host") ?? url.host;
    const caller = callerOf(c, configured);
    if (refuses(caller, url.pathname)) {
      return requestError(c, 403, "FORBIDDEN", refusal(caller, host));
    }
    const origin = c.req.header("origin");
    if (origin === void 0) {
      return c.req.method === "OPTIONS" ? c.body(null, 204) : await next();
    }
    c.header("Access-Control-Allow-Origin", origin);
    c.header("Vary", "Origin");
    if (c.req.method === "OPTIONS") {
      c.header("Access-Control-Allow-Methods", "GET,HEAD,POST,PUT,PATCH,DELETE,OPTIONS");
      const requested = c.req.header("access-control-request-headers");
      if (requested) c.header("Access-Control-Allow-Headers", requested);
      c.header("Access-Control-Max-Age", "600");
      return c.body(null, 204);
    }
    await next();
  });
}
var EXPO_PUSH_ERRORS = [
  "DeviceNotRegistered",
  "MessageTooBig",
  "MessageRateExceeded",
  "MismatchSenderId",
  "InvalidCredentials"
];
function getExpoStore(store) {
  return {
    devices: store.collection("expo.devices", ["token"]),
    requests: store.collection("expo.requests"),
    messages: store.collection("expo.messages", ["token", "request_id"])
  };
}
var CONFIG_KEY = "expo.config";
var SEED_CONFIG_KEY = "expo.seed_config";
var HITS_KEY = "expo.hits";
var ORDINAL_KEY = "expo.ticket_ordinal";
var MAX_EXPO_MESSAGES = 5e3;
var MAX_EXPO_REQUESTS = 1e3;
var DEFAULT_CONFIG = { seed: 1, accessToken: null, rules: [], devices: [] };
function getConfig(store) {
  return store.getData(CONFIG_KEY) ?? DEFAULT_CONFIG;
}
function setConfig(store, config) {
  store.setData(CONFIG_KEY, config);
}
function setSeedConfig(store, config) {
  store.setData(SEED_CONFIG_KEY, config);
}
function getSeedConfig(store) {
  return store.getData(SEED_CONFIG_KEY) ?? DEFAULT_CONFIG;
}
function getHits(store) {
  let hits = store.getData(HITS_KEY);
  if (!hits) {
    hits = {};
    store.setData(HITS_KEY, hits);
  }
  return hits;
}
function nextTicketOrdinal(store) {
  const next = (store.getData(ORDINAL_KEY) ?? 0) + 1;
  store.setData(ORDINAL_KEY, next);
  return next;
}
function applyConfig(store, config) {
  const es = getExpoStore(store);
  es.devices.clear();
  es.requests.clear();
  es.messages.clear();
  store.setData(HITS_KEY, {});
  store.setData(ORDINAL_KEY, 0);
  setConfig(store, config);
  for (const device of config.devices) es.devices.insert({ ...device });
}
var TOP_KEYS = /* @__PURE__ */ new Set(["port", "seed", "accessToken", "devices", "failures"]);
var MATCH_KEYS = /* @__PURE__ */ new Set(["token", "title", "body", "channelId", "data"]);
var ExpoConfigError = class extends Error {
};
function fail(path, message) {
  throw new ExpoConfigError(`expo ${path}: ${message}`);
}
function rejectUnknownKeys(value, allowed, path) {
  for (const key of Object.keys(value)) {
    if (!allowed.has(key)) fail(`${path}.${key}`, "unknown key");
  }
}
function parseFault(raw, path) {
  if (!isPlainObject(raw)) return fail(path, "must be an object");
  const at = raw.at;
  if (at === "ok") {
    rejectUnknownKeys(raw, /* @__PURE__ */ new Set(["at"]), path);
    return { at };
  }
  if (at === "ticket" || at === "receipt") {
    rejectUnknownKeys(raw, /* @__PURE__ */ new Set(["at", "error", "message"]), path);
    if (!EXPO_PUSH_ERRORS.includes(raw.error)) {
      return fail(`${path}.error`, `must be one of ${EXPO_PUSH_ERRORS.join(", ")}`);
    }
    if (raw.message !== void 0 && typeof raw.message !== "string") {
      return fail(`${path}.message`, "must be a string");
    }
    return {
      at,
      error: raw.error,
      ...raw.message === void 0 ? {} : { message: raw.message }
    };
  }
  if (at === "request") {
    rejectUnknownKeys(raw, /* @__PURE__ */ new Set(["at", "status", "code", "message"]), path);
    const status = raw.status;
    if (status !== void 0 && (!Number.isInteger(status) || status < 400 || status > 599)) {
      return fail(`${path}.status`, "must be an HTTP error status from 400 to 599");
    }
    for (const key of ["code", "message"]) {
      if (raw[key] !== void 0 && typeof raw[key] !== "string") return fail(`${path}.${key}`, "must be a string");
    }
    return {
      at,
      ...status === void 0 ? {} : { status },
      ...raw.code === void 0 ? {} : { code: raw.code },
      ...raw.message === void 0 ? {} : { message: raw.message }
    };
  }
  return fail(`${path}.at`, 'must be "ok", "ticket", "receipt", or "request"');
}
function parseMatch(raw, path) {
  if (!isPlainObject(raw)) return fail(path, "must be an object");
  rejectUnknownKeys(raw, MATCH_KEYS, path);
  const match = {};
  for (const key of ["token", "title", "body", "channelId"]) {
    const value = raw[key];
    if (value === void 0) continue;
    if (typeof value !== "string") return fail(`${path}.${key}`, "must be a string");
    match[key] = value;
  }
  if (raw.data !== void 0) {
    if (!isPlainObject(raw.data)) return fail(`${path}.data`, "must be an object");
    match.data = raw.data;
  }
  return match;
}
function parseRule(raw, index, ids) {
  const path = `failures[${index}]`;
  if (!isPlainObject(raw)) return fail(path, "must be an object");
  rejectUnknownKeys(raw, /* @__PURE__ */ new Set(["id", "match", "times", "fail"]), path);
  const id = raw.id === void 0 ? `rule-${index + 1}` : raw.id;
  if (typeof id !== "string" || !id) return fail(`${path}.id`, "must be a non-empty string");
  if (ids.has(id)) return fail(`${path}.id`, `duplicate rule id "${id}"`);
  ids.add(id);
  const match = raw.match === void 0 ? {} : parseMatch(raw.match, `${path}.match`);
  if (raw.times !== void 0 && (!Number.isInteger(raw.times) || raw.times < 1)) {
    return fail(`${path}.times`, "must be a positive integer");
  }
  if (raw.fail === void 0) return fail(`${path}.fail`, "is required");
  let fault;
  if (Array.isArray(raw.fail)) {
    if (raw.fail.length === 0) return fail(`${path}.fail`, "must not be an empty array");
    fault = raw.fail.map((entry, i) => parseFault(entry, `${path}.fail[${i}]`));
  } else {
    fault = parseFault(raw.fail, `${path}.fail`);
  }
  const rule = { id, match, fail: fault };
  if (raw.times !== void 0) rule.times = raw.times;
  return rule;
}
function parseConfig(raw) {
  if (raw === void 0 || raw === null) return { ...DEFAULT_CONFIG, rules: [], devices: [] };
  if (!isPlainObject(raw)) return fail("config", "must be an object");
  rejectUnknownKeys(raw, TOP_KEYS, "config");
  if (raw.seed !== void 0 && (!Number.isSafeInteger(raw.seed) || raw.seed < 0)) {
    return fail("seed", "must be a non-negative integer");
  }
  if (raw.accessToken !== void 0 && (typeof raw.accessToken !== "string" || !raw.accessToken)) {
    return fail("accessToken", "must be a non-empty string");
  }
  const devices = [];
  if (raw.devices !== void 0) {
    if (!Array.isArray(raw.devices)) return fail("devices", "must be an array");
    raw.devices.forEach((device, index) => {
      const path = `devices[${index}]`;
      if (!isPlainObject(device)) return fail(path, "must be an object");
      rejectUnknownKeys(device, /* @__PURE__ */ new Set(["token", "project", "platform", "registered"]), path);
      if (typeof device.token !== "string" || !device.token) {
        return fail(`${path}.token`, "must be a non-empty string");
      }
      if (device.project !== void 0) {
        if (typeof device.project !== "string") return fail(`${path}.project`, "must be a string");
        if (device.project.trim() === "") return fail(`${path}.project`, "must be a non-empty string");
      }
      if (device.platform !== void 0 && device.platform !== "ios" && device.platform !== "android") {
        return fail(`${path}.platform`, 'must be "ios" or "android"');
      }
      if (device.registered !== void 0 && typeof device.registered !== "boolean") {
        return fail(`${path}.registered`, "must be a boolean");
      }
      devices.push({
        token: device.token,
        project: device.project ?? null,
        platform: device.platform ?? null,
        registered: device.registered ?? true
      });
    });
  }
  const ids = /* @__PURE__ */ new Set();
  let rules = [];
  if (raw.failures !== void 0) {
    if (!Array.isArray(raw.failures)) return fail("failures", "must be an array");
    rules = raw.failures.map((rule, index) => parseRule(rule, index, ids));
  }
  return {
    seed: raw.seed ?? DEFAULT_CONFIG.seed,
    accessToken: raw.accessToken ?? null,
    rules,
    devices
  };
}
function deepEqual(left, right) {
  if (left === right) return true;
  if (Array.isArray(left) || Array.isArray(right)) {
    if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) return false;
    return left.every((entry, index) => deepEqual(entry, right[index]));
  }
  if (!isPlainObject(left) || !isPlainObject(right)) return false;
  const keys = Object.keys(left);
  if (keys.length !== Object.keys(right).length) return false;
  return keys.every((key) => Object.hasOwn(right, key) && deepEqual(left[key], right[key]));
}
function matches(match, recipient) {
  const { token, message } = recipient;
  if (match.token !== void 0 && match.token !== token) return false;
  if (match.title !== void 0 && !(typeof message.title === "string" && message.title.includes(match.title))) {
    return false;
  }
  if (match.body !== void 0 && !(typeof message.body === "string" && message.body.includes(match.body))) {
    return false;
  }
  if (match.channelId !== void 0 && message.channelId !== match.channelId) return false;
  if (match.data !== void 0) {
    const data = isPlainObject(message.data) ? message.data : {};
    for (const [key, value] of Object.entries(match.data)) {
      if (!deepEqual(data[key], value)) return false;
    }
  }
  return true;
}
function decideFault(store, config, recipient) {
  const hits = getHits(store);
  for (const rule of config.rules) {
    if (!matches(rule.match, recipient)) continue;
    const hit = hits[rule.id] ?? 0;
    if (rule.times !== void 0 && hit >= rule.times) continue;
    hits[rule.id] = hit + 1;
    const variants = Array.isArray(rule.fail) ? rule.fail : [rule.fail];
    return variants[variantIndex(config.seed, rule.id, hit, variants.length)];
  }
  return null;
}
function controlRoutes(ctx) {
  const { app, store } = ctx;
  const es = () => getExpoStore(store);
  app.get("/_expo/messages", (c) => {
    const token = c.req.query("token");
    const title = c.req.query("title");
    const body = c.req.query("body");
    const status = c.req.query("status");
    const data = es().messages.all().filter((record) => {
      if (token !== void 0 && record.token !== token) return false;
      if (title !== void 0 && !String(record.message.title ?? "").includes(title)) return false;
      if (body !== void 0 && !String(record.message.body ?? "").includes(body)) return false;
      if (status !== void 0 && record.ticket.status !== status) return false;
      return true;
    });
    return c.json({ data });
  });
  app.get("/_expo/requests", (c) => c.json({ data: es().requests.all() }));
  app.get("/_expo/rules", (c) => c.json({ data: getConfig(store).rules }));
  app.put("/_expo/rules", async (c) => {
    const body = await readJsonBody(c);
    if (!body.ok) return requestError(c, body.status, body.code, body.message);
    const value = body.value;
    if (!isPlainObject(value) || !Array.isArray(value.failures)) {
      return requestError(c, 400, "VALIDATION_ERROR", 'Body must be {"failures": [...]}');
    }
    try {
      const parsed = parseConfig({ failures: value.failures });
      store.setData("expo.hits", {});
      setConfig(store, { ...getConfig(store), rules: parsed.rules });
    } catch (error) {
      if (error instanceof ExpoConfigError) return requestError(c, 400, "VALIDATION_ERROR", error.message);
      throw error;
    }
    return c.json({ data: getConfig(store).rules });
  });
  app.post("/_expo/devices", async (c) => {
    const body = await readJsonBody(c);
    if (!body.ok) return requestError(c, body.status, body.code, body.message);
    try {
      const parsed = parseConfig({ devices: [body.value] });
      const device = parsed.devices[0];
      const existing = es().devices.findOneBy("token", device.token);
      if (!existing) return c.json({ data: es().devices.insert(device) }, 201);
      const raw = body.value;
      const saved = es().devices.update(existing.id, {
        project: Object.hasOwn(raw, "project") ? device.project : existing.project,
        platform: Object.hasOwn(raw, "platform") ? device.platform : existing.platform,
        registered: Object.hasOwn(raw, "registered") ? device.registered : existing.registered
      });
      return c.json({ data: saved }, 200);
    } catch (error) {
      if (error instanceof ExpoConfigError) return requestError(c, 400, "VALIDATION_ERROR", error.message);
      throw error;
    }
  });
  app.post("/_expo/reset", (c) => {
    applyConfig(store, getSeedConfig(store));
    return c.json({ data: { reset: true } });
  });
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
var SERVICE_LABEL = "Expo Push";
function inboxRoutes(ctx) {
  const { app, store } = ctx;
  app.get("/inbox", (c) => {
    const messages = getExpoStore(store).messages.all().reverse();
    let body = `<div class="empty">No notifications sent yet. Use POST /--/api/v2/push/send to send one.</div>`;
    if (messages.length > 0) {
      body = "";
      for (const record of messages) {
        const title = typeof record.message.title === "string" ? record.message.title : "(no title)";
        const text = typeof record.message.body === "string" ? record.message.body : "";
        const status = record.ticket.status === "error" ? record.ticket.details.error : record.receipt?.status ?? "ok";
        const badge = status === "ok" ? "badge-granted" : "badge-denied";
        body += `<div class="app-link">
  <span class="user-text">
    <span class="org-name">${escapeHtml(title)}</span>
    <span class="user-meta">${escapeHtml(record.token)}${text ? ` &middot; ${escapeHtml(text)}` : ""}</span>
  </span>
  <span class="badge ${badge}">${escapeHtml(status)}</span>
</div>`;
      }
    }
    return c.html(
      renderCardPage(
        "Inbox",
        `${messages.length} notification${messages.length !== 1 ? "s" : ""} sent`,
        body,
        SERVICE_LABEL
      )
    );
  });
}
var BEARER = /^Bearer[ \t]+(\S+)$/i;
var UNAUTHORIZED_MESSAGE = "An access token is required to send push notifications for this project. Send it as Authorization: Bearer <token>.";
function isAuthorized(c, store) {
  const required = getConfig(store).accessToken;
  if (required === null) return true;
  const credential = BEARER.exec(c.req.header("authorization") ?? "");
  return credential !== null && credential[1] === required;
}
function payloadBytes(message) {
  const { to: _to, ...payload } = message;
  return Buffer.byteLength(JSON.stringify(payload), "utf8");
}
function countRecipients(messages) {
  let total = 0;
  for (const message of messages) {
    const to = message.to;
    total += Array.isArray(to) ? to.length : 1;
  }
  return total;
}
function expand(messages) {
  const total = countRecipients(messages);
  if (total > MAX_RECIPIENTS_PER_REQUEST) return { ok: false, total };
  const recipients = [];
  for (const message of messages) {
    const to = message.to;
    for (const token of Array.isArray(to) ? to : [to]) {
      recipients.push({ token, message: { ...message, to: token }, sourceMessage: message });
    }
  }
  return { ok: true, recipients };
}
function pushRoutes(ctx) {
  const { app, store } = ctx;
  const es = () => getExpoStore(store);
  function recordRequest(path, status, recipients, errorCode) {
    const id = es().requests.insert({ path, status, recipients, error_code: errorCode }).id;
    es().requests.trim(MAX_EXPO_REQUESTS);
    return id;
  }
  function reject(c, status, code, message, recipients = 0, details) {
    recordRequest(new URL(c.req.url).pathname, status, recipients, code);
    return requestError(c, status, code, message, details);
  }
  app.post("/--/api/v2/push/send", async (c) => {
    if (!isAuthorized(c, store)) return reject(c, 401, "UNAUTHORIZED", UNAUTHORIZED_MESSAGE);
    const body = await readJsonBody(c);
    if (!body.ok) return reject(c, body.status, body.code, body.message);
    const list = Array.isArray(body.value) ? body.value : [body.value];
    if (list.length === 0) return reject(c, 400, "VALIDATION_ERROR", "Request body must not be an empty array");
    for (const message of list) {
      const violation = validateMessage(message);
      if (violation) return reject(c, 400, "VALIDATION_ERROR", violation);
    }
    const expanded = expand(list);
    if (!expanded.ok) {
      return reject(
        c,
        400,
        "PUSH_TOO_MANY_NOTIFICATIONS",
        `You are trying to send ${expanded.total} push notifications in one request. Send ${MAX_RECIPIENTS_PER_REQUEST} or fewer.`,
        expanded.total
      );
    }
    const recipients = expanded.recipients;
    const byProject = /* @__PURE__ */ new Map();
    for (const { token } of recipients) {
      const project = es().devices.findOneBy("token", token)?.project;
      if (project) byProject.set(project, [...byProject.get(project) ?? [], token]);
    }
    if (byProject.size > 1) {
      return reject(
        c,
        400,
        "PUSH_TOO_MANY_EXPERIENCE_IDS",
        "You are trying to send push notifications to different Expo experiences. Send each project in its own request.",
        recipients.length,
        Object.fromEntries(byProject)
      );
    }
    const config = getConfig(store);
    const payloadTooBigByMessage = /* @__PURE__ */ new Map();
    const isPayloadTooBig = (source) => {
      const cached = payloadTooBigByMessage.get(source);
      if (cached !== void 0) return cached;
      const tooBig = payloadBytes(source) > MAX_PAYLOAD_BYTES;
      payloadTooBigByMessage.set(source, tooBig);
      return tooBig;
    };
    const decisions = [];
    for (const { token, message, sourceMessage } of recipients) {
      let ticketError = null;
      if (!isExpoPushToken(token)) ticketError = { at: "ticket", error: "DeviceNotRegistered" };
      else if (isPayloadTooBig(sourceMessage)) ticketError = { at: "ticket", error: "MessageTooBig" };
      const fault = ticketError ?? decideFault(store, config, { token, message });
      if (fault?.at === "request") {
        return reject(
          c,
          fault.status ?? 429,
          fault.code ?? "TOO_MANY_REQUESTS",
          fault.message ?? "You are exceeding the request limit for this project. Retry with exponential backoff.",
          recipients.length
        );
      }
      if (fault?.at === "ticket") {
        decisions.push({
          ticket: {
            status: "error",
            message: fault.message ?? pushErrorMessage(fault.error, token, "ticket"),
            details: { error: fault.error }
          },
          receipt: null
        });
        continue;
      }
      const id = seededUuid(config.seed, nextTicketOrdinal(store));
      let receipt = { status: "ok" };
      if (fault?.at === "receipt") {
        receipt = {
          status: "error",
          message: fault.message ?? pushErrorMessage(fault.error, token, "receipt"),
          details: { error: fault.error }
        };
      } else if (es().devices.findOneBy("token", token)?.registered === false) {
        receipt = {
          status: "error",
          message: pushErrorMessage("DeviceNotRegistered", token, "receipt"),
          details: { error: "DeviceNotRegistered" }
        };
      }
      decisions.push({ ticket: { status: "ok", id }, receipt });
    }
    const requestId = recordRequest(new URL(c.req.url).pathname, 200, recipients.length, null);
    recipients.forEach(({ token, message }, index) => {
      const { ticket, receipt } = decisions[index];
      es().messages.insert({ request_id: requestId, index, token, message, ticket, receipt });
    });
    es().messages.trim(MAX_EXPO_MESSAGES);
    const tickets = decisions.map((decision) => decision.ticket);
    const single = !Array.isArray(body.value) && tickets.length === 1;
    return c.json({ data: single ? tickets[0] : tickets }, 200);
  });
  app.post("/--/api/v2/push/getReceipts", async (c) => {
    if (!isAuthorized(c, store)) return reject(c, 401, "UNAUTHORIZED", UNAUTHORIZED_MESSAGE);
    const body = await readJsonBody(c);
    if (!body.ok) return reject(c, body.status, body.code, body.message);
    const ids = isPlainObject(body.value) ? body.value.ids : void 0;
    if (!Array.isArray(ids) || ids.some((id) => typeof id !== "string")) {
      return reject(c, 400, "VALIDATION_ERROR", '"ids" must be an array of strings');
    }
    if (ids.length > MAX_RECEIPT_IDS) {
      return reject(
        c,
        400,
        "PUSH_TOO_MANY_RECEIPTS",
        `You are trying to get ${ids.length} push receipts in one request. Ask for ${MAX_RECEIPT_IDS} or fewer.`
      );
    }
    const wanted = new Set(ids);
    const data = {};
    for (const record of es().messages.all()) {
      if (record.ticket.status !== "ok" || !record.receipt) continue;
      if (wanted.has(record.ticket.id)) data[record.ticket.id] = record.receipt;
    }
    recordRequest(new URL(c.req.url).pathname, 200, wanted.size, null);
    return c.json({ data }, 200);
  });
}
function seedFromConfig(store, _baseUrl, config) {
  const parsed = parseConfig(config);
  setSeedConfig(store, parsed);
  applyConfig(store, parsed);
}
function sentMessages(store) {
  return getExpoStore(store).messages.all();
}
function sentTo(store, token) {
  return getExpoStore(store).messages.findBy("token", token);
}
function setDeviceRegistered(store, token, registered) {
  const devices = getExpoStore(store).devices;
  const existing = devices.findOneBy("token", token);
  if (existing) devices.update(existing.id, { registered });
  else devices.insert({ token, project: null, platform: null, registered });
}
function addFailure(store, rule) {
  const config = getConfig(store);
  const parsed = parseConfig({ failures: [{ ...rule, id: rule.id ?? `rule-${config.rules.length + 1}` }] });
  const added = parsed.rules[0];
  if (config.rules.some((existing) => existing.id === added.id)) {
    throw new Error(`expo: duplicate rule id "${added.id}"`);
  }
  setConfig(store, { ...config, rules: [...config.rules, added] });
  return added.id;
}
function resetExpo(store) {
  applyConfig(store, getSeedConfig(store));
}
function formatError(error, c, status) {
  if (status === 404) {
    return requestError(c, 404, "NOT_FOUND", "Not found. Send to POST /--/api/v2/push/send.");
  }
  const message = error instanceof Error ? error.message : "Internal error";
  return requestError(c, status, status === 401 ? "UNAUTHORIZED" : "INTERNAL_SERVER_ERROR", message);
}
var expoPlugin = {
  name: "expo",
  rateLimit: false,
  // Every route answers CORS itself, so a browser page on another site never sees an allowed origin.
  cors: false,
  formatError,
  register(app, store, webhooks, baseUrl, tokenMap, options) {
    const ctx = { app, store, webhooks, baseUrl, tokenMap };
    originGuard(ctx, options?.baseUrlDerived === true);
    controlRoutes(ctx);
    pushRoutes(ctx);
    inboxRoutes(ctx);
  },
  seed(store) {
    setSeedConfig(store, DEFAULT_CONFIG);
    applyConfig(store, DEFAULT_CONFIG);
  }
};
var index_default = expoPlugin;
export {
  EXPO_PUSH_ERRORS,
  ExpoConfigError,
  addFailure,
  index_default as default,
  expoPlugin,
  getExpoStore,
  resetExpo,
  seedFromConfig,
  sentMessages,
  sentTo,
  setDeviceRegistered
};
/*!
 * This HTTP compatibility layer builds on Hono's API and design.
 * https://github.com/honojs/hono
 * Copyright (c) 2021 - present, Yusuke Wada and Hono contributors
 * MIT license: see THIRD_PARTY_NOTICES.md in the repository and npm packages.
 */
//# sourceMappingURL=dist-QDII5GRA.js.map