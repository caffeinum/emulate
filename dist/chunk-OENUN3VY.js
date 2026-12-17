import {
  jwtVerify
} from "./chunk-U6ISZSHV.js";

// ../@emulators/core/dist/index.js
import { lookup } from "dns/promises";
import { connect, isIP } from "net";
import { createServer as createNodeServer } from "http";
import { createHash } from "crypto";
import { createHmac } from "crypto";
import { lookup as lookup2 } from "dns/promises";
import { request as httpRequest } from "http";
import { request as httpsRequest } from "https";
import { isIP as isIP2 } from "net";
import { createPublicKey } from "crypto";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { readFile, mkdir, open, link, rename, unlink } from "fs/promises";
import { dirname as dirname2 } from "path";
import { randomUUID } from "crypto";
function serializeValue(value) {
  if (value instanceof Map) {
    return { __type: "Map", entries: [...value.entries()].map(([k, v]) => [k, serializeValue(v)]) };
  }
  if (value instanceof Set) {
    return { __type: "Set", values: [...value.values()] };
  }
  return value;
}
function deserializeValue(value) {
  if (value !== null && typeof value === "object" && "__type" in value) {
    const tagged = value;
    if (tagged.__type === "Map") {
      const entries = tagged.entries;
      return new Map(entries.map(([k, v]) => [k, deserializeValue(v)]));
    }
    if (tagged.__type === "Set") {
      return new Set(tagged.values);
    }
  }
  return value;
}
var Collection = class {
  constructor(indexFields = [], onWrite = () => {
  }) {
    this.indexFields = indexFields;
    this.onWrite = onWrite;
    this.fieldNames = indexFields.map(String).sort();
    for (const field of indexFields) {
      this.indexes.set(String(field), /* @__PURE__ */ new Map());
    }
  }
  items = /* @__PURE__ */ new Map();
  indexes = /* @__PURE__ */ new Map();
  autoId = 1;
  fieldNames;
  addToIndex(item) {
    for (const field of this.indexFields) {
      const value = item[field];
      if (value === void 0 || value === null) continue;
      const indexMap = this.indexes.get(String(field));
      const key = String(value);
      if (!indexMap.has(key)) {
        indexMap.set(key, /* @__PURE__ */ new Set());
      }
      indexMap.get(key).add(item.id);
    }
  }
  removeFromIndex(item) {
    for (const field of this.indexFields) {
      const value = item[field];
      if (value === void 0 || value === null) continue;
      const indexMap = this.indexes.get(String(field));
      const key = String(value);
      const ids = indexMap.get(key);
      if (!ids) continue;
      ids.delete(item.id);
      if (ids.size === 0) indexMap.delete(key);
    }
  }
  insert(data) {
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const explicitId = data.id != null && data.id > 0 ? data.id : void 0;
    const id = explicitId ?? this.autoId++;
    if (id >= this.autoId) {
      this.autoId = id + 1;
    }
    const item = {
      ...data,
      id,
      created_at: now,
      updated_at: now
    };
    this.items.set(id, item);
    this.addToIndex(item);
    this.onWrite();
    return item;
  }
  get(id) {
    return this.items.get(id);
  }
  findBy(field, value) {
    if (this.indexes.has(String(field))) {
      const ids = this.indexes.get(String(field)).get(String(value));
      if (!ids) return [];
      return Array.from(ids).map((id) => this.items.get(id)).filter(Boolean);
    }
    return this.all().filter((item) => item[field] === value);
  }
  findOneBy(field, value) {
    return this.findBy(field, value)[0];
  }
  update(id, data) {
    const existing = this.items.get(id);
    if (!existing) return void 0;
    this.removeFromIndex(existing);
    const updated = {
      ...existing,
      ...data,
      id,
      updated_at: (/* @__PURE__ */ new Date()).toISOString()
    };
    this.items.set(id, updated);
    this.addToIndex(updated);
    this.onWrite();
    return updated;
  }
  delete(id) {
    const existing = this.items.get(id);
    if (!existing) return false;
    this.removeFromIndex(existing);
    const deleted = this.items.delete(id);
    if (deleted) this.onWrite();
    return deleted;
  }
  all() {
    return Array.from(this.items.values());
  }
  query(options = {}) {
    let results = this.all();
    if (options.filter) {
      results = results.filter(options.filter);
    }
    const total_count = results.length;
    if (options.sort) {
      results.sort(options.sort);
    }
    const page = options.page ?? 1;
    const per_page = Math.min(options.per_page ?? 30, 100);
    const start = (page - 1) * per_page;
    const paged = results.slice(start, start + per_page);
    return {
      items: paged,
      total_count,
      page,
      per_page,
      has_next: start + per_page < total_count,
      has_prev: page > 1
    };
  }
  count(filter) {
    if (!filter) return this.items.size;
    return this.all().filter(filter).length;
  }
  clear() {
    this.items.clear();
    for (const indexMap of this.indexes.values()) {
      indexMap.clear();
    }
    this.autoId = 1;
    this.onWrite();
  }
  /**
   * Deletes the oldest items beyond `max`, where oldest means inserted first, and
   * drops index buckets that end up empty. Returns how many items were deleted.
   */
  trim(max) {
    if (!Number.isFinite(max) || max < 0) throw new RangeError("trim: max must be a non-negative number");
    const excess = this.items.size - Math.floor(max);
    if (excess <= 0) return 0;
    let removed = 0;
    for (const id of this.items.keys()) {
      if (removed >= excess) break;
      const item = this.items.get(id);
      if (!item) continue;
      this.removeFromIndex(item);
      this.items.delete(id);
      removed += 1;
    }
    if (removed > 0) this.onWrite();
    return removed;
  }
  snapshot() {
    return {
      items: this.all(),
      autoId: this.autoId,
      indexFields: this.fieldNames
    };
  }
  restore(snap) {
    this.clear();
    this.autoId = snap.autoId;
    for (const item of snap.items) {
      this.items.set(item.id, item);
      this.addToIndex(item);
    }
  }
};
var Store = class {
  collections = /* @__PURE__ */ new Map();
  _data = /* @__PURE__ */ new Map();
  writeCount = 0;
  trackedContainers = /* @__PURE__ */ new WeakSet();
  _generation = 0;
  resetListeners = /* @__PURE__ */ new Set();
  backgroundWriteListeners = /* @__PURE__ */ new Set();
  /** Counts every write: collection writes, `setData`, resets, restores, and changes to tracked Maps and Sets. */
  get writes() {
    return this.writeCount;
  }
  /** Monotonic counter incremented on reset and restore, excluded from snapshots. */
  get generation() {
    return this._generation;
  }
  /**
   * Runs `listener` each time `reset()` or `restore()` replaces the store's state, after the new
   * state is in place. Plugins use it to cancel background work that belongs to the old state.
   * Returns a function that removes the listener.
   *
   * Every listener runs even when an earlier one throws. Listener errors are rethrown once all
   * listeners have run, unless `restore()` itself failed, in which case its error wins.
   */
  onReset(listener) {
    this.resetListeners.add(listener);
    return () => {
      this.resetListeners.delete(listener);
    };
  }
  /**
   * Runs `listener` each time a plugin reports, through `backgroundWriteSettled()`, that work it
   * started outside request handling has finished writing. Hosts use it to persist writes that
   * land after the request that scheduled them was answered. Returns a function that removes it.
   */
  onBackgroundWrite(listener) {
    this.backgroundWriteListeners.add(listener);
    return () => {
      this.backgroundWriteListeners.delete(listener);
    };
  }
  /** Reports that background work settled, so hosts can save any writes it made. Listener errors are ignored. */
  backgroundWriteSettled() {
    for (const listener of [...this.backgroundWriteListeners]) {
      try {
        listener();
      } catch {
      }
    }
  }
  /** Runs every reset listener in isolation and returns the errors they threw. */
  runResetListeners() {
    const errors = [];
    for (const listener of [...this.resetListeners]) {
      try {
        listener();
      } catch (err) {
        errors.push(err);
      }
    }
    return errors;
  }
  notifyReset() {
    throwListenerErrors(this.runResetListeners());
  }
  collection(name, indexFields = []) {
    const existing = this.collections.get(name);
    if (existing) {
      if (indexFields.length > 0) {
        const requested = indexFields.map(String).sort();
        if (existing.fieldNames.length !== requested.length || existing.fieldNames.some((f, i) => f !== requested[i])) {
          throw new Error(
            `Collection "${name}" already exists with indexes [${existing.fieldNames}] but was requested with [${requested}]`
          );
        }
      }
      return existing;
    }
    const col = new Collection(indexFields, () => {
      this.writeCount++;
    });
    this.collections.set(name, col);
    return col;
  }
  getData(key) {
    return this._data.get(key);
  }
  setData(key, value) {
    if (!this._data.has(key) || this._data.get(key) !== value) this.writeCount++;
    this._data.set(key, value);
    this.track(value);
  }
  /** Counts changes to a Map or Set as store writes; other values are returned untouched. */
  track(container) {
    if (!(container instanceof Map || container instanceof Set) || this.trackedContainers.has(container)) {
      return container;
    }
    this.trackedContainers.add(container);
    const changes = {
      set: (key, value) => !container.has(key) || container.get(key) !== value,
      add: (value) => !container.has(value),
      delete: (key) => container.has(key),
      clear: () => container.size > 0
    };
    const methods = container;
    for (const name of container instanceof Map ? ["set", "delete", "clear"] : ["add", "delete", "clear"]) {
      const original = methods[name];
      Object.defineProperty(container, name, {
        value: (...args) => {
          if (changes[name](...args)) this.writeCount++;
          return original.apply(container, args);
        }
      });
    }
    return container;
  }
  reset() {
    this._generation += 1;
    for (const collection of this.collections.values()) {
      collection.clear();
    }
    this._data.clear();
    this.writeCount++;
    this.notifyReset();
  }
  snapshot() {
    const collections = {};
    for (const [name, col] of this.collections) {
      collections[name] = col.snapshot();
    }
    const data = {};
    for (const [key, value] of this._data) {
      data[key] = serializeValue(value);
    }
    return { collections, data };
  }
  restore(snap) {
    this._generation += 1;
    let restoreFailed = false;
    let restoreError;
    try {
      const snapshotNames = new Set(Object.keys(snap.collections));
      for (const name of this.collections.keys()) {
        if (!snapshotNames.has(name)) {
          this.collections.delete(name);
        }
      }
      for (const [name, colSnap] of Object.entries(snap.collections)) {
        const indexFields = colSnap.indexFields;
        const col = this.collection(name, indexFields);
        col.restore(colSnap);
      }
      this._data.clear();
      for (const [key, value] of Object.entries(snap.data)) {
        const restored = deserializeValue(value);
        this._data.set(key, restored);
        this.track(restored);
      }
      this.writeCount++;
    } catch (err) {
      restoreFailed = true;
      restoreError = err;
    }
    const listenerErrors = this.runResetListeners();
    if (restoreFailed) throw restoreError;
    throwListenerErrors(listenerErrors);
  }
};
function throwListenerErrors(errors) {
  if (errors.length === 1) throw errors[0];
  if (errors.length > 1) throw new AggregateError(errors, `${errors.length} store reset listeners failed`);
}
var HonoRequest = class {
  constructor(request, params, strictJson = false) {
    this.params = params;
    this.strictJson = strictJson;
    this.raw = request;
    this.url = request.url;
    this.method = request.method;
    this.path = new URL(request.url).pathname;
  }
  raw;
  url;
  method;
  path;
  header(name) {
    if (name) return this.raw.headers.get(name) ?? void 0;
    const headers = {};
    this.raw.headers.forEach((value, key) => {
      headers[key] = value;
    });
    return headers;
  }
  query(name) {
    return new URL(this.url).searchParams.get(name) ?? void 0;
  }
  queries(name) {
    const values = new URL(this.url).searchParams.getAll(name);
    return values.length > 0 ? values : void 0;
  }
  param(name) {
    if (!name) return { ...this.params };
    return this.params[name] ?? "";
  }
  async json() {
    try {
      return await this.raw.json();
    } catch (error) {
      if (!this.strictJson) throw error;
      throw Object.assign(new Error("Invalid JSON request body", { cause: error }), { status: 400 });
    }
  }
  text() {
    return this.raw.text();
  }
  arrayBuffer() {
    return this.raw.arrayBuffer();
  }
  async parseBody() {
    const contentType = this.header("Content-Type") ?? "";
    if (contentType.includes("multipart/form-data")) {
      return formDataToObject(await this.raw.formData());
    }
    if (contentType.includes("application/x-www-form-urlencoded")) {
      const params = new URLSearchParams(await this.raw.text());
      const out = {};
      for (const [key, value] of params) {
        appendBodyValue(out, key, value);
      }
      return out;
    }
    if (contentType.includes("application/json")) {
      const body = this.strictJson ? await this.json() : await this.raw.json().catch(() => ({}));
      return body && typeof body === "object" && !Array.isArray(body) ? body : {};
    }
    return {};
  }
};
var RENDERS_AS_PAGE = /html|xml|xsl|rdf|svg/i;
var Context = class {
  constructor(request, params, notFoundHandler, strictJson = false, stripHeadBody = true) {
    this.notFoundHandler = notFoundHandler;
    this.stripHeadBody = stripHeadBody;
    this.req = new HonoRequest(request, params, strictJson);
  }
  req;
  vars = /* @__PURE__ */ new Map();
  responseHeaders = new Headers();
  headerOperations = [];
  appliedHeaders = /* @__PURE__ */ new WeakMap();
  responseStatus = 200;
  get(key) {
    return this.vars.get(key);
  }
  set(key, value) {
    this.vars.set(key, value);
  }
  header(name, value, options) {
    if (options?.append) this.responseHeaders.append(name, value);
    else this.responseHeaders.set(name, value);
    this.headerOperations.push({ name, value, append: options?.append === true });
  }
  status(status) {
    this.responseStatus = status;
  }
  json(data, status, headers) {
    return this.response(JSON.stringify(data), status, defaultContentType(headers, "application/json; charset=UTF-8"));
  }
  text(text, status, headers) {
    return this.response(text, status, defaultContentType(headers, "text/plain; charset=UTF-8"));
  }
  html(html, status, headers) {
    return this.response(html, status, defaultContentType(headers, "text/html; charset=UTF-8"));
  }
  body(body, status, headers) {
    return this.response(body, status, headers);
  }
  /**
   * Sends bytes a caller uploaded. Browsers may not sniff the type, and types that render as a page
   * are sandboxed, so an uploaded file cannot run script in the origin that serves the emulator.
   */
  file(body, contentType, headers) {
    const merged = new Headers(headers);
    if (contentType) merged.set("Content-Type", contentType);
    merged.set("X-Content-Type-Options", "nosniff");
    if (!contentType || RENDERS_AS_PAGE.test(contentType)) merged.set("Content-Security-Policy", "sandbox");
    return this.response(body, 200, merged);
  }
  redirect(location, status = 302) {
    return this.response(null, status, { Location: location });
  }
  notFound() {
    return this.notFoundHandler(this);
  }
  finalize(response) {
    const applied = this.appliedHeaders.get(response) ?? 0;
    const merge = applied !== this.headerOperations.length;
    const drop = this.stripHeadBody && this.req.method === "HEAD" && response.body !== null;
    if (!merge && !drop) return response;
    const headers = new Headers(response.headers);
    if (merge) mergeHeaders(headers, this.headerOperations.slice(applied));
    if (drop) void response.body.cancel().catch(() => {
    });
    return new Response(drop ? null : response.body, {
      status: response.status,
      statusText: response.statusText,
      headers
    });
  }
  response(body, status, headers) {
    const merged = new Headers(headers);
    mergeHeaders(merged, this.headerOperations);
    const response = new Response(body, {
      status: status ?? this.responseStatus,
      headers: merged
    });
    this.appliedHeaders.set(response, this.headerOperations.length);
    return response;
  }
};
function mergeHeaders(target, operations) {
  for (const { name, value, append } of operations) {
    if (append) target.append(name, value);
    else target.set(name, value);
  }
}
function carriedStatus(err) {
  if (err && typeof err === "object" && "status" in err) {
    const s = err.status;
    if (typeof s === "number" && Number.isInteger(s) && s >= 400 && s <= 599) return s;
  }
  return void 0;
}
function errorStatus(err) {
  return carriedStatus(err) ?? 500;
}
function renderApiError(err, c) {
  const message = err instanceof Error ? err.message : "Internal Server Error";
  return c.json(
    { message, documentation_url: c.get("docsUrl") ?? "https://emulate.dev" },
    errorStatus(err)
  );
}
var rawHeadApps = /* @__PURE__ */ new WeakSet();
function preserveHeadBody(app) {
  rawHeadApps.add(app);
}
var Hono = class {
  constructor(options = {}) {
    this.options = options;
  }
  get routeTable() {
    return this.routes.map((r) => ({ method: r.method, path: r.compiled.pattern, source: r.source }));
  }
  matchedRoute(method, path) {
    const route = this.routes.find((r) => r.method === method && matchPath(r.compiled, path)) ?? (method === "HEAD" ? this.routes.find((r) => r.method === "GET" && matchPath(r.compiled, path)) : void 0);
    return route && { method: route.method, path: route.compiled.pattern, source: route.source };
  }
  middleware = [];
  routes = [];
  errorHandler = (err, c) => {
    if (carriedStatus(err) !== void 0) return renderApiError(err, c);
    const message = err instanceof Error ? err.message : "Internal Server Error";
    return new Response(message, { status: 500 });
  };
  notFoundHandler = () => new Response("404 Not Found", { status: 404 });
  use(pathOrHandler, ...handlers) {
    if (typeof pathOrHandler === "string") {
      this.middleware.push({ method: "ALL", compiled: compilePath(pathOrHandler), handlers });
    } else {
      this.middleware.push({ method: "ALL", compiled: compilePath("*"), handlers: [pathOrHandler, ...handlers] });
    }
    return this;
  }
  on(method, path, ...handlers) {
    const compiled = compilePath(path);
    const source = this.options.strictRoutes ? new Error().stack?.split("\n").slice(2).join("\n") : void 0;
    if (this.options.strictRoutes) {
      if (path === "/_emulate" || path.startsWith("/_emulate/"))
        throw new Error(`Route ${method} ${path} uses the reserved /_emulate namespace`);
      const existing = this.routes.find(
        (r) => r.method === method.toUpperCase() && r.compiled.regex.source === compiled.regex.source
      );
      if (existing)
        throw new Error(
          `Duplicate route ${method} ${path}
First registration:${existing.source}
Second registration:${source}`
        );
    }
    this.routes.push({ method: method.toUpperCase(), compiled, handlers, source });
    return this;
  }
  get(path, ...handlers) {
    return this.on("GET", path, ...handlers);
  }
  post(path, ...handlers) {
    return this.on("POST", path, ...handlers);
  }
  put(path, ...handlers) {
    return this.on("PUT", path, ...handlers);
  }
  patch(path, ...handlers) {
    return this.on("PATCH", path, ...handlers);
  }
  delete(path, ...handlers) {
    return this.on("DELETE", path, ...handlers);
  }
  onError(handler) {
    this.errorHandler = handler;
    return this;
  }
  notFound(handler) {
    this.notFoundHandler = handler;
    return this;
  }
  async request(input, init) {
    if (input instanceof Request) return this.fetch(input);
    const url = input.startsWith("/") ? `http://localhost${input}` : input;
    return this.fetch(new Request(url, init));
  }
  fetch = async (request) => {
    const url = new URL(request.url);
    const path = url.pathname;
    const method = request.method.toUpperCase();
    const matched = this.match(method, path);
    const context = new Context(
      request,
      matched.params,
      this.notFoundHandler,
      this.options.strictJson,
      !rawHeadApps.has(this)
    );
    try {
      const response = await this.dispatch(context, matched.handlers);
      return context.finalize(response ?? await this.notFoundHandler(context));
    } catch (err) {
      this.options.onError?.(err, request);
      return context.finalize(await this.errorHandler(err, context));
    }
  };
  match(method, path) {
    const handlers = [];
    const params = {};
    for (const route2 of this.middleware) {
      const match = matchPath(route2.compiled, path);
      if (!match) continue;
      Object.assign(params, match);
      for (const handler of route2.handlers) {
        handlers.push({ handler, params: match });
      }
    }
    const route = this.routes.find((candidate) => candidate.method === method && matchPath(candidate.compiled, path) != null) ?? (method === "HEAD" ? this.routes.find((candidate) => candidate.method === "GET" && matchPath(candidate.compiled, path) != null) : void 0);
    if (route) {
      const match = matchPath(route.compiled, path) ?? {};
      Object.assign(params, match);
      for (const handler of route.handlers) {
        handlers.push({ handler, params: match });
      }
    }
    return { handlers, params };
  }
  async dispatch(context, handlers) {
    let index = -1;
    const run = async (nextIndex) => {
      if (nextIndex <= index) throw new Error("next() called multiple times");
      index = nextIndex;
      const matched = handlers[nextIndex];
      if (!matched) return void 0;
      const originalParams = context.req.param();
      Object.assign(originalParams, matched.params);
      let nextResponse = void 0;
      let nextCalled = false;
      const next = async () => {
        nextCalled = true;
        nextResponse = await run(nextIndex + 1);
      };
      const response = await matched.handler(context, next);
      if (response instanceof Response) return response;
      if (nextCalled) return nextResponse;
      return response;
    };
    return run(0);
  }
};
function cors(options = {}) {
  const origin = options.origin ?? "*";
  const allowMethods = options.allowMethods ?? ["GET", "HEAD", "PUT", "POST", "DELETE", "PATCH", "OPTIONS"];
  return async (c, next) => {
    c.header("Access-Control-Allow-Origin", origin);
    if (options.credentials) c.header("Access-Control-Allow-Credentials", "true");
    if (c.req.method.toUpperCase() === "OPTIONS") {
      c.header("Access-Control-Allow-Methods", allowMethods.join(","));
      const allowHeaders = options.allowHeaders?.join(",") ?? c.req.header("Access-Control-Request-Headers");
      if (allowHeaders) c.header("Access-Control-Allow-Headers", allowHeaders);
      if (options.maxAge != null) c.header("Access-Control-Max-Age", String(options.maxAge));
      return c.body(null, 204);
    }
    await next();
  };
}
function serve(options) {
  const port = options.port ?? 3e3;
  const server = createNodeServer(async (req, res) => {
    const controller = options.abortOnClose ? new AbortController() : void 0;
    const onClose = () => {
      if (!res.writableFinished) controller?.abort();
    };
    if (controller) res.once("close", onClose);
    try {
      const request = nodeRequestToFetchRequest(req, controller?.signal);
      const response = await options.fetch(request);
      await writeFetchResponse(res, response, req.method?.toUpperCase() === "HEAD", controller?.signal);
    } catch (err) {
      if (controller?.signal.aborted) {
        res.destroy();
        return;
      }
      const message = err instanceof Error ? err.message : "Internal Server Error";
      res.statusCode = err instanceof BadRequestError ? 400 : 500;
      res.setHeader("Content-Type", "text/plain; charset=UTF-8");
      res.end(message);
    } finally {
      if (controller) {
        if (!res.writableEnded) controller.abort();
        res.off("close", onClose);
      }
    }
  });
  server.listen(port, options.hostname ?? "127.0.0.1");
  const upgrade = options.upgrade;
  const upgraded = /* @__PURE__ */ new Set();
  server.on("upgrade", (request, socket, head2) => {
    if (!upgrade) {
      socket.end("HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
      return;
    }
    upgraded.add(socket);
    socket.once("close", () => upgraded.delete(socket));
    try {
      upgrade(request, socket, head2);
    } catch {
      socket.destroy();
    }
  });
  const close = server.close.bind(server);
  server.close = ((callback) => {
    for (const socket of upgraded) socket.destroy();
    upgraded.clear();
    return close(callback);
  });
  return server;
}
async function assertPortFree(hostname, port) {
  const host = hostname ?? "127.0.0.1";
  if (port === 0 || host === "0.0.0.0" || host === "::") return;
  const address = isIP(host) ? host : await lookup(host).then(
    (r) => r.address,
    () => void 0
  );
  if (!address) return;
  const taken = await new Promise((resolve4) => {
    try {
      const socket = connect({ host: address, port, timeout: 300 });
      const settle = (value) => {
        socket.destroy();
        resolve4(value);
      };
      socket.once("connect", () => settle(true));
      socket.once("timeout", () => settle(false));
      socket.once("error", () => settle(false));
    } catch {
      resolve4(false);
    }
  });
  if (!taken) return;
  throw Object.assign(new Error(`listen EADDRINUSE: address already in use ${address}:${port}`), {
    code: "EADDRINUSE",
    errno: -48,
    syscall: "listen",
    address,
    port
  });
}
function compilePath(pattern) {
  if (pattern === "*" || pattern === "/*") {
    return { pattern, regex: /^.*$/, paramNames: [] };
  }
  const prefix = pattern.endsWith("/*");
  const body = prefix ? pattern.slice(0, -2) : pattern;
  const paramNames = [];
  let source = "^";
  for (let i = 0; i < body.length; i++) {
    const char = body[i];
    if (char === "*" && body[i - 1] === "/" && (i + 1 === body.length || body[i + 1] === "/")) {
      source += "[^/]+";
      continue;
    }
    if (char !== ":") {
      source += escapeRegex(char);
      continue;
    }
    let name = "";
    i++;
    while (i < body.length && /[A-Za-z0-9_]/.test(body[i])) {
      name += body[i];
      i++;
    }
    i--;
    paramNames.push(name);
    if (body[i + 1] === "{") {
      const close = body.indexOf("}", i + 2);
      if (close < 0) throw new Error(`Invalid route pattern: ${pattern}`);
      const expr = body.slice(i + 2, close);
      source += `(${expr})`;
      i = close;
    } else {
      source += "([^/]+)";
    }
  }
  source += prefix ? "(?:/.*)?$" : "$";
  return { pattern, regex: new RegExp(source), paramNames };
}
function matchPath(compiled, path) {
  const match = compiled.regex.exec(path);
  if (!match) return null;
  const params = {};
  for (let i = 0; i < compiled.paramNames.length; i++) {
    params[compiled.paramNames[i]] = decodePathParam(match[i + 1] ?? "");
  }
  return params;
}
function decodePathParam(value) {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}
function escapeRegex(value) {
  return value.replace(/[|\\{}()[\]^$+*?.]/g, "\\$&");
}
function defaultContentType(headers, contentType) {
  const out = new Headers(headers);
  if (!out.has("Content-Type")) {
    out.set("Content-Type", contentType);
  }
  return out;
}
function formDataToObject(formData) {
  const out = {};
  for (const [key, value] of formData) {
    appendBodyValue(out, key, value);
  }
  return out;
}
function appendBodyValue(target, key, value) {
  const existing = target[key];
  if (existing === void 0) {
    target[key] = value;
  } else if (Array.isArray(existing)) {
    existing.push(value);
  } else {
    target[key] = [existing, value];
  }
}
var BadRequestError = class extends Error {
};
var InvalidHostError = class extends BadRequestError {
  constructor() {
    super("Invalid Host header");
  }
};
function hostAuthority(host) {
  if (/[\s/?#@\\]/.test(host)) throw new InvalidHostError();
  try {
    new URL(`http://${host}`);
  } catch {
    throw new InvalidHostError();
  }
  return host;
}
function requestUrl(rawTarget, host) {
  if (!rawTarget.startsWith("/") || rawTarget.startsWith("//") || rawTarget.startsWith("/\\")) {
    throw new BadRequestError("Invalid request target");
  }
  const base = new URL(`http://${host}`);
  let url;
  try {
    url = new URL(rawTarget, base);
  } catch {
    throw new BadRequestError("Invalid request target");
  }
  if (url.origin !== base.origin) {
    throw new BadRequestError("Invalid request target");
  }
  return url;
}
function nodeRequestToFetchRequest(req, signal) {
  const host = hostAuthority(req.headers.host ?? "localhost");
  const url = requestUrl(req.url ?? "/", host);
  const headers = new Headers();
  for (const [key, value] of Object.entries(req.headers)) {
    if (value == null) continue;
    if (Array.isArray(value)) {
      for (const item of value) headers.append(key, item);
    } else {
      headers.set(key, value);
    }
  }
  const method = req.method ?? "GET";
  const hasBody = method !== "GET" && method !== "HEAD";
  return new Request(url.toString(), {
    method,
    headers,
    body: hasBody ? req : void 0,
    signal,
    duplex: "half"
  });
}
async function writeFetchResponse(res, response, headOnly, signal) {
  res.statusCode = response.status;
  res.statusMessage = response.statusText;
  const headersWithCookies = response.headers;
  const cookies = headersWithCookies.getSetCookie?.();
  response.headers.forEach((value, key) => {
    if (key.toLowerCase() === "set-cookie" && cookies && cookies.length > 0) return;
    res.setHeader(key, value);
  });
  if (cookies && cookies.length > 0) {
    res.setHeader("Set-Cookie", cookies);
  }
  if (headOnly && response.body) void response.body.cancel().catch(() => {
  });
  if (headOnly || !response.body) {
    res.end();
    return;
  }
  const reader = response.body.getReader();
  let aborted = signal?.aborted === true;
  if (aborted) void reader.cancel().catch(() => {
  });
  const onAbort = () => {
    aborted = true;
    void reader.cancel().catch(() => {
    });
  };
  signal?.addEventListener("abort", onAbort, { once: true });
  try {
    while (!aborted) {
      const { done, value } = await reader.read();
      if (done) break;
      if (aborted) break;
      const pending = writeChunk(res, value, signal);
      if (pending) await pending;
    }
    if (aborted) {
      res.destroy();
      return;
    }
    res.end();
  } catch (err) {
    void reader.cancel().catch(() => {
    });
    destroyAfterFlush(res, err instanceof Error ? err : void 0);
  } finally {
    signal?.removeEventListener("abort", onAbort);
  }
}
function destroyAfterFlush(res, err) {
  if (res.destroyed) return;
  res.write("", () => res.destroy(err));
}
function writeChunk(res, chunk, signal) {
  if (signal?.aborted) return void 0;
  if (res.destroyed) throw new Error("Response closed before write");
  if (res.write(chunk)) return void 0;
  return new Promise((resolve4, reject) => {
    const cleanup = () => {
      res.off("drain", onDrain);
      res.off("close", onClose);
      signal?.removeEventListener("abort", onAbort);
    };
    const onDrain = () => {
      cleanup();
      resolve4();
    };
    const onClose = () => {
      cleanup();
      reject(new Error("Response closed before drain"));
    };
    const onAbort = () => {
      cleanup();
      resolve4();
    };
    res.once("drain", onDrain);
    res.once("close", onClose);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}
var HANDSHAKE_GUID = "258EAFA5-E914-47DA-95CA-C5AB0DC85B11";
var OPCODE = {
  continuation: 0,
  text: 1,
  binary: 2,
  close: 8,
  ping: 9,
  pong: 10
};
var CLOSE_NORMAL = 1e3;
var CLOSE_PROTOCOL_ERROR = 1002;
var CLOSE_UNSUPPORTED_DATA = 1003;
var CLOSE_TOO_LARGE = 1009;
var MAX_MESSAGE_BYTES = 32 * 1024 * 1024;
var MAX_FRAGMENTS = 1024;
var COMPACT_CHUNKS = 64;
function headerValue(headers, name) {
  const value = headers[name];
  return Array.isArray(value) ? value[0] : value;
}
function isWebSocketUpgrade(headers) {
  const upgrade = headerValue(headers, "upgrade");
  const key = headerValue(headers, "sec-websocket-key");
  const version = headerValue(headers, "sec-websocket-version");
  return upgrade?.toLowerCase() === "websocket" && typeof key === "string" && key.length > 0 && version === "13";
}
function acceptKey(key) {
  return createHash("sha1").update(`${key}${HANDSHAKE_GUID}`).digest("base64");
}
function closePayload(code, reason) {
  const text = Buffer.from(reason, "utf8");
  const payload = Buffer.allocUnsafe(2 + text.length);
  payload.writeUInt16BE(code, 0);
  text.copy(payload, 2);
  return payload;
}
function encodeFrame(opcode, payload) {
  const length = payload.length;
  const headerLength = length < 126 ? 2 : length < 65536 ? 4 : 10;
  const frame = Buffer.allocUnsafe(headerLength + length);
  frame[0] = 128 | opcode;
  if (length < 126) {
    frame[1] = length;
  } else if (length < 65536) {
    frame[1] = 126;
    frame.writeUInt16BE(length, 2);
  } else {
    frame[1] = 127;
    frame.writeBigUInt64BE(BigInt(length), 2);
  }
  payload.copy(frame, headerLength);
  return frame;
}
function frameReader(handlers) {
  let chunks = [];
  let first = 0;
  let offset = 0;
  let buffered = 0;
  let partial = [];
  let partialBytes = 0;
  let fragments = 0;
  let inMessage = false;
  let stopped = false;
  const stop = (code) => {
    if (stopped) return;
    stopped = true;
    handlers.end(code);
  };
  const peek = (length) => {
    const out = Buffer.allocUnsafe(length);
    let written = 0;
    let index = first;
    let at = offset;
    while (written < length) {
      const chunk = chunks[index];
      const take = Math.min(chunk.length - at, length - written);
      chunk.copy(out, written, at, at + take);
      written += take;
      at += take;
      if (at === chunk.length) {
        index += 1;
        at = 0;
      }
    }
    return out;
  };
  const read = (length) => {
    const out = Buffer.allocUnsafe(length);
    let written = 0;
    while (written < length) {
      const chunk = chunks[first];
      const take = Math.min(chunk.length - offset, length - written);
      chunk.copy(out, written, offset, offset + take);
      written += take;
      offset += take;
      if (offset === chunk.length) {
        first += 1;
        offset = 0;
      }
    }
    buffered -= length;
    if (first >= COMPACT_CHUNKS) {
      chunks = chunks.slice(first);
      first = 0;
    }
    return out;
  };
  const consume = () => {
    while (!stopped && buffered >= 2) {
      const header = peek(2);
      const lead = header[0];
      const flags = header[1];
      const fin = (lead & 128) !== 0;
      const opcode = lead & 15;
      let length = flags & 127;
      let headerLength = 2;
      if (length === 126) {
        headerLength = 4;
        if (buffered < headerLength) return;
        length = peek(4).readUInt16BE(2);
      } else if (length === 127) {
        headerLength = 10;
        if (buffered < headerLength) return;
        const wide = peek(10).readBigUInt64BE(2);
        if (wide > BigInt(MAX_MESSAGE_BYTES)) {
          stop(CLOSE_TOO_LARGE);
          return;
        }
        length = Number(wide);
      }
      if ((flags & 128) === 0) {
        stop(CLOSE_PROTOCOL_ERROR);
        return;
      }
      if (length > MAX_MESSAGE_BYTES) {
        stop(CLOSE_TOO_LARGE);
        return;
      }
      if (buffered < headerLength + 4 + length) return;
      read(headerLength);
      const mask = read(4);
      const payload = read(length);
      for (let index = 0; index < payload.length; index += 1)
        payload[index] = payload[index] ^ mask[index % 4];
      if (opcode === OPCODE.close) {
        stop(payload.length >= 2 ? payload.readUInt16BE(0) : CLOSE_NORMAL);
        return;
      }
      if (opcode === OPCODE.ping) {
        handlers.write(OPCODE.pong, payload);
        continue;
      }
      if (opcode === OPCODE.pong) continue;
      if (opcode === OPCODE.binary) {
        stop(CLOSE_UNSUPPORTED_DATA);
        return;
      }
      if (opcode === OPCODE.text) {
        if (inMessage) {
          stop(CLOSE_PROTOCOL_ERROR);
          return;
        }
        inMessage = true;
        partial = [];
        partialBytes = 0;
        fragments = 0;
      } else if (opcode !== OPCODE.continuation) {
        stop(CLOSE_PROTOCOL_ERROR);
        return;
      } else if (!inMessage) {
        stop(CLOSE_PROTOCOL_ERROR);
        return;
      }
      fragments += 1;
      if (fragments > MAX_FRAGMENTS) {
        stop(CLOSE_TOO_LARGE);
        return;
      }
      partial.push(payload);
      partialBytes += payload.length;
      if (partialBytes > MAX_MESSAGE_BYTES) {
        stop(CLOSE_TOO_LARGE);
        return;
      }
      if (!fin) continue;
      const whole = partial.length === 1 ? partial[0] : Buffer.concat(partial, partialBytes);
      partial = [];
      partialBytes = 0;
      fragments = 0;
      inMessage = false;
      handlers.message(whole.toString("utf8"));
    }
  };
  return {
    push(chunk) {
      chunks.push(chunk);
      buffered += chunk.length;
      consume();
    }
  };
}
function acceptWebSocket(request, socket, head2) {
  const key = headerValue(request.headers, "sec-websocket-key");
  if (key === void 0 || !isWebSocketUpgrade(request.headers)) return void 0;
  const messages = [];
  const closes = [];
  const early = [];
  let open22 = true;
  const write = (opcode, payload) => {
    if (open22) socket.write(encodeFrame(opcode, payload));
  };
  const end = (code) => {
    if (!open22) return;
    write(OPCODE.close, closePayload(code, ""));
    open22 = false;
    for (const handler of closes) handler();
    socket.end();
  };
  socket.on("error", () => end(CLOSE_NORMAL));
  socket.on("close", () => end(CLOSE_NORMAL));
  socket.on("end", () => end(CLOSE_NORMAL));
  const reader = frameReader({
    write,
    end,
    message(text) {
      if (messages.length === 0) {
        early.push(text);
        return;
      }
      for (const handler of messages) handler(text);
    }
  });
  socket.write(
    [
      "HTTP/1.1 101 Switching Protocols",
      "Upgrade: websocket",
      "Connection: Upgrade",
      `Sec-WebSocket-Accept: ${acceptKey(key)}`,
      "",
      ""
    ].join("\r\n")
  );
  socket.on("data", (chunk) => reader.push(chunk));
  if (head2 !== void 0 && head2.length > 0) reader.push(head2);
  return {
    get open() {
      return open22;
    },
    send(text) {
      write(OPCODE.text, Buffer.from(text, "utf8"));
    },
    close(code = CLOSE_NORMAL, reason = "") {
      if (!open22) return;
      write(OPCODE.close, closePayload(code, reason));
      open22 = false;
      for (const handler of closes) handler();
      socket.end();
    },
    onMessage(handler) {
      messages.push(handler);
      while (early.length > 0) handler(early.shift());
    },
    onClose(handler) {
      closes.push(handler);
    }
  };
}
var MAX_DELIVERIES = 1e3;
var MAX_REDIRECTS = 20;
var DELIVERY_TIMEOUT_MS = 1e4;
function bareHostname(hostname) {
  return hostname.toLowerCase().replace(/^\[|\]$/g, "");
}
function isLocalhostName(hostname) {
  const host = bareHostname(hostname).replace(/\.$/, "");
  return host === "localhost" || host.endsWith(".localhost");
}
var LOOPBACK_ADDRESSES = [
  { address: "127.0.0.1", family: 4 },
  { address: "::1", family: 6 }
];
var resolveWithDns = async (hostname) => {
  const host = bareHostname(hostname);
  const family = isIP2(host);
  if (family !== 0) return [{ address: host, family }];
  if (isLocalhostName(host)) return LOOPBACK_ADDRESSES.map((entry) => ({ ...entry }));
  const resolved = await lookup2(host, { all: true });
  return resolved.map((entry) => ({ address: entry.address, family: entry.family }));
};
var sendPinnedRequest = (request) => new Promise((resolve4, reject) => {
  const send = request.url.protocol === "https:" ? httpsRequest : httpRequest;
  const hostname = bareHostname(request.url.hostname);
  const pinned = request.address;
  const pinnedLookup = (_host, options, callback) => {
    if (options.all) callback(null, [{ address: pinned.address, family: pinned.family }]);
    else callback(null, pinned.address, pinned.family);
  };
  const headers = { ...request.headers };
  if (request.body !== void 0 && !Object.keys(headers).some((name) => name.toLowerCase() === "content-length")) {
    headers["Content-Length"] = String(Buffer.byteLength(request.body));
  }
  const req = send(
    {
      protocol: request.url.protocol,
      hostname,
      port: request.url.port ? Number(request.url.port) : void 0,
      path: `${request.url.pathname}${request.url.search}`,
      method: request.method,
      headers,
      lookup: pinnedLookup,
      // A one-off agent opens a fresh socket for this attempt, so the pinned lookup always runs.
      agent: false,
      signal: request.signal,
      ...request.url.protocol === "https:" && isIP2(hostname) === 0 ? { servername: hostname } : {}
    },
    (response) => {
      response.resume();
      const status = response.statusCode ?? 0;
      const location = response.headers.location;
      resolve4({
        status,
        ok: status >= 200 && status < 300,
        ...location ? { location } : {}
      });
    }
  );
  req.once("error", reject);
  req.end(request.body);
});
function isRedirectStatus(status) {
  return status === 301 || status === 302 || status === 303 || status === 307 || status === 308;
}
async function sendToValidatedAddress(transport, request, addresses) {
  let lastError;
  for (const address of addresses) {
    try {
      return await transport({ ...request, address });
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError instanceof Error ? lastError : new Error(`no reachable address for ${request.url.hostname}`);
}
async function resolveWithinSignal(lookup3, signal) {
  const reason = () => signal.reason instanceof Error ? signal.reason : new Error("The callback address lookup was aborted.");
  if (signal.aborted) throw reason();
  let onAbort = () => {
  };
  const aborted = new Promise((_resolve, reject) => {
    onAbort = () => reject(reason());
    signal.addEventListener("abort", onAbort, { once: true });
  });
  try {
    return await Promise.race([lookup3, aborted]);
  } finally {
    signal.removeEventListener("abort", onAbort);
  }
}
function githubHeaders({ event, body, subscription, deliveryId }) {
  const headers = {
    "Content-Type": "application/json",
    "X-GitHub-Event": event,
    "X-GitHub-Delivery": String(deliveryId)
  };
  if (subscription.secret) {
    const hmac = createHmac("sha256", subscription.secret).update(body).digest("hex");
    headers["X-Hub-Signature-256"] = `sha256=${hmac}`;
  }
  return headers;
}
var WebhookDispatcher = class {
  constructor(options = {}) {
    this.options = options;
    if (options.neutral) this.headerFactory = () => ({ "Content-Type": "application/json" });
  }
  subscriptions = [];
  deliveries = [];
  subscriptionIdCounter = 1;
  deliveryIdCounter = 1;
  headerFactory = githubHeaders;
  setHeaderFactory(factory) {
    this.headerFactory = factory;
  }
  register(sub) {
    const { id: explicitId, ...rest } = sub;
    const id = explicitId !== void 0 ? explicitId : this.subscriptionIdCounter++;
    if (id >= this.subscriptionIdCounter) {
      this.subscriptionIdCounter = id + 1;
    }
    const subscription = { ...rest, id };
    this.subscriptions.push(subscription);
    return subscription;
  }
  unregister(id) {
    const idx = this.subscriptions.findIndex((s) => s.id === id);
    if (idx === -1) return false;
    this.subscriptions.splice(idx, 1);
    return true;
  }
  getSubscription(id) {
    return this.subscriptions.find((s) => s.id === id);
  }
  getSubscriptions(owner, repo) {
    return this.subscriptions.filter((s) => {
      if (owner && s.owner !== owner) return false;
      if (repo !== void 0 && s.repo !== repo) return false;
      return true;
    });
  }
  updateSubscription(id, data) {
    const sub = this.subscriptions.find((s) => s.id === id);
    if (!sub) return void 0;
    Object.assign(sub, data);
    return sub;
  }
  async dispatch(event, action, payload, owner, repo, options = {}) {
    const matchingSubs = this.subscriptions.filter((s) => {
      if (!s.active) return false;
      if (s.owner !== owner) return false;
      if (repo !== void 0) {
        if (s.repo !== repo) return false;
      } else if (s.repo !== void 0) {
        return false;
      }
      return event === "ping" || s.events.includes("*") || s.events.includes(event);
    });
    for (const sub of matchingSubs) {
      await this.deliver(sub, event, action, payload, options);
    }
  }
  async redeliver(deliveryId, options = {}) {
    const original = this.deliveries.find((delivery) => delivery.id === deliveryId);
    if (!original) return void 0;
    const sub = this.getSubscription(original.hook_id);
    if (!sub?.active) return void 0;
    const policy = original.redirect ?? sub.redirect;
    return this.deliver(sub, original.event, original.action, original.payload, {
      headers: options.headers,
      redelivery_of: original.id,
      redelivery_count: (original.redelivery_count ?? 0) + 1,
      ...policy ? { redirect: policy } : {}
    });
  }
  async deliver(sub, event, action, payload, options = {}) {
    const body = JSON.stringify(payload);
    if (options.redirect) sub.redirect = options.redirect;
    const redirect = options.redirect ?? sub.redirect ?? "follow";
    const delivery = {
      id: this.deliveryIdCounter++,
      hook_id: sub.id,
      event,
      action,
      payload: body === void 0 ? void 0 : JSON.parse(body),
      status_code: null,
      delivered_at: (/* @__PURE__ */ new Date()).toISOString(),
      duration: null,
      success: false,
      ...options.redelivery_of !== void 0 ? { redelivery_of: options.redelivery_of, redelivery_count: options.redelivery_count } : {},
      ...redirect === "manual" ? { redirect } : {}
    };
    this.deliveries.push(delivery);
    if (this.deliveries.length > MAX_DELIVERIES) {
      this.deliveries.splice(0, this.deliveries.length - MAX_DELIVERIES);
    }
    try {
      const headers = {
        ...this.headerFactory({ event, action, body, subscription: sub, deliveryId: delivery.id }),
        ...options.headers
      };
      const start = Date.now();
      const response = sub.egress ? await this.deliverPinned(sub, sub.egress, headers, body, redirect) : await this.deliverFetched(sub, headers, body, redirect);
      delivery.duration = Date.now() - start;
      delivery.status_code = response.status;
      delivery.success = response.ok;
    } catch {
      delivery.duration = 0;
      delivery.success = false;
    }
    return delivery;
  }
  deliverySignal(timeoutMs = DELIVERY_TIMEOUT_MS) {
    const timeout = AbortSignal.timeout(timeoutMs);
    return this.options.signal ? AbortSignal.any([this.options.signal, timeout]) : timeout;
  }
  async resolveAddresses(hostname) {
    const resolve4 = this.options.resolver ?? resolveWithDns;
    const addresses = await resolve4(hostname);
    if (addresses.length === 0) throw new Error(`no address for ${hostname}`);
    return addresses;
  }
  /**
   * Reports the first resolved address the policy refuses, so a caller can turn away a request URL before it is
   * stored. An unresolvable or abandoned name is left to the delivery attempt, which refuses to connect without
   * an address.
   */
  async findBlockedAddress(url, policy, signal) {
    let addresses;
    try {
      const lookup3 = this.resolveAddresses(url.hostname);
      addresses = signal ? await resolveWithinSignal(lookup3, signal) : await lookup3;
    } catch {
      return void 0;
    }
    return addresses.find((resolved) => !policy.allowsAddress(url, resolved.address))?.address;
  }
  /**
   * Delivers one request to an address the policy approves without registering a subscription. The hostname is
   * resolved per attempt, every resolved address is checked, and the connection is pinned to an accepted address.
   */
  async sendPinned(options) {
    const transport = this.options.transport ?? sendPinnedRequest;
    const signal = this.deliverySignal(options.timeoutMs);
    const redirect = options.redirect ?? "follow";
    let target = options.url;
    let method = options.method ?? "POST";
    let body = options.body;
    for (let hop = 0; ; hop++) {
      const addresses = await resolveWithinSignal(this.resolveAddresses(target.hostname), signal);
      const refused = addresses.find((address) => !options.policy.allowsAddress(target, address.address));
      if (refused) throw new Error(`blocked egress address for ${target.hostname}`);
      const response = await sendToValidatedAddress(
        transport,
        { url: target, method, headers: options.headers, body, signal },
        addresses
      );
      if (redirect !== "follow" || !isRedirectStatus(response.status) || !response.location) return response;
      if (hop >= MAX_REDIRECTS) throw new Error(`redirect limit reached for ${options.url.hostname}`);
      target = new URL(response.location, target);
      if (response.status === 303 || (response.status === 301 || response.status === 302) && method !== "GET") {
        method = "GET";
        body = void 0;
      }
    }
  }
  async deliverFetched(sub, headers, body, redirect) {
    const response = await fetch(sub.url, {
      method: "POST",
      headers,
      body,
      redirect,
      signal: this.deliverySignal()
    });
    return { status: response.status, ok: response.ok };
  }
  /**
   * Every attempt resolves the hostname again and checks every resolved address before the connection opens, then
   * connects to one of those accepted addresses, trying the next one when a connection fails. Redirects are
   * followed here rather than inside the transport, so a followed hop is validated the same way, and a redelivery
   * repeats the whole check.
   */
  async deliverPinned(sub, policy, headers, body, redirect) {
    const transport = this.options.transport ?? sendPinnedRequest;
    const signal = this.deliverySignal();
    let target = new URL(sub.url);
    let method = "POST";
    let payload = body;
    for (let hop = 0; ; hop++) {
      const addresses = await this.resolveAddresses(target.hostname);
      const refused = addresses.find((address) => !policy.allowsAddress(target, address.address));
      if (refused) throw new Error(`blocked egress address for ${target.hostname}`);
      const response = await sendToValidatedAddress(
        transport,
        { url: target, method, headers, body: payload, signal },
        addresses
      );
      if (redirect !== "follow" || !isRedirectStatus(response.status) || !response.location) return response;
      if (hop >= MAX_REDIRECTS) throw new Error(`redirect limit reached for ${sub.url}`);
      target = new URL(response.location, target);
      if (response.status === 303 || (response.status === 301 || response.status === 302) && method !== "GET") {
        method = "GET";
        payload = void 0;
      }
    }
  }
  getDeliveries(hookId) {
    if (hookId !== void 0) {
      return this.deliveries.filter((d) => d.hook_id === hookId);
    }
    return [...this.deliveries];
  }
  clear() {
    this.subscriptions.length = 0;
    this.deliveries.length = 0;
    this.subscriptionIdCounter = 1;
    this.deliveryIdCounter = 1;
  }
};
function createApiErrorHandler(documentationUrl) {
  return (err, c) => {
    if (documentationUrl) {
      c.set("docsUrl", documentationUrl);
    }
    return renderApiError(err, c);
  };
}
function createErrorHandler(documentationUrl) {
  return async (c, next) => {
    if (documentationUrl) {
      c.set("docsUrl", documentationUrl);
    }
    await next();
  };
}
var errorHandler = createErrorHandler();
var ApiError = class extends Error {
  constructor(status, message, errors) {
    super(message);
    this.status = status;
    this.errors = errors;
    this.name = "ApiError";
  }
};
function notFound(resource) {
  return new ApiError(404, resource ? `${resource} not found` : "Not Found");
}
var isDebug = typeof process !== "undefined" && (process.env.DEBUG === "1" || process.env.DEBUG === "true" || process.env.EMULATE_DEBUG === "1");
function debug(label, ...args) {
  if (isDebug) {
    console.log(`[${label}]`, ...args);
  }
}
function authMiddleware(tokens, appKeyResolver, fallbackUser, readRequestToken) {
  return async (c, next) => {
    const authHeader = c.req.header("Authorization");
    const token = authHeader ? authHeader.replace(/^(Bearer|token)\s+/i, "").trim() : (await readRequestToken?.(c))?.trim() ?? "";
    if (token) {
      if (token.startsWith("eyJ") && appKeyResolver) {
        try {
          const [, payloadB64] = token.split(".");
          const payload = JSON.parse(Buffer.from(payloadB64, "base64url").toString());
          const appId = typeof payload.iss === "string" ? parseInt(payload.iss, 10) : payload.iss;
          if (typeof appId === "number" && !isNaN(appId)) {
            const appInfo = appKeyResolver(appId);
            if (appInfo) {
              const publicKey = createPublicKey(appInfo.privateKey);
              await jwtVerify(token, publicKey, { algorithms: ["RS256"] });
              c.set("authApp", {
                appId,
                slug: appInfo.slug,
                name: appInfo.name
              });
            }
          }
        } catch {
        }
      } else {
        let user = tokens.get(token);
        if (!user && fallbackUser && token.length > 0) {
          debug("auth", "fallback user for unknown token", { login: fallbackUser.login, id: fallbackUser.id });
          user = { login: fallbackUser.login, id: fallbackUser.id, scopes: fallbackUser.scopes };
        }
        if (user) {
          c.set("authUser", user);
          c.set("authToken", token);
          c.set("authScopes", user.scopes);
        }
      }
    }
    await next();
  };
}
var __dirname = dirname(fileURLToPath(import.meta.url));
var FONTS = {
  "geist-sans.woff2": readFileSync(join(__dirname, "fonts", "geist-sans.woff2")),
  "GeistPixel-Square.woff2": readFileSync(join(__dirname, "fonts", "GeistPixel-Square.woff2"))
};
var FAVICON = readFileSync(join(__dirname, "fonts", "favicon.ico"));
function registerFontRoutes(app) {
  app.get("/_emulate/fonts/:name", (c) => {
    const name = c.req.param("name");
    const buf = FONTS[name];
    if (!buf) return c.notFound();
    return new Response(buf, {
      headers: {
        "Content-Type": "font/woff2",
        "Cache-Control": "public, max-age=31536000, immutable",
        "Access-Control-Allow-Origin": "*"
      }
    });
  });
  app.get("/_emulate/favicon.ico", (c) => {
    return new Response(FAVICON, {
      headers: {
        "Content-Type": "image/x-icon",
        "Cache-Control": "public, max-age=31536000, immutable"
      }
    });
  });
}
function createServer(plugin, options = {}) {
  const port = options.port ?? 4e3;
  const baseUrl = options.baseUrl ?? `http://localhost:${port}`;
  const app = new Hono();
  const store = new Store();
  const webhooks = new WebhookDispatcher();
  const tokenMap = /* @__PURE__ */ new Map();
  store.track(tokenMap);
  if (options.tokens) {
    for (const [token, user] of Object.entries(options.tokens)) {
      tokenMap.set(token, {
        login: user.login,
        id: user.id,
        scopes: user.scopes ?? ["repo", "user", "admin:org", "admin:repo_hook"]
      });
    }
  }
  const docsUrl = options.docsUrl ?? `https://emulate.dev/${plugin.name}`;
  registerFontRoutes(app);
  const defaultErrorHandler = createApiErrorHandler(docsUrl);
  const renderError = async (err, c) => {
    if (!plugin.formatError) return defaultErrorHandler(err, c);
    try {
      const response = await plugin.formatError(err, c, errorStatus(err));
      if (response instanceof Response) return response;
    } catch {
    }
    return defaultErrorHandler(err, c);
  };
  app.onError(renderError);
  if (plugin.cors !== false) app.use("*", cors(plugin.cors));
  app.use("*", createErrorHandler(docsUrl));
  app.use("*", authMiddleware(tokenMap, options.appKeyResolver, options.fallbackUser, plugin.requestToken));
  if (plugin.rateLimit !== false) {
    const rateLimitCounters = /* @__PURE__ */ new Map();
    let lastPruneAt = Math.floor(Date.now() / 1e3);
    app.use("*", async (c, next) => {
      const token = c.get("authToken") ?? "__anonymous__";
      const now = Math.floor(Date.now() / 1e3);
      if (now - lastPruneAt > 3600) {
        for (const [key, val] of rateLimitCounters) {
          if (val.resetAt <= now) rateLimitCounters.delete(key);
        }
        lastPruneAt = now;
      }
      let counter = rateLimitCounters.get(token);
      if (!counter || counter.resetAt <= now) {
        counter = { remaining: 5e3, resetAt: now + 3600 };
        rateLimitCounters.set(token, counter);
      }
      counter.remaining = Math.max(0, counter.remaining - 1);
      c.header("X-RateLimit-Limit", "5000");
      c.header("X-RateLimit-Remaining", String(counter.remaining));
      c.header("X-RateLimit-Reset", String(counter.resetAt));
      c.header("X-RateLimit-Resource", "core");
      if (counter.remaining === 0) {
        return renderError(new ApiError(403, "API rate limit exceeded"), c);
      }
      await next();
    });
  }
  const requests = [];
  app.get("/_emulate/requests", (c) => c.json(requests));
  app.delete("/_emulate/requests", (c) => {
    requests.length = 0;
    return c.body(null, 204);
  });
  const handle = app.fetch;
  app.fetch = async (request) => {
    const url = new URL(request.url);
    if (url.pathname.startsWith("/_emulate/")) return handle(request);
    const textual = !/multipart|octet-stream/.test(request.headers.get("Content-Type") ?? "");
    const body = request.body && textual ? (await request.clone().text()).slice(0, 1e4) : void 0;
    const response = await handle(request);
    requests.push({
      at: (/* @__PURE__ */ new Date()).toISOString(),
      method: request.method,
      path: url.pathname,
      query: url.search,
      status: response.status,
      ...body ? { body } : {}
    });
    if (requests.length > 1e3) requests.shift();
    return response;
  };
  plugin.register(app, store, webhooks, baseUrl, tokenMap, { baseUrlDerived: options.baseUrlDerived });
  app.notFound((c) => renderError(notFound(), c));
  const upgrade = (request, socket, head2) => {
    const path = (request.url ?? "/").split("?")[0] ?? "/";
    const handler = plugin.upgrade;
    if (!handler || !isWebSocketUpgrade(request.headers)) {
      socket.end("HTTP/1.1 404 Not Found\r\nContent-Length: 0\r\nConnection: close\r\n\r\n");
      return;
    }
    let settled = false;
    const refuse = (status) => {
      if (settled) return;
      settled = true;
      socket.end(`HTTP/1.1 ${status} ${refusalText(status)}\r
Content-Length: 0\r
Connection: close\r
\r
`);
    };
    const upgradeRequest = {
      path,
      headers: request.headers,
      accept() {
        if (settled) return void 0;
        settled = true;
        const connection = acceptWebSocket(request, socket, head2);
        if (connection === void 0) refuse(400);
        return connection;
      },
      refuse
    };
    try {
      handler.call(plugin, upgradeRequest, store, baseUrl);
      if (!settled) refuse(404);
    } catch {
      settled = true;
      socket.destroy();
    }
  };
  return { app, store, webhooks, port, baseUrl, tokenMap, upgrade };
}
function refusalText(status) {
  switch (status) {
    case 400:
      return "Bad Request";
    case 403:
      return "Forbidden";
    case 404:
      return "Not Found";
    default:
      return "Error";
  }
}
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
function renderJsonDetails(label, value, open22 = false) {
  const text = JSON.stringify(value, null, 2) ?? "";
  const bounded2 = text.length > 65536 ? `${text.slice(0, 65536)}
[remaining data omitted from preview]` : text;
  return `<details class="inspector-detail"${open22 ? " open" : ""}><summary>${escapeHtml(label)}</summary><pre class="inspector-json">${escapeHtml(bounded2)}</pre></details>`;
}
function renderStateView(value) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    return renderJsonDetails("Current state", value, true);
  return Object.entries(value).map(([key, item]) => {
    if (Array.isArray(item) && item.length && item.every((row) => row && typeof row === "object" && !Array.isArray(row))) {
      const columns = [...new Set(item.slice(0, 100).flatMap(Object.keys))].slice(0, 12);
      const rows = item.slice(0, 100).map(
        (row) => `<tr>${columns.map((column) => `<td>${escapeHtml((typeof row[column] === "string" ? row[column] : JSON.stringify(row[column]))?.slice(0, 500) ?? "")}</td>`).join("")}</tr>`
      ).join("");
      return `<div class="s-card"><h2 class="section-heading">${escapeHtml(key)} <span class="badge">${item.length}</span></h2><div class="inspector-scroll"><table class="inspector-table"><thead><tr>${columns.map((column) => `<th>${escapeHtml(column)}</th>`).join("")}</tr></thead><tbody>${rows}</tbody></table></div>${item.length > 100 ? '<p class="s-subtitle">Showing the first 100 records.</p>' : ""}</div>`;
    }
    return renderJsonDetails(key, item, true);
  }).join("");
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
function filePersistence(path) {
  return {
    async load() {
      try {
        return await readFile(path, "utf-8");
      } catch {
        return null;
      }
    },
    async save(data) {
      await mkdir(dirname2(path), { recursive: true });
      const temporaryPath2 = `${path}.${randomUUID()}.tmp`;
      try {
        const file = await open(temporaryPath2, "wx", 384);
        try {
          await file.chmod(384);
          await file.writeFile(data, "utf-8");
          await file.sync();
        } finally {
          await file.close();
        }
        await rename(temporaryPath2, path);
      } finally {
        await unlink(temporaryPath2).catch(() => {
        });
      }
    },
    async initialize(data) {
      await mkdir(dirname2(path), { recursive: true });
      const temporaryPath2 = `${path}.${randomUUID()}.tmp`;
      try {
        const file = await open(temporaryPath2, "wx", 384);
        try {
          await file.chmod(384);
          await file.writeFile(data, "utf-8");
          await file.sync();
        } finally {
          await file.close();
        }
        try {
          await link(temporaryPath2, path);
          return data;
        } catch (error) {
          if (error.code !== "EEXIST") throw error;
          return await readFile(path, "utf-8");
        }
      } catch (error) {
        throw error;
      } finally {
        await unlink(temporaryPath2).catch(() => {
        });
      }
    }
  };
}
function createCustomInspector(name, baseUrl, options) {
  for (const key of Object.keys(options))
    if (!["maxRequests", "maxBodyBytes", "redact"].includes(key)) throw new Error(`Unknown inspector option: ${key}`);
  for (const key of ["maxRequests", "maxBodyBytes"])
    if (options[key] !== void 0 && (!Number.isSafeInteger(options[key]) || options[key] < (key === "maxRequests" ? 1 : 0)))
      throw new Error(`inspector.${key} must be ${key === "maxRequests" ? "a positive" : "a nonnegative"} integer`);
  if (options.redact !== void 0 && (!Array.isArray(options.redact) || options.redact.some((key) => typeof key !== "string")))
    throw new Error("inspector.redact must be an array of field names");
  const maxRequests = Math.max(1, Math.min(options.maxRequests ?? 100, 1e3));
  const maxBytes = Math.max(0, Math.min(options.maxBodyBytes ?? 8192, 65536));
  const sensitive = /* @__PURE__ */ new Set([
    "authorization",
    "proxy-authorization",
    "cookie",
    "set-cookie",
    "password",
    "secret",
    "token",
    "api_key",
    "apikey",
    "private_key",
    ...(options.redact ?? []).map((s) => s.toLowerCase())
  ]);
  function isSensitive(key) {
    if (sensitive.has(key.toLowerCase())) return true;
    const normalized = key.replace(/([a-z0-9])([A-Z])/g, "$1_$2").replace(/[-\s]/g, "_").toLowerCase();
    return sensitive.has(normalized) || /(?:^|_)(?:token|secret|password|api_key|private_key|cookie)$/.test(normalized);
  }
  const traces = [];
  const active = /* @__PURE__ */ new WeakMap();
  let epoch = 0;
  let nextId = 1;
  const assets = new Hono();
  registerFontRoutes(assets);
  const root = `${baseUrl}/_emulate`;
  function redact(value) {
    if (Array.isArray(value)) return value.map(redact);
    if (!value || typeof value !== "object") return value;
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, isSensitive(key) ? "[redacted]" : redact(item)])
    );
  }
  function headers(value) {
    return Object.fromEntries(
      [...value].map(([key, val]) => [key, isSensitive(key) ? "[redacted]" : val.slice(0, maxBytes)])
    );
  }
  async function preview(value) {
    if (!value.body || maxBytes === 0) return void 0;
    const type = value.headers.get("content-type") ?? "";
    if (!/application\/(json|[^;]+\+json)|text\/(plain|html)|application\/x-www-form-urlencoded/.test(type))
      return `[${type || "binary/streaming"} body omitted]`;
    if (Number(value.headers.get("content-length")) > maxBytes) return "[body exceeds preview limit]";
    const reader = value.clone().body.getReader();
    const parts = [];
    let size = 0;
    let timer;
    try {
      const bytes = await Promise.race([
        (async () => {
          while (true) {
            const chunk = await reader.read();
            if (chunk.done) break;
            size += chunk.value.length;
            if (size > maxBytes) throw new Error("limit");
            parts.push(chunk.value);
          }
          return Buffer.concat(parts);
        })(),
        new Promise((_, reject) => {
          timer = setTimeout(() => reject(new Error("stream")), 50);
        })
      ]);
      const text = bytes.toString("utf8");
      if (type.includes("json")) {
        try {
          return redact(JSON.parse(text));
        } catch {
          return "[invalid JSON omitted]";
        }
      }
      if (type.includes("x-www-form-urlencoded")) return redact(Object.fromEntries(new URLSearchParams(text)));
      return text;
    } catch {
      return "[large or streaming body omitted]";
    } finally {
      clearTimeout(timer);
      void reader.cancel().catch(() => {
      });
    }
  }
  function safePath(url) {
    for (const key of [...url.searchParams.keys()]) if (isSensitive(key)) url.searchParams.set(key, "[redacted]");
    return `${url.pathname}${url.search}`;
  }
  const api = {
    clear() {
      epoch++;
      traces.length = 0;
    },
    begin(request, route) {
      const trace = {
        id: nextId++,
        method: request.method,
        path: safePath(new URL(request.url)),
        route: route?.path,
        request: { headers: headers(request.headers) }
      };
      active.set(request, { trace, start: performance.now(), preview: preview(request), epoch });
      return trace.id;
    },
    recordError(request, error) {
      const entry = active.get(request);
      if (entry)
        entry.trace.error = (error instanceof Error ? error.stack ?? error.message : String(error)).slice(
          0,
          maxBytes
        );
    },
    async finish(request, response, _started) {
      const entry = active.get(request);
      if (!entry) return;
      entry.trace.duration = Math.round((performance.now() - entry.start) * 100) / 100;
      entry.trace.status = response.status;
      entry.trace.request.body = await entry.preview;
      entry.trace.response = { headers: headers(response.headers), body: await preview(response) };
      if (entry.epoch !== epoch) return;
      traces.push(entry.trace);
      if (traces.length > maxRequests) traces.splice(0, traces.length - maxRequests);
      active.delete(request);
    },
    async handle(request, runtime) {
      const url = new URL(request.url);
      if (url.pathname.startsWith("/_emulate/fonts/") || url.pathname === "/_emulate/favicon.ico")
        return assets.fetch(request);
      if (request.method === "POST" && url.pathname === "/_emulate/reset") {
        const origin = request.headers.get("origin");
        if (origin && origin !== new URL(baseUrl).origin)
          return Response.json({ error: "Origin does not match this emulator" }, { status: 403 });
        await runtime.reset();
        return new Response(null, { status: 303, headers: { Location: `${root}?tab=state` } });
      }
      if (request.method !== "GET" || url.pathname !== "/_emulate" && url.pathname !== "/_emulate/")
        return Response.json({ error: "Not Found" }, { status: 404 });
      const tab = ["requests", "routes", "state"].includes(url.searchParams.get("tab") ?? "") ? url.searchParams.get("tab") : "requests";
      const tabs = ["requests", "routes", "state"].map((id) => ({
        id,
        label: id[0].toUpperCase() + id.slice(1),
        href: `${root}?tab=${id}`
      }));
      let body = `<div class="s-card"><div class="s-title">${escapeHtml(name)}</div><p class="s-subtitle">${escapeHtml(baseUrl)}</p><form method="post" action="${escapeAttr(root)}/reset"><button type="submit" class="inspector-action">Reset to seed</button></form></div>`;
      if (tab === "state") body += renderStateView(redact(runtime.snapshot().state));
      if (tab === "routes") {
        body += `<div class="inspector-scroll"><table class="inspector-table"><thead><tr><th>Method</th><th>Path</th><th>Request</th></tr></thead><tbody>${runtime.routes().map((route) => {
          const target = `${baseUrl}${route.path.replace(/:([a-zA-Z0-9_]+)/g, "example")}`;
          const command = `curl -X ${route.method} '${target.replace(/'/g, "'\\''")}'`;
          return `<tr><td>${escapeHtml(route.method)}</td><td>${escapeHtml(route.path)}</td><td><code>${escapeHtml(command)}</code></td></tr>`;
        }).join("")}</tbody></table></div>`;
      }
      if (tab === "requests")
        body += traces.length ? [...traces].reverse().map(
          (trace) => renderJsonDetails(
            `${trace.method} ${trace.path} \xB7 ${trace.status} \xB7 ${trace.duration} ms${trace.route ? "" : " \xB7 unmatched"}`,
            trace
          )
        ).join("") : `<div class="empty">No API requests yet. Send a request to ${escapeHtml(baseUrl)} to see it here.</div>`;
      let html = renderInspectorPage(`${name} inspector`, tabs, tab, body, name);
      html = html.replaceAll('"/_emulate/', `"${root}/`).replaceAll("'/_emulate/", `'${root}/`);
      return new Response(html, {
        headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" }
      });
    }
  };
  return api;
}
function isEmulatorDefinition(value) {
  return !!value && typeof value === "object" && "kind" in value && value.kind === "emulate.http";
}
function assertEmulatorDefinition(value) {
  if (!isEmulatorDefinition(value)) throw new Error("Expected a default export created with defineEmulator()");
  if (value.apiVersion !== 1)
    throw new Error(`Unsupported emulator API version ${value.apiVersion}. Update emulate to match this plugin.`);
  if (typeof value.name !== "string" || !/^[a-z][a-z0-9-]*$/.test(value.name))
    throw new Error(
      "Emulator name must start with a lowercase letter and contain only lowercase letters, digits, and hyphens"
    );
  if (typeof value.state !== "function" || typeof value.setup !== "function")
    throw new Error(`Emulator ${value.name} must provide state() and setup()`);
  if (value.validateSeed !== void 0 && typeof value.validateSeed !== "function")
    throw new Error("validateSeed must be a function");
  if (value.cors !== void 0 && value.cors !== false && (!value.cors || typeof value.cors !== "object" || Array.isArray(value.cors)))
    throw new Error("cors must be false or a CORS options object");
  if (value.stateVersion !== void 0 && (!Number.isSafeInteger(value.stateVersion) || value.stateVersion < 1))
    throw new Error("stateVersion must be a positive integer");
}
function cloneState(value) {
  const ancestors = /* @__PURE__ */ new Set();
  function check(item, path) {
    if (item === null || typeof item === "string" || typeof item === "boolean") return;
    if (typeof item === "number" && Number.isFinite(item)) return;
    if (!item || typeof item !== "object") throw new Error(`State at ${path} must be JSON-compatible`);
    if (ancestors.has(item)) throw new Error(`Circular state at ${path}`);
    const proto = Object.getPrototypeOf(item);
    if (!Array.isArray(item) && proto !== Object.prototype && proto !== null)
      throw new Error(`State at ${path} must be a plain object or array`);
    ancestors.add(item);
    for (const key of Reflect.ownKeys(item)) {
      if (Array.isArray(item) && key === "length") continue;
      if (typeof key !== "string") throw new Error(`Symbol state key at ${path}`);
      const descriptor = Object.getOwnPropertyDescriptor(item, key);
      if (!descriptor.enumerable || !("value" in descriptor))
        throw new Error(`State at ${path}.${key} must be an enumerable data property`);
      check(descriptor.value, `${path}.${key}`);
    }
    if (Array.isArray(item)) {
      for (let i = 0; i < item.length; i++) if (!(i in item)) throw new Error(`Sparse state array at ${path}[${i}]`);
      if (Object.keys(item).length !== item.length) throw new Error(`Extra array properties at ${path}`);
    }
    ancestors.delete(item);
  }
  check(value, "state");
  return JSON.parse(JSON.stringify(value));
}
async function bounded(promise, milliseconds, description) {
  let timer;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error(`${description} exceeded ${milliseconds}ms`)), milliseconds);
      })
    ]);
  } finally {
    clearTimeout(timer);
  }
}
async function createCustomRuntime(definition, options = {}) {
  assertEmulatorDefinition(definition);
  const baseUrl = (options.baseUrl ?? `http://${definition.name}.localhost`).replace(/\/$/, "");
  const timeout = options.shutdownTimeout ?? 5e3;
  if (!Number.isFinite(timeout) || timeout < 1) throw new Error("shutdownTimeout must be a positive number");
  if (options.inspector !== void 0 && typeof options.inspector !== "boolean" && (!options.inspector || typeof options.inspector !== "object" || Array.isArray(options.inspector)))
    throw new Error("inspector must be a boolean or an inspector options object");
  function validate(value) {
    const state = cloneState(definition.validateSeed ? definition.validateSeed(cloneState(value)) : value);
    if (!state || typeof state !== "object" || Array.isArray(state))
      throw new Error("Initial state must be a JSON-compatible object");
    return state;
  }
  const baseline = validate(options.seed === void 0 ? definition.state() : options.seed);
  function readSnapshot(value) {
    const snap = value;
    if (!snap || snap.formatVersion !== 1 || snap.definition !== definition.name || snap.stateVersion !== (definition.stateVersion ?? 1))
      throw new Error(
        `Incompatible snapshot for ${definition.name}. Supply a matching stateVersion or migrate the saved snapshot.`
      );
    return validate(snap.state);
  }
  const inspector = options.inspector ? createCustomInspector(definition.name, baseUrl, typeof options.inspector === "object" ? options.inspector : {}) : void 0;
  function dispose(gen) {
    return gen.disposed ??= disposeGeneration(gen);
  }
  async function disposeGeneration(gen) {
    gen.controller.abort();
    const errors = [];
    try {
      await bounded(
        (async () => {
          while (gen.active.size) await Promise.allSettled([...gen.active]);
        })(),
        timeout,
        "Requests draining"
      );
    } catch (error) {
      errors.push(error);
    }
    for (const callback of [...gen.disposers].reverse()) {
      try {
        await bounded(Promise.resolve().then(callback), timeout, "Emulator cleanup");
      } catch (error) {
        errors.push(error);
      }
    }
    gen.webhooks.clear();
    if (errors.length) throw new AggregateError(errors, `Cleanup failed for ${definition.name}`);
  }
  async function makeGeneration(state) {
    const controller = new AbortController();
    const gen = {
      app: new Hono({
        strictRoutes: true,
        strictJson: true,
        onError(error, req) {
          inspector?.recordError(req, error);
          if (!(error && typeof error === "object" && "status" in error && Number(error.status) < 500))
            console.error(`[${definition.name}]`, error);
        }
      }),
      state: cloneState(state),
      controller,
      disposers: [],
      active: /* @__PURE__ */ new Set(),
      webhooks: new WebhookDispatcher({ signal: controller.signal, neutral: true })
    };
    preserveHeadBody(gen.app);
    gen.app.onError((error, c) => {
      const status = error && typeof error === "object" && "status" in error ? Number(error.status) : 500;
      return c.json(
        { error: error instanceof Error ? error.message : "Internal Server Error" },
        Number.isInteger(status) && status >= 400 && status <= 599 ? status : 500
      );
    });
    gen.app.notFound((c) => c.json({ error: "Not Found" }, 404));
    if (definition.cors !== false) gen.app.use(cors(definition.cors));
    try {
      const result = definition.setup({
        app: gen.app,
        state: gen.state,
        baseUrl,
        signal: controller.signal,
        webhooks: gen.webhooks,
        onDispose: (fn) => gen.disposers.push(fn)
      });
      if (result && typeof result.then === "function") {
        void Promise.resolve(result).catch(() => {
        });
        throw new Error("setup() must be synchronous; register asynchronous cleanup with onDispose()");
      }
      cloneState(gen.state);
      return gen;
    } catch (error) {
      await dispose(gen).catch((cleanup) => console.error(cleanup));
      throw error;
    }
  }
  let initial = baseline;
  if (options.persistence && !options.resetPersistence) {
    const raw = await options.persistence.load();
    if (raw !== null) {
      try {
        initial = readSnapshot(JSON.parse(raw));
      } catch (error) {
        throw new Error(`Cannot restore ${definition.name}: ${error instanceof Error ? error.message : error}`, {
          cause: error
        });
      }
    }
  }
  let generation = await makeGeneration(initial);
  let closed = false;
  let transition = Promise.resolve();
  let saving = Promise.resolve();
  let saveRevision = 0;
  let closing;
  const snapshot = () => ({
    formatVersion: 1,
    definition: definition.name,
    stateVersion: definition.stateVersion ?? 1,
    state: cloneState(generation.state)
  });
  function save(serialized) {
    if (!options.persistence) return Promise.resolve();
    const data = serialized ?? JSON.stringify(snapshot());
    saveRevision++;
    saving = saving.catch(() => {
    }).then(() => options.persistence.save(data));
    return saving;
  }
  function trackBody(gen, response, savedSnapshot, savedRevision) {
    if (!response.body) return response;
    const reader = response.body.getReader();
    let resolveDone;
    const done = new Promise((resolve4) => {
      resolveDone = resolve4;
    });
    gen.active.add(done);
    void done.then(() => gen.active.delete(done));
    let settled = false;
    let stopped = false;
    let abort;
    async function finish(persist) {
      if (settled) return;
      settled = true;
      gen.controller.signal.removeEventListener("abort", abort);
      try {
        if (persist && savedSnapshot !== void 0 && gen === generation && !gen.controller.signal.aborted) {
          const current = JSON.stringify(snapshot());
          if (current !== savedSnapshot || saveRevision !== savedRevision) await save(current);
        }
      } catch (error) {
        console.error(`[${definition.name}] persistence failed`, error);
        throw new Error("Could not persist emulator state", { cause: error });
      } finally {
        resolveDone();
      }
    }
    const body = new ReadableStream({
      start(controller) {
        abort = () => {
          if (stopped) return;
          stopped = true;
          controller.error(gen.controller.signal.reason);
          void reader.cancel(gen.controller.signal.reason).catch(() => {
          }).finally(() => {
            void finish(false);
          });
        };
        gen.controller.signal.addEventListener("abort", abort, { once: true });
        if (gen.controller.signal.aborted) abort();
      },
      async pull(controller) {
        try {
          const chunk = await reader.read();
          if (stopped) return;
          if (chunk.done) {
            await finish(true);
            controller.close();
          } else controller.enqueue(chunk.value);
        } catch (error) {
          if (stopped) return;
          await finish(true).catch(() => {
          });
          controller.error(error);
        }
      },
      async cancel(reason) {
        stopped = true;
        try {
          await reader.cancel(reason);
        } finally {
          await finish(true);
        }
      }
    });
    return new Response(body, { status: response.status, statusText: response.statusText, headers: response.headers });
  }
  function replace(state) {
    if (closed) return Promise.reject(new Error("Emulator is closed"));
    const pending = transition.catch(() => {
    }).then(async () => {
      const next = await makeGeneration(state);
      const old = generation;
      let cleanupError;
      try {
        await dispose(old);
      } catch (error) {
        cleanupError = error;
      }
      generation = next;
      inspector?.clear();
      await save();
      if (cleanupError) throw cleanupError;
    });
    transition = pending.catch(() => {
    });
    return pending;
  }
  const runtime = {
    baseUrl,
    inspectorUrl: inspector ? `${baseUrl}/_emulate` : void 0,
    snapshot,
    reset: () => replace(baseline),
    restore(value) {
      try {
        return replace(readSnapshot(value));
      } catch (error) {
        return Promise.reject(error);
      }
    },
    async fetch(request) {
      if (closed) return Response.json({ error: "Emulator is closed" }, { status: 503 });
      let observed;
      do {
        observed = transition;
        await observed;
      } while (observed !== transition);
      if (closed) return Response.json({ error: "Emulator is closed" }, { status: 503 });
      const pathname = new URL(request.url).pathname;
      if (pathname === "/_emulate" || pathname.startsWith("/_emulate/")) {
        return inspector ? inspector.handle(request, { snapshot, reset: runtime.reset, routes: () => generation.app.routeTable }) : Response.json({ error: "Not Found" }, { status: 404 });
      }
      const gen = generation;
      const task = (async () => {
        const req = new Request(request, { signal: AbortSignal.any([request.signal, gen.controller.signal]) });
        const started = inspector?.begin(req, gen.app.matchedRoute(req.method, pathname));
        let response = await gen.app.fetch(req);
        let savedSnapshot;
        let savedRevision;
        if (gen === generation && !gen.controller.signal.aborted) {
          try {
            savedSnapshot = options.persistence ? JSON.stringify(snapshot()) : void 0;
            const pendingSave = save(savedSnapshot);
            savedRevision = saveRevision;
            await pendingSave;
          } catch (error) {
            console.error(`[${definition.name}] persistence failed`, error);
            void response.body?.cancel().catch(() => {
            });
            savedSnapshot = void 0;
            savedRevision = void 0;
            response = Response.json({ error: "Could not persist emulator state" }, { status: 500 });
          }
        }
        response = trackBody(gen, response, savedSnapshot, savedRevision);
        if (request.method === "HEAD") {
          void response.body?.cancel().catch(() => {
          });
          response = new Response(null, {
            status: response.status,
            statusText: response.statusText,
            headers: response.headers
          });
        }
        if (gen === generation && !gen.controller.signal.aborted) await inspector?.finish(req, response, started);
        return response;
      })();
      gen.active.add(task);
      try {
        return await task;
      } finally {
        gen.active.delete(task);
      }
    },
    request(path, init) {
      return runtime.fetch(new Request(new URL(path, `${baseUrl}/`), init));
    },
    close() {
      if (closing) return closing;
      closed = true;
      closing = (async () => {
        await transition.catch(() => {
        });
        const errors = [];
        try {
          await dispose(generation);
        } catch (error) {
          errors.push(error);
        }
        try {
          await bounded(save(), timeout, "Persistence flush");
        } catch (error) {
          errors.push(error);
        }
        if (errors.length) throw new AggregateError(errors, `Could not close ${definition.name}`);
      })();
      return closing;
    }
  };
  if (options.persistence) {
    try {
      await save();
    } catch (error) {
      await runtime.close().catch(() => {
      });
      throw error;
    }
  }
  return runtime;
}

// src/project-runner.ts
import { createServer as createNetServer } from "net";

// src/config-loader.ts
import { existsSync as existsSync2, readFileSync as readFileSync4 } from "fs";
import { dirname as dirname5, resolve as resolve2, extname as extname3 } from "path";
import { parseDocument } from "yaml";

// src/project-loader.ts
import { readFileSync as readFileSync3 } from "fs";
import * as nodeModule from "module";
import { dirname as dirname4, extname as extname2, isAbsolute as isAbsolute2, join as join3 } from "path";
import { fileURLToPath as fileURLToPath2, pathToFileURL } from "url";
import { randomUUID as randomUUID2 } from "crypto";

// src/project-paths.ts
import { existsSync, readFileSync as readFileSync2, statSync } from "fs";
import { createRequire } from "module";
import { dirname as dirname3, extname, isAbsolute, join as join2, resolve } from "path";
function sourceCandidates(path) {
  const candidates = [path];
  if (/\.[cm]?js$/.test(path)) candidates.push(path.replace(/js$/, "ts"));
  if (!extname(path)) candidates.push(...[".ts", ".mts", ".js", ".mjs", ".json"].map((ext) => path + ext));
  candidates.push(...["index.ts", "index.mts", "index.js", "index.mjs"].map((name) => join2(path, name)));
  return candidates;
}
function sourceFile(path) {
  return sourceCandidates(path).find((candidate) => {
    try {
      return statSync(candidate).isFile();
    } catch {
      return false;
    }
  });
}
function jsonc(source) {
  const tokens = /"(?:\\[\s\S]|[^"\\])*"|\/\/[^\r\n]*|\/\*[\s\S]*?\*\//g;
  const comments = source.replace(tokens, (token) => token.startsWith('"') ? token : token.replace(/[^\r\n]/g, " "));
  return JSON.parse(
    comments.replace(/"(?:\\[\s\S]|[^"\\])*"|,\s*(?=[}\]])/g, (token) => token.startsWith(",") ? "" : token).replace(/^\uFEFF/, "")
  );
}
var ProjectPaths = class {
  constructor(dependencies) {
    this.dependencies = dependencies;
  }
  configs = /* @__PURE__ */ new Map();
  directories = /* @__PURE__ */ new Map();
  read(path, visiting = /* @__PURE__ */ new Set()) {
    const cached = this.configs.get(path);
    if (cached) return cached;
    if (visiting.has(path)) throw new Error(`Circular tsconfig extends: ${path}`);
    visiting.add(path);
    this.dependencies.add(path);
    let raw;
    try {
      raw = jsonc(readFileSync2(path, "utf8"));
    } catch (error) {
      throw new Error(`Cannot read TypeScript configuration ${path}`, { cause: error });
    }
    const directory = dirname3(path);
    let config = {};
    for (const base of Array.isArray(raw.extends) ? raw.extends : raw.extends ? [raw.extends] : []) {
      let file;
      if (base.startsWith(".") || isAbsolute(base)) {
        const target = resolve(directory, base);
        file = [target, `${target}.json`, join2(target, "tsconfig.json")].find((candidate) => {
          try {
            return statSync(candidate).isFile();
          } catch {
            return false;
          }
        });
      } else {
        const require2 = createRequire(path);
        try {
          file = require2.resolve(base);
        } catch {
          file = require2.resolve(`${base}/tsconfig.json`);
        }
      }
      if (!file) throw new Error(`Cannot resolve tsconfig extends "${base}" from ${path}`);
      config = { ...config, ...this.read(file, visiting) };
    }
    const options = raw.compilerOptions ?? {};
    if (options.baseUrl !== void 0) config.baseUrl = resolve(directory, options.baseUrl);
    if (options.paths !== void 0) {
      config.paths = options.paths;
      config.pathsDirectory = directory;
    }
    visiting.delete(path);
    this.configs.set(path, config);
    return config;
  }
  nearest(directory) {
    const cached = this.directories.get(directory);
    if (cached) return cached;
    const path = join2(directory, "tsconfig.json");
    this.dependencies.add(path);
    const parent = dirname3(directory);
    const config = existsSync(path) ? this.read(path) : parent === directory ? {} : this.nearest(parent);
    this.directories.set(directory, config);
    return config;
  }
  resolve(specifier, directory, missingCandidates = []) {
    const config = this.nearest(directory);
    const keys = Object.keys(config.paths ?? {}).sort((a, b) => {
      if (a === specifier) return -1;
      if (b === specifier) return 1;
      return b.split("*")[0].length - a.split("*")[0].length;
    });
    for (const key of keys) {
      const [prefix, suffix] = key.split("*");
      const wildcard = suffix !== void 0;
      if (wildcard ? !specifier.startsWith(prefix) || !specifier.endsWith(suffix) || specifier.length < prefix.length + suffix.length : key !== specifier)
        continue;
      const matched = wildcard ? specifier.slice(prefix.length, specifier.length - suffix.length) : "";
      const values = config.paths[key];
      if (!Array.isArray(values) || values.some((value) => typeof value !== "string"))
        throw new Error(`TypeScript path "${key}" must contain an array of paths`);
      for (const target of values) {
        const path = resolve(config.baseUrl ?? config.pathsDirectory, target.replace("*", matched));
        const file = sourceFile(path);
        if (file) return file;
        missingCandidates.push(...sourceCandidates(path));
      }
      break;
    }
    if (config.baseUrl) {
      const path = resolve(config.baseUrl, specifier);
      const file = sourceFile(path);
      if (file) return file;
      missingCandidates.push(...sourceCandidates(path));
    }
    return void 0;
  }
};

