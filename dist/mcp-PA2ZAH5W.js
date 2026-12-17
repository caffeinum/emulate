import {
  createProgram
} from "./chunk-MWZIAV7W.js";
import "./chunk-OENUN3VY.js";
import "./chunk-U6ISZSHV.js";
import "./chunk-G3PMV62Z.js";

// src/mcp.ts
import { spawn } from "child_process";
import { fileURLToPath } from "url";
import { stripVTControlCharacters } from "util";

// src/mcp-session.ts
var MODERN_PROTOCOL_VERSION = "2026-07-28";
var LEGACY_PROTOCOL_VERSIONS = ["2025-11-25", "2025-06-18", "2025-03-26", "2024-11-05"];
var SUPPORTED_PROTOCOL_VERSIONS = [MODERN_PROTOCOL_VERSION, ...LEGACY_PROTOCOL_VERSIONS];
var META_PROTOCOL_VERSION = "io.modelcontextprotocol/protocolVersion";
var META_CLIENT_CAPABILITIES = "io.modelcontextprotocol/clientCapabilities";
var META_SERVER_INFO = "io.modelcontextprotocol/serverInfo";
var DISCOVER_TTL_MS = 36e5;
var LIST_TTL_MS = 3e5;
var ERROR_UNSUPPORTED_PROTOCOL_VERSION = -32022;
var ERROR_TOO_MANY_REQUESTS = -32e3;
var DEFAULT_PROTOCOL_VERSION = LEGACY_PROTOCOL_VERSIONS[0];
var MISSING_META = `Missing required _meta field: ${META_PROTOCOL_VERSION}`;
var ProtocolError = class extends Error {
  code;
  data;
  constructor(code, message, data) {
    super(message);
    this.name = "ProtocolError";
    this.code = code;
    this.data = data;
  }
};
function isObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function serverInfo() {
  return { name: "emulate", version: true ? "0.15.0" : "0.0.0" };
}
function progressToken(params) {
  const token = params && isObject(params._meta) ? params._meta.progressToken : void 0;
  if (typeof token === "string") return token;
  if (typeof token === "number" && Number.isSafeInteger(token)) return token;
  return void 0;
}
function legacyContext(params, protocolVersion, clientCapabilities) {
  const token = progressToken(params);
  return {
    era: "legacy",
    protocolVersion,
    clientCapabilities,
    ...token === void 0 ? {} : { progressToken: token }
  };
}
function initializeContext(params) {
  if (!params || typeof params.protocolVersion !== "string" || !isObject(params.capabilities) || !isObject(params.clientInfo) || typeof params.clientInfo.name !== "string" || typeof params.clientInfo.version !== "string")
    throw new ProtocolError(-32602, "initialize requires protocolVersion, capabilities, and clientInfo");
  const versions = LEGACY_PROTOCOL_VERSIONS;
  return {
    protocolVersion: versions.includes(params.protocolVersion) ? params.protocolVersion : DEFAULT_PROTOCOL_VERSION,
    capabilities: params.capabilities
  };
}
var McpSession = class {
  #lifecycle = "new";
  #modernSeen = false;
  #protocolVersion = DEFAULT_PROTOCOL_VERSION;
  #clientCapabilities = {};
  get lifecycle() {
    return this.#lifecycle;
  }
  get modernSeen() {
    return this.#modernSeen;
  }
  markReady() {
    if (this.#lifecycle === "initialized") this.#lifecycle = "ready";
  }
  resolve(method, params) {
    const values = isObject(params) ? params : void 0;
    const meta = values && isObject(values._meta) ? values._meta : void 0;
    if (method === "initialize") {
      if (this.#lifecycle !== "new") throw new ProtocolError(-32600, "Server already initialized");
      const negotiated = initializeContext(values);
      this.#lifecycle = "initialized";
      this.#protocolVersion = negotiated.protocolVersion;
      this.#clientCapabilities = negotiated.capabilities;
      return legacyContext(values, negotiated.protocolVersion, negotiated.capabilities);
    }
    if (method === "server/discover" || meta && (Object.hasOwn(meta, META_PROTOCOL_VERSION) || Object.hasOwn(meta, META_CLIENT_CAPABILITIES))) {
      const requested = meta?.[META_PROTOCOL_VERSION];
      if (!meta || typeof requested !== "string") throw new ProtocolError(-32602, MISSING_META);
      if (requested !== MODERN_PROTOCOL_VERSION)
        throw new ProtocolError(ERROR_UNSUPPORTED_PROTOCOL_VERSION, `Unsupported protocol version: ${requested}`, {
          supported: [...SUPPORTED_PROTOCOL_VERSIONS],
          requested
        });
      const capabilities = meta[META_CLIENT_CAPABILITIES];
      if (!isObject(capabilities))
        throw new ProtocolError(-32602, `Missing required _meta field: ${META_CLIENT_CAPABILITIES}`);
      this.#modernSeen = true;
      const token = progressToken(values);
      return {
        era: "modern",
        protocolVersion: MODERN_PROTOCOL_VERSION,
        clientCapabilities: capabilities,
        ...token === void 0 ? {} : { progressToken: token }
      };
    }
    if (this.#lifecycle === "initialized" || this.#lifecycle === "ready")
      return legacyContext(values, this.#protocolVersion, this.#clientCapabilities);
    if (method === "ping") return legacyContext(values, DEFAULT_PROTOCOL_VERSION, {});
    if (this.#modernSeen)
      throw new ProtocolError(-32602, `${MISSING_META}; send initialize first to use a legacy protocol version`);
    return legacyContext(values, DEFAULT_PROTOCOL_VERSION, {});
  }
  wrapResult(context, result2) {
    if (context.era === "legacy") return result2;
    return {
      ...result2,
      resultType: result2.resultType ?? "complete",
      _meta: { ...isObject(result2._meta) ? result2._meta : {}, [META_SERVER_INFO]: serverInfo() }
    };
  }
};
function initializeResult(context, instructions) {
  return {
    protocolVersion: context.protocolVersion,
    capabilities: { tools: {} },
    serverInfo: serverInfo(),
    instructions
  };
}
function discoverResult(instructions) {
  return {
    resultType: "complete",
    supportedVersions: [...SUPPORTED_PROTOCOL_VERSIONS],
    capabilities: { tools: {} },
    instructions,
    ttlMs: DISCOVER_TTL_MS,
    cacheScope: "public",
    _meta: { [META_SERVER_INFO]: serverInfo() }
  };
}

// src/mcp-transport.ts
var MAX_FRAME_BYTES = 4 * 1024 * 1024;
var MAX_IN_FLIGHT = 32;
var MAX_EXEMPT_IN_FLIGHT = 4;
var PROGRESS_INTERVAL_MS = 1e3;
var CANCELLED = /* @__PURE__ */ Symbol("cancelled");
function idKey(id) {
  return `${typeof id}:${String(id)}`;
}
function isRequestId(value) {
  return typeof value === "string" || typeof value === "number" && Number.isSafeInteger(value);
}
function createFrameReader(handlers) {
  const decoder = new TextDecoder("utf-8", { fatal: true });
  let chunks = [];
  let size = 0;
  let discarding = false;
  function flush() {
    const frame = Buffer.concat(chunks, size);
    chunks = [];
    size = 0;
    const end = frame.length > 0 && frame[frame.length - 1] === 13 ? frame.length - 1 : frame.length;
    let line;
    try {
      line = decoder.decode(frame.subarray(0, end));
    } catch {
      handlers.onInvalid?.();
      return;
    }
    if (!line.trim()) return;
    handlers.onFrame(line);
  }
  return {
    push(chunk) {
      let offset = 0;
      while (offset < chunk.length) {
        if (discarding) {
          const newline2 = chunk.indexOf(10, offset);
          if (newline2 === -1) return;
          discarding = false;
          offset = newline2 + 1;
          continue;
        }
        const newline = chunk.indexOf(10, offset);
        const end = newline === -1 ? chunk.length : newline;
        if (end > offset) {
          const piece = chunk.subarray(offset, end);
          chunks.push(piece);
          size += piece.length;
          if (size > MAX_FRAME_BYTES) {
            chunks = [];
            size = 0;
            handlers.onOversize();
            if (newline === -1) {
              discarding = true;
              return;
            }
            offset = newline + 1;
            continue;
          }
        }
        if (newline === -1) return;
        flush();
        offset = newline + 1;
      }
    },
    end() {
      chunks = [];
      size = 0;
      discarding = false;
    }
  };
}
function createWriter(stdout, onError) {
  const write = stdout.write;
  let closed = false;
  return {
    write(message) {
      if (closed) return;
      try {
        write.call(stdout, `${JSON.stringify(message)}
`, "utf8");
      } catch {
        closed = true;
        onError();
      }
    },
    close() {
      closed = true;
    }
  };
}
var InFlightRegistry = class {
  #entries = /* @__PURE__ */ new Map();
  get size() {
    return this.#entries.size;
  }
  get exemptSize() {
    let count = 0;
    for (const entry of this.#entries.values()) if (entry.exempt) count += 1;
    return count;
  }
  get generalSize() {
    let count = 0;
    for (const entry of this.#entries.values()) if (!entry.exempt) count += 1;
    return count;
  }
  reserve(id, method) {
    const key = idKey(id);
    if (this.#entries.has(key)) return void 0;
    const entry = { id, method, controller: new AbortController(), responded: false, exempt: false };
    this.#entries.set(key, entry);
    return entry;
  }
  get(id) {
    return isRequestId(id) ? this.#entries.get(idKey(id)) : void 0;
  }
  release(entry) {
    const key = idKey(entry.id);
    if (this.#entries.get(key) === entry) this.#entries.delete(key);
  }
  cancel(id) {
    const entry = this.get(id);
    if (entry && !entry.responded) entry.controller.abort();
  }
  cancelAll() {
    for (const entry of this.#entries.values()) if (!entry.responded) entry.controller.abort();
  }
};
function createProgressReporter(options) {
  const now = options.now ?? Date.now;
  let phase = "queued";
  let startedAt = 0;
  let progress = 0;
  const report = () => {
    progress += 1;
    const message = phase === "queued" ? `Waiting to run ${options.name}` : `Running ${options.name} (${Math.floor((now() - startedAt) / 1e3)}s)`;
    options.notify(message, progress);
  };
  report();
  const timer = setInterval(report, options.intervalMs ?? PROGRESS_INTERVAL_MS);
  timer.unref?.();
  return {
    running() {
      phase = "running";
      startedAt = now();
    },
    stop() {
      clearInterval(timer);
    }
  };
}
function serveStdio(options) {
  const { session, stdin, stdout } = options;
  const registry = new InFlightRegistry();
  let closed = false;
  let shutdown = () => {
  };
  const writer = createWriter(stdout, () => shutdown());
  function send(id, payload) {
    writer.write({ jsonrpc: "2.0", id, ...payload });
  }
  function fail(id, error) {
    if (!(error instanceof ProtocolError)) {
      send(id, { error: { code: -32603, message: "Internal error" } });
      return;
    }
    send(id, {
      error: {
        code: error.code,
        message: error.message,
        ...error.data === void 0 ? {} : { data: error.data }
      }
    });
  }
  function duplicate(id) {
    send(null, {
      error: {
        code: -32600,
        message: `Duplicate request id ${JSON.stringify(id)} is already in flight`,
        data: { requestId: id }
      }
    });
  }
  function handleCall(request, params, context) {
    if (typeof params.name !== "string" || params.arguments !== void 0 && !isObject(params.arguments)) {
      registry.release(request);
      fail(request.id, new ProtocolError(-32602, "tools/call requires a name and optional object arguments"));
      return;
    }
    const name = params.name;
    const args = params.arguments ?? {};
    if (options.isExemptFromLimit(name)) {
      if (registry.exemptSize >= MAX_EXEMPT_IN_FLIGHT) {
        registry.release(request);
        fail(
          request.id,
          new ProtocolError(ERROR_TOO_MANY_REQUESTS, "Too many requests in flight", {
            limit: MAX_EXEMPT_IN_FLIGHT
          })
        );
        return;
      }
      request.exempt = true;
    } else if (registry.generalSize > MAX_IN_FLIGHT) {
      registry.release(request);
      fail(
        request.id,
        new ProtocolError(ERROR_TOO_MANY_REQUESTS, "Too many requests in flight", { limit: MAX_IN_FLIGHT })
      );
      return;
    }
    const token = context.progressToken;
    const reporter = token === void 0 ? void 0 : createProgressReporter({
      name,
      notify: (message, progress) => writer.write({
        jsonrpc: "2.0",
        method: "notifications/progress",
        params: { progressToken: token, progress, message }
      })
    });
    if (reporter) request.controller.signal.addEventListener("abort", () => reporter.stop(), { once: true });
    void options.callTool(name, args, {
      id: request.id,
      signal: request.controller.signal,
      setPhase: (phase) => {
        if (phase === "running") reporter?.running();
      }
    }).then(
      (result2) => {
        reporter?.stop();
        if (result2 === CANCELLED || request.controller.signal.aborted) {
          registry.release(request);
          return;
        }
        request.responded = true;
        registry.release(request);
        send(request.id, { result: session.wrapResult(context, result2) });
      },
      () => {
        reporter?.stop();
        registry.release(request);
        if (!request.controller.signal.aborted) fail(request.id, new ProtocolError(-32603, "Internal error"));
      }
    );
  }
  function handleLine(line) {
    if (closed) return;
    let message;
    try {
      message = JSON.parse(line);
    } catch {
      fail(null, new ProtocolError(-32700, "Parse error"));
      return;
    }
    if (!isObject(message)) {
      fail(null, new ProtocolError(-32600, "Invalid request"));
      return;
    }
    const { id, method, params } = message;
    const validId = isRequestId(id);
    const named = typeof method === "string";
    if (!named && validId && ("result" in message || "error" in message)) return;
    if (validId && registry.get(id)) {
      duplicate(id);
      return;
    }
    if (!named || message.jsonrpc !== "2.0" || "id" in message && !validId) {
      fail(validId ? id : null, new ProtocolError(-32600, "Invalid request"));
      return;
    }
    if (!("id" in message)) {
      if (method === "notifications/cancelled") registry.cancel(isObject(params) ? params.requestId : void 0);
      else if (method === "notifications/initialized") session.markReady();
      return;
    }
    const requestId = id;
    if (params !== void 0 && (!isObject(params) || params._meta !== void 0 && !isObject(params._meta))) {
      fail(requestId, new ProtocolError(-32602, "params must be an object with object metadata"));
      return;
    }
    const request = registry.reserve(requestId, method);
    if (!request) {
      duplicate(requestId);
      return;
    }
    const values = isObject(params) ? params : {};
    try {
      const context = session.resolve(method, params);
      switch (method) {
        case "initialize":
          registry.release(request);
          send(requestId, { result: initializeResult(context, options.instructions) });
          return;
        case "server/discover":
          registry.release(request);
          send(requestId, { result: discoverResult(options.instructions) });
          return;
        case "ping":
          registry.release(request);
          send(requestId, { result: session.wrapResult(context, {}) });
          return;
        case "tools/list": {
          if (values.cursor !== void 0 && typeof values.cursor !== "string") {
            registry.release(request);
            fail(requestId, new ProtocolError(-32602, "cursor must be a string"));
            return;
          }
          const list = {
            tools: options.tools(),
            ...context.era === "modern" ? { ttlMs: LIST_TTL_MS, cacheScope: "public" } : {}
          };
          registry.release(request);
          send(requestId, { result: session.wrapResult(context, list) });
          return;
        }
        case "tools/call":
          handleCall(request, values, context);
          return;
        default:
          registry.release(request);
          fail(requestId, new ProtocolError(-32601, `Method not found: ${method}`));
      }
    } catch (error) {
      registry.release(request);
      fail(requestId, error);
    }
  }
  const reader = createFrameReader({
    onFrame: handleLine,
    onOversize: () => send(null, { error: { code: -32600, message: `Request exceeds ${MAX_FRAME_BYTES} bytes` } }),
    onInvalid: () => fail(null, new ProtocolError(-32700, "Parse error"))
  });
  return new Promise((resolve) => {
    const onData = (chunk) => {
      if (closed) return;
      reader.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
    };
    const cleanup = () => {
      stdin.off("data", onData);
      stdin.off("end", stop);
      stdin.off("close", stop);
      stdin.off("error", stop);
      process.off("SIGINT", stop);
      process.off("SIGTERM", stop);
      stdout.off("error", stop);
    };
    const stop = () => {
      if (closed) return;
      closed = true;
      writer.close();
      registry.cancelAll();
      reader.end();
      void Promise.allSettled([options.onShutdown()]).then(() => {
        cleanup();
        stdin.pause();
        resolve();
      });
    };
    shutdown = stop;
    stdin.on("data", onData);
    stdin.once("end", stop);
    stdin.once("close", stop);
    stdin.once("error", stop);
    process.once("SIGINT", stop);
    process.once("SIGTERM", stop);
    stdout.once("error", stop);
    if (stdin.readableEnded || stdin.destroyed) stop();
  });
}

// src/mcp.ts
var INSTRUCTIONS = "Tools run the emulate CLI. Start owns one emulator process until stop or this MCP connection closes.";
var PARALLEL_COMMANDS = /* @__PURE__ */ new Set(["list"]);
function discover(program) {
  const tools = [];
  function visit(command, parents, path) {
    if (command.registeredArguments.length)
      throw new Error(`MCP does not support positional arguments: ${path.join(" ")}`);
    const chain = [...parents, command];
    if (Reflect.get(command, "_executableHandler") || command.commands.length && Reflect.get(command, "_actionHandler"))
      throw new Error(`Unsupported MCP command form: ${path.join(" ")}`);
    if (command.commands.length) {
      for (const child of command.commands) visit(child, chain, [...path, child.name()]);
      return;
    }
    const bindings = /* @__PURE__ */ new Map();
    const properties = /* @__PURE__ */ Object.create(null);
    const required = [];
    for (const parent of chain) {
      for (const option of parent.options) {
        if (["--help", "--version"].includes(option.long ?? "")) continue;
        const name2 = option.attributeName();
        if (!option.long || option.optional || option.variadic || bindings.has(name2))
          throw new Error(`Unsupported MCP option for ${path.join(" ")}: ${option.flags}`);
        const type = option.required ? "string" : "boolean";
        const defaultValue = parent.getOptionValue(name2);
        if (defaultValue !== void 0 && typeof defaultValue !== type)
          throw new Error(`Unsupported MCP default for ${path.join(" ")}: ${option.flags}`);
        bindings.set(name2, { option, type });
        properties[name2] = { type, description: option.description };
        if (defaultValue !== void 0) properties[name2].default = defaultValue;
        if (option.argChoices) properties[name2].enum = option.argChoices;
        if (option.mandatory && defaultValue === void 0 && !option.envVar) required.push(name2);
      }
    }
    const name = path.join("_");
    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(name) || name === "stop" || tools.some((entry) => entry.tool.name === name))
      throw new Error(`Conflicting or unsupported MCP tool name: ${name}`);
    tools.push({
      path,
      bindings,
      tool: {
        name,
        description: command.description(),
        inputSchema: {
          type: "object",
          properties,
          additionalProperties: false,
          ...required.length ? { required } : {}
        }
      }
    });
  }
  for (const command of program.commands) visit(command, [program], [command.name()]);
  return tools;
}
function result(stdout, stderr = "", exitCode = 0) {
  const redact = (text2) => stripVTControlCharacters(text2).replace(/https?:\/\/[^\s]+/gi, (value) => {
    try {
      const url = new URL(value);
      const original = url.href;
      url.username = "";
      url.password = "";
      for (const key of [...url.searchParams.keys()])
        if (/token|secret|password|credential|signature|session|cookie|(?:api|private)[_-]?key|^(?:auth|authorization|key|code|sig)$/i.test(
          key
        ))
          url.searchParams.set(key, "[redacted]");
      return url.href === original ? value : url.href;
    } catch {
      return value;
    }
  });
  stdout = redact(stdout);
  stderr = redact(stderr);
  const text = [stdout.trim(), stderr.trim()].filter(Boolean).join("\n\n") || "(no output)";
  return {
    content: [{ type: "text", text }],
    structuredContent: { stdout, stderr, exitCode },
    isError: exitCode !== null && exitCode !== 0
  };
}
async function startMcpServer() {
  const commands = discover(createProgram());
  const stopTool = {
    name: "stop",
    description: "Stop this connection's emulator run, including a pending start. A later start can create a new run.",
    inputSchema: { type: "object", properties: {}, additionalProperties: false }
  };
  const session = new McpSession();
  const children = /* @__PURE__ */ new Set();
  let active;
  let pendingStop;
  let calls = 0;
  let lastStop = 0;
  let exclusiveBusy = false;
  const exclusiveQueue = [];
  let closing = false;
  function acquireExclusive(signal) {
    if (signal.aborted) return Promise.resolve(false);
    if (!exclusiveBusy) {
      exclusiveBusy = true;
      return Promise.resolve(true);
    }
    return new Promise((resolve) => {
      const wake = () => {
        signal.removeEventListener("abort", onAbort);
        resolve(true);
      };
      const onAbort = () => {
        const index = exclusiveQueue.indexOf(wake);
        if (index >= 0) exclusiveQueue.splice(index, 1);
        resolve(false);
      };
      exclusiveQueue.push(wake);
      signal.addEventListener("abort", onAbort, { once: true });
    });
  }
  function releaseExclusive() {
    const next = exclusiveQueue.shift();
    if (next) next();
    else exclusiveBusy = false;
  }
  function launch(argv, starting, context) {
    const env = { ...process.env, CI: "1", NO_COLOR: "1" };
    delete env.FORCE_COLOR;
    const child = spawn(process.execPath, [fileURLToPath(new URL("./index.js", import.meta.url)), ...argv], {
      env,
      stdio: ["ignore", "pipe", "pipe", "ipc"],
      detached: process.platform !== "win32",
      windowsHide: true
    });
    let stdout = "";
    let stderr = "";
    let failure;
    let ready = false;
    let stopping;
    let detach = () => {
    };
    let resolveResponse;
    let resolveExit;
    const response = new Promise((resolve) => {
      resolveResponse = resolve;
    });
    const exited = new Promise((resolve) => {
      resolveExit = resolve;
    });
    const timer = setTimeout(() => {
      failure = "CLI command timed out";
      void run.close();
    }, 3e4);
    const finish = (code, signal) => {
      detach();
      clearTimeout(timer);
      const exitCode = stopping && signal === "SIGTERM" ? 0 : code ?? 1;
      const value = result(stdout, [stderr, failure].filter(Boolean).join("\n"), failure ? 1 : exitCode);
      resolveExit(value);
      resolveResponse(
        starting && !ready && !value.isError ? result(stdout, "Emulator startup stopped before readiness", 1) : value
      );
      children.delete(run);
      if (active === run) active = void 0;
    };
    child.stdout.on("data", (data) => {
      stdout = (stdout + data.toString()).slice(-131072);
      if (starting) process.stderr.write(data);
    });
    child.stderr.on("data", (data) => {
      stderr = (stderr + data.toString()).slice(-131072);
      if (starting) process.stderr.write(data);
    });
    child.once("error", (error) => {
      failure = error.message;
      finish(1);
    });
    child.once("close", finish);
    child.on("message", (message) => {
      if (!starting || stopping || ready || !isObject(message)) return;
      if (message.type === "emulate:ready" && typeof message.text === "string") {
        ready = true;
        clearTimeout(timer);
        resolveResponse(result(message.text, "", null));
      } else if (message.type === "emulate:error") {
        failure = String(message.error ?? "Emulator startup failed");
        void run.close();
      }
    });
    const run = {
      response,
      close() {
        return stopping ??= (async () => {
          clearTimeout(timer);
          if (child.exitCode === null && child.signalCode === null) {
            if (starting && child.connected)
              child.send({ type: "emulate:stop" }, (error) => {
                if (error) child.kill("SIGTERM");
              });
            else child.kill("SIGTERM");
          }
          const kill = setTimeout(() => {
            if (!child.pid) return;
            failure ??= "CLI did not stop within 8 seconds";
            if (process.platform === "win32") {
              const killer = spawn("taskkill", ["/pid", String(child.pid), "/T", "/F"], {
                stdio: "ignore",
                windowsHide: true
              });
              killer.on("error", () => child.kill("SIGKILL"));
            } else {
              try {
                process.kill(-child.pid, "SIGKILL");
              } catch {
                child.kill("SIGKILL");
              }
            }
          }, 8e3);
          try {
            return await exited;
          } finally {
            clearTimeout(kill);
          }
        })();
      }
    };
    children.add(run);
    context.setPhase("running");
    const abort = () => void run.close();
    if (context.signal.aborted) abort();
    else {
      context.signal.addEventListener("abort", abort, { once: true });
      detach = () => context.signal.removeEventListener("abort", abort);
    }
    return run;
  }
  async function stop() {
    const run = active;
    const teardown = (async () => {
      try {
        return await run?.close();
      } finally {
        if (active === run) active = void 0;
      }
    })();
    pendingStop = teardown.then(
      () => {
      },
      () => {
      }
    );
    const stopped = await teardown;
    return stopped?.isError ? stopped : result("Stopped the owned emulator run.");
  }
  async function call(name, args, context) {
    try {
      if (closing) throw new Error("MCP server is closing");
      const order = ++calls;
      const entry = commands.find((entry2) => entry2.tool.name === name);
      if (!entry && name !== "stop") throw new Error(`Unknown tool: ${name}`);
      for (const [key, value] of Object.entries(args)) {
        const binding = entry?.bindings.get(key);
        if (!binding) throw new Error(`Unknown argument for ${name}: ${key}`);
        if (typeof value !== binding.type) throw new Error(`${key} must be a ${binding.type}`);
      }
      const argv = entry ? [...entry.path] : [];
      if (entry)
        for (const [key, value] of Object.entries(args)) {
          const { option, type } = entry.bindings.get(key);
          if (type === "string") argv.push(`${option.long}=${value}`);
          else if (value === !option.negate) argv.push(option.long);
          else if (option.defaultValue !== void 0 && value !== option.defaultValue)
            throw new Error(`${key} cannot override its CLI default without an opposing flag`);
        }
      if (name === "stop") {
        lastStop = order;
        context.setPhase("running");
        return await stop();
      }
      const execute = async () => {
        if (name === "start" && pendingStop) await pendingStop;
        if (name === "start" && order < lastStop) throw new Error("Emulator startup stopped");
        if (name === "start" && active)
          throw new Error("An emulator run is already active. Call stop before starting again.");
        if (context.signal.aborted) return CANCELLED;
        const run = launch(argv, name === "start", context);
        if (name === "start") active = run;
        return await run.response;
      };
      if (PARALLEL_COMMANDS.has(name)) {
        context.setPhase("running");
        return await execute();
      }
      context.setPhase("queued");
      if (!await acquireExclusive(context.signal)) return CANCELLED;
      try {
        context.setPhase("running");
        return await execute();
      } finally {
        releaseExclusive();
      }
    } catch (error) {
      if (context.signal.aborted) return CANCELLED;
      return result("", error instanceof Error ? error.message : String(error), 1);
    }
  }
  await serveStdio({
    stdin: process.stdin,
    stdout: process.stdout,
    session,
    instructions: INSTRUCTIONS,
    tools: () => [...commands.map((entry) => entry.tool), stopTool],
    isExemptFromLimit: (name) => name === "stop",
    callTool: (name, args, context) => call(name, args, context),
    onShutdown: () => {
      closing = true;
      return Promise.allSettled([...children].map((run) => run.close()));
    }
  });
}
export {
  result,
  startMcpServer
};
//# sourceMappingURL=mcp-PA2ZAH5W.js.map