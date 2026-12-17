import "./chunk-G3PMV62Z.js";

// ../@emulators/ai/dist/index.js
import { randomUUID } from "crypto";
import { isIP } from "net";
import { zstdDecompressSync } from "zlib";
import { createHash as createHash2 } from "crypto";
import { createHash } from "crypto";
import { createContext, Script } from "vm";
import { createHash as createHash3 } from "crypto";
import { createHash as createHash4 } from "crypto";
import { crc32, deflateSync } from "zlib";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
var CREATED_AT = 173e7;
var AiRequestError = class extends Error {
  constructor(message, param, code, status = 400) {
    super(message);
    this.param = param;
    this.code = code;
    this.status = status;
    this.name = "AiRequestError";
  }
};
var AiConfigError = class extends Error {
  constructor(message, path) {
    super(`${path}: ${message}`);
    this.path = path;
    this.name = "AiConfigError";
  }
};
function defaultErrorType(status) {
  if (status === 429) return "rate_limit_error";
  if (status >= 500) return "server_error";
  return "invalid_request_error";
}
var MAX_OPENAI_FILE_BYTES = 5e7;
var MAX_OPENAI_IMAGE_BYTES = 512e6;
var IMAGE_TYPES = /* @__PURE__ */ new Set(["image/gif", "image/jpeg", "image/png", "image/webp"]);
var EXTENSION_TYPES = {
  csv: "text/csv",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  gif: "image/gif",
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  json: "application/json",
  pdf: "application/pdf",
  png: "image/png",
  txt: "text/plain",
  webp: "image/webp"
};
function fail(message, path) {
  throw new AiRequestError(message, path, "invalid_attachment");
}
function isObject(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function optionalString(value, path) {
  if (value === void 0) return void 0;
  if (typeof value !== "string") fail("Expected a string.", path);
  return value;
}
function inferredMediaType(name) {
  const extension = name?.split(".").pop()?.toLowerCase();
  return extension !== void 0 && Object.hasOwn(EXTENSION_TYPES, extension) ? EXTENSION_TYPES[extension] : "application/octet-stream";
}
function stripUrl(url) {
  url.username = "";
  url.password = "";
  url.search = "";
  url.hash = "";
  return url.toString();
}
function checkedUrl(value, path) {
  if (typeof value !== "string") fail("Expected an HTTPS URL.", path);
  let url;
  try {
    url = new URL(value);
  } catch {
    return fail("Expected an HTTPS URL.", path);
  }
  if (url.protocol !== "https:") fail("Expected an HTTPS URL.", path);
  return stripUrl(url);
}
function redactedUrl(value, path) {
  if (typeof value !== "string") fail("Expected an HTTP or HTTPS URL.", path);
  let url;
  try {
    url = new URL(value);
  } catch {
    return fail("Expected an HTTP or HTTPS URL.", path);
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") fail("Expected an HTTP or HTTPS URL.", path);
  return stripUrl(url);
}
function redactedReference(value, path) {
  if (typeof value !== "string") fail("Expected a URL.", path);
  let url;
  try {
    url = new URL(value);
  } catch {
    return fail("Expected a URL.", path);
  }
  if (url.protocol === "data:") fail("Expected a URL reference, not inline data.", path);
  return stripUrl(url);
}
function decodeBase64(value, path, maxBytes) {
  if (value.length > Math.ceil(maxBytes / 3) * 4 + 2) fail("Inline attachment exceeds the size limit.", path);
  if (value.length % 4 === 1 || !/^[A-Za-z0-9+/]*={0,2}$/.test(value)) {
    fail("Malformed base64 data.", path);
  }
  const unpadded = value.replace(/=+$/, "");
  if (value.includes("=") && value.length % 4 !== 0) fail("Malformed base64 data.", path);
  const normalized = unpadded + "=".repeat((4 - unpadded.length % 4) % 4);
  const bytes = Buffer.from(normalized, "base64");
  if (bytes.toString("base64").replace(/=+$/, "") !== unpadded) fail("Malformed base64 data.", path);
  if (bytes.length > maxBytes) fail("Inline attachment exceeds the size limit.", path);
  return bytes;
}
function inlineFilePart(value, mediaType, path, maxBytes, name) {
  const bytes = decodeBase64(value, path, maxBytes);
  return {
    type: "file",
    mediaType,
    ...name === void 0 ? {} : { name },
    source: "inline",
    bytes: bytes.length,
    sha256: createHash("sha256").update(bytes).digest("hex")
  };
}
function inlineAttachment(value, name, path, maxBytes, rawAllowed) {
  let mediaType = inferredMediaType(name);
  let encoded = value;
  const dataUrl = /^data:([^;,]+);base64,(.*)$/s.exec(value);
  if (dataUrl) {
    mediaType = dataUrl[1].toLowerCase();
    encoded = dataUrl[2];
  } else if (value.startsWith("data:")) {
    fail("Malformed base64 data URL.", path);
  } else if (!rawAllowed) {
    fail("Expected a base64 data URL.", path);
  }
  if (!/^[a-z0-9!#$&^_.+-]+\/[a-z0-9!#$&^_.+-]+$/.test(mediaType)) {
    fail("Invalid attachment media type.", path);
  }
  return inlineFilePart(encoded, mediaType, path, maxBytes, name);
}
function requireDetail(value, path, allowed) {
  if (value !== void 0 && (typeof value !== "string" || !allowed.includes(value))) {
    fail(`Expected one of ${allowed.join(", ")}.`, path);
  }
}
function fileName(value, path) {
  const name = optionalString(value, path);
  if (name === "") fail("Filename must not be empty.", path);
  return name;
}
function responsesFile(part, path) {
  const name = fileName(part.filename, `${path}.filename`);
  requireDetail(part.detail, `${path}.detail`, ["auto", "low", "high"]);
  const sourceCount = [part.file_data, part.file_id, part.file_url].filter((value) => value !== void 0).length;
  if (sourceCount !== 1) fail("Provide exactly one of file_data, file_id, or file_url.", path);
  if (part.file_data !== void 0) {
    if (typeof part.file_data !== "string") fail("Expected a string.", `${path}.file_data`);
    return inlineAttachment(part.file_data, name, `${path}.file_data`, MAX_OPENAI_FILE_BYTES, true);
  }
  if (part.file_id !== void 0) {
    if (typeof part.file_id !== "string" || part.file_id.length === 0)
      fail("Expected a non-empty file id.", `${path}.file_id`);
    return {
      type: "file",
      mediaType: inferredMediaType(name),
      ...name === void 0 ? {} : { name },
      source: "file_id",
      ref: part.file_id
    };
  }
  const ref = checkedUrl(part.file_url, `${path}.file_url`);
  return {
    type: "file",
    mediaType: inferredMediaType(name ?? new URL(ref).pathname),
    ...name === void 0 ? {} : { name },
    source: "url",
    ref
  };
}
function responsesImage(part, path) {
  requireDetail(part.detail, `${path}.detail`, ["auto", "low", "high", "original"]);
  const sourceCount = [part.image_url, part.file_id].filter((value) => value !== void 0).length;
  if (sourceCount !== 1) fail("Provide exactly one of image_url or file_id.", path);
  if (part.file_id !== void 0) {
    if (typeof part.file_id !== "string" || part.file_id.length === 0)
      fail("Expected a non-empty file id.", `${path}.file_id`);
    return { type: "file", mediaType: "image/*", source: "file_id", ref: part.file_id };
  }
  return imageAttachment(part.image_url, `${path}.image_url`);
}
function urlAttachment(ref, kind) {
  const mediaType = inferredMediaType(new URL(ref).pathname);
  return {
    type: "file",
    mediaType: kind === "image" && !mediaType.startsWith("image/") ? "image/*" : mediaType,
    source: "url",
    ref
  };
}
function mediaAttachment(value, mediaType, path) {
  if (typeof value === "string" && value.startsWith("data:")) {
    return inlineAttachment(value, void 0, path, MAX_OPENAI_FILE_BYTES, false);
  }
  return { type: "file", mediaType, source: "url", ref: redactedReference(value, path) };
}
function imageAttachment(value, path) {
  if (typeof value !== "string") fail("Expected an image URL.", path);
  if (value.startsWith("data:")) {
    const result = inlineAttachment(value, void 0, path, MAX_OPENAI_IMAGE_BYTES, false);
    if (!IMAGE_TYPES.has(result.mediaType)) fail("Unsupported image media type.", path);
    return result;
  }
  return urlAttachment(checkedUrl(value, path), "image");
}
function chatFile(part, path) {
  if (!isObject(part.file)) fail("Expected a file object.", `${path}.file`);
  const file = part.file;
  const name = fileName(file.filename, `${path}.file.filename`);
  if (file.file_url !== void 0) fail("Chat file parts do not support file_url.", `${path}.file.file_url`);
  const sourceCount = [file.file_data, file.file_id].filter((value) => value !== void 0).length;
  if (sourceCount !== 1) fail("Provide exactly one of file_data or file_id.", `${path}.file`);
  if (file.file_id !== void 0) {
    if (name !== void 0 && inferredMediaType(name) !== "application/pdf") {
      fail("Chat file attachments must be PDF files.", `${path}.file.filename`);
    }
    if (typeof file.file_id !== "string" || file.file_id.length === 0)
      fail("Expected a non-empty file id.", `${path}.file.file_id`);
    return {
      type: "file",
      mediaType: "application/pdf",
      ...name === void 0 ? {} : { name },
      source: "file_id",
      ref: file.file_id
    };
  }
  if (typeof file.file_data !== "string") fail("Expected a string.", `${path}.file.file_data`);
  const result = inlineAttachment(file.file_data, name, `${path}.file.file_data`, MAX_OPENAI_FILE_BYTES, true);
  if (result.mediaType !== "application/pdf") {
    const typeFromFilename = !file.file_data.startsWith("data:") && name !== void 0;
    fail(
      "Chat file attachments must be PDF files.",
      typeFromFilename ? `${path}.file.filename` : `${path}.file.file_data`
    );
  }
  return result;
}
function chatImage(part, path) {
  if (!isObject(part.image_url)) fail("Expected an image_url object.", `${path}.image_url`);
  const image = part.image_url;
  requireDetail(image.detail, `${path}.image_url.detail`, ["auto", "low", "high", "original"]);
  return imageAttachment(image.url, `${path}.image_url.url`);
}
function decodeChatAttachment(part, path) {
  if (!isObject(part)) return null;
  if (part.type === "file") return chatFile(part, path);
  if (part.type === "image_url") return chatImage(part, path);
  return null;
}
function decodeResponsesAttachment(part, path) {
  if (!isObject(part)) return null;
  if (part.type === "input_file") return responsesFile(part, path);
  if (part.type === "input_image") return responsesImage(part, path);
  return null;
}
function textChunks(value) {
  if (value.length === 0) return [];
  const pieces = [];
  let start = 0;
  let index = 0;
  while (index < value.length) {
    while (index < value.length && space.test(value[index])) index += 1;
    const wordStart = index;
    while (index < value.length && !space.test(value[index])) index += 1;
    if (index === wordStart) break;
    while (index < value.length && space.test(value[index])) index += 1;
    pieces.push(value.slice(start, index));
    start = index;
  }
  return pieces.length > 0 ? pieces : [value];
}
var jsonPieceFloor = 8;
var space = /\s/;
function jsonChunks(value) {
  if (value.length === 0) return [];
  const pieces = [];
  let start = 0;
  let inString = false;
  let escaped = false;
  for (let index = 0; index < value.length; index += 1) {
    const char = value[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') {
      inString = true;
      continue;
    }
    const boundary = char === "," || char === ":" || char === "{" || char === "[" || char === "}" || char === "]";
    if (!boundary) continue;
    if (index + 1 - start < jsonPieceFloor && index !== value.length - 1) continue;
    pieces.push(value.slice(start, index + 1));
    start = index + 1;
  }
  if (start < value.length) pieces.push(value.slice(start));
  if (pieces.length === 0) pieces.push(value);
  return pieces;
}
function payloadChunks(value) {
  const pieces = textChunks(value);
  const trimmed = value.trim();
  if (pieces.length === 1 && trimmed.length > jsonPieceFloor && /^[[{]/.test(trimmed)) return jsonChunks(value);
  return pieces;
}
var OPENAI_REJECTED = ["allOf", "not", "dependentRequired", "dependentSchemas", "if", "then", "else"];
var ANTHROPIC_REJECTED = [
  "oneOf",
  "minimum",
  "maximum",
  "exclusiveMinimum",
  "exclusiveMaximum",
  "multipleOf",
  "minLength",
  "maxLength",
  "maxItems",
  "uniqueItems",
  "prefixItems",
  "contains",
  "minContains",
  "maxContains"
];
function dialectForModel(model) {
  return /(^|\/)claude/i.test(model) ? "anthropic" : "openai";
}
function record(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function children(node) {
  const found = [];
  const push = (path, value) => {
    if (typeof value === "boolean" || record(value)) found.push([path, value]);
  };
  if (record(node.properties)) {
    for (const [key, value] of Object.entries(node.properties)) push(["properties", key], value);
  }
  if (Array.isArray(node.items)) {
    node.items.forEach((value, index) => push(["items", String(index)], value));
  } else {
    push(["items"], node.items);
  }
  for (const keyword of ["anyOf", "oneOf", "allOf"]) {
    const branches = node[keyword];
    if (Array.isArray(branches)) {
      branches.forEach((value, index) => push([keyword, String(index)], value));
    }
  }
  for (const keyword of ["$defs", "definitions"]) {
    const definitions = node[keyword];
    if (record(definitions)) {
      for (const [key, value] of Object.entries(definitions)) push([keyword, key], value);
    }
  }
  push(["additionalProperties"], node.additionalProperties);
  if (record(node.patternProperties)) {
    for (const [key, value] of Object.entries(node.patternProperties)) push(["patternProperties", key], value);
  }
  return found;
}
function findAnthropicViolation(schema, depth = 0) {
  if (depth > 40 || typeof schema === "boolean" || !record(schema)) return null;
  if (typeof schema.$ref === "string" && !schema.$ref.startsWith("#")) {
    return "External '$ref' values are not supported";
  }
  for (const keyword of ANTHROPIC_REJECTED) {
    if (Object.hasOwn(schema, keyword)) {
      const type = typeof schema.type === "string" ? schema.type : void 0;
      return type === void 0 ? `Schema type '${keyword}' is not supported` : `For '${type}' type, property '${keyword}' is not supported`;
    }
  }
  if (Object.hasOwn(schema, "minItems") && schema.minItems !== 0 && schema.minItems !== 1) {
    return "For 'array' type, 'minItems' values other than 0 or 1 are not supported";
  }
  for (const [, child] of children(schema)) {
    const message = findAnthropicViolation(child, depth + 1);
    if (message) return message;
  }
  return null;
}
function contextOf(path) {
  return `(${path.map((key) => `'${key}'`).join(", ")})`;
}
function isObjectNode(schema) {
  const type = schema.type;
  return type === "object" || Array.isArray(type) && type.includes("object") || record(schema.properties);
}
function findOpenaiViolation(schema, name, subject, path = [], depth = 0) {
  if (depth > 40 || typeof schema === "boolean" || !record(schema)) return null;
  const at = (detail) => `Invalid schema for ${subject} '${name}': In context=${contextOf(path)}, ${detail}`;
  for (const keyword of OPENAI_REJECTED) {
    if (Object.hasOwn(schema, keyword)) return at(`'${keyword}' is not permitted.`);
  }
  if (isObjectNode(schema)) {
    if (schema.additionalProperties !== false) {
      return at("'additionalProperties' is required to be supplied and to be false.");
    }
    const properties = record(schema.properties) ? schema.properties : {};
    const required = Array.isArray(schema.required) ? schema.required : [];
    const missing = Object.keys(properties).find((key) => !required.includes(key));
    if (missing !== void 0) {
      return at(
        `'required' is required to be supplied and to be an array including every key in properties. Missing '${missing}'.`
      );
    }
  }
  for (const [segment, child] of children(schema)) {
    const message = findOpenaiViolation(child, name, subject, [...path, ...segment], depth + 1);
    if (message) return message;
  }
  return null;
}
function schemaFailure(dialect, schema, name, subject = "response_format") {
  if (dialect === "openai") return findOpenaiViolation(schema, name, subject);
  return findAnthropicViolation(schema);
}
function assertToolsSupported(model, tools, paramOf) {
  const dialect = dialectForModel(model);
  tools.forEach((tool, index) => {
    if (tool.strict !== true || tool.parameters === void 0) return;
    const message = schemaFailure(dialect, tool.parameters, tool.name, "function");
    if (message) {
      throw new AiRequestError(
        message,
        paramOf(index),
        dialect === "openai" ? "invalid_function_parameters" : void 0
      );
    }
  });
}
function assertSchemaSupported(dialect, schema, name, param) {
  const message = schemaFailure(dialect, schema, name);
  if (message) throw new AiRequestError(message, param);
}
function assertOutputSupported(model, output, params) {
  if (dialectForModel(model) === "anthropic") {
    if (output !== void 0 && output.kind !== "json_schema") {
      throw new AiRequestError("Expected a json_schema format with strict set to true.", params.format);
    }
    if (output?.kind === "json_schema" && output.strict !== true) {
      throw new AiRequestError("Expected strict to be true.", params.strict);
    }
    if (output?.kind === "json_schema") {
      assertSchemaSupported("anthropic", output.schema, output.name ?? "response", params.format);
    }
    return;
  }
  if (output?.kind === "json_schema" && output.strict === true) {
    assertSchemaSupported("openai", output.schema, output.name ?? "response", params.format);
  }
}
var MAX_INLINE_BYTES = 32e6;
var ERROR_TYPES = {
  400: "invalid_request_error",
  401: "authentication_error",
  403: "permission_error",
  404: "not_found_error",
  413: "request_too_large",
  429: "rate_limit_error",
  500: "api_error",
  529: "overloaded_error"
};
var FORMAT = "anthropic-messages";
function fail2(message, param) {
  throw new AiRequestError(message, param);
}
function unsupported(feature, param) {
  throw new AiRequestError(`Unsupported Messages feature: ${feature} (${param}).`, param, "unsupported_feature");
}
function isRecord(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function requireString(value, path) {
  if (typeof value !== "string" || value.length === 0) fail2("Expected a non-empty string.", path);
  return value;
}
function optionalString2(value, path) {
  if (value === void 0 || value === null) return void 0;
  if (typeof value !== "string") fail2("Expected a string.", path);
  return value;
}
function requireNumber(value, path) {
  if (typeof value !== "number" || !Number.isFinite(value)) fail2("Expected a number.", path);
  return value;
}
function optionalBoolean(value, path) {
  if (value === void 0 || value === null) return void 0;
  if (typeof value !== "boolean") fail2("Expected a boolean.", path);
  return value;
}
function textOfContent(value, path, nested) {
  if (value === void 0 || value === null) return "";
  if (typeof value === "string") return value;
  if (!Array.isArray(value)) fail2("Expected a string or an array of content blocks.", path);
  const texts = [];
  value.forEach((block, index) => {
    const blockPath = `${path}.${index}`;
    if (!isRecord(block)) fail2("Expected a content block object.", blockPath);
    if (block.type === "image") {
      nested.push(decodeFile(block, blockPath, "image"));
      return;
    }
    if (block.type === "document") {
      for (const part of decodeDocument(block, blockPath)) {
        if (part.type === "text") texts.push(part.text);
        else if (part.type === "file") nested.push(part);
      }
      return;
    }
    if (block.type === "text") {
      texts.push(requireString(block.text, `${blockPath}.text`));
      return;
    }
    if (block.type === "search_result") {
      texts.push(searchResultText(block, blockPath));
      return;
    }
    fail2(`Unsupported content block type "${String(block.type)}" in a tool result.`, `${blockPath}.type`);
  });
  return texts.join("\n");
}
function searchResultText(block, path) {
  requireString(block.source, `${path}.source`);
  const title = requireString(block.title, `${path}.title`);
  const content = block.content;
  if (!Array.isArray(content)) fail2("Expected an array of text blocks.", `${path}.content`);
  const texts = content.map((item, index) => {
    const itemPath = `${path}.content.${index}`;
    if (!isRecord(item) || item.type !== "text") fail2("Expected a text block.", itemPath);
    return requireString(item.text, `${itemPath}.text`);
  });
  return [title, ...texts].join("\n");
}
function decodeFile(block, path, kind) {
  const source = block.source;
  if (!isRecord(source)) fail2("Expected a source object.", `${path}.source`);
  if (source.type === "base64") {
    const mediaType = requireString(source.media_type, `${path}.source.media_type`);
    const allowed = kind === "image" ? IMAGE_TYPES.has(mediaType) : mediaType === "application/pdf";
    if (!allowed) {
      fail2(
        `Expected ${kind === "image" ? "image/jpeg, image/png, image/gif, or image/webp" : "application/pdf"}.`,
        `${path}.source.media_type`
      );
    }
    const data = requireString(source.data, `${path}.source.data`);
    return inlineFilePart(data, mediaType, `${path}.source.data`, MAX_INLINE_BYTES);
  }
  if (source.type === "url") {
    return urlAttachment(redactedUrl(source.url, `${path}.source.url`), kind === "image" ? "image" : "file");
  }
  if (source.type === "file") {
    return {
      type: "file",
      mediaType: kind === "image" ? "image/*" : "application/pdf",
      source: "file_id",
      ref: requireString(source.file_id, `${path}.source.file_id`)
    };
  }
  return fail2(`Unsupported source type "${String(source.type)}".`, `${path}.source.type`);
}
function decodeContentSource(content, path) {
  if (content === void 0 || content === null) return [];
  if (typeof content === "string") return [{ type: "text", text: content }];
  if (!Array.isArray(content)) fail2("Expected a string or an array of text and image blocks.", path);
  return content.flatMap((block, index) => {
    const blockPath = `${path}.${index}`;
    if (!isRecord(block)) fail2("Expected a content block object.", blockPath);
    switch (block.type) {
      case "text":
        return [{ type: "text", text: requireString(block.text, `${blockPath}.text`) }];
      case "image":
        return [decodeFile(block, blockPath, "image")];
      default:
        return fail2(`Unsupported content block type "${String(block.type)}" in a content source.`, `${blockPath}.type`);
    }
  });
}
function decodeDocument(block, path) {
  const source = block.source;
  if (!isRecord(source)) fail2("Expected a source object.", `${path}.source`);
  if (source.type === "text") {
    return [{ type: "text", text: requireString(source.data, `${path}.source.data`) }];
  }
  if (source.type === "content") {
    return decodeContentSource(source.content, `${path}.source.content`);
  }
  return [decodeFile(block, path, "document")];
}
function decodeBlock(block, path) {
  if (!isRecord(block)) fail2("Expected a content block object.", path);
  switch (block.type) {
    case "text":
      return [{ type: "text", text: requireString(block.text, `${path}.text`) }];
    case "image":
      return [decodeFile(block, path, "image")];
    case "document":
      return decodeDocument(block, path);
    case "search_result":
      return [{ type: "text", text: searchResultText(block, path) }];
    case "tool_use":
      return [
        {
          type: "tool_call",
          id: requireString(block.id, `${path}.id`),
          name: requireString(block.name, `${path}.name`),
          arguments: JSON.stringify(block.input ?? {})
        }
      ];
    case "tool_result": {
      const id = requireString(block.tool_use_id, `${path}.tool_use_id`);
      const name = optionalString2(block.name, `${path}.name`);
      const nested = [];
      const output = textOfContent(block.content, `${path}.content`, nested);
      return [
        ...nested,
        {
          type: "tool_result",
          id,
          ...name === void 0 ? {} : { name },
          output,
          ...block.is_error === true ? { isError: true } : {}
        }
      ];
    }
    case "thinking":
    case "redacted_thinking":
      return [{ type: "text", text: typeof block.thinking === "string" ? block.thinking : "" }];
    default:
      return fail2(`Unsupported content block type "${String(block.type)}".`, `${path}.type`);
  }
}
function decodeContent(content, path) {
  if (content === void 0 || content === null) return [];
  if (typeof content === "string") return [{ type: "text", text: content }];
  if (!Array.isArray(content)) fail2("Expected a string or an array of content blocks.", path);
  return content.flatMap((block, index) => decodeBlock(block, `${path}.${index}`));
}
function decodeUserMessage(content, path) {
  if (!Array.isArray(content)) return [{ role: "user", parts: decodeContent(content, path) }];
  const toolParts2 = [];
  const userParts2 = [];
  content.forEach((block, index) => {
    const parts = decodeBlock(block, `${path}.${index}`);
    const target = isRecord(block) && block.type === "tool_result" ? toolParts2 : userParts2;
    for (const part of parts) target.push(part);
  });
  const messages = [];
  if (toolParts2.length > 0) messages.push({ role: "tool", parts: toolParts2 });
  if (userParts2.length > 0 || messages.length === 0) messages.push({ role: "user", parts: userParts2 });
  return messages;
}
function decodeMessage(raw, path) {
  if (!isRecord(raw)) fail2("Expected a message object.", path);
  const role = raw.role;
  if (role === "system") return [{ role, parts: decodeContent(raw.content, `${path}.content`) }];
  if (role !== "user" && role !== "assistant") fail2('Expected "user" or "assistant".', `${path}.role`);
  if (role === "assistant") return [{ role, parts: decodeContent(raw.content, `${path}.content`) }];
  return decodeUserMessage(raw.content, `${path}.content`);
}
function decodeSystem(raw) {
  if (raw === void 0 || raw === null) return [];
  return decodeContent(raw, "system");
}
function isServerTool(type) {
  return /^(web_search|web_fetch|code_execution|tool_search_tool_[a-z0-9]+)_|^mcp_toolset$/.test(type);
}
function decodeTools(raw) {
  if (raw === void 0 || raw === null) return [];
  if (!Array.isArray(raw)) fail2("Expected an array.", "tools");
  return raw.map((tool, index) => {
    const path = `tools.${index}`;
    if (!isRecord(tool)) fail2("Expected a tool object.", path);
    if (tool.type !== void 0 && tool.type !== null) {
      const type = requireString(tool.type, `${path}.type`);
      if (isServerTool(type)) unsupported("hosted tools", `${path}.type`);
    }
    const name = requireString(tool.name, `${path}.name`);
    const description = optionalString2(tool.description, `${path}.description`);
    const parameters = tool.input_schema;
    if (parameters !== void 0 && typeof parameters !== "boolean" && !isRecord(parameters)) {
      fail2("Expected a JSON Schema.", `${path}.input_schema`);
    }
    if (optionalBoolean(tool.strict, `${path}.strict`) === true && parameters !== void 0) {
      assertSchemaSupported("anthropic", parameters, name, `${path}.input_schema`);
    }
    return {
      name,
      ...description === void 0 ? {} : { description },
      ...parameters === void 0 ? {} : { parameters }
    };
  });
}
function decodeToolChoice(raw) {
  if (raw === void 0 || raw === null) return "auto";
  if (!isRecord(raw)) fail2("Expected a tool_choice object.", "tool_choice");
  switch (raw.type) {
    case "auto":
      return "auto";
    case "any":
      return "required";
    case "none":
      return "none";
    case "tool":
      return { name: requireString(raw.name, "tool_choice.name") };
    default:
      return fail2(`Unsupported tool choice type "${String(raw.type)}".`, "tool_choice.type");
  }
}
function decodeOutput(raw) {
  if (raw === void 0 || raw === null) return void 0;
  if (!isRecord(raw)) fail2("Expected an output_config object.", "output_config");
  const format = raw.format;
  if (format === void 0 || format === null) return void 0;
  if (!isRecord(format)) fail2("Expected a format object.", "output_config.format");
  if (format.type === "text") return void 0;
  if (format.type !== "json_schema") {
    fail2(`Unsupported output format "${String(format.type)}".`, "output_config.format.type");
  }
  const schema = format.schema;
  if (typeof schema !== "boolean" && !isRecord(schema)) fail2("Expected a JSON Schema.", "output_config.format.schema");
  assertSchemaSupported("anthropic", schema, "response", "output_config.format.schema");
  return { kind: "json_schema", schema };
}
function decodeStopSequences(raw) {
  if (raw === void 0 || raw === null) return void 0;
  if (!Array.isArray(raw)) fail2("Expected an array of strings.", "stop_sequences");
  return raw.map((value, index) => requireString(value, `stop_sequences.${index}`));
}
function decodeMessages(body, options) {
  const requireMaxTokens = options?.requireMaxTokens !== false;
  if (!isRecord(body)) fail2("Expected a JSON object body.");
  const model = requireString(body.model, "model");
  let maxTokens;
  if (body.max_tokens === void 0 || body.max_tokens === null) {
    if (requireMaxTokens) fail2("Expected a number.", "max_tokens");
  } else {
    maxTokens = requireNumber(body.max_tokens, "max_tokens");
    if (!Number.isInteger(maxTokens) || maxTokens <= 0) fail2("Expected a positive integer.", "max_tokens");
  }
  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    fail2("Expected a non-empty array of messages.", "messages");
  }
  const messages = [];
  const system = decodeSystem(body.system);
  if (system.length > 0) messages.push({ role: "system", parts: system });
  body.messages.forEach((message, index) => {
    for (const decoded of decodeMessage(message, `messages.${index}`)) messages.push(decoded);
  });
  const request = {
    format: FORMAT,
    model,
    messages,
    tools: decodeTools(body.tools),
    toolChoice: decodeToolChoice(body.tool_choice),
    parallelToolCalls: true,
    stream: optionalBoolean(body.stream, "stream") ?? false,
    output: decodeOutput(body.output_config),
    reasoning: body.thinking !== void 0 && body.thinking !== null,
    ...maxTokens === void 0 ? {} : { maxOutputTokens: maxTokens },
    stop: decodeStopSequences(body.stop_sequences),
    store: false,
    references: [],
    warnings: []
  };
  return { request, extras: {} };
}
function decode(body, ctx) {
  void ctx;
  return decodeMessages(body);
}
function stopReason(finish) {
  switch (finish) {
    case "tool_calls":
      return "tool_use";
    case "length":
      return "max_tokens";
    case "refusal":
    case "content_filter":
      return "refusal";
    default:
      return "end_turn";
  }
}
function stopFields(reply) {
  if (reply.finish === "stop" && reply.stopSequence !== void 0) {
    return { stop_reason: "stop_sequence", stop_sequence: reply.stopSequence };
  }
  return { stop_reason: stopReason(reply.finish), stop_sequence: null };
}
function signatureOf(thinking) {
  return createHash2("sha256").update(thinking).digest("base64");
}
function contentBlocks(events) {
  const blocks = [];
  for (const event of events) {
    switch (event.type) {
      case "reasoning":
        blocks.push({ type: "thinking", thinking: event.text, signature: signatureOf(event.text) });
        break;
      case "text":
      case "refusal":
        blocks.push({ type: "text", text: event.text });
        break;
      case "object":
        blocks.push({ type: "text", text: JSON.stringify(event.value) });
        break;
      case "tool_call":
        blocks.push({ type: "tool_use", id: event.id, name: event.name, input: JSON.parse(event.arguments) });
        break;
    }
  }
  return blocks;
}
function usageOf(reply) {
  return { input_tokens: reply.usage.input, output_tokens: reply.usage.output };
}
function encodeJson(reply, decoded, ctx) {
  return {
    id: ctx.makeId("msg"),
    type: "message",
    role: "assistant",
    model: decoded.request.model,
    content: contentBlocks(reply.events),
    ...stopFields(reply),
    usage: usageOf(reply)
  };
}
function streamFrames(reply, decoded, ctx) {
  const frames = [];
  const model = decoded.request.model;
  frames.push({
    event: "message_start",
    data: {
      type: "message_start",
      message: {
        id: ctx.makeId("msg"),
        type: "message",
        role: "assistant",
        model,
        content: [],
        stop_reason: null,
        stop_sequence: null,
        usage: { input_tokens: reply.usage.input, output_tokens: 0 }
      }
    }
  });
  let index = 0;
  const emit = (block, deltas) => {
    frames.push({ event: "content_block_start", data: { type: "content_block_start", index, content_block: block } });
    for (const { delta, content } of deltas) {
      frames.push({
        event: "content_block_delta",
        data: { type: "content_block_delta", index, delta },
        ...content === void 0 ? {} : { content }
      });
    }
    frames.push({ event: "content_block_stop", data: { type: "content_block_stop", index } });
    index += 1;
  };
  const textDeltas = (pieces) => pieces.map((piece) => ({ delta: { type: "text_delta", text: piece }, content: piece }));
  for (const event of reply.events) {
    switch (event.type) {
      case "reasoning":
        emit({ type: "thinking", thinking: "", signature: "" }, [
          ...payloadChunks(event.text).map((piece) => ({ delta: { type: "thinking_delta", thinking: piece } })),
          { delta: { type: "signature_delta", signature: signatureOf(event.text) } }
        ]);
        break;
      case "text":
      case "refusal":
        emit({ type: "text", text: "" }, textDeltas(payloadChunks(event.text)));
        break;
      case "object":
        emit({ type: "text", text: "" }, textDeltas(jsonChunks(JSON.stringify(event.value))));
        break;
      case "tool_call":
        emit(
          { type: "tool_use", id: event.id, name: event.name, input: {} },
          jsonChunks(event.arguments).map((piece) => ({
            delta: { type: "input_json_delta", partial_json: piece },
            content: piece
          }))
        );
        break;
    }
  }
  frames.push({
    event: "message_delta",
    data: {
      type: "message_delta",
      delta: stopFields(reply),
      usage: { output_tokens: reply.usage.output }
    }
  });
  frames.push({ event: "message_stop", data: { type: "message_stop" } });
  return frames;
}
function errorBody(failure, requestId) {
  const named = failure.param === void 0 || failure.message.includes(failure.param);
  return {
    type: "error",
    error: {
      type: failure.type ?? ERROR_TYPES[failure.status] ?? "api_error",
      message: named ? failure.message : `${failure.param}: ${failure.message}`
    },
    request_id: requestId
  };
}
var messagesCodec = {
  format: FORMAT,
  decode,
  encodeJson,
  streamFrames,
  errorBody
};
function currentTurn(request) {
  const { messages, tools, toolChoice } = request;
  const roles = messages.map((message) => message.role);
  const user = messages[roles.lastIndexOf("user")];
  const continuation = messages.slice(roles.lastIndexOf("assistant") + 1);
  const attached = [...user ? [user] : [], ...continuation.filter((message) => message.role === "tool")];
  const pendingResult = messages.at(-1)?.parts.filter(isToolResult).at(-1);
  const toolResults = continuation.flatMap((message) => message.parts.filter(isToolResult));
  const forcedTool = typeof toolChoice === "object" ? tools.find((tool) => tool.name === toolChoice.name) : toolChoice === "required" ? tools[0] : void 0;
  if (!forcedTool && toolChoice !== "auto" && toolChoice !== "none") {
    throw new AiRequestError("Forced tool choice requires a declared tool.", "tool_choice");
  }
  return {
    text: (user?.parts ?? []).filter(isText).map((part) => part.text).join(""),
    files: attached.flatMap((message) => message.parts.filter(isFile)),
    toolResults,
    ...pendingResult ? { pendingResult } : {},
    ...forcedTool ? { forcedTool } : {}
  };
}
function turnResult(turn) {
  const last = turn.pendingResult ?? turn.toolResults.at(-1);
  return last ? toolOutcome(last) : void 0;
}
var RESULT_SCAN_LIMIT = 8192;
var SEPARATORS = /* @__PURE__ */ new Set(['"', "'", ":", "=", " ", "	", "\n", "\r", "\f", "\v"]);
var SEPARATOR_LIMIT = 8;
var EXIT_KEYS = [
  "exited with code",
  "exited with status",
  "exit with code",
  "exit with status",
  "exit status",
  "exit code",
  "exit_status",
  "exit-status",
  "exit_code",
  "exitcode"
];
var BLOCKED = /\b(?:permission|approval|access)\b[^.]{0,48}\b(?:denied|refused|rejected|required|not granted)\b|\bdenied\b[^.]{0,32}\bpermission\b|\bnot (?:allowed|permitted)\b|\boperation not permitted\b|\bblocked by\b|\bauto-?denied\b|\b(?:user|policy|hook)\b[^.]{0,24}\b(?:denied|rejected|refused)\b|\brefus(?:ed|al)\b[^.]{0,24}\b(?:by the user|by policy)\b/i;
function toolOutcome(result) {
  const output = (result.output ?? "").trim();
  const slices = scannedSlices(output);
  for (const slice of slices) {
    const exit = readExitStatus(slice);
    if (exit !== void 0) return { status: exit === 0 ? "pass" : "fail", exit, output };
  }
  if (result.isError === true) {
    return { status: slices.some((slice) => BLOCKED.test(slice)) ? "blocked" : "error", output };
  }
  return { status: "pass", output };
}
function scannedSlices(output) {
  if (output.length <= RESULT_SCAN_LIMIT) return [output];
  return [output.slice(0, RESULT_SCAN_LIMIT), output.slice(-RESULT_SCAN_LIMIT)];
}
function readExitStatus(text2) {
  const lower = text2.toLowerCase().replace(/\s+/g, " ");
  for (let index = 0; index < lower.length; index += 1) {
    if (index > 0 && isWordCharacter(lower.charCodeAt(index - 1))) continue;
    for (const key of EXIT_KEYS) {
      if (!lower.startsWith(key, index)) continue;
      const value = readIntegerAfter(lower, index + key.length);
      if (value !== void 0) return value;
    }
  }
  return void 0;
}
function readIntegerAfter(text2, start) {
  let index = start;
  let separators = 0;
  while (index < text2.length && separators < SEPARATOR_LIMIT && SEPARATORS.has(text2[index])) {
    index += 1;
    separators += 1;
  }
  const begin = index;
  while (index < text2.length && isDigit(text2.charCodeAt(index)) && index - begin < 9) index += 1;
  if (index === begin) return void 0;
  return Number(text2.slice(begin, index));
}
function isDigit(code) {
  return code >= 48 && code <= 57;
}
function isWordCharacter(code) {
  return isDigit(code) || code >= 97 && code <= 122 || code >= 65 && code <= 90 || code === 95;
}
function isText(part) {
  return part.type === "text";
}
function isFile(part) {
  return part.type === "file";
}
function isToolResult(part) {
  return part.type === "tool_result";
}
var keywords = /* @__PURE__ */ new Set([
  "$schema",
  "$id",
  "$defs",
  "definitions",
  "$ref",
  "title",
  "description",
  "default",
  "examples",
  "type",
  "properties",
  "required",
  "additionalProperties",
  "enum",
  "const",
  "items",
  "minimum",
  "maximum",
  "exclusiveMinimum",
  "exclusiveMaximum",
  "multipleOf",
  "minLength",
  "maxLength",
  "minItems",
  "maxItems",
  "nullable",
  "propertyOrdering",
  "anyOf",
  "oneOf",
  "format",
  "pattern"
]);
var types = /* @__PURE__ */ new Set(["object", "array", "string", "number", "integer", "boolean", "null"]);
var PATTERN_TIMEOUT_MS = 250;
var PATTERN_BUDGET_MS = 2e3;
var PATTERN_CHECK_COST = 4;
var patternSandbox = createContext({ pattern: "", value: "" });
var patternTest = new Script(
  "(() => { let regex; try { regex = new RegExp(pattern, 'u'); } catch { try { regex = new RegExp(pattern); } catch { return null; } } return regex.test(value); })()"
);
var formatSamples = {
  email: "user@example.com",
  uuid: "00000000-0000-4000-8000-000000000000",
  uri: "https://example.com/",
  hostname: "example.com",
  ipv4: "192.0.2.1",
  ipv6: "2001:db8::1",
  date: "2026-01-01",
  time: "00:00:00Z",
  "date-time": "2026-01-01T00:00:00Z",
  duration: "PT1S"
};
function fail3(path, reason) {
  throw new AiRequestError(`Cannot generate a default for ${path}: ${reason}. Add an explicit reply rule.`, path);
}
function record2(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function equal(left, right) {
  if (left === right) return true;
  if (Array.isArray(left) || Array.isArray(right)) {
    return Array.isArray(left) && Array.isArray(right) && left.length === right.length && left.every((item, index) => equal(item, right[index]));
  }
  if (record2(left) && record2(right)) {
    const keys = Object.keys(left);
    return keys.length === Object.keys(right).length && keys.every((key) => Object.hasOwn(right, key) && equal(left[key], right[key]));
  }
  return false;
}
function adjacentNumber(value, direction) {
  if (value === 0) return direction * Number.MIN_VALUE;
  const view = new DataView(new ArrayBuffer(8));
  view.setFloat64(0, value);
  view.setBigUint64(0, view.getBigUint64(0) + (value > 0 === direction > 0 ? 1n : -1n));
  return view.getFloat64(0);
}
function sampleSchema(schema, seed, path = "schema") {
  function asSchema(value2, at) {
    if (typeof value2 !== "boolean" && !record2(value2)) fail3(at, "expected a schema");
    return value2;
  }
  let remaining = 4096;
  let aborted;
  let patternMillis = 0;
  let characters = 262144;
  const seedLimit = 64;
  const seedText = Array.from(String(seed) || "sample").slice(0, seedLimit);
  function spend(at) {
    if (--remaining < 0) fail3(at, "generation exceeds the bounded schema size or recursion depth");
  }
  function resolve(ref, at) {
    if (typeof ref !== "string" || ref !== "#" && !ref.startsWith("#/")) {
      fail3(at, "only local references are supported");
    }
    let target = schema;
    for (const segment of ref === "#" ? [] : ref.slice(2).split("/")) {
      const key = segment.replace(/~1/g, "/").replace(/~0/g, "~");
      spend(at);
      if (Array.isArray(target)) {
        if (!/^(0|[1-9]\d*)$/.test(key) || Number(key) >= target.length) {
          fail3(at, `unresolved reference ${ref}`);
        }
        target = target[Number(key)];
      } else if (record2(target) && Object.hasOwn(target, key)) {
        target = target[key];
      } else {
        fail3(at, `unresolved reference ${ref}`);
      }
    }
    return asSchema(target, at);
  }
  function validate(node, at, depth = 0) {
    if (depth > 32) fail3(at, "schema nesting exceeds 32 levels");
    if (typeof node === "boolean") return;
    for (const key of Object.keys(node)) {
      if (!keywords.has(key)) fail3(`${at}.${key}`, "unsupported schema keyword");
    }
    if (node.$ref !== void 0) resolve(node.$ref, `${at}.$ref`);
    if (node.type !== void 0) {
      const list = Array.isArray(node.type) ? node.type : [node.type];
      if (!list.length || list.some((type) => typeof type !== "string" || !types.has(type))) {
        fail3(`${at}.type`, "unsupported type");
      }
    }
    for (const key of ["properties", "$defs", "definitions"]) {
      if (node[key] === void 0) continue;
      if (!record2(node[key])) fail3(`${at}.${key}`, "expected an object");
      for (const [name, child] of Object.entries(node[key])) {
        validate(asSchema(child, `${at}.${key}.${name}`), `${at}.${key}.${name}`, depth + 1);
      }
    }
    if (node.required !== void 0 && (!Array.isArray(node.required) || node.required.some((key) => typeof key !== "string"))) {
      fail3(`${at}.required`, "expected property names");
    }
    if (node.enum !== void 0) {
      if (!Array.isArray(node.enum) || !node.enum.length) fail3(`${at}.enum`, "expected a nonempty array");
      node.enum.forEach((item, index) => checkValue(item, `${at}.enum[${index}]`));
    }
    if (Object.hasOwn(node, "const")) checkValue(node.const, `${at}.const`);
    if (node.pattern !== void 0) patternMatches(node.pattern, "", at);
    if (node.nullable !== void 0 && typeof node.nullable !== "boolean") fail3(`${at}.nullable`, "expected a boolean");
    if (node.items !== void 0) validate(asSchema(node.items, `${at}.items`), `${at}.items`, depth + 1);
    if (node.additionalProperties !== void 0) {
      validate(
        asSchema(node.additionalProperties, `${at}.additionalProperties`),
        `${at}.additionalProperties`,
        depth + 1
      );
    }
    if (node.anyOf !== void 0) {
      if (!Array.isArray(node.anyOf) || !node.anyOf.length) fail3(`${at}.anyOf`, "expected a nonempty array");
      node.anyOf.forEach(
        (branch, index) => validate(asSchema(branch, `${at}.anyOf[${index}]`), `${at}.anyOf[${index}]`, depth + 1)
      );
    }
    if (node.oneOf !== void 0) {
      if (!Array.isArray(node.oneOf) || !node.oneOf.length) fail3(`${at}.oneOf`, "expected a nonempty array");
      node.oneOf.forEach(
        (branch, index) => validate(asSchema(branch, `${at}.oneOf[${index}]`), `${at}.oneOf[${index}]`, depth + 1)
      );
    }
    for (const key of [
      "minimum",
      "maximum",
      "exclusiveMinimum",
      "exclusiveMaximum",
      "multipleOf",
      "minLength",
      "maxLength",
      "minItems",
      "maxItems"
    ]) {
      const bound = node[key];
      if (bound === void 0) continue;
      if (typeof bound !== "number" || !Number.isFinite(bound)) fail3(`${at}.${key}`, "expected a finite number");
      if ((key.endsWith("Length") || key.endsWith("Items")) && (!Number.isSafeInteger(bound) || bound < 0)) {
        fail3(`${at}.${key}`, "expected a nonnegative integer");
      }
      if (key === "multipleOf" && bound <= 0) fail3(`${at}.${key}`, "expected a positive number");
    }
  }
  function checkValue(value2, at, depth = 0) {
    if (depth > 32) fail3(at, "value nesting exceeds 32 levels");
    if (Array.isArray(value2)) {
      for (const item of value2) checkValue(item, at, depth + 1);
    } else if (record2(value2)) {
      for (const item of Object.values(value2)) checkValue(item, at, depth + 1);
    }
  }
  function patternMatches(pattern, value2, at) {
    if (typeof pattern !== "string") fail3(`${at}.pattern`, "expected a regular expression");
    remaining -= PATTERN_CHECK_COST - 1;
    spend(`${at}.pattern`);
    let result;
    let timedOut = false;
    const started = performance.now();
    try {
      Object.assign(patternSandbox, { pattern, value: value2 });
      result = patternTest.runInContext(patternSandbox, { timeout: PATTERN_TIMEOUT_MS });
    } catch {
      timedOut = true;
    }
    patternMillis += performance.now() - started;
    if (timedOut || patternMillis > PATTERN_BUDGET_MS) {
      aborted = new AiRequestError(
        `Cannot generate a default for ${at}.pattern: the regular expression exceeds the time limit. Add an explicit reply rule.`,
        `${at}.pattern`
      );
      throw aborted;
    }
    if (result === null) fail3(`${at}.pattern`, "not a valid regular expression");
    return result === true;
  }
  function matches2(value2, node, depth = 0, at = path) {
    spend(path);
    if (depth > 32) return false;
    if (typeof node === "boolean") return node;
    if (node.$ref !== void 0 && !matches2(value2, resolve(node.$ref, path), depth + 1, at)) return false;
    if (node.anyOf !== void 0 && !node.anyOf.some(
      (branch, index) => matches2(value2, branch, depth + 1, `${at}.anyOf[${index}]`)
    ))
      return false;
    if (Array.isArray(node.oneOf)) {
      let matched = 0;
      for (const [index, branch] of node.oneOf.entries()) {
        if (matches2(value2, branch, depth + 1, `${at}.oneOf[${index}]`)) matched += 1;
        if (matched > 1) return false;
      }
      if (matched !== 1) return false;
    }
    if (Object.hasOwn(node, "const") && !equal(value2, node.const)) return false;
    if (Array.isArray(node.enum) && !node.enum.some((item) => equal(item, value2))) return false;
    const valueType = value2 === null ? "null" : Array.isArray(value2) ? "array" : typeof value2;
    if (node.type !== void 0 && !(node.nullable === true && value2 === null)) {
      const list = Array.isArray(node.type) ? node.type : [node.type];
      if (!list.some(
        (type) => type === valueType || type === "integer" && typeof value2 === "number" && Number.isInteger(value2)
      ))
        return false;
    }
    if (typeof value2 === "number") {
      if (typeof node.minimum === "number" && value2 < node.minimum) return false;
      if (typeof node.maximum === "number" && value2 > node.maximum) return false;
      if (typeof node.exclusiveMinimum === "number" && value2 <= node.exclusiveMinimum) return false;
      if (typeof node.exclusiveMaximum === "number" && value2 >= node.exclusiveMaximum) return false;
      if (typeof node.multipleOf === "number" && Math.abs(value2 / node.multipleOf - Math.round(value2 / node.multipleOf)) > 1e-8)
        return false;
    }
    if (typeof value2 === "string" && node.pattern !== void 0 && !patternMatches(node.pattern, value2, at)) {
      return false;
    }
    if (typeof value2 === "string" || Array.isArray(value2)) {
      const length = typeof value2 === "string" ? Array.from(value2).length : value2.length;
      const min = node[typeof value2 === "string" ? "minLength" : "minItems"];
      const max = node[typeof value2 === "string" ? "maxLength" : "maxItems"];
      if (typeof min === "number" && length < min) return false;
      if (typeof max === "number" && length > max) return false;
      if (Array.isArray(value2) && node.items !== void 0 && !value2.every((item) => matches2(item, node.items, depth + 1, `${at}.items`)))
        return false;
    }
    if (record2(value2)) {
      if (Array.isArray(node.required) && node.required.some((key) => !Object.hasOwn(value2, key)))
        return false;
      const properties = record2(node.properties) ? node.properties : {};
      for (const [key, item] of Object.entries(value2)) {
        const child = Object.hasOwn(properties, key) ? properties[key] : node.additionalProperties;
        if (child !== void 0 && !matches2(item, child, depth + 1, `${at}.properties.${key}`))
          return false;
      }
    }
    return true;
  }
  function siblings(node, keyword) {
    return Object.fromEntries(Object.entries(node).filter(([key]) => key !== keyword));
  }
  function mergeSchema(branch, rest) {
    if (typeof branch === "boolean") return branch === false ? false : rest;
    const merged = { ...rest, ...branch };
    for (const key of ["maximum", "exclusiveMaximum", "maxLength", "maxItems"]) {
      if (typeof rest[key] === "number" && typeof branch[key] === "number")
        merged[key] = Math.min(rest[key], branch[key]);
    }
    for (const key of ["minimum", "exclusiveMinimum", "minLength", "minItems"]) {
      if (typeof rest[key] === "number" && typeof branch[key] === "number")
        merged[key] = Math.max(rest[key], branch[key]);
    }
    if (rest.type !== void 0 && branch.type !== void 0) {
      const left = Array.isArray(rest.type) ? rest.type : [rest.type];
      const right = Array.isArray(branch.type) ? branch.type : [branch.type];
      const types2 = /* @__PURE__ */ new Set();
      for (const a of left) {
        for (const b of right) {
          if (a === b) types2.add(a);
          else if (a === "integer" && b === "number" || a === "number" && b === "integer") types2.add("integer");
        }
      }
      if (!types2.size) return false;
      merged.type = types2.size === 1 ? [...types2][0] : [...types2];
    }
    if (merged.nullable === true) {
      const typedStrict = (side) => side.type !== void 0 && side.nullable !== true;
      if (typedStrict(rest) || typedStrict(branch)) delete merged.nullable;
    }
    if (typeof rest.multipleOf === "number" && typeof branch.multipleOf === "number") {
      const [small, large] = [rest.multipleOf, branch.multipleOf].sort((a, b) => a - b);
      if (Number.isInteger(small) && Number.isInteger(large)) {
        let [divisor, rem] = [large, small];
        while (rem) [divisor, rem] = [rem, divisor % rem];
        merged.multipleOf = small / divisor * large;
      } else if (Math.abs(large / small - Math.round(large / small)) <= 1e-8) {
        merged.multipleOf = large;
      }
    }
    if (typeof rest.format === "string" && typeof branch.format === "string" && rest.format !== branch.format && Object.hasOwn(formatSamples, rest.format) && Object.hasOwn(formatSamples, branch.format))
      return false;
    if (Object.hasOwn(rest, "const") && Object.hasOwn(branch, "const") && !equal(rest.const, branch.const))
      return false;
    if (Array.isArray(rest.enum) && Array.isArray(branch.enum)) {
      merged.enum = branch.enum.filter((item) => rest.enum.some((other) => equal(item, other)));
    }
    if (Array.isArray(rest.required) && Array.isArray(branch.required)) {
      merged.required = [.../* @__PURE__ */ new Set([...rest.required, ...branch.required])];
    }
    if (record2(rest.properties) && record2(branch.properties)) {
      const properties = { ...rest.properties, ...branch.properties };
      for (const key of Object.keys(branch.properties)) {
        const other = rest.properties[key];
        if (Object.hasOwn(rest.properties, key) && record2(other)) {
          properties[key] = mergeSchema(branch.properties[key], other);
        }
      }
      merged.properties = properties;
    }
    for (const key of ["items", "additionalProperties"]) {
      if (record2(rest[key]) && record2(branch[key])) {
        merged[key] = mergeSchema(branch[key], rest[key]);
      }
    }
    return merged;
  }
  function flatten2(branch, rest, at) {
    const merged = mergeSchema(branch, rest);
    if (!record2(merged) || merged.$ref === void 0) return merged;
    return mergeSchema(resolve(merged.$ref, `${at}.$ref`), siblings(merged, "$ref"));
  }
  function exclusiveVariants(own, others) {
    const variants = [];
    const required = Array.isArray(own.required) ? own.required : [];
    for (const key of record2(own.properties) ? Object.keys(own.properties) : []) {
      if (!required.includes(key)) variants.push({ required: [...required, key] });
    }
    for (const item of Array.isArray(own.enum) ? own.enum : []) variants.push({ const: item });
    for (const other of others) {
      if (!record2(other)) continue;
      for (const [min, max] of [
        ["minLength", "maxLength"],
        ["minItems", "maxItems"]
      ]) {
        if (typeof other[min] === "number" && other[min] > 0) variants.push({ [max]: other[min] - 1 });
        if (typeof other[max] === "number") variants.push({ [min]: other[max] + 1 });
      }
      if (typeof other.minimum === "number") variants.push({ exclusiveMaximum: other.minimum });
      if (typeof other.exclusiveMinimum === "number") variants.push({ maximum: other.exclusiveMinimum });
      if (typeof other.maximum === "number") variants.push({ exclusiveMinimum: other.maximum });
      if (typeof other.exclusiveMaximum === "number") variants.push({ minimum: other.exclusiveMaximum });
    }
    return variants.slice(0, 16).map((variant) => mergeSchema(variant, own));
  }
  function sampleAlternative(node, keyword, at, depth) {
    const rest = siblings(node, keyword);
    const branches = node[keyword];
    let sampled = false;
    let firstError;
    const attempt = (schema2, where) => {
      const before = characters;
      try {
        const value2 = sample(schema2, where, depth + 1);
        sampled = true;
        if (matches2(value2, node)) return value2;
        if (keyword === "oneOf" && typeof value2 === "number" && matches2(value2 + 0.5, node)) return value2 + 0.5;
      } catch (error) {
        if (!(error instanceof AiRequestError) || error === aborted) throw error;
        firstError ??= error;
        characters = before;
      }
      return void 0;
    };
    for (const [index, branch] of branches.entries()) {
      const where = `${at}.${keyword}[${index}]`;
      const found = attempt(mergeSchema(branch, rest), where);
      if (found !== void 0) return found;
      if (keyword !== "oneOf" || !sampled) continue;
      let own;
      let others;
      try {
        own = flatten2(branch, rest, where);
        others = branches.flatMap((other, at2) => at2 === index ? [] : [flatten2(other, rest, where)]);
      } catch (error) {
        if (!(error instanceof AiRequestError) || error === aborted) throw error;
        continue;
      }
      if (!record2(own)) continue;
      for (const variant of exclusiveVariants(own, others)) {
        const hit = attempt(variant, where);
        if (hit !== void 0) return hit;
      }
    }
    if (!sampled && firstError) throw firstError;
    if (keyword === "oneOf") fail3(at, "no oneOf branch produces a value that matches exactly one branch");
    fail3(at, "no anyOf branch produces a value that satisfies the schema");
  }
  function sample(node, at, depth = 0) {
    if (depth > 32) fail3(at, "generation exceeds the bounded schema size or recursion depth");
    spend(at);
    if (node === false) fail3(at, "schema permits no value");
    if (node === true) return null;
    if (Object.hasOwn(node, "const")) {
      if (!matches2(node.const, node, 0, at)) fail3(at, "const does not satisfy the schema");
      characters -= JSON.stringify(node.const).length;
      if (characters < 0) fail3(at, "sample exceeds the bounded output size");
      return structuredClone(node.const);
    }
    if (Array.isArray(node.enum)) {
      const candidate = node.enum.find((value3) => matches2(value3, node, 0, at));
      if (candidate === void 0) fail3(at, "no enum value satisfies the schema");
      characters -= JSON.stringify(candidate).length;
      if (characters < 0) fail3(at, "sample exceeds the bounded output size");
      return structuredClone(candidate);
    }
    if ((node.nullable === true || depth > 8) && matches2(null, node)) return null;
    let value2;
    if (node.$ref !== void 0) {
      const resolved = resolve(node.$ref, `${at}.$ref`);
      value2 = sample(mergeSchema(resolved, siblings(node, "$ref")), `${at}.$ref`, depth + 1);
    } else if (Array.isArray(node.anyOf)) {
      value2 = sampleAlternative(node, "anyOf", at, depth);
    } else if (Array.isArray(node.oneOf)) {
      value2 = sampleAlternative(node, "oneOf", at, depth);
    } else {
      const type = Array.isArray(node.type) ? node.type[0] : node.type ?? (node.properties || node.required ? "object" : node.items ? "array" : "null");
      switch (type) {
        case "object": {
          const properties = record2(node.properties) ? node.properties : {};
          const required = new Set(node.required ?? []);
          const entries = [];
          for (const key of required) {
            const child = Object.hasOwn(properties, key) ? properties[key] : node.additionalProperties ?? true;
            entries.push([key, sample(child, `${at}.properties.${key}`, depth + 1)]);
          }
          value2 = Object.fromEntries(entries);
          break;
        }
        case "array": {
          const count2 = typeof node.minItems === "number" ? node.minItems : 0;
          if (count2 > remaining) fail3(`${at}.minItems`, "array exceeds the bounded output size");
          value2 = Array.from(
            { length: count2 },
            (_, index) => sample(node.items ?? true, `${at}.items[${index}]`, depth + 1)
          );
          break;
        }
        case "string": {
          const known = typeof node.format === "string" ? formatSamples[node.format] : void 0;
          if (known !== void 0) {
            characters -= known.length;
            if (characters < 0) fail3(at, "sample exceeds the bounded output size");
            value2 = known;
            break;
          }
          if (node.pattern !== void 0) {
            fail3(at, "the sampler cannot generate a string for a pattern");
          }
          const min = typeof node.minLength === "number" ? node.minLength : 0;
          const max = typeof node.maxLength === "number" ? node.maxLength : 65536;
          const length = Math.max(min, Math.min(seedText.length, max));
          characters -= length;
          if (length > 65536 || characters < 0) fail3(at, "string exceeds the bounded output size");
          value2 = Array.from({ length }, (_, index) => seedText[index % seedText.length]).join("");
          break;
        }
        case "integer":
        case "number": {
          let step = typeof node.multipleOf === "number" ? node.multipleOf : type === "integer" ? 1 : void 0;
          if (type === "integer" && step !== void 0 && !Number.isInteger(step)) {
            const [coefficient, exponent = "0"] = step.toString().split("e");
            const decimals = coefficient.split(".")[1]?.length ?? 0;
            const scale = 10 ** Math.max(0, decimals - Number(exponent));
            let numerator = Math.round(step * scale);
            let denominator = scale;
            while (denominator) [numerator, denominator] = [denominator, numerator % denominator];
            step = Math.round(step * scale) / numerator;
          }
          const low = Math.max(
            typeof node.minimum === "number" ? node.minimum : -Infinity,
            typeof node.exclusiveMinimum === "number" ? node.exclusiveMinimum : -Infinity
          );
          const high = Math.min(
            typeof node.maximum === "number" ? node.maximum : Infinity,
            typeof node.exclusiveMaximum === "number" ? node.exclusiveMaximum : Infinity
          );
          let number = Number.isFinite(low) ? low : Math.min(0, high);
          if (step !== void 0) {
            const [coefficient, exponent = "0"] = step.toString().split("e");
            const decimals = coefficient.split(".")[1]?.length ?? 0;
            const digits = Number(coefficient.replace(".", ""));
            const multiply = (count3) => {
              const [product, shift = "0"] = (count3 * digits).toString().split("e");
              return Number(`${product}e${Number(shift) + Number(exponent) - decimals}`);
            };
            let count2 = Math.round(number / step);
            if (Number.isFinite(low) && multiply(count2) < low) count2++;
            if (!Number.isFinite(low) && multiply(count2) > high) count2--;
            if (multiply(count2) === node.exclusiveMinimum) count2++;
            if (multiply(count2) === node.exclusiveMaximum && !Number.isFinite(low)) count2--;
            number = multiply(count2);
          } else {
            if (number === node.exclusiveMinimum) number = adjacentNumber(number, 1);
            if (number === node.exclusiveMaximum) number = adjacentNumber(number, -1);
          }
          if (!Number.isFinite(number)) fail3(at, "numeric bounds permit no finite sample");
          value2 = number;
          break;
        }
        case "boolean":
          value2 = false;
          break;
        case "null":
          value2 = null;
          break;
        default:
          fail3(`${at}.type`, "unsupported type");
      }
    }
    if (!matches2(value2, node, 0, at)) fail3(at, "constraints do not permit the generated sample");
    return value2;
  }
  validate(schema, path);
  const value = sample(schema, path);
  if (JSON.stringify(value).length > 262144) fail3(path, "sample exceeds the bounded output size");
  return value;
}
function eventText(event) {
  if (event.type === "object") return JSON.stringify(event.value);
  if (event.type === "tool_call") return event.name + event.arguments;
  return event.text;
}
function eventTokens(event) {
  return Math.ceil(eventText(event).length / 4);
}
function estimateUsage(request, events) {
  const input = JSON.stringify({ messages: request.messages, tools: request.tools, output: request.output }).length;
  let output = 0;
  let reasoning = 0;
  for (const event of events) {
    const tokens = eventTokens(event);
    output += tokens;
    if (event.type === "reasoning") reasoning += tokens;
  }
  return { input: Math.ceil(input / 4), output, reasoning };
}
function toolCallName(request, id) {
  for (const message of request.messages) {
    for (const part of message.parts) {
      if (part.type === "tool_call" && part.id === id) return part.name;
    }
  }
  return void 0;
}
function toolArgumentSchema(tool) {
  const at = `tools.${tool.name}.parameters`;
  const parameters = tool.parameters ?? true;
  if (parameters === false) fail3(at, "schema permits no object");
  if (parameters === true) return { type: "object" };
  const rest = { ...parameters };
  delete rest.nullable;
  const list = rest.type === void 0 ? ["object"] : Array.isArray(rest.type) ? rest.type : [rest.type];
  if (!list.includes("object")) fail3(`${at}.type`, "tool arguments must be a JSON object");
  return { ...rest, type: "object" };
}
function toolCallPrefix(request) {
  return request.format === "anthropic-messages" ? "toolu" : "call";
}
function defaultEvents(request, makeId) {
  const turn = currentTurn(request);
  let kind;
  let event;
  if (turn.forcedTool) {
    const tool = turn.forcedTool;
    const args = sampleSchema(toolArgumentSchema(tool), turn.text, `tools.${tool.name}.parameters`);
    kind = "forced_tool";
    event = {
      type: "tool_call",
      id: makeId(toolCallPrefix(request)),
      name: tool.name,
      arguments: JSON.stringify(args)
    };
  } else if (request.output) {
    kind = request.output.kind;
    event = {
      type: "object",
      value: request.output.kind === "json_object" ? {} : sampleSchema(request.output.schema, turn.text)
    };
  } else if (turn.pendingResult) {
    const result = turn.pendingResult;
    kind = "tool_result";
    event = {
      type: "text",
      text: `Received the result of ${result.name ?? toolCallName(request, result.id) ?? result.id}.`
    };
  } else if (!turn.text && turn.files.length > 0) {
    const names = turn.files.map((file) => file.name ?? file.mediaType).join(", ");
    kind = "attachments";
    event = { type: "text", text: `Received ${turn.files.length} files (${names}).` };
  } else {
    kind = "echo";
    event = { type: "text", text: turn.text };
  }
  return { kind, events: [event] };
}
function strictMissFailure(request, exhaustedRuleIds, ruleIds, sample = { type: "text", text: "Replace with your expected reply." }) {
  let id = "matching-reply";
  for (let suffix = 2; ruleIds.includes(id); suffix++) id = `matching-reply-${suffix}`;
  const task = request.task !== void 0 && request.task !== "text" ? request.task : void 0;
  const match = { ...task ? { task } : {}, model: request.model, format: request.format };
  const rule = { id, match, reply: [sample] };
  const yaml = [
    "ai:",
    "  rules:",
    `    - id: ${rule.id}`,
    "      match:",
    ...task ? [`        task: ${task}`] : [],
    `        model: ${JSON.stringify(request.model)}`,
    `        format: ${request.format}`,
    "      reply:",
    ...Object.entries(sample).map(
      ([key, value], index) => `${index === 0 ? "        - " : "          "}${key}: ${key === "type" ? value : JSON.stringify(value)}`
    )
  ].join("\n");
  return {
    status: 400,
    type: "invalid_request_error",
    message: [
      task ? `No AI rule matched the ${task} request for model ${JSON.stringify(request.model)}.` : `No AI rule matched model ${JSON.stringify(request.model)} with tools ${JSON.stringify(request.tools.map((tool) => tool.name))}.`,
      ...exhaustedRuleIds.length ? [`Exhausted matching rules: ${exhaustedRuleIds.map((id2) => JSON.stringify(id2)).join(", ")}.`] : [],
      `Add a matching rule to your seed configuration:
${yaml}`,
      `Or PUT /_ai/rules with this JSON body. It replaces the whole configuration, so add the rules and settings you want to keep:
${JSON.stringify({ strict: true, rules: [rule] }, null, 2)}`
    ].join("\n\n")
  };
}
var TITLE_PATTERNS = [
  /\b(?:generate|create|write|suggest|produce|pick|invent|come up with)\b[^.]{0,60}\b(?:title|name|heading)\b/i,
  /\b(?:title|name)\b[^.]{0,40}\b(?:conversation|session|chat|thread)\b/i,
  /\b(?:conversation|session|chat|thread)\b[^.]{0,32}\b(?:title|name)\b/i,
  /\bsummarize\b[^.]{0,60}\b(?:title|heading)\b/i
];
var PERMISSION_PATTERNS = [
  /\b(?:is|was|should|would|does)\b[^.]{0,48}\b(?:allowed|permitted|approved|acceptable|safe to run)\b/i,
  /\bjudge whether\b[\s\S]{0,200}\b(?:allow|deny|permit|approve|reject)\b/i,
  /\bpermission (?:request|decision|classifier|prompt|check)\b/i,
  /\bauto[- ]?(?:mode|approval)\b[^.]{0,40}\bclassifier\b/i,
  /\b(?:allow|deny|approve|reject)\b[^.]{0,40}\b(?:tool call|tool use|command|action)\b/i
];
var ROLE_PREFIX = /^\s*(?:user|assistant|system|human|agent)\s*:\s*/i;
var MARKUP_LINE = /^\s*[<{[]/;
var TITLE_LIMIT = 60;
function harnessReply(request, answers) {
  if ((request.task ?? "text") !== "text") return void 0;
  if (request.output !== void 0) return void 0;
  if (currentTurn(request).forcedTool !== void 0) return void 0;
  if (answers.title.enabled && isTitleRequest(request)) {
    return { kind: "harness_title", events: answerOf(answers.title.reply, titleFrom(request)) };
  }
  if (answers.permission.enabled && isPermissionRequest(request)) {
    return { kind: "harness_permission", events: answerOf(answers.permission.reply, "allow") };
  }
  return void 0;
}
function isTitleRequest(request) {
  const text2 = inspectionText(request);
  if (text2 === "") return false;
  if (!TITLE_PATTERNS.some((pattern) => pattern.test(text2))) return false;
  return request.tools.length === 0;
}
function isPermissionRequest(request) {
  const text2 = inspectionText(request);
  return text2 !== "" && PERMISSION_PATTERNS.some((pattern) => pattern.test(text2));
}
function inspectionText(request) {
  const system = request.messages.filter((message) => message.role === "system" || message.role === "developer").flatMap((message) => message.parts).map((part) => part.type === "text" ? part.text : "").join("\n");
  const user = [...request.messages].reverse().find((message) => message.role === "user");
  const latest = (user?.parts ?? []).map((part) => part.type === "text" ? part.text : "").join("");
  return `${system}
${latest}`.trim();
}
function answerOf(reply, fallback) {
  if (!reply || reply.length === 0) return [{ type: "text", text: fallback }];
  return reply.map((event) => ({ type: "text", text: "text" in event ? event.text : fallback }));
}
function titleFrom(request) {
  const lines = conversationText(request).split("\n").map((line) => line.trim()).filter((line) => line !== "" && !MARKUP_LINE.test(line)).map((line) => line.replace(ROLE_PREFIX, "")).filter((line) => line !== "");
  const first = lines[0] ?? "New session";
  const collapsed = first.replace(/\s+/g, " ").replace(/[\s.,;:!?-]+$/, "");
  const clipped = collapsed.length <= TITLE_LIMIT ? collapsed : (() => {
    const cut = collapsed.slice(0, TITLE_LIMIT);
    const boundary = cut.lastIndexOf(" ");
    return boundary > 0 ? cut.slice(0, boundary) : cut;
  })();
  return clipped === "" ? "New session" : clipped.charAt(0).toUpperCase() + clipped.slice(1);
}
function conversationText(request) {
  return request.messages.filter((message) => message.role !== "system" && message.role !== "developer").flatMap((message) => message.parts).map((part) => part.type === "text" ? part.text : "").filter((text2) => text2 !== "").join("\n");
}
var KEY_CREATED_AT = (/* @__PURE__ */ new Date(173e10)).toISOString();
var KEY_UPDATED_AT = (/* @__PURE__ */ new Date(17300036e5)).toISOString();
var KEY_PREFIX = "sk-or-v1-";
var MAX_OPENROUTER_KEYS = 1e3;
var MAX_EXPIRES_AT_LENGTH = 64;
var KEY_TEXT_LIMITS = {
  name: 256,
  label: 255,
  workspace_id: 255,
  creator_user_id: 255,
  external_user: 512,
  external_api_key: 512
};
var RESET_VALUES = ["daily", "weekly", "monthly"];
var SEED_KEYS = /* @__PURE__ */ new Set([
  "name",
  "key",
  "limit",
  "limit_reset",
  "include_byok_in_limit",
  "disabled",
  "expires_at",
  "workspace_id",
  "creator_user_id",
  "external_user"
]);
function hashApiKey(key) {
  return createHash3("sha256").update(key).digest("hex");
}
function maskApiKey(key) {
  const masked = key.length > 18 ? `${key.slice(0, 12)}...${key.slice(-4)}` : key;
  return masked.slice(0, KEY_TEXT_LIMITS.label);
}
var MAX_TIME_VALUE = 864e13;
function canonicalExpiresAt(raw) {
  const value = raw.trim();
  if (value.length === 0 || value.length > MAX_EXPIRES_AT_LENGTH) return null;
  const parsed = Date.parse(value);
  if (!Number.isFinite(parsed) || Math.abs(parsed) > MAX_TIME_VALUE) return null;
  return new Date(parsed).toISOString();
}
function seedToken(seed, index) {
  if (seed.key !== void 0) return seed.key;
  return `${KEY_PREFIX}${hashApiKey(`emulate-openrouter-key:${index}:${seed.name}`)}`;
}
function seedKey(seed, index) {
  const token = seedToken(seed, index);
  return {
    hash: hashApiKey(token),
    name: seed.name,
    label: maskApiKey(token),
    disabled: seed.disabled ?? false,
    limit: seed.limit ?? null,
    limit_reset: seed.limit_reset ?? null,
    include_byok_in_limit: seed.include_byok_in_limit ?? false,
    expires_at: seed.expires_at ?? null,
    workspace_id: seed.workspace_id ?? "default",
    creator_user_id: seed.creator_user_id ?? null,
    external_user: seed.external_user ?? null,
    created_at: KEY_CREATED_AT,
    updated_at: null,
    last_used_at: null,
    usage: 0,
    usage_daily: 0,
    usage_weekly: 0,
    usage_monthly: 0,
    byok_usage: 0,
    byok_usage_daily: 0,
    byok_usage_weekly: 0,
    byok_usage_monthly: 0
  };
}
function seedApiKeys(config) {
  const keys = /* @__PURE__ */ new Map();
  (config.keys ?? []).forEach((seed, index) => {
    const record3 = seedKey(seed, index);
    keys.set(record3.hash, record3);
  });
  return keys;
}
function keyRemaining(key) {
  return key.limit === null ? null : Math.max(0, key.limit - key.usage);
}
function parseApiKeySeeds(raw, path) {
  if (!Array.isArray(raw)) throw new AiConfigError("expected an array of keys", path);
  return raw.map((value, index) => parseApiKeySeed(value, `${path}[${index}]`));
}
function parseApiKeySeed(raw, path) {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new AiConfigError("expected an object", path);
  }
  const value = raw;
  for (const key of Object.keys(value)) {
    if (!SEED_KEYS.has(key)) throw new AiConfigError(`unknown key "${key}"`, path);
  }
  const seed = { name: expectString(value.name, "name", true, path) };
  if (value.key !== void 0) seed.key = expectString(value.key, "key", true, path);
  if (value.limit !== void 0) seed.limit = parseLimit(value.limit, "limit", path);
  if (value.limit_reset !== void 0) seed.limit_reset = parseReset(value.limit_reset, "limit_reset", path);
  if (value.include_byok_in_limit !== void 0) {
    seed.include_byok_in_limit = expectBoolean(value.include_byok_in_limit, "include_byok_in_limit", path);
  }
  if (value.disabled !== void 0) seed.disabled = expectBoolean(value.disabled, "disabled", path);
  if (value.expires_at !== void 0) {
    seed.expires_at = value.expires_at === null ? null : expectTimestamp(value.expires_at, "expires_at", path);
  }
  if (value.workspace_id !== void 0) {
    seed.workspace_id = expectString(value.workspace_id, "workspace_id", true, path);
  }
  if (value.creator_user_id !== void 0) {
    seed.creator_user_id = value.creator_user_id === null ? null : expectString(value.creator_user_id, "creator_user_id", true, path);
  }
  if (value.external_user !== void 0) {
    seed.external_user = value.external_user === null ? null : expectString(value.external_user, "external_user", true, path);
  }
  return seed;
}
function parseLimit(raw, key, path) {
  if (raw === null) return null;
  if (typeof raw !== "number" || !Number.isFinite(raw) || raw < 0 || raw >= 1e6) {
    throw new AiConfigError("expected a number from 0 up to 1000000, or null", `${path}.${key}`);
  }
  return raw;
}
function parseReset(raw, key, path) {
  if (raw === null || RESET_VALUES.includes(raw)) return raw;
  throw new AiConfigError("expected one of daily, weekly, monthly, or null", `${path}.${key}`);
}
function expectTimestamp(raw, key, path) {
  const value = expectString(raw, key, true, path);
  const canonical = canonicalExpiresAt(value);
  if (canonical === null) throw new AiConfigError("expected an ISO 8601 timestamp", `${path}.${key}`);
  return canonical;
}
function expectString(raw, key, nonEmpty, path) {
  if (typeof raw !== "string") throw new AiConfigError("expected a string", `${path}.${key}`);
  if (nonEmpty && raw.length === 0) throw new AiConfigError("expected a non-empty string", `${path}.${key}`);
  return raw;
}
function expectBoolean(raw, key, path) {
  if (typeof raw !== "boolean") throw new AiConfigError("expected a boolean", `${path}.${key}`);
  return raw;
}
var COMMAND_NAMES = ["command", "cmd", "commandline", "command_line", "script", "argv", "args", "input", "code"];
var SHELL_NAME = /(?:^|[_\s-])(?:bash|sh|shell|zsh|pwsh|powershell|exec|execute|terminal|term|run|command)(?:$|[_\s-])/i;
var SHELL_TEXT = /\b(?:shell|bash|zsh|terminal|command|cmd|exec(?:ute)?|run(?:s)?)\b/i;
var PROSE_NAMES = /^(?:description|justification|summary|reason|purpose|explanation|note|title)$/i;
var SUMMARY_LIMIT = 60;
function shellTool(request, name) {
  if (name !== void 0) {
    const named = request.tools.find((tool) => tool.name === name);
    if (!named) {
      throw new AiRequestError(
        `The rule runs its command through the tool "${name}", which this request does not declare. Declared tools: ${declaredNames(request)}.`,
        "tools"
      );
    }
    return named;
  }
  let best;
  for (const tool of request.tools) {
    const parameter = commandParameter(tool);
    if (!parameter) continue;
    if (!parameter.required && !SHELL_NAME.test(tool.name)) continue;
    const score = scoreOf(tool, parameter);
    if (best === void 0 || score > best.score) best = { tool, score };
  }
  if (best === void 0 || best.score < MINIMUM_SCORE) {
    throw new AiRequestError(
      request.tools.length === 0 ? "The rule runs a command, but this request declares no tools. Name a tool with tools[].name on the request, or give the rule an explicit reply." : `The rule runs a command, but no declared tool takes one. Declared tools: ${declaredNames(request)}. Set "tool" on the run step to name the one to call.`,
      "tools"
    );
  }
  return best.tool;
}
function runArguments(tool, command, extra) {
  const parameter = commandParameter(tool);
  if (!parameter) {
    if (tool.parameters === void 0) return { command, ...extra };
    throw new AiRequestError(
      `The rule runs its command through the tool "${tool.name}", which declares no string parameter for a command.`,
      "tools"
    );
  }
  const schema = objectSchema(tool);
  const properties = schema.properties ?? {};
  const required = Array.isArray(schema.required) ? schema.required.filter((name) => typeof name === "string") : [];
  const args = {};
  for (const name of required) {
    const property = properties[name];
    if (name === parameter.name) {
      args[name] = commandValue(parameter, command);
    } else if (PROSE_NAMES.test(name) && isStringSchema(property)) {
      args[name] = summarize(command);
    } else {
      args[name] = sampleSchema(property ?? true, command, `tools.${tool.name}.parameters.properties.${name}`);
    }
  }
  if (!Object.hasOwn(args, parameter.name)) args[parameter.name] = commandValue(parameter, command);
  for (const [key, value] of Object.entries(extra ?? {})) {
    if (Object.keys(properties).length > 0 && !Object.hasOwn(properties, key)) {
      throw new AiRequestError(
        `The run step sets "${key}", which the tool "${tool.name}" does not declare. Its parameters are ${Object.keys(properties).join(", ")}.`,
        "arguments"
      );
    }
    args[key] = value;
  }
  return args;
}
function commandParameter(tool) {
  const schema = objectSchema(tool);
  const properties = schema.properties ?? {};
  const required = new Set(Array.isArray(schema.required) ? schema.required : []);
  const requiredNames = Object.keys(properties).filter((name) => required.has(name));
  for (const [rank, name] of COMMAND_NAMES.entries()) {
    for (const [kind, accepts] of [
      ["line", isStringSchema],
      ["argv", isArgvSchema]
    ]) {
      if (!requiredNames.includes(name) || !accepts(properties[name])) continue;
      return { name, kind, required: true, rank };
    }
  }
  for (const [rank, name] of COMMAND_NAMES.entries()) {
    for (const [kind, accepts] of [
      ["line", isStringSchema],
      ["argv", isArgvSchema]
    ]) {
      if (!Object.hasOwn(properties, name) || !accepts(properties[name])) continue;
      return { name, kind, required: false, rank };
    }
  }
  return void 0;
}
var MINIMUM_SCORE = 8;
function scoreOf(tool, parameter) {
  const base = 9 - parameter.rank;
  return base + (parameter.required ? 2 : 0) + (SHELL_NAME.test(tool.name) ? 3 : 0) + (tool.description !== void 0 && SHELL_TEXT.test(tool.description) ? 2 : 0) + (parameter.kind === "argv" ? 1 : 0);
}
function objectSchema(tool) {
  const parameters = tool.parameters;
  if (parameters === void 0 || parameters === true) return {};
  if (parameters === false) return {};
  return parameters;
}
function isStringSchema(schema) {
  if (schema === void 0 || typeof schema === "boolean") return false;
  const type = schema.type;
  return type === "string" || Array.isArray(type) && type.includes("string") || type === void 0 && schema.enum !== void 0;
}
function isArgvSchema(schema) {
  if (schema === void 0 || typeof schema === "boolean") return false;
  if (schema.type !== "array") return false;
  const items = schema.items;
  if (items === void 0 || typeof items === "boolean") return items === void 0;
  if (typeof items !== "object" || items === null || Array.isArray(items)) return false;
  const type = items.type;
  return type === "string" || Array.isArray(type) && type.includes("string");
}
function commandValue(parameter, command) {
  return parameter.kind === "line" ? command : ["sh", "-lc", command];
}
function summarize(command) {
  const text2 = command.split("\n").map((line) => line.trim()).find((line) => line !== "");
  if (text2 === void 0) return "";
  const collapsed = text2.replace(/\s+/g, " ");
  if (collapsed.length <= SUMMARY_LIMIT) return collapsed;
  const cut = collapsed.slice(0, SUMMARY_LIMIT);
  const boundary = cut.lastIndexOf(" ");
  return boundary > 0 ? cut.slice(0, boundary) : cut;
}
function declaredNames(request) {
  return request.tools.length === 0 ? "none" : request.tools.map((tool) => tool.name).join(", ");
}
var DEFAULT_TIMING = { ttftMs: 0, chunkDelayMs: 0 };
var DEFAULT_SEED = 1;
var MAX_TIMER_MS = 2147483647;
var CONFIG_KEYS = /* @__PURE__ */ new Set([
  "port",
  "baseUrl",
  "strict",
  "timing",
  "random",
  "models",
  "rules",
  "keys",
  "managementKey",
  "harness"
]);
var RANDOM_KEYS = /* @__PURE__ */ new Set(["seed"]);
var VARIANT_KEYS = /* @__PURE__ */ new Set(["reply", "error", "finish", "timing", "fault"]);
var HARNESS_KEYS = /* @__PURE__ */ new Set(["title", "permission"]);
var HARNESS_ANSWER_KEYS = /* @__PURE__ */ new Set(["enabled", "reply"]);
var BRANCH_KEYS = /* @__PURE__ */ new Set([...VARIANT_KEYS, "when"]);
var WHEN_KEYS = /* @__PURE__ */ new Set(["status", "exit", "outputContains"]);
var TOOL_STATUSES = /* @__PURE__ */ new Set(["pass", "fail", "error", "blocked"]);
var TIMING_KEYS = /* @__PURE__ */ new Set(["ttftMs", "chunkDelayMs"]);
var MATCH_KEYS = /* @__PURE__ */ new Set(["task", "model", "format", "stream", "textContains", "tool", "hasToolResult", "file"]);
var RULE_KEYS = /* @__PURE__ */ new Set([
  "id",
  "match",
  "times",
  "reply",
  "variants",
  "onResult",
  "finish",
  "error",
  "fault",
  "timing",
  "reasoningField"
]);
var ERROR_KEYS = /* @__PURE__ */ new Set(["status", "message", "type", "code", "param", "headers"]);
var FAULT_KEYS = /* @__PURE__ */ new Set(["afterChunks", "kind", "stallMs"]);
var TEXT_EVENT_KEYS = /* @__PURE__ */ new Set(["type", "text"]);
var OBJECT_EVENT_KEYS = /* @__PURE__ */ new Set(["type", "value"]);
var TOOL_CALL_EVENT_KEYS = /* @__PURE__ */ new Set(["type", "name", "arguments", "id"]);
var RUN_EVENT_KEYS = /* @__PURE__ */ new Set(["type", "command", "tool", "arguments"]);
var IMAGE_EVENT_KEYS = /* @__PURE__ */ new Set(["type", "data", "revisedPrompt"]);
var AUDIO_EVENT_KEYS = /* @__PURE__ */ new Set(["type", "data"]);
var VIDEO_EVENT_KEYS = /* @__PURE__ */ new Set(["type", "data", "polls"]);
var VIDEO_ERROR_EVENT_KEYS = /* @__PURE__ */ new Set(["type", "code", "message", "polls"]);
var MAX_POLLS = 1e3;
var DECISION_EVENT_KEYS = /* @__PURE__ */ new Set(["type", "answers"]);
var BASE64 = /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/;
var FORMATS = /* @__PURE__ */ new Set([
  "openai-chat",
  "openai-responses",
  "anthropic-messages",
  "openai-images",
  "openai-audio",
  "elevenlabs",
  "openai-videos",
  "xai-videos",
  "gemini-veo",
  "vertex-veo",
  "openai-decisions",
  "gemini-decisions",
  "typesafe-systemone",
  "openrouter-decisions",
  "perplexity-decisions",
  "gemini",
  "gateway"
]);
var TASK_EVENTS = {
  text: /* @__PURE__ */ new Set(["reasoning", "text", "object", "tool_call", "run", "refusal"]),
  image: /* @__PURE__ */ new Set(["image", "text"]),
  speech: /* @__PURE__ */ new Set(["audio"]),
  transcription: /* @__PURE__ */ new Set(["text"]),
  video: /* @__PURE__ */ new Set(["video", "video_error"]),
  decision: /* @__PURE__ */ new Set(["decision"])
};
var FINISH_REASONS = /* @__PURE__ */ new Set(["stop", "tool_calls", "length", "refusal", "content_filter"]);
var REASONING_FIELDS = /* @__PURE__ */ new Set(["reasoning_content", "reasoning"]);
var FAULT_KINDS = /* @__PURE__ */ new Set(["disconnect", "stall"]);
function parseConfig(raw) {
  if (raw === void 0 || raw === null) {
    return {
      strict: false,
      timing: { ...DEFAULT_TIMING },
      random: { seed: DEFAULT_SEED },
      models: [],
      rules: [],
      harness: defaultHarness()
    };
  }
  let configRaw;
  let rulesRaw;
  if (Array.isArray(raw)) {
    configRaw = {};
    rulesRaw = raw;
  } else if (isRecord2(raw)) {
    configRaw = raw;
    assertKnownKeys(configRaw, CONFIG_KEYS, "");
    rulesRaw = configRaw.rules;
  } else {
    throw new AiConfigError("expected an object or an array of rules", "config");
  }
  const strict = configRaw.strict === void 0 ? false : expectBoolean2(configRaw.strict, "strict");
  const timing = {
    ...DEFAULT_TIMING,
    ...parseTimingFields(configRaw.timing === void 0 ? {} : configRaw.timing, "timing")
  };
  const random = parseRandom(configRaw.random);
  const models = parseModels(configRaw.models);
  const keys = configRaw.keys === void 0 ? void 0 : parseApiKeySeeds(configRaw.keys, "keys");
  const managementKey = configRaw.managementKey === void 0 ? void 0 : expectString2(configRaw.managementKey, "managementKey", true);
  if (configRaw.port !== void 0) {
    const port = expectInteger(configRaw.port, "port", 1);
    if (port > 65535) throw new AiConfigError("expected a port between 1 and 65535", "port");
  }
  if (configRaw.baseUrl !== void 0) expectString2(configRaw.baseUrl, "baseUrl", true);
  if (rulesRaw !== void 0 && !Array.isArray(rulesRaw)) {
    throw new AiConfigError("expected an array of rules", "rules");
  }
  const rules = (rulesRaw ?? []).map((rule, index) => parseRule(rule, `rules[${index}]`));
  assertUniqueRuleIds(rules);
  return {
    strict,
    timing,
    random,
    models,
    rules,
    harness: parseHarness(configRaw.harness),
    ...keys === void 0 ? {} : { keys },
    ...managementKey === void 0 ? {} : { managementKey }
  };
}
function defaultHarness() {
  return { title: { enabled: true }, permission: { enabled: true } };
}
function parseHarness(raw) {
  const harness = defaultHarness();
  if (raw === void 0 || raw === null) return harness;
  const obj = expectRecord(raw, "harness");
  assertKnownKeys(obj, HARNESS_KEYS, "harness");
  for (const kind of HARNESS_KEYS) {
    const value = obj[kind];
    if (value === void 0) continue;
    const at = `harness.${kind}`;
    const answer = expectRecord(value, at);
    assertKnownKeys(answer, HARNESS_ANSWER_KEYS, at);
    const parsed = {
      enabled: answer.enabled === void 0 ? true : expectBoolean2(answer.enabled, `${at}.enabled`)
    };
    if (answer.reply !== void 0) {
      parsed.reply = assertTextReply(parseReply(answer.reply, `${at}.reply`), `${at}.reply`);
    }
    harness[kind] = parsed;
  }
  return harness;
}
function assertTextReply(reply, path) {
  reply.forEach((event, index) => {
    if (event.type !== "text") {
      throw new AiConfigError("expected a text event; harness answers are text", `${path}[${index}].type`);
    }
  });
  return reply;
}
function initialBudgets(config) {
  const budgets = /* @__PURE__ */ new Map();
  for (const rule of config.rules) {
    budgets.set(rule.id, rule.times === void 0 ? null : rule.times);
  }
  return budgets;
}
function takeCountingError(config, budgets, variantHits, request) {
  const exhausted = [];
  const turn = request.task === void 0 || request.task === "text" ? currentTurn(request) : mediaTurn(request);
  for (const rule of config.rules) {
    if (!matches(rule.match, request, turn)) continue;
    const remaining = budgetOf(rule, budgets);
    if (remaining !== null && remaining <= 0) {
      exhausted.push(rule.id);
      continue;
    }
    const failure = rule.error ?? selectedVariantError(config.random.seed, rule, variantHits);
    if (!failure) return { kind: "skipped" };
    const next = remaining === null ? null : remaining - 1;
    budgets.set(rule.id, next);
    if (rule.error === void 0) advanceVariant(rule, variantHits);
    return {
      kind: "error",
      failure,
      matched: { id: rule.id, remaining: next, rule: structuredClone(rule) }
    };
  }
  return { kind: "none", exhausted };
}
function selectedVariantError(seed, rule, variantHits) {
  const variants = rule.variants;
  if (!variants || variants.length === 0) return void 0;
  const hit = variantHits.get(rule.id) ?? 0;
  return variants[variantIndex(seed, rule.id, hit, variants.length)]?.error;
}
function advanceVariant(rule, variantHits) {
  variantHits.set(rule.id, (variantHits.get(rule.id) ?? 0) + 1);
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
function hashText(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash = Math.imul(hash ^ value.charCodeAt(index), 16777619) >>> 0;
  }
  return hash;
}
function matchRule(config, budgets, request) {
  const exhausted = [];
  const turn = request.task === void 0 || request.task === "text" ? currentTurn(request) : mediaTurn(request);
  for (const rule of config.rules) {
    if (!matches(rule.match, request, turn)) continue;
    const remaining = budgetOf(rule, budgets);
    if (remaining !== null && remaining <= 0) {
      exhausted.push(rule.id);
      continue;
    }
    const next = remaining === null ? null : remaining - 1;
    budgets.set(rule.id, next);
    return { rule, snapshot: { id: rule.id, remaining: next, rule: structuredClone(rule) } };
  }
  return { exhausted };
}
function ruleEvents(rule, request, makeId) {
  if (!rule.reply) return [];
  return rule.reply.map((event) => eventToReplyEvent(event, request, makeId));
}
function eventToReplyEvent(event, request, makeId) {
  switch (event.type) {
    case "reasoning":
      return { type: "reasoning", text: event.text };
    case "text":
      return { type: "text", text: event.text };
    case "object":
      return { type: "object", value: event.value };
    case "refusal":
      return { type: "refusal", text: event.text };
    case "tool_call":
      return {
        type: "tool_call",
        id: event.id ?? makeId(),
        name: event.name,
        arguments: JSON.stringify(event.arguments)
      };
    case "run": {
      const tool = shellTool(request, event.tool);
      return {
        type: "tool_call",
        id: makeId(),
        name: tool.name,
        arguments: JSON.stringify(runArguments(tool, event.command, event.arguments))
      };
    }
    default:
      throw new Error("unknown reply event");
  }
}
function resultBranch(rule, turn) {
  const branches = rule.onResult;
  if (!branches) return void 0;
  const result = turnResult(turn);
  if (!result) {
    throw new AiRequestError(
      `The rule "${rule.id}" answers a tool result, but this request carries none. Add "hasToolResult: true" to its match.`,
      "messages"
    );
  }
  const branch = branches.find((candidate) => branchMatches(candidate.when, result));
  if (!branch) {
    const exit = result.exit === void 0 ? "" : `, exit ${result.exit}`;
    throw new AiRequestError(
      `No branch of the rule "${rule.id}" answers this tool result: status ${result.status}${exit}, output ${JSON.stringify(result.output.slice(0, 80))}. Add a branch without "when" to answer the results the others do not.`,
      "messages"
    );
  }
  return branch;
}
function branchMatches(when, result) {
  if (when === void 0) return true;
  if (when.status !== void 0 && when.status !== result.status) return false;
  if (when.exit !== void 0 && when.exit !== result.exit) return false;
  if (when.outputContains !== void 0 && !result.output.includes(when.outputContains)) return false;
  return true;
}
function rulesView(config, budgets) {
  return config.rules.map((rule) => ({
    ...rule,
    remaining: rule.times === void 0 ? null : budgets.get(rule.id) ?? rule.times
  }));
}
function matches(match, request, turn) {
  if ((match.task ?? "text") !== (request.task ?? "text")) return false;
  if (match.format !== void 0 && match.format !== request.format) return false;
  if (match.stream !== void 0 && match.stream !== request.stream) return false;
  if (match.model !== void 0 && !globMatch(match.model, request.model)) return false;
  if (match.textContains !== void 0 && !turn.text.includes(match.textContains)) return false;
  const toolPattern = match.tool;
  if (toolPattern !== void 0 && !request.tools.some((tool) => globMatch(toolPattern, tool.name))) return false;
  if (match.hasToolResult !== void 0 && turn.toolResults.length > 0 !== match.hasToolResult) return false;
  if (match.file !== void 0 && !matchesFiles(match.file, turn.files)) return false;
  return true;
}
function mediaTurn(request) {
  const parts = request.messages.flatMap((message) => message.parts);
  return {
    text: parts.map((part) => part.type === "text" ? part.text : "").join(""),
    files: parts.filter((part) => part.type === "file"),
    toolResults: []
  };
}
function budgetOf(rule, budgets) {
  if (rule.times === void 0) return null;
  const remaining = budgets.get(rule.id);
  return remaining === void 0 ? rule.times : remaining;
}
function matchesFiles(spec, files) {
  if (typeof spec === "boolean") return spec === files.length > 0;
  return files.some((file) => globMatch(spec, file.mediaType));
}
function globMatch(pattern, value) {
  if (!pattern.includes("*")) return pattern === value;
  let patternIndex = 0;
  let valueIndex = 0;
  let starIndex = -1;
  let retryIndex = 0;
  while (valueIndex < value.length) {
    if (patternIndex < pattern.length && pattern[patternIndex] !== "*" && pattern[patternIndex] === value[valueIndex]) {
      patternIndex++;
      valueIndex++;
    } else if (patternIndex < pattern.length && pattern[patternIndex] === "*") {
      starIndex = patternIndex++;
      retryIndex = valueIndex;
    } else if (starIndex !== -1) {
      patternIndex = starIndex + 1;
      valueIndex = ++retryIndex;
    } else {
      return false;
    }
  }
  while (patternIndex < pattern.length && pattern[patternIndex] === "*") patternIndex++;
  return patternIndex === pattern.length;
}
function parseModels(raw) {
  if (raw === void 0) return [];
  if (!Array.isArray(raw)) throw new AiConfigError("expected an array of model ids", "models");
  return raw.map((model, index) => expectString2(model, `models[${index}]`, true));
}
function parseTimingFields(raw, path) {
  const obj = expectRecord(raw, path);
  assertKnownKeys(obj, TIMING_KEYS, path);
  const timing = {};
  if (obj.ttftMs !== void 0) timing.ttftMs = expectDelay(obj.ttftMs, `${path}.ttftMs`);
  if (obj.chunkDelayMs !== void 0) {
    const raw2 = obj.chunkDelayMs;
    if (Array.isArray(raw2)) {
      if (raw2.length === 0) throw new AiConfigError("expected a nonempty delay list", `${path}.chunkDelayMs`);
      timing.chunkDelayMs = raw2.map((value, index) => expectDelay(value, `${path}.chunkDelayMs[${index}]`));
    } else {
      timing.chunkDelayMs = expectDelay(raw2, `${path}.chunkDelayMs`);
    }
  }
  return timing;
}
function parseRandom(raw) {
  if (raw === void 0 || raw === null) return { seed: DEFAULT_SEED };
  const obj = expectRecord(raw, "random");
  assertKnownKeys(obj, RANDOM_KEYS, "random");
  const seed = obj.seed === void 0 ? DEFAULT_SEED : expectSafeInteger(obj.seed, "random.seed", 0);
  return { seed };
}
function parseVariants(raw, path, stream) {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new AiConfigError("expected a nonempty list of variants", path);
  }
  return raw.map((variant, index) => {
    const at = `${path}[${index}]`;
    const obj = expectRecord(variant, at);
    assertKnownKeys(obj, VARIANT_KEYS, at);
    return parseVariantBody(obj, at, stream, "a variant needs at least one event");
  });
}
function parseBranches(raw, path, stream) {
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new AiConfigError("expected a nonempty list of branches", path);
  }
  return raw.map((branch, index) => {
    const at = `${path}[${index}]`;
    const obj = expectRecord(branch, at);
    assertKnownKeys(obj, BRANCH_KEYS, at);
    const parsed = parseVariantBody(obj, at, stream, "a branch needs at least one event");
    if (obj.when === void 0) return parsed;
    return { ...parsed, when: parseCondition(obj.when, `${at}.when`) };
  });
}
function parseCondition(raw, path) {
  const obj = expectRecord(raw, path);
  assertKnownKeys(obj, WHEN_KEYS, path);
  if (Object.keys(obj).length === 0) {
    throw new AiConfigError("expected at least one condition; leave out when to answer every result", path);
  }
  const when = {};
  if (obj.status !== void 0) {
    const status = expectString2(obj.status, `${path}.status`, true);
    if (!TOOL_STATUSES.has(status)) {
      throw new AiConfigError(`expected one of ${[...TOOL_STATUSES].join(", ")}`, `${path}.status`);
    }
    when.status = status;
  }
  if (obj.exit !== void 0) when.exit = expectSafeInteger(obj.exit, `${path}.exit`, 0);
  if (obj.outputContains !== void 0) {
    when.outputContains = expectString2(obj.outputContains, `${path}.outputContains`);
  }
  return when;
}
function parseVariantBody(obj, at, stream, emptyMessage) {
  const hasReply = obj.reply !== void 0;
  const hasError = obj.error !== void 0;
  if (hasReply === hasError) throw new AiConfigError("expected exactly one of reply or error", at);
  const parsed = hasError ? { error: parseError(obj.error, `${at}.error`) } : { reply: parseReply(obj.reply, `${at}.reply`, emptyMessage) };
  if (obj.finish !== void 0) {
    if (hasError) throw new AiConfigError("finish does not apply to an error variant", `${at}.finish`);
    parsed.finish = parseFinish(obj.finish, `${at}.finish`);
  }
  if (obj.timing !== void 0) {
    if (hasError) throw new AiConfigError("timing does not apply to an error variant", `${at}.timing`);
    parsed.timing = parseTimingFields(obj.timing, `${at}.timing`);
  }
  if (obj.fault !== void 0) {
    if (hasError) throw new AiConfigError("fault does not apply to an error variant", `${at}.fault`);
    if (!stream) throw new AiConfigError("stream faults require match.stream: true", `${at}.fault`);
    parsed.fault = parseFault(obj.fault, `${at}.fault`);
  }
  return parsed;
}
function parseRule(raw, path) {
  const obj = expectRecord(raw, path);
  assertKnownKeys(obj, RULE_KEYS, path);
  const id = expectString2(obj.id, `${path}.id`, true);
  const match = obj.match === void 0 ? {} : parseMatch(obj.match, `${path}.match`);
  const rule = { id, match };
  if (obj.times !== void 0) rule.times = expectSafeInteger(obj.times, `${path}.times`, 0);
  const hasReply = obj.reply !== void 0;
  const hasVariants = obj.variants !== void 0;
  const hasOnResult = obj.onResult !== void 0;
  const hasError = obj.error !== void 0;
  const bodies = [
    hasReply ? "reply" : void 0,
    hasVariants ? "variants" : void 0,
    hasOnResult ? "onResult" : void 0,
    hasError ? "error" : void 0
  ].filter((name) => name !== void 0);
  if (bodies.length > 1) {
    throw new AiConfigError(`${bodies[0]} and ${bodies[1]} are mutually exclusive`, `${path}.${bodies[1]}`);
  }
  if (bodies.length === 0) {
    throw new AiConfigError("one of reply, variants, onResult, or error is required", path);
  }
  if (hasReply) {
    rule.reply = parseReply(obj.reply, `${path}.reply`);
  } else if (hasVariants) {
    rule.variants = parseVariants(obj.variants, `${path}.variants`, match.stream === true);
  } else if (hasOnResult) {
    rule.onResult = parseBranches(obj.onResult, `${path}.onResult`, match.stream === true);
    if (match.hasToolResult === false) {
      throw new AiConfigError(
        "onResult answers a tool result, so match.hasToolResult cannot be false",
        `${path}.match.hasToolResult`
      );
    }
  } else {
    rule.error = parseError(obj.error, `${path}.error`);
  }
  const scripted = hasReply || hasVariants || hasOnResult;
  assertTaskEvents(rule, path);
  if (obj.finish !== void 0) {
    if (!scripted) throw new AiConfigError("finish does not apply to an error rule", `${path}.finish`);
    rule.finish = parseFinish(obj.finish, `${path}.finish`);
  }
  if (obj.timing !== void 0) {
    if (!scripted) throw new AiConfigError("timing does not apply to an error rule", `${path}.timing`);
    rule.timing = parseTimingFields(obj.timing, `${path}.timing`);
  }
  if (obj.fault !== void 0) {
    if (!scripted) throw new AiConfigError("fault requires a reply", `${path}.fault`);
    if (match.stream !== true) {
      throw new AiConfigError("stream faults require match.stream: true", `${path}.fault`);
    }
    rule.fault = parseFault(obj.fault, `${path}.fault`);
  }
  if (obj.reasoningField !== void 0) {
    if (!scripted) throw new AiConfigError("reasoningField does not apply to an error rule", `${path}.reasoningField`);
    if ((match.task ?? "text") !== "text") {
      throw new AiConfigError("reasoningField requires a text rule", `${path}.reasoningField`);
    }
    rule.reasoningField = parseReasoningField(obj.reasoningField, `${path}.reasoningField`);
  }
  return rule;
}
function assertTaskEvents(rule, path) {
  const task = rule.match.task ?? "text";
  const allowed = TASK_EVENTS[task];
  const check = (events, at) => events?.forEach((event, index) => {
    if (!allowed.has(event.type)) {
      throw new AiConfigError(
        `${task} rules cannot reply with "${event.type}"; expected ${[...allowed].join(", ")}`,
        `${at}[${index}].type`
      );
    }
  });
  check(rule.reply, `${path}.reply`);
  rule.variants?.forEach((variant, index) => check(variant.reply, `${path}.variants[${index}].reply`));
  rule.onResult?.forEach((branch, index) => check(branch.reply, `${path}.onResult[${index}].reply`));
}
function parseTask(value, path) {
  const task = expectString2(value, path, true);
  if (!Object.hasOwn(TASK_EVENTS, task)) {
    throw new AiConfigError(`expected one of ${Object.keys(TASK_EVENTS).join(", ")}`, path);
  }
  return task;
}
function parseMatch(raw, path) {
  const obj = expectRecord(raw, path);
  assertKnownKeys(obj, MATCH_KEYS, path);
  const match = {};
  if (obj.task !== void 0) match.task = parseTask(obj.task, `${path}.task`);
  if (obj.model !== void 0) match.model = expectString2(obj.model, `${path}.model`, true);
  if (obj.format !== void 0) match.format = parseFormat(obj.format, `${path}.format`);
  if (obj.stream !== void 0) match.stream = expectBoolean2(obj.stream, `${path}.stream`);
  if (obj.textContains !== void 0) match.textContains = expectString2(obj.textContains, `${path}.textContains`);
  if (obj.tool !== void 0) match.tool = expectString2(obj.tool, `${path}.tool`, true);
  if (obj.hasToolResult !== void 0) {
    match.hasToolResult = expectBoolean2(obj.hasToolResult, `${path}.hasToolResult`);
  }
  if (obj.file !== void 0) match.file = parseFileMatch(obj.file, `${path}.file`);
  return match;
}
function parseFileMatch(value, path) {
  if (typeof value === "boolean") return value;
  if (typeof value === "string") return expectString2(value, path, true);
  throw new AiConfigError("expected a boolean or a media type", path);
}
function parseFormat(value, path) {
  const format = expectString2(value, path, true);
  if (!FORMATS.has(format)) {
    throw new AiConfigError(`expected one of ${[...FORMATS].map((name) => `"${name}"`).join(", ")}`, path);
  }
  return format;
}
function parseFinish(value, path) {
  const finish = expectString2(value, path, true);
  if (!FINISH_REASONS.has(finish)) {
    throw new AiConfigError(`expected one of ${[...FINISH_REASONS].join(", ")}`, path);
  }
  return finish;
}
function parseReasoningField(value, path) {
  const field = expectString2(value, path, true);
  if (!REASONING_FIELDS.has(field)) {
    throw new AiConfigError(`expected one of ${[...REASONING_FIELDS].join(", ")}`, path);
  }
  return field;
}
function parseReply(raw, path, emptyMessage = "a reply needs at least one event") {
  if (!Array.isArray(raw)) throw new AiConfigError("expected an array of reply events", path);
  if (raw.length === 0) throw new AiConfigError(emptyMessage, path);
  return raw.map((event, index) => parseReplyEvent(event, `${path}[${index}]`));
}
function parseReplyEvent(raw, path) {
  const obj = expectRecord(raw, path);
  const type = expectString2(obj.type, `${path}.type`, true);
  switch (type) {
    case "reasoning":
      assertKnownKeys(obj, TEXT_EVENT_KEYS, path);
      return { type, text: expectString2(obj.text, `${path}.text`) };
    case "text":
      assertKnownKeys(obj, TEXT_EVENT_KEYS, path);
      return { type, text: expectString2(obj.text, `${path}.text`) };
    case "refusal":
      assertKnownKeys(obj, TEXT_EVENT_KEYS, path);
      return { type, text: expectString2(obj.text, `${path}.text`) };
    case "object":
      assertKnownKeys(obj, OBJECT_EVENT_KEYS, path);
      if (obj.value === void 0) throw new AiConfigError("expected a JSON value", `${path}.value`);
      return { type, value: expectJson(obj.value, `${path}.value`) };
    case "tool_call": {
      assertKnownKeys(obj, TOOL_CALL_EVENT_KEYS, path);
      if (obj.arguments === void 0) throw new AiConfigError("expected tool arguments", `${path}.arguments`);
      const args = expectJson(obj.arguments, `${path}.arguments`);
      if (!isRecord2(args)) {
        throw new AiConfigError(
          "expected a JSON object for tool arguments, not an encoded string; write the fields directly",
          `${path}.arguments`
        );
      }
      return {
        type,
        name: expectString2(obj.name, `${path}.name`, true),
        arguments: args,
        ...obj.id === void 0 ? {} : { id: expectString2(obj.id, `${path}.id`, true) }
      };
    }
    case "run": {
      assertKnownKeys(obj, RUN_EVENT_KEYS, path);
      const run = { type, command: expectString2(obj.command, `${path}.command`, true) };
      if (obj.tool !== void 0) run.tool = expectString2(obj.tool, `${path}.tool`, true);
      if (obj.arguments !== void 0) {
        const args = expectJson(obj.arguments, `${path}.arguments`);
        if (!isRecord2(args)) {
          throw new AiConfigError(
            "expected a JSON object for tool arguments, not an encoded string; write the fields directly",
            `${path}.arguments`
          );
        }
        run.arguments = args;
      }
      return run;
    }
    case "image":
      assertKnownKeys(obj, IMAGE_EVENT_KEYS, path);
      return {
        type,
        ...obj.data === void 0 ? {} : { data: expectBase64(obj.data, `${path}.data`) },
        ...obj.revisedPrompt === void 0 ? {} : { revisedPrompt: expectString2(obj.revisedPrompt, `${path}.revisedPrompt`) }
      };
    case "audio":
      assertKnownKeys(obj, AUDIO_EVENT_KEYS, path);
      return { type, ...obj.data === void 0 ? {} : { data: expectBase64(obj.data, `${path}.data`) } };
    case "video":
      assertKnownKeys(obj, VIDEO_EVENT_KEYS, path);
      return {
        type,
        ...obj.data === void 0 ? {} : { data: expectBase64(obj.data, `${path}.data`) },
        ...obj.polls === void 0 ? {} : { polls: expectPolls(obj.polls, `${path}.polls`) }
      };
    case "video_error":
      assertKnownKeys(obj, VIDEO_ERROR_EVENT_KEYS, path);
      return {
        type,
        code: expectString2(obj.code, `${path}.code`, true),
        message: expectString2(obj.message, `${path}.message`),
        ...obj.polls === void 0 ? {} : { polls: expectPolls(obj.polls, `${path}.polls`) }
      };
    case "decision": {
      assertKnownKeys(obj, DECISION_EVENT_KEYS, path);
      const answers = expectJson(obj.answers ?? {}, `${path}.answers`);
      if (!isRecord2(answers))
        throw new AiConfigError("expected an object of answers keyed by question", `${path}.answers`);
      return { type, answers };
    }
    default:
      throw new AiConfigError(`unknown reply event type "${type}"`, `${path}.type`);
  }
}
function parseError(raw, path) {
  const obj = expectRecord(raw, path);
  assertKnownKeys(obj, ERROR_KEYS, path);
  const status = expectInteger(obj.status, `${path}.status`);
  if (status < 400 || status > 599) {
    throw new AiConfigError("expected an HTTP error status between 400 and 599", `${path}.status`);
  }
  const failure = {
    status,
    message: expectString2(obj.message, `${path}.message`)
  };
  if (obj.type !== void 0) failure.type = expectString2(obj.type, `${path}.type`);
  if (obj.code !== void 0) failure.code = expectString2(obj.code, `${path}.code`);
  if (obj.param !== void 0) failure.param = expectString2(obj.param, `${path}.param`);
  if (obj.headers !== void 0) failure.headers = parseHeaders(obj.headers, `${path}.headers`);
  return failure;
}
function parseHeaders(raw, path) {
  const obj = expectRecord(raw, path);
  const entries = [];
  for (const [name, value] of Object.entries(obj)) {
    const headerPath = joinPath(path, name);
    const text2 = expectString2(value, headerPath);
    try {
      new Headers([[name, text2]]);
    } catch {
      throw new AiConfigError("expected a valid HTTP header name and value", headerPath);
    }
    entries.push([name, text2]);
  }
  return Object.fromEntries(entries);
}
function parseFault(raw, path) {
  const obj = expectRecord(raw, path);
  assertKnownKeys(obj, FAULT_KEYS, path);
  const afterChunks = expectSafeInteger(obj.afterChunks, `${path}.afterChunks`, 0);
  const kind = expectString2(obj.kind, `${path}.kind`, true);
  if (!FAULT_KINDS.has(kind)) throw new AiConfigError('expected "disconnect" or "stall"', `${path}.kind`);
  if (kind === "stall") {
    if (obj.stallMs === void 0) throw new AiConfigError("stallMs is required for a stall", `${path}.stallMs`);
    return { afterChunks, kind, stallMs: expectDelay(obj.stallMs, `${path}.stallMs`, 1) };
  }
  if (obj.stallMs !== void 0) throw new AiConfigError("stallMs only applies to a stall", `${path}.stallMs`);
  return { afterChunks, kind: "disconnect" };
}
function assertUniqueRuleIds(rules) {
  const seen = /* @__PURE__ */ new Set();
  for (let index = 0; index < rules.length; index++) {
    const id = rules[index].id;
    if (seen.has(id)) throw new AiConfigError(`duplicate rule id "${id}"`, `rules[${index}].id`);
    seen.add(id);
  }
}
function assertKnownKeys(obj, allowed, path) {
  for (const key of Object.keys(obj)) {
    if (!allowed.has(key)) throw new AiConfigError(`unknown key "${key}"`, joinPath(path, key));
  }
}
function joinPath(path, key) {
  return path ? `${path}.${key}` : key;
}
function isRecord2(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function expectRecord(value, path) {
  if (!isRecord2(value)) throw new AiConfigError("expected an object", path);
  return value;
}
function expectString2(value, path, nonEmpty = false) {
  if (typeof value !== "string") throw new AiConfigError("expected a string", path);
  if (nonEmpty && value.length === 0) throw new AiConfigError("expected a non-empty string", path);
  return value;
}
function expectBase64(value, path) {
  const data = expectString2(value, path, true);
  if (!BASE64.test(data)) throw new AiConfigError("expected base64 file bytes", path);
  return data;
}
function expectPolls(value, path) {
  const polls = expectSafeInteger(value, path, 0);
  if (polls > MAX_POLLS) throw new AiConfigError(`expected at most ${MAX_POLLS} polls`, path);
  return polls;
}
function expectBoolean2(value, path) {
  if (typeof value !== "boolean") throw new AiConfigError("expected a boolean", path);
  return value;
}
function expectFiniteNumber(value, path, minimum) {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new AiConfigError("expected a finite number", path);
  }
  if (minimum !== void 0 && value < minimum) {
    throw new AiConfigError(`expected a number greater than or equal to ${minimum}`, path);
  }
  return value;
}
function expectInteger(value, path, minimum) {
  if (typeof value !== "number" || !Number.isInteger(value)) {
    throw new AiConfigError("expected an integer", path);
  }
  if (minimum !== void 0 && value < minimum) {
    throw new AiConfigError(`expected an integer greater than or equal to ${minimum}`, path);
  }
  return value;
}
function expectSafeInteger(value, path, minimum) {
  if (typeof value !== "number" || !Number.isSafeInteger(value)) {
    throw new AiConfigError("expected a safe integer", path);
  }
  if (minimum !== void 0 && value < minimum) {
    throw new AiConfigError(`expected an integer greater than or equal to ${minimum}`, path);
  }
  return value;
}
function expectDelay(value, path, minimum = 0) {
  const delay2 = expectFiniteNumber(value, path, minimum);
  if (delay2 > MAX_TIMER_MS) {
    throw new AiConfigError(`expected a delay no greater than ${MAX_TIMER_MS} milliseconds`, path);
  }
  return delay2;
}
function expectJson(value, path, depth = 0) {
  if (depth > 100) throw new AiConfigError("JSON nesting is too deep", path);
  if (value === null || typeof value === "string" || typeof value === "boolean") return value;
  if (typeof value === "number") {
    if (!Number.isFinite(value)) throw new AiConfigError("expected a finite number", path);
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((item, index) => expectJson(item, `${path}[${index}]`, depth + 1));
  }
  if (isRecord2(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, expectJson(item, joinPath(path, key), depth + 1)])
    );
  }
  throw new AiConfigError("expected a JSON value", path);
}
var CALL_RECORD_LIMIT = 500;
var STORED_RESPONSE_LIMIT = 1e3;
var CONFIG_KEY = "ai.state.config";
var BUDGETS_KEY = "ai.state.budgets";
var VARIANT_HITS_KEY = "ai.state.variantHits";
var CALL_SEQ_KEY = "ai.state.callSeq";
var CALLS_KEY = "ai.state.calls";
var RESPONSES_KEY = "ai.state.responses";
var JOBS_KEY = "ai.state.jobs";
var BATCHES_KEY = "ai.state.batches";
var KEYS_KEY = "ai.state.keys";
var SEEN_MODELS_KEY = "ai.state.seenModels";
var NEXT_ID_KEY = "ai.state.nextId";
var SEED_KEY = "ai.seed";
function isAiConfig(value) {
  return typeof value === "object" && value !== null && "rules" in value;
}
var StoreBackedAiState = class {
  constructor(store) {
    this.store = store;
  }
  liveController = new AbortController();
  liveGeneration = 0;
  liveCallsGeneration = 0;
  liveBatchBytesInFlight = 0;
  read(key, create) {
    const value = this.store.getData(key);
    if (value !== void 0) return value;
    const created = create();
    this.store.setData(key, created);
    return created;
  }
  get config() {
    return this.read(CONFIG_KEY, () => parseConfig(void 0));
  }
  set config(value) {
    this.store.setData(CONFIG_KEY, value);
  }
  get budgets() {
    return this.read(BUDGETS_KEY, () => initialBudgets(this.config));
  }
  set budgets(value) {
    this.store.setData(BUDGETS_KEY, value);
  }
  get variantHits() {
    return this.read(VARIANT_HITS_KEY, () => /* @__PURE__ */ new Map());
  }
  set variantHits(value) {
    this.store.setData(VARIANT_HITS_KEY, value);
  }
  get generation() {
    return this.liveGeneration;
  }
  set generation(value) {
    this.liveGeneration = value;
  }
  get controller() {
    return this.liveController;
  }
  set controller(value) {
    this.liveController = value;
  }
  get callSeq() {
    return this.read(CALL_SEQ_KEY, () => 0);
  }
  set callSeq(value) {
    this.store.setData(CALL_SEQ_KEY, value);
  }
  get callsGeneration() {
    return this.liveCallsGeneration;
  }
  set callsGeneration(value) {
    this.liveCallsGeneration = value;
  }
  get calls() {
    return this.read(CALLS_KEY, () => []);
  }
  set calls(value) {
    this.store.setData(CALLS_KEY, value);
  }
  get responses() {
    return this.read(RESPONSES_KEY, () => /* @__PURE__ */ new Map());
  }
  set responses(value) {
    this.store.setData(RESPONSES_KEY, value);
  }
  get jobs() {
    return this.read(JOBS_KEY, () => /* @__PURE__ */ new Map());
  }
  set jobs(value) {
    this.store.setData(JOBS_KEY, value);
  }
  get batches() {
    return this.read(BATCHES_KEY, () => /* @__PURE__ */ new Map());
  }
  set batches(value) {
    this.store.setData(BATCHES_KEY, value);
  }
  get batchBytesInFlight() {
    return this.liveBatchBytesInFlight;
  }
  set batchBytesInFlight(value) {
    this.liveBatchBytesInFlight = value;
  }
  get keys() {
    return this.read(KEYS_KEY, () => /* @__PURE__ */ new Map());
  }
  set keys(value) {
    this.store.setData(KEYS_KEY, value);
  }
  get seenModels() {
    return this.read(SEEN_MODELS_KEY, () => /* @__PURE__ */ new Set());
  }
  set seenModels(value) {
    this.store.setData(SEEN_MODELS_KEY, value);
  }
  get nextId() {
    return this.read(NEXT_ID_KEY, () => 1);
  }
  set nextId(value) {
    this.store.setData(NEXT_ID_KEY, value);
  }
};
var states = /* @__PURE__ */ new WeakMap();
function getAiState(store) {
  let state = states.get(store);
  if (!state) {
    state = new StoreBackedAiState(store);
    states.set(store, state);
  }
  return state;
}
function setSeedConfig(store, config) {
  store.setData(SEED_KEY, structuredClone(config));
}
function getSeedConfig(store) {
  const seed = store.getData(SEED_KEY);
  return isAiConfig(seed) ? seed : parseConfig(void 0);
}
function setAiConfig(state, config) {
  state.config = config;
  state.budgets = initialBudgets(config);
  state.variantHits = /* @__PURE__ */ new Map();
}
function resetAiState(store, config) {
  const state = getAiState(store);
  state.generation += 1;
  state.controller.abort();
  state.controller = new AbortController();
  setAiConfig(state, structuredClone(config));
  state.callSeq = 0;
  state.callsGeneration += 1;
  state.calls = [];
  state.responses.clear();
  state.jobs.clear();
  state.batches.clear();
  state.keys = seedApiKeys(config);
  state.seenModels.clear();
  state.nextId = 1;
  return state;
}
function nextId(state) {
  return state.nextId++;
}
function takeCallSeq(state) {
  const seq = state.callSeq + 1;
  state.callSeq = seq;
  return seq;
}
function isCurrentGeneration(state, stamp) {
  return stamp.generation === state.generation;
}
function beginRequest(state, clientSignal) {
  const controller = new AbortController();
  const generation = state.generation;
  const callsGeneration = state.callsGeneration;
  const generationSignal = state.controller.signal;
  const abort = () => controller.abort();
  const link = (signal) => {
    if (!signal) return;
    if (signal.aborted) controller.abort();
    else signal.addEventListener("abort", abort, { once: true });
  };
  link(generationSignal);
  link(clientSignal);
  let disposed = false;
  return {
    generation,
    callsGeneration,
    signal: controller.signal,
    dispose() {
      if (disposed) return;
      disposed = true;
      generationSignal.removeEventListener("abort", abort);
      clientSignal?.removeEventListener("abort", abort);
    }
  };
}
function recordCall(state, call, stamp) {
  if (stamp.generation !== state.generation || stamp.callsGeneration !== state.callsGeneration) return false;
  state.calls.push(call);
  if (state.calls.length > CALL_RECORD_LIMIT) {
    state.calls.splice(0, state.calls.length - CALL_RECORD_LIMIT);
  }
  return true;
}
function settleCall(state, call, stamp, delivery) {
  if (stamp.generation !== state.generation || stamp.callsGeneration !== state.callsGeneration) return;
  call.delivery = delivery;
}
function clearCalls(state) {
  state.calls = [];
  state.callsGeneration += 1;
}
function earliestStop(text2, sequences) {
  let found;
  for (const sequence of sequences) {
    const at = text2.indexOf(sequence);
    if (at !== -1 && (found === void 0 || at < found.at)) found = { at, sequence };
  }
  return found;
}
function applyStop(events, stop) {
  const sequences = (stop ?? []).filter((sequence) => sequence !== "");
  const hit = earliestStop(events.map((event) => event.type === "text" ? event.text : "").join(""), sequences);
  if (hit === void 0) return { events, ending: { kind: "complete" } };
  const kept = [];
  let before = 0;
  for (const event of events) {
    if (event.type !== "text") {
      kept.push(event);
      continue;
    }
    const end = before + event.text.length;
    if (hit.at < end) {
      const text2 = event.text.slice(0, hit.at - before);
      if (text2 !== "") kept.push({ ...event, text: text2 });
      break;
    }
    kept.push(event);
    before = end;
  }
  return { events: kept, ending: { kind: "stop_sequence", sequence: hit.sequence } };
}
function withoutLoneHighSurrogate(text2) {
  const last = text2.charCodeAt(text2.length - 1);
  return last >= 55296 && last <= 56319 ? text2.slice(0, -1) : text2;
}
function applyCap(events, maxOutputTokens) {
  if (maxOutputTokens === void 0) return { events, capped: false };
  const kept = [];
  let left = maxOutputTokens;
  for (const event of events) {
    const cost = eventTokens(event);
    if (cost <= left) {
      kept.push(event);
      left -= cost;
      continue;
    }
    if (event.type !== "tool_call") {
      const prefix = withoutLoneHighSurrogate(eventText(event).slice(0, left * 4));
      if (prefix !== "") {
        kept.push(event.type === "object" ? { type: "text", text: prefix } : { ...event, text: prefix });
      }
    }
    return { events: kept, capped: true };
  }
  return { events: kept, capped: false };
}
function applyLimits(request, events) {
  const stopped = applyStop(events, request.stop);
  const capped = applyCap(stopped.events, request.maxOutputTokens);
  if (capped.capped) return { events: capped.events, ending: { kind: "max_tokens" } };
  return { events: capped.events, ending: stopped.ending };
}
function finishOf(events, ending, override) {
  if (override !== void 0) return override;
  if (ending.kind === "max_tokens") return "length";
  if (events.some((event) => event.type === "tool_call")) return "tool_calls";
  if (events.some((event) => event.type === "refusal")) return "refusal";
  return "stop";
}
function replyOf(request, events, finish, reasoningField) {
  const limited = applyLimits(request, events);
  const reply = {
    events: limited.events,
    finish: finishOf(limited.events, limited.ending, finish),
    usage: estimateUsage(request, limited.events),
    ...reasoningField === void 0 ? {} : { reasoningField }
  };
  return limited.ending.kind === "stop_sequence" ? { ...reply, stopSequence: limited.ending.sequence } : reply;
}
function applyVariant(rule, state) {
  const variants = rule.variants;
  if (!variants || variants.length === 0) return rule;
  const hits = state.variantHits;
  const hit = hits.get(rule.id) ?? 0;
  hits.set(rule.id, hit + 1);
  return composeRule(rule, variants[variantIndex(state.config.random.seed, rule.id, hit, variants.length)]);
}
function applyBranch(rule, request) {
  if (!rule.onResult) return rule;
  return composeRule(rule, resultBranch(rule, currentTurn(request)));
}
function composeRule(rule, body) {
  if (!body) return rule;
  const finish = body.finish ?? rule.finish;
  const fault = body.fault ?? rule.fault;
  const timing = rule.timing || body.timing ? { ...rule.timing, ...body.timing } : void 0;
  return {
    id: rule.id,
    match: rule.match,
    ...rule.times === void 0 ? {} : { times: rule.times },
    ...body.reply === void 0 ? {} : { reply: body.reply },
    ...body.error === void 0 ? {} : { error: body.error },
    ...finish === void 0 ? {} : { finish },
    ...timing === void 0 ? {} : { timing },
    ...fault === void 0 ? {} : { fault },
    ...rule.reasoningField === void 0 ? {} : { reasoningField: rule.reasoningField }
  };
}
function idFactory(state) {
  return (prefix) => `${prefix}_${nextId(state)}`;
}
function decide(store, request) {
  const state = getAiState(store);
  const makeId = idFactory(state);
  const match = matchRule(state.config, state.budgets, request);
  if ("rule" in match) {
    const { snapshot } = match;
    const rule = applyBranch(applyVariant(match.rule, state), request);
    if (rule.error) return { kind: "error", matched: snapshot, failure: rule.error };
    return {
      kind: "reply",
      matched: snapshot,
      timing: { ...state.config.timing, ...rule.timing },
      ...rule.fault ? { fault: rule.fault } : {},
      reply: replyOf(
        request,
        ruleEvents(rule, request, () => makeId(toolCallPrefix(request))),
        rule.finish,
        rule.reasoningField
      )
    };
  }
  const harness = harnessReply(request, state.config.harness);
  if (harness) {
    return {
      kind: "reply",
      matched: { default: harness.kind },
      timing: { ...state.config.timing },
      reply: replyOf(request, harness.events)
    };
  }
  if (state.config.strict) {
    const ruleIds = state.config.rules.map((rule) => rule.id);
    return { kind: "error", matched: null, failure: strictMissFailure(request, match.exhausted, ruleIds) };
  }
  const { kind, events } = defaultEvents(request, makeId);
  return {
    kind: "reply",
    matched: { default: kind },
    timing: { ...state.config.timing },
    reply: replyOf(request, events)
  };
}
function decideMedia(store, request, sample) {
  const state = getAiState(store);
  const match = matchRule(state.config, state.budgets, request);
  if ("rule" in match) {
    const rule = applyVariant(match.rule, state);
    if (rule.error) return { kind: "error", matched: match.snapshot, failure: rule.error };
    return {
      kind: "reply",
      matched: match.snapshot,
      timing: { ...state.config.timing, ...rule.timing },
      ...rule.reply ? { events: rule.reply } : {},
      ...rule.fault ? { fault: rule.fault } : {}
    };
  }
  if (state.config.strict) {
    const ruleIds = state.config.rules.map((rule) => rule.id);
    return { kind: "error", matched: null, failure: strictMissFailure(request, match.exhausted, ruleIds, sample) };
  }
  return { kind: "reply", matched: { default: "generated" }, timing: { ...state.config.timing } };
}
var BATCH_LIMIT = 1e3;
var BATCH_RESULT_BYTES_LIMIT = 64 * 1024 * 1024;
var MAX_BATCH_REQUESTS = 1e5;
var BATCH_BUDGET_MS = 5e3;
var BATCH_CHUNK_SIZE = 25;
var BATCH_SLOW_ITEM_MS = 50;
var CUSTOM_ID = /^[a-zA-Z0-9_-]{1,64}$/;
var DAY_SECONDS = 24 * 60 * 60;
function anthropicExtraRoute(method, path) {
  if (method === "POST" && hasSuffix(path, "/messages/count_tokens")) return { kind: "count" };
  if (method === "POST" && hasSuffix(path, "/messages/batches")) return { kind: "batch-create" };
  const results = /\/messages\/batches\/([^/]+)\/results$/.exec(path);
  if (method === "GET" && results?.[1]) return { kind: "batch-results", id: results[1] };
  const item = /\/messages\/batches\/([^/]+)$/.exec(path);
  if (method === "GET" && item?.[1]) return { kind: "batch-retrieve", id: item[1] };
  return void 0;
}
async function handleAnthropicExtra(c, store, state, route, path, origin) {
  if (route.kind === "batch-retrieve") return retrieveBatch(state, route.id);
  if (route.kind === "batch-results") return batchResults(state, route.id);
  const scope = beginRequest(state, c.req.raw.signal);
  const stamp = { generation: scope.generation, callsGeneration: scope.callsGeneration };
  try {
    if (route.kind === "count") return await countTokens(c, state, path, stamp);
    return await createBatch(c, store, state, path, origin, stamp, scope.signal);
  } finally {
    scope.dispose();
  }
}
async function countTokens(c, state, path, stamp) {
  let body;
  try {
    body = await readJson(c);
  } catch (error) {
    return recordedFailure(state, path, body, error, stamp);
  }
  if (!isCurrentGeneration(state, stamp)) throw staleStateError();
  let decoded;
  try {
    decoded = decodeMessages(body, { requireMaxTokens: false });
  } catch (error) {
    return recordedFailure(state, path, body, error, stamp);
  }
  decoded.request.stream = false;
  rememberModel(state, decoded.request.model);
  const injected = takeCountingError(state.config, state.budgets, state.variantHits, decoded.request);
  const call = openCall(state, path, decoded.request);
  if (injected.kind === "error") {
    call.matched = injected.matched;
    call.status = injected.failure.status;
    recordCall(state, call, stamp);
    return errorResponse(injected.failure, call.seq);
  }
  if (injected.kind === "none" && state.config.strict) {
    const failure = strictMissFailure(
      decoded.request,
      injected.exhausted,
      state.config.rules.map((rule) => rule.id)
    );
    call.status = failure.status;
    recordCall(state, call, stamp);
    return errorResponse(failure, call.seq);
  }
  const input = estimateUsage(decoded.request, []).input;
  call.reply = { finish: "stop", summary: `${input} input tokens` };
  recordCall(state, call, stamp);
  return jsonResponse({ input_tokens: input }, 200, call.seq);
}
async function createBatch(c, store, state, path, origin, stamp, signal) {
  let body;
  try {
    body = await readJson(c);
  } catch (error) {
    return recordedFailure(state, path, body, error, stamp);
  }
  if (!isCurrentGeneration(state, stamp)) throw staleStateError();
  let prepared;
  try {
    prepared = prepareBatch(body);
  } catch (error) {
    return recordedFailure(state, path, body, error, stamp);
  }
  const results = openBatchResultLines(state);
  try {
    return await answerBatch(store, state, path, origin, stamp, signal, prepared, results);
  } catch (error) {
    if (error instanceof AiRequestError && error.status === 413 && error.code === "request_too_large") {
      return recordedFailure(state, path, body, error, stamp);
    }
    throw error;
  } finally {
    results.release();
  }
}
async function answerBatch(store, state, path, origin, stamp, signal, prepared, results) {
  const ctx = context(store, state, path, origin);
  const id = ctx.makeId("msgbatch");
  let succeeded = 0;
  let errored = 0;
  const deadline = performance.now() + BATCH_BUDGET_MS;
  let stopped;
  for (let index = 0; index < prepared.length; ) {
    if (!isCurrentGeneration(state, stamp)) throw staleStateError();
    if (stopped === void 0) {
      if (signal.aborted) stopped = abortedFailure();
      else if (performance.now() >= deadline) stopped = budgetFailure();
    }
    if (stopped !== void 0) {
      const failure = stopped;
      const end = Math.min(prepared.length, index + BATCH_CHUNK_SIZE);
      for (; index < end; index += 1) {
        const item2 = prepared[index];
        errored += 1;
        const result = failedBatchItem(state, path, item2, failure, stamp);
        results.push(JSON.stringify({ custom_id: item2.customId, result }));
      }
      if (index < prepared.length) await yieldToEventLoop();
      continue;
    }
    const item = prepared[index];
    const startedAt = performance.now();
    const outcome = await answerBatchItem(store, state, path, item, ctx, stamp);
    if (outcome.kind === "succeeded") succeeded += 1;
    else errored += 1;
    results.push(JSON.stringify({ custom_id: item.customId, result: outcome.result }));
    index += 1;
    const slow = performance.now() - startedAt >= BATCH_SLOW_ITEM_MS;
    if (index < prepared.length && (slow || index % BATCH_CHUNK_SIZE === 0)) {
      await yieldToEventLoop();
    }
  }
  if (!isCurrentGeneration(state, stamp)) throw staleStateError();
  const createdAt = iso(CREATED_AT);
  const batch = {
    id,
    createdAt,
    expiresAt: iso(CREATED_AT + DAY_SECONDS),
    endedAt: createdAt,
    counts: { processing: 0, succeeded, errored, canceled: 0, expired: 0 },
    resultsUrl: `${origin}${path}/${id}/results`,
    lines: results.lines,
    resultBytes: results.bytes
  };
  state.batches.set(id, batch);
  trimStoredBatches(state.batches);
  return jsonResponse(wireBatch(batch), 200, takeCallSeq(state));
}
function prepareBatch(body) {
  if (!isRecord3(body)) throw new AiRequestError("Expected a JSON object body.");
  const raw = body.requests;
  if (!Array.isArray(raw) || raw.length === 0) {
    throw new AiRequestError("Expected a non-empty array of requests.", "requests");
  }
  if (raw.length > MAX_BATCH_REQUESTS) {
    throw new AiRequestError(`Expected at most ${MAX_BATCH_REQUESTS} requests.`, "requests");
  }
  const seen = /* @__PURE__ */ new Set();
  return raw.map((item, index) => {
    const itemPath = `requests.${index}`;
    if (!isRecord3(item)) throw new AiRequestError("Expected a request object.", itemPath);
    const customId = item.custom_id;
    if (typeof customId !== "string" || !CUSTOM_ID.test(customId)) {
      throw new AiRequestError(
        "Expected a custom_id of 1 to 64 letters, numbers, underscores, or hyphens.",
        `${itemPath}.custom_id`
      );
    }
    if (seen.has(customId)) throw new AiRequestError("Expected a unique custom_id.", `${itemPath}.custom_id`);
    seen.add(customId);
    let decoded;
    try {
      decoded = decodeMessages(item.params);
    } catch (error) {
      return {
        customId,
        request: placeholderRequest(item.params),
        failure: prefixedFailure(error, `${itemPath}.params`)
      };
    }
    if (decoded.request.stream) {
      return {
        customId,
        request: decoded.request,
        failure: prefixedFailure(
          new AiRequestError("Batches do not support streaming.", "stream"),
          `${itemPath}.params`
        )
      };
    }
    return { customId, request: decoded.request, decoded };
  });
}
async function answerBatchItem(store, state, path, item, ctx, stamp) {
  if (item.failure) return { kind: "errored", result: failedBatchItem(state, path, item, item.failure, stamp) };
  const call = openCall(state, path, item.request);
  rememberModel(state, item.request.model);
  try {
    const outcome = decide(store, item.request);
    call.matched = outcome.matched;
    if (outcome.kind === "error") {
      call.status = outcome.failure.status;
      recordCall(state, call, stamp);
      return {
        kind: "errored",
        result: { type: "errored", error: messagesCodec.errorBody(outcome.failure, `req_${call.seq}`) }
      };
    }
    call.reply = { finish: outcome.reply.finish, summary: `${item.customId}: ${summaryOf(outcome.reply)}` };
    recordCall(state, call, stamp);
    return {
      kind: "succeeded",
      result: { type: "succeeded", message: messagesCodec.encodeJson(outcome.reply, item.decoded, ctx) }
    };
  } catch (error) {
    const failure = error instanceof AiRequestError ? failureOf(error) : internalFailure(error);
    call.status = failure.status;
    recordCall(state, call, stamp);
    return { kind: "errored", result: { type: "errored", error: messagesCodec.errorBody(failure, `req_${call.seq}`) } };
  }
}
function failedBatchItem(state, path, item, failure, stamp) {
  const call = openCall(state, path, item.request);
  call.status = failure.status;
  recordCall(state, call, stamp);
  return { type: "errored", error: messagesCodec.errorBody(failure, `req_${call.seq}`) };
}
function openBatchResultLines(state) {
  const lines = [];
  let bytes = 0;
  let released = false;
  return {
    lines,
    get bytes() {
      return bytes;
    },
    push(line) {
      const lineBytes = Buffer.byteLength(line, "utf8");
      if (state.batchBytesInFlight + lineBytes > BATCH_RESULT_BYTES_LIMIT) throw batchTooLargeError();
      state.batchBytesInFlight += lineBytes;
      bytes += lineBytes;
      lines.push(line);
    },
    release() {
      if (released) return;
      released = true;
      state.batchBytesInFlight -= bytes;
    }
  };
}
function batchTooLargeError() {
  return new AiRequestError(
    `Batch results being answered exceed the ${BATCH_RESULT_BYTES_LIMIT / (1024 * 1024)} MiB limit. Send a smaller batch, or wait for running batches to finish.`,
    void 0,
    "request_too_large",
    413
  );
}
function storedBatchResultBytes(batch) {
  if (typeof batch.resultBytes === "number" && Number.isFinite(batch.resultBytes)) return batch.resultBytes;
  let bytes = 0;
  for (const line of batch.lines) bytes += Buffer.byteLength(line, "utf8");
  return bytes;
}
function trimStoredBatches(batches) {
  let bytes = 0;
  for (const batch of batches.values()) bytes += storedBatchResultBytes(batch);
  while (batches.size > BATCH_LIMIT || bytes > BATCH_RESULT_BYTES_LIMIT) {
    const oldest = batches.keys().next().value;
    if (oldest === void 0) break;
    const batch = batches.get(oldest);
    batches.delete(oldest);
    if (batch !== void 0) bytes -= storedBatchResultBytes(batch);
  }
}
function yieldToEventLoop() {
  return new Promise((resolve) => {
    setImmediate(resolve);
  });
}
function budgetFailure() {
  return {
    status: 529,
    message: `The batch exceeded its ${BATCH_BUDGET_MS}ms processing budget before this request ran. Send the remaining requests in a smaller batch.`
  };
}
function abortedFailure() {
  return { status: 500, message: "The batch request was aborted before this request ran." };
}
function retrieveBatch(state, rawId) {
  const batch = lookup(state, rawId);
  return jsonResponse(wireBatch(batch), 200, takeCallSeq(state));
}
function batchResults(state, rawId) {
  const batch = lookup(state, rawId);
  const seq = takeCallSeq(state);
  return new Response(batch.lines.join("\n") + "\n", {
    status: 200,
    headers: {
      "content-type": "application/jsonl; charset=utf-8",
      "request-id": `req_${seq}`
    }
  });
}
function lookup(state, rawId) {
  const id = batchId(rawId);
  const batch = state.batches.get(id);
  if (!batch) {
    throw new AiRequestError(`Message Batch with id '${id}' not found.`, "message_batch_id", void 0, 404);
  }
  return batch;
}
function wireBatch(batch) {
  return {
    id: batch.id,
    type: "message_batch",
    processing_status: "ended",
    request_counts: batch.counts,
    ended_at: batch.endedAt,
    created_at: batch.createdAt,
    expires_at: batch.expiresAt,
    archived_at: null,
    cancel_initiated_at: null,
    results_url: batch.resultsUrl
  };
}
function context(store, state, path, origin) {
  return {
    store,
    state,
    path,
    origin,
    makeId(prefix) {
      return `${prefix}_${nextId(state)}`;
    }
  };
}
function openCall(state, path, request) {
  const call = {
    seq: takeCallSeq(state),
    time: (/* @__PURE__ */ new Date()).toISOString(),
    format: "anthropic-messages",
    path,
    model: request.model,
    stream: false,
    messages: request.messages,
    tools: request.tools.map((tool) => tool.name),
    toolChoice: request.toolChoice,
    references: request.references,
    store: false,
    matched: null,
    status: 200,
    fault: "none",
    delivery: "completed",
    warnings: request.warnings
  };
  if (request.output) {
    call.outputSchema = request.output.kind === "json_schema" ? request.output.name ?? "schema" : "json_object";
  }
  return call;
}
function recordedFailure(state, path, body, error, stamp) {
  const failure = error instanceof AiRequestError ? failureOf(error) : internalFailure(error);
  const call = openCall(state, path, placeholderRequest(body));
  call.status = failure.status;
  recordCall(state, call, stamp);
  return errorResponse(failure, call.seq);
}
function placeholderRequest(body) {
  const model = isRecord3(body) && typeof body.model === "string" ? body.model : "";
  return {
    format: "anthropic-messages",
    model,
    messages: [],
    tools: [],
    toolChoice: "auto",
    parallelToolCalls: true,
    stream: false,
    reasoning: false,
    store: false,
    references: [],
    warnings: []
  };
}
function errorResponse(failure, seq) {
  const headers = new Headers(failure.headers);
  const requestId = headers.get("request-id") ?? `req_${seq}`;
  headers.set("request-id", requestId);
  return Response.json(messagesCodec.errorBody(failure, requestId), { status: failure.status, headers });
}
function jsonResponse(value, status, seq) {
  return Response.json(value, { status, headers: { "request-id": `req_${seq}` } });
}
function failureOf(error) {
  return {
    status: error.status,
    message: error.message,
    ...error.param === void 0 ? {} : { param: error.param },
    ...error.code === void 0 ? {} : { code: error.code }
  };
}
function internalFailure(error) {
  console.error("[ai]", error);
  return { status: 500, message: error instanceof Error ? error.message : "Internal Server Error" };
}
function staleStateError() {
  return new AiRequestError(
    "The emulator state was reset while this request was in progress.",
    void 0,
    "state_reset",
    409
  );
}
function prefixedFailure(error, prefix) {
  const failure = error instanceof AiRequestError ? failureOf(error) : internalFailure(error);
  return { ...failure, param: failure.param === void 0 ? prefix : `${prefix}.${failure.param}` };
}
function summaryOf(reply) {
  const text2 = reply.events.map((event) => {
    if (event.type === "text" || event.type === "reasoning" || event.type === "refusal") return event.text;
    if (event.type === "object") return JSON.stringify(event.value);
    return `${event.name}(${event.arguments})`;
  }).join(" ").replace(/\s+/g, " ").trim();
  return text2.length > 180 ? `${text2.slice(0, 177)}...` : text2;
}
function rememberModel(state, model) {
  state.seenModels.add(model);
  while (state.seenModels.size > 1e3) {
    const oldest = state.seenModels.values().next().value;
    if (oldest === void 0) break;
    state.seenModels.delete(oldest);
  }
}
function batchId(raw) {
  try {
    return decodeURIComponent(raw);
  } catch {
    throw new AiRequestError("Malformed message batch id.", "message_batch_id", "invalid_id");
  }
}
function iso(seconds2) {
  return new Date(seconds2 * 1e3).toISOString();
}
function hasSuffix(path, suffix) {
  return path === suffix || path.endsWith(suffix);
}
async function readJson(c) {
  const text2 = await c.req.text();
  try {
    return JSON.parse(text2);
  } catch {
    throw new AiRequestError("Request body must be valid JSON.", void 0, "invalid_json");
  }
}
function isRecord3(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
var FORMAT2 = "gateway";
var MAX_FILE_BYTES = 512e6;
var ERROR_TYPES2 = {
  400: "invalid_request_error",
  401: "authentication_error",
  403: "forbidden",
  404: "not_found",
  424: "failed_dependency",
  429: "rate_limit_exceeded"
};
var FINISH_REASONS2 = {
  stop: "stop",
  tool_calls: "tool-calls",
  length: "length",
  refusal: "content-filter",
  content_filter: "content-filter"
};
function isRecord4(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function fail4(message, param, code) {
  throw new AiRequestError(message, param, code);
}
function expectString3(value, path, nonEmpty = false) {
  if (typeof value !== "string") fail4("Expected a string.", path);
  if (nonEmpty && value.length === 0) fail4("Expected a non-empty string.", path);
  return value;
}
function expectArray(value, path) {
  if (!Array.isArray(value)) fail4("Expected an array.", path);
  return value;
}
function gatewayErrorBody(failure, requestId) {
  const type = failure.type ?? ERROR_TYPES2[failure.status] ?? (failure.status >= 500 ? "internal_server_error" : "invalid_request_error");
  return {
    error: { message: failure.message, type, param: failure.param ?? null, code: failure.code ?? null },
    generationId: `gen_${requestId}`
  };
}
function gatewayModel(ctx, header = "ai-model-id") {
  const model = ctx.headers?.get(header);
  if (!model) fail4(`Missing ${header} header.`, header);
  return model;
}
function gatewayMetadata(model, generationId) {
  const provider = model.includes("/") ? model.slice(0, model.indexOf("/")) : model;
  return {
    gateway: {
      routing: { originalModelId: model, resolvedProvider: provider, canonicalSlug: model, finalProvider: provider },
      cost: "0",
      marketCost: "0",
      generationId
    }
  };
}
function urlFile(url, mediaType, path, name) {
  const inline = typeof url === "string" ? /^data:([^;,]*)(?:;[^,]*)?;base64,(.*)$/s.exec(url) : null;
  if (inline) return inlineFilePart(inline[2], inline[1] || mediaType, path, MAX_FILE_BYTES, name);
  return {
    type: "file",
    mediaType,
    ...name === void 0 ? {} : { name },
    source: "url",
    ref: redactedReference(url, path)
  };
}
function gatewayFile(data, requested, path, name) {
  const mediaType = requested.includes("/") ? requested : `${requested}/*`;
  if (typeof data === "string" && data.includes(":")) return urlFile(data, mediaType, path, name);
  if (typeof data === "string") return inlineFilePart(data, mediaType, path, MAX_FILE_BYTES, name);
  if (!isRecord4(data)) fail4("Expected file data.", path);
  switch (data.type) {
    case "data":
      return inlineFilePart(expectString3(data.data, `${path}.data`), mediaType, `${path}.data`, MAX_FILE_BYTES, name);
    case "url":
      return urlFile(data.url, mediaType, `${path}.url`, name);
    case "reference":
      return { type: "file", mediaType, ...name === void 0 ? {} : { name }, source: "file_id" };
    case "text": {
      const text2 = expectString3(data.text, `${path}.text`);
      return inlineFilePart(Buffer.from(text2).toString("base64"), mediaType, path, MAX_FILE_BYTES, name);
    }
    default:
      return fail4("Expected file data of type data, url, reference, or text.", `${path}.type`);
  }
}
function filePart(part, path) {
  const mediaType = expectString3(part.mediaType, `${path}.mediaType`, true);
  const name = part.filename === void 0 ? void 0 : expectString3(part.filename, `${path}.filename`);
  return gatewayFile(part.data, mediaType, `${path}.data`, name);
}
function toolResultFile(item, path) {
  const mediaType = typeof item.mediaType === "string" ? item.mediaType : "application/octet-stream";
  switch (item.type) {
    case "file":
    case "file-data":
    case "image-data":
    case "media":
      return gatewayFile(item.data, mediaType, `${path}.data`);
    case "file-url":
    case "image-url":
      return gatewayFile({ type: "url", url: item.url }, mediaType, `${path}.url`);
    default:
      return void 0;
  }
}
function toolResultFiles(output, path) {
  if (!isRecord4(output) || output.type !== "content" || !Array.isArray(output.value)) return [];
  return output.value.flatMap((item, index) => {
    const file = isRecord4(item) ? toolResultFile(item, `${path}.value[${index}]`) : void 0;
    return file ? [file] : [];
  });
}
function toolOutput(output, path) {
  if (!isRecord4(output)) fail4("Expected a tool result output.", path);
  switch (output.type) {
    case "text":
      return { output: expectString3(output.value, `${path}.value`) };
    case "json":
      return { output: JSON.stringify(output.value) };
    case "error-text":
      return { output: expectString3(output.value, `${path}.value`), isError: true };
    case "error-json":
      return { output: JSON.stringify(output.value), isError: true };
    case "execution-denied":
      return { output: typeof output.reason === "string" ? output.reason : "Tool execution denied.", isError: true };
    case "content":
      return {
        output: expectArray(output.value, `${path}.value`).map((item) => isRecord4(item) && item.type === "text" && typeof item.text === "string" ? item.text : "").join("")
      };
    default:
      return fail4("Expected a tool result output type.", `${path}.type`);
  }
}
function contentPart(part, role, path) {
  if (!isRecord4(part)) fail4("Expected a content part.", path);
  switch (part.type) {
    case "text":
      if (role === "tool") break;
      return [{ type: "text", text: expectString3(part.text, `${path}.text`) }];
    case "reasoning":
      if (role !== "assistant") break;
      return [];
    case "file":
      if (role === "tool") break;
      return [filePart(part, path)];
    case "reasoning-file":
    case "custom":
    case "tool-approval-response":
      return [];
    case "tool-call":
      if (role !== "assistant") break;
      return [
        {
          type: "tool_call",
          id: expectString3(part.toolCallId, `${path}.toolCallId`, true),
          name: expectString3(part.toolName, `${path}.toolName`, true),
          arguments: typeof part.input === "string" ? part.input : JSON.stringify(part.input ?? {})
        }
      ];
    case "tool-result":
      if (role !== "assistant" && role !== "tool") break;
      return [
        ...toolResultFiles(part.output, `${path}.output`),
        {
          type: "tool_result",
          id: expectString3(part.toolCallId, `${path}.toolCallId`, true),
          name: expectString3(part.toolName, `${path}.toolName`, true),
          ...toolOutput(part.output, `${path}.output`)
        }
      ];
  }
  return fail4(`Unsupported ${role} content part "${String(part.type)}".`, `${path}.type`);
}
function decodeMessage2(raw, index) {
  const path = `prompt[${index}]`;
  if (!isRecord4(raw)) fail4("Expected a message object.", path);
  const role = raw.role;
  if (role === "system") return { role, parts: [{ type: "text", text: expectString3(raw.content, `${path}.content`) }] };
  if (role !== "user" && role !== "assistant" && role !== "tool") {
    fail4(`Unsupported message role "${String(role)}".`, `${path}.role`);
  }
  const parts = expectArray(raw.content, `${path}.content`).flatMap(
    (part, at) => contentPart(part, role, `${path}.content[${at}]`)
  );
  return { role, parts };
}
function decodeTools2(raw) {
  if (raw === void 0 || raw === null) return [];
  return expectArray(raw, "tools").map((tool, index) => {
    const at = `tools[${index}]`;
    if (!isRecord4(tool)) fail4("Expected a tool object.", at);
    if (tool.type !== "function") {
      throw new AiRequestError(`Unsupported tool type "${String(tool.type)}".`, `${at}.type`, "unsupported_feature");
    }
    const schema = tool.inputSchema;
    if (schema !== void 0 && typeof schema !== "boolean" && !isRecord4(schema)) {
      fail4("Expected a JSON Schema object.", `${at}.inputSchema`);
    }
    return {
      name: expectString3(tool.name, `${at}.name`, true),
      ...tool.description === void 0 ? {} : { description: expectString3(tool.description, `${at}.description`) },
      ...schema === void 0 ? {} : { parameters: schema },
      ...tool.strict === true ? { strict: true } : {}
    };
  });
}
function decodeToolChoice2(raw, hasTools) {
  if (raw === void 0 || raw === null) return hasTools ? "auto" : "none";
  if (!isRecord4(raw)) fail4("Expected a tool choice.", "toolChoice");
  if (raw.type === "auto" || raw.type === "none" || raw.type === "required") return raw.type;
  if (raw.type === "tool") return { name: expectString3(raw.toolName, "toolChoice.toolName", true) };
  return fail4("Expected a tool choice of auto, none, required, or tool.", "toolChoice.type");
}
function decodeOutput2(raw) {
  if (raw === void 0 || raw === null) return void 0;
  if (!isRecord4(raw)) fail4("Expected a responseFormat object.", "responseFormat");
  if (raw.type === "text") return void 0;
  if (raw.type !== "json") fail4("Expected a responseFormat of text or json.", "responseFormat.type");
  if (raw.schema === void 0) return { kind: "json_object" };
  if (typeof raw.schema !== "boolean" && !isRecord4(raw.schema))
    fail4("Expected a JSON Schema.", "responseFormat.schema");
  return {
    kind: "json_schema",
    ...raw.name === void 0 ? {} : { name: expectString3(raw.name, "responseFormat.name", true) },
    schema: raw.schema
  };
}
function decodeLanguage(body, ctx) {
  if (!isRecord4(body)) fail4("Expected a JSON object request body.", "body");
  const model = gatewayModel(ctx, "ai-language-model-id");
  const prompt = expectArray(body.prompt, "prompt");
  if (prompt.length === 0) fail4("Expected a non-empty prompt.", "prompt");
  const messages = prompt.map((message, index) => decodeMessage2(message, index));
  const tools = decodeTools2(body.tools);
  assertToolsSupported(model, tools, (index) => `tools[${index}].inputSchema`);
  const output = decodeOutput2(body.responseFormat);
  const maxOutputTokens = body.maxOutputTokens;
  if (maxOutputTokens !== void 0 && (typeof maxOutputTokens !== "number" || !Number.isInteger(maxOutputTokens))) {
    fail4("Expected an integer.", "maxOutputTokens");
  }
  const stop = body.stopSequences === void 0 ? void 0 : expectArray(body.stopSequences, "stopSequences").map(
    (value, index) => expectString3(value, `stopSequences[${index}]`)
  );
  const reasoning = body.reasoning;
  if (reasoning !== void 0 && typeof reasoning !== "string") fail4("Expected a string.", "reasoning");
  const request = {
    format: FORMAT2,
    model,
    messages,
    tools,
    toolChoice: decodeToolChoice2(body.toolChoice, tools.length > 0),
    parallelToolCalls: true,
    stream: ctx.headers?.get("ai-language-model-streaming") === "true",
    ...output === void 0 ? {} : { output },
    reasoning: reasoning !== void 0 && reasoning !== "none" && reasoning !== "provider-default",
    ...maxOutputTokens === void 0 ? {} : { maxOutputTokens },
    ...stop === void 0 ? {} : { stop },
    store: false,
    references: [],
    warnings: []
  };
  return { request, extras: {} };
}
function finishOf2(reply) {
  return { unified: FINISH_REASONS2[reply.finish], raw: reply.finish };
}
function usageOf2(reply) {
  const { input, output, reasoning } = reply.usage;
  return {
    inputTokens: { total: input, noCache: input, cacheRead: 0, cacheWrite: 0 },
    outputTokens: { total: output, text: output - reasoning, reasoning }
  };
}
function encodeJson2(reply, decoded, ctx) {
  const content = reply.events.map((event) => {
    switch (event.type) {
      case "reasoning":
        return { type: "reasoning", text: event.text };
      case "text":
      case "refusal":
        return { type: "text", text: event.text };
      case "object":
        return { type: "text", text: JSON.stringify(event.value) };
      case "tool_call":
        return { type: "tool-call", toolCallId: event.id, toolName: event.name, input: event.arguments };
    }
  });
  return {
    content,
    finishReason: finishOf2(reply),
    usage: usageOf2(reply),
    providerMetadata: gatewayMetadata(decoded.request.model, ctx.makeId("gen")),
    warnings: []
  };
}
function streamFrames2(reply, decoded, ctx) {
  const metadata = gatewayMetadata(decoded.request.model, ctx.makeId("gen"));
  const frames = [
    { data: { type: "stream-start", warnings: [] } },
    {
      data: {
        type: "response-metadata",
        id: ctx.makeId("resp"),
        modelId: decoded.request.model,
        timestamp: new Date(CREATED_AT * 1e3).toISOString()
      }
    }
  ];
  let first = true;
  const start = (part) => {
    if (!first) return part;
    first = false;
    return { ...part, providerMetadata: metadata };
  };
  reply.events.forEach((event, index) => {
    const id = String(index);
    if (event.type === "tool_call") {
      frames.push({ data: start({ type: "tool-input-start", id: event.id, toolName: event.name }) });
      for (const delta of jsonChunks(event.arguments)) {
        frames.push({ data: { type: "tool-input-delta", id: event.id, delta }, content: delta });
      }
      frames.push({ data: { type: "tool-input-end", id: event.id } });
      frames.push({
        data: { type: "tool-call", toolCallId: event.id, toolName: event.name, input: event.arguments }
      });
      return;
    }
    const kind = event.type === "reasoning" ? "reasoning" : "text";
    const text2 = event.type === "object" ? JSON.stringify(event.value) : event.text;
    frames.push({ data: start({ type: `${kind}-start`, id }) });
    for (const delta of event.type === "object" ? jsonChunks(text2) : textChunks(text2)) {
      frames.push({ data: { type: `${kind}-delta`, id, delta }, content: delta });
    }
    frames.push({ data: { type: `${kind}-end`, id } });
  });
  frames.push({
    data: { type: "finish", finishReason: finishOf2(reply), usage: usageOf2(reply), providerMetadata: metadata }
  });
  return frames;
}
var gatewayCodec = {
  format: FORMAT2,
  decode: decodeLanguage,
  encodeJson: encodeJson2,
  streamFrames: streamFrames2,
  errorBody: gatewayErrorBody
};
var AUDIO_MEDIA_TYPES = {
  mp3: "audio/mpeg",
  wav: "audio/wav",
  pcm: "audio/pcm",
  flac: "audio/flac",
  opus: "audio/ogg",
  aac: "audio/aac",
  ulaw: "audio/basic",
  alaw: "audio/x-alaw-basic"
};
var SILENT_AAC_24K = Uint8Array.from([255, 241, 88, 64, 1, 127, 252, 1, 24, 32, 7]);
var SILENT_OPUS = Uint8Array.from([248, 255, 254]);
var MAX_SPEECH_SECONDS = 600;
function speechSeconds(text2, speed = 1) {
  return Math.min(MAX_SPEECH_SECONDS, Math.max(0.5, Math.round(text2.length / 15 / speed * 100) / 100));
}
function renderAudio(format, shape) {
  const samples = Math.max(1, Math.round(shape.seconds * shape.sampleRate));
  switch (format) {
    case "pcm":
      return new Uint8Array(samples * 2);
    case "wav":
      return wav(samples, shape.sampleRate);
    case "mp3":
      return mp3(shape);
    case "flac":
      return flac(samples, shape.sampleRate);
    case "opus":
      return opus(shape.seconds);
    case "aac":
      return repeat(SILENT_AAC_24K, Math.max(1, Math.ceil(shape.seconds * 24e3 / 1024)));
    case "ulaw":
      return new Uint8Array(samples).fill(255);
    case "alaw":
      return new Uint8Array(samples).fill(213);
  }
}
function audioSeconds(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (bytes.length >= 44 && ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 12) === "WAVE") {
    let at = 12;
    let byteRate = 0;
    while (at + 8 <= bytes.length) {
      const id = ascii(bytes, at, at + 4);
      const size = view.getUint32(at + 4, true);
      if (id === "fmt " && at + 16 <= bytes.length) byteRate = view.getUint32(at + 16, true);
      if (id === "data" && byteRate > 0)
        return Math.round(Math.min(size, bytes.length - at - 8) / byteRate * 100) / 100;
      at += 8 + size + size % 2;
    }
  }
  return Math.max(0.5, Math.round(bytes.length / 16e3 * 100) / 100);
}
function ascii(bytes, start, end) {
  return String.fromCharCode(...bytes.subarray(start, end));
}
function repeat(frame, count2) {
  const out = new Uint8Array(frame.length * count2);
  for (let index = 0; index < count2; index += 1) out.set(frame, index * frame.length);
  return out;
}
function wavFromPcm(pcm, sampleRate) {
  const out = new Uint8Array(44 + pcm.length);
  const view = new DataView(out.buffer);
  out.set(new TextEncoder().encode("RIFF"), 0);
  view.setUint32(4, 36 + pcm.length, true);
  out.set(new TextEncoder().encode("WAVEfmt "), 8);
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  out.set(new TextEncoder().encode("data"), 36);
  view.setUint32(40, pcm.length, true);
  out.set(pcm, 44);
  return out;
}
function wav(samples, sampleRate) {
  return wavFromPcm(new Uint8Array(samples * 2), sampleRate);
}
var MP3_RATES = {
  44100: { version: 1, index: 0 },
  48e3: { version: 1, index: 1 },
  32e3: { version: 1, index: 2 },
  22050: { version: 2, index: 0 },
  24e3: { version: 2, index: 1 },
  16e3: { version: 2, index: 2 }
};
function mp3({ seconds: seconds2, sampleRate }) {
  const rate = MP3_RATES[sampleRate] ? sampleRate : 24e3;
  const { version, index } = MP3_RATES[rate];
  const frame = new Uint8Array(Math.floor((version === 1 ? 144 : 72) * (version === 1 ? 128e3 : 32e3) / rate));
  frame.set([255, version === 1 ? 251 : 243, (version === 1 ? 9 : 4) << 4 | index << 2, 196]);
  return repeat(frame, Math.max(1, Math.ceil(seconds2 * rate / (version === 1 ? 1152 : 576))));
}
function crc8(bytes) {
  let crc = 0;
  for (const byte of bytes) {
    crc ^= byte;
    for (let bit = 0; bit < 8; bit += 1) crc = crc & 128 ? (crc << 1 ^ 7) & 255 : crc << 1 & 255;
  }
  return crc;
}
function crc16(bytes) {
  let crc = 0;
  for (const byte of bytes) {
    crc ^= byte << 8;
    for (let bit = 0; bit < 8; bit += 1) crc = crc & 32768 ? (crc << 1 ^ 32773) & 65535 : crc << 1 & 65535;
  }
  return crc;
}
function utf8Number(value) {
  if (value < 128) return [value];
  if (value < 2048) return [192 | value >> 6, 128 | value & 63];
  if (value < 65536) return [224 | value >> 12, 128 | value >> 6 & 63, 128 | value & 63];
  return [240 | value >> 18, 128 | value >> 12 & 63, 128 | value >> 6 & 63, 128 | value & 63];
}
function flac(samples, sampleRate) {
  const block = 4096;
  const info = new Uint8Array(34);
  const view = new DataView(info.buffer);
  view.setUint16(0, block);
  view.setUint16(2, block);
  const packed = BigInt(sampleRate) << 44n | 0n << 41n | 15n << 36n | BigInt(samples);
  view.setBigUint64(10, packed);
  const out = [...new TextEncoder().encode("fLaC"), 128, 0, 0, 34, ...info];
  for (let frame = 0, start = 0; start < samples; frame += 1, start += block) {
    const size = Math.min(block, samples - start);
    const header = [255, 248, 112, 8, ...utf8Number(frame), size - 1 >> 8, size - 1 & 255];
    header.push(crc8(header));
    const body = [...header, 0, 0, 0];
    const crc = crc16(body);
    out.push(...body, crc >> 8, crc & 255);
  }
  return Uint8Array.from(out);
}
var OGG_CRC_TABLE = Array.from({ length: 256 }, (_, index) => {
  let crc = index << 24;
  for (let bit = 0; bit < 8; bit += 1) crc = crc & 2147483648 ? crc << 1 ^ 79764919 : crc << 1;
  return crc >>> 0;
});
function oggPage(packets, flags, granule, sequence) {
  const lacing = [];
  for (const packet of packets) {
    for (let left = packet.length; ; left -= 255) {
      lacing.push(Math.min(left, 255));
      if (left < 255) break;
    }
  }
  const body = packets.reduce((sum, packet) => sum + packet.length, 0);
  const page = new Uint8Array(27 + lacing.length + body);
  const view = new DataView(page.buffer);
  page.set(new TextEncoder().encode("OggS"), 0);
  page[5] = flags;
  view.setBigUint64(6, granule, true);
  view.setUint32(14, 6647157, true);
  view.setUint32(18, sequence, true);
  page[26] = lacing.length;
  page.set(lacing, 27);
  let at = 27 + lacing.length;
  for (const packet of packets) {
    page.set(packet, at);
    at += packet.length;
  }
  let crc = 0;
  for (const byte of page) crc = (crc << 8 ^ OGG_CRC_TABLE[(crc >>> 24 ^ byte) & 255]) >>> 0;
  view.setUint32(22, crc, true);
  return page;
}
function opus(seconds2) {
  const head2 = new Uint8Array(19);
  head2.set(new TextEncoder().encode("OpusHead"), 0);
  head2[8] = 1;
  head2[9] = 1;
  new DataView(head2.buffer).setUint16(10, 312, true);
  new DataView(head2.buffer).setUint32(12, 48e3, true);
  const vendor = new TextEncoder().encode("emulate");
  const tags = new Uint8Array(8 + 4 + vendor.length + 4);
  tags.set(new TextEncoder().encode("OpusTags"), 0);
  new DataView(tags.buffer).setUint32(8, vendor.length, true);
  tags.set(vendor, 12);
  const pages = [oggPage([head2], 2, 0n, 0), oggPage([tags], 0, 0n, 1)];
  const packets = Math.max(1, Math.ceil(seconds2 * 50));
  for (let sent = 0, sequence = 2; sent < packets; sequence += 1) {
    const count2 = Math.min(50, packets - sent);
    sent += count2;
    const granule = BigInt(312 + sent * 960);
    pages.push(
      oggPage(
        Array.from({ length: count2 }, () => SILENT_OPUS),
        sent === packets ? 4 : 0,
        granule,
        sequence
      )
    );
  }
  const out = new Uint8Array(pages.reduce((sum, page) => sum + page.length, 0));
  let at = 0;
  for (const page of pages) {
    out.set(page, at);
    at += page.length;
  }
  return out;
}
function sniffAudioType(bytes) {
  if (ascii(bytes, 0, 4) === "RIFF" && ascii(bytes, 8, 12) === "WAVE") return "audio/wav";
  if (ascii(bytes, 0, 4) === "fLaC") return "audio/flac";
  if (ascii(bytes, 0, 4) === "OggS") return "audio/ogg";
  if (ascii(bytes, 0, 3) === "ID3") return "audio/mpeg";
  if (bytes[0] === 255 && (bytes[1] & 246) === 240) return "audio/aac";
  if (bytes[0] === 255 && [251, 250, 243, 242, 227, 226].includes(bytes[1])) return "audio/mpeg";
  return void 0;
}
var MAX_PAIRS = 16;
var MAX_KEY = 64;
var MAX_VALUE = 512;
function decodeMetadata(raw) {
  if (raw === void 0 || raw === null) return {};
  if (typeof raw !== "object" || Array.isArray(raw)) {
    throw new AiRequestError("Expected an object for 'metadata'.", "metadata");
  }
  const entries = Object.entries(raw);
  if (entries.length > MAX_PAIRS) {
    throw new AiRequestError(`Expected at most ${MAX_PAIRS} key-value pairs for 'metadata'.`, "metadata");
  }
  const metadata = {};
  for (const [key, value] of entries) {
    const param = `metadata.${key}`;
    if (key.length > MAX_KEY) {
      throw new AiRequestError(`Expected a key of at most ${MAX_KEY} characters in 'metadata'.`, "metadata");
    }
    if (typeof value !== "string") throw new AiRequestError(`Expected a string for '${param}'.`, param);
    if (value.length > MAX_VALUE) {
      throw new AiRequestError(`Expected a string of at most ${MAX_VALUE} characters for '${param}'.`, param);
    }
    metadata[key] = value;
  }
  return metadata;
}
var FORMAT3 = "openai-chat";
var SYSTEM_FINGERPRINT = "fp_emulate";
var REASONING_EFFORTS = ["none", "minimal", "low", "medium", "high", "xhigh", "max"];
var AUDIO_OUTPUT_FORMATS = {
  wav: "wav",
  aac: "aac",
  mp3: "mp3",
  flac: "flac",
  opus: "opus",
  pcm16: "pcm"
};
var AUDIO_INPUT_TYPES = { wav: "audio/wav", mp3: "audio/mpeg" };
var MAX_AUDIO_INPUT_BYTES = 25e6;
var AUDIO_EXPIRY_SECONDS = 3600;
var AUDIO_DELTA_CHARS = 16384;
function isRecord5(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function fail5(message, param, code) {
  throw new AiRequestError(message, param, code);
}
function unsupported2(param, feature) {
  throw new AiRequestError(
    `Unsupported Chat Completions feature: ${feature} (${param}).`,
    param,
    "unsupported_feature"
  );
}
function expectString4(value, path, nonEmpty = false) {
  if (typeof value !== "string") fail5("Expected a string.", path);
  if (nonEmpty && value.length === 0) fail5("Expected a non-empty string.", path);
  return value;
}
function expectBoolean3(value, path) {
  if (typeof value !== "boolean") fail5("Expected a boolean.", path);
  return value;
}
function expectInteger2(value, path, minimum = 0) {
  if (typeof value !== "number" || !Number.isInteger(value)) fail5("Expected an integer.", path);
  if (value < minimum) fail5(`Expected an integer greater than or equal to ${minimum}.`, path);
  return value;
}
function textParts(content, path) {
  if (typeof content === "string") return [{ type: "text", text: content }];
  if (!Array.isArray(content)) fail5("Expected a string or an array of text parts.", path);
  return content.map((part, index) => {
    if (!isRecord5(part) || part.type !== "text") fail5("Expected a text content part.", `${path}[${index}]`);
    return { type: "text", text: expectString4(part.text, `${path}[${index}].text`) };
  });
}
function userParts(content, path) {
  if (typeof content === "string") return [{ type: "text", text: content }];
  if (!Array.isArray(content)) fail5("Expected a string or an array of content parts.", path);
  return content.flatMap((part, index) => {
    const at = `${path}[${index}]`;
    if (!isRecord5(part)) fail5("Expected a content part.", at);
    switch (part.type) {
      case "text":
        return [{ type: "text", text: expectString4(part.text, `${at}.text`) }];
      case "image_url":
      case "file": {
        const file = decodeChatAttachment(part, at);
        if (!file) fail5("Expected an attachment part.", at);
        return [file];
      }
      case "input_audio": {
        if (!isRecord5(part.input_audio)) fail5("Expected an input_audio object.", `${at}.input_audio`);
        const format = part.input_audio.format;
        if (typeof format !== "string" || !Object.hasOwn(AUDIO_INPUT_TYPES, format)) {
          fail5("Expected one of wav, mp3.", `${at}.input_audio.format`);
        }
        const data = expectString4(part.input_audio.data, `${at}.input_audio.data`);
        return [inlineFilePart(data, AUDIO_INPUT_TYPES[format], `${at}.input_audio.data`, MAX_AUDIO_INPUT_BYTES)];
      }
      case void 0:
        return fail5("Expected a content part type.", `${at}.type`);
      default:
        return unsupported2(`${at}.${String(part.type)}`, `content part "${String(part.type)}"`);
    }
  });
}
function assistantParts(message, path) {
  const parts = [];
  if (message.content !== void 0 && message.content !== null) {
    if (typeof message.content === "string") {
      parts.push({ type: "text", text: message.content });
    } else if (Array.isArray(message.content)) {
      message.content.forEach((part, index) => {
        const at = `${path}.content[${index}]`;
        if (!isRecord5(part)) fail5("Expected a content part.", at);
        if (part.type === "text") parts.push({ type: "text", text: expectString4(part.text, `${at}.text`) });
        else if (part.type === "refusal") {
          parts.push({ type: "text", text: expectString4(part.refusal, `${at}.refusal`) });
        } else unsupported2(`${at}.${String(part.type)}`, `assistant content part "${String(part.type)}"`);
      });
    } else {
      fail5("Expected a string or an array of assistant content parts.", `${path}.content`);
    }
  }
  if (message.refusal !== void 0 && message.refusal !== null) {
    parts.push({ type: "text", text: expectString4(message.refusal, `${path}.refusal`) });
  }
  if (message.images !== void 0 && message.images !== null) {
    if (!Array.isArray(message.images)) fail5("Expected an array of images.", `${path}.images`);
    message.images.forEach((image, index) => {
      const file = decodeChatAttachment(image, `${path}.images[${index}]`);
      if (!file) fail5("Expected an image_url part.", `${path}.images[${index}]`);
      parts.push(file);
    });
  }
  if (message.function_call !== void 0 && message.function_call !== null) {
    unsupported2(`${path}.function_call`, "legacy function_call");
  }
  const audio = message.audio ?? void 0;
  if (audio !== void 0) {
    if (!isRecord5(audio)) fail5("Expected an audio object.", `${path}.audio`);
    expectString4(audio.id, `${path}.audio.id`, true);
  }
  if (message.tool_calls !== void 0) {
    if (!Array.isArray(message.tool_calls)) fail5("Expected an array of tool calls.", `${path}.tool_calls`);
    message.tool_calls.forEach((call, index) => {
      const at = `${path}.tool_calls[${index}]`;
      if (!isRecord5(call)) fail5("Expected a tool call.", at);
      if (call.type !== "function") {
        unsupported2(`${at}.type`, call.type === "custom" ? "custom tools" : `tool call type "${String(call.type)}"`);
      }
      const fn = call.function;
      if (!isRecord5(fn)) fail5("Expected a function object.", `${at}.function`);
      parts.push({
        type: "tool_call",
        id: expectString4(call.id, `${at}.id`, true),
        name: expectString4(fn.name, `${at}.function.name`, true),
        arguments: expectString4(fn.arguments, `${at}.function.arguments`)
      });
    });
  }
  if (parts.length === 0 && message.tool_calls === void 0 && audio === void 0) {
    fail5("Assistant messages require content, images, audio, or tool_calls.", path);
  }
  return parts;
}
function toolParts(message, path) {
  const id = expectString4(message.tool_call_id, `${path}.tool_call_id`, true);
  const output = textParts(message.content, `${path}.content`).map((part) => part.type === "text" ? part.text : "").join("");
  return [{ type: "tool_result", id, output }];
}
function decodeMessage3(raw, index) {
  const path = `messages[${index}]`;
  if (!isRecord5(raw)) fail5("Expected a message object.", path);
  const role = raw.role;
  switch (role) {
    case "system":
    case "developer":
      return { role, parts: textParts(raw.content, `${path}.content`) };
    case "user":
      return { role, parts: userParts(raw.content, `${path}.content`) };
    case "assistant":
      return { role, parts: assistantParts(raw, path) };
    case "tool":
      return { role, parts: toolParts(raw, path) };
    case "function":
      return unsupported2(`${path}.role`, "legacy function messages");
    case void 0:
      return fail5("Expected a message role.", `${path}.role`);
    default:
      return fail5(`Unsupported message role "${String(role)}".`, `${path}.role`);
  }
}
function checkToolPairing(messages) {
  let pending = /* @__PURE__ */ new Set();
  let openedAt = -1;
  const unanswered = () => fail5(
    `An assistant message with 'tool_calls' must be followed by tool messages responding to each 'tool_call_id'. The following tool_call_ids did not have response messages: ${[...pending].join(", ")}`,
    `messages[${openedAt}].role`
  );
  messages.forEach((message, index) => {
    if (message.role === "tool") {
      const part = message.parts[0];
      if (part?.type !== "tool_result" || !pending.delete(part.id)) {
        fail5(
          "Invalid parameter: messages with role 'tool' must be a response to a preceding message with 'tool_calls'.",
          `messages[${index}].role`
        );
      }
      return;
    }
    if (pending.size > 0) unanswered();
    const ids = message.parts.flatMap((part) => part.type === "tool_call" ? [part.id] : []);
    pending = new Set(ids);
    openedAt = index;
  });
  if (pending.size > 0) unanswered();
}
function decodeTools3(raw) {
  if (raw === void 0) return [];
  if (!Array.isArray(raw)) fail5("Expected an array of tools.", "tools");
  return raw.map((tool, index) => {
    const at = `tools[${index}]`;
    if (!isRecord5(tool)) fail5("Expected a tool object.", at);
    if (tool.type !== "function") {
      unsupported2(`${at}.type`, tool.type === "custom" ? "custom tools" : "hosted tools");
    }
    const fn = tool.function;
    if (!isRecord5(fn)) fail5("Expected a function object.", `${at}.function`);
    const parameters = fn.parameters;
    if (parameters !== void 0 && typeof parameters !== "boolean" && !isRecord5(parameters)) {
      fail5("Expected a JSON Schema object.", `${at}.function.parameters`);
    }
    const definition = { name: expectString4(fn.name, `${at}.function.name`, true) };
    if (fn.description !== void 0) {
      definition.description = expectString4(fn.description, `${at}.function.description`);
    }
    if (parameters !== void 0) definition.parameters = parameters;
    if (fn.strict !== void 0 && fn.strict !== null && expectBoolean3(fn.strict, `${at}.function.strict`)) {
      definition.strict = true;
    }
    return definition;
  });
}
function decodeToolChoice3(raw, hasTools) {
  if (raw === void 0 || raw === null) return hasTools ? "auto" : "none";
  if (raw === "none" || raw === "auto" || raw === "required") return raw;
  if (!isRecord5(raw)) fail5("Expected a tool choice.", "tool_choice");
  if (raw.type === "function") {
    if (!isRecord5(raw.function)) fail5("Expected a function object.", "tool_choice.function");
    return { name: expectString4(raw.function.name, "tool_choice.function.name", true) };
  }
  if (raw.type === "allowed_tools") return unsupported2("tool_choice.allowed_tools", "allowed tools");
  if (raw.type === "custom") return unsupported2("tool_choice", "custom tools");
  return fail5("Expected a supported tool choice.", "tool_choice");
}
function decodeOutput3(raw) {
  if (raw === void 0 || raw === null) return void 0;
  if (!isRecord5(raw)) fail5("Expected a response_format object.", "response_format");
  switch (raw.type) {
    case "text":
      return void 0;
    case "json_object":
      return { kind: "json_object" };
    case "json_schema": {
      const jsonSchema = raw.json_schema;
      if (!isRecord5(jsonSchema)) fail5("Expected a json_schema object.", "response_format.json_schema");
      if (jsonSchema.schema === void 0) fail5("Expected a schema.", "response_format.json_schema.schema");
      if (typeof jsonSchema.schema !== "boolean" && !isRecord5(jsonSchema.schema)) {
        fail5("Expected a JSON Schema object.", "response_format.json_schema.schema");
      }
      if (jsonSchema.strict !== void 0 && jsonSchema.strict !== null && typeof jsonSchema.strict !== "boolean") {
        fail5("Expected a boolean.", "response_format.json_schema.strict");
      }
      return {
        kind: "json_schema",
        ...jsonSchema.name === void 0 ? {} : { name: expectString4(jsonSchema.name, "response_format.json_schema.name", true) },
        ...jsonSchema.strict === true ? { strict: true } : {},
        schema: jsonSchema.schema
      };
    }
    default:
      return unsupported2(`response_format.${String(raw.type)}`, `response format "${String(raw.type)}"`);
  }
}
function decodeStop(raw) {
  if (raw === void 0 || raw === null) return void 0;
  if (typeof raw === "string") return [raw];
  if (!Array.isArray(raw)) fail5("Expected a string or an array of strings.", "stop");
  return raw.map((value, index) => expectString4(value, `stop[${index}]`));
}
function decodeMaxTokens(raw) {
  const value = raw.max_completion_tokens ?? raw.max_tokens;
  if (value === void 0 || value === null) return void 0;
  return expectInteger2(value, raw.max_completion_tokens !== void 0 ? "max_completion_tokens" : "max_tokens");
}
function decodeReasoning(raw) {
  if (raw === void 0 || raw === null) return false;
  const effort = expectString4(raw, "reasoning_effort", true);
  if (!REASONING_EFFORTS.includes(effort)) {
    fail5(`Expected one of ${REASONING_EFFORTS.join(", ")}.`, "reasoning_effort");
  }
  return effort !== "none";
}
function decodeAudioOutput(body) {
  let wantsAudio = false;
  if (body.modalities !== void 0 && body.modalities !== null) {
    const modalities = body.modalities;
    if (!Array.isArray(modalities) || modalities.some((value) => value !== "text" && value !== "audio" && value !== "image")) {
      fail5('Expected modalities to list "text" and optionally "audio" or "image".', "modalities");
    }
    wantsAudio = modalities.includes("audio");
  }
  const audio = body.audio;
  if (audio === void 0 || audio === null) {
    if (wantsAudio) fail5('Audio output requires the "audio" parameter with a voice and format.', "audio");
    return void 0;
  }
  if (!wantsAudio) fail5('The "audio" parameter requires modalities ["text", "audio"].', "audio");
  if (!isRecord5(audio)) fail5("Expected an audio object.", "audio");
  const voice = audio.voice;
  if (typeof voice !== "string" && !(isRecord5(voice) && typeof voice.id === "string")) {
    fail5("Expected a voice name or an object with an id.", "audio.voice");
  }
  const format = audio.format;
  if (typeof format !== "string" || !Object.hasOwn(AUDIO_OUTPUT_FORMATS, format)) {
    fail5(`Expected one of ${Object.keys(AUDIO_OUTPUT_FORMATS).join(", ")}.`, "audio.format");
  }
  return AUDIO_OUTPUT_FORMATS[format];
}
function spokenAudio(format, text2, ctx) {
  const bytes = renderAudio(format, { seconds: speechSeconds(text2), sampleRate: 24e3 });
  return {
    id: ctx.makeId("audio"),
    data: Buffer.from(bytes).toString("base64"),
    expires_at: CREATED_AT + AUDIO_EXPIRY_SECONDS,
    transcript: text2
  };
}
function decodeChat(body) {
  if (!isRecord5(body)) fail5("Expected a JSON object request body.", "body");
  const audio = decodeAudioOutput(body);
  if (body.web_search_options !== void 0 && body.web_search_options !== null) {
    unsupported2("web_search_options", "hosted tools");
  }
  if (body.background === true) unsupported2("background", "background mode");
  decodeMetadata(body.metadata);
  if (body.conversation !== void 0 && body.conversation !== null) unsupported2("conversation", "conversations");
  if (body.conversations !== void 0 && body.conversations !== null) unsupported2("conversations", "conversations");
  if (body.functions !== void 0) {
    if (!Array.isArray(body.functions)) fail5("Expected an array of functions.", "functions");
    if (body.functions.length > 0) unsupported2("functions", "legacy functions");
  }
  if (body.function_call !== void 0 && body.function_call !== null && body.function_call !== "none") {
    unsupported2("function_call", "legacy function_call");
  }
  const model = expectString4(body.model, "model", true);
  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    fail5("Expected a non-empty array of messages.", "messages");
  }
  const messages = body.messages.map((message, index) => decodeMessage3(message, index));
  checkToolPairing(messages);
  const tools = decodeTools3(body.tools);
  assertToolsSupported(model, tools, (index) => `tools[${index}].function.parameters`);
  const toolChoice = decodeToolChoice3(body.tool_choice, tools.length > 0);
  const output = decodeOutput3(body.response_format);
  assertOutputSupported(model, output, { format: "response_format", strict: "response_format.json_schema.strict" });
  const stream = body.stream === void 0 || body.stream === null ? false : expectBoolean3(body.stream, "stream");
  const store = body.store === void 0 || body.store === null ? false : expectBoolean3(body.store, "store");
  const parallelToolCalls = body.parallel_tool_calls === void 0 ? true : expectBoolean3(body.parallel_tool_calls, "parallel_tool_calls");
  let includeUsage = false;
  if (body.stream_options !== void 0 && body.stream_options !== null) {
    if (!isRecord5(body.stream_options)) fail5("Expected a stream_options object.", "stream_options");
    if (body.stream_options.include_usage !== void 0) {
      includeUsage = expectBoolean3(body.stream_options.include_usage, "stream_options.include_usage");
    }
  }
  if (body.n !== void 0 && body.n !== null) {
    const n = expectInteger2(body.n, "n", 1);
    if (n !== 1) unsupported2("n", "multiple candidates");
  }
  const maxOutputTokens = decodeMaxTokens(body);
  const stop = decodeStop(body.stop);
  const request = {
    format: FORMAT3,
    model,
    messages,
    tools,
    toolChoice,
    parallelToolCalls,
    stream,
    ...output === void 0 ? {} : { output },
    reasoning: decodeReasoning(body.reasoning_effort),
    ...maxOutputTokens === void 0 ? {} : { maxOutputTokens },
    ...stop === void 0 ? {} : { stop },
    store,
    references: [],
    warnings: []
  };
  const extras = { includeUsage, ...audio ? { audio } : {} };
  return { request, extras };
}
function usageBody(reply) {
  return {
    prompt_tokens: reply.usage.input,
    completion_tokens: reply.usage.output,
    total_tokens: reply.usage.input + reply.usage.output,
    prompt_tokens_details: { cached_tokens: 0 },
    completion_tokens_details: { reasoning_tokens: reply.usage.reasoning }
  };
}
function finishReason(finish) {
  switch (finish) {
    case "stop":
    case "refusal":
      return "stop";
    case "tool_calls":
      return "tool_calls";
    case "length":
      return "length";
    case "content_filter":
      return "content_filter";
  }
}
function toolCallsOf(events) {
  const calls = [];
  for (const event of events) {
    if (event.type !== "tool_call") continue;
    calls.push({
      id: event.id,
      type: "function",
      function: { name: event.name, arguments: event.arguments }
    });
  }
  return calls;
}
function textOf(events) {
  let text2 = "";
  let refusal = "";
  for (const event of events) {
    if (event.type === "text") text2 += event.text;
    else if (event.type === "object") text2 += JSON.stringify(event.value);
    else if (event.type === "refusal") refusal += event.text;
  }
  return { text: text2, refusal };
}
function reasoningOf(events) {
  return events.flatMap((event) => event.type === "reasoning" ? [event.text] : []).join("");
}
function encodeJson3(reply, decoded, ctx) {
  const { text: text2, refusal } = textOf(reply.events);
  const toolCalls = toolCallsOf(reply.events);
  const { audio } = decoded.extras;
  const spoken = audio && text2.length > 0 ? spokenAudio(audio, text2, ctx) : void 0;
  const message = {
    role: "assistant",
    content: text2.length > 0 && !spoken ? text2 : null,
    refusal: refusal.length > 0 ? refusal : null,
    annotations: [],
    ...spoken ? { audio: spoken } : {},
    ...toolCalls.length > 0 ? { tool_calls: toolCalls } : {}
  };
  const reasoning = reasoningOf(reply.events);
  if (reply.reasoningField !== void 0 && reasoning.length > 0) {
    message[reply.reasoningField] = reasoning;
  }
  const body = {
    id: ctx.makeId("chatcmpl").replace("_", "-"),
    object: "chat.completion",
    created: CREATED_AT,
    model: decoded.request.model,
    system_fingerprint: SYSTEM_FINGERPRINT,
    choices: [
      {
        index: 0,
        message,
        logprobs: null,
        finish_reason: finishReason(reply.finish)
      }
    ],
    usage: usageBody(reply)
  };
  return body;
}
function chunk(id, model, delta, choiceFinish, includeUsage, usage = null) {
  return {
    id,
    object: "chat.completion.chunk",
    created: CREATED_AT,
    model,
    system_fingerprint: SYSTEM_FINGERPRINT,
    choices: [{ index: 0, delta, logprobs: null, finish_reason: choiceFinish }],
    ...includeUsage ? { usage } : {}
  };
}
function streamFrames3(reply, decoded, ctx) {
  const { includeUsage, audio } = decoded.extras;
  const id = ctx.makeId("chatcmpl").replace("_", "-");
  const model = decoded.request.model;
  const frames = [{ data: chunk(id, model, { role: "assistant", content: "" }, null, includeUsage) }];
  const spokenText = audio ? textOf(reply.events).text : "";
  const spoken = audio && spokenText.length > 0 ? spokenAudio(audio, spokenText, ctx) : void 0;
  let toolIndex = 0;
  for (const event of reply.events) {
    switch (event.type) {
      case "reasoning": {
        const field = reply.reasoningField;
        if (field === void 0 || event.text.length === 0) break;
        for (const piece of textChunks(event.text)) {
          const delta = {};
          delta[field] = piece;
          frames.push({ data: chunk(id, model, delta, null, includeUsage) });
        }
        break;
      }
      case "text":
      case "object": {
        const text2 = event.type === "text" ? event.text : JSON.stringify(event.value);
        const pieces = event.type === "text" ? textChunks(text2) : jsonChunks(text2);
        for (const piece of pieces) {
          const delta = spoken ? { audio: { id: spoken.id, transcript: piece } } : { content: piece };
          frames.push({ data: chunk(id, model, delta, null, includeUsage), content: piece });
        }
        break;
      }
      case "refusal": {
        for (const piece of textChunks(event.text)) {
          frames.push({
            data: chunk(id, model, { refusal: piece }, null, includeUsage),
            content: piece
          });
        }
        break;
      }
      case "tool_call": {
        const index = toolIndex;
        toolIndex += 1;
        frames.push({
          data: chunk(
            id,
            model,
            {
              tool_calls: [
                {
                  index,
                  id: event.id,
                  type: "function",
                  function: { name: event.name, arguments: "" }
                }
              ]
            },
            null,
            includeUsage
          )
        });
        for (const piece of jsonChunks(event.arguments)) {
          frames.push({
            data: chunk(id, model, { tool_calls: [{ index, function: { arguments: piece } }] }, null, includeUsage),
            content: piece
          });
        }
        break;
      }
    }
  }
  if (spoken) {
    for (let at = 0; at < spoken.data.length; at += AUDIO_DELTA_CHARS) {
      const data = spoken.data.slice(at, at + AUDIO_DELTA_CHARS);
      const delta2 = { audio: { id: spoken.id, data } };
      frames.push({ data: chunk(id, model, delta2, null, includeUsage), content: data });
    }
    const delta = { audio: { id: spoken.id, expires_at: spoken.expires_at } };
    frames.push({ data: chunk(id, model, delta, null, includeUsage) });
  }
  frames.push({
    data: chunk(id, model, {}, finishReason(reply.finish), includeUsage)
  });
  if (includeUsage) {
    frames.push({
      data: {
        id,
        object: "chat.completion.chunk",
        created: CREATED_AT,
        model,
        system_fingerprint: SYSTEM_FINGERPRINT,
        choices: [],
        usage: usageBody(reply)
      }
    });
  }
  frames.push({ data: "[DONE]" });
  return frames;
}
function errorBody2(failure) {
  return {
    error: {
      message: failure.message,
      type: failure.type ?? defaultErrorType(failure.status),
      param: failure.param ?? null,
      code: failure.code ?? null
    }
  };
}
var chatCodec = {
  format: FORMAT3,
  decode: (body) => decodeChat(body),
  encodeJson: encodeJson3,
  streamFrames: streamFrames3,
  errorBody: errorBody2
};
function isRecord6(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function mediaRequest(format, task, model, parts, stream) {
  return {
    format,
    task,
    model,
    messages: [{ role: "user", parts }],
    tools: [],
    toolChoice: "auto",
    parallelToolCalls: false,
    stream,
    reasoning: false,
    store: false,
    references: [],
    warnings: []
  };
}
function fail6(message, param, code = "invalid_value", status = 400) {
  throw new AiRequestError(message, param, code, status);
}
function fieldsOf(body) {
  if (body.kind === "json") {
    if (!isRecord6(body.value)) fail6("Expected a JSON object body.", void 0, "invalid_json");
    return { values: body.value, files: /* @__PURE__ */ new Map(), multipart: false };
  }
  if (body.kind === "none") return { values: {}, files: /* @__PURE__ */ new Map(), multipart: false };
  const values = /* @__PURE__ */ Object.create(null);
  for (const [name, list] of body.fields) {
    const nested = /^([^[\]]+)\[([^[\]]+)\](?:\[([^[\]]+)\])?$/.exec(name);
    if (name.endsWith("[]")) {
      values[name.slice(0, -2)] = [...values[name.slice(0, -2)] ?? [], ...list];
    } else if (nested) {
      const [, outer, inner, leaf] = nested;
      const parent = isRecord6(values[outer]) ? values[outer] : values[outer] = /* @__PURE__ */ Object.create(null);
      if (leaf === void 0) parent[inner] = list.at(-1);
      else
        (isRecord6(parent[inner]) ? parent[inner] : parent[inner] = /* @__PURE__ */ Object.create(null))[leaf] = list.at(-1);
    } else {
      values[name] = list.length === 1 ? list[0] : list;
    }
  }
  const files = /* @__PURE__ */ new Map();
  for (const [name, list] of body.files) {
    const key = name.endsWith("[]") ? name.slice(0, -2) : name;
    files.set(key, [...files.get(key) ?? [], ...list]);
  }
  return { values, files, multipart: true };
}
function requiredString(fields, key, maxLength) {
  const value = fields.values[key];
  if (value === void 0 || value === null || value === "")
    fail6(`Missing required parameter: '${key}'.`, key, "missing_required_parameter");
  if (typeof value !== "string") fail6(`Invalid type for '${key}': expected a string.`, key, "invalid_type");
  if (maxLength !== void 0 && value.length > maxLength) {
    fail6(`'${key}' is too long. Maximum length is ${maxLength} characters.`, key, "string_above_max_length");
  }
  return value;
}
function optionalString3(fields, key) {
  const value = fields.values[key];
  if (value === void 0 || value === null) return void 0;
  if (typeof value !== "string") fail6(`Invalid type for '${key}': expected a string.`, key, "invalid_type");
  return value;
}
function optionalEnum(fields, key, allowed) {
  const value = optionalString3(fields, key);
  if (value === void 0) return void 0;
  if (!allowed.includes(value)) {
    fail6(
      `Invalid value for '${key}': '${value}'. Supported values are: ${allowed.map((item) => `'${item}'`).join(", ")}.`,
      key
    );
  }
  return value;
}
function optionalInteger(fields, key, min, max) {
  const raw = fields.values[key];
  if (raw === void 0 || raw === null) return void 0;
  const value = typeof raw === "string" && fields.multipart && /^-?\d+$/.test(raw) ? Number(raw) : raw;
  if (typeof value !== "number" || !Number.isInteger(value))
    fail6(`Invalid type for '${key}': expected an integer.`, key, "invalid_type");
  if (value < min)
    fail6(
      `Invalid '${key}': integer below minimum value. Expected a value >= ${min}, but got ${value} instead.`,
      key,
      "integer_below_min_value"
    );
  if (value > max)
    fail6(
      `Invalid '${key}': integer above maximum value. Expected a value <= ${max}, but got ${value} instead.`,
      key,
      "integer_above_max_value"
    );
  return value;
}
function optionalNumber(fields, key, min, max) {
  const raw = fields.values[key];
  if (raw === void 0 || raw === null) return void 0;
  const value = typeof raw === "string" && fields.multipart && raw.trim() !== "" ? Number(raw) : raw;
  if (typeof value !== "number" || !Number.isFinite(value))
    fail6(`Invalid type for '${key}': expected a number.`, key, "invalid_type");
  if (value < min || value > max) fail6(`Invalid '${key}': expected a number between ${min} and ${max}.`, key);
  return value;
}
function optionalBoolean2(fields, key) {
  const raw = fields.values[key];
  if (raw === void 0 || raw === null) return void 0;
  if (fields.multipart && (raw === "true" || raw === "false")) return raw === "true";
  if (typeof raw !== "boolean") fail6(`Invalid type for '${key}': expected a boolean.`, key, "invalid_type");
  return raw;
}
function optionalStrings(fields, key) {
  const raw = fields.values[key];
  if (raw === void 0 || raw === null) return void 0;
  const list = Array.isArray(raw) ? raw : [raw];
  if (!list.every((item) => typeof item === "string"))
    fail6(`Invalid type for '${key}': expected an array of strings.`, key, "invalid_type");
  return list;
}
function uploadedPart(file, mediaType = file.type || "application/octet-stream") {
  return {
    type: "file",
    mediaType,
    ...file.name ? { name: file.name } : {},
    source: "inline",
    bytes: file.bytes.length,
    sha256: createHash4("sha256").update(file.bytes).digest("hex")
  };
}
function base64Bytes(data) {
  return new Uint8Array(Buffer.from(data, "base64"));
}
function toBase64(bytes) {
  return Buffer.from(bytes.buffer, bytes.byteOffset, bytes.byteLength).toString("base64");
}
function textTokens(text2) {
  return Math.ceil(text2.length / 4);
}
var TRANSITIONS = {
  queued: ["in_progress", "completed", "failed"],
  in_progress: ["in_progress", "completed", "failed"],
  completed: [],
  failed: []
};
function transition(job, next) {
  if (!TRANSITIONS[job.status].includes(next)) {
    throw new Error(`video job ${job.id} cannot move from ${job.status} to ${next}`);
  }
  job.status = next;
}
function isTerminal(job) {
  return TRANSITIONS[job.status].length === 0;
}
function advance(job) {
  if (isTerminal(job)) return job;
  job.reads += 1;
  if (job.reads <= job.polls) {
    transition(job, "in_progress");
    job.progress = Math.min(99, Math.floor(job.reads / (job.polls + 1) * 100));
    return job;
  }
  transition(job, job.outcome.kind === "video" ? "completed" : "failed");
  job.progress = job.outcome.kind === "video" ? 100 : job.progress;
  job.completedAt = job.createdAt + job.reads;
  return job;
}
var IMAGE_MEDIA_TYPES = {
  png: "image/png",
  jpeg: "image/jpeg",
  webp: "image/webp",
  gif: "image/gif",
  svg: "image/svg+xml"
};
function hash32(value) {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash = Math.imul(hash ^ value.charCodeAt(index), 16777619) >>> 0;
  }
  return hash;
}
function colorFor(seed) {
  const hash = hash32(seed);
  return { r: hash & 255, g: hash >>> 8 & 255, b: hash >>> 16 & 255, a: 255 };
}
function renderImage(format, width, height, color) {
  switch (format) {
    case "png":
      return encodePng(width, height, color);
    case "jpeg":
      return encodeJpeg(width, height, color);
    case "webp":
      return encodeWebp(width, height, color);
    case "gif":
      return encodeGif(width, height, color);
    case "svg":
      return encodeSvg(width, height, color);
  }
}
function sniffImageType(bytes) {
  if (bytes[0] === 137 && bytes[1] === 80 && bytes[2] === 78 && bytes[3] === 71) return "image/png";
  if (bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255) return "image/jpeg";
  if (ascii2(bytes, 0, 4) === "RIFF" && ascii2(bytes, 8, 12) === "WEBP") return "image/webp";
  if (ascii2(bytes, 0, 4) === "GIF8") return "image/gif";
  const head2 = ascii2(bytes, 0, Math.min(bytes.length, 256)).trimStart();
  if (head2.startsWith("<svg") || head2.startsWith("<?xml") && head2.includes("<svg")) return "image/svg+xml";
  return void 0;
}
function imageSize(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const type = sniffImageType(bytes);
  if (type === "image/png" && bytes.length >= 24) return { width: view.getUint32(16), height: view.getUint32(20) };
  if (type === "image/gif" && bytes.length >= 10)
    return { width: view.getUint16(6, true), height: view.getUint16(8, true) };
  if (type === "image/webp" && ascii2(bytes, 12, 16) === "VP8L" && bytes.length >= 25) {
    const bits = view.getUint32(21, true);
    return { width: (bits & 16383) + 1, height: (bits >>> 14 & 16383) + 1 };
  }
  if (type === "image/jpeg") {
    let at = 2;
    while (at + 9 < bytes.length && bytes[at] === 255) {
      const marker = bytes[at + 1];
      if (marker >= 192 && marker <= 195) return { width: view.getUint16(at + 7), height: view.getUint16(at + 5) };
      at += 2 + view.getUint16(at + 2);
    }
  }
  return void 0;
}
function ascii2(bytes, start, end) {
  return String.fromCharCode(...bytes.subarray(start, end));
}
function concat(parts) {
  const out = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
  let at = 0;
  for (const part of parts) {
    out.set(part, at);
    at += part.length;
  }
  return out;
}
function u32be(value) {
  const out = new Uint8Array(4);
  new DataView(out.buffer).setUint32(0, value >>> 0);
  return out;
}
function pngChunk(type, data) {
  const body = concat([new TextEncoder().encode(type), data]);
  return concat([u32be(data.length), body, u32be(crc32(body))]);
}
function encodePng(width, height, color) {
  const alpha = color.a < 255;
  const channels = alpha ? 4 : 3;
  const header = new Uint8Array(13);
  const view = new DataView(header.buffer);
  view.setUint32(0, width);
  view.setUint32(4, height);
  header.set([8, alpha ? 6 : 2, 0, 0, 0], 8);
  const row = new Uint8Array(1 + width * channels);
  for (let x = 0; x < width; x += 1) {
    row.set(alpha ? [color.r, color.g, color.b, color.a] : [color.r, color.g, color.b], 1 + x * channels);
  }
  const raw = new Uint8Array(row.length * height);
  for (let y = 0; y < height; y += 1) raw.set(row, y * row.length);
  return concat([
    new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk("IHDR", header),
    pngChunk("IDAT", deflateSync(raw)),
    pngChunk("IEND", new Uint8Array(0))
  ]);
}
var MsbBitWriter = class {
  bytes = [];
  current = 0;
  count = 0;
  write(value, length) {
    for (let bit = length - 1; bit >= 0; bit -= 1) {
      this.current = this.current << 1 | value >>> bit & 1;
      this.count += 1;
      if (this.count === 8) this.flushByte();
    }
  }
  finish() {
    if (this.count > 0) this.write(255, 8 - this.count);
    return Uint8Array.from(this.bytes);
  }
  flushByte() {
    this.bytes.push(this.current);
    if (this.current === 255) this.bytes.push(0);
    this.current = 0;
    this.count = 0;
  }
};
function jpegSegment(marker, data) {
  const length = data.length + 2;
  return [255, marker, length >> 8, length & 255, ...data];
}
function magnitudeCategory(value) {
  let magnitude = Math.abs(value);
  let category = 0;
  while (magnitude > 0) {
    category += 1;
    magnitude >>= 1;
  }
  return category;
}
function encodeJpeg(width, height, color) {
  const y = 0.299 * color.r + 0.587 * color.g + 0.114 * color.b;
  const cb = 128 - 0.168736 * color.r - 0.331264 * color.g + 0.5 * color.b;
  const cr = 128 + 0.5 * color.r - 0.418688 * color.g - 0.081312 * color.b;
  const dcs = [y, cb, cr].map((value) => Math.max(-1023, Math.min(1023, Math.round((value - 128) * 8))));
  const categories = [.../* @__PURE__ */ new Set([0, ...dcs.map(magnitudeCategory)])];
  const codes = /* @__PURE__ */ new Map();
  categories.forEach((category, index) => codes.set(category, { code: (1 << index + 1) - 2, length: index + 1 }));
  const dcBits = Array.from({ length: 16 }, (_, index) => index < categories.length ? 1 : 0);
  const writer = new MsbBitWriter();
  const blocks = Math.ceil(width / 8) * Math.ceil(height / 8);
  for (let block = 0; block < blocks; block += 1) {
    for (const dc of dcs) {
      const diff = block === 0 ? dc : 0;
      const category = magnitudeCategory(diff);
      const huffman = codes.get(category);
      if (!huffman) throw new Error("missing JPEG DC code");
      writer.write(huffman.code, huffman.length);
      if (category > 0) writer.write(diff < 0 ? diff + (1 << category) - 1 : diff, category);
      writer.write(0, 1);
    }
  }
  const header = [
    255,
    216,
    ...jpegSegment(224, [74, 70, 73, 70, 0, 1, 1, 0, 0, 1, 0, 1, 0, 0]),
    ...jpegSegment(219, [0, ...Array.from({ length: 64 }, () => 1)]),
    ...jpegSegment(192, [
      8,
      height >> 8,
      height & 255,
      width >> 8,
      width & 255,
      3,
      1,
      17,
      0,
      2,
      17,
      0,
      3,
      17,
      0
    ]),
    ...jpegSegment(196, [0, ...dcBits, ...categories, 16, 1, ...Array.from({ length: 15 }, () => 0), 0]),
    ...jpegSegment(218, [3, 1, 0, 2, 0, 3, 0, 0, 63, 0])
  ];
  return concat([Uint8Array.from(header), writer.finish(), Uint8Array.from([255, 217])]);
}
var LsbBitWriter = class {
  bytes = [];
  current = 0;
  count = 0;
  write(value, length) {
    for (let bit = 0; bit < length; bit += 1) {
      this.current |= (value >>> bit & 1) << this.count;
      this.count += 1;
      if (this.count === 8) {
        this.bytes.push(this.current);
        this.current = 0;
        this.count = 0;
      }
    }
  }
  finish() {
    if (this.count > 0) this.bytes.push(this.current);
    this.current = 0;
    this.count = 0;
    return Uint8Array.from(this.bytes);
  }
};
function encodeWebp(width, height, color) {
  const writer = new LsbBitWriter();
  writer.write(47, 8);
  writer.write(width - 1, 14);
  writer.write(height - 1, 14);
  writer.write(color.a < 255 ? 1 : 0, 1);
  writer.write(0, 3);
  writer.write(0, 1);
  writer.write(0, 1);
  writer.write(0, 1);
  for (const symbol of [color.g, color.r, color.b, color.a, 0]) {
    writer.write(1, 1);
    writer.write(0, 1);
    writer.write(1, 1);
    writer.write(symbol, 8);
  }
  const data = writer.finish();
  const padded = data.length % 2 === 1 ? concat([data, new Uint8Array(1)]) : data;
  const chunk2 = concat([new TextEncoder().encode("VP8L"), u32le(data.length), padded]);
  return concat([new TextEncoder().encode("RIFF"), u32le(4 + chunk2.length), new TextEncoder().encode("WEBP"), chunk2]);
}
function u32le(value) {
  const out = new Uint8Array(4);
  new DataView(out.buffer).setUint32(0, value >>> 0, true);
  return out;
}
function u16le(value) {
  return [value & 255, value >> 8 & 255];
}
function encodeGif(width, height, color) {
  const transparent = color.a < 255;
  const writer = new LsbBitWriter();
  const clear = 4;
  const end = 5;
  let size = 3;
  let next = 6;
  writer.write(clear, size);
  const pixels = width * height;
  let run = 0;
  let emitted = 0;
  while (emitted < pixels) {
    const length = Math.min(run + 1, pixels - emitted);
    writer.write(length === 1 ? 0 : next - 1, size);
    emitted += length;
    run = length;
    if (next < 4096) {
      if (next === 1 << size && size < 12) size += 1;
      next += 1;
    } else {
      writer.write(clear, size);
      size = 3;
      next = 6;
      run = 0;
    }
  }
  writer.write(end, size);
  const lzw = writer.finish();
  const blocks = [];
  for (let at = 0; at < lzw.length; at += 255) {
    const block = lzw.subarray(at, at + 255);
    blocks.push(block.length, ...block);
  }
  return Uint8Array.from([
    ...new TextEncoder().encode("GIF89a"),
    ...u16le(width),
    ...u16le(height),
    128,
    0,
    0,
    color.r,
    color.g,
    color.b,
    0,
    0,
    0,
    ...transparent ? [33, 249, 4, 1, 0, 0, 0, 0] : [],
    44,
    0,
    0,
    0,
    0,
    ...u16le(width),
    ...u16le(height),
    0,
    2,
    ...blocks,
    0,
    59
  ]);
}
function encodeSvg(width, height, color) {
  const hex = [color.r, color.g, color.b].map((part) => part.toString(16).padStart(2, "0")).join("");
  const opacity = color.a < 255 ? ` fill-opacity="${(color.a / 255).toFixed(3)}"` : "";
  return new TextEncoder().encode(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><rect width="100%" height="100%" fill="#${hex}"${opacity}/></svg>`
  );
}
var VIDEO_FPS = 24;
var BitWriter = class {
  bytes = [];
  current = 0;
  count = 0;
  bits(value, length) {
    for (let bit = length - 1; bit >= 0; bit -= 1) {
      this.current = this.current << 1 | value >>> bit & 1;
      this.count += 1;
      if (this.count === 8) {
        this.bytes.push(this.current);
        this.current = 0;
        this.count = 0;
      }
    }
    return this;
  }
  ue(value) {
    const coded = value + 1;
    const length = Math.floor(Math.log2(coded));
    return this.bits(0, length).bits(coded, length + 1);
  }
  se(value) {
    return this.ue(value <= 0 ? -2 * value : 2 * value - 1);
  }
  /** Ends the payload with the stop bit and zero padding to a byte boundary. */
  trailing() {
    this.bits(1, 1);
    while (this.count !== 0) this.bits(0, 1);
    return Uint8Array.from(this.bytes);
  }
};
function nal(type, rbsp) {
  const out = [96 | type];
  let zeros = 0;
  for (const byte of rbsp) {
    if (zeros >= 2 && byte <= 3) {
      out.push(3);
      zeros = 0;
    }
    out.push(byte);
    zeros = byte === 0 ? zeros + 1 : 0;
  }
  return Uint8Array.from(out);
}
function h264(width, height) {
  const mbWidth = Math.ceil(width / 16);
  const mbHeight = Math.ceil(height / 16);
  const sps = new BitWriter().bits(66, 8).bits(192, 8).bits(51, 8).ue(0).ue(0).ue(2).ue(1).bits(0, 1);
  sps.ue(mbWidth - 1).ue(mbHeight - 1).bits(1, 1).bits(1, 1);
  const cropRight = (mbWidth * 16 - width) / 2;
  const cropBottom = (mbHeight * 16 - height) / 2;
  if (cropRight > 0 || cropBottom > 0) sps.bits(1, 1).ue(0).ue(cropRight).ue(0).ue(cropBottom);
  else sps.bits(0, 1);
  sps.bits(0, 1);
  const pps = new BitWriter().ue(0).ue(0).bits(0, 1).bits(0, 1).ue(0).ue(0).ue(0).bits(0, 1).bits(0, 2);
  pps.se(0).se(0).se(0).bits(1, 1).bits(0, 1).bits(0, 1);
  const slice = (idrPicId) => {
    const writer = new BitWriter().ue(0).ue(7).ue(0).bits(0, 4).ue(idrPicId).bits(0, 1).bits(0, 1).se(0).ue(1);
    for (let mb = 0; mb < mbWidth * mbHeight; mb += 1) writer.ue(3).ue(0).se(0).bits(1, 1);
    return nal(5, writer.trailing());
  };
  return { sps: nal(7, sps.trailing()), pps: nal(8, pps.trailing()), idr: [slice(1), slice(2)] };
}
function u32(value) {
  return [value >>> 24 & 255, value >>> 16 & 255, value >>> 8 & 255, value & 255];
}
function u16(value) {
  return [value >>> 8 & 255, value & 255];
}
function box(type, ...parts) {
  const body = parts.flatMap((part) => [...part]);
  return [...u32(8 + body.length), ...[...type].map((char) => char.charCodeAt(0)), ...body];
}
function fullBox(type, version, flags, ...parts) {
  return box(type, [version, flags >> 16 & 255, flags >> 8 & 255, flags & 255], ...parts);
}
var MATRIX = [
  ...u32(65536),
  ...u32(0),
  ...u32(0),
  ...u32(0),
  ...u32(65536),
  ...u32(0),
  ...u32(0),
  ...u32(0),
  ...u32(1073741824)
];
function renderVideo(width, height, seconds2) {
  const evenWidth = Math.max(16, width + width % 2);
  const evenHeight = Math.max(16, height + height % 2);
  const { sps, pps, idr } = h264(evenWidth, evenHeight);
  const frames = Math.max(1, Math.round(seconds2 * VIDEO_FPS));
  const sample = (picture) => [...u32(picture.length), ...picture];
  const samples = [sample(idr[0]), sample(idr[1])];
  const avcC = box("avcC", [1, 66, 192, 51, 255, 225, ...u16(sps.length), ...sps, 1, ...u16(pps.length), ...pps]);
  const avc1 = box(
    "avc1",
    [0, 0, 0, 0, 0, 0, ...u16(1), ...new Array(16).fill(0), ...u16(evenWidth), ...u16(evenHeight)],
    [...u32(4718592), ...u32(4718592), ...u32(0), ...u16(1), ...new Array(32).fill(0), ...u16(24), ...u16(65535)],
    avcC
  );
  const durationMs = Math.round(frames / VIDEO_FPS * 1e3);
  const moov = (offsets2) => box(
    "moov",
    fullBox(
      "mvhd",
      0,
      0,
      u32(0),
      u32(0),
      u32(1e3),
      u32(durationMs),
      u32(65536),
      u16(256),
      new Array(10).fill(0),
      MATRIX,
      new Array(24).fill(0),
      u32(2)
    ),
    box(
      "trak",
      fullBox(
        "tkhd",
        0,
        3,
        u32(0),
        u32(0),
        u32(1),
        u32(0),
        u32(durationMs),
        new Array(8).fill(0),
        u16(0),
        u16(0),
        u16(0),
        u16(0),
        MATRIX,
        u32(evenWidth << 16),
        u32(evenHeight << 16)
      ),
      box(
        "mdia",
        fullBox("mdhd", 0, 0, u32(0), u32(0), u32(VIDEO_FPS), u32(frames), u16(21956), u16(0)),
        fullBox(
          "hdlr",
          0,
          0,
          u32(0),
          [..."vide"].map((char) => char.charCodeAt(0)),
          new Array(12).fill(0),
          [...new TextEncoder().encode("VideoHandler"), 0]
        ),
        box(
          "minf",
          fullBox("vmhd", 0, 1, new Array(8).fill(0)),
          box("dinf", fullBox("dref", 0, 0, u32(1), fullBox("url ", 0, 1))),
          box(
            "stbl",
            fullBox("stsd", 0, 0, u32(1), avc1),
            fullBox("stts", 0, 0, u32(1), u32(frames), u32(1)),
            fullBox("stsc", 0, 0, u32(1), u32(1), u32(1), u32(1)),
            fullBox("stsz", 0, 0, u32(samples[0].length), u32(frames)),
            fullBox("stco", 0, 0, u32(frames), offsets2.flatMap(u32))
          )
        )
      )
    )
  );
  const ftyp = box(
    "ftyp",
    [..."isom"].map((char) => char.charCodeAt(0)),
    u32(512),
    [..."isomiso2avc1mp41"].map((char) => char.charCodeAt(0))
  );
  const moovLength = moov(new Array(frames).fill(0)).length;
  const dataStart = ftyp.length + moovLength + 8;
  const offsets = Array.from({ length: frames }, (_, index) => dataStart + index % 2 * samples[0].length);
  const mdat = box("mdat", samples[0], samples[1]);
  return Uint8Array.from([...ftyp, ...moov(offsets), ...mdat]);
}
var OPENAI_SECONDS = ["4", "8", "12", "16", "20"];
var OPENAI_SIZES = ["720x1280", "1280x720", "1024x1792", "1792x1024", "1080x1920", "1920x1080"];
var XAI_ASPECT_RATIOS = ["16:9", "9:16", "1:1", "4:3", "3:4", "3:2", "2:3"];
var XAI_RESOLUTIONS = ["480p", "720p"];
var POLL_AFTER_MS = "10";
var EXPIRY_SECONDS = 3600;
var GRAY = { r: 128, g: 128, b: 128, a: 255 };
var VIDEO_ID = /\/videos\/([^/]+)$/;
var VIDEO_CONTENT = /\/videos\/([^/]+)\/content$/;
var VIDEO_REMIX = /\/videos\/([^/]+)\/remix$/;
var GEMINI_START = /^\/(v1|v1beta|v1alpha)\/models\/([^/:]+):predictLongRunning$/;
var GEMINI_OPERATION = /^\/(?:v1|v1beta|v1alpha)\/(?:models\/[^/]+\/)?operations\/([a-z0-9]+)$/;
var GEMINI_FILE = /^\/(?:v1|v1beta|v1alpha)\/files\/([a-z0-9]+):download$/;
var VERTEX_START = /\/publishers\/google\/models\/([^/:]+):predictLongRunning$/;
var VERTEX_FETCH = /\/publishers\/google\/models\/([^/:]+):fetchPredictOperation$/;
function videoEvent(events) {
  return events?.find((event) => event.type === "video" || event.type === "video_error");
}
function createJob(events, decoded, ctx, id) {
  const { job } = decoded.extras;
  const event = videoEvent(events);
  const outcome = event?.type === "video_error" ? { kind: "error", code: event.code, message: event.message } : { kind: "video", ...event?.data === void 0 ? {} : { data: event.data } };
  const created = {
    ...job,
    id,
    status: "queued",
    progress: 0,
    polls: event?.polls ?? 1,
    reads: 0,
    outcome,
    createdAt: CREATED_AT
  };
  ctx.state.jobs.set(id, created);
  return created;
}
function videoBytes(job) {
  if (job.outcome.kind === "video" && job.outcome.data !== void 0) return base64Bytes(job.outcome.data);
  return renderVideo(job.width, job.height, job.seconds);
}
function lookup2(ctx, id, provider) {
  const job = ctx.state.jobs.get(id);
  if (!job || provider !== void 0 && job.provider !== provider)
    fail6(`Video with id '${id}' not found.`, "video_id", "not_found", 404);
  return job;
}
function decodeId(raw) {
  try {
    return decodeURIComponent(raw);
  } catch {
    return fail6("Malformed video id.", "video_id", "invalid_id");
  }
}
function parseSize(value, param = "size") {
  const match = /^(\d+)x(\d+)$/.exec(value);
  if (!match) fail6(`Invalid value for '${param}': '${value}'.`, param);
  return { width: Number(match[1]), height: Number(match[2]) };
}
function inputReference(fields) {
  const upload = fields.files.get("input_reference")?.[0];
  if (upload) return [uploadedPart(upload)];
  const reference = fields.values.input_reference;
  if (reference === void 0 || reference === null) return [];
  if (!isRecord6(reference))
    fail6("Invalid 'input_reference': expected an object or an uploaded image.", "input_reference");
  if (typeof reference.file_id === "string" && reference.file_id !== "") {
    return [{ type: "file", mediaType: "image/*", source: "file_id", ref: reference.file_id }];
  }
  return [imageAttachment(reference.image_url, "input_reference.image_url")];
}
function seconds(fields, fallback) {
  const raw = fields.values.seconds;
  const value = raw === void 0 || raw === null ? fallback : String(raw);
  if (!OPENAI_SECONDS.includes(value)) {
    fail6(
      `Invalid value for 'seconds': '${value}'. Supported values are: ${OPENAI_SECONDS.map((item) => `'${item}'`).join(", ")}.`,
      "seconds"
    );
  }
  return Number(value);
}
function openaiCreate(fields) {
  const prompt = requiredString(fields, "prompt", 32e3);
  const model = optionalString3(fields, "model") ?? "sora-2";
  const size = optionalString3(fields, "size") ?? "720x1280";
  if (!OPENAI_SIZES.includes(size)) {
    fail6(
      `Invalid value for 'size': '${size}'. Supported values are: ${OPENAI_SIZES.map((item) => `'${item}'`).join(", ")}.`,
      "size"
    );
  }
  const files = inputReference(fields);
  return openaiDecoded(model, prompt, files, { seconds: seconds(fields, "4"), ...parseSize(size) });
}
function openaiDecoded(model, prompt, files, shape, remixedFrom) {
  const extras = {
    job: { provider: "openai", model, prompt, samples: 1, ...shape, ...remixedFrom ? { remixedFrom } : {} }
  };
  return {
    request: mediaRequest("openai-videos", "video", model, [{ type: "text", text: prompt }, ...files], false),
    extras
  };
}
function openaiDerived(kind, fields, ctx) {
  const prompt = requiredString(fields, "prompt", 32e3);
  const reference = fields.values.video;
  const pathId = VIDEO_REMIX.exec(ctx.path)?.[1];
  const id = kind === "remix" && pathId ? decodeId(pathId) : isRecord6(reference) && typeof reference.id === "string" ? reference.id : void 0;
  const upload = fields.files.get("video")?.[0];
  if (id === void 0 && !upload) fail6("Missing required parameter: 'video'.", "video", "missing_required_parameter");
  const source = id === void 0 ? void 0 : lookup2(ctx, id, "openai");
  if (source && source.status !== "completed") {
    fail6(
      `Video '${source.id}' is ${source.status}; only a completed video can be used.`,
      "video",
      "invalid_video_state"
    );
  }
  const base = source ?? { model: "sora-2", seconds: 4, width: 720, height: 1280 };
  const added = kind === "extend" ? seconds(fields, "4") : 0;
  return openaiDecoded(
    optionalString3(fields, "model") ?? base.model,
    prompt,
    source ? [{ type: "file", mediaType: "video/mp4", source: "file_id", ref: source.id }] : upload ? [uploadedPart(upload, upload.type || "video/mp4")] : [],
    { seconds: base.seconds + added, width: base.width, height: base.height },
    kind === "remix" ? source?.id : void 0
  );
}
function openaiObject(job) {
  return {
    id: job.id,
    object: "video",
    model: job.model,
    status: job.status,
    progress: job.progress,
    created_at: job.createdAt,
    completed_at: job.status === "completed" || job.status === "failed" ? job.completedAt ?? null : null,
    expires_at: job.status === "completed" && job.completedAt !== void 0 ? job.completedAt + EXPIRY_SECONDS : null,
    seconds: String(job.seconds),
    size: `${job.width}x${job.height}`,
    prompt: job.prompt,
    remixed_from_video_id: job.remixedFrom ?? null,
    error: job.status === "failed" && job.outcome.kind === "error" ? { code: job.outcome.code, message: job.outcome.message } : null
  };
}
function pollHeaders() {
  return { "openai-poll-after-ms": POLL_AFTER_MS };
}
function openaiRender(events, decoded, ctx) {
  const job = createJob(events, decoded, ctx, ctx.makeId("video"));
  return { kind: "json", value: openaiObject(job), headers: pollHeaders(), summary: `video job ${job.id}` };
}
function openaiError(failure, requestId) {
  return chatCodec.errorBody(failure, requestId);
}
function openaiCreateRoute(matches2, decode3) {
  return {
    format: "openai-videos",
    task: "video",
    sample: { type: "video" },
    matches: (method, path) => method === "POST" && matches2(path),
    decode: (body, ctx) => decode3(fieldsOf(body), ctx),
    render: openaiRender,
    errorBody: openaiError
  };
}
function xaiCreate(fields) {
  const prompt = requiredString(fields, "prompt");
  const model = optionalString3(fields, "model") ?? "grok-imagine-video";
  const duration = optionalInteger(fields, "duration", 1, 15) ?? 8;
  const ratio = optionalEnum(fields, "aspect_ratio", XAI_ASPECT_RATIOS) ?? "16:9";
  const resolution = optionalEnum(fields, "resolution", XAI_RESOLUTIONS) ?? "720p";
  const files = [];
  const image = fields.values.image;
  if (isRecord6(image)) files.push(imageAttachment(image.url, "image.url"));
  const extras = {
    job: { provider: "xai", model, prompt, samples: 1, seconds: duration, ...aspectSize(ratio, resolution) }
  };
  return {
    request: mediaRequest("xai-videos", "video", model, [{ type: "text", text: prompt }, ...files], false),
    extras
  };
}
function aspectSize(ratio, resolution) {
  const short = { "360p": 360, "480p": 480, "720p": 720, "1080p": 1080, "4k": 2160 }[resolution.toLowerCase()];
  if (short === void 0) fail6(`Invalid resolution '${resolution}'.`, "resolution");
  const match = /^(\d+):(\d+)$/.exec(ratio);
  if (!match || Number(match[1]) === 0 || Number(match[2]) === 0)
    fail6(`Invalid aspect ratio '${ratio}'.`, "aspect_ratio");
  const w = Number(match[1]);
  const h = Number(match[2]);
  const long = Math.round(short * Math.max(w, h) / Math.min(w, h) / 2) * 2;
  return w >= h ? { width: long, height: short } : { width: short, height: long };
}
function xaiRender(events, decoded, ctx) {
  const sequence = ctx.makeId("x").slice(2).padStart(12, "0");
  const job = createJob(events, decoded, ctx, `00000000-0000-4000-8000-${sequence}`);
  return { kind: "json", value: { request_id: job.id }, summary: `video job ${job.id}` };
}
function xaiObject(job, ctx) {
  if (job.status === "queued" || job.status === "in_progress") return { status: "pending" };
  if (job.outcome.kind === "error")
    return { status: "failed", error: { code: job.outcome.code, message: job.outcome.message } };
  return {
    status: "done",
    video: { url: `${ctx.origin ?? ""}/v1/videos/${job.id}/content`, duration: job.seconds, respect_moderation: true },
    model: job.model
  };
}
function veoDecode(provider, model, fields) {
  const instances = fields.values.instances;
  if (!Array.isArray(instances) || instances.length === 0 || !isRecord6(instances[0])) {
    fail6("instances: expected a non-empty list.", "instances");
  }
  const instance = instances[0];
  const prompt = instance.prompt ?? "";
  if (typeof prompt !== "string" || prompt === "" && !isRecord6(instance.image) && !isRecord6(instance.video))
    fail6("instances[0].prompt is required unless an image or video is provided.", "instances[0].prompt");
  const parameters = isRecord6(fields.values.parameters) ? fields.values.parameters : {};
  const count2 = parameters.sampleCount ?? parameters.numberOfVideos ?? 1;
  if (typeof count2 !== "number" || !Number.isInteger(count2) || count2 < 1 || count2 > 4) {
    fail6("parameters.sampleCount must be an integer from 1 to 4.", "parameters.sampleCount");
  }
  const duration = parameters.durationSeconds ?? 8;
  if (typeof duration !== "number" || !Number.isInteger(duration) || duration < 1 || duration > 8) {
    fail6("parameters.durationSeconds must be an integer from 1 to 8.", "parameters.durationSeconds");
  }
  const ratio = typeof parameters.aspectRatio === "string" ? parameters.aspectRatio : "16:9";
  if (ratio !== "16:9" && ratio !== "9:16")
    fail6("parameters.aspectRatio must be 16:9 or 9:16.", "parameters.aspectRatio");
  const resolution = typeof parameters.resolution === "string" ? parameters.resolution : "720p";
  const files = ["image", "lastFrame", "video"].flatMap((key) => {
    const media = instance[key];
    if (!isRecord6(media)) return [];
    const inline = isRecord6(media.inlineData) ? media.inlineData : media;
    const mediaType = String(inline.mimeType ?? media.mimeType ?? (key === "video" ? "video/mp4" : "image/png"));
    const ref = media.gcsUri ?? media.uri;
    return typeof ref === "string" ? [{ type: "file", mediaType, source: "url", ref: redactedReference(ref, `instances[0].${key}`) }] : [{ type: "file", mediaType, source: "inline", name: key }];
  });
  const storage = parameters.storageUri ?? parameters.gcsOutputDirectory;
  const extras = {
    job: {
      provider,
      model,
      prompt,
      samples: count2,
      seconds: duration,
      ...aspectSize(ratio, resolution),
      ...provider === "vertex" && typeof storage === "string" ? { storageUri: storage.endsWith("/") ? storage : `${storage}/` } : {}
    }
  };
  return {
    request: mediaRequest(
      provider === "gemini" ? "gemini-veo" : "vertex-veo",
      "video",
      model,
      [{ type: "text", text: prompt }, ...files],
      false
    ),
    extras
  };
}
function vertexModelPath(path) {
  return path.slice(path.indexOf("projects/") >= 0 ? path.indexOf("projects/") : path.indexOf("publishers/")).replace(/:predictLongRunning$/, "");
}
function veoOperation(job, name, ctx) {
  if (!isTerminal(job)) return { name };
  if (job.outcome.kind === "error")
    return { name, done: true, error: { code: 3, message: job.outcome.message, status: "INVALID_ARGUMENT" } };
  const samples = Array.from({ length: job.samples }, (_, index) => index);
  if (job.provider === "gemini") {
    const version = /^\/(v1|v1beta|v1alpha)\//.exec(ctx.path)?.[1] ?? "v1beta";
    return {
      name,
      done: true,
      response: {
        "@type": "type.googleapis.com/google.ai.generativelanguage.v1beta.PredictLongRunningResponse",
        generateVideoResponse: {
          generatedSamples: samples.map((index) => ({
            video: { uri: `${ctx.origin ?? ""}/${version}/files/${job.id}s${index}:download?alt=media` }
          }))
        }
      }
    };
  }
  const bytes = job.storageUri ? void 0 : toBase64(videoBytes(job));
  return {
    name,
    done: true,
    response: {
      "@type": "type.googleapis.com/cloud.ai.large_models.vision.GenerateVideoResponse",
      raiMediaFilteredCount: 0,
      videos: samples.map(
        (index) => bytes === void 0 ? { gcsUri: `${job.storageUri}${job.id}/sample_${index}.mp4`, mimeType: "video/mp4" } : { bytesBase64Encoded: bytes, mimeType: "video/mp4" }
      )
    }
  };
}
var GOOGLE_STATUS = {
  400: "INVALID_ARGUMENT",
  401: "UNAUTHENTICATED",
  403: "PERMISSION_DENIED",
  404: "NOT_FOUND",
  409: "ABORTED",
  429: "RESOURCE_EXHAUSTED",
  500: "INTERNAL",
  503: "UNAVAILABLE"
};
function googleError(failure) {
  return {
    error: {
      code: failure.status,
      message: failure.message,
      status: failure.type ?? GOOGLE_STATUS[failure.status] ?? "UNKNOWN"
    }
  };
}
var videoCreateRoutes = [
  openaiCreateRoute(
    (path) => path.endsWith("/videos/edits"),
    (fields, ctx) => openaiDerived("edit", fields, ctx)
  ),
  openaiCreateRoute(
    (path) => path.endsWith("/videos/extensions"),
    (fields, ctx) => openaiDerived("extend", fields, ctx)
  ),
  openaiCreateRoute(
    (path) => VIDEO_REMIX.test(path),
    (fields, ctx) => openaiDerived("remix", fields, ctx)
  ),
  {
    format: "xai-videos",
    task: "video",
    sample: { type: "video" },
    matches: (method, path) => method === "POST" && path.endsWith("/videos/generations"),
    decode: (body) => xaiCreate(fieldsOf(body)),
    render: xaiRender,
    errorBody: openaiError
  },
  openaiCreateRoute(
    (path) => path === "/videos" || path.endsWith("/videos"),
    (fields) => openaiCreate(fields)
  ),
  {
    format: "gemini-veo",
    task: "video",
    sample: { type: "video" },
    matches: (method, path) => method === "POST" && GEMINI_START.test(path),
    decode: (body, ctx) => veoDecode("gemini", GEMINI_START.exec(ctx.path)?.[2] ?? "", fieldsOf(body)),
    render: (events, decoded, ctx) => {
      const job = createJob(events, decoded, ctx, `veo${ctx.makeId("op").slice(3)}`);
      return {
        kind: "json",
        value: { name: `models/${job.model}/operations/${job.id}` },
        summary: `video job ${job.id}`
      };
    },
    errorBody: googleError
  },
  {
    format: "vertex-veo",
    task: "video",
    sample: { type: "video" },
    matches: (method, path) => method === "POST" && VERTEX_START.test(path),
    decode: (body, ctx) => veoDecode("vertex", VERTEX_START.exec(ctx.path)?.[1] ?? "", fieldsOf(body)),
    render: (events, decoded, ctx) => {
      const job = createJob(
        events,
        decoded,
        ctx,
        `00000000-0000-4000-8000-${ctx.makeId("op").slice(3).padStart(12, "0")}`
      );
      return {
        kind: "json",
        value: { name: `${vertexModelPath(ctx.path)}/operations/${job.id}` },
        summary: `video job ${job.id}`
      };
    },
    errorBody: googleError
  }
];
function listVideos(ctx, query) {
  const order = query.get("order") ?? "desc";
  if (order !== "asc" && order !== "desc") fail6(`Invalid value for 'order': '${order}'.`, "order");
  const limit = Number(query.get("limit") ?? "20");
  if (!Number.isInteger(limit) || limit < 1 || limit > 100)
    fail6("Invalid 'limit': expected an integer from 1 to 100.", "limit");
  const all = [...ctx.state.jobs.values()].filter((job) => job.provider === "openai");
  if (order === "desc") all.reverse();
  const after = query.get("after");
  const start = after === null ? 0 : all.findIndex((job) => job.id === after) + 1;
  const page = all.slice(start, start + limit);
  return {
    kind: "json",
    value: {
      object: "list",
      data: page.map(openaiObject),
      first_id: page[0]?.id ?? null,
      last_id: page.at(-1)?.id ?? null,
      has_more: start + limit < all.length
    }
  };
}
var videoStateRoutes = [
  {
    matches: (method, path) => method === "GET" && VIDEO_CONTENT.test(path),
    handle: ({ path, query }, ctx) => {
      const job = lookup2(ctx, decodeId(VIDEO_CONTENT.exec(path)?.[1] ?? ""));
      if (job.status !== "completed")
        fail6(
          `Video '${job.id}' is ${job.status}; content is available once it completes.`,
          "video_id",
          "video_not_ready"
        );
      const variant = query.get("variant") ?? "video";
      if (variant === "thumbnail")
        return { kind: "bytes", data: renderImage("webp", job.width, job.height, GRAY), contentType: "image/webp" };
      if (variant === "spritesheet")
        return { kind: "bytes", data: renderImage("jpeg", job.width, job.height, GRAY), contentType: "image/jpeg" };
      if (variant !== "video") fail6(`Invalid value for 'variant': '${variant}'.`, "variant");
      return { kind: "bytes", data: videoBytes(job), contentType: "video/mp4" };
    },
    errorBody: openaiError
  },
  {
    matches: (method, path) => (method === "GET" || method === "DELETE") && VIDEO_ID.test(path) && !path.endsWith("/videos/generations"),
    handle: ({ method, path }, ctx) => {
      const job = lookup2(ctx, decodeId(VIDEO_ID.exec(path)?.[1] ?? ""));
      if (method === "DELETE") {
        if (job.provider !== "openai") fail6(`Video with id '${job.id}' not found.`, "video_id", "not_found", 404);
        if (!isTerminal(job))
          fail6(
            `Video '${job.id}' is ${job.status}; only a completed or failed video can be deleted.`,
            "video_id",
            "invalid_video_state"
          );
        ctx.state.jobs.delete(job.id);
        return { kind: "json", value: { id: job.id, object: "video.deleted", deleted: true } };
      }
      advance(job);
      return job.provider === "xai" ? { kind: "json", value: xaiObject(job, ctx) } : { kind: "json", value: openaiObject(job), headers: pollHeaders() };
    },
    errorBody: openaiError
  },
  {
    matches: (method, path) => method === "GET" && path.endsWith("/videos"),
    handle: ({ query }, ctx) => listVideos(ctx, query),
    errorBody: openaiError
  },
  {
    matches: (method, path) => method === "GET" && GEMINI_OPERATION.test(path),
    handle: ({ path }, ctx) => {
      const id = GEMINI_OPERATION.exec(path)?.[1] ?? "";
      const job = ctx.state.jobs.get(id);
      if (!job || job.provider !== "gemini") fail6(`Operation ${id} not found.`, void 0, void 0, 404);
      return { kind: "json", value: veoOperation(advance(job), `models/${job.model}/operations/${job.id}`, ctx) };
    },
    errorBody: googleError
  },
  {
    matches: (method, path) => method === "GET" && GEMINI_FILE.test(path),
    handle: ({ path }, ctx) => {
      const file = GEMINI_FILE.exec(path)?.[1] ?? "";
      const match = /^(veo\d+)s(\d+)$/.exec(file);
      const job = match ? ctx.state.jobs.get(match[1]) : void 0;
      if (!job || job.status !== "completed" || Number(match?.[2]) >= job.samples)
        fail6(`File ${file} not found.`, void 0, void 0, 404);
      return { kind: "bytes", data: videoBytes(job), contentType: "video/mp4" };
    },
    errorBody: googleError
  },
  {
    matches: (method, path) => method === "POST" && VERTEX_FETCH.test(path),
    handle: ({ body }, ctx) => {
      const fields = fieldsOf(body);
      const name = typeof fields.values.operationName === "string" ? fields.values.operationName : "";
      const id = /\/operations\/([^/]+)$/.exec(name)?.[1] ?? "";
      const job = ctx.state.jobs.get(id);
      if (!job || job.provider !== "vertex")
        fail6(`Operation ${name || "(missing operationName)"} not found.`, void 0, void 0, 404);
      return { kind: "json", value: veoOperation(advance(job), name, ctx) };
    },
    errorBody: googleError
  }
];
var FORMAT4 = "gemini";
var MAX_INLINE_BYTES2 = 1e8;
var SAMPLE_RATES = [8e3, 16e3, 22050, 24e3, 32e3, 44100, 48e3];
var MODEL_PATH = /\/models\/([^/:]+):(stream)?[gG]enerateContent$/;
function fail7(message, param) {
  throw new AiRequestError(message, param);
}
function isRecord7(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
var FREE_FORM = /* @__PURE__ */ new Set(["args", "response", "parametersJsonSchema", "responseJsonSchema"]);
function camelCase(key) {
  return key.replace(/_([a-z0-9])/g, (_, char) => char.toUpperCase());
}
function protoJson(value) {
  if (Array.isArray(value)) return value.map(protoJson);
  if (!isRecord7(value)) return value;
  return Object.fromEntries(
    Object.entries(value).map(([key, nested]) => {
      const name = camelCase(key);
      if (FREE_FORM.has(name)) return [name, nested];
      if (name === "properties" && isRecord7(nested)) {
        return [name, Object.fromEntries(Object.entries(nested).map(([field, schema]) => [field, protoJson(schema)]))];
      }
      return [name, protoJson(nested)];
    })
  );
}
function jsonSchemaOf(schema) {
  if (Array.isArray(schema)) return schema.map(jsonSchemaOf);
  if (!isRecord7(schema)) return schema;
  return Object.fromEntries(
    Object.entries(schema).map(([key, value]) => [
      key,
      key === "type" && typeof value === "string" ? value.toLowerCase() : jsonSchemaOf(value)
    ])
  );
}
function decodePart(part, path) {
  if (!isRecord7(part)) fail7("Expected a part object.", path);
  if (part.thought === true) return [];
  if (typeof part.text === "string") return [{ type: "text", text: part.text }];
  const inline = part.inlineData;
  if (isRecord7(inline)) {
    const mediaType = String(inline.mimeType ?? "");
    if (mediaType === "") fail7("inlineData.mimeType is required.", `${path}.inlineData.mimeType`);
    if (typeof inline.data !== "string") fail7("inlineData.data is required.", `${path}.inlineData.data`);
    return [inlineFilePart(inline.data, mediaType.toLowerCase(), `${path}.inlineData.data`, MAX_INLINE_BYTES2)];
  }
  const file = part.fileData;
  if (isRecord7(file)) {
    const ref = redactedReference(file.fileUri, `${path}.fileData.fileUri`);
    const mediaType = String(file.mimeType ?? "application/octet-stream");
    return [{ type: "file", mediaType, source: "url", ref }];
  }
  const call = part.functionCall;
  if (isRecord7(call)) {
    const name = String(call.name ?? "");
    if (name === "") fail7("functionCall.name is required.", `${path}.functionCall.name`);
    return [
      {
        type: "tool_call",
        id: typeof call.id === "string" ? call.id : name,
        name,
        arguments: JSON.stringify(call.args ?? {})
      }
    ];
  }
  const response = part.functionResponse;
  if (isRecord7(response)) {
    const name = String(response.name ?? "");
    if (name === "") fail7("functionResponse.name is required.", `${path}.functionResponse.name`);
    return [
      {
        type: "tool_result",
        id: typeof response.id === "string" ? response.id : name,
        name,
        output: JSON.stringify(response.response ?? {})
      }
    ];
  }
  return [];
}
function decodeContents(raw) {
  if (!Array.isArray(raw) || raw.length === 0) fail7("contents is not specified.", "contents");
  return raw.flatMap((content, index) => {
    const path = `contents[${index}]`;
    if (!isRecord7(content)) fail7("Expected a content object.", path);
    if (!Array.isArray(content.parts)) fail7("Expected a parts array.", `${path}.parts`);
    const parts = content.parts.flatMap((part, at) => decodePart(part, `${path}.parts[${at}]`));
    if (content.role === "model") return [{ role: "assistant", parts }];
    const results = parts.filter((part) => part.type === "tool_result");
    const rest = parts.filter((part) => part.type !== "tool_result");
    return [
      ...results.length > 0 ? [{ role: "tool", parts: results }] : [],
      ...rest.length > 0 || results.length === 0 ? [{ role: "user", parts: rest }] : []
    ];
  });
}
function decodeTools4(raw) {
  if (raw === void 0 || raw === null) return [];
  if (!Array.isArray(raw)) fail7("Expected an array of tools.", "tools");
  return raw.flatMap((tool, index) => {
    if (!isRecord7(tool)) fail7("Expected a tool object.", `tools[${index}]`);
    const declarations = tool.functionDeclarations;
    if (declarations === void 0) return [];
    if (!Array.isArray(declarations))
      fail7("Expected an array of function declarations.", `tools[${index}].functionDeclarations`);
    return declarations.map((declaration, at) => {
      const path = `tools[${index}].functionDeclarations[${at}]`;
      if (!isRecord7(declaration) || typeof declaration.name !== "string" || declaration.name === "")
        fail7("A function declaration needs a name.", `${path}.name`);
      const parameters = declaration.parametersJsonSchema ?? (declaration.parameters === void 0 ? void 0 : jsonSchemaOf(declaration.parameters));
      return {
        name: declaration.name,
        ...typeof declaration.description === "string" ? { description: declaration.description } : {},
        ...parameters === void 0 ? {} : { parameters }
      };
    });
  });
}
function decodeToolChoice4(raw, tools) {
  if (!isRecord7(raw) || !isRecord7(raw.functionCallingConfig)) return "auto";
  const config = raw.functionCallingConfig;
  const allowed = Array.isArray(config.allowedFunctionNames) ? config.allowedFunctionNames : [];
  switch (String(config.mode ?? "AUTO").toUpperCase()) {
    case "NONE":
      return "none";
    case "ANY":
      if (typeof allowed[0] === "string") return { name: allowed[0] };
      return tools.length > 0 ? "required" : "auto";
    default:
      return "auto";
  }
}
function decodeOutput4(config) {
  if (config.responseMimeType !== "application/json") return void 0;
  const schema = config.responseJsonSchema ?? (config.responseSchema === void 0 ? void 0 : jsonSchemaOf(config.responseSchema));
  return schema === void 0 ? { kind: "json_object" } : { kind: "json_schema", schema };
}
var AUDIO_TYPES = {
  AUDIO_L16: "audio/L16;codec=pcm",
  AUDIO_WAV: "audio/wav",
  AUDIO_MP3: "audio/mpeg",
  AUDIO_OGG_OPUS: "audio/ogg",
  AUDIO_ALAW: "audio/alaw",
  AUDIO_MULAW: "audio/mulaw"
};
function decodeSpeech(config) {
  const speech = isRecord7(config.speechConfig) ? config.speechConfig : void 0;
  if (speech && isRecord7(speech.multiSpeakerVoiceConfig)) {
    if (speech.voiceConfig !== void 0)
      fail7("voiceConfig and multiSpeakerVoiceConfig are mutually exclusive.", "generationConfig.speechConfig");
    const speakers = speech.multiSpeakerVoiceConfig.speakerVoiceConfigs;
    if (!Array.isArray(speakers) || speakers.length !== 2) {
      fail7(
        "multiSpeakerVoiceConfig needs exactly 2 speakerVoiceConfigs.",
        "generationConfig.speechConfig.multiSpeakerVoiceConfig"
      );
    }
  }
  const format = isRecord7(config.responseFormat) && isRecord7(config.responseFormat.audio) ? config.responseFormat.audio : {};
  const requested = typeof format.mimeType === "string" ? format.mimeType : "AUDIO_L16";
  const mimeType = AUDIO_TYPES[requested];
  if (!mimeType) fail7(`Unsupported audio mimeType ${requested}.`, "generationConfig.responseFormat.audio.mimeType");
  const telephony = requested === "AUDIO_ALAW" || requested === "AUDIO_MULAW";
  const sampleRate = format.sampleRate ?? (telephony ? 8e3 : 24e3);
  if (typeof sampleRate !== "number" || !SAMPLE_RATES.includes(sampleRate)) {
    fail7(`Unsupported audio sampleRate ${String(sampleRate)}.`, "generationConfig.responseFormat.audio.sampleRate");
  }
  return { mimeType, sampleRate };
}
function requestedModalities(raw) {
  const body = protoJson(raw);
  const config = isRecord7(body) && isRecord7(body.generationConfig) ? body.generationConfig : {};
  const requested = Array.isArray(config.responseModalities) ? config.responseModalities : ["TEXT"];
  return requested.map((modality) => typeof modality === "string" ? modality.toUpperCase() : "");
}
function decodeServiceTier(raw) {
  return raw === "flex" || raw === "priority" ? raw : "standard";
}
function decodeGemini(raw, ctx) {
  const body = protoJson(raw);
  if (!isRecord7(body)) fail7("Expected a JSON object body.");
  const match = MODEL_PATH.exec(ctx.path);
  const model = match?.[1] ?? "";
  const config = isRecord7(body.generationConfig) ? body.generationConfig : {};
  const modalities = requestedModalities(body).map((name) => {
    if (!["TEXT", "IMAGE", "AUDIO"].includes(name))
      fail7(`Unsupported response modality ${JSON.stringify(name)}.`, "generationConfig.responseModalities");
    return name;
  });
  if (modalities.includes("AUDIO") && modalities.length > 1)
    fail7("AUDIO cannot be combined with other response modalities.", "generationConfig.responseModalities");
  if (typeof config.candidateCount === "number" && config.candidateCount !== 1)
    fail7("Multiple candidates are not supported.", "generationConfig.candidateCount");
  const task = modalities.includes("AUDIO") ? "speech" : modalities.includes("IMAGE") ? "image" : "text";
  const messages = [];
  const system = body.systemInstruction;
  if (isRecord7(system) && Array.isArray(system.parts)) {
    messages.push({
      role: "system",
      parts: system.parts.flatMap((part, at) => decodePart(part, `systemInstruction.parts[${at}]`))
    });
  }
  messages.push(...decodeContents(body.contents));
  const tools = decodeTools4(body.tools);
  const thinking = isRecord7(config.thinkingConfig) ? config.thinkingConfig : {};
  const maxOutputTokens = typeof config.maxOutputTokens === "number" ? config.maxOutputTokens : void 0;
  const stop = Array.isArray(config.stopSequences) ? config.stopSequences.map(String) : void 0;
  const output = task === "text" ? decodeOutput4(config) : void 0;
  const request = {
    format: FORMAT4,
    ...task === "text" ? {} : { task },
    model,
    messages,
    tools,
    toolChoice: decodeToolChoice4(body.toolConfig, tools),
    parallelToolCalls: true,
    stream: match?.[2] === "stream",
    ...output ? { output } : {},
    reasoning: thinking.includeThoughts === true,
    ...maxOutputTokens === void 0 ? {} : { maxOutputTokens },
    ...stop ? { stop } : {},
    store: false,
    references: [],
    warnings: []
  };
  const imageConfig = isRecord7(config.imageConfig) ? config.imageConfig : {};
  const extras = {
    task,
    modalities,
    includeThoughts: thinking.includeThoughts === true,
    responseId: ctx.makeId("resp").replace("_", ""),
    serviceTier: decodeServiceTier(body.serviceTier),
    ...task === "speech" ? { speech: decodeSpeech(config) } : {},
    ...task === "image" ? {
      image: {
        aspectRatio: typeof imageConfig.aspectRatio === "string" ? imageConfig.aspectRatio : "1:1",
        imageSize: typeof imageConfig.imageSize === "string" ? imageConfig.imageSize : "1K"
      }
    } : {}
  };
  return { request, extras };
}
function geminiFinish(finish) {
  if (finish === "length") return "MAX_TOKENS";
  if (finish === "content_filter") return "SAFETY";
  return "STOP";
}
function promptModality(part) {
  if (part.type !== "file") return "TEXT";
  if (part.mediaType.startsWith("image/")) return "IMAGE";
  if (part.mediaType.startsWith("video/")) return "VIDEO";
  if (part.mediaType.startsWith("audio/")) return "AUDIO";
  return "DOCUMENT";
}
function promptWeight(part) {
  if (part.type === "text") return part.text.length;
  if (part.type === "file") return part.bytes ?? 1;
  if (part.type === "tool_call") return part.arguments.length + part.name.length;
  return part.output.length + (part.name?.length ?? 0);
}
function promptTokensDetails(decoded, input) {
  const order = ["TEXT", "IMAGE", "VIDEO", "AUDIO", "DOCUMENT"];
  const weights = /* @__PURE__ */ new Map();
  for (const message of decoded.request.messages) {
    for (const part of message.parts) {
      const modality = promptModality(part);
      weights.set(modality, (weights.get(modality) ?? 0) + promptWeight(part));
    }
  }
  if (weights.size === 0) return [{ modality: "TEXT", tokenCount: input }];
  const present = order.filter((modality) => weights.has(modality));
  const total = present.reduce((sum, modality) => sum + (weights.get(modality) ?? 0), 0);
  let assigned = 0;
  return present.map((modality, index) => {
    if (index === present.length - 1) return { modality, tokenCount: input - assigned };
    const share = total === 0 ? 0 : Math.floor(input * (weights.get(modality) ?? 0) / total);
    assigned += share;
    return { modality, tokenCount: share };
  });
}
function usageMetadata(reply, decoded) {
  const extras = decoded.extras;
  const candidates = reply.usage.output - reply.usage.reasoning;
  return {
    promptTokenCount: reply.usage.input,
    candidatesTokenCount: candidates,
    ...reply.usage.reasoning > 0 ? { thoughtsTokenCount: reply.usage.reasoning } : {},
    totalTokenCount: reply.usage.input + reply.usage.output,
    promptTokensDetails: promptTokensDetails(decoded, reply.usage.input),
    serviceTier: extras.serviceTier
  };
}
function signatureOf2(seed) {
  return Buffer.from(`emulate:${seed}`).toString("base64");
}
function signTurn(parts, responseId2) {
  const call = parts.findIndex((part) => isRecord7(part) && "functionCall" in part);
  if (call !== -1) {
    const part = parts[call];
    const id = isRecord7(part.functionCall) && typeof part.functionCall.id === "string" ? part.functionCall.id : responseId2;
    return parts.map((value, at) => at === call ? { ...part, thoughtSignature: signatureOf2(id) } : value);
  }
  for (let at = parts.length - 1; at >= 0; at -= 1) {
    const part = parts[at];
    if (isRecord7(part) && typeof part.text === "string" && part.thought !== true) {
      return parts.map(
        (value, index) => index === at ? { ...part, thoughtSignature: signatureOf2(responseId2) } : value
      );
    }
  }
  return parts;
}
function functionCallPart(id, name, args) {
  return { functionCall: { id, name, args: JSON.parse(args) } };
}
function eventParts(reply, extras) {
  return reply.events.flatMap((event) => {
    switch (event.type) {
      case "text":
      case "refusal":
        return [{ text: event.text }];
      case "object":
        return [{ text: JSON.stringify(event.value) }];
      case "reasoning":
        return extras.includeThoughts ? [{ text: event.text, thought: true }] : [];
      case "tool_call":
        return [functionCallPart(event.id, event.name, event.arguments)];
    }
  });
}
function geminiResponse(model, responseId2, parts, tail) {
  return {
    candidates: [
      {
        content: { role: "model", parts },
        index: 0,
        ...tail?.finishReason ? { finishReason: tail.finishReason } : {}
      }
    ],
    ...tail?.usageMetadata ? { usageMetadata: tail.usageMetadata } : {},
    modelVersion: model,
    responseId: responseId2
  };
}
function encodeJson4(reply, decoded) {
  const extras = decoded.extras;
  return geminiResponse(
    decoded.request.model,
    extras.responseId,
    signTurn(eventParts(reply, extras), extras.responseId),
    {
      finishReason: geminiFinish(reply.finish),
      usageMetadata: usageMetadata(reply, decoded)
    }
  );
}
function streamFrames4(reply, decoded) {
  const extras = decoded.extras;
  const model = decoded.request.model;
  const usage = usageMetadata(reply, decoded);
  const frames = [];
  const push = (parts, content) => frames.push({
    data: geminiResponse(model, extras.responseId, parts, { usageMetadata: usage }),
    ...content === void 0 ? {} : { content }
  });
  let calls = [];
  let signedCall = false;
  const flushCalls = () => {
    if (calls.length === 0) return;
    push(signedCall ? calls : signTurn(calls, extras.responseId), "functionCall");
    signedCall = true;
    calls = [];
  };
  for (const event of reply.events) {
    if (event.type === "tool_call") {
      calls.push(functionCallPart(event.id, event.name, event.arguments));
      continue;
    }
    if (event.type === "reasoning" && !extras.includeThoughts) continue;
    flushCalls();
    if (event.type === "text" || event.type === "refusal")
      textChunks(event.text).forEach((piece) => push([{ text: piece }], piece));
    else if (event.type === "object")
      jsonChunks(JSON.stringify(event.value)).forEach((piece) => push([{ text: piece }], piece));
    else if (event.type === "reasoning")
      textChunks(event.text).forEach((piece) => push([{ text: piece, thought: true }], piece));
  }
  flushCalls();
  const hasCalls = reply.events.some((event) => event.type === "tool_call");
  const terminal = hasCalls ? { text: "" } : { text: "", thoughtSignature: signatureOf2(extras.responseId) };
  frames.push({
    data: geminiResponse(model, extras.responseId, [terminal], {
      finishReason: geminiFinish(reply.finish),
      usageMetadata: usage
    })
  });
  return frames;
}
var geminiCodec = {
  format: FORMAT4,
  decode: decodeGemini,
  encodeJson: encodeJson4,
  streamFrames: streamFrames4,
  errorBody: googleError
};
var FORMAT5 = "openai-responses";
var JSON_HEADERS = { "Content-Type": "application/json; charset=utf-8" };
function isRecord8(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function invalid(message, param, code) {
  throw new AiRequestError(message, param, code);
}
function requireString2(value, param, nonEmpty = false) {
  if (typeof value !== "string") invalid(`Expected a string for '${param}'.`, param);
  if (nonEmpty && value.length === 0) invalid(`Expected a non-empty string for '${param}'.`, param);
  return value;
}
function optionalString4(value, param) {
  if (value === void 0 || value === null) return void 0;
  return requireString2(value, param);
}
function requireBoolean(value, param) {
  if (typeof value !== "boolean") invalid(`Expected a boolean for '${param}'.`, param);
  return value;
}
function requireNumber2(value, param) {
  if (typeof value !== "number" || !Number.isFinite(value)) invalid(`Expected a number for '${param}'.`, param);
  return value;
}
function unsupported3(feature, param) {
  invalid(`Unsupported feature: ${feature}. The AI emulator does not implement it.`, param, "unsupported_feature");
}
function textOf2(value) {
  if (typeof value === "string") return value;
  if (value === void 0 || value === null) return "";
  return JSON.stringify(value);
}
var LIST = new Intl.ListFormat("en", { style: "long", type: "conjunction" });
function optionalEnum2(raw, param, values) {
  if (raw === void 0 || raw === null) return void 0;
  if (!values.includes(raw)) {
    invalid(
      `Invalid value: '${textOf2(raw)}'. Supported values are: ${LIST.format(values.map((value) => `'${value}'`))}.`,
      param,
      "invalid_value"
    );
  }
  return raw;
}
function optionalDecimal(raw, param, min, max) {
  if (raw === void 0 || raw === null) return void 0;
  const value = requireNumber2(raw, param);
  if (value > max) {
    invalid(
      `Invalid '${param}': decimal above maximum value. Expected a value <= ${max}, but got ${value} instead.`,
      param,
      "decimal_above_max_value"
    );
  }
  if (value < min) {
    invalid(
      `Invalid '${param}': decimal below minimum value. Expected a value >= ${min}, but got ${value} instead.`,
      param,
      "decimal_below_min_value"
    );
  }
  return value;
}
function functionOutput(output, path) {
  if (typeof output === "string") return { text: output, files: [] };
  if (!Array.isArray(output)) invalid(`Expected a string or array for '${path}.output'.`, `${path}.output`);
  const text2 = [];
  const files = [];
  output.forEach((part, index) => {
    const partPath = `${path}.output[${index}]`;
    if (typeof part === "string") {
      text2.push(part);
      return;
    }
    if (!isRecord8(part)) invalid(`Expected a content part for '${partPath}'.`, partPath);
    if (part.type === "input_text" || part.type === "output_text" || part.type === "text") {
      if (typeof part.text !== "string") invalid(`Expected a string for '${partPath}.text'.`, `${partPath}.text`);
      text2.push(part.text);
      return;
    }
    const attachment = decodeResponsesAttachment(part, partPath);
    if (attachment) {
      files.push(attachment);
      return;
    }
    unsupported3(`function output content type "${String(part.type)}"`, `${partPath}.type`);
  });
  return { text: text2.join(""), files };
}
function decodeReasoning2(raw) {
  if (raw === void 0 || raw === null) return void 0;
  if (!isRecord8(raw)) invalid("Expected an object for 'reasoning'.", "reasoning");
  const reasoning = {};
  const effort = optionalEnum2(raw.effort, "reasoning.effort", REASONING_EFFORTS);
  if (effort !== void 0) reasoning.effort = effort;
  const summary = optionalEnum2(raw.summary, "reasoning.summary", ["auto", "concise", "detailed"]);
  if (summary !== void 0) reasoning.summary = summary;
  const generateSummary = optionalEnum2(raw.generate_summary, "reasoning.generate_summary", [
    "auto",
    "concise",
    "detailed"
  ]);
  if (generateSummary !== void 0) reasoning.generate_summary = generateSummary;
  const context3 = optionalEnum2(raw.context, "reasoning.context", ["auto", "current_turn", "all_turns"]);
  if (context3 !== void 0) reasoning.context = context3;
  const mode = optionalString4(raw.mode, "reasoning.mode");
  if (mode !== void 0) reasoning.mode = mode;
  return reasoning;
}
function decodeTruncation(raw) {
  return optionalEnum2(raw, "truncation", ["auto", "disabled"]) ?? "disabled";
}
function decodeIncludeObfuscation(raw) {
  if (raw === void 0 || raw === null) return true;
  if (!isRecord8(raw)) invalid("Expected an object for 'stream_options'.", "stream_options");
  const value = raw.include_obfuscation;
  if (value === void 0 || value === null) return true;
  return requireBoolean(value, "stream_options.include_obfuscation");
}
function extrasOf(decoded) {
  return decoded.extras;
}
function sendJson(value, status = 200) {
  return new Response(JSON.stringify(value), { status, headers: JSON_HEADERS });
}
function errorBody3(failure) {
  return {
    error: {
      message: failure.message,
      type: failure.type ?? defaultErrorType(failure.status),
      param: failure.param ?? null,
      code: failure.code ?? null
    }
  };
}
function notFound(id) {
  return {
    status: 404,
    type: "invalid_request_error",
    message: `Response with id '${id}' not found.`
  };
}
function decodeFunctionTool(tool, path) {
  const name = requireString2(tool.name, `${path}.name`, true);
  const description = optionalString4(tool.description, `${path}.description`);
  let parameters;
  if (tool.parameters !== void 0 && tool.parameters !== null) {
    if (typeof tool.parameters !== "boolean" && !isRecord8(tool.parameters)) {
      invalid(`Expected a JSON Schema object for '${path}.parameters'.`, `${path}.parameters`);
    }
    parameters = tool.parameters;
  }
  const strict = tool.strict === void 0 || tool.strict === null ? false : requireBoolean(tool.strict, `${path}.strict`);
  return {
    wire: {
      type: "function",
      name,
      ...description === void 0 ? {} : { description },
      parameters: parameters ?? { type: "object" },
      strict
    },
    definition: {
      name,
      ...description === void 0 ? {} : { description },
      ...parameters === void 0 ? {} : { parameters },
      ...strict ? { strict: true } : {}
    }
  };
}
function decodeNamespaceTool(tool, path) {
  const name = requireString2(tool.name, `${path}.name`, true);
  const description = optionalString4(tool.description, `${path}.description`) ?? "";
  if (!Array.isArray(tool.tools)) invalid(`Expected an array of tools for '${path}.tools'.`, `${path}.tools`);
  const nested = [];
  const members = [];
  tool.tools.forEach((child, index) => {
    const childPath = `${path}.tools[${index}]`;
    if (!isRecord8(child)) invalid(`Expected an object for '${childPath}'.`, childPath);
    if (child.type === "custom") {
      const decoded2 = decodeCustomTool(child, childPath);
      nested.push(decoded2.wire);
      members.push({ definition: decoded2.definition, parametersPath: `${childPath}.parameters`, custom: true });
      return;
    }
    if (child.type !== "function") {
      const childType = typeof child.type === "string" ? child.type : "unknown";
      unsupported3(`tool type "${childType}"`, `${childPath}.type`);
    }
    const decoded = decodeFunctionTool(child, childPath);
    nested.push(decoded.wire);
    members.push({ definition: decoded.definition, parametersPath: `${childPath}.parameters`, custom: false });
  });
  return {
    wire: { type: "namespace", name, description, tools: nested },
    members
  };
}
var CUSTOM_TOOL_PARAMETERS = {
  type: "object",
  properties: { input: { type: "string", description: "The tool input as plain text." } },
  required: ["input"],
  additionalProperties: false
};
function decodeCustomTool(tool, path) {
  const name = requireString2(tool.name, `${path}.name`, true);
  const description = optionalString4(tool.description, `${path}.description`);
  const format = tool.format;
  if (format !== void 0 && format !== null && !isRecord8(format)) {
    invalid(`Expected a custom tool format object for '${path}.format'.`, `${path}.format`);
  }
  return {
    wire: {
      type: "custom",
      name,
      ...description === void 0 ? {} : { description },
      ...format === void 0 || format === null ? {} : { format }
    },
    definition: {
      name,
      ...description === void 0 ? {} : { description },
      parameters: CUSTOM_TOOL_PARAMETERS
    }
  };
}
var HOSTED_TOOL_TYPES = /* @__PURE__ */ new Set(["web_search", "tool_search"]);
function canonicalToolName(bare, namespace, shared) {
  return shared.has(bare) ? `${namespace}.${bare}` : bare;
}
function declareTool(tool, path, echo) {
  if (!isRecord8(tool)) invalid(`Expected an object for '${path}'.`, path);
  if (tool.type === "namespace") {
    const decoded2 = decodeNamespaceTool(tool, path);
    return { kind: "namespace", echo, wire: decoded2.wire, namespace: decoded2.wire.name, members: decoded2.members };
  }
  if (tool.type === "custom") {
    const decoded2 = decodeCustomTool(tool, path);
    return {
      kind: "custom",
      echo,
      wire: decoded2.wire,
      definition: decoded2.definition,
      parametersPath: `${path}.parameters`
    };
  }
  if (typeof tool.type === "string" && HOSTED_TOOL_TYPES.has(tool.type)) {
    return { kind: "hosted", echo, wire: tool };
  }
  if (tool.type !== "function") {
    const name = typeof tool.type === "string" ? tool.type : "unknown";
    unsupported3(`tool type "${name}"`, `${path}.type`);
  }
  const decoded = decodeFunctionTool(tool, path);
  return {
    kind: "function",
    echo,
    wire: decoded.wire,
    definition: decoded.definition,
    parametersPath: `${path}.parameters`
  };
}
function additionalToolDeclarations(input) {
  if (!Array.isArray(input)) return [];
  const declarations = [];
  input.forEach((item, index) => {
    if (!isRecord8(item) || item.type !== "additional_tools") return;
    const path = `input[${index}].tools`;
    if (!Array.isArray(item.tools)) invalid(`Expected an array of tools for '${path}'.`, path);
    declarations.push(...item.tools);
  });
  return declarations;
}
function decodeTools5(raw, additional = []) {
  if ((raw === void 0 || raw === null) && additional.length === 0) {
    return { tools: [], definitions: [], parameterParams: [], toolTargets: /* @__PURE__ */ new Map() };
  }
  if (raw !== void 0 && raw !== null && !Array.isArray(raw)) {
    invalid("Expected an array of tools for 'tools'.", "tools");
  }
  const declared = [];
  const listed = Array.isArray(raw) ? raw : [];
  listed.forEach((tool, index) => declared.push(declareTool(tool, `tools[${index}]`, true)));
  additional.forEach((tool, index) => declared.push(declareTool(tool, `additional_tools[${index}]`, false)));
  const uses = /* @__PURE__ */ new Map();
  const countUse = (name) => {
    uses.set(name, (uses.get(name) ?? 0) + 1);
  };
  for (const entry of declared) {
    if (entry.kind === "function" || entry.kind === "custom") countUse(entry.definition.name);
    else if (entry.kind === "namespace") for (const member of entry.members) countUse(member.definition.name);
  }
  const shared = new Set([...uses].filter(([, count2]) => count2 > 1).map(([name]) => name));
  const tools = [];
  const definitions = [];
  const parameterParams = [];
  const topLevel = /* @__PURE__ */ new Set();
  const seen = /* @__PURE__ */ new Set();
  const toolTargets = /* @__PURE__ */ new Map();
  const declareDefinition = (definition, parametersPath, target) => {
    definitions.push(definition);
    parameterParams.push(parametersPath);
    if (target !== void 0) toolTargets.set(definition.name, target);
  };
  for (const entry of declared) {
    if (entry.echo) tools.push(entry.wire);
    if (entry.kind === "function" || entry.kind === "custom") {
      const name = entry.definition.name;
      if (!entry.echo && seen.has(name)) continue;
      seen.add(name);
      topLevel.add(name);
      declareDefinition(
        entry.definition,
        entry.parametersPath,
        entry.kind === "custom" ? { name, custom: true } : void 0
      );
      continue;
    }
    if (entry.kind === "hosted") continue;
    for (const member of entry.members) {
      const name = canonicalToolName(member.definition.name, entry.namespace, shared);
      seen.add(name);
      declareDefinition(
        name === member.definition.name ? member.definition : { ...member.definition, name },
        member.parametersPath,
        {
          name: member.definition.name,
          namespace: entry.namespace,
          ...member.custom ? { custom: true } : {}
        }
      );
    }
  }
  for (const entry of declared) {
    if (entry.kind !== "namespace") continue;
    for (const member of entry.members) {
      const bare = member.definition.name;
      if (!shared.has(bare) || topLevel.has(bare) || toolTargets.has(bare)) continue;
      toolTargets.set(bare, { name: bare, namespace: entry.namespace });
    }
  }
  return { tools, definitions, parameterParams, toolTargets };
}
function decodeToolChoice5(raw) {
  if (raw === void 0 || raw === null) return { choice: "auto", wire: "auto" };
  if (typeof raw === "string") {
    if (raw !== "auto" && raw !== "none" && raw !== "required") {
      unsupported3(`tool_choice "${raw}"`, "tool_choice");
    }
    return { choice: raw, wire: raw };
  }
  if (isRecord8(raw)) {
    if (raw.type === "custom") {
      const name2 = requireString2(raw.name, "tool_choice.name", true);
      const custom = { type: "custom", name: name2 };
      return { choice: { name: name2 }, wire: custom };
    }
    if (raw.type !== "function") {
      const name2 = typeof raw.type === "string" ? raw.type : "unknown";
      unsupported3(`tool_choice type "${name2}"`, "tool_choice.type");
    }
    const name = requireString2(raw.name, "tool_choice.name", true);
    return { choice: { name }, wire: { type: "function", name } };
  }
  invalid("Expected a tool choice string or function object for 'tool_choice'.", "tool_choice");
}
function decodeOutput5(raw) {
  if (raw === void 0 || raw === null) return void 0;
  if (!isRecord8(raw)) invalid("Expected an object for 'text'.", "text");
  optionalEnum2(raw.verbosity, "text.verbosity", ["low", "medium", "high"]);
  const format = raw.format;
  if (format === void 0 || format === null) return void 0;
  if (!isRecord8(format)) invalid("Expected an object for 'text.format'.", "text.format");
  if (format.type === "text" || format.type === void 0) return void 0;
  if (format.type === "json_object") return { kind: "json_object" };
  if (format.type === "json_schema") {
    const name = optionalString4(format.name, "text.format.name");
    optionalString4(format.description, "text.format.description");
    const schema = format.schema;
    if (typeof schema !== "boolean" && !isRecord8(schema)) {
      invalid("Expected a JSON Schema for 'text.format.schema'.", "text.format.schema");
    }
    if (format.strict !== void 0 && format.strict !== null && typeof format.strict !== "boolean") {
      invalid("Expected a boolean for 'text.format.strict'.", "text.format.strict");
    }
    return {
      kind: "json_schema",
      ...name === void 0 ? {} : { name },
      ...format.strict === true ? { strict: true } : {},
      schema
    };
  }
  invalid(`Unsupported text format "${String(format.type)}".`, "text.format.type");
}
function textWire(raw) {
  const wire = { format: { type: "text" }, verbosity: "medium" };
  if (!isRecord8(raw)) return wire;
  const verbosity = optionalEnum2(raw.verbosity, "text.verbosity", ["low", "medium", "high"]);
  if (verbosity !== void 0) wire.verbosity = verbosity;
  const format = raw.format;
  if (isRecord8(format)) {
    if (format.type === "json_object") wire.format = { type: "json_object" };
    else if (format.type === "json_schema") {
      const description = optionalString4(format.description, "text.format.description");
      wire.format = {
        type: "json_schema",
        ...typeof format.name === "string" ? { name: format.name } : {},
        ...description === void 0 ? {} : { description },
        schema: format.schema,
        ...typeof format.strict === "boolean" ? { strict: format.strict } : {}
      };
    }
  }
  return wire;
}
function decodeMessageItem(item, path) {
  const role = item.role === "system" || item.role === "developer" || item.role === "assistant" || item.role === "user" ? item.role : void 0;
  if (!role) invalid(`Unsupported message role for '${path}.role'.`, `${path}.role`);
  const parts = [];
  const content = item.content;
  if (content === void 0 || content === null) {
    invalid(`Missing required parameter: '${path}.content'.`, `${path}.content`);
  }
  if (typeof content === "string") {
    parts.push({ type: "text", text: content });
  } else if (Array.isArray(content)) {
    content.forEach((part, index) => {
      const partPath = `${path}.content[${index}]`;
      if (typeof part === "string") {
        parts.push({ type: "text", text: part });
        return;
      }
      if (!isRecord8(part)) invalid(`Expected a content part for '${partPath}'.`, partPath);
      if (part.type === "input_audio") unsupported3("audio input", `${partPath}.type`);
      if (part.type === "input_text" || part.type === "output_text" || part.type === "text") {
        if (typeof part.text !== "string") invalid(`Expected a string for '${partPath}.text'.`, `${partPath}.text`);
        parts.push({ type: "text", text: part.text });
        return;
      }
      const attachment = decodeResponsesAttachment(part, partPath);
      if (attachment) {
        parts.push(attachment);
        return;
      }
      if (part.type === "refusal") {
        if (typeof part.refusal !== "string")
          invalid(`Expected a string for '${partPath}.refusal'.`, `${partPath}.refusal`);
        parts.push({ type: "text", text: part.refusal });
        return;
      }
      unsupported3(`input content type "${String(part.type)}"`, `${partPath}.type`);
    });
  } else {
    invalid(`Expected a string or array for '${path}.content'.`, `${path}.content`);
  }
  return { role, parts };
}
function namespacedCallName(name, namespace, path) {
  const declared = optionalString4(namespace, `${path}.namespace`);
  return declared === void 0 || declared.length === 0 ? name : `${declared}.${name}`;
}
function decodeFunctionCall(item, path) {
  const callId = requireString2(item.call_id, `${path}.call_id`, true);
  const name = namespacedCallName(requireString2(item.name, `${path}.name`, true), item.namespace, path);
  const args = requireString2(item.arguments, `${path}.arguments`);
  return {
    message: { role: "assistant", parts: [{ type: "tool_call", id: callId, name, arguments: args }] },
    callId,
    name
  };
}
function freeformArguments(input) {
  return JSON.stringify({ input });
}
function freeformInputOf(argumentsText) {
  let parsed;
  try {
    parsed = JSON.parse(argumentsText);
  } catch {
    return argumentsText;
  }
  if (!isRecord8(parsed)) return argumentsText;
  const keys = Object.keys(parsed);
  return keys.length === 1 && typeof parsed.input === "string" ? parsed.input : argumentsText;
}
function decodeCustomToolCall(item, path) {
  const callId = requireString2(item.call_id, `${path}.call_id`, true);
  const name = namespacedCallName(requireString2(item.name, `${path}.name`, true), item.namespace, path);
  const input = requireString2(item.input, `${path}.input`);
  return { role: "assistant", parts: [{ type: "tool_call", id: callId, name, arguments: freeformArguments(input) }] };
}
function decodeCustomToolCallOutput(item, path) {
  const callId = requireString2(item.call_id, `${path}.call_id`, true);
  if (item.output === void 0 || item.output === null) {
    invalid(`Missing required parameter: '${path}.output'.`, `${path}.output`);
  }
  const { text: text2, files } = functionOutput(item.output, path);
  return { role: "tool", parts: [...files, { type: "tool_result", id: callId, output: text2 }] };
}
function decodeFunctionCallOutput(item, path) {
  const callId = requireString2(item.call_id, `${path}.call_id`, true);
  if (item.output === void 0 || item.output === null) {
    invalid(`Missing required parameter: '${path}.output'.`, `${path}.output`);
  }
  const { text: text2, files } = functionOutput(item.output, path);
  return { role: "tool", parts: [...files, { type: "tool_result", id: callId, output: text2 }] };
}
function decodeStoredMessages(items) {
  const messages = [];
  for (const item of items) {
    if (!isRecord8(item)) continue;
    if (Array.isArray(item.parts) && typeof item.role === "string") {
      const parts = [];
      for (const part of item.parts) {
        if (!isRecord8(part) || typeof part.type !== "string") continue;
        if (part.type === "text" && typeof part.text === "string") parts.push({ type: "text", text: part.text });
        else if (part.type === "tool_call" && typeof part.id === "string" && typeof part.name === "string") {
          parts.push({ type: "tool_call", id: part.id, name: part.name, arguments: textOf2(part.arguments) });
        } else if (part.type === "tool_result" && typeof part.id === "string") {
          parts.push({
            type: "tool_result",
            id: part.id,
            ...typeof part.name === "string" ? { name: part.name } : {},
            output: textOf2(part.output)
          });
        } else if (part.type === "file" && typeof part.mediaType === "string") {
          parts.push(part);
        }
      }
      messages.push({ role: item.role, parts });
    }
  }
  return messages;
}
function storedOutputMessages(items) {
  const messages = [];
  for (const item of items) {
    if (!isRecord8(item) || typeof item.type !== "string") continue;
    if (item.type === "message" && item.role === "assistant") {
      const parts = [];
      if (Array.isArray(item.content)) {
        for (const part of item.content) {
          if (!isRecord8(part)) continue;
          if (part.type === "output_text" && typeof part.text === "string")
            parts.push({ type: "text", text: part.text });
          else if (part.type === "refusal" && typeof part.refusal === "string")
            parts.push({ type: "text", text: part.refusal });
        }
      }
      messages.push({ role: "assistant", parts });
    } else if (item.type === "function_call" || item.type === "custom_tool_call") {
      const bare = typeof item.name === "string" ? item.name : "";
      const argumentsText = item.type === "custom_tool_call" ? freeformArguments(textOf2(item.input)) : textOf2(item.arguments);
      messages.push({
        role: "assistant",
        parts: [
          {
            type: "tool_call",
            id: typeof item.call_id === "string" ? item.call_id : "",
            name: typeof item.namespace === "string" && item.namespace.length > 0 ? `${item.namespace}.${bare}` : bare,
            arguments: argumentsText
          }
        ]
      });
    }
  }
  return messages;
}
var MESSAGE_CACHE = /* @__PURE__ */ new WeakMap();
function storedMessages(entry) {
  const cached = MESSAGE_CACHE.get(entry);
  if (cached && cached.input === entry.inputItems && cached.output === entry.outputItems) return cached.messages;
  const messages = [...decodeStoredMessages(entry.inputItems), ...storedOutputMessages(entry.outputItems)];
  MESSAGE_CACHE.set(entry, { input: entry.inputItems, output: entry.outputItems, messages });
  return messages;
}
function replayable(state, id, session) {
  const stored = state.responses.get(id);
  if (stored === void 0) return void 0;
  return stored.session === void 0 || stored.session === session ? stored : void 0;
}
function replayStoredHistory(state, id, session) {
  const head2 = replayable(state, id, session);
  if (!head2) return void 0;
  const chain = [];
  const seen = /* @__PURE__ */ new Set();
  let current = head2;
  let missingParentId;
  while (current !== void 0 && chain.length < state.responses.size) {
    if (seen.has(current.id)) {
      missingParentId = current.id;
      break;
    }
    seen.add(current.id);
    chain.push(current);
    const parentId = current.previousResponseId;
    if (parentId === void 0) break;
    const parent = replayable(state, parentId, session);
    if (!parent) missingParentId = parentId;
    current = parent;
  }
  const messages = [];
  const gaps = missingParentId === void 0 ? [] : [0];
  const itemIds = /* @__PURE__ */ new Set();
  for (const entry of chain.reverse()) {
    const base = messages.length;
    for (const message of storedMessages(entry)) messages.push(message);
    for (const gap of entry.gaps ?? []) gaps.push(base + gap);
    for (const id2 of [...entry.foldedItemIds ?? [], ...itemIdsOf(entry.outputItems)]) itemIds.add(id2);
  }
  return {
    messages,
    gaps,
    itemIds,
    ...missingParentId === void 0 ? {} : { missingParentId }
  };
}
function removeStoredResponse(state, id) {
  const removed = state.responses.get(id);
  if (!removed) return;
  const folded = [...removed.inputItems, ...storedOutputMessages(removed.outputItems).map(messageToJson)];
  const foldedIds = [...removed.foldedItemIds ?? [], ...itemIdsOf(removed.outputItems)];
  for (const child of state.responses.values()) {
    if (child === removed || child.previousResponseId !== id) continue;
    child.inputItems = [...folded, ...child.inputItems];
    const childFoldedIds = [...foldedIds, ...child.foldedItemIds ?? []];
    if (childFoldedIds.length > 0) child.foldedItemIds = childFoldedIds;
    const gaps = [...removed.gaps ?? [], ...(child.gaps ?? []).map((gap) => gap + folded.length)];
    if (gaps.length > 0) child.gaps = gaps;
    if (removed.previousResponseId === void 0) delete child.previousResponseId;
    else child.previousResponseId = removed.previousResponseId;
  }
  state.responses.delete(id);
}
function indexStoredItems(state, session) {
  const items = /* @__PURE__ */ new Map();
  for (const stored of state.responses.values()) {
    if (stored.session !== void 0 && stored.session !== session) continue;
    for (const item of stored.outputItems) {
      if (isRecord8(item) && typeof item.id === "string" && !items.has(item.id)) items.set(item.id, item);
    }
  }
  return items;
}
function itemIdsOf(items) {
  const ids = [];
  for (const item of items) {
    if (isRecord8(item) && typeof item.id === "string") ids.push(item.id);
  }
  return ids;
}
function referencedItem(id, knownItemIds, storedItems) {
  if (knownItemIds.has(id)) return { state: "in_history" };
  const item = storedItems.get(id);
  return item === void 0 ? { state: "unknown" } : { state: "stored", item };
}
function messageToJson(message) {
  return { role: message.role, parts: message.parts };
}
function decode2(body, ctx) {
  if (!isRecord8(body)) invalid("Expected a JSON object request body.");
  const raw = body;
  if (raw.background === true) unsupported3("background mode", "background");
  if (raw.conversation !== void 0 && raw.conversation !== null) unsupported3("the Conversations API", "conversation");
  if (raw.n !== void 0 && raw.n !== null && raw.n !== 1) unsupported3("multiple candidates", "n");
  if (raw.audio !== void 0 && raw.audio !== null) unsupported3("audio input", "audio");
  if (raw.modalities !== void 0 && raw.modalities !== null) unsupported3("audio output", "modalities");
  const model = requireString2(raw.model, "model", true);
  const stream = raw.stream === void 0 || raw.stream === null ? false : requireBoolean(raw.stream, "stream");
  const store = raw.store === void 0 || raw.store === null ? true : requireBoolean(raw.store, "store");
  const instructions = optionalString4(raw.instructions, "instructions");
  const maxOutputTokens = raw.max_output_tokens === void 0 || raw.max_output_tokens === null ? void 0 : requireNumber2(raw.max_output_tokens, "max_output_tokens");
  if (maxOutputTokens !== void 0 && (!Number.isInteger(maxOutputTokens) || maxOutputTokens < 0)) {
    invalid("Expected a non-negative integer for 'max_output_tokens'.", "max_output_tokens");
  }
  const { tools, definitions, parameterParams, toolTargets } = decodeTools5(
    raw.tools,
    additionalToolDeclarations(raw.input)
  );
  assertToolsSupported(model, definitions, (index) => parameterParams[index] ?? `tools[${index}].parameters`);
  const { choice, wire: toolChoiceWire } = decodeToolChoice5(raw.tool_choice);
  const parallelToolCalls = raw.parallel_tool_calls === void 0 || raw.parallel_tool_calls === null ? true : requireBoolean(raw.parallel_tool_calls, "parallel_tool_calls");
  const output = decodeOutput5(raw.text);
  assertOutputSupported(model, output, { format: "text.format", strict: "text.format.strict" });
  const reasoning = decodeReasoning2(raw.reasoning);
  const metadata = decodeMetadata(raw.metadata);
  const previousResponseId = optionalString4(raw.previous_response_id, "previous_response_id");
  if (previousResponseId !== void 0 && !previousResponseId.startsWith("resp_")) {
    invalid(`Expected a response id starting with 'resp_' for 'previous_response_id'.`, "previous_response_id");
  }
  const messages = [];
  if (instructions !== void 0) messages.push({ role: "system", parts: [{ type: "text", text: instructions }] });
  const history = [];
  const ownItems = [];
  const references = [];
  const warnings = [];
  const historyGaps = [];
  const ownGaps = [];
  const knownItemIds = /* @__PURE__ */ new Set();
  let storedItems;
  if (previousResponseId !== void 0) {
    const replay = replayStoredHistory(ctx.state, previousResponseId, ctx.session);
    if (replay) {
      for (const message of replay.messages) history.push(message);
      references.push({ id: previousResponseId, kind: "previous_response", resolved: true });
      for (const gap of replay.gaps) historyGaps.push(gap);
      for (const itemId of replay.itemIds) knownItemIds.add(itemId);
      if (replay.gaps.length > 0) {
        warnings.push(`Response "${previousResponseId}" has unresolved history; continuing with partial context.`);
      }
      if (replay.missingParentId !== void 0) {
        warnings.push(
          `Unknown response "${replay.missingParentId}" in the history chain; continuing with partial context.`
        );
      }
    } else {
      references.push({ id: previousResponseId, kind: "previous_response", resolved: false });
      ownGaps.push(0);
      warnings.push(`Unknown previous_response_id "${previousResponseId}"; continuing with empty context.`);
    }
  }
  const input = raw.input;
  if (input === void 0 || input === null) invalid("Missing required parameter: 'input'.", "input");
  const items = typeof input === "string" ? [{ role: "user", content: input }] : input;
  if (!Array.isArray(items)) invalid("Expected a string or array for 'input'.", "input");
  items.forEach((entry, index) => {
    const path = `input[${index}]`;
    if (typeof entry === "string") {
      ownItems.push({ role: "user", parts: [{ type: "text", text: entry }] });
      return;
    }
    if (!isRecord8(entry)) invalid(`Expected an item for '${path}'.`, path);
    const type = typeof entry.type === "string" ? entry.type : void 0;
    if (type === "item_reference") {
      const id = requireString2(entry.id, `${path}.id`, true);
      storedItems ??= indexStoredItems(ctx.state, ctx.session);
      const referenced = referencedItem(id, knownItemIds, storedItems);
      switch (referenced.state) {
        case "in_history":
          references.push({ id, kind: "item", resolved: true });
          break;
        case "stored":
          references.push({ id, kind: "item", resolved: true });
          knownItemIds.add(id);
          for (const message of storedOutputMessages([referenced.item])) ownItems.push(message);
          break;
        case "unknown":
          references.push({ id, kind: "item", resolved: false });
          warnings.push(`Unknown item_reference "${id}"; dropping it.`);
          break;
      }
      return;
    }
    if (type === "function_call") {
      ownItems.push(decodeFunctionCall(entry, path).message);
      return;
    }
    if (type === "function_call_output") {
      ownItems.push(decodeFunctionCallOutput(entry, path));
      return;
    }
    if (type === "custom_tool_call") {
      ownItems.push(decodeCustomToolCall(entry, path));
      return;
    }
    if (type === "custom_tool_call_output") {
      ownItems.push(decodeCustomToolCallOutput(entry, path));
      return;
    }
    if (type === "additional_tools") return;
    if (type === "reasoning") return;
    if (type === void 0 || type === "message") {
      ownItems.push(decodeMessageItem(entry, path));
      return;
    }
    if (type === "computer_call" || type === "computer_call_output" || type === "file_search_call" || type === "web_search_call" || type === "code_interpreter_call" || type === "image_generation_call" || type === "mcp_call" || type === "local_shell_call" || type === "shell_call" || type === "apply_patch_call" || type === "tool_search_call") {
      unsupported3(`hosted tool input item "${type}"`, `${path}.type`);
    }
    unsupported3(`input item type "${type}"`, `${path}.type`);
  });
  const historyStart = messages.length;
  for (const message of history) messages.push(message);
  const ownStart = messages.length;
  for (const message of ownItems) messages.push(message);
  const gaps = [...historyGaps.map((gap) => historyStart + gap), ...ownGaps.map((gap) => ownStart + gap)];
  const firstGap = gaps.reduce((least, gap) => Math.min(least, gap), Infinity);
  const lastGap = gaps.reduce((most, gap) => Math.max(most, gap), -Infinity);
  const callNames = /* @__PURE__ */ new Map();
  for (const message of messages) {
    for (const part of message.parts) {
      if (part.type === "tool_call") callNames.set(part.id, part.name);
    }
  }
  const answered = /* @__PURE__ */ new Set();
  for (const message of messages) {
    for (const part of message.parts) {
      if (part.type !== "tool_result") continue;
      if (answered.has(part.id)) warnings.push(`Duplicate tool output for "${part.id}"; keeping both outputs.`);
      answered.add(part.id);
    }
  }
  messages.forEach((message, index) => {
    for (const part of message.parts) {
      if (part.type === "tool_result") {
        const name = callNames.get(part.id);
        if (name !== void 0) {
          part.name = name;
        } else if (index >= firstGap) {
          warnings.push(
            `Tool result "${part.id}" does not match a known call; accepting it because referenced history is missing.`
          );
        } else {
          invalid(`No function call found for tool output "${part.id}".`, "input");
        }
      } else if (part.type === "tool_call" && !answered.has(part.id) && index >= lastGap) {
        invalid(`No tool output found for function call ${part.id}.`, "input");
      }
    }
  });
  const request = {
    format: FORMAT5,
    model,
    messages,
    tools: definitions,
    toolChoice: choice,
    parallelToolCalls,
    stream,
    ...output === void 0 ? {} : { output },
    reasoning: reasoning !== void 0,
    ...maxOutputTokens === void 0 ? {} : { maxOutputTokens },
    store,
    ...previousResponseId === void 0 ? {} : { previousResponseId },
    references,
    warnings
  };
  const extras = {
    ...instructions === void 0 ? {} : { instructions },
    tools,
    toolTargets,
    toolChoice: toolChoiceWire,
    temperature: optionalDecimal(raw.temperature, "temperature", 0, 2) ?? 1,
    topP: optionalDecimal(raw.top_p, "top_p", 0, 1) ?? 1,
    text: textWire(raw.text),
    ...reasoning === void 0 ? {} : { reasoning },
    metadata,
    truncation: decodeTruncation(raw.truncation),
    includeObfuscation: decodeIncludeObfuscation(raw.stream_options),
    inputItems: ownItems.map(messageToJson),
    gaps: ownGaps
  };
  return { request, extras };
}
function usageWire(usage) {
  return {
    input_tokens: usage.input,
    input_tokens_details: {
      cached_tokens: 0,
      cache_write_tokens: 0,
      cache_write_tokens_details: { ttl_30m_tokens: 0, ttl_12h_tokens: 0 }
    },
    output_tokens: usage.output,
    output_tokens_details: { reasoning_tokens: usage.reasoning },
    total_tokens: usage.input + usage.output
  };
}
function itemStatus(finish) {
  return responseStatus(finish).status;
}
function buildOutput(reply, ctx, toolTargets) {
  const output = [];
  const structured = /* @__PURE__ */ new Set();
  let text2 = [];
  let kind;
  const textPhase = (from) => reply.events.some((event, position) => position >= from && event.type === "tool_call") ? "commentary" : "final_answer";
  const flushText = (phase) => {
    if (text2.length === 0) return;
    const part = {
      type: "output_text",
      text: text2.join(""),
      annotations: [],
      logprobs: []
    };
    if (kind === "object") structured.add(part);
    output.push({
      id: ctx.makeId("msg"),
      type: "message",
      role: "assistant",
      status: itemStatus(reply.finish),
      content: [part],
      phase
    });
    text2 = [];
    kind = void 0;
  };
  for (let index = 0; index < reply.events.length; index += 1) {
    const event = reply.events[index];
    switch (event.type) {
      case "reasoning": {
        flushText(textPhase(index));
        const id = ctx.makeId("rs");
        output.push({
          id,
          type: "reasoning",
          status: itemStatus(reply.finish),
          summary: [{ type: "summary_text", text: event.text }],
          content: [],
          encrypted_content: Buffer.from(`emulate:${id}`).toString("base64")
        });
        break;
      }
      case "text":
        if (kind === "object") flushText(textPhase(index));
        kind = "text";
        text2.push(event.text);
        break;
      case "object":
        if (kind === "text") flushText(textPhase(index));
        kind = "object";
        text2.push(JSON.stringify(event.value));
        break;
      case "tool_call": {
        flushText(textPhase(index));
        const target = toolTargets.get(event.name);
        if (target?.custom === true) {
          const custom = {
            id: ctx.makeId("ctc"),
            type: "custom_tool_call",
            status: itemStatus(reply.finish),
            call_id: event.id,
            name: target.name,
            input: freeformInputOf(event.arguments),
            ...target.namespace === void 0 ? {} : { namespace: target.namespace }
          };
          output.push(custom);
          break;
        }
        output.push({
          id: ctx.makeId("fc"),
          type: "function_call",
          status: itemStatus(reply.finish),
          call_id: event.id,
          name: target?.name ?? event.name,
          arguments: event.arguments,
          ...target === void 0 ? {} : { namespace: target.namespace }
        });
        break;
      }
      case "refusal":
        flushText(textPhase(index));
        output.push({
          id: ctx.makeId("msg"),
          type: "message",
          role: "assistant",
          status: itemStatus(reply.finish),
          content: [{ type: "refusal", refusal: event.text }],
          phase: "final_answer"
        });
        break;
    }
  }
  flushText(textPhase(reply.events.length));
  return { output, structured };
}
function responseStatus(finish) {
  if (finish === "length") {
    return { status: "incomplete", incompleteDetails: { reason: "max_output_tokens" } };
  }
  if (finish === "content_filter") {
    return { status: "incomplete", incompleteDetails: { reason: "content_filter" } };
  }
  return { status: "completed", incompleteDetails: null };
}
function defaultReasoningContext(model) {
  const version = /gpt-(\d+)(?:\.(\d+))?/.exec(model);
  if (version === null) return "current_turn";
  const major = Number(version[1]);
  const minor = Number(version[2] ?? 0);
  return major > 5 || major === 5 && minor >= 6 ? "all_turns" : "current_turn";
}
function reasoningWire(extras, model) {
  const defaults = {
    context: defaultReasoningContext(model),
    effort: null,
    mode: "standard",
    summary: null
  };
  const requested = extras.reasoning;
  if (requested === void 0) return defaults;
  return {
    ...defaults,
    ...requested,
    context: requested.context === void 0 || requested.context === "auto" ? defaults.context : requested.context
  };
}
function buildResponse(reply, decoded, id, createdAt, output) {
  const { request } = decoded;
  const extras = extrasOf(decoded);
  const { status, incompleteDetails } = responseStatus(reply.finish);
  return {
    id,
    object: "response",
    access_programs: null,
    background: false,
    created_at: createdAt,
    status,
    completed_at: status === "completed" ? createdAt : null,
    error: null,
    image: { context_compression: "disabled" },
    incomplete_details: incompleteDetails,
    input_transformations: [],
    instructions: extras.instructions ?? null,
    max_tool_calls: null,
    metadata: extras.metadata,
    model: request.model,
    moderation: null,
    output,
    parallel_tool_calls: request.parallelToolCalls,
    previous_response_id: request.previousResponseId ?? null,
    prompt_cache_key: null,
    prompt_cache_retention: "24h",
    reasoning: reasoningWire(extras, request.model),
    safety_identifier: null,
    service_tier: "default",
    store: request.store,
    temperature: extras.temperature,
    text: extras.text,
    tool_choice: extras.toolChoice,
    tool_usage: {
      image_gen: {
        input_tokens: 0,
        input_tokens_details: { image_tokens: 0, text_tokens: 0 },
        output_tokens: 0,
        output_tokens_details: { image_tokens: 0, text_tokens: 0 },
        total_tokens: 0
      },
      web_search: { num_requests: 0 }
    },
    tools: extras.tools,
    top_logprobs: 0,
    top_p: extras.topP,
    truncation: extras.truncation,
    usage: usageWire(reply.usage),
    user: null,
    max_output_tokens: request.maxOutputTokens ?? null
  };
}
function preparedFor(reply, decoded, ctx) {
  const cache = decoded.extras;
  const existing = cache.prepared;
  if (existing) return existing;
  const id = ctx.makeId("resp");
  const createdAt = CREATED_AT;
  const { output, structured } = buildOutput(reply, ctx, extrasOf(decoded).toolTargets);
  const response = buildResponse(reply, decoded, id, createdAt, output);
  const prepared = { id, createdAt, output, structured, response };
  cache.prepared = prepared;
  return prepared;
}
function emptyResponse(prepared) {
  return {
    ...prepared.response,
    status: "in_progress",
    output: [],
    incomplete_details: null,
    usage: null,
    completed_at: null,
    service_tier: "auto",
    error: null
  };
}
function obfuscationFor(seed, delta) {
  const alphabet = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  const source = `${seed}:${delta}`;
  let hash = 2166136261;
  for (let index = 0; index < source.length; index += 1) {
    hash = Math.imul(hash ^ source.charCodeAt(index), 16777619) >>> 0;
  }
  const length = 16 - delta.length % 16;
  let pad = "";
  for (let index = 0; index < length; index += 1) {
    hash ^= hash << 13;
    hash >>>= 0;
    hash ^= hash >>> 17;
    hash ^= hash << 5;
    hash >>>= 0;
    pad += alphabet[hash % alphabet.length];
  }
  return pad;
}
function streamFrames5(reply, decoded, ctx) {
  const prepared = preparedFor(reply, decoded, ctx);
  const { includeObfuscation } = extrasOf(decoded);
  const frames = [];
  let sequence = 0;
  const pad = (delta) => includeObfuscation ? { obfuscation: obfuscationFor(`${prepared.id}:${sequence}`, delta) } : {};
  const add = (data, content) => {
    frames.push({
      event: data.type,
      data: { ...data, sequence_number: sequence++ },
      ...content === void 0 ? {} : { content }
    });
  };
  const created = { type: "response.created", response: emptyResponse(prepared) };
  add(created);
  const inProgress = {
    type: "response.in_progress",
    response: emptyResponse(prepared)
  };
  add(inProgress);
  prepared.output.forEach((item, outputIndex) => {
    if (item.type === "message") {
      const added2 = {
        type: "response.output_item.added",
        output_index: outputIndex,
        item: { ...item, status: "in_progress", content: [] }
      };
      add(added2);
      item.content.forEach((part, contentIndex) => {
        if (part.type === "output_text") {
          const partAdded = {
            type: "response.content_part.added",
            item_id: item.id,
            output_index: outputIndex,
            content_index: contentIndex,
            part: { type: "output_text", text: "", annotations: [], logprobs: [] }
          };
          add(partAdded);
          const deltas = prepared.structured.has(part) ? jsonChunks(part.text) : payloadChunks(part.text);
          for (const delta of deltas) {
            const event = {
              type: "response.output_text.delta",
              item_id: item.id,
              output_index: outputIndex,
              content_index: contentIndex,
              delta,
              logprobs: [],
              ...pad(delta)
            };
            add(event, delta);
          }
          const done = {
            type: "response.output_text.done",
            item_id: item.id,
            output_index: outputIndex,
            content_index: contentIndex,
            text: part.text,
            logprobs: []
          };
          add(done);
          const partDone = {
            type: "response.content_part.done",
            item_id: item.id,
            output_index: outputIndex,
            content_index: contentIndex,
            part
          };
          add(partDone);
        } else {
          const refusalPart = part;
          const partAdded = {
            type: "response.content_part.added",
            item_id: item.id,
            output_index: outputIndex,
            content_index: contentIndex,
            part: { type: "refusal", refusal: "" }
          };
          add(partAdded);
          for (const delta of textChunks(refusalPart.refusal)) {
            const event = {
              type: "response.refusal.delta",
              item_id: item.id,
              output_index: outputIndex,
              content_index: contentIndex,
              delta
            };
            add(event, delta);
          }
          const done = {
            type: "response.refusal.done",
            item_id: item.id,
            output_index: outputIndex,
            content_index: contentIndex,
            refusal: refusalPart.refusal
          };
          add(done);
          const partDone = {
            type: "response.content_part.done",
            item_id: item.id,
            output_index: outputIndex,
            content_index: contentIndex,
            part
          };
          add(partDone);
        }
      });
      const itemDone2 = {
        type: "response.output_item.done",
        output_index: outputIndex,
        item
      };
      add(itemDone2);
      return;
    }
    if (item.type === "function_call") {
      const added2 = {
        type: "response.output_item.added",
        output_index: outputIndex,
        item: { ...item, status: "in_progress", arguments: "" }
      };
      add(added2);
      for (const delta of jsonChunks(item.arguments)) {
        const event = {
          type: "response.function_call_arguments.delta",
          item_id: item.id ?? `fc_${outputIndex}`,
          output_index: outputIndex,
          delta,
          ...pad(delta)
        };
        add(event, delta);
      }
      const done = {
        type: "response.function_call_arguments.done",
        item_id: item.id ?? `fc_${outputIndex}`,
        output_index: outputIndex,
        arguments: item.arguments
      };
      add(done);
      const itemDone2 = {
        type: "response.output_item.done",
        output_index: outputIndex,
        item
      };
      add(itemDone2);
      return;
    }
    if (item.type === "custom_tool_call") {
      const custom = item;
      const started = { ...custom, status: "in_progress", input: "" };
      const added2 = {
        type: "response.output_item.added",
        output_index: outputIndex,
        item: started
      };
      add(added2);
      for (const delta of textChunks(custom.input)) {
        const event = {
          type: "response.custom_tool_call_input.delta",
          item_id: custom.id,
          output_index: outputIndex,
          delta
        };
        add(event, delta);
      }
      const done = {
        type: "response.custom_tool_call_input.done",
        item_id: custom.id,
        output_index: outputIndex,
        input: custom.input
      };
      add(done);
      const itemDone2 = {
        type: "response.output_item.done",
        output_index: outputIndex,
        item: custom
      };
      add(itemDone2);
      return;
    }
    const reasoning = item;
    const added = {
      type: "response.output_item.added",
      output_index: outputIndex,
      item: { ...reasoning, status: "in_progress", summary: [] }
    };
    add(added);
    reasoning.summary.forEach((summary, summaryIndex) => {
      const partAdded = {
        type: "response.reasoning_summary_part.added",
        item_id: reasoning.id,
        output_index: outputIndex,
        summary_index: summaryIndex,
        part: { type: "summary_text", text: "" }
      };
      add(partAdded);
      for (const delta of textChunks(summary.text)) {
        const event = {
          type: "response.reasoning_summary_text.delta",
          item_id: reasoning.id,
          output_index: outputIndex,
          summary_index: summaryIndex,
          delta
        };
        add(event);
      }
      const textDone = {
        type: "response.reasoning_summary_text.done",
        item_id: reasoning.id,
        output_index: outputIndex,
        summary_index: summaryIndex,
        text: summary.text
      };
      add(textDone);
      const partDone = {
        type: "response.reasoning_summary_part.done",
        item_id: reasoning.id,
        output_index: outputIndex,
        summary_index: summaryIndex,
        part: summary
      };
      add(partDone);
    });
    const itemDone = {
      type: "response.output_item.done",
      output_index: outputIndex,
      item: reasoning
    };
    add(itemDone);
  });
  const terminal = prepared.response;
  if (terminal.status === "incomplete") {
    const event = {
      type: "response.incomplete",
      response: terminal
    };
    add(event);
  } else {
    const event = {
      type: "response.completed",
      response: terminal
    };
    add(event);
  }
  return frames;
}
function afterReply(reply, decoded, ctx) {
  if (!decoded.request.store && ctx.retain !== true) return;
  const extras = extrasOf(decoded);
  const prepared = preparedFor(reply, decoded, ctx);
  const responses = ctx.state.responses;
  const parent = decoded.request.references.find(
    (reference) => reference.kind === "previous_response" && reference.resolved
  );
  responses.set(prepared.id, {
    id: prepared.id,
    createdAt: prepared.createdAt,
    model: decoded.request.model,
    ...extras.instructions === void 0 ? {} : { instructions: extras.instructions },
    ...parent === void 0 ? {} : { previousResponseId: parent.id },
    // A response kept only for one connection's replay stays bound to it, while a stored one stays readable.
    ...ctx.session === void 0 || decoded.request.store ? {} : { session: ctx.session },
    inputItems: extras.inputItems,
    outputItems: prepared.output,
    response: prepared.response,
    ...extras.gaps.length > 0 ? { gaps: extras.gaps } : {}
  });
  while (responses.size > STORED_RESPONSE_LIMIT) {
    const oldest = responses.keys().next();
    if (oldest.done) break;
    removeStoredResponse(ctx.state, oldest.value);
  }
}
function getStoredResponse(ctx, id) {
  const stored = ctx.state.responses.get(id);
  if (!stored) return sendJson(errorBody3(notFound(id)), 404);
  return sendJson(stored.response);
}
function deleteStoredResponse(ctx, id) {
  const stored = ctx.state.responses.get(id);
  if (!stored) return sendJson(errorBody3(notFound(id)), 404);
  removeStoredResponse(ctx.state, id);
  return sendJson({ id, object: "response.deleted", deleted: true });
}
var responsesCodec = {
  format: FORMAT5,
  decode: decode2,
  encodeJson(reply, decoded, ctx) {
    return preparedFor(reply, decoded, ctx).response;
  },
  streamFrames: streamFrames5,
  errorBody: errorBody3,
  afterReply
};
function round(value) {
  return Math.round(value * 1e3) / 1e3;
}
function timedWords(text2, seconds2) {
  const words = text2.split(/\s+/).filter((word) => word !== "");
  const total = words.reduce((sum, word) => sum + word.length + 1, 0);
  let at = 0;
  return words.map((word) => {
    const span = total === 0 ? 0 : (word.length + 1) / total * seconds2;
    const timed = { word, start: round(at), end: round(at + span) };
    at += span;
    return timed;
  });
}
function timedSegments(text2, seconds2) {
  const positions = [...text2.matchAll(/\S+/g)].map((match) => match.index);
  const segments = [];
  let current = [];
  let first = 0;
  const flush = (next) => {
    if (current.length === 0) return;
    segments.push({
      text: current.map((word) => word.word).join(" "),
      source: text2.slice(segments.length === 0 ? 0 : positions[first], positions[next] ?? text2.length),
      start: current[0].start,
      end: current[current.length - 1].end,
      words: current
    });
    first = next;
    current = [];
  };
  timedWords(text2, seconds2).forEach((word, index) => {
    current.push(word);
    if (/[.!?]$/.test(word.word)) flush(index + 1);
  });
  flush(positions.length);
  return segments;
}
function clock(seconds2, separator) {
  const ms = Math.round(seconds2 * 1e3);
  const pad = (value, width = 2) => String(value).padStart(width, "0");
  return `${pad(Math.floor(ms / 36e5))}:${pad(Math.floor(ms / 6e4) % 60)}:${pad(Math.floor(ms / 1e3) % 60)}${separator}${pad(ms % 1e3, 3)}`;
}
function toSrt(segments) {
  return segments.map(
    (segment, index) => `${index + 1}
${clock(segment.start, ",")} --> ${clock(segment.end, ",")}
${segment.text}
`
  ).join("\n");
}
function toVtt(segments) {
  return `WEBVTT

${segments.map((segment) => `${clock(segment.start, ".")} --> ${clock(segment.end, ".")}
${segment.text}
`).join("\n")}`;
}
var LANGUAGE_NAMES = {
  en: "english",
  es: "spanish",
  fr: "french",
  de: "german",
  it: "italian",
  pt: "portuguese",
  nl: "dutch",
  ja: "japanese",
  ko: "korean",
  zh: "chinese",
  hi: "hindi",
  ar: "arabic",
  ru: "russian"
};
function languageName(code) {
  if (code === void 0) return "english";
  return LANGUAGE_NAMES[code.toLowerCase()] ?? code;
}
var SPEECH_FORMATS = ["mp3", "opus", "aac", "flac", "wav", "pcm"];
var SPEECH_CONTENT_TYPES = {
  mp3: "audio/mpeg",
  opus: "audio/opus",
  aac: "audio/aac",
  flac: "audio/flac",
  wav: "audio/wav",
  pcm: "audio/pcm"
};
var TRANSCRIPT_FORMATS = ["json", "text", "srt", "verbose_json", "vtt", "diarized_json"];
var WHISPER_FORMATS = ["json", "text", "srt", "verbose_json", "vtt"];
var AUDIO_CHUNK_BYTES = 8192;
function isLegacyTts(model) {
  return model === "tts-1" || model === "tts-1-hd";
}
function decodeSpeech2(fields) {
  const model = requiredString(fields, "model");
  const input = requiredString(fields, "input", 4096);
  const voice = fields.values.voice;
  if (voice === void 0 || voice === null || voice === "") {
    fail6("Missing required parameter: 'voice'.", "voice", "missing_required_parameter");
  }
  if (typeof voice !== "string" && !(isRecord6(voice) && typeof voice.id === "string" && voice.id !== "")) {
    fail6("Invalid 'voice': expected a voice name or an object with an id.", "voice", "invalid_type");
  }
  const instructions = optionalString3(fields, "instructions");
  if (instructions !== void 0 && isLegacyTts(model)) {
    fail6(`Instructions are not supported for model '${model}'.`, "instructions", "unsupported_parameter");
  }
  if (instructions !== void 0 && instructions.length > 4096) {
    fail6("'instructions' is too long. Maximum length is 4096 characters.", "instructions", "string_above_max_length");
  }
  const format = optionalEnum(fields, "response_format", SPEECH_FORMATS) ?? "mp3";
  const speed = optionalNumber(fields, "speed", 0.25, 4) ?? 1;
  const streamFormat = optionalEnum(fields, "stream_format", ["audio", "sse"]) ?? "audio";
  if (streamFormat === "sse" && isLegacyTts(model)) {
    fail6(`stream_format 'sse' is not supported for model '${model}'.`, "stream_format", "unsupported_parameter");
  }
  const extras = { input, format, seconds: speechSeconds(input, speed), sse: streamFormat === "sse" };
  return {
    request: mediaRequest("openai-audio", "speech", model, [{ type: "text", text: input }], streamFormat === "sse"),
    extras
  };
}
function speechBytes(events, format, seconds2, sampleRate = 24e3) {
  const scripted = events?.find((event) => event.type === "audio");
  if (scripted?.type === "audio" && scripted.data !== void 0) return base64Bytes(scripted.data);
  return renderAudio(format, { seconds: seconds2, sampleRate });
}
function renderSpeech(events, decoded) {
  const extras = decoded.extras;
  const audio = speechBytes(events, extras.format, extras.seconds);
  const summary = `${extras.format} audio, ${audio.length} bytes`;
  if (!extras.sse) return { kind: "bytes", data: audio, contentType: SPEECH_CONTENT_TYPES[extras.format], summary };
  const frames = [];
  for (let at = 0; at < audio.length; at += AUDIO_CHUNK_BYTES) {
    const chunk2 = toBase64(audio.subarray(at, at + AUDIO_CHUNK_BYTES));
    frames.push({ data: { type: "speech.audio.delta", audio: chunk2 }, content: chunk2 });
  }
  const input = textTokens(extras.input);
  const output = Math.ceil(extras.seconds * 20);
  frames.push({
    data: {
      type: "speech.audio.done",
      usage: { input_tokens: input, output_tokens: output, total_tokens: input + output }
    }
  });
  return { kind: "sse", frames, summary };
}
function allowedFormats(model, task) {
  if (task === "translate") return WHISPER_FORMATS;
  if (model.startsWith("gpt-4o-transcribe-diarize")) return ["json", "text", "diarized_json"];
  if (model.startsWith("gpt-4o-transcribe") || model.startsWith("gpt-4o-mini-transcribe")) return ["json"];
  return WHISPER_FORMATS;
}
function decodeTranscript(task, fields) {
  const file = fields.files.get("file")?.[0];
  if (!file) fail6("Missing required parameter: 'file'.", "file", "missing_required_parameter");
  if (file.bytes.length === 0) fail6("The audio file is empty.", "file");
  const model = requiredString(fields, "model");
  const isWhisper = model.startsWith("whisper");
  const format = optionalEnum(fields, "response_format", TRANSCRIPT_FORMATS) ?? "json";
  const allowed = allowedFormats(model, task);
  if (!allowed.includes(format)) {
    fail6(
      `response_format '${format}' is not compatible with model '${model}'. Use ${allowed.map((item) => `'${item}'`).join(", ")}.`,
      "response_format",
      "unsupported_value"
    );
  }
  const granularities = optionalStrings(fields, "timestamp_granularities") ?? [];
  for (const granularity of granularities) {
    if (granularity !== "word" && granularity !== "segment") {
      fail6(`Invalid value for 'timestamp_granularities': '${granularity}'.`, "timestamp_granularities");
    }
  }
  if (granularities.length > 0 && format !== "verbose_json") {
    fail6(
      "timestamp_granularities requires response_format 'verbose_json'.",
      "timestamp_granularities",
      "unsupported_value"
    );
  }
  const include = optionalStrings(fields, "include") ?? [];
  if (include.some((item) => item !== "logprobs")) fail6("Invalid value for 'include'.", "include");
  if (include.length > 0 && (format !== "json" || isWhisper)) {
    fail6(
      "include[]=logprobs requires response_format 'json' and a gpt-4o transcription model.",
      "include",
      "unsupported_value"
    );
  }
  optionalNumber(fields, "temperature", 0, 1);
  const stream = task === "transcribe" && !isWhisper && (optionalBoolean2(fields, "stream") ?? false);
  const language = task === "translate" ? "en" : optionalString3(fields, "language") ?? "en";
  const prompt = optionalString3(fields, "prompt");
  const mediaType = file.type && file.type !== "application/octet-stream" ? file.type : sniffAudioType(file.bytes) ?? "application/octet-stream";
  const extras = {
    task,
    model,
    format,
    stream,
    seconds: audioSeconds(file.bytes),
    fileName: file.name || "audio",
    language,
    granularities,
    logprobs: include.length > 0
  };
  return {
    request: mediaRequest(
      "openai-audio",
      "transcription",
      model,
      [...prompt ? [{ type: "text", text: prompt }] : [], uploadedPart(file, mediaType)],
      stream
    ),
    extras
  };
}
function transcriptText(events, fileName2) {
  const scripted = events?.filter((event) => event.type === "text");
  if (scripted && scripted.length > 0)
    return scripted.map((event) => event.type === "text" ? event.text : "").join("");
  return `This is a deterministic transcript of ${fileName2}.`;
}
function tokenUsage(text2, seconds2) {
  const audio = Math.ceil(seconds2 * 10);
  const output = textTokens(text2);
  return {
    type: "tokens",
    input_tokens: audio,
    input_token_details: { text_tokens: 0, audio_tokens: audio },
    output_tokens: output,
    total_tokens: audio + output
  };
}
function logprobOf(token) {
  return { token, logprob: -0.1, bytes: [...new TextEncoder().encode(token)] };
}
function diarizedSegment(segment, index) {
  return {
    type: "transcript.text.segment",
    id: `seg_${String(index + 1).padStart(3, "0")}`,
    start: segment.start,
    end: segment.end,
    text: segment.text,
    speaker: "A"
  };
}
function renderTranscript(events, decoded) {
  const extras = decoded.extras;
  const text2 = transcriptText(events, extras.fileName);
  const segments = timedSegments(text2, extras.seconds);
  const usage = extras.model.startsWith("whisper") ? { type: "duration", seconds: Math.ceil(extras.seconds) } : tokenUsage(text2, extras.seconds);
  const summary = text2.length > 200 ? `${text2.slice(0, 197)}...` : text2;
  if (extras.stream) {
    const frames = [];
    const deltas = [];
    const pushDeltas = (value, segmentId) => {
      for (const delta of textChunks(value)) {
        deltas.push(delta);
        const logprobs2 = extras.logprobs ? { logprobs: [logprobOf(delta)] } : {};
        const segment = segmentId === void 0 ? {} : { segment_id: segmentId };
        frames.push({ data: { type: "transcript.text.delta", delta, ...logprobs2, ...segment }, content: delta });
      }
    };
    if (extras.format === "diarized_json") {
      segments.forEach((segment, index) => {
        const event = diarizedSegment(segment, index);
        pushDeltas(segment.source, event.id);
        frames.push({ data: event });
      });
    } else {
      pushDeltas(text2);
    }
    const logprobs = extras.logprobs ? { logprobs: deltas.map(logprobOf) } : {};
    frames.push({ data: { type: "transcript.text.done", text: text2, ...logprobs, usage } });
    return { kind: "sse", frames, summary };
  }
  switch (extras.format) {
    case "text":
      return { kind: "text", text: `${text2}
`, contentType: "text/plain; charset=utf-8", summary };
    case "srt":
      return { kind: "text", text: toSrt(segments), contentType: "text/plain; charset=utf-8", summary };
    case "vtt":
      return { kind: "text", text: toVtt(segments), contentType: "text/plain; charset=utf-8", summary };
    case "verbose_json": {
      const wantWords = extras.granularities.includes("word");
      const wantSegments = extras.granularities.length === 0 || extras.granularities.includes("segment");
      return {
        kind: "json",
        summary,
        value: {
          task: extras.task,
          language: languageName(extras.language),
          duration: extras.seconds,
          text: text2,
          ...wantSegments ? {
            segments: segments.map((segment, id) => ({
              id,
              seek: 0,
              start: segment.start,
              end: segment.end,
              text: ` ${segment.text}`,
              tokens: [],
              temperature: 0,
              avg_logprob: -0.1,
              compression_ratio: 1,
              no_speech_prob: 0
            }))
          } : {},
          ...wantWords ? { words: segments.flatMap((segment) => segment.words) } : {},
          usage
        }
      };
    }
    case "diarized_json":
      return {
        kind: "json",
        summary,
        value: {
          task: "transcribe",
          duration: extras.seconds,
          text: text2,
          segments: segments.map(diarizedSegment),
          usage
        }
      };
    case "json":
      return {
        kind: "json",
        summary,
        value: {
          text: text2,
          ...extras.logprobs ? {
            logprobs: timedWords(text2, extras.seconds).map((word) => logprobOf(word.word))
          } : {},
          ...extras.task === "translate" ? {} : { usage }
        }
      };
  }
}
function audioRoute(suffix, task, decode3, render) {
  return {
    format: "openai-audio",
    task,
    sample: task === "speech" ? { type: "audio" } : { type: "text", text: "Replace with the expected transcript." },
    matches: (method, path) => method === "POST" && (path === suffix || path.endsWith(suffix)),
    decode: (body) => decode3(fieldsOf(body)),
    render,
    errorBody: (failure, requestId) => chatCodec.errorBody(failure, requestId)
  };
}
var openaiAudioRoutes = [
  audioRoute("/audio/speech", "speech", decodeSpeech2, renderSpeech),
  audioRoute(
    "/audio/transcriptions",
    "transcription",
    (fields) => decodeTranscript("transcribe", fields),
    renderTranscript
  ),
  audioRoute(
    "/audio/translations",
    "transcription",
    (fields) => decodeTranscript("translate", fields),
    renderTranscript
  )
];
var TTS_PATH = /\/v1\/text-to-speech\/([^/]+)(\/stream)?(\/with-timestamps)?$/;
var STT_PATH = /\/v1\/speech-to-text$/;
var PCM_RATES = [8e3, 16e3, 22050, 24e3, 32e3, 44100, 48e3];
var CODECS = {
  mp3: { format: "mp3", rates: [22050, 24e3, 44100] },
  pcm: { format: "pcm", rates: PCM_RATES },
  wav: { format: "wav", rates: PCM_RATES },
  ulaw: { format: "ulaw", rates: [8e3] },
  alaw: { format: "alaw", rates: [8e3] },
  opus: { format: "opus", rates: [48e3] }
};
function outputFormat(value) {
  const [codec, rate] = value.split("_");
  const sampleRate = Number(rate);
  const spec = Object.hasOwn(CODECS, codec) ? CODECS[codec] : void 0;
  if (!spec || !spec.rates.includes(sampleRate)) {
    fail6(`Invalid output_format '${value}'.`, "output_format", "invalid_output_format", 422);
  }
  const format = spec.format;
  return { format, sampleRate, contentType: format === "opus" ? "audio/ogg" : AUDIO_MEDIA_TYPES[format] };
}
function decodeTts(fields, path, query) {
  const match = TTS_PATH.exec(path);
  const text2 = requiredString(fields, "text");
  const model = optionalString3(fields, "model_id") ?? "eleven_multilingual_v2";
  const { format, sampleRate, contentType } = outputFormat(query.get("output_format") ?? "mp3_44100_128");
  const extras = { text: text2, format, sampleRate, contentType, timestamps: match?.[3] !== void 0 };
  return {
    request: mediaRequest("elevenlabs", "speech", model, [{ type: "text", text: text2 }], match?.[2] !== void 0),
    extras
  };
}
function renderTts(events, decoded) {
  const extras = decoded.extras;
  const seconds2 = speechSeconds(extras.text);
  const audio = speechBytes(events, extras.format, seconds2, extras.sampleRate);
  const summary = `${extras.format} audio, ${audio.length} bytes`;
  if (!extras.timestamps) return { kind: "bytes", data: audio, contentType: extras.contentType, summary };
  const characters = [...extras.text];
  const step = characters.length === 0 ? 0 : seconds2 / characters.length;
  const alignment = {
    characters,
    character_start_times_seconds: characters.map((_, index) => Math.round(index * step * 1e3) / 1e3),
    character_end_times_seconds: characters.map((_, index) => Math.round((index + 1) * step * 1e3) / 1e3)
  };
  const value = { audio_base64: toBase64(audio), alignment, normalized_alignment: alignment };
  if (decoded.request.stream) {
    return { kind: "text", text: `${JSON.stringify(value)}
`, contentType: "application/json", summary };
  }
  return { kind: "json", summary, value };
}
function decodeStt(fields) {
  const model = requiredString(fields, "model_id");
  const file = fields.files.get("file")?.[0];
  const sourceUrl = optionalString3(fields, "cloud_storage_url") ?? optionalString3(fields, "source_url");
  if (!file && !sourceUrl) fail6("Provide either file or cloud_storage_url.", "file", "invalid_parameters", 422);
  const granularity = optionalEnum(fields, "timestamps_granularity", ["none", "word", "character"]) ?? "word";
  optionalNumber(fields, "num_speakers", 1, 32);
  const extras = {
    seconds: file ? audioSeconds(file.bytes) : 1,
    fileName: file?.name || "audio",
    language: optionalString3(fields, "language_code") ?? "en",
    diarize: optionalBoolean2(fields, "diarize") ?? false,
    granularity
  };
  const part = file ? uploadedPart(file, file.type && file.type !== "application/octet-stream" ? file.type : sniffAudioType(file.bytes)) : {
    type: "file",
    mediaType: "audio/*",
    source: "url",
    ref: redactedReference(sourceUrl, "cloud_storage_url")
  };
  return {
    request: mediaRequest("elevenlabs", "transcription", model, [part], false),
    extras
  };
}
function characterTimings(value, start, end) {
  const characters = Array.from(value);
  const span = (end - start) / characters.length;
  const round3 = (seconds2) => Math.round(seconds2 * 1e3) / 1e3;
  return characters.map((char, index) => ({
    text: char,
    start: round3(start + index * span),
    end: round3(start + (index + 1) * span)
  }));
}
function renderStt(events, decoded) {
  const extras = decoded.extras;
  const text2 = transcriptText(events, extras.fileName);
  const entry = (value, start, end, type) => ({
    text: value,
    start,
    end,
    type,
    logprob: 0,
    ...extras.diarize ? { speaker_id: "speaker_0" } : {},
    ...extras.granularity === "character" ? { characters: characterTimings(value, start, end) } : {}
  });
  const words = extras.granularity === "none" ? [] : timedWords(text2, extras.seconds).flatMap((word, index, all) => [
    entry(word.word, word.start, word.end, "word"),
    ...index < all.length - 1 ? [entry(" ", word.end, all[index + 1].start, "spacing")] : []
  ]);
  return {
    kind: "json",
    summary: text2.length > 200 ? `${text2.slice(0, 197)}...` : text2,
    value: {
      language_code: extras.language,
      language_probability: 1,
      text: text2,
      words,
      transcription_id: decoded.extras.transcriptionId,
      audio_duration_secs: extras.seconds
    }
  };
}
function unprocessable(decode3) {
  try {
    return decode3();
  } catch (error) {
    if (error instanceof AiRequestError && error.status === 400) {
      throw new AiRequestError(error.message, error.param, error.code, 422);
    }
    throw error;
  }
}
function errorBody4(failure) {
  return { detail: { status: failure.code ?? "error", message: failure.message } };
}
var elevenLabsRoutes = [
  {
    format: "elevenlabs",
    task: "speech",
    sample: { type: "audio" },
    matches: (method, path) => method === "POST" && TTS_PATH.test(path),
    decode: (body, ctx, query) => unprocessable(() => decodeTts(fieldsOf(body), ctx.path, query)),
    render: renderTts,
    errorBody: errorBody4,
    requestIdHeader: "request-id"
  },
  {
    format: "elevenlabs",
    task: "transcription",
    sample: { type: "text", text: "Replace with the expected transcript." },
    matches: (method, path) => method === "POST" && STT_PATH.test(path),
    decode: (body, ctx) => {
      const decoded = unprocessable(() => decodeStt(fieldsOf(body)));
      decoded.extras.transcriptionId = ctx.makeId("transcription");
      return decoded;
    },
    render: renderStt,
    errorBody: errorBody4,
    requestIdHeader: "request-id"
  }
];
var OUTPUT_FORMATS = ["png", "jpeg", "webp", "gif", "svg"];
var QUALITIES = ["auto", "low", "medium", "high", "xhigh", "max", "standard", "hd"];
var BACKGROUNDS = ["auto", "transparent", "opaque"];
var QUALITY_TOKENS = { low: 272, medium: 1056, high: 4160 };
var MAX_SIDE = 3840;
function parseSize2(value) {
  const match = /^(\d+)x(\d+)$/.exec(value);
  const width = match ? Number(match[1]) : 0;
  const height = match ? Number(match[2]) : 0;
  if (!match || width < 16 || height < 16 || width % 16 !== 0 || height % 16 !== 0 || Math.max(width, height) > MAX_SIDE || Math.max(width, height) > 3 * Math.min(width, height)) {
    fail6(
      `Invalid size '${value}'. Use 'auto' or WIDTHxHEIGHT with both sides divisible by 16, each at most ${MAX_SIDE}, and an aspect ratio between 1:3 and 3:1.`,
      "size"
    );
  }
  return { width, height };
}
function aspectSize2(ratio, resolution) {
  const match = /^(\d+(?:\.\d+)?):(\d+(?:\.\d+)?)$/.exec(ratio === "auto" ? "1:1" : ratio);
  const w = Number(match?.[1]);
  const h = Number(match?.[2]);
  if (!(w > 0 && h > 0 && Number.isFinite(w) && Number.isFinite(h)))
    fail6(`Invalid aspect_ratio '${ratio}'.`, "aspect_ratio");
  const long = resolution === "2k" ? 2048 : 1024;
  const top = Math.max(w, h);
  const round3 = (side) => Math.max(16, Math.round(long * (side / top) / 16) * 16);
  return { width: round3(w), height: round3(h) };
}
function imageReference(entry, param) {
  if (!isRecord6(entry)) fail6(`Invalid type for '${param}': expected an object.`, param, "invalid_type");
  if (typeof entry.file_id === "string" && entry.file_id !== "") {
    return { type: "file", mediaType: "image/*", source: "file_id", ref: entry.file_id };
  }
  const url = entry.image_url ?? entry.url;
  return imageAttachment(url, `${param}.${entry.image_url === void 0 ? "url" : "image_url"}`);
}
function editInputs(fields) {
  const uploads = [...fields.files.get("image") ?? []].map(
    (file) => uploadedPart(file, file.type || sniffImageType(file.bytes))
  );
  const raw = fields.values.images ?? (fields.values.image === void 0 ? void 0 : [fields.values.image]);
  if (raw !== void 0 && !Array.isArray(raw))
    fail6("Invalid type for 'images': expected an array.", "images", "invalid_type");
  const references = (raw ?? []).map((entry, index) => imageReference(entry, `images[${index}]`));
  const inputs = [...uploads, ...references];
  if (inputs.length === 0) fail6("Missing required parameter: 'image'.", "image", "missing_required_parameter");
  if (inputs.length > 16) fail6("Invalid 'image': at most 16 images may be provided.", "image");
  const mask = fields.files.get("mask")?.[0];
  if (mask) inputs.push({ ...uploadedPart(mask, mask.type || sniffImageType(mask.bytes)), name: mask.name || "mask" });
  else if (fields.values.mask !== void 0)
    inputs.push({ ...imageReference(fields.values.mask, "mask"), name: "mask" });
  return inputs;
}
function decodeImages(operation, fields) {
  const prompt = requiredString(fields, "prompt", 32e3);
  const model = optionalString3(fields, "model") ?? "gpt-image-2";
  const n = optionalInteger(fields, "n", 1, 10) ?? 1;
  const quality = optionalEnum(fields, "quality", QUALITIES) ?? "auto";
  const background = optionalEnum(fields, "background", BACKGROUNDS) ?? "auto";
  const outputFormat2 = optionalEnum(fields, "output_format", OUTPUT_FORMATS) ?? "png";
  optionalInteger(fields, "output_compression", 0, 100);
  const responseFormat = optionalEnum(fields, "response_format", ["b64_json", "url"]) ?? "b64_json";
  const stream = optionalBoolean2(fields, "stream") ?? false;
  const partialImages = optionalInteger(fields, "partial_images", 0, 3) ?? 0;
  if (background === "transparent" && (outputFormat2 === "jpeg" || outputFormat2 === "svg")) {
    fail6(`Transparent backgrounds require output_format 'png', 'webp', or 'gif', not '${outputFormat2}'.`, "background");
  }
  const requestedSize = optionalString3(fields, "size") ?? "auto";
  const { width, height } = requestedSize !== "auto" ? parseSize2(requestedSize) : aspectSize2(optionalString3(fields, "aspect_ratio") ?? "auto", optionalString3(fields, "resolution"));
  const files = operation === "edit" ? editInputs(fields) : [];
  const parts = [{ type: "text", text: prompt }, ...files];
  const request = mediaRequest("openai-images", "image", model, parts, stream);
  const extras = {
    operation,
    n,
    width,
    height,
    size: `${width}x${height}`,
    quality: quality === "auto" || quality === "hd" ? "high" : quality === "standard" ? "medium" : quality,
    background: background === "transparent" ? "transparent" : "opaque",
    outputFormat: outputFormat2,
    responseFormat,
    stream,
    partialImages,
    prompt,
    seed: [prompt, ...files.map((file) => file.sha256 ?? file.ref ?? "")].join("|")
  };
  return { request, extras };
}
function imageAt(events, index, extras) {
  const event = events && events.length > 0 ? events[index % events.length] : void 0;
  if (event?.data !== void 0) {
    const bytes = base64Bytes(event.data);
    const sniffed = sniffImageType(bytes);
    const format = Object.keys(IMAGE_MEDIA_TYPES).find((key) => IMAGE_MEDIA_TYPES[key] === sniffed);
    const size = imageSize(bytes) ?? { width: extras.width, height: extras.height };
    return {
      bytes,
      format: format ?? extras.outputFormat,
      ...size,
      ...event.revisedPrompt ? { revisedPrompt: event.revisedPrompt } : {}
    };
  }
  const color = colorFor(`${extras.seed}#${index}`);
  if (extras.background === "transparent") color.a = 128;
  return {
    bytes: renderImage(extras.outputFormat, extras.width, extras.height, color),
    format: extras.outputFormat,
    width: extras.width,
    height: extras.height,
    ...event?.revisedPrompt ? { revisedPrompt: event.revisedPrompt } : {}
  };
}
function usageOf3(extras, images, inputImages) {
  const perPixel = (QUALITY_TOKENS[extras.quality] ?? QUALITY_TOKENS.high) / (1024 * 1024);
  const textTokensIn = textTokens(extras.prompt);
  const imageTokensIn = inputImages * QUALITY_TOKENS.low;
  const output = images.reduce((sum, image) => sum + Math.ceil(image.width * image.height * perPixel), 0);
  return {
    input_tokens: textTokensIn + imageTokensIn,
    input_tokens_details: { image_tokens: imageTokensIn, text_tokens: textTokensIn },
    output_tokens: output,
    output_tokens_details: { image_tokens: output, text_tokens: 0 },
    total_tokens: textTokensIn + imageTokensIn + output
  };
}
function renderImages(events, decoded) {
  const extras = decoded.extras;
  const imageEvents = events?.filter((event) => event.type === "image");
  const images = Array.from({ length: extras.n }, (_, index) => imageAt(imageEvents, index, extras));
  const inputImages = decoded.request.messages[0].parts.filter((part) => part.type === "file").length;
  const usage = usageOf3(extras, images, inputImages);
  const meta = {
    background: extras.background,
    output_format: images[0]?.format ?? extras.outputFormat,
    quality: extras.quality,
    size: images[0] ? sizeOf(images[0]) : extras.size
  };
  if (extras.stream) {
    const prefix = extras.operation === "edit" ? "image_edit" : "image_generation";
    const frames = [];
    images.forEach((image, index) => {
      const b64 = toBase64(image.bytes);
      for (let partial = 0; partial < extras.partialImages; partial += 1) {
        const type2 = `${prefix}.partial_image`;
        frames.push({
          event: type2,
          data: {
            type: type2,
            b64_json: b64,
            created_at: CREATED_AT,
            partial_image_index: partial,
            ...meta,
            output_format: image.format,
            size: sizeOf(image)
          },
          content: b64
        });
      }
      const type = `${prefix}.completed`;
      frames.push({
        event: type,
        data: {
          type,
          b64_json: b64,
          created_at: CREATED_AT,
          ...meta,
          output_format: image.format,
          size: sizeOf(image),
          usage: index === images.length - 1 ? usage : usageOf3(extras, [image], 0)
        },
        content: b64
      });
    });
    return { kind: "sse", frames, summary: summaryOf2(images) };
  }
  return {
    kind: "json",
    summary: summaryOf2(images),
    value: {
      created: CREATED_AT,
      ...meta,
      data: images.map((image) => {
        const b64 = toBase64(image.bytes);
        const mediaType = IMAGE_MEDIA_TYPES[image.format] ?? "image/png";
        return {
          ...extras.responseFormat === "url" ? { url: `data:${mediaType};base64,${b64}` } : { b64_json: b64 },
          ...image.revisedPrompt ? { revised_prompt: image.revisedPrompt } : {}
        };
      }),
      usage
    }
  };
}
function sizeOf(image) {
  return `${image.width}x${image.height}`;
}
function summaryOf2(images) {
  const formats = [...new Set(images.map((image) => image.format))].join(", ");
  const sizes = [...new Set(images.map(sizeOf))].join(", ");
  return `${images.length} ${images.length === 1 ? "image" : "images"} (${formats}, ${sizes})`;
}
function imagesRoute(suffix, operation) {
  return {
    format: "openai-images",
    task: "image",
    sample: { type: "image" },
    matches: (method, path) => method === "POST" && (path === suffix || path.endsWith(suffix)),
    decode: (body) => decodeImages(operation, fieldsOf(body)),
    render: (events, decoded) => renderImages(events, decoded),
    errorBody: (failure, requestId) => chatCodec.errorBody(failure, requestId)
  };
}
var imageRoutes = [
  imagesRoute("/images/generations", "generation"),
  imagesRoute("/images/edits", "edit")
];
var FORMATS2 = {
  openai: "openai-decisions",
  gemini: "gemini-decisions",
  typesafe: "typesafe-systemone",
  openrouter: "openrouter-decisions",
  perplexity: "perplexity-decisions",
  gateway: "gateway"
};
var OPENAI_TYPES = { predicate: "boolean", choice: "choice", score: "score" };
var MAP_TYPES = {
  openai: OPENAI_TYPES,
  gemini: { noul: "boolean", choice: "choice", score: "score" },
  typesafe: { noul: "boolean", choice: "choice", score: "score", box: "box" },
  openrouter: { noul: "boolean", choice: "choice", score: "score", box: "box" },
  perplexity: { noul: "boolean", choice: "choice", score: "score", locate: "locate" },
  gateway: { boolean: "boolean", choice: "choice", score: "score" }
};
var GEMINI_KEY = /^[A-Za-z0-9_-]{1,64}$/;
var PERPLEXITY_KEYS = /* @__PURE__ */ new Set(["model", "state", "questions", "mode", "max_staleness"]);
function round2(value) {
  return Math.round(value * 100) / 100;
}
var AUDIO_FORMATS = { wav: "audio/wav", mp3: "audio/mpeg" };
var MAX_INLINE_BYTES3 = 1e8;
var GEMINI_MEDIA = {
  image: "image/*",
  audio: "audio/*",
  video: "video/*",
  document: "application/*"
};
function attachmentOf(value, path) {
  const responses = decodeResponsesAttachment(value, path);
  if (responses) return responses;
  if (value.type === "image_url") {
    const url = isRecord6(value.image_url) ? value.image_url.url : value.image_url;
    return imageAttachment(url, `${path}.image_url`);
  }
  if (value.type === "video_url") {
    const url = isRecord6(value.video_url) ? value.video_url.url : value.video_url;
    return mediaAttachment(url, "video/*", `${path}.video_url`);
  }
  if (value.type === "input_audio" && isRecord6(value.input_audio)) {
    const format = String(value.input_audio.format ?? "");
    const mediaType = AUDIO_FORMATS[format] ?? `audio/${format || "*"}`;
    return inlineFilePart(
      String(value.input_audio.data ?? ""),
      mediaType,
      `${path}.input_audio.data`,
      MAX_INLINE_BYTES3
    );
  }
  const geminiType = typeof value.type === "string" && Object.hasOwn(GEMINI_MEDIA, value.type) ? value.type : void 0;
  if (geminiType && (typeof value.data === "string" || typeof value.uri === "string")) {
    const mediaType = typeof value.mime_type === "string" ? value.mime_type : GEMINI_MEDIA[geminiType];
    return typeof value.uri === "string" ? { type: "file", mediaType, source: "url", ref: redactedReference(value.uri, `${path}.uri`) } : inlineFilePart(String(value.data), mediaType, `${path}.data`, MAX_INLINE_BYTES3);
  }
  return void 0;
}
function flatten(value, parts, path) {
  if (typeof value === "string") {
    parts.push({ type: "text", text: value });
    return;
  }
  if (Array.isArray(value)) {
    value.forEach((item, index) => flatten(item, parts, `${path}[${index}]`));
    return;
  }
  if (!isRecord6(value)) {
    if (value !== null && value !== void 0) parts.push({ type: "text", text: JSON.stringify(value) });
    return;
  }
  const attachment = attachmentOf(value, path);
  if (attachment) {
    parts.push(attachment);
    return;
  }
  if (value.type === "input_text" || value.type === "text" || value.type === "output_text") {
    flatten(value.text, parts, `${path}.text`);
    return;
  }
  if (value.type === "input_json") {
    parts.push({ type: "text", text: JSON.stringify(value.data) });
    return;
  }
  if (typeof value.role === "string" && value.content !== void 0) {
    flatten(value.content, parts, `${path}.content`);
    return;
  }
  if (value.type === "function_call_output" || value.type === "custom_tool_call_output") {
    flatten(value.output, parts, `${path}.output`);
    return;
  }
  const text2 = JSON.stringify(value, (key, nested) => {
    const file = key !== "" && isRecord6(nested) ? attachmentOf(nested, `${path}.${key}`) : void 0;
    if (!file) return nested;
    parts.push(file);
    return void 0;
  });
  parts.push({ type: "text", text: text2 });
}
function textOf3(parts) {
  return parts.map((part) => part.type === "text" ? part.text : "").join("\n");
}
function hasInstructions(value) {
  if (typeof value === "string") return value !== "";
  if (Array.isArray(value)) return value.length > 0;
  return isRecord6(value);
}
function instructionsText(value) {
  if (typeof value === "string") return value;
  if (value === void 0 || value === null) return "";
  return JSON.stringify(value);
}
function decodeOpenAI(body) {
  if (typeof body.model !== "string" || body.model === "")
    fail6("Missing required parameter: 'model'.", "model", "missing_required_parameter");
  if (body.input === void 0 || body.input === null || body.input === "") {
    fail6("Missing required parameter: 'input'.", "input", "missing_required_parameter");
  }
  const raw = body.questions;
  if (!Array.isArray(raw)) fail6("Missing required parameter: 'questions'.", "questions", "missing_required_parameter");
  if (raw.length < 1 || raw.length > 400)
    fail6("'questions' must contain 1 to 400 questions.", "questions", "invalid_value");
  const names = /* @__PURE__ */ new Set();
  const questions = raw.map((item, index) => {
    const param = `questions[${index}]`;
    if (!isRecord6(item)) fail6(`Invalid type for '${param}': expected an object.`, param, "invalid_type");
    const kind = OPENAI_TYPES[String(item.type)];
    if (!kind)
      fail6(
        `Invalid value for '${param}.type': expected 'predicate', 'choice', or 'score'.`,
        `${param}.type`,
        "invalid_value"
      );
    if (item.instructions === void 0 || item.instructions === "") {
      fail6(
        `Missing required parameter: '${param}.instructions'.`,
        `${param}.instructions`,
        "missing_required_parameter"
      );
    }
    const name = typeof item.name === "string" ? item.name : null;
    if (name !== null) {
      if (names.has(name)) fail6(`Duplicate question name '${name}'.`, `${param}.name`, "invalid_value");
      names.add(name);
    }
    const question = {
      key: name ?? String(index),
      name,
      kind,
      options: [],
      levels: [],
      seed: instructionsText(item.instructions)
    };
    if (kind === "choice") {
      const choices = item.choices;
      if (!Array.isArray(choices) || choices.length < 2 || choices.length > 255) {
        fail6(`'${param}.choices' must list 2 to 255 choices.`, `${param}.choices`, "invalid_value");
      }
      const values = choices.map((choice, at) => {
        const value = isRecord6(choice) ? choice.value : void 0;
        if (typeof value !== "string" && typeof value !== "boolean") {
          fail6(
            `'${param}.choices[${at}].value' must be a string or boolean.`,
            `${param}.choices[${at}].value`,
            "invalid_type"
          );
        }
        return value;
      });
      if (new Set(values.map((value) => `${typeof value}:${String(value)}`)).size !== values.length) {
        fail6(`'${param}.choices' values must be unique.`, `${param}.choices`, "invalid_value");
      }
      question.options = values;
    }
    if (kind === "score") {
      const levels = item.levels;
      if (!Array.isArray(levels) || levels.length < 2 || levels.length > 10) {
        fail6(`'${param}.levels' must list 2 to 10 levels.`, `${param}.levels`, "invalid_value");
      }
      question.levels = levels.map((level, at) => {
        if (!isRecord6(level) || typeof level.label !== "string")
          fail6(
            `'${param}.levels[${at}].label' is required.`,
            `${param}.levels[${at}].label`,
            "missing_required_parameter"
          );
        return level.label;
      });
    }
    return question;
  });
  return { questions, input: body.input };
}
function decodeMap(family, body) {
  const field = family === "gemini" ? "input" : "state";
  if (typeof body.model !== "string" || body.model === "") fail6("model: Field required.", "model");
  if (body[field] === void 0 || body[field] === null) fail6(`${field}: Field required.`, field);
  if (family === "perplexity") {
    const extra = Object.keys(body).find((key) => !PERPLEXITY_KEYS.has(key));
    if (extra !== void 0) fail6(`Unrecognized request argument supplied: ${extra}.`, extra);
  }
  if (!isRecord6(body.questions) || Object.keys(body.questions).length === 0)
    fail6("questions: expected at least one question.", "questions");
  const entries = Object.entries(body.questions);
  if (family === "gemini" && entries.length > 1e3) fail6("questions: at most 1000 questions are allowed.", "questions");
  const questions = entries.map(([key, item]) => {
    const at = `questions.${key}`;
    if (family === "gemini" && !GEMINI_KEY.test(key))
      fail6(`${at}: question keys must match [A-Za-z0-9_-] and be at most 64 characters.`, at);
    if (!isRecord6(item)) fail6(`${at}: expected an object.`, at);
    const kind = MAP_TYPES[family][String(item.type)];
    if (!kind) fail6(`${at}.type: expected one of ${Object.keys(MAP_TYPES[family]).join(", ")}.`, `${at}.type`);
    if (family === "gemini" && !hasInstructions(item.instructions))
      fail6(`${at}.instructions: Field required.`, `${at}.instructions`);
    if (kind === "locate" && (typeof item.instructions !== "string" || item.instructions === "")) {
      fail6(`${at}.instructions: Field required.`, `${at}.instructions`);
    }
    if (kind === "box" && family === "openrouter" && !hasInstructions(item.instructions)) {
      fail6(`${at}.instructions: Field required.`, `${at}.instructions`);
    }
    if (kind === "locate" && typeof body.state !== "string")
      fail6(`${at}: locate questions require a string state.`, at);
    const question = {
      key,
      name: key,
      kind,
      options: [],
      levels: [],
      seed: `${key}|${instructionsText(item.instructions)}`
    };
    if (kind === "boolean" && family === "perplexity" && item.instructions === void 0 && !isRecord6(item.criteria)) {
      fail6(`${at}: a noul question needs instructions or criteria.`, at);
    }
    if (kind === "choice") {
      if (!isRecord6(item.criteria)) fail6(`${at}.criteria: Field required.`, `${at}.criteria`);
      const keys = Object.keys(item.criteria);
      const min = family === "gemini" ? 2 : 1;
      if (keys.length < min || keys.length > 255)
        fail6(`${at}.criteria: expected ${min} to 255 options.`, `${at}.criteria`);
      question.options = family === "gemini" ? [...keys].sort() : keys;
    }
    if (kind === "score") {
      if (!Array.isArray(item.criteria)) fail6(`${at}.criteria: Field required.`, `${at}.criteria`);
      const max = family === "gemini" ? 255 : 10;
      const min = family === "gemini" ? 2 : 1;
      if (item.criteria.length < min || item.criteria.length > max)
        fail6(`${at}.criteria: expected ${min} to ${max} levels.`, `${at}.criteria`);
      question.levels = item.criteria.map((level) => typeof level === "string" ? level : JSON.stringify(level));
    }
    return question;
  });
  return { questions, input: body[field] };
}
function instructionFiles(questions) {
  const entries = Array.isArray(questions) ? questions.map((question, index) => [`[${index}]`, question]) : isRecord6(questions) ? Object.entries(questions).map(([key, question]) => [`.${key}`, question]) : [];
  return entries.flatMap(([at, question]) => {
    if (!isRecord6(question) || question.instructions === void 0) return [];
    const nested = [];
    flatten(question.instructions, nested, `questions${at}.instructions`);
    return nested.filter((part) => part.type === "file");
  });
}
function assetFiles(assets, body) {
  if (!isRecord6(assets)) return [];
  const parts = /* @__PURE__ */ new Set();
  const files = [];
  for (const [alias, asset] of Object.entries(assets)) {
    const at = `assets.${alias}`;
    if (!isRecord6(asset)) fail6(`${at}: expected an object.`, at);
    if (typeof asset.part === "string") {
      if (parts.has(asset.part)) continue;
      const file = body.kind === "form" ? body.files.get(asset.part)?.[0] : void 0;
      if (!file) fail6(`${at}.part: no multipart file named '${asset.part}'.`, `${at}.part`);
      parts.add(asset.part);
      files.push(uploadedPart(file, file.type || "image/*"));
    } else if (typeof asset.data_base64 === "string") {
      const format = String(asset.format ?? "png").toLowerCase();
      const mediaType = `image/${format === "jpg" ? "jpeg" : format}`;
      files.push(inlineFilePart(asset.data_base64, mediaType, `${at}.data_base64`, MAX_INLINE_BYTES3));
    } else {
      fail6(`${at}: expected a part or data_base64.`, at);
    }
  }
  return files;
}
function gatewayState(state) {
  if (!Array.isArray(state)) fail6("stateParts: expected an array.", "stateParts");
  return state.map((part, index) => {
    const at = `stateParts[${index}]`;
    if (!isRecord6(part)) fail6(`${at}: expected an object.`, at);
    if (part.type === "text" && typeof part.text === "string") return { type: "text", text: part.text };
    if (part.type === "json") return { type: "text", text: JSON.stringify(part.value ?? null) };
    if (part.type === "file" && typeof part.mediaType === "string")
      return gatewayFile(part.data, part.mediaType, `${at}.data`);
    return fail6(`${at}.type: expected text, json, or file.`, `${at}.type`);
  });
}
function decodeDecision(family, body, ctx) {
  if (family === "gateway" && body.kind === "json" && isRecord6(body.value)) {
    const parts2 = gatewayState(body.value.stateParts);
    body = { kind: "json", value: { model: gatewayModel(ctx), state: parts2, questions: body.value.questions } };
  }
  let value = body.kind === "json" ? body.value : void 0;
  if (body.kind === "form") {
    const request = body.fields.get("request")?.[0];
    if (request === void 0) fail6("request: Field required.", "request");
    try {
      value = JSON.parse(request);
    } catch {
      fail6("request: expected a JSON object.", "request");
    }
  }
  if (!isRecord6(value)) fail6("Expected a JSON object body.", void 0, "invalid_json");
  const { questions, input } = family === "openai" ? decodeOpenAI(value) : decodeMap(family, value);
  const parts = [];
  if (family === "gateway") parts.push(...input);
  else flatten(input, parts, family === "gemini" || family === "openai" ? "input" : "state");
  parts.push(...instructionFiles(value.questions), ...assetFiles(value.assets, body));
  const model = String(value.model);
  const text2 = textOf3(parts);
  const extras = {
    family,
    model,
    questions,
    text: text2,
    inputTokens: textTokens(JSON.stringify(input)) + questions.length * 8
  };
  return {
    request: mediaRequest(FORMATS2[family], "decision", model, parts, false),
    extras
  };
}
function spread(seed, labels) {
  const weights = labels.map((label) => (1 + hash32(`${seed}|${label}`) % 100) ** 3);
  const total = weights.reduce((sum, weight) => sum + weight, 0);
  const exact = weights.map((weight) => weight * 100 / total);
  const cents = exact.map(Math.floor);
  const byRemainder = exact.map((_, index) => index).sort((a, b) => exact[b] - cents[b] - (exact[a] - cents[a]));
  const missing = 100 - cents.reduce((sum, cent) => sum + cent, 0);
  byRemainder.slice(0, missing).forEach((index) => cents[index] += 1);
  return cents.map((cent) => cent / 100);
}
function defaultAnswer(question, inputHash, firstWord) {
  const seed = `${hash32(question.seed)}|${inputHash}`;
  switch (question.kind) {
    case "boolean":
      return { kind: "boolean", p: (1 + hash32(seed) % 99) / 100 };
    case "choice":
      return { kind: "choice", probs: spread(seed, question.options.map(String)) };
    case "score":
      return { kind: "score", probs: spread(seed, question.levels) };
    case "box":
      return { kind: "box", box: { top: 0.25, bottom: 0.75, left: 0.25, right: 0.75 } };
    case "locate": {
      const word = firstWord;
      return {
        kind: "locate",
        spans: word ? [{ start: word.index, end: word.index + word[0].length, text: word[0], score: 0.9 }] : []
      };
    }
  }
}
function isProbability(value) {
  return typeof value === "number" && value >= 0 && value <= 1;
}
function sumsToOne(probs) {
  return Math.abs(probs.reduce((sum, p) => sum + p, 0) - 1) <= 0.01;
}
function badAnswer(question, expected2) {
  throw new AiRequestError(
    `The decision rule's answer for question '${question.key}' must be ${expected2}.`,
    `answers.${question.key}`,
    "invalid_rule_answer",
    500
  );
}
function scriptedAnswer(question, value) {
  if (value === null) return { kind: "refusal" };
  switch (question.kind) {
    case "boolean":
      if (!isProbability(value)) badAnswer(question, "a probability from 0 to 1");
      return { kind: "boolean", p: value };
    case "choice": {
      if (isRecord6(value)) {
        const labels = question.options.map(String);
        const entries = Object.entries(value);
        const probs = labels.map((label) => value[label] ?? 0);
        if (entries.some(([label, p]) => !labels.includes(label) || !isProbability(p)) || !sumsToOne(probs))
          badAnswer(question, `probabilities keyed by ${labels.join(", ")} that sum to 1`);
        return { kind: "choice", probs };
      }
      const exactIndex = question.options.findIndex((option) => option === value);
      const index = exactIndex === -1 ? question.options.findIndex((option) => String(option) === String(value)) : exactIndex;
      if (index === -1) badAnswer(question, `one of ${question.options.map(String).join(", ")}`);
      return { kind: "choice", probs: question.options.map((_, at) => at === index ? 1 : 0) };
    }
    case "score": {
      if (Array.isArray(value)) {
        if (value.length !== question.levels.length || !value.every(isProbability) || !sumsToOne(value))
          badAnswer(question, `${question.levels.length} probabilities that sum to 1`);
        return { kind: "score", probs: value };
      }
      if (typeof value !== "number" || value < 0 || value > question.levels.length - 1)
        badAnswer(question, `a score from 0 to ${question.levels.length - 1}`);
      const low = Math.floor(value);
      const high = Math.min(low + 1, question.levels.length - 1);
      return {
        kind: "score",
        probs: question.levels.map(
          (_, at) => round2((at === low ? 1 - (value - low) : 0) + (at === high && high !== low ? value - low : 0))
        )
      };
    }
    case "box": {
      const sides = ["top", "bottom", "left", "right"];
      if (!isRecord6(value) || !sides.every((side) => isProbability(value[side])))
        badAnswer(question, "a box with top, bottom, left, and right from 0 to 1");
      const box2 = value;
      return { kind: "box", box: { top: box2.top, bottom: box2.bottom, left: box2.left, right: box2.right } };
    }
    case "locate": {
      const isSpan = (span) => isRecord6(span) && Number.isInteger(span.start) && Number.isInteger(span.end) && typeof span.text === "string" && isProbability(span.score);
      if (!Array.isArray(value) || !value.every(isSpan))
        badAnswer(question, "a list of spans with integer start and end, text, and a score from 0 to 1");
      return { kind: "locate", spans: value };
    }
  }
}
function answersFor(events, extras) {
  const scripted = events?.find((event) => event.type === "decision");
  const answers = scripted?.type === "decision" ? scripted.answers : {};
  const inputHash = hash32(extras.text);
  const firstWord = /\S+/.exec(extras.text);
  return extras.questions.map(
    (question) => Object.hasOwn(answers, question.key) ? scriptedAnswer(question, answers[question.key]) : defaultAnswer(question, inputHash, firstWord)
  );
}
function argmax(probs) {
  return probs.indexOf(Math.max(...probs));
}
function choiceConfidence(probs) {
  const n = probs.length;
  return n <= 1 ? 1 : round2(Math.max(0, (n * Math.max(...probs) - 1) / (n - 1)));
}
function scoreConfidence(probs) {
  const top = argmax(probs);
  const spreadSum = probs.reduce((sum, p, index) => sum + p * Math.abs(index - top), 0);
  const baseline = probs.reduce((sum, _, index) => sum + Math.abs(index - top), 0) / probs.length;
  return baseline === 0 ? 1 : round2(Math.max(0, 1 - spreadSum / baseline));
}
function expected(probs) {
  return round2(probs.reduce((sum, p, index) => sum + p * index, 0));
}
function gatewayAnswer(question, answer) {
  switch (answer.kind) {
    case "boolean":
      return { type: "boolean", probability: answer.p };
    case "choice":
      return {
        type: "choice",
        choice: String(question.options[argmax(answer.probs)]),
        probabilities: Object.fromEntries(
          question.options.map((option, index) => [String(option), answer.probs[index]])
        )
      };
    case "score":
      return {
        type: "score",
        score: expected(answer.probs),
        probabilities: Object.fromEntries(answer.probs.map((p, index) => [String(index), p]))
      };
    default:
      return { type: "refusal" };
  }
}
function mapAnswer(family, question, answer) {
  if (family === "gateway") return gatewayAnswer(question, answer);
  const gemini = family === "gemini";
  switch (answer.kind) {
    case "refusal":
      if (family !== "openrouter") {
        throw new AiRequestError(
          `This provider has no refusal answer for question '${question.key}'.`,
          `answers.${question.key}`,
          "invalid_rule_answer",
          500
        );
      }
      return { type: "refusal" };
    case "boolean": {
      const p = gemini ? Math.min(0.99, Math.max(0.01, answer.p)) : answer.p;
      return { type: "noul", noul: p, ...gemini ? { confidence: round2(Math.max(p, 1 - p)) } : {} };
    }
    case "choice":
      return {
        type: "choice",
        choice: String(question.options[argmax(answer.probs)]),
        confidence: gemini ? Math.max(...answer.probs) : choiceConfidence(answer.probs),
        probabilities: Object.fromEntries(
          question.options.map((option, index) => [String(option), answer.probs[index]])
        )
      };
    case "score":
      return {
        type: "score",
        score: expected(answer.probs),
        confidence: gemini ? Math.max(...answer.probs) : scoreConfidence(answer.probs),
        legend: Object.fromEntries(question.levels.map((level, index) => [String(index), level])),
        probabilities: Object.fromEntries(answer.probs.map((p, index) => [String(index), p]))
      };
    case "box":
      return { type: "box", box: answer.box };
    case "locate":
      return { type: "locate", spans: answer.spans };
  }
}
function openaiAnswer(question, answer) {
  switch (answer.kind) {
    case "refusal":
      return { type: "refusal", name: question.name };
    case "boolean":
      return { type: "predicate", name: question.name, probability: answer.p };
    case "choice":
      return {
        type: "choice",
        name: question.name,
        choice: question.options[argmax(answer.probs)],
        confidence: Math.max(...answer.probs),
        probabilities: question.options.map((value, index) => ({ value, probability: answer.probs[index] }))
      };
    case "score":
      return {
        type: "score",
        name: question.name,
        score: expected(answer.probs),
        confidence: Math.max(...answer.probs),
        probabilities: question.levels.map((label, index) => ({
          value: index,
          label,
          probability: answer.probs[index]
        }))
      };
    default:
      return { type: "refusal", name: question.name };
  }
}
function renderDecision(events, decoded, ctx) {
  const extras = decoded.extras;
  const answers = answersFor(events, extras);
  const input = extras.inputTokens;
  const summary = `${answers.length} ${answers.length === 1 ? "answer" : "answers"}`;
  if (extras.family === "openai") {
    return {
      kind: "json",
      summary,
      value: {
        model: extras.model,
        answers: extras.questions.map((question, index) => openaiAnswer(question, answers[index])),
        usage: {
          input_tokens: input,
          input_tokens_details: { cached_tokens: 0, cache_write_tokens: 0 },
          output_tokens: 0,
          output_tokens_details: { reasoning_tokens: 0 },
          total_tokens: input
        }
      }
    };
  }
  const mapped = Object.fromEntries(
    extras.questions.map((question, index) => [question.key, mapAnswer(extras.family, question, answers[index])])
  );
  if (extras.family === "gateway") {
    return {
      kind: "json",
      summary,
      value: {
        answers: mapped,
        model: extras.model,
        usage: { inputTokens: input, outputTokens: 0 },
        warnings: [],
        providerMetadata: gatewayMetadata(extras.model, ctx.makeId("gen"))
      }
    };
  }
  if (extras.family === "gemini") {
    return {
      kind: "json",
      summary,
      value: {
        answers: mapped,
        usage: {
          total_input_tokens: input,
          input_tokens_by_modality: [{ modality: "text", tokens: input }],
          total_output_tokens: 0,
          total_tokens: input
        }
      }
    };
  }
  const output = extras.questions.length * 3;
  return {
    kind: "json",
    summary,
    value: {
      model: extras.model,
      answers: mapped,
      usage: { input_tokens: input, output_tokens: output, ...extras.family === "openrouter" ? { cost: 0 } : {} },
      ...extras.family === "openrouter" ? { id: `gen-dec-1730000000-${ctx.makeId("dec").slice(4).padStart(20, "0")}`, provider: "TypeSafe" } : {}
    }
  };
}
function typesafeError(failure) {
  if (failure.status === 422 || failure.status === 400) {
    return {
      detail: [
        {
          loc: ["body", ...(failure.param ?? "").split(".").filter(Boolean)],
          msg: failure.message,
          type: failure.code ?? "value_error"
        }
      ]
    };
  }
  return { detail: failure.message };
}
function openrouterError(failure) {
  return { error: { code: failure.status, message: failure.message } };
}
var ERROR_BODIES = {
  openai: (failure, requestId) => chatCodec.errorBody(failure, requestId),
  perplexity: (failure, requestId) => chatCodec.errorBody(failure, requestId),
  gemini: googleError,
  typesafe: typesafeError,
  openrouter: openrouterError,
  gateway: gatewayErrorBody
};
function bodyValue(body) {
  return body.kind === "json" && isRecord6(body.value) ? body.value : void 0;
}
function decisionRoute(family, matches2, accepts) {
  return {
    format: FORMATS2[family],
    task: "decision",
    sample: { type: "decision", answers: {} },
    matches: (method, path) => method === "POST" && matches2(path),
    ...accepts ? { accepts: (body) => accepts(bodyValue(body) ?? {}) } : {},
    decode: (body, ctx) => {
      try {
        return decodeDecision(family, body, ctx);
      } catch (error) {
        if (family === "typesafe" && error instanceof AiRequestError && error.status === 400) {
          throw new AiRequestError(error.message, error.param, error.code, 422);
        }
        throw error;
      }
    },
    render: renderDecision,
    errorBody: ERROR_BODIES[family]
  };
}
var isGoogleVersion = (path) => /^\/v1(?:beta|alpha)\//.test(path);
var isDecisions = (path) => path === "/decisions" || path.endsWith("/decisions");
var decisionRoutes = [
  decisionRoute("gateway", (path) => path.endsWith("/decision-model")),
  decisionRoute("openrouter", (path) => path.endsWith("/alpha/decisions")),
  decisionRoute("typesafe", (path) => path.endsWith("/systemone")),
  decisionRoute(
    "openai",
    (path) => isDecisions(path) && !isGoogleVersion(path),
    (body) => Array.isArray(body.questions)
  ),
  decisionRoute(
    "perplexity",
    (path) => isDecisions(path) && !isGoogleVersion(path),
    (body) => body.state !== void 0
  ),
  decisionRoute(
    "gemini",
    (path) => isDecisions(path),
    (body) => isRecord6(body.questions) && body.state === void 0
  )
];
var SPEECH_FORMATS2 = {
  mp3: "mp3",
  wav: "wav",
  pcm: "pcm",
  flac: "flac",
  opus: "opus",
  aac: "aac"
};
var DEFAULT_VIDEO_SECONDS = 5;
function bodyOf(body) {
  if (body.kind !== "json" || !isRecord6(body.value)) fail6("Expected a JSON object body.", void 0, "invalid_json");
  return body.value;
}
function optionalText(body, key) {
  const value = body[key];
  if (value === void 0 || value === null) return void 0;
  if (typeof value !== "string") fail6("Expected a string.", key);
  return value;
}
function count(body) {
  const n = body.n ?? 1;
  if (typeof n !== "number" || !Number.isInteger(n) || n < 1 || n > 10) fail6("Expected an integer from 1 to 10.", "n");
  return n;
}
function modelFile(raw, path) {
  if (!isRecord6(raw)) fail6("Expected a file object.", path);
  const mediaType = typeof raw.mediaType === "string" ? raw.mediaType : "image/*";
  if (raw.type === "url") return gatewayFile({ type: "url", url: raw.url }, mediaType, path);
  if (raw.type !== "file") fail6("Expected a file of type file or url.", `${path}.type`);
  return gatewayFile(raw.data, mediaType, `${path}.data`);
}
function dimensions(size, aspectRatio, long, path, aspectPath = "aspectRatio") {
  if (size !== void 0) {
    const match2 = /^(\d+)x(\d+)$/.exec(size);
    if (!match2 || Number(match2[1]) < 1 || Number(match2[2]) < 1 || Math.max(Number(match2[1]), Number(match2[2])) > 4096) {
      fail6(`Invalid size '${size}'.`, path);
    }
    return { width: Number(match2[1]), height: Number(match2[2]) };
  }
  if (aspectRatio === void 0 || aspectRatio === "adaptive") return { width: long, height: long };
  const match = /^(\d+):(\d+)$/.exec(aspectRatio);
  const w = Number(match?.[1]);
  const h = Number(match?.[2]);
  if (!Number.isSafeInteger(w) || !Number.isSafeInteger(h) || w === 0 || h === 0)
    fail6(`Invalid aspect ratio '${aspectRatio}'.`, aspectPath);
  const short = Math.max(1, Math.round(long * (Math.min(w, h) / Math.max(w, h))));
  return w >= h ? { width: long, height: short } : { width: short, height: long };
}
function decodeImage(body, ctx) {
  const value = bodyOf(body);
  const model = gatewayModel(ctx);
  const prompt = optionalText(value, "prompt") ?? "";
  const files = value.files === void 0 ? [] : value.files;
  if (!Array.isArray(files)) fail6("Expected an array.", "files");
  const inputs = files.map((file, index) => modelFile(file, `files[${index}]`));
  if (value.mask !== void 0) inputs.push(modelFile(value.mask, "mask"));
  if (prompt === "" && inputs.length === 0) fail6("Expected a prompt or input files.", "prompt");
  const { width, height } = dimensions(optionalText(value, "size"), optionalText(value, "aspectRatio"), 1024, "size");
  const parts = [...prompt ? [{ type: "text", text: prompt }] : [], ...inputs];
  const extras = {
    n: count(value),
    width,
    height,
    seed: [prompt, ...inputs.map((file) => file.sha256 ?? file.ref ?? ""), String(value.seed ?? "")].join("|")
  };
  return {
    request: mediaRequest("gateway", "image", model, parts, false),
    extras
  };
}
function renderGatewayImage(events, decoded, ctx) {
  const extras = decoded.extras;
  const scripted = events?.filter((event) => event.type === "image") ?? [];
  const images = Array.from({ length: extras.n }, (_, index) => {
    const event = scripted.length > 0 ? scripted[index % scripted.length] : void 0;
    if (event?.data !== void 0) return base64Bytes(event.data);
    return renderImage("png", extras.width, extras.height, colorFor(`${extras.seed}#${index}`));
  });
  const prompt = decoded.request.messages[0].parts.map((part) => part.type === "text" ? part.text : "").join("");
  const input = textTokens(prompt);
  const types2 = [...new Set(images.map((bytes) => sniffImageType(bytes) ?? "image/png"))].join(", ");
  return {
    kind: "json",
    summary: `${images.length} ${images.length === 1 ? "image" : "images"} (${types2}, ${extras.width}x${extras.height})`,
    value: {
      images: images.map(toBase64),
      warnings: [],
      providerMetadata: gatewayMetadata(decoded.request.model, ctx.makeId("gen")),
      usage: { inputTokens: input, outputTokens: images.length * 1290, totalTokens: input + images.length * 1290 }
    }
  };
}
function decodeSpeech3(body, ctx) {
  const value = bodyOf(body);
  const model = gatewayModel(ctx);
  const text2 = optionalText(value, "text");
  if (!text2) fail6("Expected non-empty text.", "text");
  const requested = optionalText(value, "outputFormat") ?? "mp3";
  const warnings = [];
  const format = SPEECH_FORMATS2[requested.toLowerCase()];
  if (!format) {
    warnings.push({
      type: "unsupported",
      feature: "outputFormat",
      details: `Unsupported output format ${requested}; returned mp3.`
    });
  }
  const speed = value.speed ?? 1;
  if (typeof speed !== "number" || speed <= 0) fail6("Expected a positive number.", "speed");
  const instructions = optionalText(value, "instructions");
  const extras = { format: format ?? "mp3", seconds: speechSeconds(text2, speed), warnings };
  return {
    request: mediaRequest(
      "gateway",
      "speech",
      model,
      [{ type: "text", text: text2 }, ...instructions ? [{ type: "text", text: instructions }] : []],
      false
    ),
    extras
  };
}
function renderSpeech2(events, decoded, ctx) {
  const extras = decoded.extras;
  const scripted = events?.find((event) => event.type === "audio");
  const audio = scripted?.type === "audio" && scripted.data !== void 0 ? base64Bytes(scripted.data) : renderAudio(extras.format, { seconds: extras.seconds, sampleRate: 24e3 });
  return {
    kind: "json",
    summary: `${extras.format} audio, ${audio.length} bytes`,
    value: {
      audio: toBase64(audio),
      warnings: extras.warnings,
      providerMetadata: gatewayMetadata(decoded.request.model, ctx.makeId("gen"))
    }
  };
}
function decodeTranscription(body, ctx) {
  const value = bodyOf(body);
  const model = gatewayModel(ctx);
  const mediaType = optionalText(value, "mediaType");
  if (!mediaType) fail6("Expected a media type.", "mediaType");
  const file = gatewayFile(value.audio, mediaType, "audio");
  const bytes = typeof value.audio === "string" ? base64Bytes(value.audio) : new Uint8Array();
  const extras = { seconds: audioSeconds(bytes) };
  return {
    request: mediaRequest("gateway", "transcription", model, [file], false),
    extras
  };
}
function renderTranscription(events, decoded, ctx) {
  const extras = decoded.extras;
  const text2 = transcriptText(events, "audio");
  const second = (value) => Math.round(value * 1e3) / 1e3;
  return {
    kind: "json",
    summary: text2.length > 200 ? `${text2.slice(0, 197)}...` : text2,
    value: {
      text: text2,
      segments: timedSegments(text2, extras.seconds).map((segment) => ({
        text: segment.text,
        startSecond: second(segment.start),
        endSecond: second(segment.end)
      })),
      words: timedWords(text2, extras.seconds).map((word) => ({
        text: word.word,
        startSecond: word.start,
        endSecond: word.end
      })),
      language: "en",
      durationInSeconds: extras.seconds,
      warnings: [],
      providerMetadata: gatewayMetadata(decoded.request.model, ctx.makeId("gen"))
    }
  };
}
function decodeVideo(body, ctx) {
  const value = bodyOf(body);
  const model = gatewayModel(ctx);
  const prompt = optionalText(value, "prompt") ?? "";
  const inputs = [];
  if (value.image !== void 0) inputs.push(modelFile(value.image, "image"));
  for (const [key, list] of [
    ["frameImages", value.frameImages],
    ["inputReferences", value.inputReferences]
  ]) {
    if (list === void 0) continue;
    if (!Array.isArray(list)) fail6("Expected an array.", key);
    list.forEach((item, index) => {
      const at = `${key}[${index}]`;
      inputs.push(
        key === "frameImages" ? modelFile(isRecord6(item) ? item.image : void 0, `${at}.image`) : modelFile(item, at)
      );
    });
  }
  if (prompt === "" && inputs.length === 0) fail6("Expected a prompt or input images.", "prompt");
  const duration = value.duration ?? DEFAULT_VIDEO_SECONDS;
  if (typeof duration !== "number" || duration <= 0 || duration > 60)
    fail6("Expected a duration from 1 to 60 seconds.", "duration");
  const aspectRatio = optionalText(value, "aspectRatio") ?? "16:9";
  const { width, height } = dimensions(optionalText(value, "resolution"), aspectRatio, 1280, "resolution");
  const job = {
    provider: "gateway",
    model,
    prompt,
    seconds: duration,
    width,
    height,
    samples: count(value)
  };
  return {
    request: mediaRequest(
      "gateway",
      "video",
      model,
      [...prompt ? [{ type: "text", text: prompt }] : [], ...inputs],
      false
    ),
    extras: { job }
  };
}
function videoFiles(bytes, samples) {
  const data = toBase64(bytes);
  return Array.from({ length: samples }, () => ({ type: "base64", data, mediaType: "video/mp4" }));
}
function renderVideoSync(events, decoded, ctx) {
  const { job } = decoded.extras;
  const scripted = events?.find((event) => event.type === "video" || event.type === "video_error");
  const summary = `${job.samples} video (${job.width}x${job.height}, ${job.seconds}s)`;
  if (scripted?.type === "video_error") {
    const error = { type: "error", message: scripted.message, errorType: scripted.code, statusCode: 500, param: null };
    return { kind: "sse", frames: [{ data: error }], summary: `video error ${scripted.code}` };
  }
  const bytes = scripted?.type === "video" && scripted.data !== void 0 ? base64Bytes(scripted.data) : renderVideo(job.width, job.height, job.seconds);
  const result = {
    type: "result",
    videos: videoFiles(bytes, job.samples),
    warnings: [],
    providerMetadata: gatewayMetadata(decoded.request.model, ctx.makeId("gen"))
  };
  return { kind: "sse", frames: [{ data: result, content: summary }], summary };
}
function renderVideoStart(events, decoded, ctx) {
  const job = createJob(events, decoded, ctx, ctx.makeId("vid"));
  return { kind: "json", summary: `video job ${job.id}`, value: { operation: job.id, warnings: [] } };
}
function gatewayRoute(suffix, task, sample, decode3, render) {
  return {
    format: "gateway",
    task,
    sample,
    matches: (method, path) => method === "POST" && (path === suffix || path.endsWith(suffix)),
    decode: decode3,
    render,
    errorBody: gatewayErrorBody
  };
}
var gatewayMediaRoutes = [
  gatewayRoute("/image-model", "image", { type: "image" }, decodeImage, renderGatewayImage),
  gatewayRoute("/speech-model", "speech", { type: "audio" }, decodeSpeech3, renderSpeech2),
  gatewayRoute(
    "/transcription-model",
    "transcription",
    { type: "text", text: "" },
    decodeTranscription,
    renderTranscription
  ),
  gatewayRoute("/video-model", "video", { type: "video" }, decodeVideo, renderVideoSync),
  gatewayRoute("/video-model/start", "video", { type: "video" }, decodeVideo, renderVideoStart)
];
var gatewayStateRoutes = [
  {
    matches: (method, path) => method === "POST" && path.endsWith("/video-model/status"),
    handle: ({ body }, ctx) => {
      const operation = bodyOf(body).operation;
      const job = typeof operation === "string" ? ctx.state.jobs.get(operation) : void 0;
      if (!job || job.provider !== "gateway")
        fail6(`Video operation '${String(operation)}' not found.`, "operation", "not_found", 404);
      advance(job);
      const providerMetadata = gatewayMetadata(job.model, `gen_${job.id}`);
      if (job.status === "completed") {
        const videos = videoFiles(videoBytes(job), job.samples);
        return { kind: "json", value: { status: "completed", videos, warnings: [], providerMetadata } };
      }
      if (job.status === "failed" && job.outcome.kind === "error") {
        return { kind: "json", value: { status: "error", error: job.outcome.message, providerMetadata } };
      }
      return { kind: "json", value: { status: "pending", warnings: [] } };
    },
    errorBody: gatewayErrorBody
  }
];
var IMAGE_SIZES = { "512": 512, "1K": 1024, "2K": 2048, "4K": 4096 };
function wantsImage(body) {
  return body.kind === "json" && isRecord6(body.value) && Array.isArray(body.value.modalities) && body.value.modalities.includes("image");
}
function decodeChatImage(body, ctx) {
  const value = body.kind === "json" && isRecord6(body.value) ? body.value : void 0;
  const decoded = chatCodec.decode(value, ctx);
  if (value?.audio !== void 0 && value.audio !== null)
    fail6("Image output cannot be combined with audio output.", "audio");
  const config = isRecord6(value?.image_config) ? value.image_config : {};
  const size = typeof config.image_size === "string" ? config.image_size : "1K";
  const long = IMAGE_SIZES[size];
  if (long === void 0) fail6(`Unsupported image_size ${size}.`, "image_config.image_size");
  const aspectRatio = typeof config.aspect_ratio === "string" ? config.aspect_ratio : void 0;
  const { width, height } = dimensions(void 0, aspectRatio, long, "image_config", "image_config.aspect_ratio");
  const extras = { includeUsage: decoded.extras.includeUsage === true, width, height };
  return {
    request: { ...decoded.request, task: "image" },
    extras
  };
}
function promptText(decoded) {
  const user = decoded.request.messages.filter((message) => message.role === "user").at(-1);
  return (user?.parts ?? []).map((part) => part.type === "text" ? part.text : "").join("");
}
function renderChatImage(events, decoded, ctx) {
  const extras = decoded.extras;
  const prompt = promptText(decoded);
  let text2 = "";
  const images = [];
  for (const event of events ?? [{ type: "image" }]) {
    if (event.type === "text") text2 += event.text;
    if (event.type !== "image") continue;
    const bytes = event.data !== void 0 ? base64Bytes(event.data) : renderImage("png", extras.width, extras.height, colorFor(`${prompt}#${images.length}`));
    const url = `data:${sniffImageType(bytes) ?? "image/png"};base64,${toBase64(bytes)}`;
    images.push({ type: "image_url", image_url: { url } });
  }
  const input = textTokens(prompt);
  const output = textTokens(text2) + images.length * 1290;
  const usage = { prompt_tokens: input, completion_tokens: output, total_tokens: input + output };
  const id = ctx.makeId("chatcmpl").replace("_", "-");
  const model = decoded.request.model;
  const summary = `${images.length} ${images.length === 1 ? "image" : "images"} (${extras.width}x${extras.height})`;
  const chunk2 = (delta, finish) => ({
    id,
    object: "chat.completion.chunk",
    created: CREATED_AT,
    model,
    system_fingerprint: SYSTEM_FINGERPRINT,
    choices: [{ index: 0, delta, logprobs: null, finish_reason: finish }]
  });
  if (decoded.request.stream) {
    const frames = [{ data: chunk2({ role: "assistant", content: "" }, null) }];
    if (text2) frames.push({ data: chunk2({ content: text2 }, null), content: text2 });
    for (const image of images) frames.push({ data: chunk2({ images: [image] }, null), content: summary });
    frames.push({ data: chunk2({}, "stop") });
    if (extras.includeUsage) {
      frames.push({
        data: {
          id,
          object: "chat.completion.chunk",
          created: CREATED_AT,
          model,
          system_fingerprint: SYSTEM_FINGERPRINT,
          choices: [],
          usage
        }
      });
    }
    frames.push({ data: "[DONE]" });
    return { kind: "sse", frames, summary };
  }
  return {
    kind: "json",
    summary,
    value: {
      id,
      object: "chat.completion",
      created: CREATED_AT,
      model,
      system_fingerprint: SYSTEM_FINGERPRINT,
      choices: [
        {
          index: 0,
          message: { role: "assistant", content: text2 || null, refusal: null, images },
          logprobs: null,
          finish_reason: "stop"
        }
      ],
      usage
    }
  };
}
var chatImageRoutes = [
  {
    format: "openai-chat",
    task: "image",
    sample: { type: "image" },
    matches: (method, path) => method === "POST" && (path === "/chat/completions" || path.endsWith("/chat/completions")),
    accepts: wantsImage,
    decode: decodeChatImage,
    render: renderChatImage,
    errorBody: (failure, requestId) => chatCodec.errorBody(failure, requestId)
  }
];
var GENERATE = /\/models\/[^/:]+:(?:stream)?[gG]enerateContent$/;
var IMAGE_SIZES2 = { "512": 512, "1K": 1024, "2K": 2048, "4K": 4096 };
var AUDIO_FORMATS2 = {
  "audio/L16;codec=pcm": "pcm",
  "audio/wav": "wav",
  "audio/mpeg": "mp3",
  "audio/ogg": "opus",
  "audio/alaw": "alaw",
  "audio/mulaw": "ulaw"
};
function imageDimensions(aspectRatio, imageSize2) {
  const long = IMAGE_SIZES2[imageSize2];
  if (long === void 0) fail6(`Unsupported imageSize ${imageSize2}.`, "generationConfig.imageConfig.imageSize");
  const match = /^(\d+):(\d+)$/.exec(aspectRatio);
  const w = Number(match?.[1]);
  const h = Number(match?.[2]);
  if (!Number.isSafeInteger(w) || !Number.isSafeInteger(h) || w === 0 || h === 0) {
    fail6(`Unsupported aspectRatio ${aspectRatio}.`, "generationConfig.imageConfig.aspectRatio");
  }
  const short = Math.max(1, Math.round(long * (Math.min(w, h) / Math.max(w, h))));
  return w >= h ? { width: long, height: short } : { width: short, height: long };
}
function promptText2(decoded) {
  const user = decoded.request.messages.filter((message) => message.role === "user").at(-1);
  return (user?.parts ?? []).map((part) => part.type === "text" ? part.text : "").join("");
}
function respond(decoded, parts, modality, outputTokens, summary) {
  const extras = decoded.extras;
  const input = textTokens(promptText2(decoded));
  const tail = {
    finishReason: "STOP",
    usageMetadata: {
      promptTokenCount: input,
      candidatesTokenCount: outputTokens,
      totalTokenCount: input + outputTokens,
      candidatesTokensDetails: [{ modality, tokenCount: outputTokens }]
    }
  };
  const response = geminiResponse(decoded.request.model, extras.responseId, parts, tail);
  if (decoded.request.stream) return { kind: "sse", frames: [{ data: response, content: summary }], summary };
  return { kind: "json", value: response, summary };
}
function renderGeminiImage(events, decoded) {
  const extras = decoded.extras;
  const { width, height } = imageDimensions(extras.image?.aspectRatio ?? "1:1", extras.image?.imageSize ?? "1K");
  const parts = [];
  const scripted = events ?? [{ type: "image" }];
  for (const event of scripted) {
    if (event.type === "text") parts.push({ text: event.text });
    if (event.type === "image") {
      const bytes = event.data !== void 0 ? base64Bytes(event.data) : renderImage("png", width, height, colorFor(`${promptText2(decoded)}#${parts.length}`));
      parts.push({ inlineData: { mimeType: sniffImageType(bytes) ?? "image/png", data: toBase64(bytes) } });
    }
  }
  const images = parts.filter((part) => isRecord6(part) && "inlineData" in part).length;
  return respond(
    decoded,
    parts,
    "IMAGE",
    images * 1290,
    `${images} ${images === 1 ? "image" : "images"} (${width}x${height})`
  );
}
function renderGeminiSpeech(events, decoded) {
  const extras = decoded.extras;
  const speech = extras.speech ?? { mimeType: "audio/L16;codec=pcm", sampleRate: 24e3 };
  const format = AUDIO_FORMATS2[speech.mimeType] ?? "pcm";
  const text2 = promptText2(decoded);
  const seconds2 = speechSeconds(text2);
  const scripted = events?.find((event) => event.type === "audio");
  const bytes = scripted?.type === "audio" && scripted.data !== void 0 ? base64Bytes(scripted.data) : renderAudio(format, { seconds: seconds2, sampleRate: speech.sampleRate });
  const mimeType = format === "pcm" ? `${speech.mimeType};rate=${speech.sampleRate}` : speech.mimeType;
  return respond(
    decoded,
    [{ inlineData: { mimeType, data: toBase64(bytes) } }],
    "AUDIO",
    Math.ceil(seconds2 * 25),
    `${format} audio, ${bytes.length} bytes`
  );
}
function geminiMediaRoute(task, modality) {
  return {
    format: "gemini",
    task,
    sample: task === "image" ? { type: "image" } : { type: "audio" },
    matches: (method, path) => method === "POST" && GENERATE.test(path),
    accepts: (body) => body.kind === "json" && requestedModalities(body.value).includes(modality),
    decode: (body, ctx) => decodeGemini(body.kind === "json" ? body.value : void 0, ctx),
    render: task === "image" ? renderGeminiImage : renderGeminiSpeech,
    errorBody: googleError
  };
}
var geminiMediaRoutes = [
  geminiMediaRoute("image", "IMAGE"),
  geminiMediaRoute("speech", "AUDIO")
];
var KEYS_PATH = /(?:^|\/)keys$/;
var KEY_PATH = /(?:^|\/)keys\/([^/]+)$/;
var CURRENT_KEY_PATH = /(?:^|\/)key$/;
var RESET_VALUES2 = ["daily", "weekly", "monthly"];
var MAX_LIMIT = 1e6;
var MAX_KEY_PAGE = 100;
function openrouterError2(failure) {
  return { error: { code: failure.status, message: failure.message } };
}
function jsonBody(body) {
  if (body.kind !== "json" || !isRecord6(body.value)) fail6("Expected a JSON object body.", "body", "invalid_request");
  return body.value;
}
function bearer(ctx) {
  const header = ctx.headers?.get("authorization")?.trim() ?? "";
  return /^Bearer\s+(\S+)$/i.exec(header)?.[1];
}
function authorize(ctx) {
  const managementKey = ctx.state.config.managementKey;
  const token = bearer(ctx);
  if (managementKey === void 0) return token;
  if (token === void 0) fail6("Missing Authentication header", void 0, "unauthorized", 401);
  if (token !== managementKey) {
    fail6("Only management keys can perform this operation", void 0, "forbidden", 403);
  }
  return token;
}
function text(value, key, maxLength) {
  if (typeof value !== "string") fail6(`Expected a string for '${key}'.`, key);
  if (value.length === 0) fail6(`Expected a non-empty string for '${key}'.`, key);
  if (value.length > maxLength) fail6(`Expected '${key}' to be at most ${maxLength} characters.`, key);
  return value;
}
function limitField(value) {
  if (value === null) return null;
  if (typeof value !== "number" || !Number.isFinite(value) || value < 0 || value >= MAX_LIMIT) {
    fail6(`Expected 'limit' to be a number from 0 up to ${MAX_LIMIT}, or null.`, "limit");
  }
  return value;
}
function resetField(value) {
  if (value === null) return null;
  if (typeof value !== "string" || !RESET_VALUES2.includes(value)) {
    fail6("Expected 'limit_reset' to be daily, weekly, monthly, or null.", "limit_reset");
  }
  return value;
}
function booleanField(value, key) {
  if (typeof value !== "boolean") fail6(`Expected a boolean for '${key}'.`, key);
  return value;
}
function timestampField(value) {
  if (value === null) return null;
  if (typeof value !== "string") {
    fail6("Expected 'expires_at' to be an ISO 8601 timestamp, or null.", "expires_at");
  }
  const canonical = canonicalExpiresAt(value);
  if (canonical === null) {
    fail6(
      `Expected 'expires_at' to be an ISO 8601 timestamp of at most ${MAX_EXPIRES_AT_LENGTH} characters, or null.`,
      "expires_at"
    );
  }
  return canonical;
}
function optionalText2(value, key, maxLength) {
  if (value === null) return null;
  return text(value, key, maxLength);
}
function externalUser(value) {
  if (value === null) return null;
  if (!isRecord6(value)) fail6("Expected 'external' to be an object.", "external");
  if (value.api_key !== void 0) {
    text(value.api_key, "external.api_key", KEY_TEXT_LIMITS.external_api_key);
  }
  return text(value.user, "external.user", KEY_TEXT_LIMITS.external_user);
}
function publicKey(record3) {
  return { ...record3, limit_remaining: keyRemaining(record3) };
}
function mintKey(ctx) {
  return `${KEY_PREFIX}${hashApiKey(`emulate-openrouter-key:${nextId(ctx.state)}`)}`;
}
function createKey(body, ctx) {
  authorize(ctx);
  if (ctx.state.keys.size >= MAX_OPENROUTER_KEYS) {
    fail6(
      `Expected at most ${MAX_OPENROUTER_KEYS} API keys; delete one before creating another.`,
      void 0,
      "too_many_keys",
      429
    );
  }
  const value = jsonBody(body);
  const record3 = {
    hash: "",
    name: text(value.name, "name", KEY_TEXT_LIMITS.name),
    label: "",
    disabled: false,
    limit: value.limit === void 0 ? null : limitField(value.limit),
    limit_reset: value.limit_reset === void 0 ? null : resetField(value.limit_reset),
    include_byok_in_limit: value.include_byok_in_limit === void 0 ? false : booleanField(value.include_byok_in_limit, "include_byok_in_limit"),
    expires_at: value.expires_at === void 0 ? null : timestampField(value.expires_at),
    workspace_id: value.workspace_id === void 0 ? "default" : text(value.workspace_id, "workspace_id", KEY_TEXT_LIMITS.workspace_id),
    creator_user_id: value.creator_user_id === void 0 ? null : optionalText2(value.creator_user_id, "creator_user_id", KEY_TEXT_LIMITS.creator_user_id),
    external_user: value.external === void 0 ? null : externalUser(value.external),
    created_at: KEY_CREATED_AT,
    updated_at: null,
    last_used_at: null,
    usage: 0,
    usage_daily: 0,
    usage_weekly: 0,
    usage_monthly: 0,
    byok_usage: 0,
    byok_usage_daily: 0,
    byok_usage_weekly: 0,
    byok_usage_monthly: 0
  };
  const key = mintKey(ctx);
  record3.hash = hashApiKey(key);
  record3.label = maskApiKey(key);
  ctx.state.keys.set(record3.hash, record3);
  return { kind: "json", value: { data: publicKey(record3), key }, status: 201 };
}
function parseBoolean(query, key) {
  const value = query.get(key);
  if (value === null || value === "false" || value === "0") return false;
  if (value === "true" || value === "1") return true;
  fail6(`Expected '${key}' to be true or false.`, key);
}
function isExpired(record3) {
  return record3.expires_at !== null && Date.parse(record3.expires_at) <= Date.now();
}
function listKeys(query, ctx) {
  authorize(ctx);
  const includeDisabled = parseBoolean(query, "include_disabled");
  const includeExpired = parseBoolean(query, "include_expired");
  const rawOffset = query.get("offset");
  const offset = rawOffset === null ? 0 : Number(rawOffset);
  if (!Number.isInteger(offset) || offset < 0) fail6("Expected 'offset' to be an integer of at least 0.", "offset");
  const workspace = query.get("workspace_id");
  const creator = query.get("creator_user_id");
  const records = [...ctx.state.keys.values()].filter(
    (record3) => (includeDisabled || !record3.disabled) && (includeExpired || !isExpired(record3)) && (workspace === null || record3.workspace_id === workspace) && (creator === null || record3.creator_user_id === creator)
  );
  return {
    kind: "json",
    value: { data: records.slice(offset, offset + MAX_KEY_PAGE).map(publicKey) }
  };
}
function lookup3(ctx, hash) {
  const record3 = ctx.state.keys.get(hash);
  if (!record3) fail6("Resource not found", "hash", "not_found", 404);
  return record3;
}
function validateKeyPatch(value) {
  const patch = {};
  if (value.name !== void 0) patch.name = text(value.name, "name", KEY_TEXT_LIMITS.name);
  if (value.disabled !== void 0) patch.disabled = booleanField(value.disabled, "disabled");
  if (value.limit !== void 0) patch.limit = limitField(value.limit);
  if (value.limit_reset !== void 0) patch.limit_reset = resetField(value.limit_reset);
  if (value.include_byok_in_limit !== void 0) {
    patch.include_byok_in_limit = booleanField(value.include_byok_in_limit, "include_byok_in_limit");
  }
  if (value.workspace_id !== void 0) {
    patch.workspace_id = text(value.workspace_id, "workspace_id", KEY_TEXT_LIMITS.workspace_id);
  }
  if (Object.keys(patch).length === 0) fail6("No update fields provided", "body", "invalid_request");
  return patch;
}
function updateKey(body, ctx, hash) {
  authorize(ctx);
  const record3 = lookup3(ctx, hash);
  const patch = validateKeyPatch(jsonBody(body));
  Object.assign(record3, patch);
  record3.updated_at = KEY_UPDATED_AT;
  return { kind: "json", value: { data: publicKey(record3) } };
}
function deleteKey(ctx, hash) {
  authorize(ctx);
  lookup3(ctx, hash);
  ctx.state.keys.delete(hash);
  return { kind: "json", value: { deleted: true } };
}
function currentKeyInfo(record3, token, management) {
  return {
    label: record3?.label ?? maskApiKey(token),
    limit: record3?.limit ?? null,
    limit_remaining: record3 ? keyRemaining(record3) : null,
    limit_reset: record3?.limit_reset ?? null,
    include_byok_in_limit: record3?.include_byok_in_limit ?? false,
    usage: record3?.usage ?? 0,
    usage_daily: record3?.usage_daily ?? 0,
    usage_weekly: record3?.usage_weekly ?? 0,
    usage_monthly: record3?.usage_monthly ?? 0,
    byok_usage: record3?.byok_usage ?? 0,
    byok_usage_daily: record3?.byok_usage_daily ?? 0,
    byok_usage_weekly: record3?.byok_usage_weekly ?? 0,
    byok_usage_monthly: record3?.byok_usage_monthly ?? 0,
    is_free_tier: false,
    is_management_key: management,
    is_provisioning_key: management,
    expires_at: record3?.expires_at ?? null,
    creator_user_id: record3?.creator_user_id ?? null,
    workspace_id: record3?.workspace_id ?? "default",
    organization_id: null,
    allowed_data_regions: ["global"],
    budgets: [],
    effective_budget: null,
    rate_limit: { requests: 1e3, interval: "1h" }
  };
}
function currentKey(ctx) {
  const token = bearer(ctx);
  if (token === void 0) fail6("Missing Authentication header", void 0, "unauthorized", 401);
  const managementKey = ctx.state.config.managementKey;
  if (managementKey !== void 0 && token === managementKey) {
    return { kind: "json", value: { data: currentKeyInfo(void 0, token, true) } };
  }
  const record3 = ctx.state.keys.get(hashApiKey(token));
  return { kind: "json", value: { data: currentKeyInfo(record3, token, false) } };
}
var apiKeyStateRoutes = [
  {
    matches: (method, path) => method === "POST" && KEYS_PATH.test(path),
    handle: ({ body }, ctx) => createKey(body, ctx),
    errorBody: openrouterError2
  },
  {
    matches: (method, path) => method === "GET" && KEYS_PATH.test(path),
    handle: ({ query }, ctx) => listKeys(query, ctx),
    errorBody: openrouterError2
  },
  {
    matches: (method, path) => method === "GET" && CURRENT_KEY_PATH.test(path),
    handle: (_input, ctx) => currentKey(ctx),
    errorBody: openrouterError2
  },
  {
    matches: (method, path) => ["GET", "PATCH", "DELETE"].includes(method) && KEY_PATH.test(path),
    handle: ({ method, path, body }, ctx) => {
      const hash = KEY_PATH.exec(path)?.[1] ?? "";
      if (method === "GET") {
        authorize(ctx);
        return { kind: "json", value: { data: publicKey(lookup3(ctx, hash)) } };
      }
      return method === "PATCH" ? updateKey(body, ctx, hash) : deleteKey(ctx, hash);
    },
    errorBody: openrouterError2
  }
];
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
function renderJsonDetails(label, value, open2 = false) {
  const text2 = JSON.stringify(value, null, 2) ?? "";
  const bounded2 = text2.length > 65536 ? `${text2.slice(0, 65536)}
[remaining data omitted from preview]` : text2;
  return `<details class="inspector-detail"${open2 ? " open" : ""}><summary>${escapeHtml(label)}</summary><pre class="inspector-json">${escapeHtml(bounded2)}</pre></details>`;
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
var TABS = [
  { id: "calls", label: "Calls", href: "/?tab=calls" },
  { id: "rules", label: "Rules", href: "/?tab=rules" }
];
function renderAiInspector({ tab, calls, rules, selected }) {
  const body = tab === "rules" ? rulesView2(rules) : callsView(calls, selected);
  return renderInspectorPage("AI Inspector", TABS, tab, body, "AI");
}
function section(title, body) {
  return `<section class="inspector-section"><h2>${escapeHtml(title)}</h2>${body}</section>`;
}
function table(headers, rows, empty) {
  if (rows.length === 0) return `<div class="empty">${escapeHtml(empty)}</div>`;
  const headerHtml = headers.map((header) => `<th>${escapeHtml(header)}</th>`).join("");
  const rowHtml = rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("\n");
  return `<div class="inspector-scroll"><table class="inspector-table"><thead><tr>${headerHtml}</tr></thead><tbody>${rowHtml}</tbody></table></div>`;
}
function matchedLabel(matched) {
  if (!matched) return "none";
  if ("default" in matched) return `default: ${matched.default}`;
  return matched.id;
}
function ruleAnswer(rule) {
  if (rule.error) return `error ${rule.error.status}`;
  return rule.fault ? `reply, ${rule.fault.kind} fault` : "reply";
}
function callsView(calls, selected) {
  const ordered = [...calls].sort((a, b) => b.seq - a.seq);
  const rows = ordered.map((call) => [
    `<a href="/?tab=calls&amp;call=${call.seq}">#${call.seq}</a>`,
    escapeHtml(call.time),
    escapeHtml(call.format),
    escapeHtml(call.model),
    escapeHtml(call.stream ? "stream" : "unary"),
    escapeHtml(matchedLabel(call.matched)),
    escapeHtml(String(call.status)),
    escapeHtml(call.fault),
    escapeHtml(call.delivery)
  ]);
  const list = section(
    "Calls",
    table(
      ["Seq", "Time", "Format", "Model", "Mode", "Matched", "Status", "Fault", "Delivery"],
      rows,
      "No calls recorded."
    )
  );
  const chosen = ordered.find((call) => call.seq === selected);
  return chosen ? list + section(`Call #${chosen.seq}`, renderJsonDetails("Record", chosen, true)) : list;
}
function rulesView2(rules) {
  const rows = rules.map(({ rule, remaining }) => [
    escapeHtml(rule.id),
    escapeHtml(JSON.stringify(rule.match)),
    escapeHtml(ruleAnswer(rule)),
    escapeHtml(remaining === null ? "unlimited" : String(remaining))
  ]);
  return section("Rules", table(["ID", "Match", "Answers with", "Remaining"], rows, "No rules loaded."));
}
function delay(ms, signal) {
  if (ms <= 0 || signal.aborted) return Promise.resolve(!signal.aborted);
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      signal.removeEventListener("abort", onAbort);
      resolve(true);
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      signal.removeEventListener("abort", onAbort);
      resolve(false);
    };
    signal.addEventListener("abort", onAbort, { once: true });
  });
}
function formatFrame(frame) {
  const lines = [];
  if (frame.event) lines.push(`event: ${frame.event}`);
  const data = typeof frame.data === "string" ? frame.data : JSON.stringify(frame.data);
  lines.push(`data: ${data}`);
  return `${lines.join("\n")}

`;
}
function frameDelay(timing, index) {
  if (index === 0) return timing.ttftMs;
  const delayMs = timing.chunkDelayMs;
  if (typeof delayMs === "number") return delayMs;
  if (delayMs.length === 0) return 0;
  return delayMs[Math.min(index - 1, delayMs.length - 1)];
}
function sseResponse(frames, options = {}) {
  const encoder = new TextEncoder();
  const timing = options.timing ?? { ttftMs: 0, chunkDelayMs: 0 };
  const stop = new AbortController();
  let index = 0;
  let contentChunks = 0;
  let faultApplied = false;
  let closed = false;
  let settled = false;
  const settle = (delivery) => {
    if (settled) return;
    settled = true;
    options.signal?.removeEventListener("abort", onAbort);
    options.onSettled?.(delivery);
  };
  const onAbort = () => {
    stop.abort();
    settle("client_aborted");
  };
  if (options.signal?.aborted) onAbort();
  else options.signal?.addEventListener("abort", onAbort, { once: true });
  const stream = new ReadableStream({
    async pull(controller) {
      const finish = (delivery, error) => {
        settle(delivery);
        if (closed) return;
        closed = true;
        if (delivery === "completed") controller.close();
        else controller.error(error ?? new Error("Stream aborted"));
      };
      try {
        if (closed) return;
        if (stop.signal.aborted) {
          finish("client_aborted");
          return;
        }
        const fault = options.fault;
        if (fault && !faultApplied && contentChunks >= fault.afterChunks) {
          faultApplied = true;
          options.onFault?.(fault.kind);
          if (fault.kind === "disconnect") {
            await new Promise((resolve) => setTimeout(resolve, 0));
            finish("error", new Error("Stream disconnected"));
            return;
          }
          const ready = await delay(fault.stallMs ?? 0, stop.signal);
          if (closed) return;
          if (!ready) {
            finish("client_aborted");
            return;
          }
        }
        const wait = frameDelay(timing, index);
        if (wait > 0) {
          const ready = await delay(wait, stop.signal);
          if (closed) return;
          if (!ready) {
            finish("client_aborted");
            return;
          }
        }
        const frame = frames[index];
        index += 1;
        if (!frame) {
          finish("completed");
          return;
        }
        controller.enqueue(encoder.encode(formatFrame(frame)));
        if (frame.content !== void 0) contentChunks += 1;
        if (index === frames.length) finish("completed");
      } catch (error) {
        finish("error", error);
      }
    },
    cancel() {
      closed = true;
      stop.abort();
      settle("client_aborted");
    }
  });
  return new Response(stream, {
    status: 200,
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      "X-Accel-Buffering": "no"
    }
  });
}
var SUPPORTED_DATA_PATHS = "POST .../chat/completions, POST .../responses, POST .../messages, POST .../messages/count_tokens, POST .../messages/batches, GET .../messages/batches/{id}, GET .../messages/batches/{id}/results, GET .../models, GET or DELETE .../responses/{id}, POST .../images/generations, POST .../images/edits, POST .../audio/speech, POST .../audio/transcriptions, POST .../audio/translations, POST /v1/text-to-speech/{voice_id}, POST /v1/speech-to-text, POST .../videos, GET .../videos, GET or DELETE .../videos/{id}, GET .../videos/{id}/content, POST .../videos/{id}/remix, POST .../videos/edits, POST .../videos/extensions, POST .../videos/generations, POST .../models/{model}:predictLongRunning, GET .../operations/{id}, GET .../files/{id}:download, POST .../models/{model}:fetchPredictOperation, POST .../decisions, POST .../systemone, POST .../alpha/decisions, POST .../models/{model}:generateContent, POST .../models/{model}:streamGenerateContent, POST .../language-model, POST .../image-model, POST .../speech-model, POST .../transcription-model, POST .../video-model, POST .../video-model/start, POST .../video-model/status, POST .../decision-model, POST .../keys, GET .../key, GET .../keys, GET, PATCH or DELETE .../keys/{hash}";
var MEDIA_ROUTES = [
  ...imageRoutes,
  ...openaiAudioRoutes,
  ...elevenLabsRoutes,
  ...videoCreateRoutes,
  ...decisionRoutes,
  ...geminiMediaRoutes,
  ...gatewayMediaRoutes,
  ...chatImageRoutes
];
var STATE_ROUTES = [...videoStateRoutes, ...gatewayStateRoutes, ...apiKeyStateRoutes];
function aiErrorBody(status, message, param, code) {
  return {
    error: {
      message,
      type: defaultErrorType(status),
      param: param ?? null,
      code: code ?? null
    }
  };
}
var CODECS2 = [
  { suffix: "/chat/completions", codec: chatCodec },
  { suffix: "/responses", codec: responsesCodec },
  { suffix: "/messages", codec: messagesCodec },
  { suffix: ":generateContent", codec: geminiCodec },
  { suffix: ":streamGenerateContent", codec: geminiCodec },
  { suffix: "/language-model", codec: gatewayCodec }
];
var MESSAGES_FAMILY = /(?:^|\/)messages(?:\/|$)/;
function errorCodecOf(path, anthropicVersion) {
  if (path === "/_ai" || path.startsWith("/_ai/")) return void 0;
  return MESSAGES_FAMILY.test(path) || anthropicVersion !== void 0 ? messagesCodec : void 0;
}
function internalFailure2(error) {
  const status = typeof error?.status === "number" ? error.status : 500;
  if (status >= 500) console.error("[ai]", error);
  return { status, message: error instanceof Error ? error.message : "Internal Server Error" };
}
function unrecordedError(store, codec, error) {
  const failure = error instanceof AiRequestError ? failureOf2(error) : internalFailure2(error);
  return errorResponse2(codec, failure, takeCallSeq(getAiState(store)));
}
var MAX_SEEN_MODELS = 1e3;
var MAX_DECOMPRESSED_BYTES = 64 * 1024 * 1024;
var RESPONSE_ID = /(?:^|\/)responses\/([^/]+)$/;
function registerAiRoutes({ app, store, baseUrl, baseUrlDerived }) {
  const configured = baseUrlDerived ? void 0 : parseUrl(baseUrl);
  app.use("*", async (c, next) => {
    if (c.req.path.startsWith("/_emulate/")) {
      await next();
      return;
    }
    try {
      return await handleRequest(c, store, configured);
    } catch (error) {
      const codec = errorCodecOf(c.req.path, c.req.header("anthropic-version"));
      if (!codec) throw error;
      return unrecordedError(store, codec, error);
    }
  });
}
function setAiSeed(store, config) {
  setSeedConfig(store, config);
  resetAiState(store, config);
}
function resetAiToSeed(store) {
  resetAiState(store, getSeedConfig(store));
}
async function handleRequest(c, store, configured) {
  const url = new URL(c.req.url);
  const path = url.pathname;
  const requested = c.req.method.toUpperCase();
  const method = requested === "HEAD" ? "GET" : requested;
  const state = getAiState(store);
  const authority = c.req.header("host") ?? url.host;
  const addressed = parseUrl(`${url.protocol}//${authority}`);
  const origin = (configured ?? url).origin;
  const caller = callerOf(c.req.header("origin"), addressed, configured);
  if (caller === "untrusted-host") {
    const refusal = untrustedHostMessage(authority);
    if (errorCodecOf(path, c.req.header("anthropic-version")))
      throw new AiRequestError(refusal, void 0, void 0, 403);
    return c.json(aiErrorBody(403, refusal), 403);
  }
  if (path === "/_ai" || path.startsWith("/_ai/") || method === "GET" && path === "/") {
    if (caller !== "direct" && caller !== "same-origin") {
      return c.json(aiErrorBody(403, "Cross-origin requests are not allowed on AI control routes."), 403);
    }
    return handleControl(c, method, path, store, state);
  }
  if (caller === "foreign") {
    const foreign = "Requests from other websites are not allowed on AI data routes. Call the emulator from a server, from its own origin, or from a page served on this machine.";
    if (errorCodecOf(path, c.req.header("anthropic-version")))
      throw new AiRequestError(foreign, void 0, void 0, 403);
    return c.json(aiErrorBody(403, foreign), 403);
  }
  const codec = method === "POST" ? CODECS2.find(({ suffix }) => hasSuffix2(path, suffix))?.codec : void 0;
  const candidates = MEDIA_ROUTES.filter((route) => route.matches(method, path));
  let preread;
  let scope;
  if (candidates.length > 0) {
    scope = beginRequest(state, c.req.raw.signal);
    const shared = candidates.some((route) => route.accepts !== void 0);
    const body = shared ? readMediaBody(c) : void 0;
    preread = body;
    const settled = body ? await body.then(
      (value) => value,
      () => void 0
    ) : void 0;
    let accepted;
    try {
      accepted = settled && candidates.find((route) => !route.accepts || route.accepts(settled));
    } catch (error) {
      scope.dispose();
      throw error;
    }
    const mediaRoute = accepted || (codec ? void 0 : candidates[0]);
    if (mediaRoute) {
      try {
        return await handleMedia(c, store, state, scope, mediaRoute, path, url, origin, body);
      } catch (error) {
        const failure = error instanceof AiRequestError ? failureOf2(error) : internalFailure2(error);
        return mediaErrorResponse(mediaRoute, failure, takeCallSeq(state));
      }
    }
  }
  if (codec) {
    try {
      return await handleGeneration(
        c,
        store,
        state,
        scope ?? beginRequest(state, c.req.raw.signal),
        codec,
        path,
        preread
      );
    } catch (error) {
      return unrecordedError(store, codec, error);
    }
  }
  const stateRoute = STATE_ROUTES.find((route) => route.matches(method, path));
  if (stateRoute) {
    const seq = takeCallSeq(state);
    const generation = state.generation;
    try {
      const body = await readMediaBody(c);
      if (!isCurrentGeneration(state, { generation })) throw staleStateError2();
      const result = stateRoute.handle(
        { method, path, body, query: url.searchParams },
        context2(store, state, path, origin, c.req.raw.headers)
      );
      const headers = new Headers(result.kind === "text" ? {} : result.headers);
      headers.set("x-request-id", `req_${seq}`);
      if (result.kind === "json") return Response.json(result.value, { status: result.status ?? 200, headers });
      headers.set("Content-Type", result.contentType);
      return new Response(result.kind === "bytes" ? result.data : result.text, { status: 200, headers });
    } catch (error) {
      const failure = error instanceof AiRequestError ? failureOf2(error) : internalFailure2(error);
      return mediaErrorResponse({ errorBody: stateRoute.errorBody }, failure, seq);
    }
  }
  if (method === "GET" || method === "DELETE") {
    const id = responseId(path);
    if (id !== null) {
      const ctx = context2(store, state, path);
      return method === "GET" ? getStoredResponse(ctx, id) : deleteStoredResponse(ctx, id);
    }
    if (method === "GET" && hasSuffix2(path, "/models")) return listModels(c, state);
  }
  const extra = anthropicExtraRoute(method, path);
  if (extra) return handleAnthropicExtra(c, store, state, extra, path, origin);
  throw unsupportedPath(path);
}
async function handleControl(c, method, path, store, state) {
  if (path === "/_ai/calls") {
    if (method === "GET") return c.json(state.calls);
    if (method === "DELETE") {
      const deleted = state.calls.length;
      clearCalls(state);
      return c.json({ deleted });
    }
  }
  if (path === "/_ai/rules") {
    if (method === "GET") return c.json(configView(state));
    if (method === "PUT") return replaceRules(c, state);
  }
  if (path === "/_ai/reset" && method === "POST") {
    resetAiToSeed(store);
    return c.json({ reset: true });
  }
  if (path === "/" && method === "GET") {
    const requested = c.req.query("tab");
    const tab = requested === "rules" ? "rules" : "calls";
    const rawSelected = c.req.query("call");
    const selected = rawSelected !== void 0 && /^\d+$/.test(rawSelected) ? Number(rawSelected) : void 0;
    return c.html(renderAiInspector({ tab, calls: state.calls, rules: ruleStatuses(state), selected }));
  }
  throw unsupportedPath(path);
}
async function replaceRules(c, state) {
  const generation = state.generation;
  const generationSignal = state.controller.signal;
  const body = await readJson2(c);
  if (generationSignal.aborted || !isCurrentGeneration(state, { generation })) throw staleStateError2();
  if (!isRecord9(body)) {
    throw new AiRequestError("Expected a JSON object rules body.", "config", "invalid_config");
  }
  let config;
  try {
    config = parseConfig(stripRuleBody(body));
  } catch (error) {
    if (error instanceof AiConfigError) {
      throw new AiRequestError(error.message, error.path, "invalid_config");
    }
    throw error;
  }
  setAiConfig(state, keepSecrets(state.config, config));
  return c.json(configView(state));
}
function keepSecrets(current, replacement) {
  const { managementKey, keys } = current;
  return {
    ...replacement,
    ...managementKey === void 0 ? {} : { managementKey },
    ...keys === void 0 ? {} : { keys }
  };
}
function configView(state) {
  const { strict, timing, random, models, harness } = state.config;
  return { rules: ruleViews(state), strict, timing, random, models, harness };
}
function ruleViews(state) {
  return rulesView(state.config, state.budgets);
}
function ruleStatuses(state) {
  return ruleViews(state).map(({ remaining, ...rule }) => ({ rule, remaining }));
}
function listModels(c, state) {
  const ids = [.../* @__PURE__ */ new Set([...state.config.models, ...state.seenModels])];
  return c.json({
    object: "list",
    data: ids.map((id) => ({ id, object: "model", created: 0, owned_by: "emulate" }))
  });
}
function runGeneration(store, state, codec, path, headers, body, stamp, seam = {}) {
  const ctx = context2(store, state, path, void 0, headers, seam);
  let decoded;
  try {
    decoded = codec.decode(body, ctx);
  } catch (error) {
    const status = error instanceof AiRequestError ? error.status : 500;
    const call2 = rejectedCall(state, codec.format, path, body, status);
    recordCall(state, call2, stamp);
    if (error instanceof AiRequestError) return { kind: "refused", failure: failureOf2(error), seq: call2.seq };
    throw error;
  }
  const request = decoded.request;
  state.seenModels.add(request.model);
  while (state.seenModels.size > MAX_SEEN_MODELS) {
    state.seenModels.delete(state.seenModels.values().next().value);
  }
  let outcome;
  try {
    outcome = decide(store, request);
  } catch (error) {
    const status = error instanceof AiRequestError ? error.status : 500;
    const call2 = rejectedCall(state, codec.format, path, body, status);
    fillCall(call2, request);
    recordCall(state, call2, stamp);
    if (error instanceof AiRequestError) return { kind: "refused", failure: failureOf2(error), seq: call2.seq };
    throw error;
  }
  const call = freshCall(state, codec.format, path);
  fillCall(call, request);
  call.matched = outcome.matched;
  if (outcome.kind === "error") {
    call.status = outcome.failure.status;
    call.delivery = "completed";
    recordCall(state, call, stamp);
    return { kind: "refused", failure: outcome.failure, seq: call.seq };
  }
  return {
    kind: "ready",
    codec,
    ctx,
    decoded,
    reply: outcome.reply,
    timing: outcome.timing,
    ...outcome.fault === void 0 ? {} : { fault: outcome.fault },
    call
  };
}
function completeGeneration(state, stamp, ready) {
  ready.call.status = 200;
  ready.call.reply = { finish: ready.reply.finish, summary: summarize2(ready.reply) };
  ready.codec.afterReply?.(ready.reply, ready.decoded, ready.ctx);
  recordCall(state, ready.call, stamp);
}
function socketError(failure) {
  return {
    type: "error",
    status: failure.status,
    error: {
      type: failure.type ?? defaultErrorType(failure.status),
      message: failure.message,
      param: failure.param ?? null,
      code: failure.code ?? null
    }
  };
}
async function socketTurn(connection, store, session, path, headers, text2, signal) {
  const send = (value) => connection.send(JSON.stringify(value));
  let frame;
  try {
    frame = JSON.parse(text2);
  } catch {
    send(socketError({ status: 400, message: "Expected a JSON request frame." }));
    return;
  }
  if (!isRecord9(frame)) {
    send(socketError({ status: 400, message: "Expected a JSON object for the request frame." }));
    return;
  }
  const type = typeof frame.type === "string" ? frame.type : "";
  if (type === "response.interrupt") {
    send({
      type: "response.interrupt.accepted",
      response_id: typeof frame.response_id === "string" ? frame.response_id : null
    });
    return;
  }
  if (type !== "response.create") {
    send(socketError({ status: 400, message: `Unsupported websocket frame type "${type}".` }));
    return;
  }
  const { type: _type, ...body } = frame;
  const warmup = body.generate === false;
  delete body.generate;
  if (typeof body.previous_response_id === "string" && session.warmups.has(body.previous_response_id)) {
    delete body.previous_response_id;
  }
  body.stream = true;
  const state = getAiState(store);
  if (warmup) {
    const ctx = context2(store, state, path, void 0, headers);
    let decoded;
    try {
      decoded = responsesCodec.decode(body, ctx);
    } catch (error) {
      send(socketError(error instanceof AiRequestError ? failureOf2(error) : internalFailure2(error)));
      return;
    }
    const frames2 = responsesCodec.streamFrames(
      { events: [], finish: "stop", usage: { input: 0, output: 0, reasoning: 0 } },
      decoded,
      ctx
    );
    const created2 = frames2[0]?.data;
    if (typeof created2?.response?.id === "string") session.warmups.add(created2.response.id);
    for (const frameOut of frames2) send(frameOut.data);
    return;
  }
  const scope = beginRequest(state, signal);
  const stamp = { generation: scope.generation, callsGeneration: scope.callsGeneration };
  let result;
  try {
    result = runGeneration(store, state, responsesCodec, path, headers, body, stamp, {
      retain: true,
      session: session.id,
      makeId: (prefix) => `${prefix}_${randomUUID().replaceAll("-", "")}`
    });
  } catch (error) {
    scope.dispose();
    throw error;
  }
  if (result.kind === "refused") {
    scope.dispose();
    send(socketError(result.failure));
    return;
  }
  const ready = result;
  completeGeneration(state, stamp, ready);
  let frames;
  try {
    frames = ready.codec.streamFrames(ready.reply, ready.decoded, ready.ctx);
  } catch (error) {
    settleCall(state, ready.call, stamp, "error");
    scope.dispose();
    throw error;
  }
  const created = frames[0]?.data;
  if (typeof created?.response?.id === "string" && !ready.decoded.request.store) {
    session.retained.set(created.response.id, stamp.generation);
  }
  const stop = () => {
    settleCall(state, ready.call, stamp, "client_aborted");
    scope.dispose();
  };
  const interrupted = () => {
    if (!scope.signal.aborted && isCurrentGeneration(state, stamp)) return false;
    stop();
    return true;
  };
  const fault = ready.fault;
  let contentChunks = 0;
  let faultApplied = false;
  for (const [index, frameOut] of frames.entries()) {
    if (fault !== void 0 && !faultApplied && contentChunks >= fault.afterChunks) {
      faultApplied = true;
      ready.call.fault = fault.kind;
      if (fault.kind === "disconnect") {
        settleCall(state, ready.call, stamp, "error");
        scope.dispose();
        connection.close(1011, "The emulator dropped the stream.");
        return;
      }
      if (!await delay(fault.stallMs ?? 0, scope.signal) && interrupted()) return;
      if (interrupted()) return;
    }
    const wait = frameDelay(ready.timing, index);
    if (wait > 0) {
      await delay(wait, scope.signal);
      if (interrupted()) return;
    }
    if (!connection.open) {
      stop();
      return;
    }
    send(frameOut.data);
    if (typeof frameOut.content === "string") contentChunks += 1;
  }
  if (interrupted()) return;
  settleCall(state, ready.call, stamp, "completed");
  scope.dispose();
}
function registerAiSocket(upgrade, store, baseUrl) {
  if (!hasSuffix2(upgrade.path, "/responses")) {
    upgrade.refuse(404);
    return;
  }
  const configured = parseUrl(baseUrl);
  const host = headerOf(upgrade.headers, "host");
  const origin = headerOf(upgrade.headers, "origin");
  const caller = callerOf(origin, host === void 0 ? void 0 : parseUrl(`http://${host}`), configured);
  if (caller === "untrusted-host" || caller === "foreign") {
    upgrade.refuse(403);
    return;
  }
  const connection = upgrade.accept();
  if (connection === void 0) return;
  const headers = new Headers();
  for (const [name, value] of Object.entries(upgrade.headers)) {
    if (typeof value === "string") headers.set(name, value);
    else if (Array.isArray(value)) headers.set(name, value.join(", "));
  }
  const session = { id: randomUUID(), warmups: /* @__PURE__ */ new Set(), retained: /* @__PURE__ */ new Map() };
  const closing = new AbortController();
  connection.onClose(() => {
    closing.abort();
    const state = getAiState(store);
    for (const [id, generation] of session.retained) {
      if (isCurrentGeneration(state, { generation })) deleteStoredResponse({ store, state }, id);
    }
    session.retained.clear();
  });
  let queue = Promise.resolve();
  connection.onMessage((text2) => {
    queue = queue.then(() => socketTurn(connection, store, session, upgrade.path, headers, text2, closing.signal)).catch(() => connection.close(1011, "The emulator could not answer the request."));
  });
}
async function handleGeneration(c, store, state, scope, codec, path, preread) {
  const stamp = { generation: scope.generation, callsGeneration: scope.callsGeneration };
  let body;
  try {
    body = preread ? jsonOf(await preread) : await readJson2(c);
  } catch (error) {
    const status = error instanceof AiRequestError ? error.status : 500;
    const call = rejectedCall(state, codec.format, path, body, status);
    recordCall(state, call, stamp);
    scope.dispose();
    if (error instanceof AiRequestError) return errorResponse2(codec, failureOf2(error), call.seq);
    throw error;
  }
  if (scope.signal.aborted || !isCurrentGeneration(state, stamp)) {
    scope.dispose();
    throw staleStateError2();
  }
  let result;
  try {
    result = runGeneration(store, state, codec, path, c.req.raw.headers, body, stamp);
  } catch (error) {
    scope.dispose();
    throw error;
  }
  if (result.kind === "refused") {
    scope.dispose();
    return errorResponse2(codec, result.failure, result.seq);
  }
  const ready = result;
  let encoded;
  if (!ready.decoded.request.stream) {
    try {
      encoded = codec.encodeJson(ready.reply, ready.decoded, ready.ctx);
    } catch (error) {
      scope.dispose();
      throw error;
    }
  }
  if (scope.signal.aborted || !isCurrentGeneration(state, stamp)) {
    scope.dispose();
    throw staleStateError2();
  }
  completeGeneration(state, stamp, ready);
  if (!ready.decoded.request.stream) {
    const sent = await delay(ready.timing.ttftMs, scope.signal);
    settleCall(state, ready.call, stamp, sent ? "completed" : "client_aborted");
    scope.dispose();
    if (!sent) throw staleStateError2();
    return withRequestId(Response.json(encoded, { status: 200 }), codec, ready.call.seq);
  }
  let frames;
  try {
    frames = codec.streamFrames(ready.reply, ready.decoded, ready.ctx);
  } catch (error) {
    settleCall(state, ready.call, stamp, "error");
    scope.dispose();
    throw error;
  }
  const options = {
    signal: scope.signal,
    timing: ready.timing,
    fault: ready.fault,
    onFault(kind) {
      ready.call.fault = kind;
    },
    onSettled(delivery) {
      settleCall(state, ready.call, stamp, delivery);
      scope.dispose();
    }
  };
  return withRequestId(sseResponse(frames, options), codec, ready.call.seq);
}
async function handleMedia(c, store, state, scope, route, path, url, origin, preread) {
  const stamp = { generation: scope.generation, callsGeneration: scope.callsGeneration };
  const ctx = context2(store, state, path, origin, c.req.raw.headers);
  let body;
  let decoded;
  try {
    body = await (preread ?? readMediaBody(c));
    decoded = route.decode(body, ctx, url.searchParams);
  } catch (error) {
    const status = error instanceof AiRequestError ? error.status : 500;
    const call2 = rejectedCall(state, route.format, path, body?.kind === "json" ? body.value : void 0, status);
    call2.task = route.task;
    recordCall(state, call2, stamp);
    scope.dispose();
    if (error instanceof AiRequestError) return mediaErrorResponse(route, failureOf2(error), call2.seq);
    throw error;
  }
  if (scope.signal.aborted || !isCurrentGeneration(state, stamp)) {
    scope.dispose();
    throw staleStateError2();
  }
  const request = decoded.request;
  state.seenModels.add(request.model);
  while (state.seenModels.size > MAX_SEEN_MODELS) {
    state.seenModels.delete(state.seenModels.values().next().value);
  }
  let outcome;
  try {
    outcome = decideMedia(store, request, route.sample);
  } catch (error) {
    const status = error instanceof AiRequestError ? error.status : 500;
    const call2 = rejectedCall(state, route.format, path, body?.kind === "json" ? body.value : void 0, status);
    fillCall(call2, request);
    call2.task = route.task;
    recordCall(state, call2, stamp);
    scope.dispose();
    if (error instanceof AiRequestError) return mediaErrorResponse(route, failureOf2(error), call2.seq);
    throw error;
  }
  const call = freshCall(state, route.format, path);
  fillCall(call, request);
  call.task = route.task;
  call.matched = outcome.matched;
  if (outcome.kind === "error") {
    call.status = outcome.failure.status;
    call.delivery = "completed";
    recordCall(state, call, stamp);
    scope.dispose();
    return mediaErrorResponse(route, outcome.failure, call.seq);
  }
  let result;
  try {
    result = route.render(outcome.events, decoded, ctx);
  } catch (error) {
    scope.dispose();
    throw error;
  }
  call.status = result.kind === "json" ? result.status ?? 200 : 200;
  call.reply = { finish: "stop", summary: result.summary ?? route.task };
  recordCall(state, call, stamp);
  const requestId = { name: route.requestIdHeader ?? "x-request-id", value: `req_${call.seq}` };
  if (result.kind === "sse") {
    const response = sseResponse(result.frames, {
      signal: scope.signal,
      timing: outcome.timing,
      fault: outcome.fault,
      onFault(kind) {
        call.fault = kind;
      },
      onSettled(delivery) {
        settleCall(state, call, stamp, delivery);
        scope.dispose();
      }
    });
    response.headers.set(requestId.name, requestId.value);
    return response;
  }
  const sent = await delay(outcome.timing.ttftMs, scope.signal);
  settleCall(state, call, stamp, sent ? "completed" : "client_aborted");
  scope.dispose();
  if (!sent) throw staleStateError2();
  const headers = new Headers(result.kind === "text" ? {} : result.headers);
  headers.set(requestId.name, requestId.value);
  if (result.kind === "json") return Response.json(result.value, { status: call.status, headers });
  headers.set("Content-Type", result.contentType);
  return new Response(result.kind === "bytes" ? result.data : result.text, { status: 200, headers });
}
async function readMediaBody(c) {
  const raw = new Uint8Array(await c.req.arrayBuffer());
  let bytes = raw;
  if ((c.req.header("content-encoding") ?? "").toLowerCase() === "zstd") {
    try {
      bytes = zstdDecompressSync(raw, { maxOutputLength: MAX_DECOMPRESSED_BYTES });
    } catch (error) {
      if (error.code === "ERR_BUFFER_TOO_LARGE") {
        throw new AiRequestError(
          `The decompressed request body exceeds ${MAX_DECOMPRESSED_BYTES} bytes.`,
          void 0,
          "request_too_large",
          413
        );
      }
      throw new AiRequestError("Malformed zstd request body.", void 0, "invalid_encoding");
    }
  }
  const contentType = c.req.header("content-type") ?? "";
  if (/^multipart\/form-data/i.test(contentType)) {
    let form;
    try {
      form = await new Response(bytes, { headers: { "content-type": contentType } }).formData();
    } catch {
      throw new AiRequestError("Malformed multipart/form-data body.", void 0, "invalid_multipart");
    }
    const fields = /* @__PURE__ */ new Map();
    const files = /* @__PURE__ */ new Map();
    for (const [name, value] of form.entries()) {
      if (typeof value === "string") {
        const list = fields.get(name);
        if (list) list.push(value);
        else fields.set(name, [value]);
      } else {
        const file = { name: value.name, type: value.type, bytes: new Uint8Array(await value.arrayBuffer()) };
        const list = files.get(name);
        if (list) list.push(file);
        else files.set(name, [file]);
      }
    }
    return { kind: "form", fields, files };
  }
  const text2 = new TextDecoder().decode(bytes);
  if (text2.trim() === "") return { kind: "none" };
  try {
    return { kind: "json", value: JSON.parse(text2) };
  } catch {
    throw new AiRequestError("Request body must be valid JSON.", void 0, "invalid_json");
  }
}
function mediaErrorResponse(route, failure, seq) {
  const headers = new Headers(failure.headers);
  if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json; charset=utf-8");
  const name = route.requestIdHeader ?? "x-request-id";
  const requestId = headers.get(name) ?? `req_${seq}`;
  headers.set(name, requestId);
  return new Response(JSON.stringify(route.errorBody(failure, requestId)), { status: failure.status, headers });
}
function context2(store, state, path, origin, headers, seam = {}) {
  return {
    store,
    state,
    path,
    ...origin === void 0 ? {} : { origin },
    ...headers === void 0 ? {} : { headers },
    ...seam.retain === void 0 ? {} : { retain: seam.retain },
    ...seam.session === void 0 ? {} : { session: seam.session },
    makeId(prefix) {
      return seam.makeId === void 0 ? `${prefix}_${nextId(state)}` : seam.makeId(prefix);
    }
  };
}
function freshCall(state, format, path) {
  return {
    seq: takeCallSeq(state),
    time: (/* @__PURE__ */ new Date()).toISOString(),
    format,
    path,
    model: "",
    stream: false,
    messages: [],
    tools: [],
    toolChoice: "auto",
    references: [],
    store: format === "openai-responses",
    matched: null,
    status: 200,
    fault: "none",
    delivery: "pending",
    warnings: []
  };
}
function rejectedCall(state, format, path, body, status) {
  const call = freshCall(state, format, path);
  call.status = status;
  call.delivery = "completed";
  if (isRecord9(body)) {
    if (typeof body.model === "string") call.model = body.model;
    if (typeof body.stream === "boolean") call.stream = body.stream;
    if (typeof body.store === "boolean") call.store = body.store;
  }
  return call;
}
function fillCall(call, request) {
  call.model = request.model;
  call.stream = request.stream;
  call.messages = request.messages;
  call.tools = request.tools.map((tool) => tool.name);
  call.toolChoice = request.toolChoice;
  call.references = request.references;
  call.store = request.store;
  call.warnings = request.warnings;
  if (request.output) {
    call.outputSchema = request.output.kind === "json_schema" ? request.output.name ?? "schema" : "json_object";
  }
  if (request.previousResponseId !== void 0) call.previousResponseId = request.previousResponseId;
}
function summarize2(reply) {
  const text2 = reply.events.map((event) => {
    if (event.type === "text" || event.type === "reasoning" || event.type === "refusal") return event.text;
    if (event.type === "object") return JSON.stringify(event.value);
    return `${event.name}(${event.arguments})`;
  }).join(" ").replace(/\s+/g, " ").trim();
  return text2.length > 200 ? `${text2.slice(0, 197)}...` : text2;
}
function failureOf2(error) {
  return {
    status: error.status,
    message: error.message,
    ...error.param === void 0 ? {} : { param: error.param },
    ...error.code === void 0 ? {} : { code: error.code }
  };
}
function errorResponse2(codec, failure, seq) {
  const headers = new Headers(failure.headers);
  if (!headers.has("Content-Type")) headers.set("Content-Type", "application/json; charset=utf-8");
  const name = requestIdHeader(codec);
  const requestId = headers.get(name) ?? `req_${seq}`;
  headers.set(name, requestId);
  return new Response(JSON.stringify(codec.errorBody(failure, requestId)), {
    status: failure.status,
    headers
  });
}
function requestIdHeader(codec) {
  return codec.format === "anthropic-messages" ? "request-id" : "x-request-id";
}
function withRequestId(response, codec, seq) {
  const name = requestIdHeader(codec);
  if (!response.headers.has(name)) response.headers.set(name, `req_${seq}`);
  return response;
}
function jsonOf(body) {
  if (body.kind !== "json") throw new AiRequestError("Request body must be valid JSON.", void 0, "invalid_json");
  return body.value;
}
async function readJson2(c) {
  const text2 = await c.req.text();
  try {
    return JSON.parse(text2);
  } catch {
    throw new AiRequestError("Request body must be valid JSON.", void 0, "invalid_json");
  }
}
function hasSuffix2(path, suffix) {
  return path === suffix || path.endsWith(suffix);
}
function responseId(path) {
  const match = RESPONSE_ID.exec(path);
  if (!match) return null;
  try {
    return decodeURIComponent(match[1]);
  } catch {
    throw new AiRequestError("Malformed response id.", "id", "invalid_id");
  }
}
function unsupportedPath(path) {
  return new AiRequestError(
    `Unsupported path ${path}. Supported paths: ${SUPPORTED_DATA_PATHS}.`,
    void 0,
    "unsupported_path",
    404
  );
}
function staleStateError2() {
  return new AiRequestError(
    "The emulator state was reset while this request was in progress.",
    void 0,
    "state_reset",
    409
  );
}
var LOOPBACK_HOSTS = /* @__PURE__ */ new Set(["localhost", "127.0.0.1", "[::1]"]);
function trustedHostname(hostname, configuredHost) {
  return LOOPBACK_HOSTS.has(hostname) || hostname.endsWith(".localhost") || isIP(hostname.replace(/^\[|\]$/g, "")) !== 0 || hostname === configuredHost;
}
function untrustedHostMessage(host) {
  return `The AI service does not answer on host "${host}". Start the emulator with --base-url http://${host} to allow it, or set publicUrl when embedding it.`;
}
function callerOf(origin, addressed, configured) {
  if (!addressed || !trustedHostname(addressed.hostname, configured?.hostname)) return "untrusted-host";
  if (!origin) return "direct";
  const url = parseUrl(origin);
  if (!url) return "foreign";
  const key = originKey(url);
  if (key === originKey(addressed) || configured && key === originKey(configured)) return "same-origin";
  return LOOPBACK_HOSTS.has(url.hostname) || url.hostname.endsWith(".localhost") ? "local" : "foreign";
}
function parseUrl(value) {
  try {
    return new URL(value);
  } catch {
    return void 0;
  }
}
function originKey(url) {
  const host = LOOPBACK_HOSTS.has(url.hostname) ? "localhost" : url.hostname;
  return `${url.protocol}//${host}:${url.port}`;
}
function headerOf(headers, name) {
  const value = headers[name];
  return Array.isArray(value) ? value[0] : value;
}
function isRecord9(value) {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
function stripRuleBody(body) {
  const stripped = stripSecrets(body);
  if (Array.isArray(stripped)) return stripped.map(stripRemaining);
  if (!isRecord9(stripped) || !Array.isArray(stripped.rules)) return stripped;
  return { ...stripped, rules: stripped.rules.map(stripRemaining) };
}
function stripSecrets(body) {
  if (!isRecord9(body)) return body;
  const { managementKey: _managementKey, keys: _keys, ...rest } = body;
  return rest;
}
function stripRemaining(rule) {
  if (!isRecord9(rule)) return rule;
  const { remaining: _remaining, ...rest } = rule;
  return rest;
}
function formatError(error, c, status) {
  if (error instanceof AiRequestError) {
    return c.json(
      aiErrorBody(status, error.message, error.param ?? null, error.code ?? null),
      status
    );
  }
  const message = status === 404 && !c.req.path.startsWith("/_emulate") ? `Not Found. Supported AI data paths: ${SUPPORTED_DATA_PATHS}.` : error instanceof Error ? error.message : "Internal Server Error";
  return c.json(aiErrorBody(status, message), status);
}
function seedFromConfig(store, _baseUrl, config) {
  setAiSeed(store, parseConfig(config));
}
var aiPlugin = {
  name: "ai",
  rateLimit: false,
  abortOnClose: true,
  formatError,
  register(app, store, _webhooks, baseUrl, _tokenMap, options) {
    registerAiRoutes({ app, store, baseUrl, baseUrlDerived: options?.baseUrlDerived === true });
  },
  upgrade(upgrade, store, baseUrl) {
    registerAiSocket(upgrade, store, baseUrl);
  },
  seed(store) {
    setAiSeed(store, parseConfig(void 0));
  }
};
var index_default = aiPlugin;
export {
  AiConfigError,
  AiRequestError,
  aiPlugin,
  index_default as default,
  formatError,
  seedFromConfig
};
/*!
 * This HTTP compatibility layer builds on Hono's API and design.
 * https://github.com/honojs/hono
 * Copyright (c) 2021 - present, Yusuke Wada and Hono contributors
 * MIT license: see THIRD_PARTY_NOTICES.md in the repository and npm packages.
 */
//# sourceMappingURL=dist-JJHSKJU6.js.map