// src/project-loader.ts
var transformTypesAvailable = true;
var ProjectLoader = class {
  constructor(directory) {
    this.directory = directory;
    const paths = new ProjectPaths(this.dependencies);
    const track = (files) => {
      let changed = false;
      for (const file of files) {
        if (this.dependencies.has(file)) continue;
        this.dependencies.add(file);
        changed = true;
      }
      if (changed) this.onDependenciesChange?.([...this.dependencies]);
    };
    const owns = (url) => url?.startsWith("file:") && new URL(url).searchParams.get("emulate") === this.id;
    this.install = () => nodeModule.registerHooks({
      resolve: (specifier, context, nextResolve) => {
        const entry = specifier.startsWith(this.prefix);
        if (!entry && !owns(context.parentURL)) return nextResolve(specifier, context);
        const parentURL = entry ? pathToFileURL(join3(directory, "package.json")).href : context.parentURL;
        if (entry) specifier = specifier.slice(this.prefix.length);
        const local = specifier.startsWith(".") || isAbsolute2(specifier) || specifier.startsWith("file:");
        let target = specifier;
        let missingCandidates = [];
        if (local) {
          const url2 = isAbsolute2(specifier) ? pathToFileURL(specifier) : new URL(specifier, parentURL);
          const path = fileURLToPath2(url2);
          const file2 = sourceFile(path);
          if (file2) target = pathToFileURL(file2).href;
          else missingCandidates = sourceCandidates(path);
        } else if (!specifier.startsWith("node:")) {
          const previousSize = this.dependencies.size;
          const alias = paths.resolve(specifier, dirname4(fileURLToPath2(parentURL)), missingCandidates);
          if (this.dependencies.size !== previousSize) this.onDependenciesChange?.([...this.dependencies]);
          if (alias) target = pathToFileURL(alias).href;
        }
        let result;
        try {
          result = nextResolve(target, { ...context, parentURL });
        } catch (error) {
          track(missingCandidates);
          if (entry && !local)
            throw new Error(
              `Cannot load emulator package "${specifier}" from ${directory}. Install it in this project with npm install ${specifier}.`,
              { cause: error }
            );
          throw error;
        }
        if (!result.url.startsWith("file:")) return result;
        const file = fileURLToPath2(result.url);
        if (/[/\\]node_modules[/\\]/.test(file) || specifier === "emulate" || specifier.startsWith("emulate/") || specifier.startsWith("@emulators/"))
          return result;
        track([file]);
        const url = new URL(result.url);
        url.searchParams.set("emulate", this.id);
        return {
          ...result,
          url: url.href,
          ...extname2(file) === ".json" ? { importAttributes: { type: "json" } } : {}
        };
      },
      load: (url, context, nextLoad) => {
        if (!owns(url)) return nextLoad(url, context);
        const file = fileURLToPath2(url);
        const extension = extname2(file);
        if (![".ts", ".mts", ".js", ".mjs"].includes(extension) || context.format === "commonjs")
          return nextLoad(url, context);
        const originalURL = pathToFileURL(file).href;
        let source = readFileSync3(file, "utf8").replace(/^#![^\r\n]*/, "");
        if (extension === ".ts" || extension === ".mts") {
          try {
            if (transformTypesAvailable) {
              try {
                source = nodeModule.stripTypeScriptTypes(source, {
                  mode: "transform",
                  sourceMap: true,
                  sourceUrl: originalURL
                });
              } catch (error) {
                if (error instanceof TypeError && "code" in error && error.code === "ERR_INVALID_ARG_VALUE" && error.message.includes("options.mode"))
                  transformTypesAvailable = false;
                else throw error;
              }
            }
            if (!transformTypesAvailable) {
              source = nodeModule.stripTypeScriptTypes(source, { mode: "strip", sourceUrl: originalURL });
              const map = {
                version: 3,
                sources: [originalURL],
                names: [],
                mappings: ";AAAA" + ";AACA".repeat(source.split("\n").length - 1)
              };
              source += "\n//# sourceMappingURL=data:application/json;base64," + Buffer.from(JSON.stringify(map)).toString("base64");
            }
          } catch (error) {
            throw new Error(`Cannot load ${file}: ${error instanceof Error ? error.message : error}`, {
              cause: error
            });
          }
          if (transformTypesAvailable) {
            source = source.replace(
              /(\/\/# sourceMappingURL=data:application\/json;base64,)([^\s]+)/,
              (_match, prefix, encoded) => {
                const map = JSON.parse(Buffer.from(encoded, "base64").toString());
                map.mappings = ";" + map.mappings;
                return prefix + Buffer.from(JSON.stringify(map)).toString("base64");
              }
            );
          }
        } else {
          const map = {
            version: 3,
            sources: [originalURL],
            names: [],
            mappings: ";AAAA" + ";AACA".repeat(source.split("\n").length - 1)
          };
          source += `
//# sourceMappingURL=data:application/json;base64,${Buffer.from(JSON.stringify(map)).toString("base64")}`;
        }
        return {
          format: "module",
          shortCircuit: true,
          source: `import.meta.url = ${JSON.stringify(originalURL)};
${source}`
        };
      }
    });
  }
  dependencies = /* @__PURE__ */ new Set();
  onDependenciesChange;
  id = randomUUID2();
  prefix = `emulate-project:${this.id}/`;
  cache = /* @__PURE__ */ new Map();
  hooks;
  install;
  closed = false;
  load(specifier) {
    if (this.closed) return Promise.reject(new Error("Project loader is closed"));
    this.hooks ??= this.install();
    if (!this.cache.has(specifier))
      this.cache.set(
        specifier,
        (async () => {
          const bridge = "data:text/javascript,export default (specifier) => import(specifier)";
          const nativeImport = (await import(bridge)).default;
          return (await nativeImport(this.prefix + specifier)).default;
        })()
      );
    return this.cache.get(specifier);
  }
  close() {
    this.closed = true;
    this.onDependenciesChange = void 0;
    this.hooks?.deregister();
    this.cache.clear();
  }
};

// src/registry.ts
var SERVICE_NAME_LIST = [
  "vercel",
  "github",
  "google",
  "slack",
  "apple",
  "microsoft",
  "okta",
  "aws",
  "resend",
  "stripe",
  "mongoatlas",
  "clerk",
  "linear",
  "twilio",
  "ai",
  "expo",
  "webauthn",
  "shopify",
  "telegram",
  "workos"
];
var SERVICE_NAMES = SERVICE_NAME_LIST;
var SERVICE_REGISTRY = {
  vercel: {
    label: "Vercel REST API emulator",
    endpoints: "projects, deployments, domains, env vars, users, teams, file uploads, protection bypass, blob storage",
    async load() {
      const mod = await import("./dist-R5UPYF46.js");
      return { plugin: mod.vercelPlugin, seedFromConfig: mod.seedFromConfig };
    },
    defaultFallback(cfg) {
      const firstLogin = cfg?.users?.[0]?.username ?? "admin";
      return { login: firstLogin, id: 1, scopes: [] };
    },
    initConfig: {
      vercel: {
        users: [{ username: "developer", name: "Developer", email: "dev@example.com" }],
        teams: [{ slug: "my-team", name: "My Team" }],
        projects: [{ name: "my-app", team: "my-team", framework: "nextjs" }],
        integrations: [
          {
            client_id: "oac_example_client_id",
            client_secret: "example_client_secret",
            name: "My Vercel App",
            redirect_uris: ["http://localhost:3000/api/auth/callback/vercel"]
          }
        ]
      }
    }
  },
  github: {
    label: "GitHub REST API emulator",
    endpoints: "users, repos, issues, PRs, comments, reviews, labels, milestones, branches, git data, orgs, teams, releases, webhooks, search, actions, checks, rate limit",
    async load() {
      const mod = await import("./dist-UY2VMTBU.js");
      return {
        plugin: mod.githubPlugin,
        seedFromConfig: mod.seedFromConfig,
        prepareSeed: mod.prepareSeed,
        createAppKeyResolver: mod.createAppKeyResolver
      };
    },
    defaultFallback(cfg) {
      const firstLogin = cfg?.users?.[0]?.login ?? "admin";
      return { login: firstLogin, id: 1, scopes: ["repo", "user", "admin:org", "admin:repo_hook"] };
    },
    initConfig: {
      github: {
        users: [
          {
            login: "octocat",
            name: "The Octocat",
            email: "octocat@github.com",
            bio: "I am the Octocat",
            company: "GitHub",
            location: "San Francisco"
          }
        ],
        orgs: [
          {
            login: "my-org",
            name: "My Organization",
            description: "A test organization",
            members: [{ login: "octocat", role: "admin" }]
          }
        ],
        repos: [
          {
            owner: "octocat",
            name: "hello-world",
            description: "My first repository",
            language: "JavaScript",
            topics: ["hello", "world"],
            auto_init: true
          },
          {
            owner: "my-org",
            name: "org-repo",
            description: "An organization repository",
            language: "TypeScript",
            auto_init: true
          }
        ],
        oauth_apps: [
          {
            client_id: "Iv1.example_client_id",
            client_secret: "example_client_secret",
            name: "My App",
            redirect_uris: ["http://localhost:3000/api/auth/callback/github"]
          }
        ]
      }
    }
  },
  google: {
    label: "Google OAuth 2.0 / OpenID Connect + Gmail, Calendar, and Drive emulator",
    endpoints: "OAuth authorize, token exchange, userinfo, RS256 OIDC discovery and JWKS, token revocation, Gmail messages/drafts/threads/labels/history/settings, Calendar discovery/lists/events/freebusy, Drive files/uploads",
    async load() {
      const mod = await import("./dist-NT443OXU.js");
      return { plugin: mod.googlePlugin, seedFromConfig: mod.seedFromConfig };
    },
    defaultFallback(cfg) {
      const firstEmail = cfg?.users?.[0]?.email ?? "testuser@gmail.com";
      return { login: firstEmail, id: 1, scopes: ["openid", "email", "profile"] };
    },
    initConfig: {
      google: {
        users: [
          {
            email: "testuser@example.com",
            name: "Test User",
            picture: "https://lh3.googleusercontent.com/a/default-user",
            email_verified: true
          }
        ],
        oauth_clients: [
          {
            client_id: "example-client-id.apps.googleusercontent.com",
            client_secret: "GOCSPX-example_secret",
            name: "Code App (Google)",
            redirect_uris: ["http://localhost:3000/api/auth/callback/google"]
          }
        ],
        labels: [
          {
            id: "Label_ops",
            user_email: "testuser@example.com",
            name: "Ops/Review",
            color_background: "#DDEEFF",
            color_text: "#111111"
          }
        ],
        messages: [
          {
            id: "msg_welcome",
            user_email: "testuser@example.com",
            from: "welcome@example.com",
            to: "testuser@example.com",
            subject: "Welcome to the Gmail emulator",
            body_text: "You can now test Gmail, Calendar, and Drive flows locally.",
            label_ids: ["INBOX", "UNREAD", "CATEGORY_UPDATES"],
            date: "2025-01-04T10:00:00.000Z"
          }
        ],
        calendars: [
          {
            id: "primary",
            user_email: "testuser@example.com",
            summary: "testuser@example.com",
            primary: true,
            selected: true,
            time_zone: "UTC"
          }
        ],
        calendar_events: [
          {
            id: "evt_kickoff",
            user_email: "testuser@example.com",
            calendar_id: "primary",
            summary: "Project Kickoff",
            start_date_time: "2025-01-10T09:00:00.000Z",
            end_date_time: "2025-01-10T09:30:00.000Z"
          }
        ],
        drive_items: [
          {
            id: "drv_docs",
            user_email: "testuser@example.com",
            name: "Docs",
            mime_type: "application/vnd.google-apps.folder",
            parent_ids: ["root"]
          }
        ]
      }
    }
  },
  slack: {
    label: "Slack API emulator",
    endpoints: "auth, chat, conversations, users, profiles, presence, files, pins, bookmarks, views, search, reactions, team, OAuth, incoming webhooks, inspector",
    async load() {
      const mod = await import("./dist-KOE4QT3D.js");
      return { plugin: mod.slackPlugin, seedFromConfig: mod.seedFromConfig };
    },
    defaultFallback() {
      return {
        login: "U000000001",
        id: 1,
        scopes: []
      };
    },
    initConfig: {
      slack: {
        team: { name: "My Workspace", domain: "my-workspace" },
        users: [
          {
            name: "developer",
            real_name: "Developer",
            email: "dev@example.com",
            profile: {
              title: "Local Developer",
              status_text: "Testing locally",
              status_emoji: ":computer:"
            },
            presence: "active"
          }
        ],
        channels: [
          { name: "general", topic: "General discussion" },
          { name: "random", topic: "Random stuff" }
        ],
        bots: [{ name: "my-bot" }],
        oauth_apps: [
          {
            client_id: "12345.67890",
            client_secret: "example_client_secret",
            app_id: "A000000001",
            name: "My Slack App",
            redirect_uris: ["http://localhost:3000/api/auth/callback/slack"],
            scopes: [
              "chat:write",
              "channels:read",
              "channels:history",
              "channels:join",
              "channels:manage",
              "channels:write",
              "groups:read",
              "groups:history",
              "groups:write",
              "im:read",
              "im:history",
              "im:write",
              "mpim:read",
              "mpim:history",
              "mpim:write",
              "users:read",
              "users:read.email",
              "users.profile:read",
              "users.profile:write",
              "users:write",
              "files:read",
              "files:write",
              "pins:read",
              "pins:write",
              "bookmarks:read",
              "bookmarks:write",
              "reactions:read",
              "reactions:write",
              "team:read",
              "usergroups:read",
              "usergroups:write"
            ],
            user_scopes: ["users:read", "users.profile:read", "search:read"],
            bot_name: "my-bot"
          }
        ],
        strict_scopes: false
      }
    }
  },
  apple: {
    label: "Apple Sign In / OAuth emulator",
    endpoints: "OAuth authorize, token exchange, JWKS",
    async load() {
      const mod = await import("./dist-Y5UFV5BZ.js");
      return { plugin: mod.applePlugin, seedFromConfig: mod.seedFromConfig };
    },
    defaultFallback(cfg) {
      const firstEmail = cfg?.users?.[0]?.email ?? "testuser@icloud.com";
      return { login: firstEmail, id: 1, scopes: ["openid", "email", "name"] };
    },
    initConfig: {
      apple: {
        users: [{ email: "testuser@icloud.com", name: "Test User" }],
        oauth_clients: [
          {
            client_id: "com.example.app",
            team_id: "TEAM001",
            name: "My Apple App",
            redirect_uris: ["http://localhost:3000/api/auth/callback/apple"]
          }
        ]
      }
    }
  },
  microsoft: {
    label: "Microsoft Entra ID OAuth 2.0 / OpenID Connect emulator",
    endpoints: "OAuth authorize, token exchange, userinfo, OIDC discovery, Graph /me, logout, token revocation",
    async load() {
      const mod = await import("./dist-2UDJA7TC.js");
      return { plugin: mod.microsoftPlugin, seedFromConfig: mod.seedFromConfig };
    },
    defaultFallback(cfg) {
      const firstEmail = cfg?.users?.[0]?.email ?? "testuser@outlook.com";
      return { login: firstEmail, id: 1, scopes: ["openid", "email", "profile", "User.Read"] };
    },
    initConfig: {
      microsoft: {
        users: [{ email: "testuser@outlook.com", name: "Test User" }],
        oauth_clients: [
          {
            client_id: "example-client-id",
            client_secret: "example-client-secret",
            name: "My Microsoft App",
            redirect_uris: ["http://localhost:3000/api/auth/callback/microsoft-entra-id"]
          }
        ]
      }
    }
  },
  okta: {
    label: "Okta OAuth 2.0 / OpenID Connect + management API emulator",
    endpoints: "OIDC discovery, JWKS, OAuth authorize/token/userinfo/introspect/revoke/logout, users, groups, apps, authorization servers",
    async load() {
      const mod = await import("./dist-KPXYCOGT.js");
      return { plugin: mod.oktaPlugin, seedFromConfig: mod.seedFromConfig };
    },
    defaultFallback(cfg) {
      const firstLogin = cfg?.users?.[0]?.login ?? cfg?.users?.[0]?.email ?? "testuser@okta.local";
      return { login: firstLogin, id: 1, scopes: ["openid", "profile", "email", "groups"] };
    },
    initConfig: {
      okta: {
        users: [{ login: "testuser@okta.local", email: "testuser@okta.local", first_name: "Test", last_name: "User" }],
        groups: [{ name: "Everyone", description: "All users", type: "BUILT_IN", okta_id: "00g_everyone" }],
        authorization_servers: [{ id: "default", name: "default", audiences: ["api://default"] }],
        oauth_clients: [
          {
            client_id: "okta-test-client",
            client_secret: "okta-test-secret",
            name: "Sample OIDC Client",
            redirect_uris: ["http://localhost:3000/callback"],
            auth_server_id: "default"
          }
        ]
      }
    }
  },
  aws: {
    label: "AWS cloud service emulator",
    endpoints: "S3 (buckets, objects), SQS (queues, messages), Cognito (User Pools, OAuth, JWTs, Identity Pools), IAM (users, roles, access keys), STS (assume role, web identity, caller identity), KMS (keys, encrypt, decrypt)",
    async load() {
      const mod = await import("./dist-AQQ2LHO7.js");
      return { plugin: mod.awsPlugin, seedFromConfig: mod.seedFromConfig };
    },
    defaultFallback() {
      return { login: "admin", id: 1, scopes: ["s3:*", "sqs:*", "iam:*", "sts:*"] };
    },
    initConfig: {
      aws: {
        region: "us-east-1",
        s3: { buckets: [{ name: "my-app-bucket" }, { name: "my-app-uploads" }] },
        sqs: { queues: [{ name: "my-app-events" }, { name: "my-app-dlq" }] },
        iam: {
          users: [{ user_name: "developer", create_access_key: true }],
          roles: [{ role_name: "lambda-execution-role", description: "Role for Lambda function execution" }]
        }
      }
    }
  },
  resend: {
    label: "Resend email API emulator",
    endpoints: "emails with idempotency, recipient restrictions, send attempts, domains, contacts, API keys, inbox UI",
    async load() {
      const mod = await import("./dist-46WDMAT3.js");
      return { plugin: mod.resendPlugin, seedFromConfig: mod.seedFromConfig };
    },
    defaultFallback() {
      return { login: "re_test_admin", id: 1, scopes: [] };
    },
    initConfig: {
      resend: {
        domains: [{ name: "example.com", region: "us-east-1" }],
        contacts: [{ email: "test@example.com", first_name: "Test", last_name: "User" }]
      }
    }
  },
  stripe: {
    label: "Stripe payments emulator",
    endpoints: "customers, payment methods, customer sessions, payment intents, charges, products, prices, checkout sessions, webhooks",
    async load() {
      const mod = await import("./dist-NPOMCKJK.js");
      return { plugin: mod.stripePlugin, seedFromConfig: mod.seedFromConfig };
    },
    defaultFallback() {
      return { login: "sk_test_admin", id: 1, scopes: [] };
    },
    initConfig: {
      stripe: {
        customers: [{ email: "test@example.com", name: "Test Customer" }],
        products: [{ name: "Pro Plan", description: "Monthly pro subscription" }],
        prices: [{ product_name: "Pro Plan", currency: "usd", unit_amount: 2e3 }]
      }
    }
  },
  mongoatlas: {
    label: "MongoDB Atlas service emulator",
    endpoints: "Atlas Admin API v2 (projects, clusters, database users, databases, collections), Atlas Data API v1 (findOne, find, insertOne, insertMany, updateOne, updateMany, deleteOne, deleteMany, aggregate)",
    async load() {
      const mod = await import("./dist-Y27R46XZ.js");
      return { plugin: mod.mongoatlasPlugin, seedFromConfig: mod.seedFromConfig };
    },
    defaultFallback() {
      return { login: "admin", id: 1, scopes: [] };
    },
    initConfig: {
      mongoatlas: {
        projects: [{ name: "Project0" }],
        clusters: [{ name: "Cluster0", project: "Project0" }],
        database_users: [{ username: "admin", project: "Project0" }],
        databases: [{ cluster: "Cluster0", name: "test", collections: ["items"] }]
      }
    }
  },
  clerk: {
    label: "Clerk authentication and user management emulator",
    endpoints: "OIDC discovery, JWKS, OAuth authorize/token/userinfo, users, email addresses, organizations, memberships, invitations, sessions",
    async load() {
      const mod = await import("./dist-THVGFYVV.js");
      return { plugin: mod.clerkPlugin, seedFromConfig: mod.seedFromConfig };
    },
    defaultFallback(cfg) {
      const firstEmail = cfg?.users?.[0]?.email_addresses?.[0] ?? "test@example.com";
      return { login: firstEmail, id: 1, scopes: [] };
    },
    initConfig: {
      clerk: {
        users: [
          {
            first_name: "Test",
            last_name: "User",
            email_addresses: ["test@example.com"],
            password: "clerk_test_password"
          }
        ],
        organizations: [
          {
            name: "My Company",
            slug: "my-company",
            members: [{ email: "test@example.com", role: "admin" }]
          }
        ],
        oauth_applications: [
          {
            client_id: "clerk_emulate_client",
            client_secret: "clerk_emulate_secret",
            name: "Emulate App",
            redirect_uris: ["http://localhost:3000/api/auth/callback/clerk"]
          }
        ]
      }
    }
  },
  linear: {
    label: "Linear GraphQL API emulator",
    endpoints: "GraphQL, OAuth, issues, teams, users, workflow states, comments, labels, projects, cycles, webhooks, agent sessions and activities, inspector",
    async load() {
      const mod = await import("./dist-HNZH7YG2.js");
      return { plugin: mod.linearPlugin, seedFromConfig: mod.seedFromConfig };
    },
    defaultFallback(cfg) {
      const firstEmail = cfg?.users?.[0]?.email ?? "admin@linear.local";
      return { login: firstEmail, id: 1, scopes: [] };
    },
    initConfig: {
      linear: {
        organization: { name: "Acme", url_key: "acme" },
        users: [
          { email: "admin@example.com", name: "Admin User", admin: true },
          { email: "dev@example.com", name: "Developer" }
        ],
        teams: [
          {
            key: "ENG",
            name: "Engineering",
            states: [
              { name: "Backlog", type: "backlog" },
              { name: "Todo", type: "unstarted" },
              { name: "In Progress", type: "started" },
              { name: "Done", type: "completed" }
            ]
          }
        ],
        labels: [
          { name: "Bug", color: "#d92d20", team: "ENG" },
          { name: "Feature", color: "#2563eb", team: "ENG" }
        ],
        issues: [
          {
            team: "ENG",
            title: "Fix local checkout test",
            description: "Reproduce and fix the checkout failure.",
            state: "Todo",
            assignee: "dev@example.com",
            labels: ["Bug"]
          }
        ],
        oauth_apps: [
          {
            client_id: "lin_example_client_id",
            client_secret: "example_client_secret",
            name: "My Linear App",
            redirect_uris: ["http://localhost:3000/api/auth/callback/linear"],
            scopes: ["read", "write", "issues:create", "comments:create"],
            actor: "user"
          }
        ],
        tokens: [
          {
            token: "lin_test_admin",
            user: "admin@example.com",
            scopes: ["read", "write", "issues:create", "comments:create", "admin"]
          }
        ],
        strict_scopes: false
      }
    }
  },
  twilio: {
    label: "Twilio API emulator",
    endpoints: "accounts, API keys, phone numbers, available phone number search, Programmable Messaging, Messaging Services, Verify, Voice, webhooks, simulator, inspector",
    async load() {
      const mod = await import("./dist-SJ47AWKX.js");
      return { plugin: mod.twilioPlugin, seedFromConfig: mod.seedFromConfig };
    },
    defaultFallback(cfg) {
      const account = cfg?.account;
      return {
        login: account?.sid ?? "AC00000000000000000000000000000000",
        id: 1,
        scopes: []
      };
    },
    initConfig: {
      twilio: {
        account: {
          sid: "AC00000000000000000000000000000000",
          auth_token: "twilio_test_auth_token",
          friendly_name: "Local Twilio Account"
        },
        api_keys: [
          {
            sid: "SK00000000000000000000000000000000",
            secret: "twilio_test_api_secret",
            friendly_name: "Local API Key"
          }
        ],
        phone_numbers: [
          {
            phone_number: "+15551234567",
            friendly_name: "Local SMS and Voice Number",
            sms_url: "http://localhost:3000/api/twilio/sms",
            voice_url: "http://localhost:3000/api/twilio/voice"
          }
        ],
        messaging_services: [
          {
            friendly_name: "Local Messaging Service",
            phone_numbers: ["+15551234567"]
          }
        ],
        verify_services: [
          {
            friendly_name: "Local Verify Service",
            code: "123456",
            default_channel: "sms"
          }
        ],
        conversations: {
          services: [{ friendly_name: "Local Conversations" }]
        }
      }
    }
  },
  ai: {
    label: "AI provider emulator for OpenAI, Anthropic, Gemini, and media, video, and decision APIs",
    endpoints: "OpenAI Responses, Chat Completions, Anthropic Messages, Gemini generateContent, OpenAI and xAI images, OpenAI and ElevenLabs audio, OpenAI, xAI, and Veo video jobs, decision models, models list, stored responses, call record, live rules, reset, inspector",
    async load() {
      const mod = await import("./dist-JJHSKJU6.js");
      return { plugin: mod.aiPlugin, seedFromConfig: mod.seedFromConfig };
    },
    defaultFallback() {
      return { login: "ai_test", id: 1, scopes: [] };
    },
    initConfig: {
      ai: {
        strict: false,
        timing: { ttftMs: 0, chunkDelayMs: 0 },
        models: ["gpt-x"],
        rules: [
          {
            id: "greeting",
            match: { textContains: "hello" },
            reply: [{ type: "text", text: "Hello from the emulate AI service." }]
          }
        ]
      }
    }
  },
  expo: {
    label: "Expo Push Service emulator",
    endpoints: "push send (single, batch, gzip), tickets, receipts, injectable failures, seeded variants, sent-message record, inbox",
    async load() {
      const mod = await import("./dist-QDII5GRA.js");
      return { plugin: mod.expoPlugin, seedFromConfig: mod.seedFromConfig };
    },
    defaultFallback() {
      return { login: "expo_test", id: 1, scopes: [] };
    },
    initConfig: {
      expo: {
        seed: 1,
        devices: [{ token: "ExponentPushToken[test-device]", project: "@acme/app", platform: "ios" }],
        failures: [
          {
            id: "gone",
            match: { token: "ExponentPushToken[gone]" },
            fail: { at: "receipt", error: "DeviceNotRegistered" }
          }
        ]
      }
    }
  },
  webauthn: {
    label: "WebAuthn passkey emulator",
    endpoints: "passkey registration, scoped and discoverable authentication, credential management",
    async load() {
      const mod = await import("./dist-66VEGK7V.js");
      return { plugin: mod.webauthnPlugin, seedFromConfig: mod.seedFromConfig };
    },
    defaultFallback() {
      return { login: "webauthn_test", id: 1, scopes: [] };
    },
    initConfig: {
      webauthn: {
        rp_id: "localhost"
      }
    }
  },
  shopify: {
    label: "Shopify Storefront GraphQL API emulator",
    endpoints: "Storefront GraphQL (/api/:version/graphql.json), @inContext localization, products, variants, encoded variant matrix, collections, filters, search, predictiveSearch, cart mutations, local checkout UI, menus, pages, blogs, articles, sitemap, metafields, metaobjects, PNG placeholder CDN, inspector",
    async load() {
      const mod = await import("./dist-GABJP2VB.js");
      return { plugin: mod.shopifyPlugin, seedFromConfig: mod.seedFromConfig };
    },
    defaultFallback() {
      return { login: "shopify_storefront", id: 1, scopes: [] };
    },
    initConfig: {
      shopify: {
        shop: {
          name: "My Local Store",
          currency: "USD"
        },
        products: [
          {
            title: "Classic Hoodie",
            handle: "classic-hoodie",
            vendor: "Acme",
            product_type: "Apparel",
            tags: ["hoodie", "apparel"],
            options: [
              { name: "Color", values: ["Black", "Gray"] },
              { name: "Size", values: ["S", "M", "L"] }
            ],
            price: "68.00",
            inventory_quantity: 10
          },
          {
            title: "Everyday Cap",
            handle: "everyday-cap",
            vendor: "Acme",
            product_type: "Accessories",
            tags: ["hat", "accessories"],
            price: "28.00",
            inventory_quantity: 15
          }
        ],
        collections: [
          {
            title: "All Products",
            handle: "all",
            product_handles: ["classic-hoodie", "everyday-cap"]
          }
        ],
        discounts: [{ code: "SAVE10", kind: "PERCENTAGE", value: 10 }],
        storefront_tokens: [{ token: "shptka_emulate_public", kind: "sf_public" }]
      }
    }
  },
  telegram: {
    label: "Telegram Bot API emulator",
    endpoints: "Bot API at /bot<token>/<method> (messages, media, files, webhooks, getUpdates, forum topics, commands, descriptions), control API, inspector",
    async load() {
      const mod = await import("./dist-JTH56LMN.js");
      return { plugin: mod.telegramPlugin, seedFromConfig: mod.seedFromConfig };
    },
    defaultFallback() {
      return { login: "telegram", id: 1, scopes: [] };
    },
    initConfig: {
      telegram: {
        bots: [{ token: "1000000001:emulate-telegram-bot-token", username: "emulate_bot", first_name: "Emulate Bot" }],
        users: [{ name: "alice", first_name: "Alice", username: "alice" }],
        chats: [
          {
            name: "team",
            title: "Team",
            owner: "alice",
            forum: true,
            members: ["developer"],
            bots: ["emulate_bot"],
            topics: ["general-ideas"]
          }
        ]
      }
    }
  },
  workos: {
    label: "WorkOS API emulator (via @workos/emulate)",
    endpoints: "AuthKit authorize/authenticate, user management, organizations, sessions, JWKS, SSO, API keys",
    async load() {
      const mod = await import("./dist-KTFNBIUS.js");
      return { plugin: mod.workosPlugin, seedFromConfig: mod.seedFromConfig };
    },
    defaultFallback() {
      return { login: "workos", id: 1, scopes: [] };
    },
    initConfig: {
      workos: {
        users: [{ email: "developer@example.com", first_name: "Developer", email_verified: true }],
        organizations: [{ name: "Example Org" }]
      }
    }
  }
};
var DEFAULT_TOKENS = {
  tokens: {
    test_token_admin: {
      login: "admin",
      scopes: ["repo", "user", "admin:org", "admin:repo_hook"]
    },
    test_token_user1: {
      login: "octocat",
      scopes: ["repo", "user"]
    }
  }
};

// src/env-template.ts
var PLACEHOLDER = /\$\$|\$\{([A-Za-z_]\w*)(?::-([^}]*))?\}|\{([^{}]+)\}/g;
var isScalar = (value) => ["string", "number", "boolean"].includes(typeof value);
function validateEnvBlock(value) {
  if (!value || typeof value !== "object" || Array.isArray(value))
    throw new Error("env must map variable names to strings");
  for (const [name, template] of Object.entries(value)) {
    if (!/^[A-Za-z_]\w*$/.test(name)) throw new Error(`env.${name}: not a valid environment variable name`);
    if (!isScalar(template)) throw new Error(`env.${name} must be a string`);
  }
  return Object.fromEntries(Object.entries(value).map(([name, template]) => [name, String(template)]));
}
function resolveEnv(env, services, outside = process.env) {
  const lookup3 = (name, expression) => {
    const [serviceName, ...path] = expression.trim().split(/[.[\]]+/).filter(Boolean);
    const service = services.find((candidate) => candidate.name === serviceName);
    if (!service) {
      throw new Error(
        `env.${name}: {${expression}} names no running service (services: ${services.map((s) => s.name).join(", ")})`
      );
    }
    const fields = { url: service.url, port: service.port, host: new URL(service.url).host };
    const value = path.length === 1 && path[0] in fields ? fields[path[0]] : path.reduce((node, key) => {
      if (!node || typeof node !== "object" || !Object.hasOwn(node, key)) {
        throw new Error(`env.${name}: {${expression}} is not set in the ${serviceName} seed config`);
      }
      return node[key];
    }, service.seed);
    if (path.length === 0 || !isScalar(value)) throw new Error(`env.${name}: {${expression}} is not a single value`);
    return String(value);
  };
  return Object.fromEntries(
    Object.entries(env).map(([name, template]) => [
      name,
      template.replace(PLACEHOLDER, (_match, outsideName, fallback, expression) => {
        if (expression !== void 0) return lookup3(name, expression);
        if (!outsideName) return "$";
        const value = outside[outsideName] ?? fallback;
        if (value === void 0)
          throw new Error(`env.${name}: \${${outsideName}} is not set in the environment emulate was started with`);
        return value;
      })
    ])
  );
}

// src/config-loader.ts
var CONFIG_FILES = [
  "emulate.config.ts",
  "emulate.config.mts",
  "emulate.config.js",
  "emulate.config.mjs",
  "emulate.config.yaml",
  "emulate.config.yml",
  "emulate.config.json",
  "service-emulator.config.yaml",
  "service-emulator.config.yml",
  "service-emulator.config.json"
];
function findConfig(path, cwd = process.cwd()) {
  if (path) {
    const target = resolve2(cwd, path);
    if (!existsSync2(target)) throw new Error(`Config file not found: ${target}`);
    return target;
  }
  const candidates = CONFIG_FILES.map((name) => resolve2(cwd, name)).filter(existsSync2);
  if (candidates.length > 1)
    throw new Error(`Multiple config files found. Select one with --config:
${candidates.join("\n")}`);
  return candidates[0];
}
var isRecord = (value) => !!value && typeof value === "object" && !Array.isArray(value);
var isBuiltin = (value) => Object.hasOwn(SERVICE_REGISTRY, value);
async function loadConfig(options = {}, onDependenciesChange) {
  if (options.config && options.seed)
    throw new Error("--config and --seed select a config file and cannot be used together");
  const path = findConfig(options.config ?? options.seed, options.cwd);
  const directory = path ? dirname5(path) : resolve2(options.cwd ?? process.cwd());
  const loader = new ProjectLoader(directory);
  loader.onDependenciesChange = onDependenciesChange;
  try {
    let raw = {};
    if (path) {
      loader.dependencies.add(path);
      if ([".json", ".yaml", ".yml"].includes(extname3(path))) {
        const doc = parseDocument(readFileSync4(path, "utf8"), { uniqueKeys: true });
        if (doc.errors.length) throw new Error(`Invalid config ${path}: ${doc.errors[0].message}`);
        raw = doc.toJS();
      } else raw = await loader.load(path);
      if (!isRecord(raw)) throw new Error(`${path} must export a configuration object`);
    }
    raw = applyScenario(raw, options.scenario);
    const unknown = Object.keys(raw).filter(
      (key) => ![...SERVICE_NAMES, "services", "tokens", "watch", "env", "prepare", "cleanup"].includes(key)
    );
    if (unknown.length)
      throw new Error(`Unknown config key: ${unknown.join(", ")}. Register custom APIs under services.`);
    if (raw.services !== void 0 && !isRecord(raw.services))
      throw new Error("services must be an object of named emulators");
    if (raw.watch !== void 0 && (!Array.isArray(raw.watch) || raw.watch.some((v) => typeof v !== "string")))
      throw new Error("watch must be an array of paths or glob patterns");
    if (raw.tokens !== void 0 && (!isRecord(raw.tokens) || Object.values(raw.tokens).some(
      (v) => !isRecord(v) || typeof v.login !== "string" || v.scopes !== void 0 && (!Array.isArray(v.scopes) || v.scopes.some((s) => typeof s !== "string"))
    )))
      throw new Error("tokens must map token strings to { login, scopes? }");
    const env = raw.env === void 0 ? {} : validateEnvBlock(raw.env);
    for (const hook of ["prepare", "cleanup"])
      if (raw[hook] !== void 0 && (typeof raw[hook] !== "string" || !raw[hook].trim()))
        throw new Error(`${hook} must be a shell command`);
    const entries = { ...raw.services };
    for (const name of SERVICE_NAMES)
      if (Object.hasOwn(raw, name)) {
        if (Object.hasOwn(entries, name))
          throw new Error(`Service ${name} is defined in both legacy config and services`);
        if (!isRecord(raw[name])) throw new Error(`${name} seed config must be an object`);
        entries[name] = { emulator: name, seed: raw[name], port: raw[name].port, baseUrl: raw[name].baseUrl };
      }
    const selected = options.service ? options.service.split(",").map((v) => v.trim()) : Object.keys(entries).length || raw.services ? Object.keys(entries) : [...SERVICE_NAMES];
    if (!selected.length || selected.some((s) => !s)) throw new Error("Select at least one service");
    if (new Set(selected).size !== selected.length) throw new Error("A service cannot be selected more than once");
    const services = [];
    for (const name of selected) {
      if (!/^[a-z][a-z0-9-]*$/.test(name))
        throw new Error(`Invalid service name "${name}". Use lowercase letters, digits, and hyphens.`);
      const entry = entries[name] ?? (isBuiltin(name) ? { emulator: name } : void 0);
      if (!entry || !isRecord(entry)) throw new Error(`Unknown service: ${name}`);
      const extra = Object.keys(entry).filter(
        (key) => !["emulator", "seed", "port", "baseUrl", "inspector", "persistence"].includes(key)
      );
      if (extra.length) throw new Error(`services.${name}: unknown option ${extra.join(", ")}`);
      if (entry.port !== void 0 && (!Number.isInteger(entry.port) || entry.port < 1 || entry.port > 65535))
        throw new Error(`services.${name}.port must be an integer from 1 to 65535`);
      if (entry.baseUrl !== void 0) {
        if (typeof entry.baseUrl !== "string") throw new Error(`services.${name}.baseUrl must be an HTTP URL`);
        const url = new URL(entry.baseUrl);
        if (!["http:", "https:"].includes(url.protocol))
          throw new Error(`services.${name}.baseUrl must be an HTTP URL`);
      }
      let emulator = entry.emulator;
      const source = typeof emulator === "string" ? emulator : path ?? "inline definition";
      try {
        if (typeof emulator === "string" && !isBuiltin(emulator)) emulator = await loader.load(emulator);
        if (typeof emulator !== "string" || !isBuiltin(emulator)) assertEmulatorDefinition(emulator);
      } catch (error) {
        throw new Error(`services.${name}.emulator (${source}): ${error instanceof Error ? error.message : error}`, {
          cause: error
        });
      }
      if (typeof emulator !== "string" || !isBuiltin(emulator)) {
        if (isBuiltin(name))
          throw new Error(`Custom service ${name} would replace a built-in. Choose another instance name.`);
      }
      const persistence = entry.persistence;
      if (persistence !== void 0 && typeof persistence !== "string" && (!isRecord(persistence) || typeof persistence.load !== "function" || typeof persistence.save !== "function"))
        throw new Error(`services.${name}.persistence must be a file path or persistence adapter`);
      if (typeof emulator === "string" && (entry.inspector !== void 0 || entry.persistence !== void 0))
        throw new Error(
          `services.${name}: inspector and persistence options apply to custom APIs; built-ins retain their own inspectors and adapter persistence`
        );
      services.push({
        ...entry,
        name,
        emulator,
        source,
        persistence: typeof persistence === "string" ? resolve2(directory, persistence) : persistence
      });
    }
    return {
      path,
      directory,
      services,
      tokens: raw.tokens,
      env,
      prepare: raw.prepare,
      cleanup: raw.cleanup,
      watch: raw.watch ?? [],
      loader
    };
  } catch (error) {
    loader.close();
    throw error;
  }
}
function applyScenario(raw, name) {
  const { scenarios, ...base } = raw;
  if (!name) return base;
  const overlay = isRecord(scenarios) ? scenarios[name] : void 0;
  if (!isRecord(overlay)) {
    throw new Error(
      `Unknown scenario ${name}. Defined: ${isRecord(scenarios) ? Object.keys(scenarios).join(", ") : "none"}`
    );
  }
  return Object.fromEntries(
    [.../* @__PURE__ */ new Set([...Object.keys(base), ...Object.keys(overlay)])].map((key) => [
      key,
      isRecord(base[key]) && isRecord(overlay[key]) ? { ...base[key], ...overlay[key] } : overlay[key] ?? base[key]
    ])
  );
}

// src/commands/start.ts
import { parse as parseYaml } from "yaml";
import pc from "picocolors";

// src/portless.ts
import { execSync, spawnSync } from "child_process";
import { createInterface } from "readline";
function isInteractive() {
  return Boolean(process.stdin.isTTY) && !process.env.CI;
}
function hasPortless() {
  const result = spawnSync("portless", ["--version"], { stdio: "ignore" });
  return result.status === 0;
}
function promptYesNo(question, signal) {
  return new Promise((resolve4, reject) => {
    if (signal?.aborted) return reject(signal.reason);
    const rl = createInterface({ input: process.stdin, output: process.stdout });
    const abort = () => {
      rl.close();
      reject(signal.reason);
    };
    signal?.addEventListener("abort", abort, { once: true });
    rl.question(question, (answer) => {
      signal?.removeEventListener("abort", abort);
      rl.close();
      const normalized = answer.trim().toLowerCase();
      resolve4(normalized === "" || normalized === "y" || normalized === "yes");
    });
  });
}
function isProxyRunning() {
  const result = spawnSync("portless", ["list"], { stdio: "ignore" });
  return result.status === 0;
}
function failPortless(message, throwOnFailure) {
  if (throwOnFailure) {
    throw new Error(message);
  }
  console.error(message);
  process.exit(1);
}
async function ensurePortless(options = {}) {
  const throwOnFailure = options.throwOnFailure ?? false;
  if (!hasPortless()) {
    if (!isInteractive()) {
      failPortless("portless is required but not installed. Run: npm i -g portless", throwOnFailure);
    }
    const yes = await promptYesNo(
      "portless is not installed. Install it now? (npm i -g portless) [Y/n] ",
      options.signal
    );
    if (!yes) {
      failPortless("Cannot continue without portless.", throwOnFailure);
    }
    try {
      execSync("npm i -g portless", { stdio: "inherit" });
    } catch {
      failPortless("Failed to install portless.", throwOnFailure);
    }
    if (!hasPortless()) {
      failPortless("portless was installed but could not be found on PATH.", throwOnFailure);
    }
  }
  if (!isProxyRunning()) {
    failPortless("portless proxy is not running. Start it with: portless proxy start", throwOnFailure);
  }
}
function registerAlias({ name, port }) {
  const result = spawnSync("portless", ["alias", name, String(port), "--force"], {
    stdio: "inherit"
  });
  if (result.status !== 0) {
    throw new Error(`Failed to register portless alias: ${name} -> ${port}`);
  }
}
function registerAliases(aliases) {
  const registered = [];
  for (const alias of aliases) {
    try {
      registerAlias(alias);
    } catch (error) {
      if (registered.length > 0) {
        removeAliases(registered);
      }
      throw error;
    }
    registered.push(alias);
  }
}
function removeAlias({ name }) {
  const result = spawnSync("portless", ["alias", "--remove", name], { stdio: "ignore" });
  if (result.status !== 0) {
    throw new Error(`failed to remove portless alias: ${name}`);
  }
}
function removeAliases(aliases) {
  for (const alias of aliases) {
    try {
      removeAlias(alias);
    } catch (error) {
      console.error(`Warning: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}
function portlessBaseUrl(serviceName) {
  return `https://${serviceName}.emulate.localhost`;
}

// src/base-url.ts
import { isIPv6 } from "net";
function advertisedHost(hostname) {
  const host = hostname?.replace(/^\[|\]$/g, "");
  if (!host || host === "localhost" || host === "0.0.0.0" || host === "::" || host === "::1" || host.startsWith("127."))
    return "localhost";
  return isIPv6(host) ? `[${host}]` : host;
}
function resolveBaseUrl(opts) {
  if (opts.seedBaseUrl) {
    return opts.seedBaseUrl.replace(/\{service\}/g, opts.service);
  }
  if (opts.baseUrl) {
    return opts.baseUrl.replace(/\{service\}/g, opts.service);
  }
  const envBaseUrl = process.env.EMULATE_BASE_URL;
  if (envBaseUrl) {
    return envBaseUrl.replace(/\{service\}/g, opts.service);
  }
  const portlessUrl = process.env.PORTLESS_URL;
  if (portlessUrl) {
    return portlessUrl.replace(/\{service\}/g, opts.service);
  }
  return `http://${advertisedHost(opts.hostname)}:${opts.port}`;
}

// src/ai-network.ts
function isLoopbackHost(host) {
  const normalized = host.replace(/^\[|\]$/g, "").toLowerCase();
  return normalized === "localhost" || normalized === "::1" || normalized.startsWith("127.");
}
function aiNetworkWarning(host) {
  return `AI control routes are reachable on ${host} without authentication. Use a trusted network.`;
}

// src/generated-secrets-file.ts
import { randomUUID as randomUUID3 } from "crypto";
import { spawnSync as spawnSync2 } from "child_process";
import { constants } from "fs";
import { link as link2, lstat, open as open2, realpath, stat, unlink as unlink2 } from "fs/promises";
import { basename, dirname as dirname6, resolve as resolve3 } from "path";
function temporaryPath(target, purpose) {
  return resolve3(target.parent, `.${basename(target.path)}.${process.pid}.${randomUUID3()}.${purpose}`);
}
async function pathExists(path) {
  try {
    await lstat(path);
    return true;
  } catch (error) {
    if (error.code === "ENOENT") return false;
    throw error;
  }
}
async function removeCreatedPathIfOwned(path, identity) {
  try {
    const stats = await lstat(path, { bigint: true });
    if (stats.dev === identity.dev && stats.ino === identity.ino) {
      await unlink2(path);
    }
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}
function runAclCommand(command, args, file) {
  const result = spawnSync2(command, args, {
    encoding: "utf8",
    stdio: ["ignore", "pipe", "pipe", file.fd]
  });
  if (result.error) {
    throw new Error(`Generated secrets ACL command is unavailable: ${command}`, { cause: result.error });
  }
  if (result.status !== 0) {
    throw new Error(`Generated secrets ACL command failed: ${command}: ${result.stderr.trim()}`);
  }
  return result.stdout;
}
function verifyDarwinAcl(output) {
  if (output.split("\n").some((line) => /^\s+\d+:/.test(line))) {
    throw new Error("Generated secrets file retains an access control list after sanitization");
  }
}
function verifyLinuxAcl(output) {
  const entries = output.split("\n").map((line) => line.trim()).filter((line) => line.length > 0 && !line.startsWith("#"));
  if (entries.length !== 3 || entries[0] !== "user::rw-" || entries[1] !== "group::---" || entries[2] !== "other::---") {
    throw new Error("Generated secrets file retains non-owner access after ACL sanitization");
  }
}
async function sanitizeAndVerifyPrivateFile(file, platform) {
  await file.chmod(384);
  const getuid = process.getuid;
  if (!getuid) {
    throw new Error("--generated-secrets-file requires owner identity verification");
  }
  if (platform === "darwin") {
    runAclCommand("/bin/chmod", ["-N", "/dev/fd/3"], file);
    verifyDarwinAcl(runAclCommand("/bin/ls", ["-le", "/dev/fd/3"], file));
  } else if (platform === "linux") {
    runAclCommand("setfacl", ["-b", "/proc/self/fd/3"], file);
    verifyLinuxAcl(runAclCommand("getfacl", ["-c", "/proc/self/fd/3"], file));
  } else {
    throw new Error(`--generated-secrets-file is not supported on ${platform}`);
  }
  const stats = await file.stat({ bigint: true });
  if (!stats.isFile() || (stats.mode & 0o777n) !== 0o600n || stats.uid !== BigInt(getuid())) {
    throw new Error("Generated secrets file could not be verified as an owner-only regular file");
  }
  return { dev: stats.dev, ino: stats.ino };
}
async function verifyPathIdentity(path, identity) {
  const stats = await lstat(path, { bigint: true });
  if (stats.dev !== identity.dev || stats.ino !== identity.ino) {
    throw new Error(`Generated secrets path identity changed during publication: ${path}`);
  }
}
async function verifyPrivateRegularFile(path) {
  const stats = await lstat(path);
  if (!stats.isFile() || stats.isSymbolicLink()) {
    throw new Error(`Generated secrets path is not a regular file: ${path}`);
  }
  if ((stats.mode & 511) !== 384) {
    throw new Error(`Generated secrets file permissions could not be restricted to 0600: ${path}`);
  }
}
async function verifyHardLink(source, destination, expectedIdentity) {
  const [sourceStats, destinationStats] = await Promise.all([
    lstat(source, { bigint: true }),
    lstat(destination, { bigint: true })
  ]);
  if (sourceStats.dev !== destinationStats.dev || sourceStats.ino !== destinationStats.ino || sourceStats.nlink < 2 || destinationStats.nlink < 2) {
    throw new Error(`Generated secrets filesystem does not provide verifiable hard links: ${destination}`);
  }
  if (expectedIdentity && (destinationStats.dev !== expectedIdentity.dev || destinationStats.ino !== expectedIdentity.ino)) {
    throw new Error(`Generated secrets temporary file identity changed before publication: ${source}`);
  }
  return { dev: destinationStats.dev, ino: destinationStats.ino };
}
async function syncDirectory(path) {
  const directory = await open2(path, constants.O_RDONLY);
  try {
    await directory.sync();
  } finally {
    await directory.close();
  }
}
async function preflightGeneratedSecretsFile(destination, platform = process.platform) {
  if (platform === "win32") {
    throw new Error("--generated-secrets-file is not supported on Windows");
  }
  if (platform !== "darwin" && platform !== "linux") {
    throw new Error(`--generated-secrets-file is not supported on ${platform}`);
  }
  const requestedPath = resolve3(destination);
  const parent = await realpath(dirname6(requestedPath));
  const path = resolve3(parent, basename(requestedPath));
  const parentStats = await stat(parent);
  if (!parentStats.isDirectory()) {
    throw new Error(`Generated secrets parent is not a directory: ${parent}`);
  }
  if (await pathExists(path)) {
    throw new Error(`Generated secrets path already exists: ${path}`);
  }
  const target = { path, parent, platform };
  const probeSource = temporaryPath(target, "probe");
  const probeLink = temporaryPath(target, "probe-link");
  let probeIdentity;
  let linkCreated = false;
  try {
    const file = await open2(probeSource, constants.O_CREAT | constants.O_EXCL | constants.O_WRONLY, 384);
    try {
      const initialStats = await file.stat({ bigint: true });
      probeIdentity = { dev: initialStats.dev, ino: initialStats.ino };
      await sanitizeAndVerifyPrivateFile(file, platform);
      await file.sync();
    } finally {
      await file.close();
    }
    await verifyPrivateRegularFile(probeSource);
    await link2(probeSource, probeLink);
    linkCreated = true;
    await verifyPrivateRegularFile(probeLink);
    await verifyHardLink(probeSource, probeLink, probeIdentity);
    await syncDirectory(parent);
  } finally {
    if (linkCreated && probeIdentity) await removeCreatedPathIfOwned(probeLink, probeIdentity);
    if (probeIdentity) await removeCreatedPathIfOwned(probeSource, probeIdentity);
  }
  return target;
}
async function publishGeneratedSecretsFile(target, artifact) {
  const temporary = temporaryPath(target, "tmp");
  let temporaryIdentity;
  let published = false;
  try {
    const file = await open2(temporary, constants.O_CREAT | constants.O_EXCL | constants.O_WRONLY, 384);
    try {
      const initialStats = await file.stat({ bigint: true });
      temporaryIdentity = { dev: initialStats.dev, ino: initialStats.ino };
      await sanitizeAndVerifyPrivateFile(file, target.platform);
      await file.writeFile(`${JSON.stringify(artifact, null, 2)}
`, "utf8");
      await file.sync();
    } finally {
      await file.close();
    }
    await link2(temporary, target.path);
    published = true;
    await verifyPrivateRegularFile(target.path);
    await verifyHardLink(temporary, target.path, temporaryIdentity);
    await removeCreatedPathIfOwned(temporary, temporaryIdentity);
    await syncDirectory(target.parent);
    await verifyPathIdentity(target.path, temporaryIdentity);
    await verifyPrivateRegularFile(target.path);
    const identity = temporaryIdentity;
    return {
      path: target.path,
      identity,
      async rollback() {
        const existed = await pathExists(target.path);
        if (!existed) return;
        const current = await lstat(target.path, { bigint: true });
        if (current.dev !== identity.dev || current.ino !== identity.ino) return;
        await unlink2(target.path);
        await syncDirectory(target.parent);
      }
    };
  } catch (error) {
    if (temporaryIdentity) await removeCreatedPathIfOwned(temporary, temporaryIdentity);
    if (published && temporaryIdentity) {
      await removeCreatedPathIfOwned(target.path, temporaryIdentity);
      await syncDirectory(target.parent);
    }
    if (error.code === "EEXIST" && !published) {
      throw new Error(`Generated secrets path already exists: ${target.path}`, { cause: error });
    }
    throw error;
  }
}

// src/commands/start.ts
async function prepareStartServices(services, seedConfig, options, materializeGeneratedSecrets) {
  const portlessAliases = [];
  const prepared = [];
  const generatedSecrets = [];
  for (let i = 0; i < services.length; i++) {
    const svc = services[i];
    const entry = SERVICE_REGISTRY[svc];
    const loadedSvc = await entry.load();
    const inputSvcSeedConfig = seedConfig?.[svc];
    const preparedSeed = materializeGeneratedSecrets && inputSvcSeedConfig && loadedSvc.prepareSeed ? await loadedSvc.prepareSeed(inputSvcSeedConfig) : void 0;
    const svcSeedConfig = preparedSeed?.config ?? inputSvcSeedConfig;
    if (preparedSeed) {
      generatedSecrets.push(...preparedSeed.generatedSecrets.map((secret) => ({ service: svc, ...secret })));
    }
    const port = svcSeedConfig?.port ?? options.port + i;
    if (options.portless) {
      portlessAliases.push({ name: `${svc}.emulate`, port });
    }
    const seedBaseUrl = typeof svcSeedConfig?.baseUrl === "string" && svcSeedConfig.baseUrl.length > 0 ? svcSeedConfig.baseUrl : void 0;
    const effectiveBaseUrl = options.portless ? portlessBaseUrl(svc) : options.baseUrl;
    const baseUrl = resolveBaseUrl({
      service: svc,
      port,
      baseUrl: effectiveBaseUrl,
      seedBaseUrl,
      hostname: options.host
    });
    prepared.push({ svc, entry, loadedSvc, svcSeedConfig, port, baseUrl });
  }
  return { prepared, portlessAliases, generatedSecrets };
}
function createPreparedServiceServer(preparedService, tokens) {
  const { entry, loadedSvc, svcSeedConfig, port, baseUrl } = preparedService;
  let cachedResolver = void 0;
  const appKeyResolver = loadedSvc.createAppKeyResolver ? (appId) => cachedResolver(appId) : void 0;
  const fallbackUser = svcSeedConfig?.strict_tokens === true ? void 0 : entry.defaultFallback(svcSeedConfig);
  const server = createServer(loadedSvc.plugin, {
    port,
    baseUrl,
    tokens,
    appKeyResolver,
    fallbackUser
  });
  cachedResolver = loadedSvc.createAppKeyResolver?.(server.store);
  return server;
}
function seedPreparedService(preparedService, store, webhooks) {
  const { loadedSvc, svcSeedConfig, baseUrl } = preparedService;
  loadedSvc.plugin.seed?.(store, baseUrl);
  if (svcSeedConfig && loadedSvc.seedFromConfig) {
    loadedSvc.seedFromConfig(store, baseUrl, svcSeedConfig, webhooks);
  }
}
function aiSetupLines(services, host) {
  const lines = [];
  services.forEach(({ name, url }, index) => {
    const baseUrl = `${url}/v1`;
    if (index > 0) lines.push("");
    if (services.length > 1) lines.push(`  ${pc.cyan(name)}`);
    lines.push(
      `  ${pc.dim("AI base URL")} ${pc.bold(baseUrl)}`,
      `  ${pc.dim("OpenAI SDK")} new OpenAI({ baseURL: "${baseUrl}", apiKey: "test" })`,
      `  ${pc.dim("AI SDK")} createOpenAI({ baseURL: "${baseUrl}", apiKey: "test" })`,
      `  ${pc.dim("Anthropic SDK")} new Anthropic({ baseURL: "${url}", apiKey: "test" })`,
      `  ${pc.dim("API key")} any value works`
    );
  });
  if (host !== void 0 && !isLoopbackHost(host)) {
    lines.push(`  ${pc.yellow("Warning:")} ${aiNetworkWarning(host)}`);
  }
  return lines;
}

// src/api.ts
function waitForListening(server) {
  if (server.listening) return Promise.resolve();
  return new Promise((resolve4, reject) => {
    const ready = () => {
      server.off("error", fail);
      resolve4();
    };
    const fail = (error) => {
      server.off("listening", ready);
      reject(error);
    };
    server.once("listening", ready);
    server.once("error", fail);
  });
}
function closeHttpServer(server) {
  return new Promise((resolve4, reject) => {
    server.close((error) => {
      if (error && error.code !== "ERR_SERVER_NOT_RUNNING") reject(error);
      else resolve4();
    });
    server.closeAllConnections();
  });
}

// src/project-runner.ts
async function prepareProject(options, retained = {}, reload = false, onDependenciesChange, signal) {
  if (options.portless && options.baseUrl) throw new Error("--portless and --base-url are mutually exclusive");
  signal?.throwIfAborted();
  const config = await abortable(loadConfig(options, onDependenciesChange), signal, (config2) => config2.loader.close());
  const servers = [];
  const cleanups = [];
  const prepared = [];
  const activations = [];
  const metadata = {
    services: [],
    dependencies: [],
    directory: config.directory,
    watch: config.watch,
    aliases: [],
    secrets: [],
    retained: {},
    env: config.env,
    prepare: config.prepare,
    cleanup: config.cleanup
  };
  let closed = false;
  let closing;
  let accepting = false;
  function close() {
    if (closing) return closing;
    closed = true;
    accepting = false;
    return closing = (async () => {
      const results = await Promise.allSettled([
        ...servers.map(closeHttpServer),
        ...cleanups.reverse().map((fn) => Promise.resolve().then(fn))
      ]);
      config.loader.close();
      const errors = results.filter((r) => r.status === "rejected");
      if (errors.length)
        throw new AggregateError(
          errors.map((r) => r.reason),
          "Failed to shut down project"
        );
    })();
  }
  try {
    signal?.throwIfAborted();
    const ports = /* @__PURE__ */ new Set();
    const servicePorts = await Promise.all(
      config.services.map((service, index) => service.port ?? (options.port === 0 ? freePort() : options.port + index))
    );
    for (const [index, service] of config.services.entries()) {
      const port = servicePorts[index];
      if (!Number.isInteger(port) || port < 1 || port > 65535)
        throw new Error(`Invalid port for ${service.name}: ${port}`);
      if (ports.has(port)) throw new Error(`Duplicate port ${port} for ${service.name}`);
      ports.add(port);
    }
    for (const [index, service] of config.services.entries()) {
      signal?.throwIfAborted();
      const port = servicePorts[index];
      const baseUrl = resolveBaseUrl({
        service: service.name,
        port,
        baseUrl: options.portless ? portlessBaseUrl(service.name) : options.baseUrl,
        seedBaseUrl: service.baseUrl,
        hostname: options.host
      });
      if (options.portless) metadata.aliases.push({ name: `${service.name}.emulate`, port });
      if (typeof service.emulator === "string") {
        const input = JSON.stringify(service.seed ?? {});
        const existing = retained[service.name];
        if (existing && (existing.input !== input || existing.emulator !== service.emulator))
          throw new Error(
            `Seed for ${service.name} changed while generated secrets are in use. Restart with a new --generated-secrets-file path to apply the change.`
          );
        const result = await abortable(
          prepareStartServices(
            [service.emulator],
            { [service.emulator]: existing?.config ?? service.seed },
            { port, baseUrl },
            Boolean(options.generatedSecretsFile) && !existing
          ),
          signal
        );
        signal?.throwIfAborted();
        const item = result.prepared[0];
        item.baseUrl = baseUrl;
        item.port = port;
        const tokens = toTokens(config);
        const runtime = createPreparedServiceServer(item, tokens);
        cleanups.push(async () => {
          await item.loadedSvc.plugin.close?.(runtime.store);
          runtime.webhooks.clear();
          runtime.store.reset();
        });
        seedPreparedService(item, runtime.store, runtime.webhooks);
        const secrets = existing?.secrets ?? result.generatedSecrets;
        if (secrets.length)
          metadata.retained[service.name] = { emulator: service.emulator, input, config: item.svcSeedConfig, secrets };
        metadata.secrets.push(...secrets);
        prepared.push({
          fetch: runtime.app.fetch,
          port,
          abortOnClose: item.loadedSvc.plugin.abortOnClose,
          upgrade: runtime.upgrade
        });
        metadata.services.push({
          name: service.name,
          port,
          url: baseUrl,
          source: service.source,
          seed: item.svcSeedConfig
        });
      } else {
        const persistence = typeof service.persistence === "string" ? filePersistence(service.persistence) : service.persistence;
        let active = false;
        let pending;
        const buffered = persistence && {
          async load() {
            signal?.throwIfAborted();
            const data = await abortable(persistence.load(), signal);
            signal?.throwIfAborted();
            return data;
          },
          async save(data) {
            pending = data;
            if (active) await persistence.save(data);
          }
        };
        const runtime = await createCustomRuntime(service.emulator, {
          seed: service.seed,
          baseUrl,
          inspector: service.inspector ?? true,
          persistence: buffered,
          resetPersistence: reload
        });
        cleanups.push(() => runtime.close());
        signal?.throwIfAborted();
        activations.push(async () => {
          if (persistence && pending !== void 0) await abortable(persistence.save(pending), signal);
          if (!closed) active = true;
        });
        prepared.push({ fetch: runtime.fetch, port });
        metadata.services.push({
          name: service.name,
          port,
          url: baseUrl,
          source: service.source,
          inspectorUrl: runtime.inspectorUrl,
          seed: service.seed
        });
      }
    }
    signal?.throwIfAborted();
    metadata.dependencies = [...config.loader.dependencies];
    return {
      metadata,
      close,
      watchDependencies(listener) {
        config.loader.onDependenciesChange = listener;
      },
      async start() {
        try {
          for (const item of prepared) {
            if (closed) throw new Error("Project closed during startup");
            try {
              await assertPortFree(options.host, item.port);
              const server = serve({
                ...item,
                hostname: options.host,
                fetch: (request) => accepting ? item.fetch(request) : Response.json({ error: "Starting" }, { status: 503 })
              });
              servers.push(server);
              await waitForListening(server);
            } catch (error) {
              const service = metadata.services.find((service2) => service2.port === item.port);
              throw new Error(
                `Cannot listen for ${service.name} on port ${item.port}: ${error instanceof Error ? error.message : error}`,
                { cause: error }
              );
            }
          }
          for (const activate of activations) {
            if (closed) throw new Error("Project closed during startup");
            await activate();
          }
          if (closed) throw new Error("Project closed during startup");
          accepting = true;
        } catch (error) {
          await close().catch((cleanup) => console.error(cleanup));
          throw error;
        }
      }
    };
  } catch (error) {
    await close().catch((cleanup) => {
      throw new AggregateError([error, cleanup], `${error instanceof Error ? error.message : error}; cleanup failed`);
    });
    throw error;
  }
}
async function abortable(promise, signal, cleanup) {
  if (!signal) return promise;
  let abort;
  try {
    return await Promise.race([
      promise,
      new Promise((_, reject) => {
        abort = () => reject(signal.reason);
        signal.addEventListener("abort", abort, { once: true });
        if (signal.aborted) abort();
      })
    ]);
  } catch (error) {
    if (signal.aborted && cleanup) void promise.then(cleanup, () => {
    }).catch((error2) => console.error(error2));
    throw error;
  } finally {
    signal.removeEventListener("abort", abort);
  }
}
function toTokens(config) {
  if (!config.tokens)
    return { test_token_admin: { login: "admin", id: 2, scopes: ["repo", "user", "admin:org", "admin:repo_hook"] } };
  return Object.fromEntries(
    Object.entries(config.tokens).map(([token, user], index) => [token, { ...user, id: index + 100 }])
  );
}
function freePort() {
  return new Promise((resolve4, reject) => {
    const server = createNetServer().listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      server.close(() => resolve4(port));
    });
    server.once("error", reject);
  });
}

export {
  SERVICE_NAMES,
  SERVICE_REGISTRY,
  DEFAULT_TOKENS,
  resolveEnv,
  CONFIG_FILES,
  findConfig,
  isBuiltin,
  loadConfig,
  ensurePortless,
  registerAliases,
  removeAliases,
  preflightGeneratedSecretsFile,
  publishGeneratedSecretsFile,
  aiSetupLines,
  prepareProject
};
/*!
 * This HTTP compatibility layer builds on Hono's API and design.
 * https://github.com/honojs/hono
 * Copyright (c) 2021 - present, Yusuke Wada and Hono contributors
 * MIT license: see THIRD_PARTY_NOTICES.md in the repository and npm packages.
 */
//# sourceMappingURL=chunk-OENUN3VY.js.map