import {
  GraphQLError,
  GraphQLInterfaceType,
  GraphQLObjectType,
  GraphQLScalarType,
  GraphQLUnionType,
  SchemaMetaFieldDef,
  TypeInfo,
  TypeMetaFieldDef,
  buildSchema,
  execute,
  getNamedType,
  getNullableType,
  isInputObjectType,
  isInterfaceType,
  isListType,
  isNonNullType,
  isObjectType,
  kinds_exports,
  parse,
  typeFromAST,
  validate,
  visit,
  visitWithTypeInfo
} from "./chunk-ECR4XQS2.js";
import "./chunk-G3PMV62Z.js";

// ../@emulators/shopify/dist/index.js
import { deflateSync } from "zlib";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import { randomBytes, randomUUID } from "crypto";
var CLOCK_OFFSET_KEY = "shopify.clock_offset_ms";
function nowMs(store) {
  const offset = store.getData(CLOCK_OFFSET_KEY) ?? 0;
  return Date.now() + offset;
}
function nowIso(store) {
  return new Date(nowMs(store)).toISOString();
}
function isAtOrBeforeNow(store, iso) {
  if (!iso) return false;
  const ms = Date.parse(iso);
  const now = nowMs(store);
  return Number.isFinite(ms) && Number.isFinite(now) && ms <= now;
}
function compareTimestamps(a, b) {
  const left = Date.parse(a ?? "");
  const right = Date.parse(b ?? "");
  const leftValid = Number.isFinite(left);
  const rightValid = Number.isFinite(right);
  if (!leftValid && !rightValid) return 0;
  if (!leftValid) return 1;
  if (!rightValid) return -1;
  return left - right;
}
function timestampSortKey(iso) {
  const parsed = Date.parse(iso ?? "");
  return Number.isFinite(parsed) ? [0, parsed] : [1, 0];
}
function advanceClockMs(store, deltaMs) {
  const current = store.getData(CLOCK_OFFSET_KEY) ?? 0;
  const next = current + deltaMs;
  store.setData(CLOCK_OFFSET_KEY, next);
  return next;
}
function setClockOffsetMs(store, offsetMs) {
  store.setData(CLOCK_OFFSET_KEY, offsetMs);
}
var listeners = /* @__PURE__ */ new WeakMap();
function onDomainEvent(store, listener) {
  let set = listeners.get(store);
  if (!set) {
    set = /* @__PURE__ */ new Set();
    listeners.set(store, set);
  }
  set.add(listener);
  return () => {
    set?.delete(listener);
  };
}
function emitDomainEvent(store, event) {
  const set = listeners.get(store);
  if (!set || set.size === 0) return;
  const fullEvent = {
    ...event,
    occurredAt: (/* @__PURE__ */ new Date()).toISOString()
  };
  for (const listener of set) {
    listener(store, fullEvent);
  }
}
var CRC_TABLE = (() => {
  const table2 = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = (c & 1) !== 0 ? 3988292384 ^ c >>> 1 : c >>> 1;
    }
    table2[n] = c >>> 0;
  }
  return table2;
})();
function crc32(buf) {
  let c = 4294967295;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 255] ^ c >>> 8;
  }
  return (c ^ 4294967295) >>> 0;
}
function pngChunk(type, data) {
  const typeBytes = Buffer.from(type, "ascii");
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBytes, data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([len, typeBytes, data, crc]);
}
function colorForName(name) {
  let hash = 2166136261;
  for (let i = 0; i < name.length; i++) {
    hash ^= name.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const palette = [
    [24, 24, 27],
    [39, 39, 42],
    [51, 65, 85],
    [30, 58, 138],
    [22, 78, 99],
    [20, 83, 45],
    [88, 28, 135],
    [120, 53, 15]
  ];
  return palette[Math.abs(hash) % palette.length];
}
function generatePlaceholderPng(name, width = 64, height = 64) {
  const w = Math.min(Math.max(1, Math.floor(width)), 512);
  const h = Math.min(Math.max(1, Math.floor(height)), 512);
  const [r, g, b] = colorForName(name);
  const signature = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0);
  ihdr.writeUInt32BE(h, 4);
  ihdr[8] = 8;
  ihdr[9] = 2;
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;
  const stride = 1 + w * 3;
  const raw = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    const rowStart = y * stride;
    raw[rowStart] = 0;
    const shade = y < Math.floor(h / 2) ? 0 : 12;
    const rr = Math.min(255, r + shade);
    const gg = Math.min(255, g + shade);
    const bb = Math.min(255, b + shade);
    for (let x = 0; x < w; x++) {
      const px = rowStart + 1 + x * 3;
      raw[px] = rr;
      raw[px + 1] = gg;
      raw[px + 2] = bb;
    }
  }
  const compressed = deflateSync(raw, { level: 6 });
  return Buffer.concat([
    signature,
    pngChunk("IHDR", ihdr),
    pngChunk("IDAT", compressed),
    pngChunk("IEND", Buffer.alloc(0))
  ]);
}
function cdnRoutes({ app }) {
  app.get("/cdn/shop/files/:name", (c) => {
    const name = c.req.param("name");
    const rawW = Number.parseInt(c.req.query("width") ?? "64", 10);
    const rawH = Number.parseInt(c.req.query("height") ?? "64", 10);
    const width = Number.isFinite(rawW) && rawW > 0 ? Math.min(rawW, 512) : 64;
    const height = Number.isFinite(rawH) && rawH > 0 ? Math.min(rawH, 512) : 64;
    const png = generatePlaceholderPng(name, width, height);
    return new Response(new Uint8Array(png), {
      status: 200,
      headers: {
        "Content-Type": "image/png",
        "Cache-Control": "public, max-age=3600"
      }
    });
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
function isWebUrl(value) {
  try {
    const { protocol } = new URL(value);
    return protocol === "http:" || protocol === "https:";
  } catch {
    return false;
  }
}
var CHECKOUT_SYMBOLS = {
  USD: "$",
  CAD: "$",
  AUD: "$",
  MXN: "$",
  EUR: "\u20AC",
  GBP: "\xA3",
  JPY: "\xA5",
  KRW: "\u20A9"
};
function formatCheckoutMoney(minorUnits, currency, minorDigits, includeCode) {
  const code = currency.trim().toUpperCase();
  const digits = Number.isInteger(minorDigits) && minorDigits >= 0 && minorDigits <= 6 ? minorDigits : 2;
  const amount = (minorUnits / 10 ** digits).toFixed(digits);
  const symbol = CHECKOUT_SYMBOLS[code];
  const safeCode = escapeHtml(code);
  if (symbol) {
    return includeCode ? `${symbol}${amount} ${safeCode}` : `${symbol}${amount}`;
  }
  return `${amount} ${safeCode}`;
}
function renderCheckoutPage(opts, service) {
  const digits = opts.minorDigits ?? 2;
  const fmt = (minor, cur) => formatCheckoutMoney(minor, cur, digits, true);
  const fmtShort = (minor, cur = opts.currency) => formatCheckoutMoney(minor, cur, digits, false);
  const itemsHtml = opts.lineItems.length > 0 ? opts.lineItems.map((li) => {
    const initial = li.name.charAt(0).toUpperCase();
    const itemCurrency = li.currency || opts.currency;
    const unitNote = li.quantity > 1 ? `<div class="checkout-item-unit">${fmtShort(li.unitPrice, itemCurrency)} each</div>` : "";
    return `<div class="checkout-line-item">
  <div class="checkout-item-icon">${escapeHtml(initial)}</div>
  <div class="checkout-item-details">
    <div class="checkout-item-name">${escapeHtml(li.name)}</div>
    <div class="checkout-item-qty">Qty ${li.quantity}</div>
  </div>
  <div>
    <div class="checkout-item-price">${fmtShort(li.totalPrice, itemCurrency)}</div>
    ${unitNote}
  </div>
</div>`;
  }).join("") : '<p class="empty">No line items</p>';
  const totalsHtml = `<div class="checkout-totals">
  <div class="checkout-totals-row">
    <span>Subtotal</span><span>${fmtShort(opts.subtotal)}</span>
  </div>
  <div class="checkout-totals-row total">
    <span>Total due</span><span>${fmt(opts.total, opts.currency)}</span>
  </div>
</div>`;
  const cancelHtml = opts.cancelUrl && isWebUrl(opts.cancelUrl) ? `<div class="checkout-cancel"><a href="${escapeAttr(opts.cancelUrl)}">Cancel</a></div>` : "";
  const merchant = opts.merchantName ? escapeHtml(opts.merchantName) : "Checkout";
  const hiddenFieldsHtml = Object.entries(opts.hiddenFields ?? {}).map(([name, value]) => `
      <input type="hidden" name="${escapeAttr(name)}" value="${escapeAttr(value)}"/>`).join("");
  return `${head("Checkout")}
<body>
${emuBar(service)}
<div class="checkout-layout">
  <div class="checkout-summary">
    <div class="checkout-merchant">
      <span class="checkout-merchant-name">${merchant}</span>
      <span class="checkout-test-badge">Test Mode</span>
    </div>
    <div class="checkout-total">${fmtShort(opts.total)}</div>
    ${itemsHtml}
    ${totalsHtml}
  </div>
  <div class="checkout-form-side">
    <form method="post" action="/checkout/${escapeAttr(opts.sessionId)}/complete">${hiddenFieldsHtml}
      <div class="checkout-form-section">
        <label class="checkout-form-label">Email</label>
        <input type="email" name="email" class="checkout-input" placeholder="you@example.com"/>
      </div>
      <div class="checkout-form-section">
        <label class="checkout-form-label">Card information</label>
        <div class="checkout-card-box">
          <input type="text" class="checkout-input" placeholder="1234 1234 1234 1234" disabled/>
          <div class="checkout-card-row">
            <input type="text" class="checkout-input" placeholder="MM / YY" disabled/>
            <input type="text" class="checkout-input" placeholder="CVC" disabled/>
          </div>
        </div>
        <div class="checkout-sim-note">Card fields are simulated. Payment will be auto-approved.</div>
      </div>
      <button type="submit" class="checkout-pay-btn">Pay ${fmtShort(opts.total)}</button>
    </form>
    ${cancelHtml}
  </div>
</div>
${POWERED_BY}
</body></html>`;
}
function getShopifyStore(store) {
  return {
    shops: store.collection("shopify.shops", ["myshopify_domain"]),
    markets: store.collection("shopify.markets", ["handle"]),
    locations: store.collection("shopify.locations", ["name"]),
    products: store.collection("shopify.products", ["handle", "status"]),
    productOptions: store.collection("shopify.product_options", ["product_id"]),
    productOptionValues: store.collection("shopify.product_option_values", [
      "option_id",
      "product_id"
    ]),
    variants: store.collection("shopify.variants", ["product_id", "sku"]),
    inventoryItems: store.collection("shopify.inventory_items", ["variant_id"]),
    inventoryLevels: store.collection("shopify.inventory_levels", [
      "inventory_item_id",
      "location_id"
    ]),
    media: store.collection("shopify.media", ["product_id"]),
    collections: store.collection("shopify.collections", ["handle"]),
    collectionProducts: store.collection("shopify.collection_products", [
      "collection_id",
      "product_id"
    ]),
    publications: store.collection("shopify.publications", ["name"]),
    resourcePublications: store.collection("shopify.resource_publications", [
      "resource_gid",
      "publication_id"
    ]),
    metafieldDefinitions: store.collection("shopify.metafield_definitions", [
      "owner_type",
      "namespace_key"
    ]),
    metafields: store.collection("shopify.metafields", ["owner_gid", "namespace_key"]),
    metaobjectDefinitions: store.collection("shopify.metaobject_definitions", ["type"]),
    metaobjects: store.collection("shopify.metaobjects", ["type", "handle"]),
    pages: store.collection("shopify.pages", ["handle"]),
    blogs: store.collection("shopify.blogs", ["handle"]),
    articles: store.collection("shopify.articles", ["blog_id", "handle"]),
    menus: store.collection("shopify.menus", ["handle"]),
    discounts: store.collection("shopify.discounts", ["code"]),
    carts: store.collection("shopify.carts", ["token"]),
    accessTokens: store.collection("shopify.access_tokens", ["token", "app_id"])
  };
}
var SETTINGS_KEY = "shopify.settings";
var LEDGER_KEY = "shopify.coverage_ledger";
var DEFAULT_SETTINGS = {
  strictTokens: false,
  strictScopes: false,
  strictCoverage: false,
  imageBaseUrl: null
};
function getRuntimeSettings(store) {
  return store.getData(SETTINGS_KEY) ?? { ...DEFAULT_SETTINGS };
}
function setRuntimeSettings(store, partial) {
  const next = {
    ...getRuntimeSettings(store),
    ...partial
  };
  store.setData(SETTINGS_KEY, next);
  return next;
}
function recordCoverageHit(store, coordinate, kind) {
  const existing = store.getData(LEDGER_KEY) ?? {};
  const prev = existing[coordinate];
  const next = {
    ...existing,
    [coordinate]: {
      coordinate,
      kind,
      count: (prev?.count ?? 0) + 1,
      last_seen_at: (/* @__PURE__ */ new Date()).toISOString()
    }
  };
  store.setData(LEDGER_KEY, next);
}
function getCoverageLedger(store) {
  const ledger = store.getData(LEDGER_KEY) ?? {};
  return Object.values(ledger).sort((a, b) => a.coordinate.localeCompare(b.coordinate));
}
function deepFreeze(value) {
  if (value === null || typeof value !== "object") return value;
  if (Object.isFrozen(value)) return value;
  Object.freeze(value);
  for (const prop of Object.values(value)) {
    deepFreeze(prop);
  }
  return value;
}
function insertRow(collection, data) {
  const cloned = structuredClone(data);
  return deepFreeze(collection.insert(cloned));
}
function updateRow(collection, id, patch) {
  const cloned = structuredClone(patch);
  const updated = collection.update(id, cloned);
  if (!updated) return void 0;
  return deepFreeze(updated);
}
var GID_PREFIX = "gid://shopify/";
function formatGid(type, id, params) {
  const base = `${GID_PREFIX}${type}/${id}`;
  if (!params || Object.keys(params).length === 0) return base;
  const query = new URLSearchParams(params).toString();
  return `${base}?${query}`;
}
function formatCartGid(token, key) {
  return formatGid("Cart", token, { key });
}
function formatCartLineGid(lineUuid, cartToken) {
  return formatGid("CartLine", lineUuid, { cart: cartToken });
}
function parseGid(gid) {
  if (typeof gid !== "string" || !gid.startsWith(GID_PREFIX)) return null;
  const rest = gid.slice(GID_PREFIX.length);
  const [pathPart, queryPart] = rest.split("?", 2);
  if (!pathPart) return null;
  const segments = pathPart.split("/");
  if (segments.length !== 2) return null;
  const [type, id] = segments;
  if (!type || !id || !/^[A-Za-z][A-Za-z0-9_]*$/.test(type)) return null;
  const params = {};
  if (queryPart) {
    const search = new URLSearchParams(queryPart);
    for (const [k, v] of search.entries()) {
      params[k] = v;
    }
  }
  const numericId = /^\d+$/.test(id) ? Number(id) : null;
  return {
    type,
    id,
    numericId: numericId !== null && Number.isSafeInteger(numericId) ? numericId : null,
    params
  };
}
function parseCartId(cartId) {
  const parsed = parseGid(cartId);
  if (!parsed || parsed.type !== "Cart") return null;
  return {
    token: parsed.id,
    key: parsed.params.key ?? null
  };
}
function parseCartLineId(lineId) {
  const parsed = parseGid(lineId);
  if (!parsed || parsed.type !== "CartLine") return null;
  return {
    lineUuid: parsed.id,
    cartToken: parsed.params.cart ?? null
  };
}
var ZERO_DECIMAL_CURRENCIES = /* @__PURE__ */ new Set([
  "BIF",
  "CLP",
  "DJF",
  "GNF",
  "JPY",
  "KMF",
  "KRW",
  "MGA",
  "PYG",
  "RWF",
  "UGX",
  "VND",
  "VUV",
  "XAF",
  "XOF",
  "XPF"
]);
var THREE_DECIMAL_CURRENCIES = /* @__PURE__ */ new Set(["BHD", "IQD", "JOD", "KWD", "LYD", "OMR", "TND"]);
function currencyMinorDigits(currencyCode) {
  const upper = currencyCode.toUpperCase();
  if (ZERO_DECIMAL_CURRENCIES.has(upper)) return 0;
  if (THREE_DECIMAL_CURRENCIES.has(upper)) return 3;
  return 2;
}
function parseDecimalToMinorUnits(value, currencyCode) {
  const digits = currencyMinorDigits(currencyCode);
  const raw = typeof value === "number" ? value.toFixed(digits) : value.trim();
  if (!/^-?\d+(?:\.\d+)?$/.test(raw)) {
    throw new Error(`Invalid decimal money amount: '${value}'`);
  }
  const negative = raw.startsWith("-");
  const unsigned = negative ? raw.slice(1) : raw;
  const [wholePart, fracPart = ""] = unsigned.split(".");
  const padded = (fracPart + "0".repeat(digits)).slice(0, digits);
  const scale = 10 ** digits;
  const minor = Number(wholePart) * scale + (digits > 0 ? Number(padded) : 0);
  return negative ? -minor : minor;
}
function formatStorefrontAmount(minorUnits, currencyCode) {
  if (!Number.isInteger(minorUnits)) {
    throw new Error(`Money minor units must be an integer, received ${minorUnits}`);
  }
  const digits = currencyMinorDigits(currencyCode);
  const negative = minorUnits < 0;
  const abs = Math.abs(minorUnits);
  if (digits === 0) {
    return `${negative ? "-" : ""}${abs}.0`;
  }
  const scale = 10 ** digits;
  const whole = Math.floor(abs / scale);
  const frac = String(abs % scale).padStart(digits, "0");
  const trimmedFrac = frac.replace(/0+$/, "") || "0";
  return `${negative ? "-" : ""}${whole}.${trimmedFrac}`;
}
function moneyV2(minorUnits, currencyCode) {
  const code = currencyCode.toUpperCase();
  return {
    amount: formatStorefrontAmount(minorUnits, code),
    currencyCode: code
  };
}
var CURRENCY_META = {
  USD: { isoCode: "USD", name: "US Dollar", symbol: "$" },
  EUR: { isoCode: "EUR", name: "Euro", symbol: "\u20AC" },
  GBP: { isoCode: "GBP", name: "British Pound", symbol: "\xA3" },
  CAD: { isoCode: "CAD", name: "Canadian Dollar", symbol: "$" },
  AUD: { isoCode: "AUD", name: "Australian Dollar", symbol: "$" },
  JPY: { isoCode: "JPY", name: "Japanese Yen", symbol: "\xA5" },
  MXN: { isoCode: "MXN", name: "Mexican Peso", symbol: "$" },
  PEN: { isoCode: "PEN", name: "Peruvian Sol", symbol: "S/" }
};
var COUNTRY_META = {
  US: { isoCode: "US", name: "United States", unitSystem: "IMPERIAL_SYSTEM" },
  CA: { isoCode: "CA", name: "Canada", unitSystem: "METRIC_SYSTEM" },
  GB: { isoCode: "GB", name: "United Kingdom", unitSystem: "METRIC_SYSTEM" },
  DE: { isoCode: "DE", name: "Germany", unitSystem: "METRIC_SYSTEM" },
  FR: { isoCode: "FR", name: "France", unitSystem: "METRIC_SYSTEM" },
  ES: { isoCode: "ES", name: "Spain", unitSystem: "METRIC_SYSTEM" },
  IT: { isoCode: "IT", name: "Italy", unitSystem: "METRIC_SYSTEM" },
  NL: { isoCode: "NL", name: "Netherlands", unitSystem: "METRIC_SYSTEM" },
  AU: { isoCode: "AU", name: "Australia", unitSystem: "METRIC_SYSTEM" },
  JP: { isoCode: "JP", name: "Japan", unitSystem: "METRIC_SYSTEM" },
  MX: { isoCode: "MX", name: "Mexico", unitSystem: "METRIC_SYSTEM" },
  PE: { isoCode: "PE", name: "Peru", unitSystem: "METRIC_SYSTEM" }
};
var LANGUAGE_META = {
  EN: { isoCode: "EN", name: "English", endonymName: "English" },
  ES: { isoCode: "ES", name: "Spanish", endonymName: "Espa\xF1ol" },
  FR: { isoCode: "FR", name: "French", endonymName: "Fran\xE7ais" },
  DE: { isoCode: "DE", name: "German", endonymName: "Deutsch" },
  IT: { isoCode: "IT", name: "Italian", endonymName: "Italiano" },
  NL: { isoCode: "NL", name: "Dutch", endonymName: "Nederlands" },
  JA: { isoCode: "JA", name: "Japanese", endonymName: "\u65E5\u672C\u8A9E" },
  PT: { isoCode: "PT", name: "Portuguese", endonymName: "Portugu\xEAs" }
};
function getCurrencyMeta(code) {
  const upper = code.toUpperCase();
  return CURRENCY_META[upper] ?? { isoCode: upper, name: upper, symbol: upper };
}
function getCountryMeta(code) {
  const upper = code.toUpperCase();
  return COUNTRY_META[upper] ?? { isoCode: upper, name: upper, unitSystem: "METRIC_SYSTEM" };
}
function getLanguageMeta(code) {
  const upper = code.toUpperCase();
  return LANGUAGE_META[upper] ?? { isoCode: upper, name: upper, endonymName: upper };
}
function getShop(store) {
  const ss = getShopifyStore(store);
  const existing = ss.shops.all()[0];
  if (existing) return existing;
  return insertRow(ss.shops, {
    myshopify_domain: "emulate-shop.myshopify.com",
    name: "Emulate Shop",
    description: "Local Shopify Storefront emulator",
    currency: "USD",
    exchange_rates: {},
    money_format: "${{amount}}",
    primary_locale: "EN",
    ships_to_countries: ["US"],
    brand_slogan: "Built for local testing",
    brand_short_description: "Emulated Shopify storefront for local dev and CI.",
    policies: {}
  });
}
function getPrimaryMarket(store) {
  const ss = getShopifyStore(store);
  const markets = ss.markets.all();
  const primary = markets.find((m) => m.primary) ?? markets[0];
  if (primary) return primary;
  const shop = getShop(store);
  return insertRow(ss.markets, {
    handle: "us",
    name: "United States",
    countries: ["US"],
    currency: shop.currency,
    languages: [shop.primary_locale],
    primary: true
  });
}
function resolveLocaleContext(store, requested) {
  const ss = getShopifyStore(store);
  const shop = getShop(store);
  const primary = getPrimaryMarket(store);
  const markets = ss.markets.all();
  const reqCountry = requested?.country?.toUpperCase();
  const matchedMarket = reqCountry ? markets.find((m) => m.countries.includes(reqCountry)) : void 0;
  const market = matchedMarket ?? primary;
  const country = matchedMarket && reqCountry ? reqCountry : market.countries[0] ?? "US";
  const reqLang = requested?.language?.toUpperCase();
  const language = reqLang && market.languages.includes(reqLang) ? reqLang : market.languages[0] ?? shop.primary_locale;
  return {
    country,
    language,
    market,
    currency: market.currency
  };
}
var DECIMAL_PATTERN = /^(\d+)(?:\.(\d*))?(?:e([+-]?\d+))?$/;
function decimalFraction(value) {
  const match = DECIMAL_PATTERN.exec(String(value).toLowerCase());
  if (!match) return null;
  const [, whole, fractionDigits = "", exponentText] = match;
  const digits = `${whole}${fractionDigits}`;
  const exponent = (exponentText ? Number(exponentText) : 0) - fractionDigits.length;
  const numerator = BigInt(digits);
  if (numerator === 0n) return null;
  return exponent >= 0 ? { numerator: numerator * 10n ** BigInt(exponent), denominator: 1n } : { numerator, denominator: 10n ** BigInt(-exponent) };
}
function convertShopMinorUnits(amountMinor, targetCurrency, shopCurrency, rates) {
  const target = targetCurrency.toUpperCase();
  const base = shopCurrency.toUpperCase();
  if (target === base) return amountMinor;
  const rate = rates?.[target];
  if (typeof rate !== "number" || !Number.isFinite(rate) || rate <= 0) return null;
  const fraction = decimalFraction(rate);
  if (!fraction) return null;
  let numerator = BigInt(amountMinor) * fraction.numerator;
  let denominator = fraction.denominator;
  const digitDelta = currencyMinorDigits(target) - currencyMinorDigits(base);
  if (digitDelta >= 0) numerator *= 10n ** BigInt(digitDelta);
  else denominator *= 10n ** BigInt(-digitDelta);
  const negative = numerator < 0n;
  const magnitude = negative ? -numerator : numerator;
  const rounded = (magnitude * 2n + denominator) / (denominator * 2n);
  return Number(negative ? -rounded : rounded);
}
function resolveVariantPricingSet(variants, locale, shopCurrency) {
  const useMarketOverrides = !locale.market.primary && variants.length > 0 && variants.every((v) => Object.prototype.hasOwnProperty.call(v.price_overrides, locale.market.handle));
  const currency = useMarketOverrides ? locale.market.currency : shopCurrency;
  const prices = /* @__PURE__ */ new Map();
  for (const variant of variants) {
    if (useMarketOverrides) {
      const override = variant.price_overrides[locale.market.handle];
      prices.set(variant.id, {
        priceMinor: override.price_minor,
        compareAtMinor: override.compare_at_minor,
        currency
      });
    } else {
      prices.set(variant.id, {
        priceMinor: variant.price_minor,
        compareAtMinor: variant.compare_at_minor,
        currency
      });
    }
  }
  return { currency, prices };
}
function encodeVariantCombinations(tuples) {
  if (tuples.length === 0) return null;
  const uniqueMap = /* @__PURE__ */ new Map();
  for (const t of tuples) {
    if (t.length === 0) continue;
    uniqueMap.set(t.join(":"), t);
  }
  const sorted = Array.from(uniqueMap.values()).sort((a, b) => {
    const len = Math.min(a.length, b.length);
    for (let i = 0; i < len; i++) {
      if (a[i] !== b[i]) return a[i] - b[i];
    }
    return a.length - b.length;
  });
  if (sorted.length === 0) return null;
  const depth = sorted[0].length;
  function encodeRangeList(nums) {
    const unique = Array.from(new Set(nums)).sort((a, b) => a - b);
    const parts = [];
    let i = 0;
    while (i < unique.length) {
      const start = unique[i];
      let end = start;
      while (i + 1 < unique.length && unique[i + 1] === end + 1) {
        i++;
        end = unique[i];
      }
      if (end > start) {
        parts.push(`${start}-${end}`);
      } else {
        parts.push(String(start));
      }
      i++;
    }
    return parts.join(" ");
  }
  function encodeLevel(group, level) {
    if (level === depth - 1) {
      return encodeRangeList(group.map((t) => t[level]));
    }
    const buckets = /* @__PURE__ */ new Map();
    for (const tuple of group) {
      const key = tuple[level];
      let arr = buckets.get(key);
      if (!arr) {
        arr = [];
        buckets.set(key, arr);
      }
      arr.push(tuple);
    }
    const keys = Array.from(buckets.keys()).sort((a, b) => a - b);
    let out = "";
    for (const key of keys) {
      const child = encodeLevel(buckets.get(key), level + 1);
      out += `${key}:${child},`;
    }
    return out;
  }
  return `v1_${encodeLevel(sorted, 0)}`;
}
function comparePositionTuples(a, b) {
  const length = Math.min(a.length, b.length);
  for (let i = 0; i < length; i++) {
    if (a[i] !== b[i]) return a[i] - b[i];
  }
  return a.length - b.length;
}
function buildVariantMatrix(rawOptions, rawOptionValues, rawVariants, isVariantAvailable) {
  const options = [...rawOptions].sort((a, b) => a.position - b.position || a.id - b.id);
  const variants = [...rawVariants].sort((a, b) => a.position - b.position || a.id - b.id);
  const optionValuesByOptionId = /* @__PURE__ */ new Map();
  const valueById = /* @__PURE__ */ new Map();
  const valueIndexById = /* @__PURE__ */ new Map();
  for (const opt of options) {
    const vals = rawOptionValues.filter((v) => v.option_id === opt.id).sort((a, b) => a.position - b.position || a.id - b.id);
    optionValuesByOptionId.set(opt.id, vals);
    vals.forEach((v, idx) => {
      valueById.set(v.id, v);
      valueIndexById.set(v.id, idx);
    });
  }
  function tupleForVariant(variant) {
    if (options.length === 0) return null;
    if (variant.option_value_ids.length !== options.length) return null;
    const tuple = [];
    for (let i = 0; i < options.length; i++) {
      const idx = valueIndexById.get(variant.option_value_ids[i]);
      if (idx === void 0) return null;
      tuple.push(idx);
    }
    return tuple;
  }
  const existenceTuples = [];
  const availabilityTuples = [];
  for (const variant of variants) {
    const tuple = tupleForVariant(variant);
    if (!tuple) continue;
    existenceTuples.push(tuple);
    if (isVariantAvailable(variant)) {
      availabilityTuples.push(tuple);
    }
  }
  const encodedVariantExistence = encodeVariantCombinations(existenceTuples);
  const encodedVariantAvailability = encodeVariantCombinations(availabilityTuples);
  function selectedOptionsForVariant(variant) {
    const result = [];
    for (let i = 0; i < options.length; i++) {
      const opt = options[i];
      const val = valueById.get(variant.option_value_ids[i]);
      if (val) {
        result.push({ name: opt.name, value: val.name });
      }
    }
    return result;
  }
  function firstSelectableVariantForValue(optionValueId) {
    let best = null;
    let bestTuple = null;
    for (const variant of variants) {
      if (!variant.option_value_ids.includes(optionValueId)) continue;
      const tuple = tupleForVariant(variant);
      if (!tuple) {
        best ??= variant;
        continue;
      }
      if (!bestTuple || comparePositionTuples(tuple, bestTuple) < 0) {
        best = variant;
        bestTuple = tuple;
      }
    }
    return best;
  }
  function normalizeSelection(selectedOptions, opts = {}) {
    const caseInsensitive = Boolean(opts.caseInsensitiveMatch);
    const ignoreUnknown = opts.ignoreUnknownOptions ?? false;
    const optionByName = /* @__PURE__ */ new Map();
    for (const opt of options) {
      optionByName.set(caseInsensitive ? opt.name.toLowerCase() : opt.name, opt);
    }
    const map = /* @__PURE__ */ new Map();
    let unknown = false;
    for (const sel of selectedOptions) {
      const key = caseInsensitive ? sel.name.toLowerCase() : sel.name;
      const opt = optionByName.get(key);
      if (!opt) {
        if (!ignoreUnknown) unknown = true;
        continue;
      }
      map.set(opt.id, caseInsensitive ? sel.value.toLowerCase() : sel.value);
    }
    return { map, unknown };
  }
  function matchesSelection(variant, selectionMap, caseInsensitive) {
    for (let i = 0; i < options.length; i++) {
      const opt = options[i];
      const wanted = selectionMap.get(opt.id);
      if (wanted === void 0) continue;
      const val = valueById.get(variant.option_value_ids[i]);
      if (!val) return false;
      const actual = caseInsensitive ? val.name.toLowerCase() : val.name;
      if (actual !== wanted) return false;
    }
    return true;
  }
  function variantBySelectedOptions(selectedOptions, opts = {}) {
    const caseInsensitive = Boolean(opts.caseInsensitiveMatch);
    const { map, unknown } = normalizeSelection(selectedOptions, {
      ignoreUnknownOptions: opts.ignoreUnknownOptions ?? false,
      caseInsensitiveMatch: caseInsensitive
    });
    if (unknown || map.size !== options.length) return null;
    return variants.find((v) => matchesSelection(v, map, caseInsensitive)) ?? null;
  }
  function selectedOrFirstAvailableVariant(selectedOptions, opts = {}) {
    if (variants.length === 0) return null;
    const caseInsensitive = Boolean(opts.caseInsensitiveMatch);
    const ignoreUnknown = opts.ignoreUnknownOptions ?? true;
    if (selectedOptions && selectedOptions.length > 0) {
      const { map, unknown } = normalizeSelection(selectedOptions, {
        ignoreUnknownOptions: ignoreUnknown,
        caseInsensitiveMatch: caseInsensitive
      });
      if (!unknown && map.size > 0) {
        const exactMatches = variants.filter((v) => matchesSelection(v, map, caseInsensitive));
        if (exactMatches.length > 0) {
          return exactMatches.find(isVariantAvailable) ?? exactMatches[0] ?? null;
        }
      }
    }
    return variants.find(isVariantAvailable) ?? variants[0] ?? null;
  }
  function adjacentVariants(selectedOptions, opts = {}) {
    const current = selectedOrFirstAvailableVariant(selectedOptions, opts);
    if (!current) return [];
    const currentTuple = tupleForVariant(current);
    if (!currentTuple) return [];
    const reference = [...currentTuple];
    const compared = [];
    if (selectedOptions && selectedOptions.length > 0) {
      const caseInsensitive = Boolean(opts.caseInsensitiveMatch);
      const { map } = normalizeSelection(selectedOptions, {
        ignoreUnknownOptions: true,
        caseInsensitiveMatch: caseInsensitive
      });
      for (let optIdx = 0; optIdx < options.length; optIdx++) {
        const option = options[optIdx];
        const wanted = map.get(option.id);
        if (wanted === void 0) continue;
        const value = (optionValuesByOptionId.get(option.id) ?? []).find(
          (candidate) => (caseInsensitive ? candidate.name.toLowerCase() : candidate.name) === wanted
        );
        const index = value ? valueIndexById.get(value.id) : void 0;
        if (index === void 0) continue;
        reference[optIdx] = index;
        compared.push(optIdx);
      }
    }
    if (compared.length === 0) {
      for (let optIdx = 0; optIdx < options.length; optIdx++) compared.push(optIdx);
    }
    const adjacent = [];
    for (const variant of variants) {
      const tuple = tupleForVariant(variant);
      if (!tuple) continue;
      let differences = 0;
      for (const optIdx of compared) {
        if (tuple[optIdx] !== reference[optIdx]) {
          differences += 1;
          if (differences > 1) break;
        }
      }
      if (differences === 1) adjacent.push(variant);
    }
    return adjacent.sort((a, b) => a.id - b.id);
  }
  return {
    options,
    variants,
    optionValuesByOptionId,
    selectedOptionsForVariant,
    encodedVariantExistence,
    encodedVariantAvailability,
    firstSelectableVariantForValue,
    variantBySelectedOptions,
    selectedOrFirstAvailableVariant,
    adjacentVariants
  };
}
function slugifyHandle(input) {
  const base = input.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  return base || "item";
}
function uniqueHandle(desired, existingHandles) {
  const base = slugifyHandle(desired);
  if (!existingHandles.has(base)) return base;
  let counter = 1;
  while (existingHandles.has(`${base}-${counter}`)) {
    counter++;
  }
  return `${base}-${counter}`;
}
function ensureDefaultLocation(store) {
  const ss = getShopifyStore(store);
  const existing = ss.locations.all()[0];
  if (existing) return existing;
  return insertRow(ss.locations, {
    name: "Default Warehouse",
    active: true,
    country_code: "US",
    city: "San Francisco"
  });
}
function ensureStorefrontPublication(store) {
  const ss = getShopifyStore(store);
  const existing = ss.publications.all().find((p) => p.is_storefront_channel);
  if (existing) return existing;
  return insertRow(ss.publications, {
    name: "Online Store",
    is_storefront_channel: true
  });
}
function publishResourceToStorefront(store, resourceGid, publishedAt) {
  const ss = getShopifyStore(store);
  const pub = ensureStorefrontPublication(store);
  const existing = ss.resourcePublications.findBy("resource_gid", resourceGid).find((rp) => rp.publication_id === pub.id);
  const ts = publishedAt ?? nowIso(store);
  if (existing) {
    updateRow(ss.resourcePublications, existing.id, { published_at: ts });
    return;
  }
  insertRow(ss.resourcePublications, {
    resource_gid: resourceGid,
    publication_id: pub.id,
    published_at: ts
  });
}
function isResourcePublishedOnStorefront(store, resourceGid) {
  const ss = getShopifyStore(store);
  const storefrontPubIds = new Set(
    ss.publications.all().filter((p) => p.is_storefront_channel).map((p) => p.id)
  );
  if (storefrontPubIds.size === 0) return false;
  return ss.resourcePublications.findBy("resource_gid", resourceGid).some((rp) => storefrontPubIds.has(rp.publication_id) && isAtOrBeforeNow(store, rp.published_at));
}
function isProductVisibleOnStorefront(store, product) {
  if (product.status !== "ACTIVE") return false;
  if (!isAtOrBeforeNow(store, product.published_at)) return false;
  return isResourcePublishedOnStorefront(store, formatGid("Product", product.id));
}
function isCollectionVisibleOnStorefront(store, collection) {
  if (!isAtOrBeforeNow(store, collection.published_at)) return false;
  return isResourcePublishedOnStorefront(store, formatGid("Collection", collection.id));
}
function getVisibleStorefrontProducts(store) {
  const ss = getShopifyStore(store);
  return ss.products.all().filter((p) => isProductVisibleOnStorefront(store, p));
}
function getVisibleStorefrontCollections(store) {
  const ss = getShopifyStore(store);
  return ss.collections.all().filter((c) => isCollectionVisibleOnStorefront(store, c));
}
function getVariantQuantityAvailable(store, variant) {
  const ss = getShopifyStore(store);
  const levels = ss.inventoryLevels.findBy("inventory_item_id", variant.inventory_item_id);
  return levels.reduce((sum, lvl) => sum + lvl.available, 0);
}
function isVariantTracked(store, variant) {
  const ss = getShopifyStore(store);
  const item = ss.inventoryItems.get(variant.inventory_item_id);
  return item?.tracked ?? true;
}
function isVariantAvailableForSale(store, variant) {
  if (variant.inventory_policy === "CONTINUE") return true;
  if (!isVariantTracked(store, variant)) return true;
  return getVariantQuantityAvailable(store, variant) > 0;
}
function getProductVariants(store, productId) {
  const ss = getShopifyStore(store);
  return ss.variants.findBy("product_id", productId).sort((a, b) => a.position - b.position || a.id - b.id);
}
function getProductMedia(store, productId) {
  const ss = getShopifyStore(store);
  return ss.media.findBy("product_id", productId).sort((a, b) => a.position - b.position || a.id - b.id);
}
function isProductAvailableForSale(store, productId) {
  return getProductVariants(store, productId).some((v) => isVariantAvailableForSale(store, v));
}
function getProductTotalInventory(store, productId) {
  const variants = getProductVariants(store, productId);
  const tracked = variants.filter((v) => isVariantTracked(store, v));
  if (tracked.length === 0) return null;
  return tracked.reduce((sum, v) => sum + getVariantQuantityAvailable(store, v), 0);
}
function getProductMatrix(store, productId) {
  const ss = getShopifyStore(store);
  const options = ss.productOptions.findBy("product_id", productId);
  const values = ss.productOptionValues.findBy("product_id", productId);
  const variants = getProductVariants(store, productId);
  return buildVariantMatrix(options, values, variants, (v) => isVariantAvailableForSale(store, v));
}
function getProductPriceRange(store, productId, locale) {
  const shop = getShop(store);
  const variants = getProductVariants(store, productId);
  if (variants.length === 0) {
    return { minMinor: 0, maxMinor: 0, currency: shop.currency };
  }
  const { currency, prices } = resolveVariantPricingSet(variants, locale, shop.currency);
  const values = variants.map((v) => prices.get(v.id).priceMinor);
  return { minMinor: Math.min(...values), maxMinor: Math.max(...values), currency };
}
function getProductCompareAtPriceRange(store, productId, locale) {
  const shop = getShop(store);
  const variants = getProductVariants(store, productId);
  const { currency, prices } = resolveVariantPricingSet(variants, locale, shop.currency);
  const comparePrices = variants.map((v) => prices.get(v.id).compareAtMinor).filter((v) => v !== null);
  if (comparePrices.length === 0) {
    return { minMinor: 0, maxMinor: 0, currency };
  }
  return { minMinor: Math.min(...comparePrices), maxMinor: Math.max(...comparePrices), currency };
}
function decrementVariantInventory(store, variantId, quantity) {
  if (quantity <= 0) return;
  const ss = getShopifyStore(store);
  const variant = ss.variants.get(variantId);
  if (!variant || !isVariantTracked(store, variant)) return;
  const levels = ss.inventoryLevels.findBy("inventory_item_id", variant.inventory_item_id).sort((a, b) => a.id - b.id);
  let remaining = quantity;
  for (const level of levels) {
    if (remaining <= 0) break;
    const take = Math.min(Math.max(0, level.available), remaining);
    if (take > 0) {
      updateRow(ss.inventoryLevels, level.id, {
        available: level.available - take,
        on_hand: Math.max(0, level.on_hand - take)
      });
      remaining -= take;
    }
  }
}
function createProduct(store, input) {
  const ss = getShopifyStore(store);
  const shop = getShop(store);
  const location = ensureDefaultLocation(store);
  const timestamp = nowIso(store);
  const rawOptions = input.options ?? [];
  if (rawOptions.length > 3) {
    throw new Error(`Product '${input.title}' has ${rawOptions.length} options; Shopify allows at most 3.`);
  }
  const existingHandles = new Set(ss.products.all().map((p) => p.handle));
  const handle = uniqueHandle(input.handle ?? input.title, existingHandles);
  const status = input.status ?? "ACTIVE";
  const shouldPublish = input.published ?? status === "ACTIVE";
  const publishedAt = shouldPublish ? input.published_at ?? input.created_at ?? timestamp : null;
  const description = input.description ?? "";
  const descriptionHtml = input.description_html ?? (description ? `<p>${description}</p>` : "");
  const product = insertRow(ss.products, {
    handle,
    status,
    title: input.title,
    description,
    description_html: descriptionHtml,
    vendor: input.vendor ?? shop.name,
    product_type: input.product_type ?? "",
    tags: input.tags ?? [],
    seo_title: input.seo_title ?? null,
    seo_description: input.seo_description ?? null,
    category: input.category ?? null,
    template_suffix: input.template_suffix ?? null,
    published_at: publishedAt,
    created_at_override: input.created_at ?? timestamp,
    updated_at_override: input.updated_at ?? input.created_at ?? timestamp,
    is_gift_card: input.is_gift_card ?? false,
    requires_selling_plan: input.requires_selling_plan ?? false,
    featured_media_id: null
  });
  const mediaInputs = [...input.images ?? [], ...input.media ?? []];
  const createdMedia = [];
  const mediaByUrl = /* @__PURE__ */ new Map();
  mediaInputs.forEach((m, idx) => {
    const row = insertRow(ss.media, {
      product_id: product.id,
      kind: m.kind ?? "IMAGE",
      url: m.url,
      alt: m.alt ?? input.title,
      width: m.width ?? 1200,
      height: m.height ?? 1200,
      position: idx + 1,
      preview_url: m.preview_url ?? m.url,
      sources: m.sources ?? []
    });
    createdMedia.push(row);
    mediaByUrl.set(row.url, row);
  });
  if (createdMedia[0]) {
    updateRow(ss.products, product.id, { featured_media_id: createdMedia[0].id });
  }
  const normalizedOptions = rawOptions.length > 0 ? rawOptions : [{ name: "Title", values: ["Default Title"] }];
  const createdOptions = [];
  const valuesByOption = /* @__PURE__ */ new Map();
  normalizedOptions.forEach((opt, optIdx) => {
    const optRow = insertRow(ss.productOptions, {
      product_id: product.id,
      name: opt.name,
      position: optIdx + 1
    });
    createdOptions.push(optRow);
    const valRows = [];
    opt.values.forEach((v, valIdx) => {
      const valName = typeof v === "string" ? v : v.name;
      let swatchImageId = null;
      if (typeof v !== "string" && v.swatch_image_url) {
        const existingMedia = mediaByUrl.get(v.swatch_image_url);
        if (existingMedia) {
          swatchImageId = existingMedia.id;
        } else {
          const swatchMedia = insertRow(ss.media, {
            product_id: null,
            kind: "IMAGE",
            url: v.swatch_image_url,
            alt: valName,
            width: 128,
            height: 128,
            position: 0,
            preview_url: v.swatch_image_url,
            sources: []
          });
          swatchImageId = swatchMedia.id;
        }
      }
      const valRow = insertRow(ss.productOptionValues, {
        option_id: optRow.id,
        product_id: product.id,
        name: valName,
        position: valIdx + 1,
        swatch: typeof v !== "string" && (v.swatch_color || swatchImageId) ? { color: v.swatch_color ?? null, image_media_id: swatchImageId } : null
      });
      valRows.push(valRow);
    });
    valuesByOption.set(optRow.id, valRows);
  });
  let variantInputs;
  if (input.variants && input.variants.length > 0) {
    variantInputs = input.variants;
  } else {
    const valueLists = createdOptions.map((o) => valuesByOption.get(o.id) ?? []);
    const combos = cartesian(valueLists);
    variantInputs = combos.map((combo) => ({
      option_values: combo.map((v) => v.name),
      price: input.price ?? "19.99",
      compare_at_price: input.compare_at_price ?? null,
      inventory_quantity: input.inventory_quantity ?? 10
    }));
  }
  const seenTuples = /* @__PURE__ */ new Set();
  variantInputs.forEach((vInput, vIdx) => {
    const optionValueIds = [];
    const optionLabels = [];
    for (let i = 0; i < createdOptions.length; i++) {
      const opt = createdOptions[i];
      const vals = valuesByOption.get(opt.id) ?? [];
      let desiredName = vInput.selected_options?.[opt.name] ?? vInput.option_values?.[i];
      if (!desiredName) {
        if (createdOptions.length === 1 && opt.name === "Title") {
          desiredName = "Default Title";
        } else {
          throw new Error(`Variant ${vIdx} on product '${handle}' is missing value for option '${opt.name}'.`);
        }
      }
      let valRow = vals.find((v) => v.name === desiredName);
      if (!valRow) {
        valRow = insertRow(ss.productOptionValues, {
          option_id: opt.id,
          product_id: product.id,
          name: desiredName,
          position: vals.length + 1,
          swatch: null
        });
        vals.push(valRow);
      }
      optionValueIds.push(valRow.id);
      optionLabels.push(valRow.name);
    }
    const tupleKey = optionValueIds.join(":");
    if (seenTuples.has(tupleKey)) {
      throw new Error(`Duplicate variant option tuple '${optionLabels.join(" / ")}' on product '${handle}'.`);
    }
    seenTuples.add(tupleKey);
    let variantImageId = null;
    if (vInput.image_url) {
      const existingMedia = mediaByUrl.get(vInput.image_url);
      if (existingMedia) {
        variantImageId = existingMedia.id;
      } else {
        const added = insertRow(ss.media, {
          product_id: product.id,
          kind: "IMAGE",
          url: vInput.image_url,
          alt: `${input.title} - ${optionLabels.join(" / ")}`,
          width: 1200,
          height: 1200,
          position: createdMedia.length + 1,
          preview_url: vInput.image_url,
          sources: []
        });
        createdMedia.push(added);
        mediaByUrl.set(added.url, added);
        variantImageId = added.id;
      }
    } else if (createdMedia[0]) {
      variantImageId = createdMedia[0].id;
    }
    const priceMinor = parseDecimalToMinorUnits(vInput.price, shop.currency);
    const compareAtMinor = vInput.compare_at_price !== void 0 && vInput.compare_at_price !== null ? parseDecimalToMinorUnits(vInput.compare_at_price, shop.currency) : null;
    const overrides = {};
    if (vInput.price_overrides) {
      for (const [marketHandle, ov] of Object.entries(vInput.price_overrides)) {
        const market = ss.markets.findOneBy("handle", marketHandle);
        const cur = market?.currency ?? shop.currency;
        overrides[marketHandle] = {
          price_minor: parseDecimalToMinorUnits(ov.price, cur),
          compare_at_minor: ov.compare_at_price !== void 0 && ov.compare_at_price !== null ? parseDecimalToMinorUnits(ov.compare_at_price, cur) : null
        };
      }
    }
    const invItem = insertRow(ss.inventoryItems, {
      variant_id: 0,
      tracked: vInput.tracked ?? true
    });
    const variantRow = insertRow(ss.variants, {
      product_id: product.id,
      sku: vInput.sku ?? null,
      barcode: vInput.barcode ?? null,
      title: vInput.title ?? optionLabels.join(" / "),
      option_value_ids: optionValueIds,
      position: vIdx + 1,
      price_minor: priceMinor,
      compare_at_minor: compareAtMinor,
      price_overrides: overrides,
      inventory_item_id: invItem.id,
      inventory_policy: vInput.inventory_policy ?? "DENY",
      requires_shipping: vInput.requires_shipping ?? true,
      taxable: vInput.taxable ?? true,
      weight: vInput.weight ?? null,
      weight_unit: vInput.weight_unit ?? "GRAMS",
      image_media_id: variantImageId
    });
    updateRow(ss.inventoryItems, invItem.id, { variant_id: variantRow.id });
    const qty = vInput.inventory_quantity ?? 10;
    insertRow(ss.inventoryLevels, {
      inventory_item_id: invItem.id,
      location_id: location.id,
      available: qty,
      on_hand: qty,
      committed: 0
    });
  });
  if (shouldPublish && publishedAt) {
    publishResourceToStorefront(store, formatGid("Product", product.id), publishedAt);
  }
  const finalProduct = ss.products.get(product.id);
  emitDomainEvent(store, {
    topic: "products/create",
    gid: formatGid("Product", finalProduct.id),
    after: finalProduct
  });
  return finalProduct;
}
function createCollection(store, input) {
  const ss = getShopifyStore(store);
  const timestamp = nowIso(store);
  const existingHandles = new Set(ss.collections.all().map((c) => c.handle));
  const handle = uniqueHandle(input.handle ?? input.title, existingHandles);
  let imageMediaId = null;
  if (input.image) {
    const img = insertRow(ss.media, {
      product_id: null,
      kind: "IMAGE",
      url: input.image.url,
      alt: input.image.alt ?? input.title,
      width: input.image.width ?? 1200,
      height: input.image.height ?? 800,
      position: 0,
      preview_url: input.image.url,
      sources: []
    });
    imageMediaId = img.id;
  }
  const shouldPublish = input.published ?? true;
  const publishedAt = shouldPublish ? input.published_at ?? timestamp : null;
  const description = input.description ?? "";
  const descriptionHtml = input.description_html ?? (description ? `<p>${description}</p>` : "");
  const collection = insertRow(ss.collections, {
    handle,
    title: input.title,
    description,
    description_html: descriptionHtml,
    image_media_id: imageMediaId,
    seo_title: input.seo_title ?? null,
    seo_description: input.seo_description ?? null,
    sort_order: input.sort_order ?? "MANUAL",
    rules: input.rules ?? null,
    disjunctive: input.disjunctive ?? false,
    published_at: publishedAt,
    updated_at_override: input.updated_at ?? timestamp
  });
  if (input.product_handles && input.product_handles.length > 0) {
    let pos = 1;
    const seenProductIds = /* @__PURE__ */ new Set();
    for (const prodHandle of input.product_handles) {
      const prod = ss.products.findOneBy("handle", prodHandle);
      if (!prod || seenProductIds.has(prod.id)) continue;
      seenProductIds.add(prod.id);
      insertRow(ss.collectionProducts, {
        collection_id: collection.id,
        product_id: prod.id,
        position: pos++
      });
    }
  }
  if (shouldPublish && publishedAt) {
    publishResourceToStorefront(store, formatGid("Collection", collection.id), publishedAt);
  }
  emitDomainEvent(store, {
    topic: "collections/create",
    gid: formatGid("Collection", collection.id),
    after: collection
  });
  return collection;
}
function matchesRule(product, rule) {
  const cond = rule.condition.toLowerCase();
  const check = (val) => {
    const lower = val.toLowerCase();
    if (rule.relation === "EQUALS") return lower === cond;
    if (rule.relation === "STARTS_WITH") return lower.startsWith(cond);
    return lower.includes(cond);
  };
  switch (rule.column) {
    case "TAG":
      return product.tags.some(check);
    case "VENDOR":
      return check(product.vendor);
    case "TYPE":
      return check(product.product_type);
    case "TITLE":
      return check(product.title);
    default:
      return false;
  }
}
function getCollectionProducts(store, collection) {
  const ss = getShopifyStore(store);
  if (collection.rules && collection.rules.length > 0) {
    return getVisibleStorefrontProducts(store).filter(
      (product) => collection.disjunctive ? collection.rules.some((r) => matchesRule(product, r)) : collection.rules.every((r) => matchesRule(product, r))
    ).sort((a, b) => a.id - b.id);
  }
  const joins = ss.collectionProducts.findBy("collection_id", collection.id).sort((a, b) => a.position - b.position || a.product_id - b.product_id);
  const products = [];
  const seen = /* @__PURE__ */ new Set();
  for (const j of joins) {
    if (seen.has(j.product_id)) continue;
    const prod = ss.products.get(j.product_id);
    if (prod && isProductVisibleOnStorefront(store, prod)) {
      seen.add(j.product_id);
      products.push(prod);
    }
  }
  return products;
}
function getCollectionsForProduct(store, product) {
  return getVisibleStorefrontCollections(store).filter(
    (col) => getCollectionProducts(store, col).some((p) => p.id === product.id)
  );
}
function cartesian(lists) {
  if (lists.length === 0) return [[]];
  return lists.reduce((acc, list) => acc.flatMap((prefix) => list.map((item) => [...prefix, item])), [[]]);
}
var MAX_CART_LINE_INPUTS = 250;
var MAX_CART_LINES = 500;
var MAX_CART_ATTRIBUTES = 250;
var MAX_LINE_ATTRIBUTES = 50;
var MAX_ATTRIBUTE_KEY_BYTES = 255;
var MAX_ATTRIBUTE_VALUE_BYTES = 1024;
var MAX_DISCOUNT_CODE_INPUTS = 250;
var MAX_DISCOUNT_CODE_BYTES = 255;
var MAX_BUYER_EMAIL_BYTES = 255;
var MAX_BUYER_PHONE_BYTES = 64;
var MAX_CUSTOMER_ACCESS_TOKEN_BYTES = 2048;
var MAX_NOTE_CHARS = 5e3;
var MAX_NOTE_BYTES = MAX_NOTE_CHARS * 4;
var MAX_SELLING_PLAN_ID_BYTES = 255;
var MAX_MERCHANDISE_ID_BYTES = 255;
var MAX_CART_LINE_ID_BYTES = 512;
function lineMergeKey(variantId, attributeSig, sellingPlanId) {
  return JSON.stringify([variantId, attributeSig, sellingPlanId]);
}
function indexCartLines(lines) {
  const index = /* @__PURE__ */ new Map();
  for (const line of lines) {
    const key = lineMergeKey(line.variant_id, attributeSignature(line.attributes), line.selling_plan_id);
    if (!index.has(key)) index.set(key, line);
  }
  return index;
}
function tooManyValuesError(field, message) {
  return { code: "INVALID", field, message };
}
function validateAttributes(attrs, field, maxCount, owner) {
  if (!attrs) return null;
  if (attrs.length > maxCount) {
    return tooManyValuesError(field, `A ${owner} cannot have more than ${maxCount} attributes.`);
  }
  for (let index = 0; index < attrs.length; index++) {
    const attribute = attrs[index];
    if (Buffer.byteLength(attribute.key, "utf8") > MAX_ATTRIBUTE_KEY_BYTES) {
      return {
        code: "INVALID",
        field: [...field, String(index), "key"],
        message: `Attribute keys cannot exceed ${MAX_ATTRIBUTE_KEY_BYTES} bytes.`
      };
    }
    if (Buffer.byteLength(attribute.value ?? "", "utf8") > MAX_ATTRIBUTE_VALUE_BYTES) {
      return {
        code: "INVALID",
        field: [...field, String(index), "value"],
        message: `Attribute values cannot exceed ${MAX_ATTRIBUTE_VALUE_BYTES} bytes.`
      };
    }
  }
  return null;
}
function normalizeAttributes(attrs) {
  if (!attrs || attrs.length === 0) return [];
  return attrs.map((a) => ({ key: a.key, value: a.value ?? null }));
}
function exceedsBytes(value, maxBytes) {
  return typeof value === "string" && Buffer.byteLength(value, "utf8") > maxBytes;
}
function validateBuyerIdentity(input, field) {
  if (!input) return null;
  const limits = [
    ["email", input.email, MAX_BUYER_EMAIL_BYTES],
    ["phone", input.phone, MAX_BUYER_PHONE_BYTES],
    ["customerAccessToken", input.customerAccessToken, MAX_CUSTOMER_ACCESS_TOKEN_BYTES]
  ];
  for (const [name, value, maxBytes] of limits) {
    if (exceedsBytes(value, maxBytes)) {
      return {
        code: "INVALID",
        field: [...field, name],
        message: `Buyer identity ${name} cannot exceed ${maxBytes} bytes.`
      };
    }
  }
  return null;
}
function validateNote(note, field) {
  if (typeof note !== "string") return null;
  if (note.length > MAX_NOTE_CHARS || exceedsBytes(note, MAX_NOTE_BYTES)) {
    return {
      code: "NOTE_TOO_LONG",
      field,
      message: `Cart note cannot exceed ${MAX_NOTE_CHARS} characters.`
    };
  }
  return null;
}
function validateDiscountCodes(codes, field) {
  if (!codes) return null;
  for (let index = 0; index < codes.length; index++) {
    if (exceedsBytes(codes[index], MAX_DISCOUNT_CODE_BYTES)) {
      return {
        code: "INVALID",
        field: [...field, String(index)],
        message: `Discount codes cannot exceed ${MAX_DISCOUNT_CODE_BYTES} bytes.`
      };
    }
  }
  return null;
}
function attributeSignature(attrs) {
  return JSON.stringify(
    [...attrs].sort((a, b) => {
      if (a.key !== b.key) return a.key < b.key ? -1 : 1;
      const aValue = a.value ?? "";
      const bValue = b.value ?? "";
      if (aValue === bValue) return 0;
      return aValue < bValue ? -1 : 1;
    })
  );
}
function normalizeDiscountCodes(codes) {
  if (!codes || codes.length === 0) return [];
  const normalized = [];
  const seen = /* @__PURE__ */ new Set();
  for (const raw of codes) {
    const trimmed = raw.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    normalized.push(trimmed);
  }
  return normalized;
}
function findVariantForMerchandise(store, merchandiseId) {
  const parsed = parseGid(merchandiseId);
  if (!parsed || parsed.type !== "ProductVariant" || parsed.numericId === null) return null;
  const ss = getShopifyStore(store);
  const variant = ss.variants.get(parsed.numericId);
  if (!variant) return null;
  const product = ss.products.get(variant.product_id);
  if (!product || !isProductVisibleOnStorefront(store, product)) return null;
  return variant;
}
function clampLinesAggregateStock(store, lines, cartToken, warnings) {
  const ss = getShopifyStore(store);
  const usedByInventoryItem = /* @__PURE__ */ new Map();
  const kept = [];
  for (const line of lines) {
    const variant = ss.variants.get(line.variant_id);
    if (!variant) continue;
    if (variant.inventory_policy === "CONTINUE" || !isVariantTracked(store, variant)) {
      kept.push(line);
      continue;
    }
    const totalAvail = Math.max(0, getVariantQuantityAvailable(store, variant));
    const alreadyUsed = usedByInventoryItem.get(variant.inventory_item_id) ?? 0;
    const remaining = Math.max(0, totalAvail - alreadyUsed);
    const targetGid = formatCartLineGid(line.line_uuid, cartToken);
    if (remaining === 0) {
      warnings.push({
        code: totalAvail === 0 ? "MERCHANDISE_OUT_OF_STOCK" : "MERCHANDISE_NOT_ENOUGH_STOCK",
        message: totalAvail === 0 ? `The product '${variant.title}' is out of stock.` : `No additional stock of '${variant.title}' is available.`,
        target: targetGid
      });
      continue;
    }
    if (line.quantity > remaining) {
      warnings.push({
        code: "MERCHANDISE_NOT_ENOUGH_STOCK",
        message: `Only ${totalAvail} of '${variant.title}' available; quantity adjusted.`,
        target: targetGid
      });
      line.quantity = remaining;
    }
    usedByInventoryItem.set(variant.inventory_item_id, alreadyUsed + line.quantity);
    kept.push(line);
  }
  return kept;
}
function getCartByGid(store, cartGid) {
  const parsed = parseCartId(cartGid);
  if (!parsed || !parsed.key) return null;
  const ss = getShopifyStore(store);
  const cart = ss.carts.findOneBy("token", parsed.token);
  if (!cart) return null;
  if (cart.key !== parsed.key) return null;
  if (cart.completed_at !== null) return null;
  return cart;
}
function getCartByToken(store, token, key) {
  if (!key) return null;
  const ss = getShopifyStore(store);
  const cart = ss.carts.findOneBy("token", token);
  if (!cart) return null;
  if (cart.key !== key) return null;
  if (cart.completed_at !== null) return null;
  return cart;
}
function getActiveCartLines(store, cart) {
  const ss = getShopifyStore(store);
  const out = [];
  for (const line of cart.lines) {
    const variant = ss.variants.get(line.variant_id);
    if (!variant) continue;
    const product = ss.products.get(variant.product_id);
    if (!product || !isProductVisibleOnStorefront(store, product)) continue;
    out.push({ line, variant });
  }
  return out;
}
function parseWindowBound(value) {
  if (value === null || value === void 0) return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : "invalid";
}
function isDiscountActive(store, discount) {
  if (!discount.active) return false;
  const now = nowMs(store);
  const startsAt = parseWindowBound(discount.starts_at);
  if (startsAt === "invalid") return false;
  if (startsAt !== null && startsAt > now) return false;
  const endsAt = parseWindowBound(discount.ends_at);
  if (endsAt === "invalid") return false;
  if (endsAt !== null && endsAt < now) return false;
  return true;
}
function allocateDiscountsAcrossLines(lineSubtotals, codes) {
  const allocations = lineSubtotals.map(() => []);
  const lineDiscounts = lineSubtotals.map(() => 0);
  const capacityLeft = lineSubtotals.map((subtotal) => Math.max(0, subtotal));
  for (const code of codes) {
    const pending = code.amountMinor;
    if (pending <= 0) continue;
    const eligible = lineSubtotals.map((_, index) => index).filter((index) => capacityLeft[index] > 0);
    if (eligible.length === 0) break;
    const weightTotal = eligible.reduce((sum, index) => sum + lineSubtotals[index], 0);
    const weightBig = BigInt(weightTotal);
    const shares = eligible.map((index) => {
      const weighted = BigInt(pending) * BigInt(lineSubtotals[index]);
      const floor = weightBig > 0n ? Number(weighted / weightBig) : 0;
      return {
        index,
        remainder: weightBig > 0n ? weighted % weightBig : 0n,
        capacity: capacityLeft[index],
        amount: Math.min(floor, capacityLeft[index])
      };
    });
    let unassigned = pending - shares.reduce((sum, share) => sum + share.amount, 0);
    const byRemainder = [...shares].sort((a, b) => {
      if (a.remainder !== b.remainder) return a.remainder > b.remainder ? -1 : 1;
      if (a.capacity !== b.capacity) return b.capacity - a.capacity;
      return a.index - b.index;
    });
    while (unassigned > 0) {
      let progressed = false;
      for (const share of byRemainder) {
        if (unassigned === 0) break;
        if (capacityLeft[share.index] - share.amount <= 0) continue;
        share.amount += 1;
        unassigned -= 1;
        progressed = true;
      }
      if (!progressed) break;
    }
    for (const share of shares) {
      if (share.amount <= 0) continue;
      allocations[share.index].push({ code: code.code, amountMinor: share.amount });
      lineDiscounts[share.index] += share.amount;
      capacityLeft[share.index] -= share.amount;
    }
  }
  return { lineDiscounts, allocations };
}
function computeCartPricing(store, cart) {
  const ss = getShopifyStore(store);
  const shop = getShop(store);
  const locale = resolveLocaleContext(store, {
    country: cart.country_code,
    language: cart.language_code
  });
  const active = getActiveCartLines(store, cart);
  const resolved = resolveVariantPricingSet(
    active.map((a) => a.variant),
    locale,
    shop.currency
  );
  const currency = active.length === 0 ? cart.currency || shop.currency : resolved.currency;
  const prices = resolved.prices;
  let subtotalMinor = 0;
  let totalQuantity = 0;
  const rawLines = active.map(({ line, variant }) => {
    const resolved2 = prices.get(variant.id);
    const lineSubtotal = resolved2.priceMinor * line.quantity;
    subtotalMinor += lineSubtotal;
    totalQuantity += line.quantity;
    return {
      line,
      variant,
      unitPriceMinor: resolved2.priceMinor,
      compareAtUnitMinor: resolved2.compareAtMinor,
      subtotalMinor: lineSubtotal,
      currency
    };
  });
  const shopRates = shop.exchange_rates ?? {};
  const discountRecords = cart.discount_codes.length > 0 ? ss.discounts.all() : [];
  const discountByCode = /* @__PURE__ */ new Map();
  for (const record of discountRecords) {
    const key = record.code.toLowerCase();
    if (!discountByCode.has(key)) discountByCode.set(key, record);
  }
  const discountStatuses = cart.discount_codes.map((code) => {
    const normalized = code.trim();
    const record = discountByCode.get(normalized.toLowerCase()) ?? null;
    const status = { code: normalized, applicable: false, discount: record, amountMinor: 0 };
    if (!record || !isDiscountActive(store, record) || subtotalMinor <= 0) return status;
    if (record.min_subtotal_minor !== null) {
      const minimumMinor = convertShopMinorUnits(record.min_subtotal_minor, currency, shop.currency, shopRates);
      if (minimumMinor === null || subtotalMinor < minimumMinor) return status;
    }
    if (record.kind === "PERCENTAGE") {
      status.amountMinor = Math.round(subtotalMinor * record.value / 100);
    } else {
      const converted = convertShopMinorUnits(record.value, currency, shop.currency, shopRates);
      if (converted === null) return status;
      status.amountMinor = converted;
    }
    status.applicable = true;
    return status;
  });
  const appliedCodes = discountStatuses.filter((s) => s.applicable && s.amountMinor > 0);
  let totalDiscountMinor = appliedCodes.reduce((sum, s) => sum + s.amountMinor, 0);
  if (totalDiscountMinor > subtotalMinor) {
    const scale = subtotalMinor / totalDiscountMinor;
    let allocated = 0;
    appliedCodes.forEach((status, idx) => {
      status.amountMinor = idx === appliedCodes.length - 1 ? subtotalMinor - allocated : Math.floor(status.amountMinor * scale);
      allocated += status.amountMinor;
    });
    totalDiscountMinor = subtotalMinor;
  }
  const { lineDiscounts, allocations } = allocateDiscountsAcrossLines(
    rawLines.map((rl) => rl.subtotalMinor),
    appliedCodes
  );
  const lines = rawLines.map((rl, idx) => {
    const lineDiscount = lineDiscounts[idx];
    return {
      ...rl,
      discountMinor: lineDiscount,
      totalMinor: rl.subtotalMinor - lineDiscount,
      discountAllocations: allocations[idx]
    };
  });
  return {
    currency,
    totalQuantity,
    subtotalMinor,
    discountMinor: totalDiscountMinor,
    totalMinor: subtotalMinor - totalDiscountMinor,
    lines,
    discountCodes: discountStatuses
  };
}
function validateAndMergeLines(store, existingLines, additions, cartToken) {
  if (additions.length > MAX_CART_LINE_INPUTS) {
    return {
      lines: [],
      userErrors: [
        tooManyValuesError(["lines"], `A single mutation cannot process more than ${MAX_CART_LINE_INPUTS} lines.`)
      ],
      warnings: []
    };
  }
  const userErrors = [];
  const warnings = [];
  const nextLines = existingLines.map((l) => ({
    ...l,
    attributes: l.attributes.map((a) => ({ ...a }))
  }));
  const lineIndex = indexCartLines(nextLines);
  additions.forEach((input, idx) => {
    const qty = input.quantity ?? 1;
    if (!Number.isInteger(qty) || qty < 1) {
      userErrors.push({
        code: "INVALID",
        field: ["lines", String(idx), "quantity"],
        message: "Quantity must be a positive integer."
      });
      return;
    }
    if (exceedsBytes(input.merchandiseId, MAX_MERCHANDISE_ID_BYTES)) {
      userErrors.push({
        code: "INVALID",
        field: ["lines", String(idx), "merchandiseId"],
        message: `Merchandise ids cannot exceed ${MAX_MERCHANDISE_ID_BYTES} bytes.`
      });
      return;
    }
    const variant = findVariantForMerchandise(store, input.merchandiseId);
    if (!variant) {
      userErrors.push({
        code: "INVALID_MERCHANDISE_LINE",
        field: ["lines", String(idx), "merchandiseId"],
        message: `Merchandise '${input.merchandiseId}' does not exist.`
      });
      return;
    }
    if (exceedsBytes(input.sellingPlanId, MAX_SELLING_PLAN_ID_BYTES)) {
      userErrors.push({
        code: "INVALID",
        field: ["lines", String(idx), "sellingPlanId"],
        message: `Selling plan ids cannot exceed ${MAX_SELLING_PLAN_ID_BYTES} bytes.`
      });
      return;
    }
    const attributeError = validateAttributes(
      input.attributes,
      ["lines", String(idx), "attributes"],
      MAX_LINE_ATTRIBUTES,
      "cart line"
    );
    if (attributeError) {
      userErrors.push(attributeError);
      return;
    }
    const attrs = normalizeAttributes(input.attributes);
    const sig = attributeSignature(attrs);
    const sellingPlanId = input.sellingPlanId ?? null;
    const key = lineMergeKey(variant.id, sig, sellingPlanId);
    const existing = lineIndex.get(key);
    if (existing) {
      existing.quantity += qty;
    } else {
      const line = {
        line_uuid: randomUUID(),
        variant_id: variant.id,
        quantity: qty,
        attributes: attrs,
        selling_plan_id: sellingPlanId
      };
      nextLines.push(line);
      lineIndex.set(key, line);
    }
  });
  if (userErrors.length > 0) {
    return { lines: [], userErrors, warnings: [] };
  }
  if (nextLines.length > MAX_CART_LINES) {
    return {
      lines: [],
      userErrors: [tooManyValuesError(["lines"], `A cart cannot contain more than ${MAX_CART_LINES} lines.`)],
      warnings: []
    };
  }
  const clamped = clampLinesAggregateStock(store, nextLines, cartToken, warnings);
  return { lines: clamped, userErrors: [], warnings };
}
function evaluateDiscountWarnings(store, cart, warnings) {
  const pricing = computeCartPricing(store, cart);
  const cartGid = formatCartGid(cart.token, cart.key);
  for (const status of pricing.discountCodes) {
    if (status.applicable) continue;
    warnings.push({
      code: status.discount ? "DISCOUNT_CODE_NOT_HONOURED" : "DISCOUNT_NOT_FOUND",
      message: status.discount ? `Discount code '${status.code}' is not applicable to this cart.` : `Discount code '${status.code}' was not found.`,
      target: cartGid
    });
  }
}
function createCart(store, input, locale) {
  const ss = getShopifyStore(store);
  const token = randomBytes(12).toString("hex");
  const key = randomBytes(12).toString("hex");
  const now = nowIso(store);
  const requestedCountry = input?.buyerIdentity?.countryCode ?? locale.country;
  const resolvedLocale = resolveLocaleContext(store, {
    country: requestedCountry,
    language: locale.language
  });
  const { lines, userErrors, warnings } = validateAndMergeLines(store, [], input?.lines ?? [], token);
  const noteError = validateNote(input?.note, ["input", "note"]);
  if (noteError) userErrors.push(noteError);
  const buyerIdentityError = validateBuyerIdentity(input?.buyerIdentity, ["input", "buyerIdentity"]);
  if (buyerIdentityError) userErrors.push(buyerIdentityError);
  const discountCodeError = validateDiscountCodes(input?.discountCodes, ["input", "discountCodes"]);
  if (discountCodeError) userErrors.push(discountCodeError);
  const attributeError = validateAttributes(input?.attributes, ["input", "attributes"], MAX_CART_ATTRIBUTES, "cart");
  if (attributeError) {
    userErrors.push(attributeError);
  }
  if (input?.discountCodes && input.discountCodes.length > MAX_DISCOUNT_CODE_INPUTS) {
    userErrors.push(
      tooManyValuesError(
        ["input", "discountCodes"],
        `A cart cannot have more than ${MAX_DISCOUNT_CODE_INPUTS} discount codes.`
      )
    );
  }
  if (userErrors.length > 0) {
    return { cart: null, userErrors, warnings: [] };
  }
  const discountCodes = normalizeDiscountCodes(input?.discountCodes);
  const cart = insertRow(ss.carts, {
    token,
    key,
    country_code: resolvedLocale.country,
    language_code: resolvedLocale.language,
    currency: resolvedLocale.currency,
    lines,
    discount_codes: discountCodes,
    attributes: normalizeAttributes(input?.attributes),
    note: input?.note ?? null,
    buyer_identity: {
      country_code: input?.buyerIdentity?.countryCode?.toUpperCase() ?? resolvedLocale.country,
      email: input?.buyerIdentity?.email ?? null,
      phone: input?.buyerIdentity?.phone ?? null,
      customer_access_token: input?.buyerIdentity?.customerAccessToken ?? null
    },
    completed_at: null,
    created_at_override: now,
    updated_at_override: now
  });
  evaluateDiscountWarnings(store, cart, warnings);
  return { cart, userErrors: [], warnings };
}
function cartLinesAdd(store, cartGid, additions) {
  const ss = getShopifyStore(store);
  const cart = getCartByGid(store, cartGid);
  if (!cart) {
    return {
      cart: null,
      userErrors: [{ code: "INVALID", field: ["cartId"], message: "The specified cart does not exist." }],
      warnings: []
    };
  }
  const { lines, userErrors, warnings } = validateAndMergeLines(store, cart.lines, additions, cart.token);
  if (userErrors.length > 0) {
    return { cart, userErrors, warnings: [] };
  }
  const updated = updateRow(ss.carts, cart.id, {
    lines,
    updated_at_override: nowIso(store)
  });
  evaluateDiscountWarnings(store, updated, warnings);
  return { cart: updated, userErrors: [], warnings };
}
function cartLinesUpdate(store, cartGid, updates) {
  const ss = getShopifyStore(store);
  const cart = getCartByGid(store, cartGid);
  if (!cart) {
    return {
      cart: null,
      userErrors: [{ code: "INVALID", field: ["cartId"], message: "The specified cart does not exist." }],
      warnings: []
    };
  }
  if (updates.length > MAX_CART_LINE_INPUTS) {
    return {
      cart,
      userErrors: [
        tooManyValuesError(["lines"], `A single mutation cannot process more than ${MAX_CART_LINE_INPUTS} lines.`)
      ],
      warnings: []
    };
  }
  const userErrors = [];
  const warnings = [];
  const nextLines = cart.lines.map((l) => ({
    ...l,
    attributes: l.attributes.map((a) => ({ ...a }))
  }));
  const linesByUuid = new Map(nextLines.map((l) => [l.line_uuid, l]));
  const removals = /* @__PURE__ */ new Set();
  updates.forEach((upd, idx) => {
    if (exceedsBytes(upd.id, MAX_CART_LINE_ID_BYTES)) {
      userErrors.push({
        code: "INVALID",
        field: ["lines", String(idx), "id"],
        message: `Cart line ids cannot exceed ${MAX_CART_LINE_ID_BYTES} bytes.`
      });
      return;
    }
    const parsedLine = parseCartLineId(upd.id);
    if (!parsedLine || parsedLine.cartToken !== null && parsedLine.cartToken !== cart.token) {
      userErrors.push({
        code: "INVALID",
        field: ["lines", String(idx), "id"],
        message: "Invalid cart line id."
      });
      return;
    }
    const line = linesByUuid.get(parsedLine.lineUuid);
    if (!line) {
      userErrors.push({
        code: "INVALID",
        field: ["lines", String(idx), "id"],
        message: "Cart line does not exist."
      });
      return;
    }
    if (upd.merchandiseId !== void 0 && upd.merchandiseId !== null) {
      if (exceedsBytes(upd.merchandiseId, MAX_MERCHANDISE_ID_BYTES)) {
        userErrors.push({
          code: "INVALID",
          field: ["lines", String(idx), "merchandiseId"],
          message: `Merchandise ids cannot exceed ${MAX_MERCHANDISE_ID_BYTES} bytes.`
        });
        return;
      }
      const variant = findVariantForMerchandise(store, upd.merchandiseId);
      if (!variant) {
        userErrors.push({
          code: "INVALID_MERCHANDISE_LINE",
          field: ["lines", String(idx), "merchandiseId"],
          message: `Merchandise '${upd.merchandiseId}' does not exist.`
        });
        return;
      }
      line.variant_id = variant.id;
    }
    if (upd.attributes !== void 0 && upd.attributes !== null) {
      const attributeError = validateAttributes(
        upd.attributes,
        ["lines", String(idx), "attributes"],
        MAX_LINE_ATTRIBUTES,
        "cart line"
      );
      if (attributeError) {
        userErrors.push(attributeError);
        return;
      }
      line.attributes = normalizeAttributes(upd.attributes);
    }
    if (upd.sellingPlanId !== void 0) {
      if (exceedsBytes(upd.sellingPlanId, MAX_SELLING_PLAN_ID_BYTES)) {
        userErrors.push({
          code: "INVALID",
          field: ["lines", String(idx), "sellingPlanId"],
          message: `Selling plan ids cannot exceed ${MAX_SELLING_PLAN_ID_BYTES} bytes.`
        });
        return;
      }
      line.selling_plan_id = upd.sellingPlanId ?? null;
    }
    if (upd.quantity !== void 0 && upd.quantity !== null) {
      if (!Number.isInteger(upd.quantity) || upd.quantity < 0) {
        userErrors.push({
          code: "INVALID",
          field: ["lines", String(idx), "quantity"],
          message: "Quantity must be a non-negative integer."
        });
        return;
      }
      if (upd.quantity === 0) {
        removals.add(line.line_uuid);
      } else {
        line.quantity = upd.quantity;
      }
    }
  });
  if (userErrors.length > 0) {
    return { cart, userErrors, warnings: [] };
  }
  const remaining = nextLines.filter((l) => !removals.has(l.line_uuid));
  const clamped = clampLinesAggregateStock(store, remaining, cart.token, warnings);
  const updated = updateRow(ss.carts, cart.id, {
    lines: clamped,
    updated_at_override: nowIso(store)
  });
  evaluateDiscountWarnings(store, updated, warnings);
  return { cart: updated, userErrors: [], warnings };
}
function cartLinesRemove(store, cartGid, lineIds) {
  const ss = getShopifyStore(store);
  const cart = getCartByGid(store, cartGid);
  if (!cart) {
    return {
      cart: null,
      userErrors: [{ code: "INVALID", field: ["cartId"], message: "The specified cart does not exist." }],
      warnings: []
    };
  }
  if (lineIds.length > MAX_CART_LINE_INPUTS) {
    return {
      cart,
      userErrors: [
        tooManyValuesError(["lineIds"], `A single mutation cannot process more than ${MAX_CART_LINE_INPUTS} line ids.`)
      ],
      warnings: []
    };
  }
  const existingUuids = new Set(cart.lines.map((l) => l.line_uuid));
  const removeUuids = /* @__PURE__ */ new Set();
  const userErrors = [];
  const warnings = [];
  lineIds.forEach((rawId, idx) => {
    if (exceedsBytes(rawId, MAX_CART_LINE_ID_BYTES)) {
      userErrors.push({
        code: "INVALID",
        field: ["lineIds", String(idx)],
        message: `Cart line ids cannot exceed ${MAX_CART_LINE_ID_BYTES} bytes.`
      });
      return;
    }
    const parsed = parseCartLineId(rawId);
    if (!parsed || parsed.cartToken !== null && parsed.cartToken !== cart.token) {
      userErrors.push({
        code: "INVALID",
        field: ["lineIds", String(idx)],
        message: "Invalid cart line id."
      });
      return;
    }
    if (!existingUuids.has(parsed.lineUuid)) {
      userErrors.push({
        code: "INVALID",
        field: ["lineIds", String(idx)],
        message: "Cart line does not exist."
      });
      return;
    }
    removeUuids.add(parsed.lineUuid);
  });
  if (userErrors.length > 0) {
    return { cart, userErrors, warnings: [] };
  }
  const remaining = cart.lines.filter((l) => !removeUuids.has(l.line_uuid));
  const updated = updateRow(ss.carts, cart.id, {
    lines: remaining,
    updated_at_override: nowIso(store)
  });
  evaluateDiscountWarnings(store, updated, warnings);
  return { cart: updated, userErrors: [], warnings };
}
function cartDiscountCodesUpdate(store, cartGid, discountCodes) {
  const ss = getShopifyStore(store);
  const cart = getCartByGid(store, cartGid);
  if (!cart) {
    return {
      cart: null,
      userErrors: [{ code: "INVALID", field: ["cartId"], message: "The specified cart does not exist." }],
      warnings: []
    };
  }
  if (discountCodes.length > MAX_DISCOUNT_CODE_INPUTS) {
    return {
      cart,
      userErrors: [
        tooManyValuesError(
          ["discountCodes"],
          `A cart cannot have more than ${MAX_DISCOUNT_CODE_INPUTS} discount codes.`
        )
      ],
      warnings: []
    };
  }
  const discountCodeError = validateDiscountCodes(discountCodes, ["discountCodes"]);
  if (discountCodeError) {
    return { cart, userErrors: [discountCodeError], warnings: [] };
  }
  const normalized = normalizeDiscountCodes(discountCodes);
  const updated = updateRow(ss.carts, cart.id, {
    discount_codes: normalized,
    updated_at_override: nowIso(store)
  });
  const warnings = [];
  evaluateDiscountWarnings(store, updated, warnings);
  return { cart: updated, userErrors: [], warnings };
}
function cartBuyerIdentityUpdate(store, cartGid, buyerIdentity) {
  const ss = getShopifyStore(store);
  const cart = getCartByGid(store, cartGid);
  if (!cart) {
    return {
      cart: null,
      userErrors: [{ code: "INVALID", field: ["cartId"], message: "The specified cart does not exist." }],
      warnings: []
    };
  }
  const identityError = validateBuyerIdentity(buyerIdentity, ["buyerIdentity"]);
  if (identityError) {
    return { cart, userErrors: [identityError], warnings: [] };
  }
  const nextCountry = buyerIdentity.countryCode ? buyerIdentity.countryCode.toUpperCase() : cart.country_code;
  const resolvedLocale = resolveLocaleContext(store, {
    country: nextCountry,
    language: cart.language_code
  });
  const updated = updateRow(ss.carts, cart.id, {
    country_code: resolvedLocale.country,
    currency: resolvedLocale.currency,
    buyer_identity: {
      country_code: buyerIdentity.countryCode !== void 0 ? buyerIdentity.countryCode?.toUpperCase() ?? null : cart.buyer_identity.country_code,
      email: buyerIdentity.email !== void 0 ? buyerIdentity.email ?? null : cart.buyer_identity.email,
      phone: buyerIdentity.phone !== void 0 ? buyerIdentity.phone ?? null : cart.buyer_identity.phone,
      customer_access_token: buyerIdentity.customerAccessToken !== void 0 ? buyerIdentity.customerAccessToken ?? null : cart.buyer_identity.customer_access_token
    },
    updated_at_override: nowIso(store)
  });
  const warnings = [];
  evaluateDiscountWarnings(store, updated, warnings);
  return { cart: updated, userErrors: [], warnings };
}
function cartNoteUpdate(store, cartGid, note) {
  const ss = getShopifyStore(store);
  const cart = getCartByGid(store, cartGid);
  if (!cart) {
    return {
      cart: null,
      userErrors: [{ code: "INVALID", field: ["cartId"], message: "The specified cart does not exist." }],
      warnings: []
    };
  }
  const noteError = validateNote(note, ["note"]);
  if (noteError) {
    return { cart, userErrors: [noteError], warnings: [] };
  }
  const updated = updateRow(ss.carts, cart.id, {
    note,
    updated_at_override: nowIso(store)
  });
  return { cart: updated, userErrors: [], warnings: [] };
}
function cartAttributesUpdate(store, cartGid, attributes) {
  const ss = getShopifyStore(store);
  const cart = getCartByGid(store, cartGid);
  if (!cart) {
    return {
      cart: null,
      userErrors: [{ code: "INVALID", field: ["cartId"], message: "The specified cart does not exist." }],
      warnings: []
    };
  }
  const attributeError = validateAttributes(attributes, ["attributes"], MAX_CART_ATTRIBUTES, "cart");
  if (attributeError) {
    return { cart, userErrors: [attributeError], warnings: [] };
  }
  const updated = updateRow(ss.carts, cart.id, {
    attributes: normalizeAttributes(attributes),
    updated_at_override: nowIso(store)
  });
  return { cart: updated, userErrors: [], warnings: [] };
}
function completeCartCheckout(store, token, opts) {
  const ss = getShopifyStore(store);
  const cart = getCartByToken(store, token, opts.key);
  if (!cart) {
    return { ok: false, error: "Checkout session not found or already completed." };
  }
  if (exceedsBytes(opts.email, MAX_BUYER_EMAIL_BYTES)) {
    return { ok: false, error: `Email cannot exceed ${MAX_BUYER_EMAIL_BYTES} bytes.` };
  }
  const active = getActiveCartLines(store, cart);
  const demandByInventoryItem = /* @__PURE__ */ new Map();
  for (const { line, variant } of active) {
    if (!isVariantAvailableForSale(store, variant)) {
      return { ok: false, error: `Variant '${variant.title}' is out of stock.` };
    }
    if (variant.inventory_policy === "DENY" && isVariantTracked(store, variant)) {
      const prev = demandByInventoryItem.get(variant.inventory_item_id);
      demandByInventoryItem.set(variant.inventory_item_id, {
        variant,
        qty: (prev?.qty ?? 0) + line.quantity
      });
    }
  }
  for (const { variant, qty } of demandByInventoryItem.values()) {
    const avail = getVariantQuantityAvailable(store, variant);
    if (qty > avail) {
      return {
        ok: false,
        error: `Only ${avail} unit(s) of '${variant.title}' available.`
      };
    }
  }
  const pricing = computeCartPricing(store, cart);
  for (const { line, variant } of active) {
    decrementVariantInventory(store, variant.id, line.quantity);
  }
  const completedAt = nowIso(store);
  const updated = updateRow(ss.carts, cart.id, {
    completed_at: completedAt,
    updated_at_override: completedAt,
    buyer_identity: {
      ...cart.buyer_identity,
      email: opts.email ?? cart.buyer_identity.email
    }
  });
  emitDomainEvent(store, {
    topic: "checkouts/complete",
    gid: formatGid("Cart", cart.token),
    after: {
      cartToken: cart.token,
      email: updated.buyer_identity.email,
      totalMinor: pricing.totalMinor,
      currency: pricing.currency,
      lines: active.map(({ line, variant }) => ({
        variantId: variant.id,
        quantity: line.quantity
      }))
    }
  });
  return { ok: true, cart: updated, pricing };
}
var SERVICE_LABEL = "Shopify";
var CHECKOUT_KEY_COOKIE = "shopify_checkout_key";
var CHECKOUT_KEY_FIELD = "shopify_checkout_key";
var MAX_CHECKOUT_FORM_BYTES = 16 * 1024;
var CheckoutFormTooLarge = class extends Error {
};
function checkoutCookiePath(basePath, token) {
  return `${basePath}/checkout/${encodeURIComponent(token)}/complete`;
}
var EMPTY_CHECKOUT_FORM = { email: null, key: null };
function nonEmptyText(value, trim = false) {
  if (typeof value !== "string") return null;
  const text = trim ? value.trim() : value;
  return text === "" ? null : text;
}
async function parseCheckoutForm(c, bytes) {
  const contentType = c.req.header("content-type") ?? "";
  const type = contentType.toLowerCase();
  if (type.startsWith("application/x-www-form-urlencoded")) {
    const form = new URLSearchParams(new TextDecoder().decode(bytes));
    return { email: nonEmptyText(form.get("email"), true), key: nonEmptyText(form.get(CHECKOUT_KEY_FIELD)) };
  }
  if (type.startsWith("multipart/form-data")) {
    try {
      const form = await new Response(bytes, { headers: { "content-type": contentType } }).formData();
      return { email: nonEmptyText(form.get("email"), true), key: nonEmptyText(form.get(CHECKOUT_KEY_FIELD)) };
    } catch {
      return EMPTY_CHECKOUT_FORM;
    }
  }
  if (type.startsWith("application/json")) {
    try {
      const body = JSON.parse(new TextDecoder().decode(bytes));
      if (!body || typeof body !== "object") return EMPTY_CHECKOUT_FORM;
      return { email: nonEmptyText(body.email, true), key: nonEmptyText(body[CHECKOUT_KEY_FIELD]) };
    } catch {
      return EMPTY_CHECKOUT_FORM;
    }
  }
  return EMPTY_CHECKOUT_FORM;
}
async function readCheckoutForm(c) {
  const declared = Number(c.req.header("content-length"));
  if (Number.isFinite(declared) && declared > MAX_CHECKOUT_FORM_BYTES) throw new CheckoutFormTooLarge();
  const stream = c.req.raw.body;
  if (!stream) return EMPTY_CHECKOUT_FORM;
  const reader = stream.getReader();
  const chunks = [];
  let total = 0;
  try {
    for (; ; ) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_CHECKOUT_FORM_BYTES) throw new CheckoutFormTooLarge();
      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => {
    });
  }
  if (chunks.length === 0) return EMPTY_CHECKOUT_FORM;
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return parseCheckoutForm(c, bytes);
}
function decodeCookieValue(raw) {
  try {
    return decodeURIComponent(raw);
  } catch {
    return null;
  }
}
function readCookie(cookieHeader, name) {
  if (!cookieHeader) return null;
  for (const part of cookieHeader.split(";")) {
    const idx = part.indexOf("=");
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) return decodeCookieValue(part.slice(idx + 1).trim());
  }
  return null;
}
function checkoutRoutes({ app, store, baseUrl }) {
  const basePath = new URL(baseUrl).pathname.replace(/\/+$/, "");
  const renderCartCheckout = (c) => {
    const token = c.req.param("token");
    const key = c.req.query("key") ?? null;
    const cart = getCartByToken(store, token, key);
    if (!cart) {
      return c.html(
        renderErrorPage(
          "Checkout unavailable",
          "This cart does not exist, requires a valid checkout key, or has already completed checkout.",
          SERVICE_LABEL
        ),
        404
      );
    }
    const ss = getShopifyStore(store);
    const shop = getShop(store);
    const pricing = computeCartPricing(store, cart);
    const lineItems = pricing.lines.map((item) => {
      const product = ss.products.get(item.variant.product_id);
      const label = item.variant.title && item.variant.title !== "Default Title" ? `${product?.title ?? "Product"} (${item.variant.title})` : product?.title ?? item.variant.title;
      return {
        name: label,
        quantity: item.line.quantity,
        unitPrice: item.unitPriceMinor,
        totalPrice: item.totalMinor,
        currency: item.currency
      };
    });
    c.header(
      "Set-Cookie",
      `${CHECKOUT_KEY_COOKIE}=${encodeURIComponent(cart.key)}; HttpOnly; SameSite=Lax; Path=${checkoutCookiePath(basePath, cart.token)}`
    );
    return c.html(
      renderCheckoutPage(
        {
          merchantName: shop.name,
          lineItems,
          subtotal: pricing.subtotalMinor,
          total: pricing.totalMinor,
          currency: pricing.currency,
          minorDigits: currencyMinorDigits(pricing.currency),
          sessionId: cart.token,
          hiddenFields: { [CHECKOUT_KEY_FIELD]: cart.key }
        },
        SERVICE_LABEL
      )
    );
  };
  const handleComplete = async (c) => {
    const token = c.req.param("token");
    const unauthorized = () => c.html(
      renderErrorPage(
        "Checkout unauthorized",
        "Missing or invalid cart checkout key, or checkout already completed.",
        SERVICE_LABEL
      ),
      404
    );
    const queryKey = c.req.query("key") ?? null;
    const cookieKey = readCookie(c.req.header("Cookie"), CHECKOUT_KEY_COOKIE);
    const explicitKey = queryKey || cookieKey;
    if (explicitKey && !getCartByToken(store, token, explicitKey)) return unauthorized();
    let email = null;
    let formKey = null;
    try {
      const parsed = await readCheckoutForm(c);
      email = parsed.email;
      formKey = parsed.key;
    } catch (error) {
      if (error instanceof CheckoutFormTooLarge) {
        void c.req.raw.body?.cancel().catch(() => {
        });
        return c.html(renderErrorPage("Checkout failed", "The checkout form is too large.", SERVICE_LABEL), 413);
      }
    }
    const key = explicitKey || formKey;
    if (!key || !getCartByToken(store, token, key)) return unauthorized();
    const result = completeCartCheckout(store, token, { key, email });
    if (!result.ok || !result.pricing) {
      return c.html(
        renderErrorPage("Checkout failed", result.error ?? "Unable to complete checkout.", SERVICE_LABEL),
        400
      );
    }
    c.header(
      "Set-Cookie",
      `${CHECKOUT_KEY_COOKIE}=; HttpOnly; SameSite=Lax; Max-Age=0; Path=${checkoutCookiePath(basePath, token)}`
    );
    const totalFormatted = `${formatStorefrontAmount(result.pricing.totalMinor, result.pricing.currency)} ${result.pricing.currency}`;
    const body = `<div class="s-card">
  <p>Your local test checkout completed and tracked inventory was decremented.</p>
  <p><strong>Items:</strong> ${escapeHtml(String(result.pricing.totalQuantity))}</p>
  <p><strong>Total:</strong> ${escapeHtml(totalFormatted)}</p>
  ${email ? `<p><strong>Email:</strong> ${escapeHtml(email)}</p>` : ""}
</div>`;
    return c.html(renderCardPage("Order confirmed", "Local Shopify test checkout complete", body, SERVICE_LABEL));
  };
  app.get("/cart/c/:token", renderCartCheckout);
  app.get("/checkout/:token", renderCartCheckout);
  app.post("/checkout/:token/complete", handleComplete);
  app.post("/cart/c/:token/complete", handleComplete);
}
var SERVICE_LABEL2 = "Shopify";
var TABS = [
  { id: "overview", label: "Overview", href: "/?tab=overview" },
  { id: "products", label: "Products", href: "/?tab=products" },
  { id: "collections", label: "Collections", href: "/?tab=collections" },
  { id: "carts", label: "Carts", href: "/?tab=carts" },
  { id: "markets", label: "Markets", href: "/?tab=markets" },
  { id: "tokens", label: "Tokens", href: "/?tab=tokens" },
  { id: "coverage", label: "Coverage", href: "/?tab=coverage" }
];
function table(headers, rows, emptyText) {
  if (rows.length === 0) return `<p class="empty">${escapeHtml(emptyText)}</p>`;
  const head2 = headers.map((h) => `<th>${escapeHtml(h)}</th>`).join("");
  const body = rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("");
  return `<table class="inspector-table"><thead><tr>${head2}</tr></thead><tbody>${body}</tbody></table>`;
}
function section(title, content) {
  return `<div class="s-card"><h3>${escapeHtml(title)}</h3>${content}</div>`;
}
function redactSecret(token) {
  if (token.length <= 8) return "[redacted]";
  return `${token.slice(0, 6)}...${token.slice(-4)} (redacted)`;
}
function inspectorRoutes({ app, store, baseUrl }) {
  const ss = () => getShopifyStore(store);
  app.get("/", (c) => {
    const requested = c.req.query("tab") ?? "overview";
    const active = TABS.some((t) => t.id === requested) ? requested : "overview";
    const body = active === "products" ? productsView() : active === "collections" ? collectionsView() : active === "carts" ? cartsView() : active === "markets" ? marketsView() : active === "tokens" ? tokensView() : active === "coverage" ? coverageView() : overviewView();
    return c.html(renderInspectorPage("Shopify Inspector", TABS, active, body, SERVICE_LABEL2));
  });
  function overviewView() {
    const shop = getShop(store);
    const settings = getRuntimeSettings(store);
    const parsedUrl = new URL(baseUrl);
    const isHttps = parsedUrl.protocol === "https:";
    const publicToken = ss().accessTokens.all().find((t) => t.kind === "sf_public")?.token ?? "shptka_emulate_public";
    const hydrogenDomain = isHttps ? parsedUrl.host : baseUrl.replace(/\/+$/, "");
    const commerceNote = isHttps ? `SHOPIFY_STORE_DOMAIN="${parsedUrl.host}"` : `# Start with 'npx emulate --service shopify --portless' for HTTPS (vercel/commerce prefixes https://)
SHOPIFY_STORE_DOMAIN="shopify.emulate.localhost"`;
    const envSnippet = `# Storefront GraphQL endpoint
${baseUrl}/api/2026-10/graphql.json

# @shopify/hydrogen / vercel/shop (.env.local)
NEXT_PUBLIC_SHOPIFY_STORE_DOMAIN="${hydrogenDomain}"
NEXT_PUBLIC_SHOPIFY_STOREFRONT_ACCESS_TOKEN="${publicToken}"
SHOPIFY_API_VERSION="2026-10"

# vercel/commerce (.env.local)
${commerceNote}
SHOPIFY_STOREFRONT_ACCESS_TOKEN="${publicToken}"`;
    const nextConfigSnippet = `// next.config.ts (required for emulator-hosted /cdn/shop/files/* PNGs)
images: {
  unoptimized: true,
  remotePatterns: [
    { protocol: "${parsedUrl.protocol.replace(":", "")}", hostname: "${parsedUrl.hostname}" },
  ],
}`;
    const summary = table(
      ["Setting", "Value"],
      [
        ["Shop", escapeHtml(shop.name)],
        ["Base URL", `<code>${escapeHtml(baseUrl)}</code>`],
        ["Currency", escapeHtml(shop.currency)],
        ["Products", escapeHtml(String(ss().products.all().length))],
        ["Collections", escapeHtml(String(ss().collections.all().length))],
        [
          "Active Carts",
          escapeHtml(
            String(
              ss().carts.all().filter((c) => !c.completed_at).length
            )
          )
        ],
        [
          "Strict flags",
          escapeHtml(
            `tokens=${settings.strictTokens}, scopes=${settings.strictScopes}, coverage=${settings.strictCoverage}`
          )
        ]
      ],
      "No shop seeded."
    );
    return section("Storefront Summary", summary) + section("Client Environment", `<pre><code>${escapeHtml(envSnippet)}</code></pre>`) + section("Next.js Image Config", `<pre><code>${escapeHtml(nextConfigSnippet)}</code></pre>`);
  }
  function productsView() {
    const shop = getShop(store);
    const rows = ss().products.all().sort((a, b) => a.id - b.id).map((product) => {
      const variants = getProductVariants(store, product.id);
      const visible = isProductVisibleOnStorefront(store, product);
      const minPrice = variants.length > 0 ? `${formatStorefrontAmount(Math.min(...variants.map((v) => v.price_minor)), shop.currency)} ${shop.currency}` : "-";
      return [
        `<code>${escapeHtml(product.handle)}</code>`,
        escapeHtml(product.title),
        escapeHtml(product.vendor),
        escapeHtml(product.status),
        `<span class="badge">${visible ? "published" : "hidden"}</span>`,
        escapeHtml(String(variants.length)),
        escapeHtml(minPrice)
      ];
    });
    return section(
      "Products",
      table(["Handle", "Title", "Vendor", "Status", "Storefront", "Variants", "From"], rows, "No products.")
    );
  }
  function collectionsView() {
    const rows = ss().collections.all().sort((a, b) => a.id - b.id).map((col) => [
      `<code>${escapeHtml(col.handle)}</code>`,
      escapeHtml(col.title),
      escapeHtml(col.rules ? "smart" : "manual"),
      escapeHtml(String(getCollectionProducts(store, col).length))
    ]);
    return section("Collections", table(["Handle", "Title", "Kind", "Visible Products"], rows, "No collections."));
  }
  function cartsView() {
    const rows = ss().carts.all().sort((a, b) => b.id - a.id).map((cart) => {
      const pricing = computeCartPricing(store, cart);
      const total = `${formatStorefrontAmount(pricing.totalMinor, pricing.currency)} ${pricing.currency}`;
      return [
        `<code>${escapeHtml(cart.token.slice(0, 8))}...</code>`,
        escapeHtml(String(pricing.totalQuantity)),
        escapeHtml(total),
        escapeHtml(cart.country_code),
        escapeHtml(cart.discount_codes.join(", ") || "-"),
        cart.completed_at ? '<span class="badge">completed</span>' : '<span class="badge">open</span>'
      ];
    });
    return section("Carts", table(["Cart", "Qty", "Total", "Country", "Discounts", "Status"], rows, "No carts."));
  }
  function marketsView() {
    const rows = ss().markets.all().map((m) => [
      `<code>${escapeHtml(m.handle)}</code>`,
      escapeHtml(m.name),
      escapeHtml(m.countries.join(", ")),
      escapeHtml(m.currency),
      escapeHtml(m.languages.join(", ")),
      m.primary ? '<span class="badge">primary</span>' : ""
    ]);
    return section(
      "Markets",
      table(["Handle", "Name", "Countries", "Currency", "Languages", "Primary"], rows, "No markets.")
    );
  }
  function tokensView() {
    const rows = ss().accessTokens.all().map((t) => [
      `<code>${escapeHtml(t.kind === "sf_public" ? t.token : redactSecret(t.token))}</code>`,
      escapeHtml(t.kind),
      escapeHtml(t.scopes.join(", ")),
      t.revoked ? '<span class="badge">revoked</span>' : '<span class="badge">active</span>'
    ]);
    return section("Access Tokens", table(["Token", "Kind", "Scopes", "Status"], rows, "No tokens."));
  }
  function coverageView() {
    const hits = getCoverageLedger(store);
    const rows = hits.map((hit) => [
      `<code>${escapeHtml(hit.coordinate)}</code>`,
      escapeHtml(hit.kind),
      escapeHtml(String(hit.count)),
      escapeHtml(hit.last_seen_at)
    ]);
    return section(
      "Unimplemented Field Ledger",
      table(["Field", "Behavior", "Hits", "Last Seen"], rows, "No unimplemented fields have been queried.")
    );
  }
}
function createPage(store, input) {
  const ss = getShopifyStore(store);
  const ts = nowIso(store);
  const existing = new Set(ss.pages.all().map((p) => p.handle));
  const handle = uniqueHandle(input.handle ?? input.title, existing);
  const plainSummary = input.body_summary ?? input.body.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().slice(0, 160);
  return insertRow(ss.pages, {
    handle,
    title: input.title,
    body: input.body,
    body_summary: plainSummary,
    seo_title: input.seo_title ?? null,
    seo_description: input.seo_description ?? null,
    created_at_override: input.created_at ?? ts,
    updated_at_override: input.updated_at ?? input.created_at ?? ts
  });
}
function createBlog(store, input) {
  const ss = getShopifyStore(store);
  const existing = new Set(ss.blogs.all().map((b) => b.handle));
  const handle = uniqueHandle(input.handle ?? input.title, existing);
  return insertRow(ss.blogs, {
    handle,
    title: input.title,
    seo_title: input.seo_title ?? null,
    seo_description: input.seo_description ?? null
  });
}
function createArticle(store, input) {
  const ss = getShopifyStore(store);
  const existing = new Set(ss.articles.findBy("blog_id", input.blog_id).map((a) => a.handle));
  const handle = uniqueHandle(input.handle ?? input.title, existing);
  let imageMediaId = null;
  if (input.image_url) {
    const m = insertRow(ss.media, {
      product_id: null,
      kind: "IMAGE",
      url: input.image_url,
      alt: input.title,
      width: 1200,
      height: 675,
      position: 0,
      preview_url: input.image_url,
      sources: []
    });
    imageMediaId = m.id;
  }
  const content = input.content ?? (input.content_html ? input.content_html.replace(/<[^>]+>/g, " ").trim() : "");
  const contentHtml = input.content_html ?? (content ? `<p>${content}</p>` : "");
  const authorName = input.author_name ?? "Editorial";
  const authorSlug = authorName.toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.+|\.+$/g, "") || "editorial";
  const authorEmail = input.author_email ?? `${authorSlug}@emulate.local`;
  return insertRow(ss.articles, {
    blog_id: input.blog_id,
    handle,
    title: input.title,
    content,
    content_html: contentHtml,
    excerpt: input.excerpt ?? null,
    excerpt_html: input.excerpt_html ?? (input.excerpt ? `<p>${input.excerpt}</p>` : null),
    author_name: authorName,
    author_email: authorEmail,
    tags: input.tags ?? [],
    image_media_id: imageMediaId,
    seo_title: input.seo_title ?? null,
    seo_description: input.seo_description ?? null,
    published_at: input.published_at ?? nowIso(store)
  });
}
function isArticleVisibleOnStorefront(store, article) {
  return isAtOrBeforeNow(store, article.published_at);
}
function getVisibleStorefrontArticles(store, blogId) {
  const ss = getShopifyStore(store);
  const articles = blogId === void 0 ? ss.articles.all() : ss.articles.findBy("blog_id", blogId);
  return articles.filter((a) => isArticleVisibleOnStorefront(store, a));
}
function createMenu(store, input) {
  const ss = getShopifyStore(store);
  let nextItemId = 1e3 + ss.menus.all().length * 100;
  const buildNodes = (items) => items.map((item) => ({
    id: nextItemId++,
    title: item.title,
    type: item.type ?? inferMenuItemType(item.url),
    url_path: item.url,
    resource_gid: item.resource_gid ?? null,
    tags: item.tags ?? [],
    items: buildNodes(item.items ?? [])
  }));
  const existing = ss.menus.findOneBy("handle", input.handle);
  if (existing) {
    return updateRow(ss.menus, existing.id, {
      title: input.title,
      items: buildNodes(input.items)
    });
  }
  return insertRow(ss.menus, {
    handle: input.handle,
    title: input.title,
    items: buildNodes(input.items)
  });
}
function inferMenuItemType(url) {
  if (url === "/") return "FRONTPAGE";
  if (url.startsWith("/collections/")) return "COLLECTION";
  if (url === "/collections") return "COLLECTIONS";
  if (url.startsWith("/products/")) return "PRODUCT";
  if (url.startsWith("/pages/")) return "PAGE";
  if (url.startsWith("/blogs/")) return "BLOG";
  if (url.startsWith("/search")) return "SEARCH";
  return "HTTP";
}
function upsertMetafieldDefinition(store, input) {
  const ss = getShopifyStore(store);
  const nk = `${input.namespace}.${input.key}`;
  const existing = ss.metafieldDefinitions.findBy("owner_type", input.owner_type).find((d) => d.namespace_key === nk);
  if (existing) {
    updateRow(ss.metafieldDefinitions, existing.id, {
      type: input.type,
      storefront_access: input.storefront_access ?? existing.storefront_access
    });
    return;
  }
  insertRow(ss.metafieldDefinitions, {
    owner_type: input.owner_type,
    namespace_key: nk,
    namespace: input.namespace,
    key: input.key,
    type: input.type,
    storefront_access: input.storefront_access ?? "PUBLIC_READ"
  });
}
function setMetafield(store, input) {
  const ss = getShopifyStore(store);
  const nk = `${input.namespace}.${input.key}`;
  const existingDef = ss.metafieldDefinitions.findBy("owner_type", input.owner_type).find((d) => d.namespace_key === nk);
  if (existingDef) {
    if (input.storefront_access !== void 0 && existingDef.storefront_access !== input.storefront_access) {
      throw new Error(
        `Conflicting storefront_access for metafield definition '${input.owner_type}.${nk}': existing '${existingDef.storefront_access}' vs '${input.storefront_access}'.`
      );
    }
  } else {
    upsertMetafieldDefinition(store, {
      owner_type: input.owner_type,
      namespace: input.namespace,
      key: input.key,
      type: input.type,
      storefront_access: input.storefront_access ?? "PUBLIC_READ"
    });
  }
  const existing = ss.metafields.findBy("owner_gid", input.owner_gid).find((m) => m.namespace_key === nk);
  if (existing) {
    return updateRow(ss.metafields, existing.id, {
      type: input.type,
      value: input.value,
      description: input.description ?? existing.description
    });
  }
  return insertRow(ss.metafields, {
    owner_gid: input.owner_gid,
    namespace_key: nk,
    namespace: input.namespace,
    key: input.key,
    type: input.type,
    value: input.value,
    description: input.description ?? null
  });
}
function getStorefrontMetafield(store, ownerGid, ownerType, namespace, key) {
  const ss = getShopifyStore(store);
  const ns = namespace ?? "custom";
  const nk = `${ns}.${key}`;
  const def = ss.metafieldDefinitions.findBy("owner_type", ownerType).find((d) => d.namespace_key === nk);
  if (def && def.storefront_access !== "PUBLIC_READ") return null;
  return ss.metafields.findBy("owner_gid", ownerGid).find((m) => m.namespace_key === nk) ?? null;
}
function upsertMetaobjectDefinition(store, input) {
  const ss = getShopifyStore(store);
  const existing = ss.metaobjectDefinitions.findOneBy("type", input.type);
  if (existing) {
    updateRow(ss.metaobjectDefinitions, existing.id, {
      name: input.name ?? existing.name,
      field_keys: input.field_keys,
      storefront_access: input.storefront_access ?? existing.storefront_access,
      renderable: input.renderable ?? existing.renderable,
      online_store_url_handle: input.online_store_url_handle !== void 0 ? input.online_store_url_handle : existing.online_store_url_handle
    });
    return;
  }
  insertRow(ss.metaobjectDefinitions, {
    type: input.type,
    name: input.name ?? input.type,
    field_keys: input.field_keys,
    storefront_access: input.storefront_access ?? "PUBLIC_READ",
    // Renderable defaults on so seeds written before the capability existed keep publishing their
    // metaobjects to the sitemap; definitions opt out with an explicit `renderable: false`.
    renderable: input.renderable ?? true,
    online_store_url_handle: input.online_store_url_handle ?? null
  });
}
function upsertMetaobject(store, input) {
  const ss = getShopifyStore(store);
  const normalizedFields = {};
  for (const [k, v] of Object.entries(input.fields)) {
    if (typeof v === "string") {
      normalizedFields[k] = { type: "single_line_text_field", value: v };
    } else {
      normalizedFields[k] = { type: v.type ?? "single_line_text_field", value: v.value };
    }
  }
  if (!ss.metaobjectDefinitions.findOneBy("type", input.type)) {
    upsertMetaobjectDefinition(store, {
      type: input.type,
      field_keys: Object.keys(normalizedFields),
      storefront_access: input.storefront_access ?? "PUBLIC_READ"
    });
  }
  const ts = input.updated_at ?? nowIso(store);
  const existing = ss.metaobjects.findBy("type", input.type).find((m) => m.handle === input.handle);
  if (existing) {
    const updated = updateRow(ss.metaobjects, existing.id, {
      fields: normalizedFields,
      updated_at_override: ts
    });
    emitDomainEvent(store, {
      topic: "metaobjects/update",
      gid: formatGid("Metaobject", updated.id),
      before: existing,
      after: updated
    });
    return updated;
  }
  const created = insertRow(ss.metaobjects, {
    type: input.type,
    handle: input.handle,
    fields: normalizedFields,
    updated_at_override: ts
  });
  emitDomainEvent(store, {
    topic: "metaobjects/create",
    gid: formatGid("Metaobject", created.id),
    after: created
  });
  return created;
}
function getStorefrontMetaobjects(store, type) {
  const ss = getShopifyStore(store);
  const def = ss.metaobjectDefinitions.findOneBy("type", type);
  if (def && def.storefront_access !== "PUBLIC_READ") return [];
  return ss.metaobjects.findBy("type", type).sort((a, b) => a.id - b.id);
}
var SITEMAP_PAGE_SIZE = 250;
function getSitemapItems(store, type) {
  const ss = getShopifyStore(store);
  switch (type) {
    case "PRODUCT":
      return getVisibleStorefrontProducts(store).map((p) => ({
        handle: p.handle,
        title: p.title,
        updatedAt: p.updated_at_override
      }));
    case "COLLECTION":
      return getVisibleStorefrontCollections(store).map((c) => ({
        handle: c.handle,
        title: c.title,
        updatedAt: c.updated_at_override
      }));
    case "PAGE":
      return ss.pages.all().map((p) => ({
        handle: p.handle,
        title: p.title,
        updatedAt: p.updated_at_override
      }));
    case "BLOG":
      return ss.blogs.all().map((b) => ({
        handle: b.handle,
        title: b.title,
        updatedAt: b.updated_at
      }));
    case "ARTICLE":
      return getVisibleStorefrontArticles(store).map((a) => ({
        handle: a.handle,
        title: a.title,
        updatedAt: a.published_at
      }));
    case "METAOBJECT": {
      const items = [];
      for (const m of ss.metaobjects.all()) {
        const def = ss.metaobjectDefinitions.findOneBy("type", m.type);
        if (def && (def.storefront_access !== "PUBLIC_READ" || !def.renderable)) continue;
        items.push({
          handle: m.handle,
          title: m.handle,
          updatedAt: m.updated_at_override,
          type: m.type,
          onlineStoreUrlHandle: def?.online_store_url_handle ?? null
        });
      }
      return items;
    }
    default:
      return [];
  }
}
function getSitemapPage(store, type, page) {
  const all = getSitemapItems(store, type);
  if (page < 1) return { items: [], hasNextPage: false };
  const start = (page - 1) * SITEMAP_PAGE_SIZE;
  const slice = all.slice(start, start + SITEMAP_PAGE_SIZE);
  return {
    items: slice,
    hasNextPage: start + SITEMAP_PAGE_SIZE < all.length
  };
}
function getSitemapPagesCount(store, type) {
  const total = getSitemapItems(store, type).length;
  return total === 0 ? 0 : Math.ceil(total / SITEMAP_PAGE_SIZE);
}
var ALL_STOREFRONT_SCOPES = [
  "unauthenticated_read_product_listings",
  "unauthenticated_read_product_inventory",
  "unauthenticated_read_product_tags",
  "unauthenticated_read_collection_listings",
  "unauthenticated_read_product_pickup_locations",
  "unauthenticated_read_content",
  "unauthenticated_read_metaobjects",
  "unauthenticated_read_checkouts",
  "unauthenticated_write_checkouts",
  "unauthenticated_read_customers",
  "unauthenticated_write_customers",
  "unauthenticated_read_selling_plans"
];
function normalizeExchangeRates(raw, shopCurrency) {
  const out = {};
  if (!raw) return out;
  for (const [rawCode, value] of Object.entries(raw)) {
    const code = assertCurrencyCode(rawCode, `shopify.shop.exchange_rates.${rawCode}`);
    if (code === shopCurrency) continue;
    if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
      throw new Error(
        `Invalid exchange rate for '${code}' at shopify.shop.exchange_rates.${rawCode}; expected a positive number.`
      );
    }
    out[code] = value;
  }
  return out;
}
function buildPolicy(key, defaultHandle, defaultTitle, input) {
  if (!input) return void 0;
  const handle = input.handle ?? defaultHandle;
  return {
    id_suffix: input.id_suffix ?? key,
    handle,
    title: input.title ?? defaultTitle,
    body: input.body ?? "",
    url_path: input.url_path ?? `/policies/${handle}`
  };
}
function assertCurrencyCode(raw, fieldPath) {
  const code = raw.trim().toUpperCase();
  if (!/^[A-Z]{3}$/.test(code)) {
    throw new Error(`Invalid currency code '${raw}' at ${fieldPath}; expected a 3-letter ISO-4217 code.`);
  }
  return code;
}
function applyShopifySeed(store, _baseUrl, config) {
  const ss = getShopifyStore(store);
  setRuntimeSettings(store, {
    strictTokens: config.strict_tokens ?? config.strict ?? false,
    strictScopes: config.strict_scopes ?? config.strict ?? false,
    strictCoverage: config.strict_coverage ?? false,
    imageBaseUrl: config.image_base_url ?? null
  });
  const shopCfg = config.shop ?? {};
  const shopCurrency = assertCurrencyCode(shopCfg.currency ?? "USD", "shopify.shop.currency");
  const primaryLocale = (shopCfg.primary_locale ?? "EN").toUpperCase();
  const policies = {
    privacyPolicy: buildPolicy("privacy", "privacy-policy", "Privacy policy", shopCfg.policies?.privacyPolicy),
    refundPolicy: buildPolicy("refund", "refund-policy", "Refund policy", shopCfg.policies?.refundPolicy),
    shippingPolicy: buildPolicy("shipping", "shipping-policy", "Shipping policy", shopCfg.policies?.shippingPolicy),
    termsOfService: buildPolicy("terms", "terms-of-service", "Terms of service", shopCfg.policies?.termsOfService),
    termsOfSale: buildPolicy("terms-of-sale", "terms-of-sale", "Terms of sale", shopCfg.policies?.termsOfSale),
    legalNotice: buildPolicy("legal", "legal-notice", "Legal notice", shopCfg.policies?.legalNotice),
    contactInformation: buildPolicy(
      "contact",
      "contact-information",
      "Contact information",
      shopCfg.policies?.contactInformation
    )
  };
  const existingShop = ss.shops.all()[0];
  const shopPayload = {
    myshopify_domain: shopCfg.myshopify_domain ?? "emulate-shop.myshopify.com",
    name: shopCfg.name ?? "Emulate Shop",
    description: shopCfg.description ?? "Local Shopify storefront powered by emulate",
    currency: shopCurrency,
    exchange_rates: normalizeExchangeRates(shopCfg.exchange_rates, shopCurrency),
    money_format: shopCfg.money_format ?? "${{amount}}",
    primary_locale: primaryLocale,
    ships_to_countries: (shopCfg.ships_to_countries ?? ["US"]).map((c) => c.toUpperCase()),
    brand_slogan: shopCfg.brand_slogan ?? "Built for fast local testing",
    brand_short_description: shopCfg.brand_short_description ?? "Emulated Shopify store for dev and CI.",
    policies
  };
  if (existingShop) {
    updateRow(ss.shops, existingShop.id, shopPayload);
  } else {
    insertRow(ss.shops, shopPayload);
  }
  ensureStorefrontPublication(store);
  if (config.locations && config.locations.length > 0) {
    for (const loc of config.locations) {
      insertRow(ss.locations, {
        name: loc.name,
        active: loc.active ?? true,
        country_code: (loc.country_code ?? "US").toUpperCase(),
        city: loc.city ?? null
      });
    }
  } else {
    ensureDefaultLocation(store);
  }
  const markets = config.markets && config.markets.length > 0 ? config.markets : [
    {
      handle: "us",
      name: "United States",
      countries: ["US"],
      currency: shopCurrency,
      languages: [primaryLocale],
      primary: true
    }
  ];
  markets.forEach((m, idx) => {
    const existing = ss.markets.findOneBy("handle", m.handle);
    const marketRow = {
      handle: m.handle,
      name: m.name ?? m.handle.toUpperCase(),
      countries: m.countries.map((c) => c.toUpperCase()),
      currency: assertCurrencyCode(m.currency, `shopify.markets[${idx}].currency`),
      languages: (m.languages ?? [primaryLocale]).map((l) => l.toUpperCase()),
      primary: m.primary ?? idx === 0
    };
    if (existing) updateRow(ss.markets, existing.id, marketRow);
    else insertRow(ss.markets, marketRow);
  });
  if (config.metaobject_definitions) {
    for (const def of config.metaobject_definitions) {
      upsertMetaobjectDefinition(store, def);
    }
  }
  if (config.metaobjects) {
    for (const mo of config.metaobjects) {
      upsertMetaobject(store, mo);
    }
  }
  if (config.products) {
    for (const prodCfg of config.products) {
      const product = createProduct(store, prodCfg);
      if (prodCfg.metafields) {
        for (const mf of prodCfg.metafields) {
          setMetafield(store, {
            owner_gid: formatGid("Product", product.id),
            owner_type: "PRODUCT",
            namespace: mf.namespace,
            key: mf.key,
            type: mf.type ?? "single_line_text_field",
            value: mf.value,
            description: mf.description ?? null,
            storefront_access: mf.storefront_access ?? "PUBLIC_READ"
          });
        }
      }
    }
  }
  if (config.collections) {
    for (const colCfg of config.collections) {
      createCollection(store, colCfg);
    }
  }
  if (config.discounts) {
    for (const disc of config.discounts) {
      const kind = disc.kind ?? "PERCENTAGE";
      const numericVal = kind === "PERCENTAGE" ? Number(disc.value) : parseDecimalToMinorUnits(disc.value, shopCurrency);
      if (!Number.isFinite(numericVal) || numericVal < 0) {
        throw new Error(`Invalid discount value '${disc.value}' for code '${disc.code}'.`);
      }
      if (kind === "PERCENTAGE" && numericVal > 100) {
        throw new Error(`Percentage discount '${disc.code}' cannot exceed 100.`);
      }
      const minSub = disc.min_subtotal !== void 0 ? parseDecimalToMinorUnits(disc.min_subtotal, shopCurrency) : null;
      if (minSub !== null && minSub < 0) {
        throw new Error(`Invalid negative min_subtotal for discount '${disc.code}'.`);
      }
      const existing = ss.discounts.findOneBy("code", disc.code);
      const row = {
        code: disc.code,
        kind,
        value: numericVal,
        min_subtotal_minor: minSub,
        starts_at: disc.starts_at ?? null,
        ends_at: disc.ends_at ?? null,
        active: disc.active ?? true
      };
      if (existing) updateRow(ss.discounts, existing.id, row);
      else insertRow(ss.discounts, row);
    }
  }
  if (config.pages) {
    for (const pageCfg of config.pages) {
      createPage(store, pageCfg);
    }
  }
  if (config.blogs) {
    for (const blogCfg of config.blogs) {
      const blog = createBlog(store, blogCfg);
      if (blogCfg.articles) {
        for (const articleCfg of blogCfg.articles) {
          createArticle(store, { ...articleCfg, blog_id: blog.id });
        }
      }
    }
  }
  if (config.menus) {
    for (const menuCfg of config.menus) {
      createMenu(store, {
        handle: menuCfg.handle,
        title: menuCfg.title ?? menuCfg.handle,
        items: menuCfg.items
      });
    }
  }
  const tokens = config.storefront_tokens !== void 0 ? config.storefront_tokens : [
    {
      token: "shptka_emulate_public",
      kind: "sf_public",
      scopes: [...ALL_STOREFRONT_SCOPES]
    },
    {
      token: "shptka_emulate_private",
      kind: "sf_private",
      scopes: [...ALL_STOREFRONT_SCOPES]
    }
  ];
  for (const tok of tokens) {
    const existing = ss.accessTokens.findOneBy("token", tok.token);
    const row = {
      token: tok.token,
      app_id: tok.app_id ?? null,
      kind: tok.kind ?? "sf_public",
      scopes: tok.scopes ?? [...ALL_STOREFRONT_SCOPES],
      expires_at: tok.expires_at ?? null,
      revoked: false
    };
    if (existing) updateRow(ss.accessTokens, existing.id, row);
    else insertRow(ss.accessTokens, row);
  }
}
var TOKENLESS_RESTRICTED_FIELDS = /* @__PURE__ */ new Set([
  "QueryRoot.menu",
  "QueryRoot.metaobject",
  "QueryRoot.metaobjects",
  "QueryRoot.customer",
  "QueryRoot.productTags",
  "Product.tags",
  "Product.metafield",
  "Product.metafields",
  "ProductVariant.metafield",
  "ProductVariant.metafields",
  "Collection.metafield",
  "Collection.metafields",
  "Shop.metafield",
  "Shop.metafields",
  "Page.metafield",
  "Page.metafields",
  "Blog.metafield",
  "Blog.metafields",
  "Article.metafield",
  "Article.metafields",
  "Cart.metafield",
  "Cart.metafields"
]);
var REQUIRED_SCOPE_BY_COORDINATE = {
  "QueryRoot.product": "unauthenticated_read_product_listings",
  "QueryRoot.productByHandle": "unauthenticated_read_product_listings",
  "QueryRoot.products": "unauthenticated_read_product_listings",
  "QueryRoot.productTypes": "unauthenticated_read_product_listings",
  "QueryRoot.productRecommendations": "unauthenticated_read_product_listings",
  "QueryRoot.locations": "unauthenticated_read_product_pickup_locations",
  "Collection.products": "unauthenticated_read_product_listings",
  "ProductVariant.product": "unauthenticated_read_product_listings",
  "CartLine.merchandise": "unauthenticated_read_product_listings",
  "QueryRoot.collection": "unauthenticated_read_collection_listings",
  "QueryRoot.collectionByHandle": "unauthenticated_read_collection_listings",
  "QueryRoot.collections": "unauthenticated_read_collection_listings",
  "Product.collections": "unauthenticated_read_collection_listings",
  "QueryRoot.productTags": "unauthenticated_read_product_tags",
  "Product.tags": "unauthenticated_read_product_tags",
  "ProductVariant.quantityAvailable": "unauthenticated_read_product_inventory",
  "Product.totalInventory": "unauthenticated_read_product_inventory",
  "QueryRoot.menu": "unauthenticated_read_content",
  "QueryRoot.page": "unauthenticated_read_content",
  "QueryRoot.pageByHandle": "unauthenticated_read_content",
  "QueryRoot.pages": "unauthenticated_read_content",
  "QueryRoot.blog": "unauthenticated_read_content",
  "QueryRoot.blogByHandle": "unauthenticated_read_content",
  "QueryRoot.blogs": "unauthenticated_read_content",
  "QueryRoot.article": "unauthenticated_read_content",
  "QueryRoot.articles": "unauthenticated_read_content",
  "Blog.articles": "unauthenticated_read_content",
  "Blog.articleByHandle": "unauthenticated_read_content",
  "Article.blog": "unauthenticated_read_content",
  "QueryRoot.metaobject": "unauthenticated_read_metaobjects",
  "QueryRoot.metaobjects": "unauthenticated_read_metaobjects",
  "QueryRoot.cart": "unauthenticated_read_checkouts",
  "Mutation.cartCreate": "unauthenticated_write_checkouts",
  "Mutation.cartLinesAdd": "unauthenticated_write_checkouts",
  "Mutation.cartLinesUpdate": "unauthenticated_write_checkouts",
  "Mutation.cartLinesRemove": "unauthenticated_write_checkouts",
  "Mutation.cartDiscountCodesUpdate": "unauthenticated_write_checkouts",
  "Mutation.cartBuyerIdentityUpdate": "unauthenticated_write_checkouts",
  "Mutation.cartNoteUpdate": "unauthenticated_write_checkouts",
  "Mutation.cartAttributesUpdate": "unauthenticated_write_checkouts"
};
function authenticateStorefrontRequest(c, store) {
  const publicHeader = c.req.header("X-Shopify-Storefront-Access-Token");
  const privateHeader = c.req.header("Shopify-Storefront-Private-Token");
  const buyerIp = c.req.header("Shopify-Storefront-Buyer-IP") ?? null;
  if (publicHeader !== void 0 && privateHeader !== void 0) {
    return {
      ok: false,
      status: 400,
      message: "Provide either X-Shopify-Storefront-Access-Token or Shopify-Storefront-Private-Token, not both."
    };
  }
  const settings = getRuntimeSettings(store);
  const ss = getShopifyStore(store);
  if (publicHeader === void 0 && privateHeader === void 0) {
    return {
      ok: true,
      mode: "tokenless",
      token: null,
      scopes: settings.strictScopes ? /* @__PURE__ */ new Set() : new Set(ALL_STOREFRONT_SCOPES),
      buyerIp
    };
  }
  const isPrivate = privateHeader !== void 0;
  const rawToken = (isPrivate ? privateHeader : publicHeader).trim();
  if (!rawToken) {
    return {
      ok: false,
      status: 401,
      message: "Unauthorized"
    };
  }
  const expectedKind = isPrivate ? "sf_private" : "sf_public";
  const record = ss.accessTokens.findOneBy("token", rawToken);
  if (record) {
    if (record.kind !== expectedKind) {
      return {
        ok: false,
        status: 401,
        message: isPrivate ? "Token is not a valid Storefront private access token." : "Token is not a valid Storefront public access token."
      };
    }
    if (record.revoked) {
      return { ok: false, status: 401, message: "Access token has been revoked." };
    }
    if (record.expires_at && new Date(record.expires_at).getTime() <= nowMs(store)) {
      return { ok: false, status: 401, message: "Access token has expired." };
    }
    return {
      ok: true,
      mode: isPrivate ? "private" : "public",
      token: rawToken,
      scopes: new Set(record.scopes),
      buyerIp
    };
  }
  if (settings.strictTokens) {
    return {
      ok: false,
      status: 401,
      message: "Unauthorized"
    };
  }
  return {
    ok: true,
    mode: isPrivate ? "private" : "public",
    token: rawToken,
    scopes: settings.strictScopes ? /* @__PURE__ */ new Set() : new Set(ALL_STOREFRONT_SCOPES),
    buyerIp
  };
}
function checkStorefrontFieldAccess(auth, store, coordinate) {
  const settings = getRuntimeSettings(store);
  if (auth.mode === "tokenless" && settings.strictTokens && TOKENLESS_RESTRICTED_FIELDS.has(coordinate)) {
    return `Access denied for ${coordinate} field. Tokenless access does not permit this field.`;
  }
  if (settings.strictScopes) {
    const required = REQUIRED_SCOPE_BY_COORDINATE[coordinate];
    if (required && !auth.scopes.has(required)) {
      return `Access denied for ${coordinate} field. Required access: \`${required}\` access scope.`;
    }
  }
  return null;
}
var RESOURCE_SCOPE = {
  Product: "unauthenticated_read_product_listings",
  ProductVariant: "unauthenticated_read_product_listings",
  ProductOption: "unauthenticated_read_product_listings",
  ProductOptionValue: "unauthenticated_read_product_listings",
  Collection: "unauthenticated_read_collection_listings",
  Cart: "unauthenticated_read_checkouts",
  Menu: "unauthenticated_read_content",
  MenuItem: "unauthenticated_read_content",
  Page: "unauthenticated_read_content",
  Blog: "unauthenticated_read_content",
  Article: "unauthenticated_read_content",
  Metaobject: "unauthenticated_read_metaobjects"
};
var TOKENLESS_RESTRICTED_RESOURCES = /* @__PURE__ */ new Set(["Menu", "MenuItem", "Metaobject", "Customer"]);
function checkStorefrontResourceAccess(auth, store, resourceType) {
  const settings = getRuntimeSettings(store);
  if (auth.mode === "tokenless" && settings.strictTokens && TOKENLESS_RESTRICTED_RESOURCES.has(resourceType)) {
    return `Access denied for ${resourceType}. Tokenless access does not permit reading this resource.`;
  }
  if (settings.strictScopes) {
    const required = RESOURCE_SCOPE[resourceType];
    if (required && !auth.scopes.has(required)) {
      return `Access denied for ${resourceType}. Required access: \`${required}\` access scope.`;
    }
  }
  return null;
}
function selectOperation(document, operationName) {
  const operations = document.definitions.filter(
    (def) => def.kind === kinds_exports.OPERATION_DEFINITION
  );
  if (operations.length === 0) return null;
  if (operationName) {
    return operations.find((op) => op.name?.value === operationName) ?? null;
  }
  return operations.length === 1 ? operations[0] : null;
}
function resolveDirectiveArg(valueNode, operation, variables) {
  if (valueNode.kind === kinds_exports.ENUM || valueNode.kind === kinds_exports.STRING) {
    return valueNode.value;
  }
  if (valueNode.kind === kinds_exports.VARIABLE) {
    const varName = valueNode.name.value;
    if (variables && Object.prototype.hasOwnProperty.call(variables, varName)) {
      const raw = variables[varName];
      return typeof raw === "string" && raw.length > 0 ? raw : null;
    }
    const varDef = operation.variableDefinitions?.find((v) => v.variable.name.value === varName);
    if (varDef?.defaultValue) {
      if (varDef.defaultValue.kind === kinds_exports.ENUM || varDef.defaultValue.kind === kinds_exports.STRING) {
        return varDef.defaultValue.value;
      }
    }
  }
  return null;
}
function extractInContextDirective(operation, variables) {
  if (!operation?.directives) return { country: null, language: null };
  const dir = operation.directives.find((d) => d.name.value === "inContext");
  if (!dir?.arguments) return { country: null, language: null };
  let country = null;
  let language = null;
  for (const arg of dir.arguments) {
    if (arg.name.value === "country") {
      country = resolveDirectiveArg(arg.value, operation, variables);
    } else if (arg.name.value === "language") {
      language = resolveDirectiveArg(arg.value, operation, variables);
    }
  }
  return { country, language };
}
var MAX_LIST_ARGUMENT_LENGTH = 250;
var MAX_SCAN_NODES = 2e5;
var UNMEASURED = { length: null, weight: 0, error: null };
function chargeScanNode(budget) {
  budget.visited += 1;
  return budget.visited > MAX_SCAN_NODES ? "Input exceeds maximum complexity." : null;
}
function tooManyItems(length) {
  return {
    length: null,
    weight: 0,
    error: `The input array size of ${length} is greater than the maximum allowed of ${MAX_LIST_ARGUMENT_LENGTH}.`
  };
}
function walkJson(type, value, budget) {
  const nullable = getNullableType(type);
  if (value === null || value === void 0) return { length: 0, weight: 0, error: null };
  const overBudget2 = chargeScanNode(budget);
  if (overBudget2) return { length: null, weight: 0, error: overBudget2 };
  if (isListType(nullable)) {
    const items = Array.isArray(value) ? value : [value];
    if (items.length > MAX_LIST_ARGUMENT_LENGTH) return tooManyItems(items.length);
    let weight = items.length;
    for (const item of items) {
      const child = walkJson(nullable.ofType, item, budget);
      if (child.error) return child;
      weight += child.weight;
    }
    return { length: items.length, weight, error: null };
  }
  if (isInputObjectType(nullable) && typeof value === "object" && value !== null && !Array.isArray(value)) {
    const record = value;
    let weight = 0;
    for (const [name, field] of Object.entries(nullable.getFields())) {
      if (!Object.hasOwn(record, name)) continue;
      const child = walkJson(field.type, record[name], budget);
      if (child.error) return child;
      weight += child.weight;
    }
    return { length: null, weight, error: null };
  }
  return UNMEASURED;
}
function walkAst(type, node, varInfo, budget) {
  const nullable = getNullableType(type);
  if (node.kind === kinds_exports.NULL) return { length: 0, weight: 0, error: null };
  const overBudget2 = chargeScanNode(budget);
  if (overBudget2) return { length: null, weight: 0, error: overBudget2 };
  if (node.kind === kinds_exports.VARIABLE) {
    const known = varInfo.get(node.name.value);
    if (known) return known;
    return isListType(nullable) || isInputObjectType(nullable) ? { length: MAX_LIST_ARGUMENT_LENGTH, weight: MAX_LIST_ARGUMENT_LENGTH, error: null } : { length: 0, weight: 0, error: null };
  }
  if (isListType(nullable)) {
    if (node.kind === kinds_exports.LIST) {
      if (node.values.length > MAX_LIST_ARGUMENT_LENGTH) return tooManyItems(node.values.length);
      let weight = node.values.length;
      for (const item of node.values) {
        const child2 = walkAst(nullable.ofType, item, varInfo, budget);
        if (child2.error) return child2;
        weight += child2.weight;
      }
      return { length: node.values.length, weight, error: null };
    }
    const child = walkAst(nullable.ofType, node, varInfo, budget);
    if (child.error) return child;
    return { length: 1, weight: 1 + child.weight, error: null };
  }
  if (isInputObjectType(nullable) && node.kind === kinds_exports.OBJECT) {
    const fields = nullable.getFields();
    let weight = 0;
    for (const field of node.fields) {
      const fieldDef = fields[field.name.value];
      if (!fieldDef) continue;
      const child = walkAst(fieldDef.type, field.value, varInfo, budget);
      if (child.error) return child;
      weight += child.weight;
    }
    return { length: null, weight, error: null };
  }
  return UNMEASURED;
}
function scanVariableListSizes(schema, operation, variables) {
  const varInfo = /* @__PURE__ */ new Map();
  const budget = { visited: 0 };
  for (const def of operation.variableDefinitions ?? []) {
    const type = typeFromAST(schema, def.type);
    if (!type) continue;
    const name = def.variable.name.value;
    if (variables && Object.hasOwn(variables, name)) {
      const measure = walkJson(type, variables[name], budget);
      if (measure.error) return { error: measure.error, varInfo };
      varInfo.set(name, measure);
    } else if (def.defaultValue) {
      const measure = walkAst(type, def.defaultValue, varInfo, budget);
      if (measure.error) return { error: measure.error, varInfo };
      varInfo.set(name, measure);
    } else {
      varInfo.set(name, { length: 0, weight: 0, error: null });
    }
  }
  return { error: null, varInfo };
}
var MAX_RESPONSE_BYTES = 5242880;
var RESPONSE_BUDGET_MESSAGE = `Response size exceeds maximum allowed budget of ${MAX_RESPONSE_BYTES} bytes.`;
var RESPONSE_SERIALIZATION_MESSAGE = "Response contains a value that is not plain JSON.";
var MAX_RESPONSE_DEPTH = 100;
var UnsupportedResponseValueError = class extends Error {
  path;
  constructor(path, reason) {
    super(`${RESPONSE_SERIALIZATION_MESSAGE} Value at ${path} ${reason}.`);
    this.name = "UnsupportedResponseValueError";
    this.path = path;
  }
};
function jsonStringBytes(value, limit) {
  let bytes = 2;
  for (let index = 0; index < value.length; index++) {
    if (bytes > limit) return -1;
    const code = value.charCodeAt(index);
    if (code === 34 || code === 92) {
      bytes += 2;
    } else if (code < 32) {
      bytes += code === 8 || code === 9 || code === 10 || code === 12 || code === 13 ? 2 : 6;
    } else if (code < 128) {
      bytes += 1;
    } else if (code < 2048) {
      bytes += 2;
    } else if (code >= 55296 && code <= 56319) {
      const next = index + 1 < value.length ? value.charCodeAt(index + 1) : 0;
      if (next >= 56320 && next <= 57343) {
        bytes += 4;
        index += 1;
      } else {
        bytes += 6;
      }
    } else if (code >= 56320 && code <= 57343) {
      bytes += 6;
    } else {
      bytes += 3;
    }
  }
  return bytes > limit ? -1 : bytes;
}
function overBudget(counter) {
  return counter.total > counter.max;
}
function measureString(counter, value) {
  const bytes = jsonStringBytes(value, counter.max - counter.total);
  if (bytes < 0) {
    counter.total = counter.max + 1;
    return false;
  }
  counter.total += bytes;
  return !overBudget(counter);
}
function reject(path, reason) {
  throw new UnsupportedResponseValueError(path, reason);
}
function readDataValue(descriptor, path) {
  if (!("value" in descriptor)) {
    reject(path, "defines an accessor property");
  }
  return descriptor.value;
}
function findToJSONDescriptor(value) {
  let current = value;
  while (current !== null) {
    const descriptor = Object.getOwnPropertyDescriptor(current, "toJSON");
    if (descriptor) return descriptor;
    current = Object.getPrototypeOf(current);
  }
  return void 0;
}
function rejectToJSON(value, path) {
  const descriptor = findToJSONDescriptor(value);
  if (!descriptor) return;
  if (!("value" in descriptor) || typeof descriptor.value === "function") {
    reject(path, "defines a toJSON hook");
  }
}
function measureValue(counter, value, ancestors, depth, path) {
  if (overBudget(counter)) return false;
  if (depth > MAX_RESPONSE_DEPTH) {
    reject(path, `exceeds the maximum supported nesting depth of ${MAX_RESPONSE_DEPTH}`);
  }
  if (value === null) {
    counter.total += 4;
    return !overBudget(counter);
  }
  switch (typeof value) {
    case "string":
      return measureString(counter, value);
    case "number":
      if (!Number.isFinite(value)) reject(path, "contains a non-finite number");
      counter.total += String(value).length;
      return !overBudget(counter);
    case "boolean":
      counter.total += value ? 4 : 5;
      return !overBudget(counter);
    case "bigint":
      reject(path, "contains a bigint");
      break;
    case "undefined":
      reject(path, "contains undefined");
      break;
    case "function":
      reject(path, "contains a function");
      break;
    case "symbol":
      reject(path, "contains a symbol");
      break;
    case "object": {
      if (ancestors.has(value)) {
        reject(path, "contains a cycle");
      }
      rejectToJSON(value, path);
      ancestors.add(value);
      try {
        if (Array.isArray(value)) {
          if (Object.getPrototypeOf(value) !== Array.prototype) {
            reject(path, "is not a plain array");
          }
          counter.total += 2;
          if (overBudget(counter)) return false;
          for (let index = 0; index < value.length; index++) {
            if (index > 0) {
              counter.total += 1;
              if (overBudget(counter)) return false;
            }
            const key = String(index);
            const descriptor = Object.getOwnPropertyDescriptor(value, key);
            if (descriptor === void 0) {
              for (let cur = Object.getPrototypeOf(value); cur !== null; cur = Object.getPrototypeOf(cur)) {
                if (Object.getOwnPropertyDescriptor(cur, key) !== void 0) {
                  reject(`${path}[${index}]`, "inherits an array index from its prototype");
                }
              }
            }
            const item = descriptor === void 0 ? null : readDataValue(descriptor, `${path}[${index}]`);
            if (!measureValue(counter, item, ancestors, depth + 1, `${path}[${index}]`)) {
              return false;
            }
          }
          return true;
        }
        const proto = Object.getPrototypeOf(value);
        if (proto !== Object.prototype && proto !== null) {
          reject(path, "is not a plain object");
        }
        for (const symbol of Object.getOwnPropertySymbols(value)) {
          if (Object.prototype.propertyIsEnumerable.call(value, symbol)) {
            reject(path, "contains a symbol key");
          }
        }
        counter.total += 2;
        if (overBudget(counter)) return false;
        let first = true;
        for (const key of Object.keys(value)) {
          if (!first) {
            counter.total += 1;
            if (overBudget(counter)) return false;
          }
          first = false;
          if (!measureString(counter, key)) return false;
          counter.total += 1;
          if (overBudget(counter)) return false;
          const descriptor = Object.getOwnPropertyDescriptor(value, key);
          if (!descriptor) {
            reject(`${path}.${key}`, "is not reachable");
          }
          const item = readDataValue(descriptor, `${path}.${key}`);
          if (!measureValue(counter, item, ancestors, depth + 1, `${path}.${key}`)) return false;
        }
        return true;
      } finally {
        ancestors.delete(value);
      }
    }
    default:
      return true;
  }
}
function measureJsonBytesWithinBudget(value, maxBytes = MAX_RESPONSE_BYTES) {
  const counter = { total: 0, max: maxBytes };
  const ancestors = /* @__PURE__ */ new Set();
  return measureValue(counter, value, ancestors, 0, "response") ? counter.total : null;
}
var MAX_CACHED_DOCUMENTS = 256;
var MAX_CACHED_QUERY_BYTES = 65536;
var MAX_PARSE_TOKENS = 4e3;
var MAX_RAW_DEPTH = 20;
var MAX_RAW_FIELDS = 500;
var MAX_RAW_DEFINITIONS = 100;
var MAX_EXPANDED_DEPTH = 20;
var MAX_EXPANDED_FIELDS = 1500;
var MAX_EXPANDED_COST = 5e4;
var MAX_CARDINALITY = 250;
var validatedDocumentCache = /* @__PURE__ */ new Map();
function checkRawDocumentLimits(document) {
  if (document.definitions.length > MAX_RAW_DEFINITIONS) {
    return `Query document defines ${document.definitions.length} definitions, exceeding maximum of ${MAX_RAW_DEFINITIONS}.`;
  }
  let maxDepth = 0;
  let currentDepth = 0;
  let fieldCount = 0;
  visit(document, {
    SelectionSet: {
      enter() {
        currentDepth++;
        if (currentDepth > maxDepth) maxDepth = currentDepth;
      },
      leave() {
        currentDepth--;
      }
    },
    Field() {
      fieldCount++;
    }
  });
  if (maxDepth > MAX_RAW_DEPTH) {
    return `Query selection depth ${maxDepth} exceeds maximum allowed depth of ${MAX_RAW_DEPTH}.`;
  }
  if (fieldCount > MAX_RAW_FIELDS) {
    return `Query document selects ${fieldCount} fields, exceeding maximum allowed limit of ${MAX_RAW_FIELDS}.`;
  }
  return null;
}
function clampAdd(a, b, cap) {
  const sum = a + b;
  return sum > cap ? cap : sum;
}
function clampMul(a, b, cap) {
  const prod = a * b;
  return prod > cap ? cap : prod;
}
function resolveIntArg(args, names, operation, variables) {
  if (!args) return null;
  for (const name of names) {
    const arg = args.find((a) => a.name.value === name);
    if (!arg) continue;
    if (arg.value.kind === kinds_exports.INT) {
      const n = Number.parseInt(arg.value.value, 10);
      if (Number.isFinite(n) && n >= 0) return n;
    } else if (arg.value.kind === kinds_exports.VARIABLE) {
      const varName = arg.value.name.value;
      if (variables && Object.prototype.hasOwnProperty.call(variables, varName)) {
        const raw = variables[varName];
        if (typeof raw === "number" && Number.isFinite(raw) && raw >= 0) return Math.floor(raw);
      } else {
        const varDef = operation.variableDefinitions?.find((v) => v.variable.name.value === varName);
        if (varDef?.defaultValue?.kind === kinds_exports.INT) {
          const n = Number.parseInt(varDef.defaultValue.value, 10);
          if (Number.isFinite(n) && n >= 0) return n;
        }
      }
    }
  }
  return null;
}
function checkOperationComplexity(schema, document, operation, variables, varInfo) {
  const fragments = /* @__PURE__ */ new Map();
  for (const def of document.definitions) {
    if (def.kind === kinds_exports.FRAGMENT_DEFINITION) {
      fragments.set(def.name.value, def);
    }
  }
  const rootType = operation.operation === "mutation" ? schema.getMutationType() : operation.operation === "subscription" ? schema.getSubscriptionType() : schema.getQueryType();
  if (!rootType) return null;
  const memo = /* @__PURE__ */ new Map();
  const visiting = /* @__PURE__ */ new Set();
  const fieldCap = MAX_EXPANDED_FIELDS + 1;
  const costCap = MAX_EXPANDED_COST + 1;
  const depthCap = MAX_EXPANDED_DEPTH + 1;
  const budget = { visited: 0 };
  let listError = null;
  function fieldMultiplier(parentType, fieldNode, fieldReturnType, hasConnectionArgs, resultLength) {
    if (!fieldNode.selectionSet) return 1;
    if (hasConnectionArgs) {
      const explicit = resolveIntArg(fieldNode.arguments, ["first", "last"], operation, variables);
      return Math.max(1, Math.min(explicit ?? 10, MAX_CARDINALITY));
    }
    if (fieldReturnType && isListType(fieldReturnType)) {
      if (parentType && parentType.name.endsWith("Connection")) {
        return 1;
      }
      return resultLength !== null ? Math.max(1, Math.min(resultLength, MAX_LIST_ARGUMENT_LENGTH)) : 5;
    }
    return 1;
  }
  function analyzeSelectionSet(selectionSet, parentType) {
    let maxDepth = 0;
    let expandedFields = 0;
    let expandedCost = 0;
    const fieldMap = parentType && (isObjectType(parentType) || isInterfaceType(parentType)) ? parentType.getFields() : void 0;
    for (const sel of selectionSet.selections) {
      if (sel.kind === kinds_exports.FIELD) {
        const fieldName = sel.name.value;
        const fieldDef = fieldName === "__schema" && parentType === schema.getQueryType() ? SchemaMetaFieldDef : fieldName === "__type" && parentType === schema.getQueryType() ? TypeMetaFieldDef : fieldMap?.[fieldName];
        const unwrapped = fieldDef ? getNullableType(fieldDef.type) : void 0;
        const childNamedType = fieldDef ? getNamedType(fieldDef.type) : void 0;
        const hasConnectionArgs = Boolean(fieldDef?.args.some((a) => a.name === "first" || a.name === "last"));
        let argWeight = 0;
        let resultLength = null;
        if (fieldDef) {
          for (const arg of sel.arguments ?? []) {
            const argDef = fieldDef.args.find((a) => a.name === arg.name.value);
            if (!argDef) continue;
            const measure = walkAst(argDef.type, arg.value, varInfo, budget);
            if (measure.error) {
              listError = measure.error;
              return { maxDepth: depthCap, expandedFields: fieldCap, expandedCost: costCap };
            }
            argWeight = clampAdd(argWeight, measure.weight, costCap);
            if (arg.name.value === "ids" || arg.name.value === "identifiers") {
              resultLength = measure.length;
            }
          }
        }
        let child = { maxDepth: 0, expandedFields: 0, expandedCost: 0 };
        if (sel.selectionSet) {
          child = analyzeSelectionSet(sel.selectionSet, childNamedType);
          if (listError) return { maxDepth: depthCap, expandedFields: fieldCap, expandedCost: costCap };
        }
        const mult = fieldMultiplier(parentType, sel, unwrapped, hasConnectionArgs, resultLength);
        const depth = Math.min(depthCap, 1 + child.maxDepth);
        if (depth > maxDepth) maxDepth = depth;
        expandedFields = clampAdd(expandedFields, clampAdd(1, child.expandedFields, fieldCap), fieldCap);
        const weighted = clampMul(mult, child.expandedCost, costCap);
        expandedCost = clampAdd(expandedCost, clampAdd(1 + argWeight, weighted, costCap), costCap);
      } else if (sel.kind === kinds_exports.INLINE_FRAGMENT) {
        const targetType = sel.typeCondition ? schema.getType(sel.typeCondition.name.value) : parentType;
        const child = analyzeSelectionSet(sel.selectionSet, targetType);
        if (child.maxDepth > maxDepth) maxDepth = child.maxDepth;
        expandedFields = clampAdd(expandedFields, child.expandedFields, fieldCap);
        expandedCost = clampAdd(expandedCost, child.expandedCost, costCap);
      } else if (sel.kind === kinds_exports.FRAGMENT_SPREAD) {
        const fragName = sel.name.value;
        let child = memo.get(fragName);
        if (!child) {
          if (visiting.has(fragName)) {
            return { maxDepth: depthCap, expandedFields: fieldCap, expandedCost: costCap };
          }
          const frag = fragments.get(fragName);
          if (!frag) continue;
          visiting.add(fragName);
          const fragType = schema.getType(frag.typeCondition.name.value);
          child = analyzeSelectionSet(frag.selectionSet, fragType);
          visiting.delete(fragName);
          memo.set(fragName, child);
        }
        if (child.maxDepth > maxDepth) maxDepth = child.maxDepth;
        expandedFields = clampAdd(expandedFields, child.expandedFields, fieldCap);
        expandedCost = clampAdd(expandedCost, child.expandedCost, costCap);
      }
    }
    return { maxDepth, expandedFields, expandedCost };
  }
  const stats = analyzeSelectionSet(operation.selectionSet, rootType);
  if (listError) {
    return listError;
  }
  if (stats.maxDepth > MAX_EXPANDED_DEPTH) {
    return `Expanded query depth exceeds maximum allowed depth of ${MAX_EXPANDED_DEPTH}.`;
  }
  if (stats.expandedFields > MAX_EXPANDED_FIELDS) {
    return `Expanded query field count exceeds maximum allowed limit of ${MAX_EXPANDED_FIELDS}.`;
  }
  if (stats.expandedCost > MAX_EXPANDED_COST) {
    return `Expanded query cost exceeds maximum allowed budget of ${MAX_EXPANDED_COST}.`;
  }
  return null;
}
async function executeShopifyGraphQL(options) {
  const { schema, payload, buildContext, implementedFieldsByType } = options;
  let document = validatedDocumentCache.get(payload.query);
  if (!document) {
    try {
      document = parse(payload.query, { maxTokens: MAX_PARSE_TOKENS });
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      const isTokenLimit = /Syntax Error: Document contains more that|maxTokens|more than \d+ tokens/i.test(message);
      return {
        errors: [
          {
            message,
            extensions: { code: isTokenLimit ? "MAX_COMPLEXITY_EXCEEDED" : "PARSE_ERROR" }
          }
        ]
      };
    }
    const rawLimitErr = checkRawDocumentLimits(document);
    if (rawLimitErr) {
      return {
        errors: [
          {
            message: rawLimitErr,
            extensions: { code: "MAX_COMPLEXITY_EXCEEDED" }
          }
        ]
      };
    }
    const validationErrors = validate(schema, document);
    if (validationErrors.length > 0) {
      return {
        errors: validationErrors.map((err) => ({
          message: err.message,
          ...err.locations ? { locations: err.locations } : {},
          extensions: { code: "VALIDATION_ERROR" }
        }))
      };
    }
    if (Buffer.byteLength(payload.query, "utf8") <= MAX_CACHED_QUERY_BYTES) {
      if (validatedDocumentCache.size >= MAX_CACHED_DOCUMENTS) {
        const oldestKey = validatedDocumentCache.keys().next().value;
        if (oldestKey !== void 0) validatedDocumentCache.delete(oldestKey);
      }
      validatedDocumentCache.set(payload.query, document);
    }
  }
  const operation = selectOperation(document, payload.operationName);
  if (!operation) {
    return {
      errors: [
        {
          message: payload.operationName ? `Unknown operation named "${payload.operationName}".` : "Must provide operation name if query contains multiple operations.",
          extensions: { code: "VALIDATION_ERROR" }
        }
      ]
    };
  }
  const variableScan = scanVariableListSizes(schema, operation, payload.variables);
  if (variableScan.error) {
    return {
      errors: [
        {
          message: variableScan.error,
          extensions: { code: "MAX_COMPLEXITY_EXCEEDED" }
        }
      ]
    };
  }
  const complexityErr = checkOperationComplexity(schema, document, operation, payload.variables, variableScan.varInfo);
  if (complexityErr) {
    return {
      errors: [
        {
          message: complexityErr,
          extensions: { code: "MAX_COMPLEXITY_EXCEEDED" }
        }
      ]
    };
  }
  const inContext = extractInContextDirective(operation, payload.variables);
  const contextValue = buildContext(inContext);
  const contextExtensions = inContext.country !== null || inContext.language !== null ? { context: { country: contextValue.locale.country, language: contextValue.locale.language } } : {};
  if (implementedFieldsByType && getRuntimeSettings(contextValue.store).strictCoverage) {
    const fragmentMap = /* @__PURE__ */ new Map();
    for (const def of document.definitions) {
      if (def.kind === kinds_exports.FRAGMENT_DEFINITION) {
        fragmentMap.set(def.name.value, def);
      }
    }
    const reachable = /* @__PURE__ */ new Set();
    const collectSpreads = (node) => {
      visit(node, {
        FragmentSpread(spread) {
          const name = spread.name.value;
          if (reachable.has(name)) return;
          reachable.add(name);
          const target = fragmentMap.get(name);
          if (target) collectSpreads(target);
        }
      });
    };
    collectSpreads(operation);
    const scopedDocument = {
      kind: kinds_exports.DOCUMENT,
      definitions: [
        operation,
        ...Array.from(reachable).map((name) => fragmentMap.get(name)).filter((def) => Boolean(def))
      ]
    };
    const typeInfo = new TypeInfo(schema);
    const missing = [];
    visit(
      scopedDocument,
      visitWithTypeInfo(typeInfo, {
        Field(node) {
          const fieldName = node.name.value;
          if (fieldName.startsWith("__")) return;
          const parentType = typeInfo.getParentType();
          if (!parentType) return;
          const allowed = implementedFieldsByType.get(parentType.name);
          if (!allowed) return;
          if (!allowed.has(fieldName)) {
            missing.push(`${parentType.name}.${fieldName}`);
          }
        }
      })
    );
    if (missing.length > 0) {
      const unique = Array.from(new Set(missing)).sort();
      return {
        errors: unique.map((coord) => ({
          message: `Field '${coord}' is not implemented by the Shopify emulator.`,
          extensions: { code: "NOT_IMPLEMENTED", field: coord }
        })),
        extensions: {
          ...contextExtensions,
          emulate: { unimplemented: unique }
        }
      };
    }
  }
  const result = await execute({
    schema,
    document,
    contextValue,
    variableValues: payload.variables,
    operationName: payload.operationName ?? void 0
  });
  if (contextValue.responseBudgetExhausted || contextValue.responseBytes > MAX_RESPONSE_BYTES) {
    return {
      errors: [
        {
          message: RESPONSE_BUDGET_MESSAGE,
          extensions: { code: "MAX_COMPLEXITY_EXCEEDED" }
        }
      ]
    };
  }
  const formatted = {};
  if (result.data !== void 0) {
    formatted.data = result.data;
  }
  if (result.errors && result.errors.length > 0) {
    formatted.errors = result.errors.map((err) => ({
      message: err.message,
      ...err.locations ? { locations: err.locations } : {},
      ...err.path ? { path: err.path } : {},
      ...err.extensions && Object.keys(err.extensions).length > 0 ? { extensions: err.extensions } : {}
    }));
  }
  const extensions = { ...contextExtensions };
  if (contextValue.unimplemented.size > 0) {
    extensions.emulate = {
      unimplemented: Array.from(contextValue.unimplemented).sort()
    };
  }
  if (Object.keys(extensions).length > 0) {
    formatted.extensions = extensions;
  }
  return formatted;
}
var MAX_RUNTIME_RESOLVER_CALLS = 15e3;
var MAX_RUNTIME_WORK_UNITS = 2e6;
function chargeWork(ctx, units) {
  if (!Number.isFinite(units) || units <= 0) return;
  ctx.workUnits += Math.ceil(units);
  if (ctx.workUnits > MAX_RUNTIME_WORK_UNITS) {
    throw new GraphQLError(`Query execution exceeded maximum work budget of ${MAX_RUNTIME_WORK_UNITS}.`, {
      extensions: { code: "MAX_COMPLEXITY_EXCEEDED" }
    });
  }
}
function chargeResponseString(ctx, value) {
  ensureResponseBudget(ctx);
  let bytes = 0;
  if (typeof value === "string") {
    bytes = Buffer.byteLength(value, "utf8");
  } else if (Array.isArray(value)) {
    for (const item of value) {
      if (typeof item === "string") bytes += Buffer.byteLength(item, "utf8");
    }
  }
  if (bytes <= 0) return;
  ctx.responseBytes = (ctx.responseBytes ?? 0) + bytes;
  if (ctx.responseBytes > MAX_RESPONSE_BYTES) throwResponseBudgetExhausted(ctx);
}
function ensureResponseBudget(ctx) {
  if (ctx.responseBudgetExhausted || (ctx.responseBytes ?? 0) > MAX_RESPONSE_BYTES) {
    throwResponseBudgetExhausted(ctx);
  }
}
function throwResponseBudgetExhausted(ctx) {
  ctx.responseBudgetExhausted = true;
  throw new GraphQLError(RESPONSE_BUDGET_MESSAGE, {
    extensions: { code: "MAX_COMPLEXITY_EXCEEDED" }
  });
}
function chargeResolverCall(context) {
  context.resolverCalls += 1;
  if (context.resolverCalls > MAX_RUNTIME_RESOLVER_CALLS) {
    throw new GraphQLError(`Query execution exceeded maximum resolver call budget of ${MAX_RUNTIME_RESOLVER_CALLS}.`, {
      extensions: { code: "MAX_COMPLEXITY_EXCEEDED" }
    });
  }
}
var EMPTY_CONNECTION = {
  edges: [],
  nodes: [],
  pageInfo: {
    hasNextPage: false,
    hasPreviousPage: false,
    startCursor: null,
    endCursor: null
  }
};
function attachResolvers(schema, options) {
  const { resolvers, typeResolvers: typeResolvers2 } = options;
  const typeMap = schema.getTypeMap();
  const mutationTypeName = schema.getMutationType()?.name ?? "Mutation";
  for (const [typeName, type] of Object.entries(typeMap)) {
    if (typeName.startsWith("__")) continue;
    if (type instanceof GraphQLUnionType || type instanceof GraphQLInterfaceType) {
      const resolveType = typeResolvers2[typeName];
      if (resolveType) {
        type.resolveType = resolveType;
      }
      continue;
    }
    if (!(type instanceof GraphQLObjectType)) continue;
    const typeResolversForObj = resolvers[typeName] ?? {};
    const fields = type.getFields();
    for (const [fieldName, field] of Object.entries(fields)) {
      const coordinate = `${typeName}.${fieldName}`;
      const explicit = typeResolversForObj[fieldName];
      if (explicit) {
        field.resolve = (source, args, context, info) => {
          ensureResponseBudget(context);
          chargeResolverCall(context);
          const denied = checkStorefrontFieldAccess(context.auth, context.store, coordinate);
          if (denied) {
            throw new GraphQLError(denied, {
              extensions: { code: "ACCESS_DENIED" }
            });
          }
          const value = explicit(source, args, context, info);
          chargeResponseString(context, value);
          return value;
        };
        continue;
      }
      if (typeName === mutationTypeName) {
        field.resolve = (_source, _args, context) => {
          ensureResponseBudget(context);
          chargeResolverCall(context);
          context.unimplemented.add(coordinate);
          recordCoverageHit(context.store, coordinate, "not_implemented_error");
          throw new GraphQLError(`Mutation '${coordinate}' is not implemented by the Shopify emulator.`, {
            extensions: { code: "NOT_IMPLEMENTED", field: coordinate }
          });
        };
        continue;
      }
      field.resolve = (source, _args, context) => {
        ensureResponseBudget(context);
        chargeResolverCall(context);
        const denied = checkStorefrontFieldAccess(context.auth, context.store, coordinate);
        if (denied) {
          throw new GraphQLError(denied, {
            extensions: { code: "ACCESS_DENIED" }
          });
        }
        if (source !== null && source !== void 0 && typeof source === "object") {
          if (Object.prototype.hasOwnProperty.call(source, fieldName)) {
            const value = source[fieldName];
            chargeResponseString(context, value);
            return value;
          }
        }
        const settings = getRuntimeSettings(context.store);
        context.unimplemented.add(coordinate);
        if (settings.strictCoverage) {
          recordCoverageHit(context.store, coordinate, "not_implemented_error");
          throw new GraphQLError(`Field '${coordinate}' is not implemented by the Shopify emulator.`, {
            extensions: { code: "NOT_IMPLEMENTED", field: coordinate }
          });
        }
        const returnType = field.type;
        if (!isNonNullType(returnType)) {
          recordCoverageHit(context.store, coordinate, "unimplemented_nullable");
          return null;
        }
        const inner = returnType.ofType;
        if (isListType(inner)) {
          recordCoverageHit(context.store, coordinate, "unimplemented_list");
          return [];
        }
        if (isObjectType(inner) && inner.name.endsWith("Connection")) {
          recordCoverageHit(context.store, coordinate, "unimplemented_list");
          return EMPTY_CONNECTION;
        }
        recordCoverageHit(context.store, coordinate, "not_implemented_error");
        throw new GraphQLError(`Non-null field '${coordinate}' is not implemented by the Shopify emulator.`, {
          extensions: { code: "NOT_IMPLEMENTED", field: coordinate }
        });
      };
    }
  }
}
function parseLiteral(ast) {
  switch (ast.kind) {
    case kinds_exports.STRING:
    case kinds_exports.BOOLEAN:
      return ast.value;
    case kinds_exports.INT:
      return Number.parseInt(ast.value, 10);
    case kinds_exports.FLOAT:
      return Number.parseFloat(ast.value);
    case kinds_exports.NULL:
      return null;
    case kinds_exports.OBJECT: {
      const obj = {};
      for (const f of ast.fields) {
        obj[f.name.value] = parseLiteral(f.value);
      }
      return obj;
    }
    case kinds_exports.LIST:
      return ast.values.map(parseLiteral);
    default:
      return void 0;
  }
}
function attachShopifyScalars(schema) {
  const decimal = schema.getType("Decimal");
  if (decimal instanceof GraphQLScalarType) {
    decimal.serialize = (value) => {
      if (typeof value !== "string") {
        throw new Error(`Decimal scalar must be serialized from a string, received ${typeof value}`);
      }
      if (!/^-?\d+(?:\.\d+)?$/.test(value)) {
        throw new Error(`Invalid Decimal string value '${value}'`);
      }
      return value;
    };
    decimal.parseValue = (value) => {
      if (typeof value === "string") return value;
      if (typeof value === "number" && Number.isFinite(value)) return String(value);
      throw new Error(`Invalid Decimal input '${String(value)}'`);
    };
  }
  const unsignedInt64 = schema.getType("UnsignedInt64");
  if (unsignedInt64 instanceof GraphQLScalarType) {
    unsignedInt64.serialize = (value) => {
      if (typeof value === "string") return value;
      if (typeof value === "number" && Number.isInteger(value) && value >= 0) return String(value);
      throw new Error(`Invalid UnsignedInt64 value '${String(value)}'`);
    };
  }
  for (const name of ["URL", "DateTime", "HTML", "Color"]) {
    const scalar = schema.getType(name);
    if (scalar instanceof GraphQLScalarType) {
      scalar.serialize = (value) => {
        if (typeof value !== "string") {
          throw new Error(`${name} scalar must be a string, received ${typeof value}`);
        }
        return value;
      };
    }
  }
  const jsonScalar = schema.getType("JSON");
  if (jsonScalar instanceof GraphQLScalarType) {
    jsonScalar.serialize = (value) => value;
    jsonScalar.parseValue = (value) => value;
    jsonScalar.parseLiteral = (ast) => parseLiteral(ast);
  }
}
var MAX_PAGE_SIZE = 250;
function compareOrderTuples(a, b) {
  const length = Math.min(a.length, b.length);
  for (let i = 0; i < length; i++) {
    const left = a[i];
    const right = b[i];
    if (typeof left === "number" && typeof right === "number") {
      if (left !== right) return left - right;
    } else {
      const leftText = String(left);
      const rightText = String(right);
      if (leftText !== rightText) return leftText < rightText ? -1 : 1;
    }
  }
  return a.length - b.length;
}
function compareTextOrderTuples(a, b) {
  const length = Math.min(a.length, b.length);
  for (let i = 0; i < length; i++) {
    const left = a[i];
    const right = b[i];
    if (typeof left === "number" && typeof right === "number") {
      if (left !== right) return left - right;
    } else {
      const comparison = String(left).localeCompare(String(right));
      if (comparison !== 0) return comparison;
    }
  }
  return a.length - b.length;
}
function encodeKeysetCursor(key, order, descending) {
  const payload = { v: 1, k: key };
  if (order && order.length > 0) {
    payload.o = [...order];
    payload.d = descending ? 1 : 0;
  }
  return Buffer.from(JSON.stringify(payload), "utf8").toString("base64");
}
var MAX_CURSOR_LENGTH = 4096;
var MAX_ORDER_TUPLE_LENGTH = 8;
function invalidCursor() {
  throw new Error("Invalid cursor");
}
function isOrderValue(value) {
  return typeof value === "string" || typeof value === "number" && Number.isFinite(value);
}
function decodeCursor(cursor) {
  if (cursor.length > MAX_CURSOR_LENGTH) invalidCursor();
  let parsed;
  try {
    parsed = JSON.parse(Buffer.from(cursor, "base64").toString("utf8"));
  } catch {
    invalidCursor();
  }
  if (!parsed || typeof parsed !== "object") invalidCursor();
  const payload = parsed;
  if (payload.v !== 1 || typeof payload.k !== "string" || payload.k.length === 0) invalidCursor();
  let order = null;
  if (payload.o !== void 0) {
    const candidate = payload.o;
    if (!Array.isArray(candidate) || candidate.length === 0 || candidate.length > MAX_ORDER_TUPLE_LENGTH) {
      invalidCursor();
    }
    if (!candidate.every(isOrderValue)) invalidCursor();
    order = candidate;
  }
  if (payload.d !== void 0 && payload.d !== 0 && payload.d !== 1) invalidCursor();
  if (order !== null && payload.d === void 0) invalidCursor();
  return {
    key: payload.k,
    order,
    descending: payload.d === void 0 ? null : payload.d === 1
  };
}
function defaultCompareKeys(a, b) {
  if (/^\d+$/.test(a) && /^\d+$/.test(b)) {
    return Number(a) - Number(b);
  }
  return a < b ? -1 : a > b ? 1 : 0;
}
function paginateKeyset(items, args, keyOf, options = {}) {
  const hasFirst = args.first !== void 0 && args.first !== null;
  const hasLast = args.last !== void 0 && args.last !== null;
  if (hasFirst && hasLast) {
    throw new Error("Cannot provide both 'first' and 'last' arguments on a connection.");
  }
  const requireLimit = options.requireLimit ?? true;
  if (!hasFirst && !hasLast && requireLimit) {
    throw new Error("You must provide one of 'first' or 'last' arguments on this connection.");
  }
  if (hasFirst) {
    if (!Number.isInteger(args.first) || args.first < 0) {
      throw new Error("Argument 'first' must be a non-negative integer.");
    }
    if (args.first > MAX_PAGE_SIZE) {
      throw new Error(`Requesting ${args.first} records exceeds the maximum allowed limit of ${MAX_PAGE_SIZE}.`);
    }
  }
  if (hasLast) {
    if (!Number.isInteger(args.last) || args.last < 0) {
      throw new Error("Argument 'last' must be a non-negative integer.");
    }
    if (args.last > MAX_PAGE_SIZE) {
      throw new Error(`Requesting ${args.last} records exceeds the maximum allowed limit of ${MAX_PAGE_SIZE}.`);
    }
  }
  const keys = items.map(keyOf);
  const order = options.order;
  const orderValues = order ? items.map((item) => order.valuesOf(item)) : null;
  const compareValues = order?.compareValues ?? compareOrderTuples;
  const compare = options.compareKeys ?? defaultCompareKeys;
  const afterCursor = args.after !== void 0 && args.after !== null ? decodeCursor(args.after) : null;
  const beforeCursor = args.before !== void 0 && args.before !== null ? decodeCursor(args.before) : null;
  const isDescending = order ? order.direction === "desc" : keys.length >= 2 && compare(keys[0], keys[keys.length - 1]) > 0;
  const cursorDescending = order ? (order.cursorDirection ?? order.direction) === "desc" : isDescending;
  for (const cursor of [afterCursor, beforeCursor]) {
    if (cursor?.order && cursor.descending !== null && cursor.descending !== cursorDescending) {
      invalidCursor();
    }
    if (cursor?.order && orderValues && orderValues.length > 0) {
      const expected = orderValues[0];
      if (cursor.order.length !== expected.length) invalidCursor();
      for (let index = 0; index < expected.length; index++) {
        if (typeof cursor.order[index] !== typeof expected[index]) invalidCursor();
      }
    }
  }
  const isAfter = (k, target) => isDescending ? compare(k, target) < 0 : compare(k, target) > 0;
  const isAtOrAfter = (k, target) => isDescending ? compare(k, target) <= 0 : compare(k, target) >= 0;
  const isAfterOrder = (values, target) => isDescending ? compareValues(values, target) < 0 : compareValues(values, target) > 0;
  const isAtOrAfterOrder = (values, target) => isDescending ? compareValues(values, target) <= 0 : compareValues(values, target) >= 0;
  let start = 0;
  let end = items.length;
  if (afterCursor) {
    if (orderValues && afterCursor.order) {
      const nextIdx = orderValues.findIndex((values) => isAfterOrder(values, afterCursor.order));
      start = nextIdx === -1 ? items.length : nextIdx;
    } else {
      const idx = keys.indexOf(afterCursor.key);
      if (idx !== -1) {
        start = idx + 1;
      } else {
        const nextIdx = keys.findIndex((k) => isAfter(k, afterCursor.key));
        start = nextIdx === -1 ? items.length : nextIdx;
      }
    }
  }
  if (beforeCursor) {
    if (orderValues && beforeCursor.order) {
      const nextIdx = orderValues.findIndex((values) => isAtOrAfterOrder(values, beforeCursor.order));
      if (nextIdx !== -1) end = Math.min(end, nextIdx);
    } else {
      const idx = keys.indexOf(beforeCursor.key);
      if (idx !== -1) {
        end = Math.min(end, idx);
      } else {
        const nextIdx = keys.findIndex((k) => isAtOrAfter(k, beforeCursor.key));
        if (nextIdx !== -1) end = Math.min(end, nextIdx);
      }
    }
  }
  if (start > end) {
    start = end;
  }
  let sliceStart = start;
  let sliceEnd = end;
  let hasNextPage = false;
  let hasPreviousPage = false;
  if (hasFirst) {
    const limit = args.first;
    sliceEnd = Math.min(end, start + limit);
    hasNextPage = sliceEnd < end;
    hasPreviousPage = start > 0;
  } else if (hasLast) {
    const limit = args.last;
    sliceStart = Math.max(start, end - limit);
    hasPreviousPage = sliceStart > start;
    hasNextPage = end < items.length;
  } else {
    const limit = Math.min(options.defaultLimit ?? MAX_PAGE_SIZE, MAX_PAGE_SIZE);
    sliceEnd = Math.min(end, start + limit);
    hasNextPage = sliceEnd < end;
    hasPreviousPage = start > 0;
  }
  const slice = items.slice(sliceStart, sliceEnd);
  const edges = slice.map((node, offset) => ({
    cursor: encodeKeysetCursor(keys[sliceStart + offset], orderValues?.[sliceStart + offset], cursorDescending),
    node
  }));
  return {
    edges,
    nodes: slice,
    pageInfo: {
      hasNextPage,
      hasPreviousPage,
      startCursor: edges[0]?.cursor ?? null,
      endCursor: edges[edges.length - 1]?.cursor ?? null
    }
  };
}
function tagProduct(entity) {
  return { __kind: "Product", entity };
}
function tagVariant(entity, pricingOverride) {
  return { __kind: "ProductVariant", entity, pricingOverride: pricingOverride ?? null };
}
function tagOption(entity) {
  return { __kind: "ProductOption", entity };
}
function tagOptionValue(entity) {
  return { __kind: "ProductOptionValue", entity };
}
function tagCollection(entity) {
  return { __kind: "Collection", entity };
}
function tagCart(entity) {
  return { __kind: "Cart", entity };
}
function tagMedia(entity) {
  const kind = entity.kind === "VIDEO" ? "Video" : entity.kind === "EXTERNAL_VIDEO" ? "ExternalVideo" : entity.kind === "MODEL_3D" ? "Model3d" : "MediaImage";
  return { __kind: kind, entity };
}
function tagPage(entity) {
  return { __kind: "Page", entity };
}
function tagBlog(entity) {
  return { __kind: "Blog", entity };
}
function tagArticle(entity) {
  return { __kind: "Article", entity };
}
function tagMenu(entity) {
  return { __kind: "Menu", entity };
}
function tagMenuItem(entity) {
  return { __kind: "MenuItem", entity };
}
function tagMetaobject(entity) {
  return { __kind: "Metaobject", entity };
}
function tagMetafield(entity, ownerType) {
  return { __kind: "Metafield", entity, ownerType };
}
var requestCaches = /* @__PURE__ */ new WeakMap();
function getRequestCache(ctx) {
  let cache = requestCaches.get(ctx);
  if (!cache) {
    cache = {
      matrix: /* @__PURE__ */ new Map(),
      pricing: /* @__PURE__ */ new Map(),
      cartPricing: /* @__PURE__ */ new WeakMap(),
      metafieldDefsByOwnerType: null,
      metafieldsByOwnerGid: null
    };
    requestCaches.set(ctx, cache);
  }
  return cache;
}
function requestMatrix(ctx, productId) {
  const cache = getRequestCache(ctx);
  const key = String(productId);
  const cached = cache.matrix.get(key);
  if (cached) return cached;
  chargeWork(ctx, getProductVariants(ctx.store, productId).length);
  const matrix = getProductMatrix(ctx.store, productId);
  cache.matrix.set(key, matrix);
  return matrix;
}
function requestVariantPricing(ctx, productId) {
  const cache = getRequestCache(ctx);
  const key = String(productId);
  const cached = cache.pricing.get(key);
  if (cached) return cached;
  const variants = getProductVariants(ctx.store, productId);
  chargeWork(ctx, variants.length);
  const shop = getShop(ctx.store);
  const { prices } = resolveVariantPricingSet(variants, ctx.locale, shop.currency);
  const pricing = /* @__PURE__ */ new Map();
  for (const [variantId, price] of prices) {
    pricing.set(String(variantId), price);
  }
  cache.pricing.set(key, pricing);
  return pricing;
}
function requestCartPricing(ctx, cart) {
  const cache = getRequestCache(ctx);
  const cached = cache.cartPricing.get(cart);
  if (cached) return cached;
  chargeWork(ctx, cart.lines.length * (1 + cart.discount_codes.length));
  const pricing = computeCartPricing(ctx.store, cart);
  cache.cartPricing.set(cart, pricing);
  return pricing;
}
var NO_METAFIELD_DEFS = /* @__PURE__ */ new Map();
var NO_METAFIELDS = /* @__PURE__ */ new Map();
function metafieldDefsIndex(ctx) {
  const cache = getRequestCache(ctx);
  if (cache.metafieldDefsByOwnerType) return cache.metafieldDefsByOwnerType;
  const defs = getShopifyStore(ctx.store).metafieldDefinitions.all();
  chargeWork(ctx, defs.length);
  const index = /* @__PURE__ */ new Map();
  for (const def of defs) {
    let byNamespaceKey = index.get(def.owner_type);
    if (!byNamespaceKey) {
      byNamespaceKey = /* @__PURE__ */ new Map();
      index.set(def.owner_type, byNamespaceKey);
    }
    if (!byNamespaceKey.has(def.namespace_key)) byNamespaceKey.set(def.namespace_key, def);
  }
  cache.metafieldDefsByOwnerType = index;
  return index;
}
function requestMetafieldDefs(ctx, ownerType) {
  return metafieldDefsIndex(ctx).get(ownerType) ?? NO_METAFIELD_DEFS;
}
function metafieldsIndex(ctx) {
  const cache = getRequestCache(ctx);
  if (cache.metafieldsByOwnerGid) return cache.metafieldsByOwnerGid;
  const rows = getShopifyStore(ctx.store).metafields.all();
  chargeWork(ctx, rows.length);
  const index = /* @__PURE__ */ new Map();
  for (const mf of rows) {
    let byNamespaceKey = index.get(mf.owner_gid);
    if (!byNamespaceKey) {
      byNamespaceKey = /* @__PURE__ */ new Map();
      index.set(mf.owner_gid, byNamespaceKey);
    }
    if (!byNamespaceKey.has(mf.namespace_key)) byNamespaceKey.set(mf.namespace_key, mf);
  }
  cache.metafieldsByOwnerGid = index;
  return index;
}
function requestMetafields(ctx, ownerGid) {
  return metafieldsIndex(ctx).get(ownerGid) ?? NO_METAFIELDS;
}
function metafieldFilterAccess(ctx) {
  return {
    product: checkStorefrontFieldAccess(ctx.auth, ctx.store, "Product.metafields") === null,
    variant: checkStorefrontFieldAccess(ctx.auth, ctx.store, "ProductVariant.metafields") === null
  };
}
function resolveMetafield(ctx, ownerGid, ownerType, namespace, key) {
  const nk = `${namespace ?? "custom"}.${key}`;
  const def = requestMetafieldDefs(ctx, ownerType).get(nk);
  if (def && def.storefront_access !== "PUBLIC_READ") return null;
  return requestMetafields(ctx, ownerGid).get(nk) ?? null;
}
function resolveMetafieldList(ctx, ownerGid, ownerType, identifiers) {
  if (identifiers.length === 0) return [];
  if (identifiers.length > MAX_LIST_ARGUMENT_LENGTH) {
    throw new GraphQLError(
      `The input array size of ${identifiers.length} is greater than the maximum allowed of ${MAX_LIST_ARGUMENT_LENGTH}.`,
      { extensions: { code: "MAX_COMPLEXITY_EXCEEDED" } }
    );
  }
  chargeWork(ctx, identifiers.length);
  const defs = requestMetafieldDefs(ctx, ownerType);
  const metafields = requestMetafields(ctx, ownerGid);
  return identifiers.map((ident) => {
    const nk = `${ident.namespace ?? "custom"}.${ident.key}`;
    const def = defs.get(nk);
    if (def && def.storefront_access !== "PUBLIC_READ") return null;
    return metafields.get(nk) ?? null;
  });
}
function resolveStoreUrl(baseUrl, pathOrUrl) {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const cleanBase = baseUrl.replace(/\/+$/, "");
  const cleanPath = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${cleanBase}${cleanPath}`;
}
function resolveAssetUrl(ctx, pathOrUrl) {
  if (/^https?:\/\//i.test(pathOrUrl)) return pathOrUrl;
  const settings = getRuntimeSettings(ctx.store);
  const base = (settings.imageBaseUrl ?? ctx.baseUrl).replace(/\/+$/, "");
  const cleanPath = pathOrUrl.startsWith("/") ? pathOrUrl : `/${pathOrUrl}`;
  return `${base}${cleanPath}`;
}
function articleSortKeyOf(sortKey) {
  if (sortKey === "PUBLISHED_AT" || sortKey === "UPDATED_AT" || sortKey === "TITLE" || sortKey === "AUTHOR" || sortKey === "BLOG_TITLE") {
    return sortKey;
  }
  return "ID";
}
function timestampOrderTuple(iso, id) {
  return [...timestampSortKey(iso), id];
}
function authorSortName(article) {
  return article.author_name.toLowerCase();
}
function blogTitleReader(store) {
  const blogs = getShopifyStore(store).blogs;
  const cache = /* @__PURE__ */ new Map();
  return (article) => {
    let title = cache.get(article.blog_id);
    if (title === void 0) {
      title = blogs.get(article.blog_id)?.title ?? "";
      cache.set(article.blog_id, title);
    }
    return title;
  };
}
function sortArticles(store, articles, sortKey) {
  const key = articleSortKeyOf(sortKey);
  const list = [...articles];
  const blogTitle = blogTitleReader(store);
  list.sort((a, b) => {
    if (key === "PUBLISHED_AT") return compareTimestamps(a.published_at, b.published_at) || a.id - b.id;
    if (key === "UPDATED_AT") return compareTimestamps(a.updated_at, b.updated_at) || a.id - b.id;
    if (key === "TITLE") return a.title.localeCompare(b.title) || a.id - b.id;
    if (key === "AUTHOR") return authorSortName(a).localeCompare(authorSortName(b)) || a.id - b.id;
    if (key === "BLOG_TITLE") return blogTitle(a).localeCompare(blogTitle(b)) || a.id - b.id;
    return a.id - b.id;
  });
  return list;
}
function articleKeysetOrder(store, sortKey) {
  const key = articleSortKeyOf(sortKey);
  const blogTitle = blogTitleReader(store);
  return {
    valuesOf: (article) => {
      if (key === "PUBLISHED_AT") return timestampOrderTuple(article.published_at, article.id);
      if (key === "UPDATED_AT") return timestampOrderTuple(article.updated_at, article.id);
      if (key === "TITLE") return [article.title, article.id];
      if (key === "AUTHOR") return [authorSortName(article), article.id];
      if (key === "BLOG_TITLE") return [blogTitle(article), article.id];
      return [article.id, article.id];
    },
    compareValues: compareTextOrderTuples
  };
}
function mediaToImageRecord(media) {
  return {
    id: formatGid("ImageSource", media.id),
    rawUrl: media.preview_url ?? media.url,
    altText: media.alt,
    width: media.width,
    height: media.height
  };
}
function formatFilter(ctx, filter) {
  const ss = getShopifyStore(ctx.store);
  return {
    id: filter.id,
    label: filter.label,
    type: filter.type,
    presentation: filter.presentation,
    values: filter.values.map((v) => {
      const swatchMedia = v.swatchImageMediaId ? ss.media.get(v.swatchImageMediaId) : void 0;
      return {
        id: v.id,
        label: v.label,
        count: v.count,
        input: v.input,
        image: swatchMedia ? tagMedia(swatchMedia) : null,
        swatch: v.swatchColor || swatchMedia ? {
          color: v.swatchColor ?? null,
          image: swatchMedia ? tagMedia(swatchMedia) : null
        } : null
      };
    })
  };
}
function appendTransformParams(url, transform) {
  if (!transform) return url;
  const params = new URLSearchParams();
  if (typeof transform.maxWidth === "number") params.set("width", String(transform.maxWidth));
  if (typeof transform.maxHeight === "number") params.set("height", String(transform.maxHeight));
  if (typeof transform.crop === "string") params.set("crop", transform.crop.toLowerCase());
  const qs = params.toString();
  if (!qs) return url;
  return `${url}${url.includes("?") ? "&" : "?"}${qs}`;
}
var sharedResolvers = {
  Image: {
    id: (img) => img.id,
    altText: (img) => img.altText,
    width: (img) => img.width,
    height: (img) => img.height,
    thumbhash: () => null,
    url: (img, args, ctx) => appendTransformParams(resolveAssetUrl(ctx, img.rawUrl), args.transform),
    originalSrc: (img, _args, ctx) => resolveAssetUrl(ctx, img.rawUrl),
    src: (img, _args, ctx) => resolveAssetUrl(ctx, img.rawUrl),
    transformedSrc: (img, args, ctx) => appendTransformParams(resolveAssetUrl(ctx, img.rawUrl), args)
  },
  MediaImage: {
    id: (node) => formatGid("MediaImage", node.entity.id),
    alt: (node) => node.entity.alt,
    mediaContentType: () => "IMAGE",
    image: (node) => mediaToImageRecord(node.entity),
    previewImage: (node) => mediaToImageRecord(node.entity),
    presentation: () => null
  },
  Video: {
    id: (node) => formatGid("Video", node.entity.id),
    alt: (node) => node.entity.alt,
    mediaContentType: () => "VIDEO",
    previewImage: (node) => mediaToImageRecord(node.entity),
    sources: (node, _args, ctx) => node.entity.sources.map((s) => ({
      url: resolveAssetUrl(ctx, s.url),
      mimeType: s.mime_type,
      format: s.format,
      width: s.width,
      height: s.height
    })),
    presentation: () => null
  },
  ExternalVideo: {
    id: (node) => formatGid("ExternalVideo", node.entity.id),
    alt: (node) => node.entity.alt,
    mediaContentType: () => "EXTERNAL_VIDEO",
    previewImage: (node) => mediaToImageRecord(node.entity),
    embedUrl: (node, _args, ctx) => resolveAssetUrl(ctx, node.entity.url),
    embeddedUrl: (node, _args, ctx) => resolveAssetUrl(ctx, node.entity.url),
    originUrl: (node, _args, ctx) => resolveAssetUrl(ctx, node.entity.url),
    host: (node) => /vimeo/i.test(node.entity.url) ? "VIMEO" : "YOUTUBE",
    presentation: () => null
  },
  Model3d: {
    id: (node) => formatGid("Model3d", node.entity.id),
    alt: (node) => node.entity.alt,
    mediaContentType: () => "MODEL_3D",
    previewImage: (node) => mediaToImageRecord(node.entity),
    sources: (node, _args, ctx) => node.entity.sources.map((s) => ({
      url: resolveAssetUrl(ctx, s.url),
      mimeType: s.mime_type,
      format: s.format,
      filesize: 0
    })),
    presentation: () => null
  },
  Metafield: {
    id: (node) => formatGid("Metafield", node.entity.id),
    namespace: (node) => node.entity.namespace,
    key: (node) => node.entity.key,
    value: (node) => node.entity.value,
    type: (node) => node.entity.type,
    description: (node) => node.entity.description,
    list: (node) => node.entity.type.startsWith("list."),
    createdAt: (node) => node.entity.created_at,
    updatedAt: (node) => node.entity.updated_at,
    reference: () => null,
    references: () => ({
      edges: [],
      nodes: [],
      pageInfo: { hasNextPage: false, hasPreviousPage: false, startCursor: null, endCursor: null }
    })
  }
};
var cartResolvers = {
  Cart: {
    id: (node) => formatCartGid(node.entity.token, node.entity.key),
    createdAt: (node) => node.entity.created_at_override,
    updatedAt: (node) => node.entity.updated_at_override,
    note: (node) => node.entity.note,
    checkoutUrl: (node, _args, ctx) => resolveStoreUrl(
      ctx.baseUrl,
      `/cart/c/${encodeURIComponent(node.entity.token)}?key=${encodeURIComponent(node.entity.key)}`
    ),
    totalQuantity: (node, _args, ctx) => requestCartPricing(ctx, node.entity).totalQuantity,
    attributes: (node) => node.entity.attributes,
    attribute: (node, args) => node.entity.attributes.find((a) => a.key === args.key) ?? null,
    buyerIdentity: (node) => ({
      countryCode: node.entity.buyer_identity.country_code ?? node.entity.country_code,
      email: node.entity.buyer_identity.email,
      phone: node.entity.buyer_identity.phone,
      customer: null,
      deliveryAddressPreferences: [],
      preferences: null,
      purchasingCompany: null
    }),
    discountCodes: (node, _args, ctx) => requestCartPricing(ctx, node.entity).discountCodes.map((d) => ({
      code: d.code,
      applicable: d.applicable
    })),
    discountAllocations: (node, _args, ctx) => {
      const pricing = requestCartPricing(ctx, node.entity);
      return pricing.discountCodes.filter((d) => d.applicable && d.amountMinor > 0).map((d) => ({
        __kind: "CartCodeDiscountAllocation",
        code: d.code,
        discountedAmount: moneyV2(d.amountMinor, pricing.currency),
        targetType: "LINE_ITEM"
      }));
    },
    discountApplications: () => [],
    appliedGiftCards: () => [],
    delivery: () => ({ addresses: [] }),
    deliveryGroups: () => ({
      edges: [],
      nodes: [],
      pageInfo: { hasNextPage: false, hasPreviousPage: false, startCursor: null, endCursor: null }
    }),
    cost: (node, _args, ctx) => {
      const pricing = requestCartPricing(ctx, node.entity);
      const zero = moneyV2(0, pricing.currency);
      return {
        subtotalAmount: moneyV2(pricing.subtotalMinor, pricing.currency),
        subtotalAmountEstimated: false,
        totalAmount: moneyV2(pricing.totalMinor, pricing.currency),
        totalAmountEstimated: false,
        // CartCost.checkoutChargeAmount equals the subtotal when no deferred payments apply.
        checkoutChargeAmount: moneyV2(pricing.subtotalMinor, pricing.currency),
        totalTaxAmount: zero,
        totalTaxAmountEstimated: true,
        totalDutyAmount: null,
        totalDutyAmountEstimated: false
      };
    },
    estimatedCost: (node, _args, ctx) => {
      const pricing = requestCartPricing(ctx, node.entity);
      const zero = moneyV2(0, pricing.currency);
      return {
        subtotalAmount: moneyV2(pricing.subtotalMinor, pricing.currency),
        totalAmount: moneyV2(pricing.totalMinor, pricing.currency),
        totalTaxAmount: zero,
        totalDutyAmount: null,
        // CartEstimatedCost.checkoutChargeAmount equals the subtotal when no deferred payments apply.
        checkoutChargeAmount: moneyV2(pricing.subtotalMinor, pricing.currency)
      };
    },
    lines: (node, args, ctx) => {
      const pricing = requestCartPricing(ctx, node.entity);
      const tagged = pricing.lines.map((priced) => ({
        __kind: "CartLine",
        cart: node.entity,
        priced
      }));
      if (args.reverse) tagged.reverse();
      return paginateKeyset(tagged, args, (item) => item.priced.line.line_uuid);
    },
    metafield: (node, args, ctx) => {
      const gid = formatCartGid(node.entity.token, node.entity.key);
      const mf = resolveMetafield(ctx, gid, "CART", args.namespace, args.key);
      return mf ? tagMetafield(mf, "CART") : null;
    },
    metafields: (node, args, ctx) => {
      const gid = formatCartGid(node.entity.token, node.entity.key);
      return resolveMetafieldList(ctx, gid, "CART", args.identifiers).map(
        (mf) => mf ? tagMetafield(mf, "CART") : null
      );
    }
  },
  CartLine: {
    id: (node) => formatCartLineGid(node.priced.line.line_uuid, node.cart.token),
    quantity: (node) => node.priced.line.quantity,
    attributes: (node) => node.priced.line.attributes,
    attribute: (node, args) => node.priced.line.attributes.find((a) => a.key === args.key) ?? null,
    merchandise: (node) => tagVariant(node.priced.variant, {
      priceMinor: node.priced.unitPriceMinor,
      compareAtMinor: node.priced.compareAtUnitMinor,
      currency: node.priced.currency
    }),
    sellingPlanAllocation: () => null,
    parentRelationship: () => null,
    viewKey: () => null,
    instructions: () => ({ canRemove: true, canUpdateQuantity: true }),
    cost: (node) => ({
      amountPerQuantity: moneyV2(node.priced.unitPriceMinor, node.priced.currency),
      compareAtAmountPerQuantity: node.priced.compareAtUnitMinor !== null ? moneyV2(node.priced.compareAtUnitMinor, node.priced.currency) : null,
      subtotalAmount: moneyV2(node.priced.subtotalMinor, node.priced.currency),
      totalAmount: moneyV2(node.priced.totalMinor, node.priced.currency)
    }),
    estimatedCost: (node) => ({
      amount: moneyV2(node.priced.unitPriceMinor, node.priced.currency),
      compareAtAmount: node.priced.compareAtUnitMinor !== null ? moneyV2(node.priced.compareAtUnitMinor, node.priced.currency) : null,
      subtotalAmount: moneyV2(node.priced.subtotalMinor, node.priced.currency),
      totalAmount: moneyV2(node.priced.totalMinor, node.priced.currency)
    }),
    discountAllocations: (node) => node.priced.discountAllocations.filter((a) => a.amountMinor > 0).map((a) => ({
      __kind: "CartCodeDiscountAllocation",
      code: a.code,
      discountedAmount: moneyV2(a.amountMinor, node.priced.currency),
      targetType: "LINE_ITEM"
    }))
  }
};
function tokenize(input) {
  const tokens = [];
  let i = 0;
  while (i < input.length) {
    if (/\s/.test(input[i])) {
      i++;
      continue;
    }
    if (input[i] === "(") {
      tokens.push({ type: "LPAREN", raw: "(" });
      i++;
      continue;
    }
    if (input[i] === ")") {
      tokens.push({ type: "RPAREN", raw: ")" });
      i++;
      continue;
    }
    let buf = "";
    let inQuotes = false;
    while (i < input.length) {
      const ch = input[i];
      if (ch === '"') {
        inQuotes = !inQuotes;
        buf += ch;
        i++;
        continue;
      }
      if (!inQuotes && (/\s/.test(ch) || ch === "(" || ch === ")")) {
        break;
      }
      buf += ch;
      i++;
    }
    if (buf === "AND") tokens.push({ type: "AND", raw: buf });
    else if (buf === "OR") tokens.push({ type: "OR", raw: buf });
    else if (buf === "NOT") tokens.push({ type: "NOT", raw: buf });
    else if (buf.length > 0) tokens.push({ type: "WORD", raw: buf });
  }
  return tokens;
}
function stripQuotes(value) {
  if (value.length >= 2) {
    const quote = value[0];
    if ((quote === '"' || quote === "'") && value.endsWith(quote)) {
      return value.slice(1, -1);
    }
  }
  return value;
}
function parseWordTerm(raw, allowedFields) {
  if (raw.startsWith("-") && raw.length > 1) {
    return { kind: "not", child: parseWordTerm(raw.slice(1), allowedFields) };
  }
  const fieldMatch = raw.match(/^([a-zA-Z0-9_.]+)(?::(<=|>=|<|>)|(:|<=|>=|<|>))(.+)$/);
  if (fieldMatch) {
    const [, rawField, colonCompOp, directOp, rawVal] = fieldMatch;
    const field = rawField.toLowerCase();
    if (allowedFields.has(field)) {
      let cleaned2 = stripQuotes(rawVal);
      let op = colonCompOp ?? directOp;
      if (op === ":") {
        const quotedComp = cleaned2.match(/^(<=|>=|<|>)(.+)$/);
        if (quotedComp) {
          op = quotedComp[1];
          cleaned2 = quotedComp[2];
        }
      }
      let prefix2 = false;
      if (cleaned2.endsWith("*") && cleaned2.length > 1) {
        prefix2 = true;
        cleaned2 = cleaned2.slice(0, -1);
      }
      return {
        kind: "term",
        field,
        op,
        value: cleaned2,
        prefix: prefix2
      };
    }
  }
  let cleaned = stripQuotes(raw);
  let prefix = false;
  if (cleaned.endsWith("*") && cleaned.length > 1) {
    prefix = true;
    cleaned = cleaned.slice(0, -1);
  }
  return { kind: "term", field: null, op: ":", value: cleaned, prefix };
}
function parseShopifyQuery(query, allowedFields) {
  const tokens = tokenize(query.trim());
  if (tokens.length === 0) return null;
  let pos = 0;
  const peek = () => tokens[pos];
  const consume = () => tokens[pos++];
  function parseOr() {
    let left = parseAnd();
    while (peek()?.type === "OR") {
      consume();
      const right = parseAnd();
      if (!left) left = right;
      else if (right) left = { kind: "or", left, right };
    }
    return left;
  }
  function parseAnd() {
    let left = parseUnary();
    while (peek() && peek().type !== "OR" && peek().type !== "RPAREN") {
      if (peek().type === "AND") consume();
      const right = parseUnary();
      if (!left) left = right;
      else if (right) left = { kind: "and", left, right };
    }
    return left;
  }
  function parseUnary() {
    const tok = peek();
    if (!tok) return null;
    if (tok.type === "NOT") {
      consume();
      const child = parseUnary();
      return child ? { kind: "not", child } : null;
    }
    if (tok.type === "LPAREN") {
      consume();
      const inner = parseOr();
      if (peek()?.type === "RPAREN") consume();
      return inner;
    }
    if (tok.type === "WORD") {
      consume();
      return parseWordTerm(tok.raw, allowedFields);
    }
    consume();
    return null;
  }
  return parseOr();
}
var PRODUCT_QUERY_FIELDS = /* @__PURE__ */ new Set([
  "title",
  "handle",
  "vendor",
  "product_type",
  "tag",
  "tag_not",
  "sku",
  "available_for_sale",
  "variants.price",
  "created_at",
  "updated_at"
]);
var SEARCH_QUERY_FIELDS = /* @__PURE__ */ new Set(["title", "vendor", "product_type", "tag", "sku"]);
function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}
function normalizeText(value) {
  return value.normalize("NFC").toLowerCase();
}
function matchWord(haystack, needle, prefix) {
  const tail = prefix ? "" : "($|[^\\p{L}\\p{N}])";
  const pattern = new RegExp(`(^|[^\\p{L}\\p{N}])${escapeRegExp(needle)}${tail}`, "iu");
  return pattern.test(haystack);
}
function matchText(haystack, needle, prefix) {
  const h = normalizeText(haystack);
  const n = normalizeText(needle);
  if (!n) return true;
  return matchWord(h, n, prefix);
}
function compareNumeric(actual, op, target) {
  switch (op) {
    case "<":
      return actual < target;
    case "<=":
      return actual <= target;
    case ">":
      return actual > target;
    case ">=":
      return actual >= target;
    default:
      return actual === target;
  }
}
function utcDay(iso) {
  const parsed = Date.parse(iso);
  return Number.isNaN(parsed) ? iso.slice(0, 10) : new Date(parsed).toISOString().slice(0, 10);
}
function compareQueryDate(actualIso, op, value, prefix, now) {
  const needle = value.trim();
  if (!needle) return true;
  if (needle.toLowerCase() === "now") {
    const actual2 = Date.parse(actualIso);
    if (Number.isNaN(actual2) || !Number.isFinite(now)) return false;
    return compareNumeric(actual2, op, now);
  }
  if (op === ":") {
    if (prefix || /^\d{4}(-\d{2}(-\d{2})?)?$/.test(needle)) {
      return utcDay(actualIso).startsWith(needle.toLowerCase());
    }
    const target2 = Date.parse(needle);
    const actual2 = Date.parse(actualIso);
    return !Number.isNaN(target2) && !Number.isNaN(actual2) && actual2 === target2;
  }
  if (/^\d{4}-\d{2}-\d{2}$/.test(needle)) {
    const actualDay = utcDay(actualIso);
    switch (op) {
      case "<":
        return actualDay < needle;
      case "<=":
        return actualDay <= needle;
      case ">":
        return actualDay > needle;
      case ">=":
        return actualDay >= needle;
    }
  }
  const target = Date.parse(needle);
  const actual = Date.parse(actualIso);
  if (Number.isNaN(target) || Number.isNaN(actual)) return false;
  return compareNumeric(actual, op, target);
}
var DEFAULT_COLLECTION_SEARCH_FIELDS = ["TITLE"];
var DEFAULT_PAGE_SEARCH_FIELDS = ["TITLE"];
var DEFAULT_ARTICLE_SEARCH_FIELDS = ["TITLE"];
var PRODUCT_FULL_SEARCH_FIELDS = [
  "TITLE",
  "BODY",
  "TAG",
  "VENDOR",
  "PRODUCT_TYPE",
  "VARIANTS_TITLE",
  "VARIANTS_SKU",
  "VARIANTS_BARCODE",
  "HANDLE"
];
function joinSearchFields(sources, fields) {
  const parts = [];
  for (const field of fields) {
    const value = sources[field];
    if (!value) continue;
    parts.push(Array.isArray(value) ? value.join(" ") : value);
  }
  return parts.join(" ");
}
function variantSearchValues(variants, pick) {
  return variants.map((variant) => pick(variant) ?? "").join(" ");
}
function productSearchBlob(store, product, fields) {
  const variants = fields.some((field) => field.startsWith("VARIANTS_")) ? getProductVariants(store, product.id) : [];
  return joinSearchFields(
    {
      TITLE: product.title,
      BODY: product.description,
      VENDOR: product.vendor,
      PRODUCT_TYPE: product.product_type,
      TAG: product.tags,
      HANDLE: product.handle,
      VARIANTS_TITLE: variantSearchValues(variants, (variant) => variant.title),
      VARIANTS_SKU: variantSearchValues(variants, (variant) => variant.sku),
      VARIANTS_BARCODE: variantSearchValues(variants, (variant) => variant.barcode)
    },
    fields
  );
}
function collectionSearchBlob(collection, fields) {
  return joinSearchFields({ TITLE: collection.title, BODY: collection.description }, fields);
}
function pageSearchBlob(page, fields) {
  return joinSearchFields({ TITLE: page.title, BODY: page.body }, fields);
}
function articleSearchBlob(article, fields) {
  return joinSearchFields(
    { TITLE: article.title, BODY: article.content, AUTHOR: article.author_name, TAG: article.tags },
    fields
  );
}
function markLastTermPrefix(ast) {
  switch (ast.kind) {
    case "term":
      ast.prefix = true;
      return;
    case "not":
      markLastTermPrefix(ast.child);
      return;
    case "and":
    case "or":
      markLastTermPrefix(ast.right);
      return;
  }
}
function evalTextAst(text, ast) {
  switch (ast.kind) {
    case "not":
      return !evalTextAst(text, ast.child);
    case "and":
      return evalTextAst(text, ast.left) && evalTextAst(text, ast.right);
    case "or":
      return evalTextAst(text, ast.left) || evalTextAst(text, ast.right);
    case "term":
      return matchText(text, ast.value, ast.prefix);
  }
}
var EMPTY_QUERY_FIELDS = /* @__PURE__ */ new Set();
function parseTextQuery(query, prefixLastWord) {
  const ast = parseShopifyQuery(query, EMPTY_QUERY_FIELDS);
  if (ast && prefixLastWord) markLastTermPrefix(ast);
  return { ast };
}
function matchesTextQuery(text, parsed) {
  if (!parsed.ast) return true;
  return evalTextAst(text, parsed.ast);
}
function evalProductAst(store, product, ast, locale, now, fullTextBlob) {
  switch (ast.kind) {
    case "not":
      return !evalProductAst(store, product, ast.child, locale, now, fullTextBlob);
    case "and":
      return evalProductAst(store, product, ast.left, locale, now, fullTextBlob) && evalProductAst(store, product, ast.right, locale, now, fullTextBlob);
    case "or":
      return evalProductAst(store, product, ast.left, locale, now, fullTextBlob) || evalProductAst(store, product, ast.right, locale, now, fullTextBlob);
    case "term": {
      const prefix = ast.prefix;
      if (ast.field === null) {
        const blob = fullTextBlob ? productSearchBlob(store, product, PRODUCT_FULL_SEARCH_FIELDS) : `${product.title} ${product.description} ${product.vendor} ${product.product_type} ${product.tags.join(" ")} ${product.handle}`;
        return matchText(blob, ast.value, prefix);
      }
      switch (ast.field) {
        case "title":
          return matchText(product.title, ast.value, prefix);
        case "handle":
          return product.handle.toLowerCase() === ast.value.toLowerCase();
        case "vendor":
          return matchText(product.vendor, ast.value, prefix);
        case "product_type":
          return matchText(product.product_type, ast.value, prefix);
        case "tag":
          return product.tags.some(
            (t) => prefix ? t.toLowerCase().startsWith(ast.value.toLowerCase()) : t.toLowerCase() === ast.value.toLowerCase()
          );
        case "tag_not":
          return !product.tags.some(
            (t) => prefix ? t.toLowerCase().startsWith(ast.value.toLowerCase()) : t.toLowerCase() === ast.value.toLowerCase()
          );
        case "created_at":
          return compareQueryDate(product.created_at_override, ast.op, ast.value, prefix, now);
        case "updated_at":
          return compareQueryDate(product.updated_at_override, ast.op, ast.value, prefix, now);
        case "sku":
          return getProductVariants(store, product.id).some(
            (v) => v.sku ? matchText(v.sku, ast.value, prefix) : false
          );
        case "available_for_sale": {
          const wanted = ast.value.toLowerCase() === "true";
          return isProductAvailableForSale(store, product.id) === wanted;
        }
        case "variants.price": {
          const shop = getShop(store);
          const variants = getProductVariants(store, product.id);
          if (variants.length === 0) return false;
          const { currency, prices } = resolveVariantPricingSet(variants, locale, shop.currency);
          let targetMinor;
          try {
            targetMinor = parseDecimalToMinorUnits(ast.value, currency);
          } catch {
            return false;
          }
          return variants.some((v) => compareNumeric(prices.get(v.id).priceMinor, ast.op, targetMinor));
        }
        default:
          return true;
      }
    }
  }
}
function filterProductsByAst(store, products, ast, locale, options = {}) {
  if (!ast) return [...products];
  const now = options.now ?? nowMs(store);
  if (options.prefixLastWord) markLastTermPrefix(ast);
  const fullTextBlob = options.mode === "search";
  return products.filter((product) => evalProductAst(store, product, ast, locale, now, fullTextBlob));
}
function filterProductsByQuery(store, products, query, locale, options = {}) {
  if (!query || !query.trim()) return [...products];
  const allowed = options.mode === "search" ? SEARCH_QUERY_FIELDS : PRODUCT_QUERY_FIELDS;
  return filterProductsByAst(store, products, parseShopifyQuery(query, allowed), locale, options);
}
function filterGroupKeys(filter) {
  const keys = [];
  if (filter.available !== void 0 && filter.available !== null) keys.push("available");
  if (filter.price) keys.push("price");
  if (filter.productVendor) keys.push("productVendor");
  if (filter.productType) keys.push("productType");
  if (filter.tag) keys.push("tag");
  if (filter.variantOption) keys.push(`variantOption:${filter.variantOption.name.toLowerCase()}`);
  if (filter.category) keys.push("category");
  if (filter.productMetafield) {
    keys.push(`productMetafield:${filter.productMetafield.namespace}.${filter.productMetafield.key}`);
  }
  if (filter.variantMetafield) {
    keys.push(`variantMetafield:${filter.variantMetafield.namespace}.${filter.variantMetafield.key}`);
  }
  if (filter.taxonomyMetafield) {
    keys.push(`taxonomyMetafield:${filter.taxonomyMetafield.namespace}.${filter.taxonomyMetafield.key}`);
  }
  return keys;
}
function resolveProductsPricingSet(store, products, locale) {
  const shop = getShop(store);
  const allVariants = products.flatMap((p) => getProductVariants(store, p.id));
  return resolveVariantPricingSet(allVariants, locale, shop.currency);
}
var ALLOW_ALL_METAFIELDS = { product: true, variant: true };
function metafieldMatches(store, ownerGid, ownerType, filter) {
  const metafield = getStorefrontMetafield(store, ownerGid, ownerType, filter.namespace, filter.key);
  if (!metafield) return false;
  return metafield.value.trim().toLowerCase() === filter.value.trim().toLowerCase();
}
function matchesFilterGroup(store, product, filter, groupKey, pricingSet, metafieldAccess) {
  switch (groupKey) {
    case "available":
      return isProductAvailableForSale(store, product.id) === filter.available;
    case "price": {
      const variants = getProductVariants(store, product.id);
      if (variants.length === 0) return false;
      const min = filter.price.min !== void 0 && filter.price.min !== null ? parseDecimalToMinorUnits(filter.price.min, pricingSet.currency) : null;
      const max = filter.price.max !== void 0 && filter.price.max !== null ? parseDecimalToMinorUnits(filter.price.max, pricingSet.currency) : null;
      return variants.some((v) => {
        const resolved = pricingSet.prices.get(v.id);
        if (!resolved) return false;
        const priceMinor = resolved.priceMinor;
        if (min !== null && priceMinor < min) return false;
        if (max !== null && priceMinor > max) return false;
        return true;
      });
    }
    case "productVendor":
      return product.vendor.toLowerCase() === filter.productVendor.toLowerCase();
    case "productType":
      return product.product_type.toLowerCase() === filter.productType.toLowerCase();
    case "tag":
      return product.tags.some((t) => t.toLowerCase() === filter.tag.toLowerCase());
    case "category":
      if (!product.category) return false;
      return product.category.id === filter.category.id || product.category.ancestors.some((a) => a.id === filter.category.id);
    default:
      break;
  }
  if (groupKey.startsWith("variantOption:")) {
    const matrix = getProductMatrix(store, product.id);
    const wantName = filter.variantOption.name.toLowerCase();
    const wantVal = filter.variantOption.value.toLowerCase();
    return getProductVariants(store, product.id).some(
      (v) => matrix.selectedOptionsForVariant(v).some((so) => so.name.toLowerCase() === wantName && so.value.toLowerCase() === wantVal)
    );
  }
  if (groupKey.startsWith("productMetafield:")) {
    if (!metafieldAccess.product) return false;
    const want = filter.productMetafield;
    return metafieldMatches(store, formatGid("Product", product.id), "PRODUCT", want);
  }
  if (groupKey.startsWith("variantMetafield:")) {
    if (!metafieldAccess.variant) return false;
    const want = filter.variantMetafield;
    return getProductVariants(store, product.id).some(
      (v) => metafieldMatches(store, formatGid("ProductVariant", v.id), "PRODUCTVARIANT", want)
    );
  }
  if (groupKey.startsWith("taxonomyMetafield:")) {
    if (!metafieldAccess.product) return false;
    const want = filter.taxonomyMetafield;
    return metafieldMatches(store, formatGid("Product", product.id), "PRODUCT", want);
  }
  return true;
}
function applyProductFilters(store, products, filters, locale, metafieldAccess = ALLOW_ALL_METAFIELDS) {
  if (!filters || filters.length === 0) return [...products];
  const groups = /* @__PURE__ */ new Map();
  for (const filter of filters) {
    const filterKey = JSON.stringify(filter);
    for (const key of filterGroupKeys(filter)) {
      let group = groups.get(key);
      if (!group) {
        group = /* @__PURE__ */ new Map();
        groups.set(key, group);
      }
      if (!group.has(filterKey)) group.set(filterKey, filter);
    }
  }
  const pricingSet = resolveProductsPricingSet(store, products, locale);
  return products.filter((product) => {
    for (const [key, group] of groups) {
      let matched = false;
      for (const filter of group.values()) {
        if (matchesFilterGroup(store, product, filter, key, pricingSet, metafieldAccess)) {
          matched = true;
          break;
        }
      }
      if (!matched) return false;
    }
    return true;
  });
}
function computeProductFacets(store, products, locale) {
  const filters = [];
  const inStockCount = products.filter((p) => isProductAvailableForSale(store, p.id)).length;
  const outOfStockCount = products.length - inStockCount;
  filters.push({
    id: "filter.v.availability",
    label: "Availability",
    type: "LIST",
    presentation: "TEXT",
    values: [
      {
        id: "filter.v.availability.1",
        label: "In stock",
        count: inStockCount,
        input: JSON.stringify({ available: true })
      },
      {
        id: "filter.v.availability.0",
        label: "Out of stock",
        count: outOfStockCount,
        input: JSON.stringify({ available: false })
      }
    ]
  });
  if (products.length > 0) {
    const { currency, prices } = resolveProductsPricingSet(store, products, locale);
    const minorValues = Array.from(prices.values()).map((p) => p.priceMinor);
    if (minorValues.length > 0) {
      const scale = 10 ** currencyMinorDigits(currency);
      const minPrice = Math.min(...minorValues) / scale;
      const maxPrice = Math.max(...minorValues) / scale;
      filters.push({
        id: "filter.v.price",
        label: "Price",
        type: "PRICE_RANGE",
        presentation: "TEXT",
        values: [
          {
            id: "filter.v.price",
            label: "Price",
            count: products.length,
            input: JSON.stringify({ price: { min: minPrice, max: maxPrice } })
          }
        ]
      });
    }
  }
  const vendorCounts = /* @__PURE__ */ new Map();
  const typeCounts = /* @__PURE__ */ new Map();
  const optionBuckets = /* @__PURE__ */ new Map();
  for (const product of products) {
    if (product.vendor) {
      vendorCounts.set(product.vendor, (vendorCounts.get(product.vendor) ?? 0) + 1);
    }
    if (product.product_type) {
      typeCounts.set(product.product_type, (typeCounts.get(product.product_type) ?? 0) + 1);
    }
    const matrix = getProductMatrix(store, product.id);
    const usedValueIds = /* @__PURE__ */ new Set();
    for (const variant of getProductVariants(store, product.id)) {
      for (const id of variant.option_value_ids) usedValueIds.add(id);
    }
    for (const opt of matrix.options) {
      if (opt.name === "Title") continue;
      let valMap = optionBuckets.get(opt.name);
      if (!valMap) {
        valMap = /* @__PURE__ */ new Map();
        optionBuckets.set(opt.name, valMap);
      }
      const seenForProduct = /* @__PURE__ */ new Set();
      for (const val of matrix.optionValuesByOptionId.get(opt.id) ?? []) {
        if (!usedValueIds.has(val.id)) continue;
        if (seenForProduct.has(val.name)) continue;
        seenForProduct.add(val.name);
        const prev = valMap.get(val.name);
        valMap.set(val.name, {
          count: (prev?.count ?? 0) + 1,
          color: prev?.color ?? val.swatch?.color ?? null,
          imageMediaId: prev?.imageMediaId ?? val.swatch?.image_media_id ?? null
        });
      }
    }
  }
  if (vendorCounts.size > 0) {
    filters.push({
      id: "filter.p.vendor",
      label: "Vendor",
      type: "LIST",
      presentation: "TEXT",
      values: Array.from(vendorCounts.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([vendor, count]) => ({
        id: `filter.p.vendor.${vendor.toLowerCase().replace(/\s+/g, "-")}`,
        label: vendor,
        count,
        input: JSON.stringify({ productVendor: vendor })
      }))
    });
  }
  if (typeCounts.size > 0) {
    filters.push({
      id: "filter.p.product_type",
      label: "Product type",
      type: "LIST",
      presentation: "TEXT",
      values: Array.from(typeCounts.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([type, count]) => ({
        id: `filter.p.product_type.${type.toLowerCase().replace(/\s+/g, "-")}`,
        label: type,
        count,
        input: JSON.stringify({ productType: type })
      }))
    });
  }
  for (const [optName, valMap] of optionBuckets.entries()) {
    if (valMap.size === 0) continue;
    const slug = optName.toLowerCase().replace(/\s+/g, "-");
    const hasSwatch = Array.from(valMap.values()).some((v) => v.color || v.imageMediaId);
    filters.push({
      id: `filter.v.option.${slug}`,
      label: optName,
      type: "LIST",
      presentation: hasSwatch ? "SWATCH" : "TEXT",
      values: Array.from(valMap.entries()).sort(([a], [b]) => a.localeCompare(b)).map(([valName, info]) => ({
        id: `filter.v.option.${slug}.${valName.toLowerCase().replace(/\s+/g, "-")}`,
        label: valName,
        count: info.count,
        input: JSON.stringify({ variantOption: { name: optName, value: valName } }),
        swatchColor: info.color,
        swatchImageMediaId: info.imageMediaId
      }))
    });
  }
  return filters;
}
function preservesIncomingProductOrder(sortKey) {
  const key = sortKey ?? "ID";
  return key === "MANUAL" || key === "COLLECTION_DEFAULT" || key === "RELEVANCE";
}
function sortProducts(store, products, sortKey, reverse, locale) {
  const list = [...products];
  const key = sortKey ?? "ID";
  const priceSet = key === "PRICE" ? resolveProductsPricingSet(store, list, locale) : null;
  const minPriceOf = (p) => {
    if (!priceSet) return 0;
    const variants = getProductVariants(store, p.id);
    if (variants.length === 0) return 0;
    return Math.min(...variants.map((v) => priceSet.prices.get(v.id)?.priceMinor ?? 0));
  };
  if (!preservesIncomingProductOrder(key)) {
    list.sort((a, b) => {
      let cmp = 0;
      switch (key) {
        case "TITLE":
          cmp = a.title.localeCompare(b.title);
          break;
        case "VENDOR":
          cmp = a.vendor.localeCompare(b.vendor);
          break;
        case "PRODUCT_TYPE":
          cmp = a.product_type.localeCompare(b.product_type);
          break;
        case "PRICE":
          cmp = minPriceOf(a) - minPriceOf(b);
          break;
        case "CREATED":
        case "CREATED_AT":
          cmp = compareTimestamps(a.created_at_override, b.created_at_override);
          break;
        case "UPDATED_AT":
          cmp = compareTimestamps(a.updated_at_override, b.updated_at_override);
          break;
        case "BEST_SELLING":
          cmp = a.id - b.id;
          break;
        case "ID":
        default:
          cmp = a.id - b.id;
          break;
      }
      return cmp !== 0 ? cmp : a.id - b.id;
    });
  }
  if (reverse) list.reverse();
  return list;
}
function productKeysetOrder(store, products, sortKey, locale, options = {}) {
  const key = sortKey ?? "ID";
  let minPriceMinor = null;
  if (key === "PRICE") {
    const { prices } = resolveProductsPricingSet(store, products, locale);
    minPriceMinor = /* @__PURE__ */ new Map();
    for (const product of products) {
      const variants = getProductVariants(store, product.id);
      let min = Number.POSITIVE_INFINITY;
      for (const variant of variants) {
        min = Math.min(min, prices.get(variant.id)?.priceMinor ?? Number.POSITIVE_INFINITY);
      }
      minPriceMinor.set(product.id, Number.isFinite(min) ? min : 0);
    }
  }
  const valuesOf = (product) => {
    switch (key) {
      case "TITLE":
        return [product.title, product.id];
      case "VENDOR":
        return [product.vendor, product.id];
      case "PRODUCT_TYPE":
        return [product.product_type, product.id];
      case "PRICE":
        return [minPriceMinor?.get(product.id) ?? 0, product.id];
      case "CREATED":
      case "CREATED_AT":
        return [...timestampSortKey(product.created_at_override), product.id];
      case "UPDATED_AT":
        return [...timestampSortKey(product.updated_at_override), product.id];
      case "BEST_SELLING":
      case "MANUAL":
      case "COLLECTION_DEFAULT":
      case "RELEVANCE":
      case "ID":
      default:
        return [options.manualOrder?.get(product.id) ?? product.id, product.id];
    }
  };
  return { valuesOf, compareValues: compareTextOrderTuples };
}
function getProductRecommendations(store, target, intent) {
  const all = getVisibleStorefrontProducts(store).filter((p) => p.id !== target.id);
  const targetColIds = new Set(getCollectionsForProduct(store, target).map((c) => c.id));
  const targetTags = new Set(target.tags.map((t) => t.toLowerCase()));
  const scored = all.map((candidate) => {
    let score = 0;
    const candCols = getCollectionsForProduct(store, candidate);
    for (const col of candCols) {
      if (targetColIds.has(col.id)) score += 3;
    }
    if (candidate.product_type && candidate.product_type === target.product_type) {
      score += intent === "COMPLEMENTARY" ? -1 : 2;
    }
    if (candidate.vendor && candidate.vendor === target.vendor) score += 1;
    for (const tag of candidate.tags) {
      if (targetTags.has(tag.toLowerCase())) score += 1;
    }
    return { candidate, score };
  });
  scored.sort((a, b) => b.score - a.score || a.candidate.id - b.candidate.id);
  return scored.slice(0, 10).map((s) => s.candidate);
}
function applyUnavailableProductsMode(store, products, mode) {
  switch (mode ?? "LAST") {
    case "HIDE":
      return products.filter((p) => isProductAvailableForSale(store, p.id));
    case "LAST": {
      const available = [];
      const unavailable = [];
      for (const product of products) {
        (isProductAvailableForSale(store, product.id) ? available : unavailable).push(product);
      }
      return [...available, ...unavailable];
    }
    case "SHOW":
    default:
      return [...products];
  }
}
function runSearch(store, args, locale, metafieldAccess = ALLOW_ALL_METAFIELDS) {
  const ss = getShopifyStore(store);
  const wantedTypes = new Set(args.types !== void 0 && args.types !== null ? args.types : ["PRODUCT"]);
  const prefixLastWord = args.prefix === "LAST";
  const parsedText = parseTextQuery(args.query, prefixLastWord);
  const now = nowMs(store);
  const items = [];
  const demotedProducts = [];
  let facets = [];
  if (wantedTypes.has("PRODUCT")) {
    let matched = filterProductsByAst(
      store,
      getVisibleStorefrontProducts(store),
      parseShopifyQuery(args.query, SEARCH_QUERY_FIELDS),
      locale,
      { mode: "search", prefixLastWord, now }
    );
    const unavailableMode = args.unavailableProducts ?? "LAST";
    if (unavailableMode === "HIDE") {
      matched = matched.filter((p) => isProductAvailableForSale(store, p.id));
    }
    facets = computeProductFacets(store, matched, locale);
    const filtered = applyProductFilters(store, matched, args.productFilters, locale, metafieldAccess);
    const sorted = sortProducts(store, filtered, args.sortKey ?? "RELEVANCE", args.reverse, locale);
    for (const p of applyUnavailableProductsMode(store, sorted, unavailableMode)) {
      if (unavailableMode === "LAST" && !isProductAvailableForSale(store, p.id)) {
        demotedProducts.push({ kind: "Product", entity: p });
      } else {
        items.push({ kind: "Product", entity: p });
      }
    }
  }
  if (wantedTypes.has("PAGE")) {
    const pages = ss.pages.all().filter((p) => matchesTextQuery(`${p.title} ${p.body}`, parsedText)).sort((a, b) => a.id - b.id);
    for (const p of pages) items.push({ kind: "Page", entity: p });
  }
  if (wantedTypes.has("ARTICLE")) {
    const articles = getVisibleStorefrontArticles(store).filter((a) => matchesTextQuery(`${a.title} ${a.content} ${a.tags.join(" ")}`, parsedText)).sort((a, b) => a.id - b.id);
    for (const a of articles) items.push({ kind: "Article", entity: a });
  }
  items.push(...demotedProducts);
  return { items, productFilters: facets };
}
function allocatePredictiveResults(buckets, limit, scope) {
  if (scope === "EACH") {
    return [
      buckets[0].slice(0, limit),
      buckets[1].slice(0, limit),
      buckets[2].slice(0, limit),
      buckets[3].slice(0, limit),
      buckets[4].slice(0, limit)
    ];
  }
  const allocated = [[], [], [], [], []];
  let remaining = limit;
  for (let index = 0; remaining > 0; index++) {
    let progressed = false;
    for (let bucketIndex = 0; bucketIndex < buckets.length && remaining > 0; bucketIndex++) {
      const bucket = buckets[bucketIndex];
      if (index >= bucket.length) continue;
      allocated[bucketIndex].push(bucket[index]);
      remaining--;
      progressed = true;
    }
    if (!progressed) break;
  }
  return allocated;
}
function runPredictiveSearch(store, args, locale) {
  const ss = getShopifyStore(store);
  const limit = Math.min(Math.max(args.limit ?? 10, 0), 10);
  const types = new Set(
    args.types !== void 0 && args.types !== null ? args.types : ["PRODUCT", "COLLECTION", "PAGE", "ARTICLE", "QUERY"]
  );
  const qLower = args.query.trim().toLowerCase();
  const parsedText = parseTextQuery(args.query, true);
  const now = nowMs(store);
  const requestedFields = args.searchableFields && args.searchableFields.length > 0 ? args.searchableFields : null;
  const collectionFields = requestedFields ?? DEFAULT_COLLECTION_SEARCH_FIELDS;
  const pageFields = requestedFields ?? DEFAULT_PAGE_SEARCH_FIELDS;
  const articleFields = requestedFields ?? DEFAULT_ARTICLE_SEARCH_FIELDS;
  const needProducts = types.has("PRODUCT") || types.has("QUERY") && Boolean(qLower);
  const matchedProducts = needProducts ? filterProductsByAst(
    store,
    getVisibleStorefrontProducts(store),
    parseShopifyQuery(args.query, SEARCH_QUERY_FIELDS),
    locale,
    { mode: "search", prefixLastWord: true, now }
  ) : [];
  const productResults = applyUnavailableProductsMode(store, matchedProducts, args.unavailableProducts);
  const collectionHits = types.has("COLLECTION") ? getVisibleStorefrontCollections(store).filter(
    (collection) => matchesTextQuery(collectionSearchBlob(collection, collectionFields), parsedText)
  ) : [];
  const pageHits = types.has("PAGE") ? ss.pages.all().filter((page) => matchesTextQuery(pageSearchBlob(page, pageFields), parsedText)) : [];
  const articleHits = types.has("ARTICLE") ? getVisibleStorefrontArticles(store).filter(
    (article) => matchesTextQuery(articleSearchBlob(article, articleFields), parsedText)
  ) : [];
  const queryHits = types.has("QUERY") && qLower ? matchedProducts.slice(0, 4).map((p) => ({
    text: p.title.toLowerCase(),
    styledText: p.title.toLowerCase()
  })) : [];
  const [products, collections, pages, articles, queries] = allocatePredictiveResults(
    [types.has("PRODUCT") ? productResults : [], collectionHits, pageHits, articleHits, queryHits],
    limit,
    args.limitScope ?? "ALL"
  );
  return { products, collections, pages, articles, queries };
}
function truncateText(text, truncateAt) {
  if (!truncateAt || truncateAt <= 0 || text.length <= truncateAt) return text;
  if (truncateAt <= 3) return text.slice(0, truncateAt);
  return `${text.slice(0, truncateAt - 3)}...`;
}
function resolveCollectionSortKey(entity, requested) {
  const explicit = requested?.trim().toUpperCase() || null;
  if (explicit && explicit !== "COLLECTION_DEFAULT") return explicit;
  const stored = entity.sort_order?.trim().toUpperCase();
  return stored && stored !== "COLLECTION_DEFAULT" ? stored : "MANUAL";
}
var collectionResolvers = {
  Collection: {
    id: (node) => formatGid("Collection", node.entity.id),
    handle: (node) => node.entity.handle,
    title: (node) => node.entity.title,
    description: (node, args) => truncateText(node.entity.description, args.truncateAt),
    descriptionHtml: (node) => node.entity.description_html,
    updatedAt: (node) => node.entity.updated_at_override,
    onlineStoreUrl: (node, _args, ctx) => resolveStoreUrl(ctx.baseUrl, `/collections/${node.entity.handle}`),
    trackingParameters: () => null,
    seo: (node) => ({
      title: node.entity.seo_title,
      description: node.entity.seo_description
    }),
    image: (node, _args, ctx) => {
      if (!node.entity.image_media_id) return null;
      const m = getShopifyStore(ctx.store).media.get(node.entity.image_media_id);
      return m ? mediaToImageRecord(m) : null;
    },
    products: (node, args, ctx) => {
      const ss = getShopifyStore(ctx.store);
      const rules = node.entity.rules ?? [];
      const preScan = rules.length > 0 ? ss.products.all().length * (1 + rules.length) : ss.collectionProducts.findBy("collection_id", node.entity.id).length;
      chargeWork(ctx, preScan);
      const baseProducts = getCollectionProducts(ctx.store, node.entity);
      chargeWork(ctx, baseProducts.length * (1 + (args.filters?.length ?? 0)));
      const facets = computeProductFacets(ctx.store, baseProducts, ctx.locale);
      const filtered = applyProductFilters(
        ctx.store,
        baseProducts,
        args.filters,
        ctx.locale,
        metafieldFilterAccess(ctx)
      );
      const sortKey = resolveCollectionSortKey(node.entity, args.sortKey);
      const sorted = sortProducts(ctx.store, filtered, sortKey, args.reverse, ctx.locale);
      const usesManualOrder = !(node.entity.rules && node.entity.rules.length > 0);
      const manualOrder = /* @__PURE__ */ new Map();
      if (usesManualOrder && preservesIncomingProductOrder(sortKey)) {
        const joins = getShopifyStore(ctx.store).collectionProducts.findBy("collection_id", node.entity.id).sort((a, b) => a.position - b.position || a.product_id - b.product_id);
        for (const join2 of joins) {
          if (!manualOrder.has(join2.product_id)) {
            manualOrder.set(join2.product_id, join2.position);
          }
        }
      }
      const order = productKeysetOrder(ctx.store, sorted, sortKey, ctx.locale, {
        manualOrder: manualOrder.size > 0 ? manualOrder : void 0
      });
      const connection = paginateKeyset(sorted.map(tagProduct), args, (p) => String(p.entity.id), {
        order: {
          valuesOf: (p) => order.valuesOf(p.entity),
          compareValues: order.compareValues,
          direction: args.reverse ? "desc" : "asc"
        }
      });
      return {
        ...connection,
        filters: facets.map((f) => formatFilter(ctx, f))
      };
    },
    metafield: (node, args, ctx) => {
      const mf = resolveMetafield(ctx, formatGid("Collection", node.entity.id), "COLLECTION", args.namespace, args.key);
      return mf ? tagMetafield(mf, "COLLECTION") : null;
    },
    metafields: (node, args, ctx) => {
      const gid = formatGid("Collection", node.entity.id);
      return resolveMetafieldList(ctx, gid, "COLLECTION", args.identifiers).map(
        (mf) => mf ? tagMetafield(mf, "COLLECTION") : null
      );
    }
  }
};
function formatPolicy(policy, baseUrl) {
  if (!policy) return null;
  return {
    __kind: "ShopPolicy",
    id: formatGid("ShopPolicy", policy.id_suffix),
    handle: policy.handle,
    title: policy.title,
    body: policy.body,
    url: resolveStoreUrl(baseUrl, policy.url_path)
  };
}
function formatCountry(countryCode, market) {
  const cMeta = getCountryMeta(countryCode);
  const curMeta = getCurrencyMeta(market.currency);
  const langs = market.languages.map(getLanguageMeta);
  const defaultLang = langs[0] ?? getLanguageMeta("EN");
  return {
    isoCode: cMeta.isoCode,
    name: cMeta.name,
    unitSystem: cMeta.unitSystem,
    currency: curMeta,
    availableLanguages: langs,
    defaultLanguage: defaultLang,
    market: {
      id: formatGid("Market", market.id),
      handle: market.handle
    }
  };
}
function formatArticleAuthor(article) {
  const parts = article.author_name.trim().split(/\s+/).filter(Boolean);
  const firstName = parts[0] ?? article.author_name;
  const lastName = parts.slice(1).join(" ");
  return {
    name: article.author_name,
    firstName,
    lastName,
    bio: null,
    email: article.author_email
  };
}
function truncateText2(text, truncateAt) {
  if (!truncateAt || truncateAt <= 0 || text.length <= truncateAt) return text;
  if (truncateAt <= 3) return text.slice(0, truncateAt);
  return `${text.slice(0, truncateAt - 3)}...`;
}
function sitemapScanRows(ctx, type) {
  const ss = getShopifyStore(ctx.store);
  switch (type) {
    case "PRODUCT":
      return ss.products.all().length;
    case "COLLECTION":
      return ss.collections.all().length;
    case "PAGE":
      return ss.pages.all().length;
    case "BLOG":
      return ss.blogs.all().length;
    case "ARTICLE":
      return ss.articles.all().length;
    case "METAOBJECT":
      return ss.metaobjects.all().length;
    default:
      return 0;
  }
}
var contentResolvers = {
  Shop: {
    id: (node) => formatGid("Shop", node.entity.id),
    name: (node) => node.entity.name,
    description: (node) => node.entity.description,
    moneyFormat: (node) => node.entity.money_format,
    shipsToCountries: (node) => node.entity.ships_to_countries,
    customerAccountUrl: () => null,
    customerAccountTranslations: () => [],
    socialLoginProviders: () => [],
    shopPayInstallmentsPricing: () => null,
    primaryDomain: (_node, _args, ctx) => {
      const parsed = new URL(ctx.baseUrl);
      return {
        url: ctx.baseUrl.replace(/\/+$/, ""),
        host: parsed.host,
        sslEnabled: parsed.protocol === "https:"
      };
    },
    brand: (node) => ({
      slogan: node.entity.brand_slogan,
      shortDescription: node.entity.brand_short_description,
      logo: null,
      squareLogo: null,
      coverImage: null,
      colors: { primary: [], secondary: [] }
    }),
    paymentSettings: (node) => ({
      acceptedCardBrands: ["VISA", "MASTERCARD", "AMERICAN_EXPRESS"],
      cardVaultUrl: "https://elb.deposit.shopifycs.com/sessions",
      countryCode: node.entity.ships_to_countries[0] ?? "US",
      currencyCode: node.entity.currency,
      enabledPresentmentCurrencies: [node.entity.currency],
      shopifyPaymentsAccountId: null,
      supportedDigitalWallets: ["APPLE_PAY", "GOOGLE_PAY"]
    }),
    privacyPolicy: (node, _args, ctx) => formatPolicy(node.entity.policies.privacyPolicy, ctx.baseUrl),
    refundPolicy: (node, _args, ctx) => formatPolicy(node.entity.policies.refundPolicy, ctx.baseUrl),
    shippingPolicy: (node, _args, ctx) => formatPolicy(node.entity.policies.shippingPolicy, ctx.baseUrl),
    termsOfService: (node, _args, ctx) => formatPolicy(node.entity.policies.termsOfService, ctx.baseUrl),
    termsOfSale: (node, _args, ctx) => formatPolicy(node.entity.policies.termsOfSale, ctx.baseUrl),
    legalNotice: (node, _args, ctx) => formatPolicy(node.entity.policies.legalNotice, ctx.baseUrl),
    contactInformation: (node, _args, ctx) => formatPolicy(node.entity.policies.contactInformation, ctx.baseUrl),
    subscriptionPolicy: () => null,
    metafield: (node, args, ctx) => {
      const mf = resolveMetafield(ctx, formatGid("Shop", node.entity.id), "SHOP", args.namespace, args.key);
      return mf ? tagMetafield(mf, "SHOP") : null;
    },
    metafields: (node, args, ctx) => {
      const gid = formatGid("Shop", node.entity.id);
      return resolveMetafieldList(ctx, gid, "SHOP", args.identifiers).map(
        (mf) => mf ? tagMetafield(mf, "SHOP") : null
      );
    }
  },
  Localization: {
    country: (_src, _args, ctx) => formatCountry(ctx.locale.country, ctx.locale.market),
    language: (_src, _args, ctx) => getLanguageMeta(ctx.locale.language),
    market: (_src, _args, ctx) => ({
      id: formatGid("Market", ctx.locale.market.id),
      handle: ctx.locale.market.handle
    }),
    availableCountries: (_src, _args, ctx) => {
      const markets = getShopifyStore(ctx.store).markets.all();
      const seen = /* @__PURE__ */ new Set();
      const result = [];
      for (const m of markets) {
        for (const c of m.countries) {
          if (seen.has(c)) continue;
          seen.add(c);
          result.push(formatCountry(c, m));
        }
      }
      return result;
    },
    availableLanguages: (_src, _args, ctx) => ctx.locale.market.languages.map(getLanguageMeta)
  },
  Menu: {
    id: (node) => formatGid("Menu", node.entity.id),
    handle: (node) => node.entity.handle,
    title: (node) => node.entity.title,
    items: (node) => node.entity.items.map(tagMenuItem),
    itemsCount: (node) => node.entity.items.length
  },
  MenuItem: {
    id: (node) => formatGid("MenuItem", node.entity.id),
    title: (node) => node.entity.title,
    type: (node) => node.entity.type,
    url: (node, _args, ctx) => resolveStoreUrl(ctx.baseUrl, node.entity.url_path),
    resourceId: (node) => node.entity.resource_gid,
    resource: () => null,
    tags: (node) => node.entity.tags,
    items: (node) => node.entity.items.map(tagMenuItem)
  },
  Page: {
    id: (node) => formatGid("Page", node.entity.id),
    handle: (node) => node.entity.handle,
    title: (node) => node.entity.title,
    body: (node) => node.entity.body,
    bodySummary: (node) => node.entity.body_summary,
    createdAt: (node) => node.entity.created_at_override,
    updatedAt: (node) => node.entity.updated_at_override,
    onlineStoreUrl: (node, _args, ctx) => resolveStoreUrl(ctx.baseUrl, `/pages/${node.entity.handle}`),
    trackingParameters: () => null,
    seo: (node) => ({
      title: node.entity.seo_title,
      description: node.entity.seo_description
    }),
    metafield: (node, args, ctx) => {
      const mf = resolveMetafield(ctx, formatGid("Page", node.entity.id), "PAGE", args.namespace, args.key);
      return mf ? tagMetafield(mf, "PAGE") : null;
    },
    metafields: (node, args, ctx) => {
      const gid = formatGid("Page", node.entity.id);
      return resolveMetafieldList(ctx, gid, "PAGE", args.identifiers).map(
        (mf) => mf ? tagMetafield(mf, "PAGE") : null
      );
    }
  },
  Blog: {
    id: (node) => formatGid("Blog", node.entity.id),
    handle: (node) => node.entity.handle,
    title: (node) => node.entity.title,
    onlineStoreUrl: (node, _args, ctx) => resolveStoreUrl(ctx.baseUrl, `/blogs/${node.entity.handle}`),
    seo: (node) => ({
      title: node.entity.seo_title,
      description: node.entity.seo_description
    }),
    authors: (node, _args, ctx) => {
      const seen = /* @__PURE__ */ new Set();
      const authors = [];
      for (const article of getVisibleStorefrontArticles(ctx.store, node.entity.id)) {
        const key = `${article.author_name}\0${article.author_email}`;
        if (seen.has(key)) continue;
        seen.add(key);
        authors.push(formatArticleAuthor(article));
      }
      return authors;
    },
    articleByHandle: (node, args, ctx) => {
      const article = getVisibleStorefrontArticles(ctx.store, node.entity.id).find((a) => a.handle === args.handle);
      return article ? tagArticle(article) : null;
    },
    articles: (node, args, ctx) => {
      const articles = sortArticles(ctx.store, getVisibleStorefrontArticles(ctx.store, node.entity.id), args.sortKey);
      if (args.reverse) articles.reverse();
      const order = articleKeysetOrder(ctx.store, args.sortKey);
      return paginateKeyset(articles.map(tagArticle), args, (a) => String(a.entity.id), {
        order: {
          valuesOf: (a) => order.valuesOf(a.entity),
          compareValues: order.compareValues,
          direction: args.reverse ? "desc" : "asc"
        }
      });
    },
    metafield: (node, args, ctx) => {
      const mf = resolveMetafield(ctx, formatGid("Blog", node.entity.id), "BLOG", args.namespace, args.key);
      return mf ? tagMetafield(mf, "BLOG") : null;
    },
    metafields: (node, args, ctx) => {
      const gid = formatGid("Blog", node.entity.id);
      return resolveMetafieldList(ctx, gid, "BLOG", args.identifiers).map(
        (mf) => mf ? tagMetafield(mf, "BLOG") : null
      );
    }
  },
  Article: {
    id: (node) => formatGid("Article", node.entity.id),
    handle: (node) => node.entity.handle,
    title: (node) => node.entity.title,
    content: (node, args) => truncateText2(node.entity.content, args.truncateAt),
    contentHtml: (node) => node.entity.content_html,
    excerpt: (node, args) => node.entity.excerpt !== null ? truncateText2(node.entity.excerpt, args.truncateAt) : null,
    excerptHtml: (node) => node.entity.excerpt_html,
    publishedAt: (node) => node.entity.published_at,
    tags: (node) => node.entity.tags,
    trackingParameters: () => null,
    onlineStoreUrl: (node, _args, ctx) => {
      const blog = getShopifyStore(ctx.store).blogs.get(node.entity.blog_id);
      return resolveStoreUrl(ctx.baseUrl, `/blogs/${blog?.handle ?? "blog"}/${node.entity.handle}`);
    },
    blog: (node, _args, ctx) => {
      const blog = getShopifyStore(ctx.store).blogs.get(node.entity.blog_id);
      if (!blog) throw new Error(`Blog ${node.entity.blog_id} not found for article ${node.entity.id}`);
      return tagBlog(blog);
    },
    author: (node) => formatArticleAuthor(node.entity),
    authorV2: (node) => formatArticleAuthor(node.entity),
    image: (node, _args, ctx) => {
      if (!node.entity.image_media_id) return null;
      const m = getShopifyStore(ctx.store).media.get(node.entity.image_media_id);
      return m ? mediaToImageRecord(m) : null;
    },
    seo: (node) => ({
      title: node.entity.seo_title,
      description: node.entity.seo_description
    }),
    comments: () => ({
      edges: [],
      nodes: [],
      pageInfo: { hasNextPage: false, hasPreviousPage: false, startCursor: null, endCursor: null }
    }),
    metafield: (node, args, ctx) => {
      const mf = resolveMetafield(ctx, formatGid("Article", node.entity.id), "ARTICLE", args.namespace, args.key);
      return mf ? tagMetafield(mf, "ARTICLE") : null;
    },
    metafields: (node, args, ctx) => {
      const gid = formatGid("Article", node.entity.id);
      return resolveMetafieldList(ctx, gid, "ARTICLE", args.identifiers).map(
        (mf) => mf ? tagMetafield(mf, "ARTICLE") : null
      );
    }
  },
  Sitemap: {
    pagesCount: (src, _args, ctx) => {
      chargeWork(ctx, sitemapScanRows(ctx, src.type));
      return { count: getSitemapPagesCount(ctx.store, src.type), precision: "EXACT" };
    },
    resources: (src, args, ctx) => {
      chargeWork(ctx, sitemapScanRows(ctx, src.type));
      const page = getSitemapPage(ctx.store, src.type, args.page);
      return {
        hasNextPage: page.hasNextPage,
        // METAOBJECT entries must satisfy the SitemapResourceMetaobject inline fragment, so they
        // resolve with their own typename and expose the metaobject type and online store handle.
        items: page.items.map(
          (item) => item.type ? {
            __kind: "SitemapResourceMetaobject",
            handle: item.handle,
            title: item.title,
            updatedAt: item.updatedAt,
            type: item.type,
            onlineStoreUrlHandle: item.onlineStoreUrlHandle ?? null,
            image: null
          } : {
            __kind: "SitemapResource",
            handle: item.handle,
            title: item.title,
            updatedAt: item.updatedAt,
            image: null
          }
        )
      };
    }
  },
  Metaobject: {
    id: (node) => formatGid("Metaobject", node.entity.id),
    type: (node) => node.entity.type,
    handle: (node) => node.entity.handle,
    updatedAt: (node) => node.entity.updated_at_override,
    onlineStoreUrl: () => null,
    seo: () => null,
    field: (node, args) => {
      const entry = node.entity.fields[args.key];
      if (!entry) return null;
      return {
        key: args.key,
        type: entry.type,
        value: entry.value,
        reference: null,
        references: {
          edges: [],
          nodes: [],
          pageInfo: { hasNextPage: false, hasPreviousPage: false, startCursor: null, endCursor: null }
        }
      };
    },
    fields: (node) => Object.entries(node.entity.fields).map(([key, entry]) => ({
      key,
      type: entry.type,
      value: entry.value,
      reference: null,
      references: {
        edges: [],
        nodes: [],
        pageInfo: { hasNextPage: false, hasPreviousPage: false, startCursor: null, endCursor: null }
      }
    }))
  }
};
function formatCartPayload(res) {
  return {
    cart: res.cart ? tagCart(res.cart) : null,
    userErrors: res.userErrors,
    warnings: res.warnings
  };
}
function listLength(value) {
  return value?.length ?? 0;
}
function chargePricingWork(ctx, cart, inputLength, next = {}) {
  const lines = next.lines ?? cart?.lines.length ?? 0;
  const codes = next.codes ?? cart?.discount_codes.length ?? 0;
  chargeWork(ctx, lines * (1 + codes) + inputLength);
}
var mutationResolvers = {
  Mutation: {
    cartCreate: (_src, args, ctx) => {
      const input = args.input;
      const lines = listLength(input?.lines);
      const codes = listLength(input?.discountCodes);
      chargeWork(ctx, lines * (1 + codes) + lines + codes + listLength(input?.attributes));
      return formatCartPayload(createCart(ctx.store, input, ctx.locale));
    },
    cartLinesAdd: (_src, args, ctx) => {
      const cart = getCartByGid(ctx.store, args.cartId);
      chargePricingWork(ctx, cart, args.lines.length, {
        lines: (cart?.lines.length ?? 0) + args.lines.length
      });
      return formatCartPayload(cartLinesAdd(ctx.store, args.cartId, args.lines));
    },
    cartLinesUpdate: (_src, args, ctx) => {
      chargePricingWork(ctx, getCartByGid(ctx.store, args.cartId), args.lines.length);
      return formatCartPayload(cartLinesUpdate(ctx.store, args.cartId, args.lines));
    },
    cartLinesRemove: (_src, args, ctx) => {
      chargePricingWork(ctx, getCartByGid(ctx.store, args.cartId), args.lineIds?.length ?? 0);
      return formatCartPayload(cartLinesRemove(ctx.store, args.cartId, args.lineIds ?? []));
    },
    cartDiscountCodesUpdate: (_src, args, ctx) => {
      chargePricingWork(ctx, getCartByGid(ctx.store, args.cartId), args.discountCodes.length, {
        codes: args.discountCodes.length
      });
      return formatCartPayload(cartDiscountCodesUpdate(ctx.store, args.cartId, args.discountCodes));
    },
    cartBuyerIdentityUpdate: (_src, args, ctx) => {
      chargePricingWork(ctx, getCartByGid(ctx.store, args.cartId), 0);
      return formatCartPayload(cartBuyerIdentityUpdate(ctx.store, args.cartId, args.buyerIdentity));
    },
    cartNoteUpdate: (_src, args, ctx) => formatCartPayload(cartNoteUpdate(ctx.store, args.cartId, args.note)),
    cartAttributesUpdate: (_src, args, ctx) => {
      chargePricingWork(ctx, getCartByGid(ctx.store, args.cartId), args.attributes.length);
      return formatCartPayload(cartAttributesUpdate(ctx.store, args.cartId, args.attributes));
    }
  }
};
function truncateText3(text, truncateAt) {
  if (!truncateAt || truncateAt <= 0 || text.length <= truncateAt) return text;
  if (truncateAt <= 3) return text.slice(0, truncateAt);
  return `${text.slice(0, truncateAt - 3)}...`;
}
function resolveTaggedVariantPrice(node, ctx) {
  if (node.pricingOverride) return node.pricingOverride;
  return requestVariantPricing(ctx, node.entity.product_id).get(String(node.entity.id));
}
var productResolvers = {
  Product: {
    id: (node) => formatGid("Product", node.entity.id),
    handle: (node) => node.entity.handle,
    title: (node) => node.entity.title,
    description: (node, args) => truncateText3(node.entity.description, args.truncateAt),
    descriptionHtml: (node) => node.entity.description_html,
    vendor: (node) => node.entity.vendor,
    productType: (node) => node.entity.product_type,
    tags: (node) => node.entity.tags,
    isGiftCard: (node) => node.entity.is_gift_card,
    requiresSellingPlan: (node) => node.entity.requires_selling_plan,
    createdAt: (node) => node.entity.created_at_override,
    updatedAt: (node) => node.entity.updated_at_override,
    publishedAt: (node) => node.entity.published_at ?? node.entity.created_at_override,
    onlineStoreUrl: (node, _args, ctx) => resolveStoreUrl(ctx.baseUrl, `/products/${node.entity.handle}`),
    trackingParameters: () => null,
    availableForSale: (node, _args, ctx) => isProductAvailableForSale(ctx.store, node.entity.id),
    totalInventory: (node, _args, ctx) => getProductTotalInventory(ctx.store, node.entity.id),
    seo: (node) => ({
      title: node.entity.seo_title,
      description: node.entity.seo_description
    }),
    category: (node) => node.entity.category,
    featuredImage: (node, _args, ctx) => {
      const ss = getShopifyStore(ctx.store);
      const media = node.entity.featured_media_id ? ss.media.get(node.entity.featured_media_id) : getProductMedia(ctx.store, node.entity.id).find((m) => m.kind === "IMAGE");
      return media ? mediaToImageRecord(media) : null;
    },
    images: (node, args, ctx) => {
      const imgs = getProductMedia(ctx.store, node.entity.id).filter((m) => m.kind === "IMAGE").map(mediaToImageRecord);
      if (args.reverse) imgs.reverse();
      return paginateKeyset(imgs, args, (img) => img.id);
    },
    media: (node, args, ctx) => {
      const items = getProductMedia(ctx.store, node.entity.id).map(tagMedia);
      if (args.reverse) items.reverse();
      return paginateKeyset(items, args, (m) => String(m.entity.id));
    },
    priceRange: (node, _args, ctx) => {
      const range = getProductPriceRange(ctx.store, node.entity.id, ctx.locale);
      return {
        minVariantPrice: moneyV2(range.minMinor, range.currency),
        maxVariantPrice: moneyV2(range.maxMinor, range.currency)
      };
    },
    compareAtPriceRange: (node, _args, ctx) => {
      const range = getProductCompareAtPriceRange(ctx.store, node.entity.id, ctx.locale);
      return {
        minVariantPrice: moneyV2(range.minMinor, range.currency),
        maxVariantPrice: moneyV2(range.maxMinor, range.currency)
      };
    },
    options: (node, args, ctx) => {
      const matrix = requestMatrix(ctx, node.entity.id);
      const hasFirst = args.first !== void 0 && args.first !== null;
      const opts = hasFirst ? matrix.options.slice(0, Math.max(0, args.first)) : matrix.options;
      return opts.map(tagOption);
    },
    encodedVariantExistence: (node, _args, ctx) => requestMatrix(ctx, node.entity.id).encodedVariantExistence,
    encodedVariantAvailability: (node, _args, ctx) => requestMatrix(ctx, node.entity.id).encodedVariantAvailability,
    variantsCount: (node, _args, ctx) => ({
      count: getProductVariants(ctx.store, node.entity.id).length,
      precision: "EXACT"
    }),
    variants: (node, args, ctx) => {
      const shop = getShop(ctx.store);
      const variants = [...getProductVariants(ctx.store, node.entity.id)];
      const variantSortKey = args.sortKey === "PRICE" || args.sortKey === "TITLE" || args.sortKey === "SKU" || args.sortKey === "ID" ? args.sortKey : "POSITION";
      let prices = null;
      if (variantSortKey === "PRICE") {
        prices = resolveVariantPricingSet(variants, ctx.locale, shop.currency).prices;
        variants.sort((a, b) => prices.get(a.id).priceMinor - prices.get(b.id).priceMinor || a.id - b.id);
      } else if (variantSortKey === "TITLE") {
        variants.sort((a, b) => a.title.localeCompare(b.title) || a.id - b.id);
      } else if (variantSortKey === "SKU") {
        variants.sort((a, b) => (a.sku ?? "").localeCompare(b.sku ?? "") || a.id - b.id);
      } else if (variantSortKey === "ID") {
        variants.sort((a, b) => a.id - b.id);
      } else {
        variants.sort((a, b) => a.position - b.position || a.id - b.id);
      }
      if (args.reverse) variants.reverse();
      return paginateKeyset(
        variants.map((v) => tagVariant(v)),
        args,
        (v) => String(v.entity.id),
        {
          order: {
            valuesOf: (v) => {
              if (variantSortKey === "PRICE") return [prices?.get(v.entity.id)?.priceMinor ?? 0, v.entity.id];
              if (variantSortKey === "TITLE") return [v.entity.title, v.entity.id];
              if (variantSortKey === "SKU") return [v.entity.sku ?? "", v.entity.id];
              if (variantSortKey === "POSITION") return [v.entity.position, v.entity.id];
              return [v.entity.id, v.entity.id];
            },
            compareValues: compareTextOrderTuples,
            direction: args.reverse ? "desc" : "asc"
          }
        }
      );
    },
    selectedOrFirstAvailableVariant: (node, args, ctx) => {
      const matrix = requestMatrix(ctx, node.entity.id);
      chargeWork(ctx, matrix.variants.length * (1 + (args.selectedOptions?.length ?? 0)));
      const variant = matrix.selectedOrFirstAvailableVariant(args.selectedOptions, {
        ignoreUnknownOptions: args.ignoreUnknownOptions,
        caseInsensitiveMatch: args.caseInsensitiveMatch
      });
      return variant ? tagVariant(variant) : null;
    },
    variantBySelectedOptions: (node, args, ctx) => {
      const matrix = requestMatrix(ctx, node.entity.id);
      chargeWork(ctx, matrix.variants.length * (1 + args.selectedOptions.length));
      const variant = matrix.variantBySelectedOptions(args.selectedOptions, {
        ignoreUnknownOptions: args.ignoreUnknownOptions,
        caseInsensitiveMatch: args.caseInsensitiveMatch
      });
      return variant ? tagVariant(variant) : null;
    },
    adjacentVariants: (node, args, ctx) => {
      const matrix = requestMatrix(ctx, node.entity.id);
      chargeWork(ctx, matrix.variants.length * (1 + (args.selectedOptions?.length ?? 0)));
      return matrix.adjacentVariants(args.selectedOptions, {
        ignoreUnknownOptions: args.ignoreUnknownOptions,
        caseInsensitiveMatch: args.caseInsensitiveMatch
      }).map((v) => tagVariant(v));
    },
    collections: (node, args, ctx) => {
      const cols = getCollectionsForProduct(ctx.store, node.entity);
      const totalCount = cols.length;
      if (args.reverse) cols.reverse();
      return {
        ...paginateKeyset(cols.map(tagCollection), args, (c) => String(c.entity.id)),
        totalCount
      };
    },
    sellingPlanGroups: () => ({
      edges: [],
      nodes: [],
      pageInfo: { hasNextPage: false, hasPreviousPage: false, startCursor: null, endCursor: null }
    }),
    metafield: (node, args, ctx) => {
      const mf = resolveMetafield(ctx, formatGid("Product", node.entity.id), "PRODUCT", args.namespace, args.key);
      return mf ? tagMetafield(mf, "PRODUCT") : null;
    },
    metafields: (node, args, ctx) => {
      const gid = formatGid("Product", node.entity.id);
      return resolveMetafieldList(ctx, gid, "PRODUCT", args.identifiers).map(
        (mf) => mf ? tagMetafield(mf, "PRODUCT") : null
      );
    }
  },
  ProductOption: {
    id: (node) => formatGid("ProductOption", node.entity.id),
    name: (node) => node.entity.name,
    values: (node, _args, ctx) => {
      const matrix = requestMatrix(ctx, node.entity.product_id);
      return (matrix.optionValuesByOptionId.get(node.entity.id) ?? []).map((v) => v.name);
    },
    optionValues: (node, _args, ctx) => {
      const matrix = requestMatrix(ctx, node.entity.product_id);
      return (matrix.optionValuesByOptionId.get(node.entity.id) ?? []).map(tagOptionValue);
    }
  },
  ProductOptionValue: {
    id: (node) => formatGid("ProductOptionValue", node.entity.id),
    name: (node) => node.entity.name,
    swatch: (node, _args, ctx) => {
      if (!node.entity.swatch) return null;
      const ss = getShopifyStore(ctx.store);
      const imageMedia = node.entity.swatch.image_media_id ? ss.media.get(node.entity.swatch.image_media_id) : void 0;
      return {
        color: node.entity.swatch.color,
        image: imageMedia ? tagMedia(imageMedia) : null
      };
    },
    firstSelectableVariant: (node, _args, ctx) => {
      const matrix = requestMatrix(ctx, node.entity.product_id);
      const variant = matrix.firstSelectableVariantForValue(node.entity.id);
      return variant ? tagVariant(variant) : null;
    }
  },
  ProductVariant: {
    id: (node) => formatGid("ProductVariant", node.entity.id),
    title: (node) => node.entity.title,
    sku: (node) => node.entity.sku,
    barcode: (node) => node.entity.barcode,
    availableForSale: (node, _args, ctx) => isVariantAvailableForSale(ctx.store, node.entity),
    currentlyNotInStock: (node, _args, ctx) => {
      if (!isVariantTracked(ctx.store, node.entity)) return false;
      const qty = getVariantQuantityAvailable(ctx.store, node.entity);
      return qty <= 0 && node.entity.inventory_policy === "CONTINUE";
    },
    quantityAvailable: (node, _args, ctx) => isVariantTracked(ctx.store, node.entity) ? getVariantQuantityAvailable(ctx.store, node.entity) : null,
    requiresShipping: (node) => node.entity.requires_shipping,
    taxable: (node) => node.entity.taxable,
    weight: (node) => node.entity.weight,
    weightUnit: (node) => node.entity.weight_unit,
    requiresComponents: () => false,
    price: (node, _args, ctx) => {
      const resolved = resolveTaggedVariantPrice(node, ctx);
      return moneyV2(resolved.priceMinor, resolved.currency);
    },
    priceV2: (node, _args, ctx) => {
      const resolved = resolveTaggedVariantPrice(node, ctx);
      return moneyV2(resolved.priceMinor, resolved.currency);
    },
    compareAtPrice: (node, _args, ctx) => {
      const resolved = resolveTaggedVariantPrice(node, ctx);
      return resolved.compareAtMinor !== null ? moneyV2(resolved.compareAtMinor, resolved.currency) : null;
    },
    compareAtPriceV2: (node, _args, ctx) => {
      const resolved = resolveTaggedVariantPrice(node, ctx);
      return resolved.compareAtMinor !== null ? moneyV2(resolved.compareAtMinor, resolved.currency) : null;
    },
    selectedOptions: (node, _args, ctx) => requestMatrix(ctx, node.entity.product_id).selectedOptionsForVariant(node.entity),
    image: (node, _args, ctx) => {
      const ss = getShopifyStore(ctx.store);
      if (node.entity.image_media_id) {
        const m = ss.media.get(node.entity.image_media_id);
        if (m) return mediaToImageRecord(m);
      }
      const product = ss.products.get(node.entity.product_id);
      if (product?.featured_media_id) {
        const m = ss.media.get(product.featured_media_id);
        if (m) return mediaToImageRecord(m);
      }
      return null;
    },
    product: (node, _args, ctx) => {
      const ss = getShopifyStore(ctx.store);
      const prod = ss.products.get(node.entity.product_id);
      if (!prod) throw new Error(`Parent product ${node.entity.product_id} not found for variant ${node.entity.id}`);
      return tagProduct(prod);
    },
    quantityRule: () => ({ increment: 1, maximum: null, minimum: 1 }),
    sellingPlanAllocations: () => ({
      edges: [],
      nodes: [],
      pageInfo: { hasNextPage: false, hasPreviousPage: false, startCursor: null, endCursor: null }
    }),
    components: () => ({
      edges: [],
      nodes: [],
      pageInfo: { hasNextPage: false, hasPreviousPage: false, startCursor: null, endCursor: null }
    }),
    groupedBy: () => ({
      edges: [],
      nodes: [],
      pageInfo: { hasNextPage: false, hasPreviousPage: false, startCursor: null, endCursor: null }
    }),
    quantityPriceBreaks: () => ({
      edges: [],
      nodes: [],
      pageInfo: { hasNextPage: false, hasPreviousPage: false, startCursor: null, endCursor: null }
    }),
    storeAvailability: () => ({
      edges: [],
      nodes: [],
      pageInfo: { hasNextPage: false, hasPreviousPage: false, startCursor: null, endCursor: null }
    }),
    unitPrice: () => null,
    unitPriceMeasurement: () => null,
    shopPayInstallmentsPricing: () => null,
    metafield: (node, args, ctx) => {
      const mf = resolveMetafield(
        ctx,
        formatGid("ProductVariant", node.entity.id),
        "PRODUCTVARIANT",
        args.namespace,
        args.key
      );
      return mf ? tagMetafield(mf, "PRODUCTVARIANT") : null;
    },
    metafields: (node, args, ctx) => {
      const gid = formatGid("ProductVariant", node.entity.id);
      return resolveMetafieldList(ctx, gid, "PRODUCTVARIANT", args.identifiers).map(
        (mf) => mf ? tagMetafield(mf, "PRODUCTVARIANT") : null
      );
    }
  }
};
function fieldKeysetOrder(valuesOf, idOf) {
  return {
    valuesOf: (item) => [...valuesOf(item), idOf(item)],
    compareValues: compareTextOrderTuples
  };
}
var mediaOwnerIndexCache = /* @__PURE__ */ new WeakMap();
function getMediaOwnerIndex(ctx) {
  const cached = mediaOwnerIndexCache.get(ctx);
  if (cached) return cached;
  const ss = getShopifyStore(ctx.store);
  const index = /* @__PURE__ */ new Map();
  const addOwner = (mediaId, owner) => {
    if (mediaId === null || mediaId === void 0) return;
    const owners = index.get(mediaId);
    if (owners) {
      owners.push(owner);
    } else {
      index.set(mediaId, [owner]);
    }
  };
  const mediaRows = ss.media.all();
  const optionValueRows = ss.productOptionValues.all();
  const articleRows = ss.articles.all();
  const collectionRows = ss.collections.all();
  chargeWork(ctx, mediaRows.length + optionValueRows.length + articleRows.length + collectionRows.length);
  for (const media of mediaRows) {
    if (media.product_id !== null) addOwner(media.id, { type: "Product", id: media.product_id });
  }
  for (const optionValue of optionValueRows) {
    addOwner(optionValue.swatch?.image_media_id, { type: "Product", id: optionValue.product_id });
  }
  for (const article of articleRows) {
    addOwner(article.image_media_id, { type: "Article", id: article.id });
  }
  for (const collection of collectionRows) {
    addOwner(collection.image_media_id, { type: "Collection", id: collection.id });
  }
  mediaOwnerIndexCache.set(ctx, index);
  return index;
}
function isMediaOwnerVisible(ctx, owner) {
  const ss = getShopifyStore(ctx.store);
  switch (owner.type) {
    case "Product": {
      const product = ss.products.get(owner.id);
      return product !== void 0 && isProductVisibleOnStorefront(ctx.store, product);
    }
    case "Article": {
      const article = ss.articles.get(owner.id);
      return article !== void 0 && isArticleVisibleOnStorefront(ctx.store, article);
    }
    case "Collection": {
      const collection = ss.collections.get(owner.id);
      return collection !== void 0 && isCollectionVisibleOnStorefront(ctx.store, collection);
    }
    default:
      return false;
  }
}
function resolveMediaNode(ctx, media) {
  const owners = getMediaOwnerIndex(ctx).get(media.id) ?? [];
  const visibleOwners = owners.filter((owner) => isMediaOwnerVisible(ctx, owner));
  if (visibleOwners.length === 0) return null;
  let denial = null;
  for (const owner of visibleOwners) {
    const ownerDenied = checkStorefrontResourceAccess(ctx.auth, ctx.store, owner.type);
    if (!ownerDenied) return tagMedia(media);
    denial ??= ownerDenied;
  }
  throw new GraphQLError(denial ?? "Access denied.", { extensions: { code: "ACCESS_DENIED" } });
}
function lookupNodeByGid(ctx, gid) {
  const parsed = parseGid(gid);
  if (!parsed) {
    throw new GraphQLError(`Invalid global id '${gid}'`, {
      extensions: { code: "INVALID_GLOBAL_ID" }
    });
  }
  const denied = checkStorefrontResourceAccess(ctx.auth, ctx.store, parsed.type);
  if (denied) {
    throw new GraphQLError(denied, { extensions: { code: "ACCESS_DENIED" } });
  }
  const ss = getShopifyStore(ctx.store);
  switch (parsed.type) {
    case "Cart": {
      const cart = getCartByGid(ctx.store, gid);
      return cart ? tagCart(cart) : null;
    }
    case "Product": {
      if (parsed.numericId === null) return null;
      const product = ss.products.get(parsed.numericId);
      return product && isProductVisibleOnStorefront(ctx.store, product) ? tagProduct(product) : null;
    }
    case "ProductVariant": {
      if (parsed.numericId === null) return null;
      const variant = ss.variants.get(parsed.numericId);
      if (!variant) return null;
      const product = ss.products.get(variant.product_id);
      return product && isProductVisibleOnStorefront(ctx.store, product) ? tagVariant(variant) : null;
    }
    case "ProductOption": {
      if (parsed.numericId === null) return null;
      const opt = ss.productOptions.get(parsed.numericId);
      if (!opt) return null;
      const product = ss.products.get(opt.product_id);
      return product && isProductVisibleOnStorefront(ctx.store, product) ? tagOption(opt) : null;
    }
    case "ProductOptionValue": {
      if (parsed.numericId === null) return null;
      const val = ss.productOptionValues.get(parsed.numericId);
      if (!val) return null;
      const product = ss.products.get(val.product_id);
      return product && isProductVisibleOnStorefront(ctx.store, product) ? tagOptionValue(val) : null;
    }
    case "Collection": {
      if (parsed.numericId === null) return null;
      const col = ss.collections.get(parsed.numericId);
      return col && isCollectionVisibleOnStorefront(ctx.store, col) ? tagCollection(col) : null;
    }
    case "MediaImage":
    case "Video":
    case "ExternalVideo":
    case "Model3d": {
      if (parsed.numericId === null) return null;
      const media = ss.media.get(parsed.numericId);
      if (!media) return null;
      return resolveMediaNode(ctx, media);
    }
    case "Page": {
      if (parsed.numericId === null) return null;
      const page = ss.pages.get(parsed.numericId);
      return page ? tagPage(page) : null;
    }
    case "Blog": {
      if (parsed.numericId === null) return null;
      const blog = ss.blogs.get(parsed.numericId);
      return blog ? tagBlog(blog) : null;
    }
    case "Article": {
      if (parsed.numericId === null) return null;
      const article = ss.articles.get(parsed.numericId);
      return article && isArticleVisibleOnStorefront(ctx.store, article) ? tagArticle(article) : null;
    }
    case "Menu": {
      if (parsed.numericId === null) return null;
      const menu = ss.menus.get(parsed.numericId);
      return menu ? tagMenu(menu) : null;
    }
    case "Metaobject": {
      if (parsed.numericId === null) return null;
      const mo = ss.metaobjects.get(parsed.numericId);
      if (!mo) return null;
      const def = ss.metaobjectDefinitions.findOneBy("type", mo.type);
      if (def && def.storefront_access !== "PUBLIC_READ") return null;
      return tagMetaobject(mo);
    }
    case "Shop": {
      const shop = getShop(ctx.store);
      return parsed.numericId === shop.id ? { __kind: "Shop", entity: shop } : null;
    }
    default:
      return null;
  }
}
var queryResolvers = {
  QueryRoot: {
    shop: (_src, _args, ctx) => ({ __kind: "Shop", entity: getShop(ctx.store) }),
    localization: () => ({ __kind: "Localization" }),
    paymentSettings: (_src, _args, ctx) => {
      const shop = getShop(ctx.store);
      return {
        acceptedCardBrands: ["VISA", "MASTERCARD", "AMERICAN_EXPRESS"],
        cardVaultUrl: "https://elb.deposit.shopifycs.com/sessions",
        countryCode: shop.ships_to_countries[0] ?? "US",
        currencyCode: shop.currency,
        enabledPresentmentCurrencies: [shop.currency],
        shopifyPaymentsAccountId: null,
        supportedDigitalWallets: ["APPLE_PAY", "GOOGLE_PAY"]
      };
    },
    publicApiVersions: () => [
      { handle: "2026-01", displayName: "2026-01", supported: true },
      { handle: "2026-04", displayName: "2026-04", supported: true },
      { handle: "2026-07", displayName: "2026-07", supported: true },
      { handle: "2026-10", displayName: "2026-10", supported: true },
      { handle: "unstable", displayName: "Unstable", supported: true }
    ],
    node: (_src, args, ctx) => lookupNodeByGid(ctx, args.id),
    nodes: (_src, args, ctx) => {
      if (args.ids.length > 250) {
        throw new GraphQLError(`Requesting ${args.ids.length} nodes exceeds the maximum allowed limit of 250.`, {
          extensions: { code: "MAX_COMPLEXITY_EXCEEDED" }
        });
      }
      chargeWork(ctx, args.ids.length);
      return args.ids.map((id) => lookupNodeByGid(ctx, id));
    },
    product: (_src, args, ctx) => {
      const ss = getShopifyStore(ctx.store);
      let product = void 0;
      if (args.handle) {
        product = ss.products.findOneBy("handle", args.handle);
      } else if (args.id) {
        const parsed = parseGid(args.id);
        if (!parsed) {
          throw new GraphQLError(`Invalid global id '${args.id}'`, {
            extensions: { code: "INVALID_GLOBAL_ID" }
          });
        }
        if (parsed.type === "Product" && parsed.numericId !== null) {
          product = ss.products.get(parsed.numericId);
        }
      }
      if (!product || !isProductVisibleOnStorefront(ctx.store, product)) return null;
      return tagProduct(product);
    },
    productByHandle: (_src, args, ctx) => {
      const product = getShopifyStore(ctx.store).products.findOneBy("handle", args.handle);
      if (!product || !isProductVisibleOnStorefront(ctx.store, product)) return null;
      return tagProduct(product);
    },
    products: (_src, args, ctx) => {
      const visible = getVisibleStorefrontProducts(ctx.store);
      chargeWork(ctx, visible.length);
      const queried = filterProductsByQuery(ctx.store, visible, args.query, ctx.locale, { mode: "products" });
      if (preservesIncomingProductOrder(args.sortKey)) {
        queried.sort((a, b) => a.id - b.id);
      }
      const facets = computeProductFacets(ctx.store, queried, ctx.locale);
      const sorted = sortProducts(ctx.store, queried, args.sortKey, args.reverse, ctx.locale);
      const order = productKeysetOrder(ctx.store, sorted, args.sortKey, ctx.locale);
      const connection = paginateKeyset(sorted.map(tagProduct), args, (p) => String(p.entity.id), {
        order: {
          valuesOf: (p) => order.valuesOf(p.entity),
          compareValues: order.compareValues,
          direction: args.reverse ? "desc" : "asc"
        }
      });
      return {
        ...connection,
        filters: facets.map((f) => formatFilter(ctx, f))
      };
    },
    productRecommendations: (_src, args, ctx) => {
      const ss = getShopifyStore(ctx.store);
      let target = void 0;
      if (args.productHandle) {
        target = ss.products.findOneBy("handle", args.productHandle);
      } else if (args.productId) {
        const parsed = parseGid(args.productId);
        if (parsed && parsed.type === "Product" && parsed.numericId !== null) {
          target = ss.products.get(parsed.numericId);
        }
      }
      if (!target || !isProductVisibleOnStorefront(ctx.store, target)) return [];
      chargeWork(ctx, getVisibleStorefrontProducts(ctx.store).length);
      return getProductRecommendations(ctx.store, target, args.intent).map(tagProduct);
    },
    productTags: (_src, args, ctx) => {
      const visibleProducts = getVisibleStorefrontProducts(ctx.store);
      chargeWork(ctx, visibleProducts.length);
      const tags = Array.from(new Set(visibleProducts.flatMap((p) => p.tags))).sort((a, b) => a.localeCompare(b));
      return paginateKeyset(tags, { first: args.first }, (tag) => tag, {
        order: { valuesOf: (tag) => [tag], compareValues: compareTextOrderTuples, direction: "asc" }
      });
    },
    productTypes: (_src, args, ctx) => {
      const visibleProducts = getVisibleStorefrontProducts(ctx.store);
      chargeWork(ctx, visibleProducts.length);
      const types = Array.from(new Set(visibleProducts.map((p) => p.product_type).filter(Boolean))).sort(
        (a, b) => a.localeCompare(b)
      );
      return paginateKeyset(types, { first: args.first }, (t) => t, {
        order: { valuesOf: (type) => [type], compareValues: compareTextOrderTuples, direction: "asc" }
      });
    },
    collection: (_src, args, ctx) => {
      const ss = getShopifyStore(ctx.store);
      let col = void 0;
      if (args.handle) {
        col = ss.collections.findOneBy("handle", args.handle);
      } else if (args.id) {
        const parsed = parseGid(args.id);
        if (!parsed) {
          throw new GraphQLError(`Invalid global id '${args.id}'`, {
            extensions: { code: "INVALID_GLOBAL_ID" }
          });
        }
        if (parsed.type === "Collection" && parsed.numericId !== null) {
          col = ss.collections.get(parsed.numericId);
        }
      }
      if (!col || !isCollectionVisibleOnStorefront(ctx.store, col)) return null;
      return tagCollection(col);
    },
    collectionByHandle: (_src, args, ctx) => {
      const col = getShopifyStore(ctx.store).collections.findOneBy("handle", args.handle);
      if (!col || !isCollectionVisibleOnStorefront(ctx.store, col)) return null;
      return tagCollection(col);
    },
    collections: (_src, args, ctx) => {
      let cols = getVisibleStorefrontCollections(ctx.store);
      chargeWork(ctx, cols.length);
      if (args.query?.trim()) {
        const q = args.query.trim().toLowerCase();
        cols = cols.filter(
          (c) => c.title.toLowerCase().includes(q) || c.handle.toLowerCase().includes(q) || c.description.toLowerCase().includes(q)
        );
      }
      const sortKey = args.sortKey === "TITLE" || args.sortKey === "UPDATED_AT" ? args.sortKey : "ID";
      cols.sort((a, b) => {
        if (sortKey === "TITLE") return a.title.localeCompare(b.title) || a.id - b.id;
        if (sortKey === "UPDATED_AT")
          return compareTimestamps(a.updated_at_override, b.updated_at_override) || a.id - b.id;
        return a.id - b.id;
      });
      if (args.reverse) cols.reverse();
      const order = fieldKeysetOrder(
        (c) => {
          if (sortKey === "TITLE") return [c.title];
          if (sortKey === "UPDATED_AT") return timestampSortKey(c.updated_at_override);
          return [c.id];
        },
        (c) => c.id
      );
      return {
        ...paginateKeyset(cols.map(tagCollection), args, (c) => String(c.entity.id), {
          order: {
            valuesOf: (c) => order.valuesOf(c.entity),
            compareValues: order.compareValues,
            direction: args.reverse ? "desc" : "asc"
          }
        }),
        totalCount: cols.length
      };
    },
    cart: (_src, args, ctx) => {
      const cart = getCartByGid(ctx.store, args.id);
      return cart ? tagCart(cart) : null;
    },
    menu: (_src, args, ctx) => {
      const menu = getShopifyStore(ctx.store).menus.findOneBy("handle", args.handle);
      return menu ? tagMenu(menu) : null;
    },
    page: (_src, args, ctx) => {
      const ss = getShopifyStore(ctx.store);
      let page = void 0;
      if (args.handle) {
        page = ss.pages.findOneBy("handle", args.handle);
      } else if (args.id) {
        const parsed = parseGid(args.id);
        if (parsed && parsed.type === "Page" && parsed.numericId !== null) {
          page = ss.pages.get(parsed.numericId);
        }
      }
      return page ? tagPage(page) : null;
    },
    pageByHandle: (_src, args, ctx) => {
      const page = getShopifyStore(ctx.store).pages.findOneBy("handle", args.handle);
      return page ? tagPage(page) : null;
    },
    pages: (_src, args, ctx) => {
      let pages = getShopifyStore(ctx.store).pages.all();
      chargeWork(ctx, pages.length);
      if (args.query?.trim()) {
        const q = args.query.trim().toLowerCase();
        pages = pages.filter((p) => p.title.toLowerCase().includes(q) || p.handle.toLowerCase().includes(q));
      }
      const sortKey = args.sortKey === "TITLE" || args.sortKey === "UPDATED_AT" ? args.sortKey : "ID";
      pages.sort((a, b) => {
        if (sortKey === "TITLE") return a.title.localeCompare(b.title) || a.id - b.id;
        if (sortKey === "UPDATED_AT")
          return compareTimestamps(a.updated_at_override, b.updated_at_override) || a.id - b.id;
        return a.id - b.id;
      });
      if (args.reverse) pages.reverse();
      const order = fieldKeysetOrder(
        (p) => {
          if (sortKey === "TITLE") return [p.title];
          if (sortKey === "UPDATED_AT") return timestampSortKey(p.updated_at_override);
          return [p.id];
        },
        (p) => p.id
      );
      return paginateKeyset(pages.map(tagPage), args, (p) => String(p.entity.id), {
        order: {
          valuesOf: (p) => order.valuesOf(p.entity),
          compareValues: order.compareValues,
          direction: args.reverse ? "desc" : "asc"
        }
      });
    },
    blog: (_src, args, ctx) => {
      const ss = getShopifyStore(ctx.store);
      let blog = void 0;
      if (args.handle) {
        blog = ss.blogs.findOneBy("handle", args.handle);
      } else if (args.id) {
        const parsed = parseGid(args.id);
        if (parsed && parsed.type === "Blog" && parsed.numericId !== null) {
          blog = ss.blogs.get(parsed.numericId);
        }
      }
      return blog ? tagBlog(blog) : null;
    },
    blogByHandle: (_src, args, ctx) => {
      const blog = getShopifyStore(ctx.store).blogs.findOneBy("handle", args.handle);
      return blog ? tagBlog(blog) : null;
    },
    blogs: (_src, args, ctx) => {
      let blogs = getShopifyStore(ctx.store).blogs.all();
      chargeWork(ctx, blogs.length);
      if (args.query?.trim()) {
        const q = args.query.trim().toLowerCase();
        blogs = blogs.filter((b) => b.title.toLowerCase().includes(q) || b.handle.toLowerCase().includes(q));
      }
      const sortKey = args.sortKey === "TITLE" || args.sortKey === "HANDLE" ? args.sortKey : "ID";
      blogs.sort((a, b) => {
        if (sortKey === "TITLE") return a.title.localeCompare(b.title) || a.id - b.id;
        if (sortKey === "HANDLE") return a.handle.localeCompare(b.handle) || a.id - b.id;
        return a.id - b.id;
      });
      if (args.reverse) blogs.reverse();
      const order = fieldKeysetOrder(
        (b) => {
          if (sortKey === "TITLE") return [b.title];
          if (sortKey === "HANDLE") return [b.handle];
          return [b.id];
        },
        (b) => b.id
      );
      return paginateKeyset(blogs.map(tagBlog), args, (b) => String(b.entity.id), {
        order: {
          valuesOf: (b) => order.valuesOf(b.entity),
          compareValues: order.compareValues,
          direction: args.reverse ? "desc" : "asc"
        }
      });
    },
    article: (_src, args, ctx) => {
      const parsed = parseGid(args.id);
      if (!parsed || parsed.type !== "Article" || parsed.numericId === null) return null;
      const article = getShopifyStore(ctx.store).articles.get(parsed.numericId);
      return article && isArticleVisibleOnStorefront(ctx.store, article) ? tagArticle(article) : null;
    },
    articles: (_src, args, ctx) => {
      let articles = getVisibleStorefrontArticles(ctx.store);
      chargeWork(ctx, articles.length);
      if (args.query?.trim()) {
        const q = args.query.trim().toLowerCase();
        articles = articles.filter((a) => a.title.toLowerCase().includes(q) || a.content.toLowerCase().includes(q));
      }
      articles = sortArticles(ctx.store, articles, args.sortKey);
      if (args.reverse) articles.reverse();
      const order = articleKeysetOrder(ctx.store, args.sortKey);
      return paginateKeyset(articles.map(tagArticle), args, (a) => String(a.entity.id), {
        order: {
          valuesOf: (a) => order.valuesOf(a.entity),
          compareValues: order.compareValues,
          direction: args.reverse ? "desc" : "asc"
        }
      });
    },
    sitemap: (_src, args) => ({ type: args.type }),
    metaobject: (_src, args, ctx) => {
      const ss = getShopifyStore(ctx.store);
      if (args.handle) {
        const list = getStorefrontMetaobjects(ctx.store, args.handle.type);
        const found = list.find((m) => m.handle === args.handle.handle);
        return found ? tagMetaobject(found) : null;
      }
      if (args.id) {
        const parsed = parseGid(args.id);
        if (parsed && parsed.type === "Metaobject" && parsed.numericId !== null) {
          const found = ss.metaobjects.get(parsed.numericId);
          if (!found) return null;
          const def = ss.metaobjectDefinitions.findOneBy("type", found.type);
          if (def && def.storefront_access !== "PUBLIC_READ") return null;
          return tagMetaobject(found);
        }
      }
      return null;
    },
    metaobjects: (_src, args, ctx) => {
      const list = [...getStorefrontMetaobjects(ctx.store, args.type)];
      chargeWork(ctx, list.length);
      const byUpdatedAt = args.sortKey === "updated_at";
      if (byUpdatedAt) {
        list.sort((a, b) => compareTimestamps(a.updated_at_override, b.updated_at_override) || a.id - b.id);
      } else {
        list.sort((a, b) => a.id - b.id);
      }
      if (args.reverse) list.reverse();
      const order = fieldKeysetOrder(
        (m) => byUpdatedAt ? timestampSortKey(m.updated_at_override) : [m.id],
        (m) => m.id
      );
      return paginateKeyset(list.map(tagMetaobject), args, (m) => String(m.entity.id), {
        order: {
          valuesOf: (m) => order.valuesOf(m.entity),
          compareValues: order.compareValues,
          direction: args.reverse ? "desc" : "asc"
        }
      });
    },
    search: (_src, args, ctx) => {
      const requestedTypes = args.types !== void 0 && args.types !== null ? args.types : ["PRODUCT"];
      if (requestedTypes.length === 0) {
        return {
          edges: [],
          nodes: [],
          pageInfo: { hasNextPage: false, hasPreviousPage: false, startCursor: null, endCursor: null },
          totalCount: 0,
          productFilters: []
        };
      }
      const dedupedTypes = Array.from(new Set(requestedTypes));
      const allowedTypes = dedupedTypes.filter((t) => {
        const resource = t === "PRODUCT" ? "Product" : t === "PAGE" ? "Page" : "Article";
        return checkStorefrontResourceAccess(ctx.auth, ctx.store, resource) === null;
      });
      if (allowedTypes.length === 0) {
        throw new GraphQLError("Access denied for requested search resource types.", {
          extensions: { code: "ACCESS_DENIED" }
        });
      }
      const store = getShopifyStore(ctx.store);
      let scanCost = 0;
      if (allowedTypes.includes("PRODUCT")) {
        scanCost += getVisibleStorefrontProducts(ctx.store).length * (1 + (args.productFilters?.length ?? 0));
      }
      if (allowedTypes.includes("PAGE")) scanCost += store.pages.all().length;
      if (allowedTypes.includes("ARTICLE")) scanCost += getVisibleStorefrontArticles(ctx.store).length;
      chargeWork(ctx, scanCost);
      const { items, productFilters } = runSearch(
        ctx.store,
        { ...args, types: allowedTypes },
        ctx.locale,
        metafieldFilterAccess(ctx)
      );
      const tagged = items.map((item) => {
        if (item.kind === "Product") return tagProduct(item.entity);
        if (item.kind === "Page") return tagPage(item.entity);
        return tagArticle(item.entity);
      });
      const unavailableMode = args.unavailableProducts ?? "LAST";
      const reverse = Boolean(args.reverse);
      const productEntities = items.flatMap((item) => item.kind === "Product" ? [item.entity] : []);
      const productOrder = productKeysetOrder(
        ctx.store,
        productEntities,
        args.sortKey === "PRICE" ? "PRICE" : "ID",
        ctx.locale
      );
      const valuesOf = (item) => {
        if (item.__kind === "Page") return [1, 0, 0, item.entity.id];
        if (item.__kind === "Article") return [2, 0, 0, item.entity.id];
        const rank = unavailableMode === "LAST" && !isProductAvailableForSale(ctx.store, item.entity.id) ? 3 : 0;
        const [sortValue] = productOrder.valuesOf(item.entity);
        return [rank, 1, Number(sortValue ?? item.entity.id), item.entity.id];
      };
      const compareValues = (a, b) => {
        const rank = Number(a[0]) - Number(b[0]);
        if (rank !== 0) return rank;
        const kind = Number(a[1]);
        const kindDiff = kind - Number(b[1]);
        if (kindDiff !== 0) return kindDiff;
        const directional = kind === 1 && reverse ? -1 : 1;
        const value = Number(a[2]) - Number(b[2]);
        if (value !== 0) return directional * value;
        return directional * (Number(a[3]) - Number(b[3]));
      };
      const ordered = [...tagged].sort((a, b) => compareValues(valuesOf(a), valuesOf(b)));
      const connection = paginateKeyset(ordered, args, (item) => `${item.__kind}:${item.entity.id}`, {
        // Bucket ranks ascend along the list; product values and ids already encode `reverse`, so
        // the comparator is ascending while cursors are minted for the requested direction only.
        order: { valuesOf, compareValues, direction: "asc", cursorDirection: reverse ? "desc" : "asc" }
      });
      return {
        ...connection,
        totalCount: items.length,
        productFilters: productFilters.map((f) => formatFilter(ctx, f))
      };
    },
    predictiveSearch: (_src, args, ctx) => {
      const requestedTypes = args.types !== void 0 && args.types !== null ? args.types : ["PRODUCT", "COLLECTION", "PAGE", "ARTICLE", "QUERY"];
      if (requestedTypes.length === 0) {
        return { products: [], collections: [], pages: [], articles: [], queries: [] };
      }
      const dedupedTypes = Array.from(new Set(requestedTypes));
      const allowedTypes = dedupedTypes.filter((t) => {
        const resource = t === "PRODUCT" || t === "QUERY" ? "Product" : t === "COLLECTION" ? "Collection" : t === "PAGE" ? "Page" : "Article";
        return checkStorefrontResourceAccess(ctx.auth, ctx.store, resource) === null;
      });
      if (allowedTypes.length === 0) {
        throw new GraphQLError("Access denied for requested predictive search resource types.", {
          extensions: { code: "ACCESS_DENIED" }
        });
      }
      const searchableFields = args.searchableFields ? Array.from(new Set(args.searchableFields)) : args.searchableFields;
      const store = getShopifyStore(ctx.store);
      let scanCost = 0;
      if (allowedTypes.includes("PRODUCT") || allowedTypes.includes("QUERY") && args.query.trim()) {
        scanCost += getVisibleStorefrontProducts(ctx.store).length;
      }
      if (allowedTypes.includes("COLLECTION")) scanCost += getVisibleStorefrontCollections(ctx.store).length;
      if (allowedTypes.includes("PAGE")) scanCost += store.pages.all().length;
      if (allowedTypes.includes("ARTICLE")) scanCost += getVisibleStorefrontArticles(ctx.store).length;
      chargeWork(ctx, scanCost);
      const res = runPredictiveSearch(ctx.store, { ...args, types: allowedTypes, searchableFields }, ctx.locale);
      return {
        products: res.products.map(tagProduct),
        collections: res.collections.map(tagCollection),
        pages: res.pages.map(tagPage),
        articles: res.articles.map(tagArticle),
        queries: res.queries
      };
    },
    locations: (_src, args, ctx) => {
      const locs = getShopifyStore(ctx.store).locations.all().filter((l) => l.active).map((l) => ({
        id: `gid://shopify/Location/${l.id}`,
        name: l.name,
        address: {
          city: l.city,
          country: l.country_code,
          countryCode: l.country_code,
          formatted: [l.city, l.country_code].filter(Boolean)
        }
      }));
      if (args.reverse) locs.reverse();
      chargeWork(ctx, locs.length);
      return paginateKeyset(locs, args, (l) => l.id);
    },
    urlRedirects: () => ({
      edges: [],
      nodes: [],
      pageInfo: { hasNextPage: false, hasPreviousPage: false, startCursor: null, endCursor: null }
    })
  }
};
var STOREFRONT_SCHEMA_VERSION = "2026-10";
var STOREFRONT_SDL = 'schema {\n  query: QueryRoot\n  mutation: Mutation\n}\n\ndirective @accessRestricted(reason: String = null) on FIELD_DEFINITION | OBJECT\n\ndirective @inContext(buyer: BuyerInput, channelId: ID, country: CountryCode, language: LanguageCode, preferredLocationId: ID, visitorConsent: VisitorConsent) on MUTATION | QUERY\n\ntype ApiVersion {\n  displayName: String!\n  handle: String!\n  supported: Boolean!\n}\n\ninput ApplePayWalletContentInput {\n  billingAddress: MailingAddressInput!\n  data: String!\n  header: ApplePayWalletHeaderInput!\n  lastDigits: String\n  signature: String!\n  version: String!\n}\n\ninput ApplePayWalletHeaderInput {\n  applicationData: String\n  ephemeralPublicKey: String!\n  publicKeyHash: String!\n  transactionId: String!\n}\n\ntype AppliedGiftCard implements Node {\n  amountUsed: MoneyV2!\n  amountUsedV2: MoneyV2! @deprecated(reason: "Use `amountUsed` instead.")\n  balance: MoneyV2!\n  balanceV2: MoneyV2! @deprecated(reason: "Use `balance` instead.")\n  id: ID!\n  lastCharacters: String!\n  presentmentAmountUsed: MoneyV2!\n}\n\ntype Article implements HasMetafields & Node & OnlineStorePublishable & Trackable {\n  author: ArticleAuthor! @deprecated(reason: "Use `authorV2` instead.")\n  authorV2: ArticleAuthor\n  blog: Blog!\n  comments(after: String, before: String, first: Int, last: Int, reverse: Boolean = false): CommentConnection!\n  content(truncateAt: Int): String!\n  contentHtml: HTML!\n  excerpt(truncateAt: Int): String\n  excerptHtml: HTML\n  handle: String!\n  id: ID!\n  image: Image\n  metafield(key: String!, namespace: String): Metafield\n  metafields(identifiers: [HasMetafieldsIdentifier!]!): [Metafield]!\n  onlineStoreUrl: URL\n  publishedAt: DateTime!\n  seo: SEO\n  tags: [String!]!\n  title: String!\n  trackingParameters: String\n}\n\ntype ArticleAuthor {\n  bio: String\n  email: String!\n  firstName: String!\n  lastName: String!\n  name: String!\n}\n\ntype ArticleConnection {\n  edges: [ArticleEdge!]!\n  nodes: [Article!]!\n  pageInfo: PageInfo!\n}\n\ntype ArticleEdge {\n  cursor: String!\n  node: Article!\n}\n\nenum ArticleSortKeys {\n  AUTHOR\n  BLOG_TITLE\n  ID\n  PUBLISHED_AT\n  RELEVANCE\n  TITLE\n  UPDATED_AT\n}\n\ntype Attribute {\n  key: String!\n  value: String\n}\n\ninput AttributeInput {\n  key: String!\n  value: String!\n}\n\ntype AutomaticDiscountApplication implements DiscountApplication {\n  allocationMethod: DiscountApplicationAllocationMethod!\n  targetSelection: DiscountApplicationTargetSelection!\n  targetType: DiscountApplicationTargetType!\n  title: String!\n  value: PricingValue!\n}\n\ninterface BaseCartDiscountApplication {\n  allocationMethod: DiscountApplicationAllocationMethod!\n  targetSelection: DiscountApplicationTargetSelection!\n  targetType: DiscountApplicationTargetType!\n  totalAllocatedAmount: MoneyV2!\n  value: PricingValue!\n}\n\ninterface BaseCartLine implements Node {\n  attribute(key: String!): Attribute\n  attributes: [Attribute!]!\n  cost: CartLineCost!\n  discountAllocations(lineLevelOnly: Boolean = true): [CartDiscountAllocation!]!\n  estimatedCost: CartLineEstimatedCost! @deprecated(reason: "Use `cost` instead.")\n  id: ID!\n  merchandise: Merchandise!\n  quantity: Int!\n  sellingPlanAllocation: SellingPlanAllocation\n  viewKey: String\n}\n\ntype BaseCartLineConnection {\n  edges: [BaseCartLineEdge!]!\n  nodes: [BaseCartLine!]!\n  pageInfo: PageInfo!\n}\n\ntype BaseCartLineEdge {\n  cursor: String!\n  node: BaseCartLine!\n}\n\ntype Blog implements HasMetafields & Node & OnlineStorePublishable {\n  articleByHandle(handle: String!): Article\n  articles(after: String, before: String, first: Int, last: Int, query: String, reverse: Boolean = false, sortKey: ArticleSortKeys = ID): ArticleConnection!\n  authors: [ArticleAuthor!]!\n  handle: String!\n  id: ID!\n  metafield(key: String!, namespace: String): Metafield\n  metafields(identifiers: [HasMetafieldsIdentifier!]!): [Metafield]!\n  onlineStoreUrl: URL\n  seo: SEO\n  title: String!\n}\n\ntype BlogConnection {\n  edges: [BlogEdge!]!\n  nodes: [Blog!]!\n  pageInfo: PageInfo!\n}\n\ntype BlogEdge {\n  cursor: String!\n  node: Blog!\n}\n\nenum BlogSortKeys {\n  HANDLE\n  ID\n  RELEVANCE\n  TITLE\n}\n\ntype Brand {\n  colors: BrandColors!\n  coverImage: MediaImage\n  logo: MediaImage\n  shortDescription: String\n  slogan: String\n  squareLogo: MediaImage\n}\n\ntype BrandColorGroup {\n  background: Color\n  foreground: Color\n}\n\ntype BrandColors {\n  primary: [BrandColorGroup!]!\n  secondary: [BrandColorGroup!]!\n}\n\ninput BuyerInput {\n  companyLocationId: ID\n  customerAccessToken: String!\n}\n\nenum CardBrand {\n  AMERICAN_EXPRESS\n  DINERS_CLUB\n  DISCOVER\n  JCB\n  MASTERCARD\n  VISA\n}\n\ntype Cart implements HasMetafields & Node {\n  appliedGiftCards: [AppliedGiftCard!]!\n  attribute(key: String!): Attribute\n  attributes: [Attribute!]!\n  buyerIdentity: CartBuyerIdentity!\n  checkoutUrl: URL!\n  cost: CartCost!\n  createdAt: DateTime!\n  delivery: CartDelivery!\n  deliveryGroups(after: String, before: String, first: Int, last: Int, reverse: Boolean = false, withCarrierRates: Boolean = false): CartDeliveryGroupConnection!\n  discountAllocations: [CartDiscountAllocation!]! @deprecated(reason: "Use `cart.lines[].discountAllocations(lineLevelOnly: false)` and `cart.deliveryGroups[].discountAllocations` instead.")\n  discountApplications: [BaseCartDiscountApplication!]!\n  discountCodes: [CartDiscountCode!]!\n  estimatedCost: CartEstimatedCost! @deprecated(reason: "Use `cost` instead.")\n  id: ID!\n  lines(after: String, before: String, first: Int, last: Int, reverse: Boolean = false): BaseCartLineConnection!\n  metafield(key: String!, namespace: String): Metafield\n  metafields(identifiers: [HasMetafieldsIdentifier!]!): [Metafield]!\n  note: String\n  totalQuantity: Int!\n  updatedAt: DateTime!\n}\n\nunion CartAddress = CartDeliveryAddress\n\ninput CartAddressInput @oneOf {\n  copyFromCustomerAddressId: ID\n  deliveryAddress: CartDeliveryAddressInput\n}\n\ntype CartAttributesUpdatePayload {\n  cart: Cart\n  userErrors: [CartUserError!]!\n  warnings: [CartWarning!]!\n}\n\ntype CartAutomaticDiscountAllocation implements CartDiscountAllocation {\n  discountApplication: CartDiscountApplication! @deprecated(reason: "Use `sourceDiscountApplication` instead.")\n  discountedAmount: MoneyV2!\n  sourceDiscountApplication: BaseCartDiscountApplication!\n  targetType: DiscountApplicationTargetType!\n  title: String!\n}\n\ntype CartAutomaticDiscountApplication implements BaseCartDiscountApplication {\n  allocationMethod: DiscountApplicationAllocationMethod!\n  targetSelection: DiscountApplicationTargetSelection!\n  targetType: DiscountApplicationTargetType!\n  title: String!\n  totalAllocatedAmount: MoneyV2!\n  value: PricingValue!\n}\n\ntype CartBillingAddressUpdatePayload {\n  cart: Cart\n  userErrors: [CartUserError!]!\n  warnings: [CartWarning!]!\n}\n\ntype CartBuyerIdentity {\n  countryCode: CountryCode\n  customer: Customer\n  deliveryAddressPreferences: [DeliveryAddress!]! @deprecated(reason: "Use `cart.delivery` instead.")\n  email: String\n  phone: String\n  preferences: CartPreferences\n  purchasingCompany: PurchasingCompany\n}\n\ninput CartBuyerIdentityInput {\n  companyLocationId: ID\n  countryCode: CountryCode\n  customerAccessToken: String\n  deliveryAddressPreferences: [DeliveryAddressInput!] @deprecated(reason: "Use `cart.delivery` instead.")\n  email: String\n  phone: String\n  preferences: CartPreferencesInput\n}\n\ntype CartBuyerIdentityUpdatePayload {\n  cart: Cart\n  userErrors: [CartUserError!]!\n  warnings: [CartWarning!]!\n}\n\nenum CartCardSource {\n  SAVED_CREDIT_CARD\n}\n\ntype CartClonePayload {\n  cart: Cart\n  userErrors: [CartUserError!]!\n  warnings: [CartWarning!]!\n}\n\ntype CartCodeDiscountAllocation implements CartDiscountAllocation {\n  code: String!\n  discountApplication: CartDiscountApplication! @deprecated(reason: "Use `sourceDiscountApplication` instead.")\n  discountedAmount: MoneyV2!\n  sourceDiscountApplication: BaseCartDiscountApplication!\n  targetType: DiscountApplicationTargetType!\n}\n\ntype CartCodeDiscountApplication implements BaseCartDiscountApplication {\n  allocationMethod: DiscountApplicationAllocationMethod!\n  code: String!\n  targetSelection: DiscountApplicationTargetSelection!\n  targetType: DiscountApplicationTargetType!\n  totalAllocatedAmount: MoneyV2!\n  value: PricingValue!\n}\n\nunion CartCompletionAction = CompletePaymentChallenge\n\ntype CartCompletionActionRequired {\n  action: CartCompletionAction\n  id: String!\n}\n\nunion CartCompletionAttemptResult = CartCompletionActionRequired | CartCompletionFailed | CartCompletionProcessing | CartCompletionSuccess\n\ntype CartCompletionFailed {\n  errors: [CompletionError!]!\n  id: String!\n}\n\ntype CartCompletionProcessing {\n  id: String!\n  pollDelay: Int!\n}\n\ntype CartCompletionSuccess {\n  completedAt: DateTime\n  id: String!\n  orderId: ID!\n  orderUrl: URL!\n}\n\ntype CartCost {\n  checkoutChargeAmount: MoneyV2!\n  subtotalAmount: MoneyV2!\n  subtotalAmountEstimated: Boolean!\n  totalAmount: MoneyV2!\n  totalAmountEstimated: Boolean!\n  totalDutyAmount: MoneyV2 @deprecated(reason: "Tax and duty amounts are no longer available and will be removed in a future version.\\nPlease see [the changelog](https://shopify.dev/changelog/tax-and-duties-are-deprecated-in-storefront-cart-api)\\nfor more information.\\n")\n  totalDutyAmountEstimated: Boolean! @deprecated(reason: "Tax and duty amounts are no longer available and will be removed in a future version.\\nPlease see [the changelog](https://shopify.dev/changelog/tax-and-duties-are-deprecated-in-storefront-cart-api)\\nfor more information.\\n")\n  totalTaxAmount: MoneyV2 @deprecated(reason: "Tax and duty amounts are no longer available and will be removed in a future version.\\nPlease see [the changelog](https://shopify.dev/changelog/tax-and-duties-are-deprecated-in-storefront-cart-api)\\nfor more information.\\n")\n  totalTaxAmountEstimated: Boolean! @deprecated(reason: "Tax and duty amounts are no longer available and will be removed in a future version.\\nPlease see [the changelog](https://shopify.dev/changelog/tax-and-duties-are-deprecated-in-storefront-cart-api)\\nfor more information.\\n")\n}\n\ntype CartCreatePayload {\n  cart: Cart\n  userErrors: [CartUserError!]!\n  warnings: [CartWarning!]!\n}\n\ntype CartCustomDiscountAllocation implements CartDiscountAllocation {\n  discountApplication: CartDiscountApplication! @deprecated(reason: "Use `sourceDiscountApplication` instead.")\n  discountedAmount: MoneyV2!\n  sourceDiscountApplication: BaseCartDiscountApplication!\n  targetType: DiscountApplicationTargetType!\n  title: String!\n}\n\ntype CartCustomDiscountApplication implements BaseCartDiscountApplication {\n  allocationMethod: DiscountApplicationAllocationMethod!\n  targetSelection: DiscountApplicationTargetSelection!\n  targetType: DiscountApplicationTargetType!\n  title: String!\n  totalAllocatedAmount: MoneyV2!\n  value: PricingValue!\n}\n\ntype CartDelivery {\n  addresses(selected: Boolean = false): [CartSelectableAddress!]!\n}\n\ntype CartDeliveryAddress {\n  address1: String\n  address2: String\n  city: String\n  company: String\n  countryCode: String\n  firstName: String\n  formatted(withCompany: Boolean = true, withName: Boolean = false): [String!]!\n  formattedArea: String\n  lastName: String\n  latitude: Float\n  longitude: Float\n  name: String\n  phone: String\n  provinceCode: String\n  zip: String\n}\n\ninput CartDeliveryAddressInput {\n  address1: String\n  address2: String\n  city: String\n  company: String\n  countryCode: CountryCode\n  firstName: String\n  lastName: String\n  phone: String\n  provinceCode: String\n  zip: String\n}\n\ntype CartDeliveryAddressesAddPayload {\n  cart: Cart\n  userErrors: [CartUserError!]!\n  warnings: [CartWarning!]!\n}\n\ntype CartDeliveryAddressesRemovePayload {\n  cart: Cart\n  userErrors: [CartUserError!]!\n  warnings: [CartWarning!]!\n}\n\ntype CartDeliveryAddressesReplacePayload {\n  cart: Cart\n  userErrors: [CartUserError!]!\n  warnings: [CartWarning!]!\n}\n\ntype CartDeliveryAddressesUpdatePayload {\n  cart: Cart\n  userErrors: [CartUserError!]!\n  warnings: [CartWarning!]!\n}\n\ntype CartDeliveryCoordinatesPreference {\n  countryCode: CountryCode!\n  latitude: Float!\n  longitude: Float!\n}\n\ninput CartDeliveryCoordinatesPreferenceInput {\n  countryCode: CountryCode!\n  latitude: Float!\n  longitude: Float!\n}\n\ntype CartDeliveryGroup {\n  cartLines(after: String, before: String, first: Int, last: Int, reverse: Boolean = false): BaseCartLineConnection!\n  deliveryAddress: MailingAddress!\n  deliveryOptions: [CartDeliveryOption!]!\n  discountAllocations: [CartDiscountAllocation!]!\n  groupType: CartDeliveryGroupType!\n  id: ID!\n  selectedDeliveryOption: CartDeliveryOption\n}\n\ntype CartDeliveryGroupConnection {\n  edges: [CartDeliveryGroupEdge!]!\n  nodes: [CartDeliveryGroup!]!\n  pageInfo: PageInfo!\n}\n\ntype CartDeliveryGroupEdge {\n  cursor: String!\n  node: CartDeliveryGroup!\n}\n\nenum CartDeliveryGroupType {\n  ONE_TIME_PURCHASE\n  SUBSCRIPTION\n}\n\ninput CartDeliveryInput {\n  addresses: [CartSelectableAddressInput!]\n}\n\ntype CartDeliveryOption {\n  code: String\n  deliveryMethodType: DeliveryMethodType!\n  description: String\n  estimatedCost: MoneyV2!\n  handle: String!\n  title: String\n}\n\ntype CartDeliveryPreference {\n  coordinates: CartDeliveryCoordinatesPreference\n  deliveryMethod: [PreferenceDeliveryMethodType!]!\n  pickupHandle: [String!]!\n}\n\ninput CartDeliveryPreferenceInput {\n  coordinates: CartDeliveryCoordinatesPreferenceInput\n  deliveryMethod: [PreferenceDeliveryMethodType!]\n  pickupHandle: [String!]\n}\n\ninput CartDirectPaymentMethodInput {\n  acceptedSubscriptionTerms: Boolean = false\n  billingAddress: MailingAddressInput!\n  cardSource: CartCardSource\n  sessionId: String!\n}\n\ninterface CartDiscountAllocation {\n  discountApplication: CartDiscountApplication! @deprecated(reason: "Use `sourceDiscountApplication` instead.")\n  discountedAmount: MoneyV2!\n  sourceDiscountApplication: BaseCartDiscountApplication!\n  targetType: DiscountApplicationTargetType!\n}\n\ntype CartDiscountApplication {\n  allocationMethod: DiscountApplicationAllocationMethod!\n  targetSelection: DiscountApplicationTargetSelection!\n  targetType: DiscountApplicationTargetType!\n  value: PricingValue!\n}\n\ntype CartDiscountCode {\n  applicable: Boolean!\n  code: String!\n}\n\ntype CartDiscountCodesUpdatePayload {\n  cart: Cart\n  userErrors: [CartUserError!]!\n  warnings: [CartWarning!]!\n}\n\nenum CartErrorCode {\n  ADDRESS_FIELD_CONTAINS_EMOJIS\n  ADDRESS_FIELD_CONTAINS_HTML_TAGS\n  ADDRESS_FIELD_CONTAINS_URL\n  ADDRESS_FIELD_DOES_NOT_MATCH_EXPECTED_PATTERN\n  ADDRESS_FIELD_IS_REQUIRED\n  ADDRESS_FIELD_IS_TOO_LONG\n  BUNDLES_AND_ADDONS_CANNOT_BE_MIXED\n  BUYER_CANNOT_PURCHASE_FOR_COMPANY_LOCATION\n  CART_TOO_LARGE\n  GIFT_CARD_RECIPIENT_INVALID\n  INVALID\n  INVALID_COMPANY_LOCATION\n  INVALID_DELIVERY_ADDRESS_ID\n  INVALID_DELIVERY_GROUP\n  INVALID_DELIVERY_OPTION\n  INVALID_INCREMENT\n  INVALID_MERCHANDISE_LINE\n  INVALID_METAFIELDS\n  INVALID_PAYMENT\n  INVALID_PAYMENT_DEFERRED_PAYMENT_REQUIRED\n  INVALID_PAYMENT_EMPTY_CART\n  INVALID_ZIP_CODE_FOR_COUNTRY\n  INVALID_ZIP_CODE_FOR_PROVINCE\n  LESS_THAN\n  MAXIMUM_EXCEEDED\n  MERCHANDISE_LINE_TRANSFORMERS_RUN_ERROR\n  MERCHANDISE_NOT_APPLICABLE\n  MINIMUM_NOT_MET\n  MISSING_CUSTOMER_ACCESS_TOKEN\n  MISSING_DISCOUNT_CODE\n  MISSING_NOTE\n  NOTE_TOO_LONG\n  ONLY_ONE_DELIVERY_ADDRESS_CAN_BE_SELECTED\n  PARENT_LINE_INVALID_REFERENCE\n  PARENT_LINE_NESTING_TOO_DEEP\n  PARENT_LINE_NOT_FOUND\n  PARENT_LINE_OPERATION_BLOCKED\n  PAYMENTS_CREDIT_CARD_BASE_EXPIRED\n  PAYMENTS_CREDIT_CARD_BASE_GATEWAY_NOT_SUPPORTED\n  PAYMENTS_CREDIT_CARD_GENERIC\n  PAYMENTS_CREDIT_CARD_MONTH_INCLUSION\n  PAYMENTS_CREDIT_CARD_NUMBER_INVALID\n  PAYMENTS_CREDIT_CARD_NUMBER_INVALID_FORMAT\n  PAYMENTS_CREDIT_CARD_VERIFICATION_VALUE_BLANK\n  PAYMENTS_CREDIT_CARD_VERIFICATION_VALUE_INVALID_FOR_CARD_TYPE\n  PAYMENTS_CREDIT_CARD_YEAR_EXPIRED\n  PAYMENTS_CREDIT_CARD_YEAR_INVALID_EXPIRY_YEAR\n  PAYMENT_METHOD_NOT_APPLICABLE\n  PAYMENT_METHOD_NOT_SUPPORTED\n  PENDING_DELIVERY_GROUPS\n  PROVINCE_NOT_FOUND\n  SELLING_PLAN_NOT_APPLICABLE\n  SERVICE_UNAVAILABLE\n  TOO_MANY_DELIVERY_ADDRESSES\n  UNSPECIFIED_ADDRESS_ERROR\n  VALIDATION_CUSTOM\n  VARIANT_REQUIRES_SELLING_PLAN\n  ZIP_CODE_NOT_SUPPORTED\n}\n\ntype CartEstimatedCost {\n  checkoutChargeAmount: MoneyV2!\n  subtotalAmount: MoneyV2!\n  totalAmount: MoneyV2!\n  totalDutyAmount: MoneyV2\n  totalTaxAmount: MoneyV2\n}\n\ninput CartFreePaymentMethodInput {\n  billingAddress: MailingAddressInput!\n}\n\ntype CartGiftCardCodesAddPayload {\n  cart: Cart\n  userErrors: [CartUserError!]!\n  warnings: [CartWarning!]!\n}\n\ntype CartGiftCardCodesRemovePayload {\n  cart: Cart\n  userErrors: [CartUserError!]!\n  warnings: [CartWarning!]!\n}\n\ntype CartGiftCardCodesUpdatePayload {\n  cart: Cart\n  userErrors: [CartUserError!]!\n  warnings: [CartWarning!]!\n}\n\ninput CartInput {\n  attributes: [AttributeInput!]\n  buyerIdentity: CartBuyerIdentityInput\n  delivery: CartDeliveryInput\n  discountCodes: [String!]\n  giftCardCodes: [String!]\n  lines: [CartLineInput!]\n  metafields: [CartInputMetafieldInput!]\n  note: String\n  sourceName: String\n}\n\ninput CartInputMetafieldInput {\n  key: String!\n  type: String!\n  value: String!\n}\n\ntype CartLine implements BaseCartLine & Node {\n  attribute(key: String!): Attribute\n  attributes: [Attribute!]!\n  cost: CartLineCost!\n  discountAllocations(lineLevelOnly: Boolean = true): [CartDiscountAllocation!]!\n  estimatedCost: CartLineEstimatedCost! @deprecated(reason: "Use `cost` instead.")\n  id: ID!\n  instructions: CartLineInstructions!\n  merchandise: Merchandise!\n  parentRelationship: CartLineParentRelationship\n  quantity: Int!\n  sellingPlanAllocation: SellingPlanAllocation\n  viewKey: String\n}\n\ntype CartLineCost {\n  amountPerQuantity: MoneyV2!\n  compareAtAmountPerQuantity: MoneyV2\n  subtotalAmount: MoneyV2!\n  totalAmount: MoneyV2!\n}\n\ntype CartLineEstimatedCost {\n  amount: MoneyV2!\n  compareAtAmount: MoneyV2\n  subtotalAmount: MoneyV2!\n  totalAmount: MoneyV2!\n}\n\ninput CartLineInput {\n  attributes: [AttributeInput!]\n  merchandiseId: ID!\n  parent: CartLineParentInput\n  quantity: Int = 1\n  sellingPlanId: ID\n}\n\ntype CartLineInstructions {\n  canRemove: Boolean!\n  canUpdateQuantity: Boolean!\n}\n\ninput CartLineParentInput @oneOf {\n  lineId: ID\n  merchandiseId: ID\n}\n\ntype CartLineParentRelationship {\n  parent: CartLine!\n}\n\ninput CartLineUpdateInput {\n  attributes: [AttributeInput!]\n  id: ID\n  merchandiseId: ID\n  quantity: Int\n  sellingPlanId: ID\n  viewKey: String\n}\n\ntype CartLinesAddPayload {\n  cart: Cart\n  userErrors: [CartUserError!]!\n  warnings: [CartWarning!]!\n}\n\ntype CartLinesRemovePayload {\n  cart: Cart\n  userErrors: [CartUserError!]!\n  warnings: [CartWarning!]!\n}\n\ntype CartLinesUpdatePayload {\n  cart: Cart\n  userErrors: [CartUserError!]!\n  warnings: [CartWarning!]!\n}\n\ninput CartMetafieldDeleteInput {\n  key: String!\n  ownerId: ID!\n}\n\ntype CartMetafieldDeletePayload {\n  deletedId: ID\n  userErrors: [MetafieldDeleteUserError!]!\n}\n\ninput CartMetafieldsSetInput {\n  key: String!\n  ownerId: ID!\n  type: String!\n  value: String!\n}\n\ntype CartMetafieldsSetPayload {\n  metafields: [Metafield!]\n  userErrors: [MetafieldsSetUserError!]!\n}\n\ntype CartNoteUpdatePayload {\n  cart: Cart\n  userErrors: [CartUserError!]!\n  warnings: [CartWarning!]!\n}\n\ntype CartOperationError {\n  code: String!\n  message: String\n}\n\ninput CartPaymentInput {\n  amount: MoneyInput!\n  directPaymentMethod: CartDirectPaymentMethodInput\n  freePaymentMethod: CartFreePaymentMethodInput\n  sourceIdentifier: String\n  walletPaymentMethod: CartWalletPaymentMethodInput\n}\n\ntype CartPaymentUpdatePayload {\n  cart: Cart\n  userErrors: [CartUserError!]!\n  warnings: [CartWarning!]!\n}\n\ntype CartPreferences {\n  delivery: CartDeliveryPreference\n  wallet: [String!]\n}\n\ninput CartPreferencesInput {\n  delivery: CartDeliveryPreferenceInput\n  wallet: [String!]\n}\n\ntype CartPrepareForCompletionPayload {\n  result: CartPrepareForCompletionResult\n  userErrors: [CartUserError!]!\n}\n\nunion CartPrepareForCompletionResult = CartStatusNotReady | CartStatusReady | CartThrottled\n\ntype CartRemovePersonalDataPayload {\n  cart: Cart\n  userErrors: [CartUserError!]!\n  warnings: [CartWarning!]!\n}\n\ntype CartSelectableAddress {\n  address: CartAddress!\n  id: ID!\n  oneTimeUse: Boolean!\n  selected: Boolean!\n}\n\ninput CartSelectableAddressInput {\n  address: CartAddressInput!\n  oneTimeUse: Boolean\n  selected: Boolean\n  validationStrategy: DeliveryAddressValidationStrategy = COUNTRY_CODE_ONLY\n}\n\ninput CartSelectableAddressUpdateInput {\n  address: CartAddressInput\n  id: ID!\n  oneTimeUse: Boolean\n  selected: Boolean\n  validationStrategy: DeliveryAddressValidationStrategy = COUNTRY_CODE_ONLY\n}\n\ninput CartSelectedDeliveryOptionInput {\n  deliveryGroupId: ID!\n  deliveryOptionHandle: String!\n}\n\ntype CartSelectedDeliveryOptionsUpdatePayload {\n  cart: Cart\n  userErrors: [CartUserError!]!\n  warnings: [CartWarning!]!\n}\n\ntype CartStatusNotReady {\n  cart: Cart\n  errors: [CartOperationError!]!\n}\n\ntype CartStatusReady {\n  cart: Cart\n}\n\ntype CartSubmitForCompletionPayload {\n  result: CartSubmitForCompletionResult\n  userErrors: [CartUserError!]!\n}\n\nunion CartSubmitForCompletionResult = SubmitAlreadyAccepted | SubmitFailed | SubmitSuccess | SubmitThrottled\n\ntype CartThrottled {\n  cart: Cart\n  pollAfter: DateTime!\n}\n\ntype CartUserError implements DisplayableError {\n  code: CartErrorCode\n  field: [String!]\n  message: String!\n}\n\ninput CartWalletPaymentMethodInput {\n  applePayWalletContent: ApplePayWalletContentInput\n  shopPayWalletContent: ShopPayWalletContentInput\n}\n\ntype CartWarning {\n  code: CartWarningCode!\n  message: String!\n  target: ID!\n}\n\nenum CartWarningCode {\n  DISCOUNT_CODE_NOT_HONOURED\n  DISCOUNT_CURRENTLY_INACTIVE\n  DISCOUNT_CUSTOMER_NOT_ELIGIBLE\n  DISCOUNT_CUSTOMER_USAGE_LIMIT_REACHED\n  DISCOUNT_ELIGIBLE_CUSTOMER_MISSING\n  DISCOUNT_INCOMPATIBLE_PURCHASE_TYPE\n  DISCOUNT_NOT_FOUND\n  DISCOUNT_NO_ENTITLED_LINE_ITEMS\n  DISCOUNT_NO_ENTITLED_SHIPPING_LINES\n  DISCOUNT_PURCHASE_NOT_IN_RANGE\n  DISCOUNT_QUANTITY_NOT_IN_RANGE\n  DISCOUNT_USAGE_LIMIT_REACHED\n  DUPLICATE_DELIVERY_ADDRESS\n  MERCHANDISE_NOT_ENOUGH_STOCK\n  MERCHANDISE_OUT_OF_STOCK\n  MERCHANDISE_SELLING_PLAN_NOT_APPLICABLE_ON_COMPANY_LOCATION\n  PAYMENTS_GIFT_CARDS_UNAVAILABLE\n  PRODUCT_UNAVAILABLE_IN_BUYER_LOCATION\n}\n\ninput CategoryFilter {\n  id: String!\n}\n\ntype Collection implements HasMetafields & Node & OnlineStorePublishable & Trackable {\n  description(truncateAt: Int): String!\n  descriptionHtml: HTML!\n  handle: String!\n  id: ID!\n  image: Image\n  metafield(key: String!, namespace: String): Metafield\n  metafields(identifiers: [HasMetafieldsIdentifier!]!): [Metafield]!\n  onlineStoreUrl: URL\n  products(after: String, before: String, filters: [ProductFilter!], first: Int, last: Int, reverse: Boolean = false, sortKey: ProductCollectionSortKeys = COLLECTION_DEFAULT): ProductConnection!\n  seo: SEO!\n  title: String!\n  trackingParameters: String\n  updatedAt: DateTime!\n}\n\ntype CollectionConnection {\n  edges: [CollectionEdge!]!\n  nodes: [Collection!]!\n  pageInfo: PageInfo!\n  totalCount: UnsignedInt64!\n}\n\ntype CollectionEdge {\n  cursor: String!\n  node: Collection!\n}\n\nenum CollectionSortKeys {\n  ID\n  RELEVANCE\n  TITLE\n  UPDATED_AT\n}\n\nscalar Color\n\ntype Comment implements Node {\n  author: CommentAuthor!\n  content(truncateAt: Int): String!\n  contentHtml: HTML!\n  id: ID!\n}\n\ntype CommentAuthor {\n  email: String!\n  name: String!\n}\n\ntype CommentConnection {\n  edges: [CommentEdge!]!\n  nodes: [Comment!]!\n  pageInfo: PageInfo!\n}\n\ntype CommentEdge {\n  cursor: String!\n  node: Comment!\n}\n\ntype Company implements HasMetafields & Node {\n  createdAt: DateTime!\n  externalId: String\n  id: ID!\n  metafield(key: String!, namespace: String): Metafield\n  metafields(identifiers: [HasMetafieldsIdentifier!]!): [Metafield]!\n  name: String!\n  updatedAt: DateTime!\n}\n\ntype CompanyContact implements Node {\n  createdAt: DateTime!\n  id: ID!\n  locale: String\n  title: String\n  updatedAt: DateTime!\n}\n\ntype CompanyLocation implements HasMetafields & Node {\n  createdAt: DateTime!\n  externalId: String\n  id: ID!\n  locale: String\n  metafield(key: String!, namespace: String): Metafield\n  metafields(identifiers: [HasMetafieldsIdentifier!]!): [Metafield]!\n  name: String!\n  updatedAt: DateTime!\n}\n\ntype CompletePaymentChallenge {\n  redirectUrl: URL\n}\n\ntype CompletionError {\n  code: CompletionErrorCode!\n  message: String\n}\n\nenum CompletionErrorCode {\n  ERROR\n  INVENTORY_RESERVATION_ERROR\n  PAYMENT_AMOUNT_TOO_SMALL\n  PAYMENT_CALL_ISSUER\n  PAYMENT_CARD_DECLINED\n  PAYMENT_ERROR\n  PAYMENT_GATEWAY_NOT_ENABLED_ERROR\n  PAYMENT_INSUFFICIENT_FUNDS\n  PAYMENT_INVALID_BILLING_ADDRESS\n  PAYMENT_INVALID_CREDIT_CARD\n  PAYMENT_INVALID_CURRENCY\n  PAYMENT_INVALID_PAYMENT_METHOD\n  PAYMENT_TRANSIENT_ERROR\n}\n\ntype ComponentizableCartLine implements BaseCartLine & Node {\n  attribute(key: String!): Attribute\n  attributes: [Attribute!]!\n  cost: CartLineCost!\n  discountAllocations(lineLevelOnly: Boolean = true): [CartDiscountAllocation!]!\n  estimatedCost: CartLineEstimatedCost! @deprecated(reason: "Use `cost` instead.")\n  id: ID!\n  lineComponents: [CartLine!]!\n  merchandise: Merchandise!\n  quantity: Int!\n  sellingPlanAllocation: SellingPlanAllocation\n  viewKey: String\n}\n\ntype Count {\n  count: Int!\n  precision: CountPrecision!\n}\n\nenum CountPrecision {\n  AT_LEAST\n  EXACT\n}\n\ntype Country {\n  availableLanguages: [Language!]!\n  currency: Currency!\n  defaultLanguage: Language!\n  isoCode: CountryCode!\n  market: Market @deprecated(reason: "This `market` field will be removed in a future version of the API.")\n  name: String!\n  unitSystem: UnitSystem!\n}\n\nenum CountryCode {\n  AC\n  AD\n  AE\n  AF\n  AG\n  AI\n  AL\n  AM\n  AN\n  AO\n  AR\n  AT\n  AU\n  AW\n  AX\n  AZ\n  BA\n  BB\n  BD\n  BE\n  BF\n  BG\n  BH\n  BI\n  BJ\n  BL\n  BM\n  BN\n  BO\n  BQ\n  BR\n  BS\n  BT\n  BV\n  BW\n  BY\n  BZ\n  CA\n  CC\n  CD\n  CF\n  CG\n  CH\n  CI\n  CK\n  CL\n  CM\n  CN\n  CO\n  CR\n  CU\n  CV\n  CW\n  CX\n  CY\n  CZ\n  DE\n  DJ\n  DK\n  DM\n  DO\n  DZ\n  EC\n  EE\n  EG\n  EH\n  ER\n  ES\n  ET\n  FI\n  FJ\n  FK\n  FO\n  FR\n  GA\n  GB\n  GD\n  GE\n  GF\n  GG\n  GH\n  GI\n  GL\n  GM\n  GN\n  GP\n  GQ\n  GR\n  GS\n  GT\n  GW\n  GY\n  HK\n  HM\n  HN\n  HR\n  HT\n  HU\n  ID\n  IE\n  IL\n  IM\n  IN\n  IO\n  IQ\n  IR\n  IS\n  IT\n  JE\n  JM\n  JO\n  JP\n  KE\n  KG\n  KH\n  KI\n  KM\n  KN\n  KP\n  KR\n  KW\n  KY\n  KZ\n  LA\n  LB\n  LC\n  LI\n  LK\n  LR\n  LS\n  LT\n  LU\n  LV\n  LY\n  MA\n  MC\n  MD\n  ME\n  MF\n  MG\n  MK\n  ML\n  MM\n  MN\n  MO\n  MQ\n  MR\n  MS\n  MT\n  MU\n  MV\n  MW\n  MX\n  MY\n  MZ\n  NA\n  NC\n  NE\n  NF\n  NG\n  NI\n  NL\n  NO\n  NP\n  NR\n  NU\n  NZ\n  OM\n  PA\n  PE\n  PF\n  PG\n  PH\n  PK\n  PL\n  PM\n  PN\n  PS\n  PT\n  PY\n  QA\n  RE\n  RO\n  RS\n  RU\n  RW\n  SA\n  SB\n  SC\n  SD\n  SE\n  SG\n  SH\n  SI\n  SJ\n  SK\n  SL\n  SM\n  SN\n  SO\n  SR\n  SS\n  ST\n  SV\n  SX\n  SY\n  SZ\n  TA\n  TC\n  TD\n  TF\n  TG\n  TH\n  TJ\n  TK\n  TL\n  TM\n  TN\n  TO\n  TR\n  TT\n  TV\n  TW\n  TZ\n  UA\n  UG\n  UM\n  US\n  UY\n  UZ\n  VA\n  VC\n  VE\n  VG\n  VN\n  VU\n  WF\n  WS\n  XK\n  YE\n  YT\n  ZA\n  ZM\n  ZW\n  ZZ\n}\n\nenum CropRegion {\n  BOTTOM\n  CENTER\n  LEFT\n  RIGHT\n  TOP\n}\n\ntype Currency {\n  isoCode: CurrencyCode!\n  name: String!\n  symbol: String!\n}\n\nenum CurrencyCode {\n  AED\n  AFN\n  ALL\n  AMD\n  ANG @deprecated(reason: "`ANG` is deprecated. Use `XCG` instead.")\n  AOA\n  ARS\n  AUD\n  AWG\n  AZN\n  BAM\n  BBD\n  BDT\n  BGN\n  BHD\n  BIF\n  BMD\n  BND\n  BOB\n  BRL\n  BSD\n  BTN\n  BWP\n  BYN\n  BYR @deprecated(reason: "`BYR` is deprecated. Use `BYN` available from version `2021-01` onwards instead.")\n  BZD\n  CAD\n  CDF\n  CHF\n  CLP\n  CNY\n  COP\n  CRC\n  CVE\n  CZK\n  DJF\n  DKK\n  DOP\n  DZD\n  EGP\n  ERN\n  ETB\n  EUR\n  FJD\n  FKP\n  GBP\n  GEL\n  GHS\n  GIP\n  GMD\n  GNF\n  GTQ\n  GYD\n  HKD\n  HNL\n  HRK\n  HTG\n  HUF\n  IDR\n  ILS\n  INR\n  IQD\n  IRR\n  ISK\n  JEP\n  JMD\n  JOD\n  JPY\n  KES\n  KGS\n  KHR\n  KID\n  KMF\n  KRW\n  KWD\n  KYD\n  KZT\n  LAK\n  LBP\n  LKR\n  LRD\n  LSL\n  LTL\n  LVL\n  LYD\n  MAD\n  MDL\n  MGA\n  MKD\n  MMK\n  MNT\n  MOP\n  MRU\n  MUR\n  MVR\n  MWK\n  MXN\n  MYR\n  MZN\n  NAD\n  NGN\n  NIO\n  NOK\n  NPR\n  NZD\n  OMR\n  PAB\n  PEN\n  PGK\n  PHP\n  PKR\n  PLN\n  PYG\n  QAR\n  RON\n  RSD\n  RUB\n  RWF\n  SAR\n  SBD\n  SCR\n  SDG\n  SEK\n  SGD\n  SHP\n  SLL\n  SOS\n  SRD\n  SSP\n  STD @deprecated(reason: "`STD` is deprecated. Use `STN` available from version `2022-07` onwards instead.")\n  STN\n  SYP\n  SZL\n  THB\n  TJS\n  TMT\n  TND\n  TOP\n  TRY\n  TTD\n  TWD\n  TZS\n  UAH\n  UGX\n  USD\n  UYU\n  UZS\n  VED\n  VEF @deprecated(reason: "`VEF` is deprecated. Use `VES` available from version `2020-10` onwards instead.")\n  VES\n  VND\n  VUV\n  WST\n  XAF\n  XCD\n  XCG\n  XOF\n  XPF\n  XXX\n  YER\n  ZAR\n  ZMW\n}\n\ntype Customer implements HasMetafields {\n  acceptsMarketing: Boolean!\n  addresses(after: String, before: String, first: Int, last: Int, reverse: Boolean = false): MailingAddressConnection!\n  avatarUrl: String\n  createdAt: DateTime!\n  defaultAddress: MailingAddress\n  displayName: String!\n  email: String\n  firstName: String\n  id: ID!\n  lastName: String\n  metafield(key: String!, namespace: String): Metafield\n  metafields(identifiers: [HasMetafieldsIdentifier!]!): [Metafield]!\n  numberOfOrders: UnsignedInt64!\n  orders(after: String, before: String, first: Int, last: Int, query: String, reverse: Boolean = false, sortKey: OrderSortKeys = ID): OrderConnection!\n  phone: String\n  socialLoginProvider: SocialLoginProvider\n  tags: [String!]!\n  updatedAt: DateTime!\n}\n\ntype CustomerAccessToken {\n  accessToken: String!\n  expiresAt: DateTime!\n}\n\ninput CustomerAccessTokenCreateInput {\n  email: String!\n  password: String!\n}\n\ntype CustomerAccessTokenCreatePayload {\n  customerAccessToken: CustomerAccessToken\n  customerUserErrors: [CustomerUserError!]!\n  userErrors: [UserError!]! @deprecated(reason: "Use `customerUserErrors` instead.")\n}\n\ntype CustomerAccessTokenCreateWithMultipassPayload {\n  customerAccessToken: CustomerAccessToken\n  customerUserErrors: [CustomerUserError!]!\n}\n\ntype CustomerAccessTokenDeletePayload {\n  deletedAccessToken: String\n  deletedCustomerAccessTokenId: String\n  userErrors: [UserError!]!\n}\n\ntype CustomerAccessTokenRenewPayload {\n  customerAccessToken: CustomerAccessToken\n  userErrors: [UserError!]!\n}\n\ntype CustomerActivateByUrlPayload {\n  customer: Customer\n  customerAccessToken: CustomerAccessToken\n  customerUserErrors: [CustomerUserError!]!\n}\n\ninput CustomerActivateInput {\n  activationToken: String!\n  password: String!\n}\n\ntype CustomerActivatePayload {\n  customer: Customer\n  customerAccessToken: CustomerAccessToken\n  customerUserErrors: [CustomerUserError!]!\n  userErrors: [UserError!]! @deprecated(reason: "Use `customerUserErrors` instead.")\n}\n\ntype CustomerAddressCreatePayload {\n  customerAddress: MailingAddress\n  customerUserErrors: [CustomerUserError!]!\n  userErrors: [UserError!]! @deprecated(reason: "Use `customerUserErrors` instead.")\n}\n\ntype CustomerAddressDeletePayload {\n  customerUserErrors: [CustomerUserError!]!\n  deletedCustomerAddressId: String\n  userErrors: [UserError!]! @deprecated(reason: "Use `customerUserErrors` instead.")\n}\n\ntype CustomerAddressUpdatePayload {\n  customerAddress: MailingAddress\n  customerUserErrors: [CustomerUserError!]!\n  userErrors: [UserError!]! @deprecated(reason: "Use `customerUserErrors` instead.")\n}\n\ninput CustomerCreateInput {\n  acceptsMarketing: Boolean\n  email: String!\n  firstName: String\n  lastName: String\n  password: String!\n  phone: String\n}\n\ntype CustomerCreatePayload {\n  customer: Customer\n  customerUserErrors: [CustomerUserError!]!\n  userErrors: [UserError!]! @deprecated(reason: "Use `customerUserErrors` instead.")\n}\n\ntype CustomerDefaultAddressUpdatePayload {\n  customer: Customer\n  customerUserErrors: [CustomerUserError!]!\n  userErrors: [UserError!]! @deprecated(reason: "Use `customerUserErrors` instead.")\n}\n\nenum CustomerErrorCode {\n  ALREADY_ENABLED\n  BAD_DOMAIN\n  BLANK\n  CONTAINS_HTML_TAGS\n  CONTAINS_URL\n  CUSTOMER_DISABLED\n  INVALID\n  INVALID_MULTIPASS_REQUEST\n  NOT_FOUND\n  PASSWORD_STARTS_OR_ENDS_WITH_WHITESPACE\n  TAKEN\n  TOKEN_INVALID\n  TOO_LONG\n  TOO_SHORT\n  UNIDENTIFIED_CUSTOMER\n}\n\ntype CustomerRecoverPayload {\n  customerUserErrors: [CustomerUserError!]!\n  userErrors: [UserError!]! @deprecated(reason: "Use `customerUserErrors` instead.")\n}\n\ntype CustomerResetByUrlPayload {\n  customer: Customer\n  customerAccessToken: CustomerAccessToken\n  customerUserErrors: [CustomerUserError!]!\n  userErrors: [UserError!]! @deprecated(reason: "Use `customerUserErrors` instead.")\n}\n\ninput CustomerResetInput {\n  password: String!\n  resetToken: String!\n}\n\ntype CustomerResetPayload {\n  customer: Customer\n  customerAccessToken: CustomerAccessToken\n  customerUserErrors: [CustomerUserError!]!\n  userErrors: [UserError!]! @deprecated(reason: "Use `customerUserErrors` instead.")\n}\n\ninput CustomerUpdateInput {\n  acceptsMarketing: Boolean\n  email: String\n  firstName: String\n  lastName: String\n  password: String\n  phone: String\n}\n\ntype CustomerUpdatePayload {\n  customer: Customer\n  customerAccessToken: CustomerAccessToken\n  customerUserErrors: [CustomerUserError!]!\n  userErrors: [UserError!]! @deprecated(reason: "Use `customerUserErrors` instead.")\n}\n\ntype CustomerUserError implements DisplayableError {\n  code: CustomerErrorCode\n  field: [String!]\n  message: String!\n}\n\nscalar DateTime\n\nscalar Decimal\n\nunion DeliveryAddress = MailingAddress\n\ninput DeliveryAddressInput {\n  customerAddressId: ID\n  deliveryAddress: MailingAddressInput\n  deliveryAddressValidationStrategy: DeliveryAddressValidationStrategy = COUNTRY_CODE_ONLY\n  oneTimeUse: Boolean = false\n}\n\nenum DeliveryAddressValidationStrategy {\n  COUNTRY_CODE_ONLY\n  STRICT\n}\n\nenum DeliveryMethodType {\n  LOCAL\n  NONE\n  PICKUP_POINT\n  PICK_UP\n  RETAIL\n  SHIPPING\n}\n\nenum DigitalWallet {\n  ANDROID_PAY\n  APPLE_PAY\n  GOOGLE_PAY\n  SHOPIFY_PAY\n}\n\ntype DiscountAllocation {\n  allocatedAmount: MoneyV2!\n  discountApplication: DiscountApplication!\n}\n\ninterface DiscountApplication {\n  allocationMethod: DiscountApplicationAllocationMethod!\n  targetSelection: DiscountApplicationTargetSelection!\n  targetType: DiscountApplicationTargetType!\n  value: PricingValue!\n}\n\nenum DiscountApplicationAllocationMethod {\n  ACROSS\n  EACH\n  ONE @deprecated(reason: "Use ACROSS instead.")\n}\n\ntype DiscountApplicationConnection {\n  edges: [DiscountApplicationEdge!]!\n  nodes: [DiscountApplication!]!\n  pageInfo: PageInfo!\n}\n\ntype DiscountApplicationEdge {\n  cursor: String!\n  node: DiscountApplication!\n}\n\nenum DiscountApplicationTargetSelection {\n  ALL\n  ENTITLED\n  EXPLICIT\n}\n\nenum DiscountApplicationTargetType {\n  LINE_ITEM\n  SHIPPING_LINE\n}\n\ntype DiscountCodeApplication implements DiscountApplication {\n  allocationMethod: DiscountApplicationAllocationMethod!\n  applicable: Boolean!\n  code: String!\n  targetSelection: DiscountApplicationTargetSelection!\n  targetType: DiscountApplicationTargetType!\n  value: PricingValue!\n}\n\ninterface DisplayableError {\n  field: [String!]\n  message: String!\n}\n\ntype Domain {\n  host: String!\n  sslEnabled: Boolean!\n  url: URL!\n}\n\ntype ExternalVideo implements Media & Node {\n  alt: String\n  embedUrl: URL!\n  embeddedUrl: URL! @deprecated(reason: "Use `originUrl` instead.")\n  host: MediaHost!\n  id: ID!\n  mediaContentType: MediaContentType!\n  originUrl: URL!\n  presentation: MediaPresentation\n  previewImage: Image\n}\n\ntype Filter {\n  id: String!\n  label: String!\n  presentation: FilterPresentation\n  type: FilterType!\n  values: [FilterValue!]!\n}\n\nenum FilterPresentation {\n  IMAGE\n  SWATCH\n  TEXT\n}\n\nenum FilterType {\n  BOOLEAN\n  LIST\n  PRICE_RANGE\n}\n\ntype FilterValue {\n  count: Int!\n  id: String!\n  image: MediaImage\n  input: JSON!\n  label: String!\n  swatch: Swatch\n}\n\ntype Fulfillment {\n  fulfillmentLineItems(after: String, before: String, first: Int, last: Int, reverse: Boolean = false): FulfillmentLineItemConnection!\n  trackingCompany: String\n  trackingInfo(first: Int): [FulfillmentTrackingInfo!]!\n}\n\ntype FulfillmentLineItem {\n  lineItem: OrderLineItem!\n  quantity: Int!\n}\n\ntype FulfillmentLineItemConnection {\n  edges: [FulfillmentLineItemEdge!]!\n  nodes: [FulfillmentLineItem!]!\n  pageInfo: PageInfo!\n}\n\ntype FulfillmentLineItemEdge {\n  cursor: String!\n  node: FulfillmentLineItem!\n}\n\ntype FulfillmentTrackingInfo {\n  number: String\n  url: URL\n}\n\ntype GenericFile implements Node {\n  alt: String\n  id: ID!\n  mimeType: String\n  originalFileSize: Int\n  previewImage: Image\n  url: URL\n}\n\ninput GeoCoordinateInput {\n  latitude: Float!\n  longitude: Float!\n}\n\nscalar HTML\n\ninterface HasMetafields {\n  metafield(key: String!, namespace: String): Metafield\n  metafields(identifiers: [HasMetafieldsIdentifier!]!): [Metafield]!\n}\n\ninput HasMetafieldsIdentifier {\n  key: String!\n  namespace: String\n}\n\nscalar ISO8601DateTime\n\ntype Image {\n  altText: String\n  height: Int\n  id: ID\n  originalSrc: URL! @deprecated(reason: "Use `url` instead.")\n  src: URL! @deprecated(reason: "Use `url` instead.")\n  thumbhash: String\n  transformedSrc(crop: CropRegion, maxHeight: Int, maxWidth: Int, preferredContentType: ImageContentType, scale: Int = 1): URL! @deprecated(reason: "Use `url(transform:)` instead")\n  url(transform: ImageTransformInput): URL!\n  width: Int\n}\n\ntype ImageConnection {\n  edges: [ImageEdge!]!\n  nodes: [Image!]!\n  pageInfo: PageInfo!\n}\n\nenum ImageContentType {\n  JPG\n  PNG\n  WEBP\n}\n\ntype ImageEdge {\n  cursor: String!\n  node: Image!\n}\n\ninput ImageTransformInput {\n  crop: CropRegion\n  maxHeight: Int\n  maxWidth: Int\n  preferredContentType: ImageContentType\n  scale: Int = 1\n}\n\ntype InContextAnnotation {\n  description: String!\n  type: InContextAnnotationType!\n}\n\ntype InContextAnnotationType {\n  kind: String!\n  name: String!\n}\n\nscalar JSON\n\ntype Language {\n  endonymName: String!\n  isoCode: LanguageCode!\n  name: String!\n}\n\nenum LanguageCode {\n  AF\n  AK\n  AM\n  AR\n  AS\n  AZ\n  BE\n  BG\n  BM\n  BN\n  BO\n  BR\n  BS\n  CA\n  CE\n  CKB\n  CS\n  CU\n  CY\n  DA\n  DE\n  DZ\n  EE\n  EL\n  EN\n  EO\n  ES\n  ET\n  EU\n  FA\n  FF\n  FI\n  FIL\n  FO\n  FR\n  FY\n  GA\n  GD\n  GL\n  GU\n  GV\n  HA\n  HE\n  HI\n  HR\n  HU\n  HY\n  IA\n  ID\n  IG\n  II\n  IS\n  IT\n  JA\n  JV\n  KA\n  KI\n  KK\n  KL\n  KM\n  KN\n  KO\n  KS\n  KU\n  KW\n  KY\n  LA\n  LB\n  LG\n  LN\n  LO\n  LT\n  LU\n  LV\n  MG\n  MI\n  MK\n  ML\n  MN\n  MO\n  MR\n  MS\n  MT\n  MY\n  NB\n  ND\n  NE\n  NL\n  NN\n  NO\n  OM\n  OR\n  OS\n  PA\n  PL\n  PS\n  PT\n  PT_BR\n  PT_PT\n  QU\n  RM\n  RN\n  RO\n  RU\n  RW\n  SA\n  SC\n  SD\n  SE\n  SG\n  SH\n  SI\n  SK\n  SL\n  SN\n  SO\n  SQ\n  SR\n  SU\n  SV\n  SW\n  TA\n  TE\n  TG\n  TH\n  TI\n  TK\n  TO\n  TR\n  TT\n  UG\n  UK\n  UR\n  UZ\n  VI\n  VO\n  WO\n  XH\n  YI\n  YO\n  ZH\n  ZH_CN\n  ZH_TW\n  ZU\n}\n\ntype Localization {\n  availableCountries: [Country!]!\n  availableLanguages: [Language!]!\n  country: Country!\n  language: Language!\n  market: Market! @deprecated(reason: "This `market` field will be removed in a future version of the API.")\n}\n\ntype Location implements HasMetafields & Node {\n  address: LocationAddress!\n  id: ID!\n  metafield(key: String!, namespace: String): Metafield\n  metafields(identifiers: [HasMetafieldsIdentifier!]!): [Metafield]!\n  name: String!\n}\n\ntype LocationAddress {\n  address1: String\n  address2: String\n  city: String\n  country: String\n  countryCode: String\n  formatted: [String!]!\n  latitude: Float\n  longitude: Float\n  phone: String\n  province: String\n  provinceCode: String\n  zip: String\n}\n\ntype LocationConnection {\n  edges: [LocationEdge!]!\n  nodes: [Location!]!\n  pageInfo: PageInfo!\n}\n\ntype LocationEdge {\n  cursor: String!\n  node: Location!\n}\n\nenum LocationSortKeys {\n  CITY\n  DISTANCE\n  ID\n  NAME\n}\n\ntype MailingAddress implements Node {\n  address1: String\n  address2: String\n  city: String\n  company: String\n  country: String\n  countryCode: String @deprecated(reason: "Use `countryCodeV2` instead.")\n  countryCodeV2: CountryCode\n  firstName: String\n  formatted(withCompany: Boolean = true, withName: Boolean = false): [String!]!\n  formattedArea: String\n  id: ID!\n  lastName: String\n  latitude: Float\n  longitude: Float\n  name: String\n  phone: String\n  province: String\n  provinceCode: String\n  zip: String\n}\n\ntype MailingAddressConnection {\n  edges: [MailingAddressEdge!]!\n  nodes: [MailingAddress!]!\n  pageInfo: PageInfo!\n}\n\ntype MailingAddressEdge {\n  cursor: String!\n  node: MailingAddress!\n}\n\ninput MailingAddressInput {\n  address1: String\n  address2: String\n  city: String\n  company: String\n  country: String\n  firstName: String\n  lastName: String\n  phone: String\n  province: String\n  zip: String\n}\n\ntype ManualDiscountApplication implements DiscountApplication {\n  allocationMethod: DiscountApplicationAllocationMethod!\n  description: String\n  targetSelection: DiscountApplicationTargetSelection!\n  targetType: DiscountApplicationTargetType!\n  title: String!\n  value: PricingValue!\n}\n\ntype Market implements HasMetafields & Node {\n  handle: String!\n  id: ID!\n  metafield(key: String!, namespace: String): Metafield\n  metafields(identifiers: [HasMetafieldsIdentifier!]!): [Metafield]!\n}\n\ninterface Media {\n  alt: String\n  id: ID!\n  mediaContentType: MediaContentType!\n  presentation: MediaPresentation\n  previewImage: Image\n}\n\ntype MediaConnection {\n  edges: [MediaEdge!]!\n  nodes: [Media!]!\n  pageInfo: PageInfo!\n}\n\nenum MediaContentType {\n  EXTERNAL_VIDEO\n  IMAGE\n  MODEL_3D\n  VIDEO\n}\n\ntype MediaEdge {\n  cursor: String!\n  node: Media!\n}\n\nenum MediaHost {\n  VIMEO\n  YOUTUBE\n}\n\ntype MediaImage implements Media & Node {\n  alt: String\n  id: ID!\n  image: Image\n  mediaContentType: MediaContentType!\n  presentation: MediaPresentation\n  previewImage: Image\n}\n\ntype MediaPresentation implements Node {\n  asJson(format: MediaPresentationFormat!): JSON\n  id: ID!\n}\n\nenum MediaPresentationFormat {\n  IMAGE\n  MODEL_VIEWER\n}\n\ntype Menu implements Node {\n  handle: String!\n  id: ID!\n  items: [MenuItem!]!\n  itemsCount: Int!\n  title: String!\n}\n\ntype MenuItem implements Node {\n  id: ID!\n  items: [MenuItem!]!\n  resource: MenuItemResource\n  resourceId: ID\n  tags: [String!]!\n  title: String!\n  type: MenuItemType!\n  url: URL\n}\n\nunion MenuItemResource = Article | Blog | Collection | Metaobject | Page | Product | ShopPolicy\n\nenum MenuItemType {\n  ARTICLE\n  BLOG\n  CATALOG\n  COLLECTION\n  COLLECTIONS\n  CUSTOMER_ACCOUNT_PAGE\n  FRONTPAGE\n  HTTP\n  METAOBJECT\n  PAGE\n  PRODUCT\n  SEARCH\n  SHOP_POLICY\n}\n\nunion Merchandise = ProductVariant\n\ntype Metafield implements Node {\n  createdAt: DateTime!\n  description: String\n  id: ID!\n  key: String!\n  list: Boolean!\n  namespace: String!\n  parentResource: MetafieldParentResource!\n  reference: MetafieldReference\n  references(after: String, before: String, first: Int, last: Int): MetafieldReferenceConnection\n  type: String!\n  updatedAt: DateTime!\n  value: String!\n}\n\nenum MetafieldDeleteErrorCode {\n  APP_NOT_AUTHORIZED\n  INVALID_OWNER\n  METAFIELD_DOES_NOT_EXIST\n}\n\ntype MetafieldDeleteUserError implements DisplayableError {\n  code: MetafieldDeleteErrorCode\n  field: [String!]\n  message: String!\n}\n\ninput MetafieldFilter {\n  key: String!\n  namespace: String!\n  value: String!\n}\n\nunion MetafieldParentResource = Article | Blog | Cart | Collection | Company | CompanyLocation | Customer | Location | Market | Order | Page | Product | ProductVariant | SellingPlan | Shop\n\nunion MetafieldReference = Article | Collection | GenericFile | MediaImage | Metaobject | Model3d | Page | Product | ProductVariant | Video\n\ntype MetafieldReferenceConnection {\n  edges: [MetafieldReferenceEdge!]!\n  nodes: [MetafieldReference!]!\n  pageInfo: PageInfo!\n}\n\ntype MetafieldReferenceEdge {\n  cursor: String!\n  node: MetafieldReference!\n}\n\ntype MetafieldsSetUserError implements DisplayableError {\n  code: MetafieldsSetUserErrorCode\n  elementIndex: Int\n  field: [String!]\n  message: String!\n}\n\nenum MetafieldsSetUserErrorCode {\n  APP_NOT_AUTHORIZED\n  BLANK\n  INCLUSION\n  INVALID_OWNER\n  INVALID_TYPE\n  INVALID_VALUE\n  LESS_THAN_OR_EQUAL_TO\n  PRESENT\n  TOO_LONG\n  TOO_SHORT\n}\n\ntype Metaobject implements Node & OnlineStorePublishable {\n  field(key: String!): MetaobjectField\n  fields: [MetaobjectField!]!\n  handle: String!\n  id: ID!\n  onlineStoreUrl: URL\n  seo: MetaobjectSEO\n  type: String!\n  updatedAt: DateTime!\n}\n\ntype MetaobjectConnection {\n  edges: [MetaobjectEdge!]!\n  nodes: [Metaobject!]!\n  pageInfo: PageInfo!\n}\n\ntype MetaobjectEdge {\n  cursor: String!\n  node: Metaobject!\n}\n\ntype MetaobjectField {\n  key: String!\n  reference: MetafieldReference\n  references(after: String, before: String, first: Int, last: Int): MetafieldReferenceConnection\n  type: String!\n  value: String\n}\n\ninput MetaobjectHandleInput {\n  handle: String!\n  type: String!\n}\n\ntype MetaobjectSEO {\n  description: MetaobjectField\n  title: MetaobjectField\n}\n\ntype Model3d implements Media & Node {\n  alt: String\n  id: ID!\n  mediaContentType: MediaContentType!\n  presentation: MediaPresentation\n  previewImage: Image\n  sources: [Model3dSource!]!\n}\n\ntype Model3dSource {\n  filesize: Int!\n  format: String!\n  mimeType: String!\n  url: String!\n}\n\ninput MoneyInput {\n  amount: Decimal!\n  currencyCode: CurrencyCode!\n}\n\ntype MoneyV2 {\n  amount: Decimal!\n  currencyCode: CurrencyCode!\n}\n\ntype Mutation {\n  cartAttributesUpdate(attributes: [AttributeInput!]!, cartId: ID!): CartAttributesUpdatePayload\n  cartBillingAddressUpdate(billingAddress: MailingAddressInput, cartId: ID!): CartBillingAddressUpdatePayload\n  cartBuyerIdentityUpdate(buyerIdentity: CartBuyerIdentityInput!, cartId: ID!): CartBuyerIdentityUpdatePayload\n  cartClone(cartId: ID!): CartClonePayload\n  cartCreate(input: CartInput): CartCreatePayload\n  cartDeliveryAddressesAdd(addresses: [CartSelectableAddressInput!]!, cartId: ID!): CartDeliveryAddressesAddPayload\n  cartDeliveryAddressesRemove(addressIds: [ID!]!, cartId: ID!): CartDeliveryAddressesRemovePayload\n  cartDeliveryAddressesReplace(addresses: [CartSelectableAddressInput!]!, cartId: ID!): CartDeliveryAddressesReplacePayload\n  cartDeliveryAddressesUpdate(addresses: [CartSelectableAddressUpdateInput!]!, cartId: ID!): CartDeliveryAddressesUpdatePayload\n  cartDiscountCodesUpdate(cartId: ID!, discountCodes: [String!]!): CartDiscountCodesUpdatePayload\n  cartGiftCardCodesAdd(cartId: ID!, giftCardCodes: [String!]!): CartGiftCardCodesAddPayload\n  cartGiftCardCodesRemove(appliedGiftCardIds: [ID!]!, cartId: ID!): CartGiftCardCodesRemovePayload\n  cartGiftCardCodesUpdate(cartId: ID!, giftCardCodes: [String!]!): CartGiftCardCodesUpdatePayload\n  cartLinesAdd(cartId: ID!, lines: [CartLineInput!]!): CartLinesAddPayload\n  cartLinesRemove(cartId: ID!, lineIds: [ID!], viewKeys: [String!]): CartLinesRemovePayload\n  cartLinesUpdate(cartId: ID!, lines: [CartLineUpdateInput!]!): CartLinesUpdatePayload\n  cartMetafieldDelete(input: CartMetafieldDeleteInput!): CartMetafieldDeletePayload\n  cartMetafieldsSet(metafields: [CartMetafieldsSetInput!]!): CartMetafieldsSetPayload\n  cartNoteUpdate(cartId: ID!, note: String!): CartNoteUpdatePayload\n  cartPaymentUpdate(cartId: ID!, payment: CartPaymentInput!): CartPaymentUpdatePayload\n  cartPrepareForCompletion(cartId: ID!): CartPrepareForCompletionPayload\n  cartRemovePersonalData(cartId: ID!): CartRemovePersonalDataPayload\n  cartSelectedDeliveryOptionsUpdate(cartId: ID!, selectedDeliveryOptions: [CartSelectedDeliveryOptionInput!]!): CartSelectedDeliveryOptionsUpdatePayload\n  cartSubmitForCompletion(attemptToken: String!, cartId: ID!): CartSubmitForCompletionPayload\n  customerAccessTokenCreate(input: CustomerAccessTokenCreateInput!): CustomerAccessTokenCreatePayload\n  customerAccessTokenCreateWithMultipass(multipassToken: String!): CustomerAccessTokenCreateWithMultipassPayload\n  customerAccessTokenDelete(customerAccessToken: String!): CustomerAccessTokenDeletePayload\n  customerAccessTokenRenew(customerAccessToken: String!): CustomerAccessTokenRenewPayload\n  customerActivate(id: ID!, input: CustomerActivateInput!): CustomerActivatePayload\n  customerActivateByUrl(activationUrl: URL!, password: String!): CustomerActivateByUrlPayload\n  customerAddressCreate(address: MailingAddressInput!, customerAccessToken: String!): CustomerAddressCreatePayload\n  customerAddressDelete(customerAccessToken: String!, id: ID!): CustomerAddressDeletePayload\n  customerAddressUpdate(address: MailingAddressInput!, customerAccessToken: String!, id: ID!): CustomerAddressUpdatePayload\n  customerCreate(input: CustomerCreateInput!): CustomerCreatePayload\n  customerDefaultAddressUpdate(addressId: ID!, customerAccessToken: String!): CustomerDefaultAddressUpdatePayload\n  customerRecover(email: String!): CustomerRecoverPayload\n  customerReset(id: ID!, input: CustomerResetInput!): CustomerResetPayload\n  customerResetByUrl(password: String!, resetUrl: URL!): CustomerResetByUrlPayload\n  customerUpdate(customer: CustomerUpdateInput!, customerAccessToken: String!): CustomerUpdatePayload\n  shopPayPaymentRequestSessionCreate(paymentRequest: ShopPayPaymentRequestInput @deprecated(reason: "This argument is deprecated and will be removed in a future version."), sourceIdentifier: String!): ShopPayPaymentRequestSessionCreatePayload\n  shopPayPaymentRequestSessionSubmit(idempotencyKey: String!, orderName: String, paymentRequest: ShopPayPaymentRequestInput!, token: String!): ShopPayPaymentRequestSessionSubmitPayload\n}\n\ninterface Node {\n  id: ID!\n}\n\ninterface OnlineStorePublishable {\n  onlineStoreUrl: URL\n}\n\ntype Order implements HasMetafields & Node {\n  billingAddress: MailingAddress\n  cancelReason: OrderCancelReason\n  canceledAt: DateTime\n  currencyCode: CurrencyCode!\n  currentSubtotalPrice: MoneyV2!\n  currentTotalDuties: MoneyV2\n  currentTotalPrice: MoneyV2!\n  currentTotalShippingPrice: MoneyV2!\n  currentTotalTax: MoneyV2!\n  customAttributes: [Attribute!]!\n  customerLocale: String\n  customerUrl: URL\n  discountApplications(after: String, before: String, first: Int, last: Int, reverse: Boolean = false): DiscountApplicationConnection!\n  edited: Boolean!\n  email: String\n  financialStatus: OrderFinancialStatus\n  fulfillmentStatus: OrderFulfillmentStatus!\n  id: ID!\n  lineItems(after: String, before: String, first: Int, last: Int, reverse: Boolean = false): OrderLineItemConnection!\n  metafield(key: String!, namespace: String): Metafield\n  metafields(identifiers: [HasMetafieldsIdentifier!]!): [Metafield]!\n  name: String!\n  orderNumber: Int!\n  originalTotalDuties: MoneyV2\n  originalTotalPrice: MoneyV2!\n  phone: String\n  processedAt: DateTime!\n  shippingAddress: MailingAddress\n  shippingDiscountAllocations: [DiscountAllocation!]!\n  statusUrl: URL!\n  subtotalPrice: MoneyV2\n  subtotalPriceV2: MoneyV2 @deprecated(reason: "Use `subtotalPrice` instead.")\n  successfulFulfillments(first: Int): [Fulfillment!]\n  totalPrice: MoneyV2!\n  totalPriceV2: MoneyV2! @deprecated(reason: "Use `totalPrice` instead.")\n  totalRefunded: MoneyV2!\n  totalRefundedV2: MoneyV2! @deprecated(reason: "Use `totalRefunded` instead.")\n  totalShippingPrice: MoneyV2!\n  totalShippingPriceV2: MoneyV2! @deprecated(reason: "Use `totalShippingPrice` instead.")\n  totalTax: MoneyV2\n  totalTaxV2: MoneyV2 @deprecated(reason: "Use `totalTax` instead.")\n}\n\nenum OrderCancelReason {\n  CUSTOMER\n  DECLINED\n  FRAUD\n  INVENTORY\n  OTHER\n  STAFF\n}\n\ntype OrderConnection {\n  edges: [OrderEdge!]!\n  nodes: [Order!]!\n  pageInfo: PageInfo!\n  totalCount: UnsignedInt64!\n}\n\ntype OrderEdge {\n  cursor: String!\n  node: Order!\n}\n\nenum OrderFinancialStatus {\n  AUTHORIZED\n  PAID\n  PARTIALLY_PAID\n  PARTIALLY_REFUNDED\n  PENDING\n  REFUNDED\n  VOIDED\n}\n\nenum OrderFulfillmentStatus {\n  FULFILLED\n  IN_PROGRESS\n  ON_HOLD\n  OPEN\n  PARTIALLY_FULFILLED\n  PENDING_FULFILLMENT\n  RESTOCKED\n  SCHEDULED\n  UNFULFILLED\n}\n\ntype OrderLineItem {\n  currentQuantity: Int!\n  customAttributes: [Attribute!]!\n  discountAllocations: [DiscountAllocation!]!\n  discountedTotalPrice: MoneyV2!\n  originalTotalPrice: MoneyV2!\n  quantity: Int!\n  title: String!\n  variant: ProductVariant\n}\n\ntype OrderLineItemConnection {\n  edges: [OrderLineItemEdge!]!\n  nodes: [OrderLineItem!]!\n  pageInfo: PageInfo!\n}\n\ntype OrderLineItemEdge {\n  cursor: String!\n  node: OrderLineItem!\n}\n\nenum OrderSortKeys {\n  ID\n  PROCESSED_AT\n  RELEVANCE\n  TOTAL_PRICE\n}\n\ntype Page implements HasMetafields & Node & OnlineStorePublishable & Trackable {\n  body: HTML!\n  bodySummary: String!\n  createdAt: DateTime!\n  handle: String!\n  id: ID!\n  metafield(key: String!, namespace: String): Metafield\n  metafields(identifiers: [HasMetafieldsIdentifier!]!): [Metafield]!\n  onlineStoreUrl: URL\n  seo: SEO\n  title: String!\n  trackingParameters: String\n  updatedAt: DateTime!\n}\n\ntype PageConnection {\n  edges: [PageEdge!]!\n  nodes: [Page!]!\n  pageInfo: PageInfo!\n}\n\ntype PageEdge {\n  cursor: String!\n  node: Page!\n}\n\ntype PageInfo {\n  endCursor: String\n  hasNextPage: Boolean!\n  hasPreviousPage: Boolean!\n  startCursor: String\n}\n\nenum PageSortKeys {\n  ID\n  RELEVANCE\n  TITLE\n  UPDATED_AT\n}\n\ntype PaginatedSitemapResources {\n  hasNextPage: Boolean!\n  items: [SitemapResourceInterface!]!\n}\n\ntype PaymentSettings {\n  acceptedCardBrands: [CardBrand!]!\n  cardVaultUrl: URL!\n  countryCode: CountryCode!\n  currencyCode: CurrencyCode!\n  enabledPresentmentCurrencies: [CurrencyCode!]!\n  shopifyPaymentsAccountId: String\n  supportedDigitalWallets: [DigitalWallet!]!\n}\n\nenum PredictiveSearchLimitScope {\n  ALL\n  EACH\n}\n\ntype PredictiveSearchResult {\n  articles: [Article!]!\n  collections: [Collection!]!\n  pages: [Page!]!\n  products: [Product!]!\n  queries: [SearchQuerySuggestion!]!\n}\n\nenum PredictiveSearchType {\n  ARTICLE\n  COLLECTION\n  PAGE\n  PRODUCT\n  QUERY\n}\n\nenum PreferenceDeliveryMethodType {\n  PICKUP_POINT\n  PICK_UP\n  SHIPPING\n}\n\ninput PriceRangeFilter {\n  max: Float\n  min: Float = 0\n}\n\ntype PricingPercentageValue {\n  percentage: Float!\n}\n\nunion PricingValue = MoneyV2 | PricingPercentageValue\n\ntype Product implements HasMetafields & Node & OnlineStorePublishable & Trackable {\n  adjacentVariants(caseInsensitiveMatch: Boolean = false, ignoreUnknownOptions: Boolean = true, selectedOptions: [SelectedOptionInput!]): [ProductVariant!]!\n  availableForSale: Boolean!\n  category: TaxonomyCategory\n  collections(after: String, before: String, first: Int, last: Int, reverse: Boolean = false): CollectionConnection!\n  compareAtPriceRange: ProductPriceRange!\n  createdAt: DateTime!\n  description(truncateAt: Int): String!\n  descriptionHtml: HTML!\n  encodedVariantAvailability: String\n  encodedVariantExistence: String\n  featuredImage: Image\n  handle: String!\n  id: ID!\n  images(after: String, before: String, first: Int, last: Int, reverse: Boolean = false, sortKey: ProductImageSortKeys = POSITION): ImageConnection!\n  isGiftCard: Boolean!\n  media(after: String, before: String, first: Int, last: Int, reverse: Boolean = false, sortKey: ProductMediaSortKeys = POSITION): MediaConnection!\n  metafield(key: String!, namespace: String): Metafield\n  metafields(identifiers: [HasMetafieldsIdentifier!]!): [Metafield]!\n  onlineStoreUrl: URL\n  options(first: Int): [ProductOption!]!\n  priceRange: ProductPriceRange!\n  productType: String!\n  publishedAt: DateTime!\n  requiresSellingPlan: Boolean!\n  selectedOrFirstAvailableVariant(caseInsensitiveMatch: Boolean = false, ignoreUnknownOptions: Boolean = true, selectedOptions: [SelectedOptionInput!]): ProductVariant\n  sellingPlanGroups(after: String, before: String, first: Int, last: Int, reverse: Boolean = false): SellingPlanGroupConnection!\n  seo: SEO!\n  tags: [String!]!\n  title: String!\n  totalInventory: Int\n  trackingParameters: String\n  updatedAt: DateTime!\n  variantBySelectedOptions(caseInsensitiveMatch: Boolean = false, ignoreUnknownOptions: Boolean = false, selectedOptions: [SelectedOptionInput!]!): ProductVariant\n  variants(after: String, before: String, first: Int, last: Int, reverse: Boolean = false, sortKey: ProductVariantSortKeys = POSITION): ProductVariantConnection!\n  variantsCount: Count\n  vendor: String!\n}\n\nenum ProductCollectionSortKeys {\n  BEST_SELLING\n  COLLECTION_DEFAULT\n  CREATED\n  ID\n  MANUAL\n  PRICE\n  RELEVANCE\n  TITLE\n}\n\ntype ProductConnection {\n  edges: [ProductEdge!]!\n  filters: [Filter!]!\n  nodes: [Product!]!\n  pageInfo: PageInfo!\n}\n\ntype ProductEdge {\n  cursor: String!\n  node: Product!\n}\n\ninput ProductFilter {\n  available: Boolean\n  category: CategoryFilter\n  price: PriceRangeFilter\n  productMetafield: MetafieldFilter\n  productType: String\n  productVendor: String\n  tag: String\n  taxonomyMetafield: TaxonomyMetafieldFilter\n  variantMetafield: MetafieldFilter\n  variantOption: VariantOptionFilter\n}\n\nenum ProductImageSortKeys {\n  CREATED_AT\n  ID\n  POSITION\n  RELEVANCE\n}\n\nenum ProductMediaSortKeys {\n  ID\n  POSITION\n  RELEVANCE\n}\n\ntype ProductOption implements Node {\n  id: ID!\n  name: String!\n  optionValues: [ProductOptionValue!]!\n  values: [String!]! @deprecated(reason: "Use `optionValues` instead.")\n}\n\ntype ProductOptionValue implements Node {\n  firstSelectableVariant: ProductVariant\n  id: ID!\n  name: String!\n  swatch: ProductOptionValueSwatch\n}\n\ntype ProductOptionValueSwatch {\n  color: Color\n  image: Media\n}\n\ntype ProductPriceRange {\n  maxVariantPrice: MoneyV2!\n  minVariantPrice: MoneyV2!\n}\n\nenum ProductRecommendationIntent {\n  COMPLEMENTARY\n  RELATED\n}\n\nenum ProductSortKeys {\n  BEST_SELLING\n  CREATED_AT\n  ID\n  PRICE\n  PRODUCT_TYPE\n  RELEVANCE\n  TITLE\n  UPDATED_AT\n  VENDOR\n}\n\ntype ProductVariant implements HasMetafields & Node {\n  availableForSale: Boolean!\n  barcode: String\n  compareAtPrice: MoneyV2\n  compareAtPriceV2: MoneyV2 @deprecated(reason: "Use `compareAtPrice` instead.")\n  components(after: String, before: String, first: Int, last: Int): ProductVariantComponentConnection!\n  currentlyNotInStock: Boolean!\n  groupedBy(after: String, before: String, first: Int, last: Int): ProductVariantConnection!\n  id: ID!\n  image: Image\n  metafield(key: String!, namespace: String): Metafield\n  metafields(identifiers: [HasMetafieldsIdentifier!]!): [Metafield]!\n  price: MoneyV2!\n  priceV2: MoneyV2! @deprecated(reason: "Use `price` instead.")\n  product: Product!\n  quantityAvailable: Int\n  quantityPriceBreaks(after: String, before: String, first: Int, last: Int): QuantityPriceBreakConnection!\n  quantityRule: QuantityRule!\n  requiresComponents: Boolean!\n  requiresShipping: Boolean!\n  selectedOptions: [SelectedOption!]!\n  sellingPlanAllocations(after: String, before: String, first: Int, last: Int, reverse: Boolean = false): SellingPlanAllocationConnection!\n  shopPayInstallmentsPricing: ShopPayInstallmentsProductVariantPricing\n  sku: String\n  storeAvailability(after: String, before: String, first: Int, last: Int, near: GeoCoordinateInput, reverse: Boolean = false): StoreAvailabilityConnection!\n  taxable: Boolean!\n  title: String!\n  unitPrice: MoneyV2\n  unitPriceMeasurement: UnitPriceMeasurement\n  weight: Float\n  weightUnit: WeightUnit!\n}\n\ntype ProductVariantComponent {\n  productVariant: ProductVariant!\n  quantity: Int!\n}\n\ntype ProductVariantComponentConnection {\n  edges: [ProductVariantComponentEdge!]!\n  nodes: [ProductVariantComponent!]!\n  pageInfo: PageInfo!\n}\n\ntype ProductVariantComponentEdge {\n  cursor: String!\n  node: ProductVariantComponent!\n}\n\ntype ProductVariantConnection {\n  edges: [ProductVariantEdge!]!\n  nodes: [ProductVariant!]!\n  pageInfo: PageInfo!\n}\n\ntype ProductVariantEdge {\n  cursor: String!\n  node: ProductVariant!\n}\n\nenum ProductVariantSortKeys {\n  ID\n  POSITION\n  RELEVANCE\n  SKU\n  TITLE\n}\n\ntype PurchasingCompany {\n  company: Company!\n  contact: CompanyContact\n  location: CompanyLocation!\n}\n\ntype QuantityPriceBreak {\n  minimumQuantity: Int!\n  price: MoneyV2!\n}\n\ntype QuantityPriceBreakConnection {\n  edges: [QuantityPriceBreakEdge!]!\n  nodes: [QuantityPriceBreak!]!\n  pageInfo: PageInfo!\n}\n\ntype QuantityPriceBreakEdge {\n  cursor: String!\n  node: QuantityPriceBreak!\n}\n\ntype QuantityRule {\n  increment: Int!\n  maximum: Int\n  minimum: Int!\n}\n\ntype QueryRoot {\n  article(id: ID!): Article\n  articles(after: String, before: String, first: Int, last: Int, query: String, reverse: Boolean = false, sortKey: ArticleSortKeys = ID): ArticleConnection!\n  blog(handle: String, id: ID): Blog\n  blogByHandle(handle: String!): Blog @deprecated(reason: "Use `blog` instead.")\n  blogs(after: String, before: String, first: Int, last: Int, query: String, reverse: Boolean = false, sortKey: BlogSortKeys = ID): BlogConnection!\n  cart(id: ID!): Cart\n  cartCompletionAttempt(attemptId: String!): CartCompletionAttemptResult\n  collection(handle: String, id: ID): Collection\n  collectionByHandle(handle: String!): Collection @deprecated(reason: "Use `collection` instead.")\n  collections(after: String, before: String, first: Int, last: Int, query: String, reverse: Boolean = false, sortKey: CollectionSortKeys = ID): CollectionConnection!\n  customer(customerAccessToken: String!): Customer\n  localization: Localization!\n  locations(after: String, before: String, first: Int, last: Int, near: GeoCoordinateInput, reverse: Boolean = false, sortKey: LocationSortKeys = ID): LocationConnection!\n  menu(handle: String!): Menu\n  metaobject(handle: MetaobjectHandleInput, id: ID): Metaobject\n  metaobjects(after: String, before: String, first: Int, last: Int, reverse: Boolean = false, sortKey: String, type: String!): MetaobjectConnection!\n  node(id: ID!): Node\n  nodes(ids: [ID!]!): [Node]!\n  page(handle: String, id: ID): Page\n  pageByHandle(handle: String!): Page @deprecated(reason: "Use `page` instead.")\n  pages(after: String, before: String, first: Int, last: Int, query: String, reverse: Boolean = false, sortKey: PageSortKeys = ID): PageConnection!\n  paymentSettings: PaymentSettings!\n  predictiveSearch(limit: Int, limitScope: PredictiveSearchLimitScope, query: String!, searchableFields: [SearchableField!], types: [PredictiveSearchType!], unavailableProducts: SearchUnavailableProductsType): PredictiveSearchResult\n  product(handle: String, id: ID): Product\n  productByHandle(handle: String!): Product @deprecated(reason: "Use `product` instead.")\n  productRecommendations(intent: ProductRecommendationIntent = RELATED, productHandle: String, productId: ID): [Product!]\n  productTags(first: Int!): StringConnection!\n  productTypes(first: Int!): StringConnection!\n  products(after: String, before: String, first: Int, last: Int, query: String, reverse: Boolean = false, sortKey: ProductSortKeys = ID): ProductConnection!\n  publicApiVersions: [ApiVersion!]!\n  search(after: String, before: String, first: Int, last: Int, prefix: SearchPrefixQueryType, productFilters: [ProductFilter!], query: String!, reverse: Boolean = false, sortKey: SearchSortKeys = RELEVANCE, types: [SearchType!], unavailableProducts: SearchUnavailableProductsType): SearchResultItemConnection!\n  shop: Shop!\n  sitemap(type: SitemapType!): Sitemap!\n  urlRedirects(after: String, before: String, first: Int, last: Int, query: String, reverse: Boolean = false): UrlRedirectConnection!\n}\n\ntype SEO {\n  description: String\n  title: String\n}\n\ntype ScriptDiscountApplication implements DiscountApplication {\n  allocationMethod: DiscountApplicationAllocationMethod!\n  targetSelection: DiscountApplicationTargetSelection!\n  targetType: DiscountApplicationTargetType!\n  title: String!\n  value: PricingValue!\n}\n\nenum SearchPrefixQueryType {\n  LAST\n  NONE\n}\n\ntype SearchQuerySuggestion implements Trackable {\n  styledText: String!\n  text: String!\n  trackingParameters: String\n}\n\nunion SearchResultItem = Article | Page | Product\n\ntype SearchResultItemConnection {\n  edges: [SearchResultItemEdge!]!\n  nodes: [SearchResultItem!]!\n  pageInfo: PageInfo!\n  productFilters: [Filter!]!\n  totalCount: Int!\n}\n\ntype SearchResultItemEdge {\n  cursor: String!\n  node: SearchResultItem!\n}\n\nenum SearchSortKeys {\n  PRICE\n  RELEVANCE\n}\n\nenum SearchType {\n  ARTICLE\n  PAGE\n  PRODUCT\n}\n\nenum SearchUnavailableProductsType {\n  HIDE\n  LAST\n  SHOW\n}\n\nenum SearchableField {\n  AUTHOR\n  BODY\n  PRODUCT_TYPE\n  TAG\n  TITLE\n  VARIANTS_BARCODE\n  VARIANTS_SKU\n  VARIANTS_TITLE\n  VENDOR\n}\n\ntype SelectedOption {\n  name: String!\n  value: String!\n}\n\ninput SelectedOptionInput {\n  name: String!\n  value: String!\n}\n\ntype SellingPlan implements HasMetafields {\n  billingPolicy: SellingPlanBillingPolicy\n  checkoutCharge: SellingPlanCheckoutCharge!\n  deliveryPolicy: SellingPlanDeliveryPolicy\n  description: String\n  id: ID!\n  metafield(key: String!, namespace: String): Metafield\n  metafields(identifiers: [HasMetafieldsIdentifier!]!): [Metafield]!\n  name: String!\n  options: [SellingPlanOption!]!\n  priceAdjustments: [SellingPlanPriceAdjustment!]!\n  recurringDeliveries: Boolean!\n}\n\ntype SellingPlanAllocation {\n  checkoutChargeAmount: MoneyV2!\n  priceAdjustments: [SellingPlanAllocationPriceAdjustment!]!\n  remainingBalanceChargeAmount: MoneyV2!\n  sellingPlan: SellingPlan!\n}\n\ntype SellingPlanAllocationConnection {\n  edges: [SellingPlanAllocationEdge!]!\n  nodes: [SellingPlanAllocation!]!\n  pageInfo: PageInfo!\n}\n\ntype SellingPlanAllocationEdge {\n  cursor: String!\n  node: SellingPlanAllocation!\n}\n\ntype SellingPlanAllocationPriceAdjustment {\n  compareAtPrice: MoneyV2!\n  perDeliveryPrice: MoneyV2!\n  price: MoneyV2!\n  unitPrice: MoneyV2\n}\n\nunion SellingPlanBillingPolicy = SellingPlanRecurringBillingPolicy\n\ntype SellingPlanCheckoutCharge {\n  type: SellingPlanCheckoutChargeType!\n  value: SellingPlanCheckoutChargeValue!\n}\n\ntype SellingPlanCheckoutChargePercentageValue {\n  percentage: Float!\n}\n\nenum SellingPlanCheckoutChargeType {\n  PERCENTAGE\n  PRICE\n}\n\nunion SellingPlanCheckoutChargeValue = MoneyV2 | SellingPlanCheckoutChargePercentageValue\n\ntype SellingPlanConnection {\n  edges: [SellingPlanEdge!]!\n  nodes: [SellingPlan!]!\n  pageInfo: PageInfo!\n}\n\nunion SellingPlanDeliveryPolicy = SellingPlanRecurringDeliveryPolicy\n\ntype SellingPlanEdge {\n  cursor: String!\n  node: SellingPlan!\n}\n\ntype SellingPlanFixedAmountPriceAdjustment {\n  adjustmentAmount: MoneyV2!\n}\n\ntype SellingPlanFixedPriceAdjustment {\n  price: MoneyV2!\n}\n\ntype SellingPlanGroup {\n  appName: String\n  name: String!\n  options: [SellingPlanGroupOption!]!\n  sellingPlans(after: String, before: String, first: Int, last: Int, reverse: Boolean = false): SellingPlanConnection!\n}\n\ntype SellingPlanGroupConnection {\n  edges: [SellingPlanGroupEdge!]!\n  nodes: [SellingPlanGroup!]!\n  pageInfo: PageInfo!\n}\n\ntype SellingPlanGroupEdge {\n  cursor: String!\n  node: SellingPlanGroup!\n}\n\ntype SellingPlanGroupOption {\n  name: String!\n  values: [String!]!\n}\n\nenum SellingPlanInterval {\n  DAY\n  MONTH\n  WEEK\n  YEAR\n}\n\ntype SellingPlanOption {\n  name: String\n  value: String\n}\n\ntype SellingPlanPercentagePriceAdjustment {\n  adjustmentPercentage: Float!\n}\n\ntype SellingPlanPriceAdjustment {\n  adjustmentValue: SellingPlanPriceAdjustmentValue!\n  orderCount: Int\n}\n\nunion SellingPlanPriceAdjustmentValue = SellingPlanFixedAmountPriceAdjustment | SellingPlanFixedPriceAdjustment | SellingPlanPercentagePriceAdjustment\n\ntype SellingPlanRecurringBillingPolicy {\n  interval: SellingPlanInterval!\n  intervalCount: Int!\n}\n\ntype SellingPlanRecurringDeliveryPolicy {\n  interval: SellingPlanInterval!\n  intervalCount: Int!\n}\n\ntype Shop implements HasMetafields & Node {\n  brand: Brand\n  contactInformation: ShopPolicy\n  customerAccountTranslations: [Translation!]\n  customerAccountUrl: String\n  description: String\n  id: ID!\n  legalNotice: ShopPolicy\n  metafield(key: String!, namespace: String): Metafield\n  metafields(identifiers: [HasMetafieldsIdentifier!]!): [Metafield]!\n  moneyFormat: String!\n  name: String!\n  paymentSettings: PaymentSettings!\n  primaryDomain: Domain!\n  privacyPolicy: ShopPolicy\n  refundPolicy: ShopPolicy\n  shippingPolicy: ShopPolicy\n  shipsToCountries: [CountryCode!]!\n  shopPayInstallmentsPricing: ShopPayInstallmentsPricing\n  socialLoginProviders: [SocialLoginProvider!]!\n  subscriptionPolicy: ShopPolicyWithDefault\n  termsOfSale: ShopPolicy\n  termsOfService: ShopPolicy\n}\n\ntype ShopPayInstallmentsFinancingPlan implements Node {\n  id: ID!\n  maxPrice: MoneyV2!\n  minPrice: MoneyV2!\n  terms: [ShopPayInstallmentsFinancingPlanTerm!]!\n}\n\nenum ShopPayInstallmentsFinancingPlanFrequency {\n  MONTHLY\n  WEEKLY\n}\n\ntype ShopPayInstallmentsFinancingPlanTerm implements Node {\n  apr: Int!\n  frequency: ShopPayInstallmentsFinancingPlanFrequency!\n  id: ID!\n  installmentsCount: Count\n  loanType: ShopPayInstallmentsLoan!\n}\n\nenum ShopPayInstallmentsLoan {\n  INTEREST\n  SPLIT_PAY\n  ZERO_PERCENT\n}\n\ntype ShopPayInstallmentsPricing {\n  financingPlans: [ShopPayInstallmentsFinancingPlan!]!\n  maxPrice: MoneyV2!\n  minPrice: MoneyV2!\n}\n\ntype ShopPayInstallmentsProductVariantPricing implements Node {\n  available: Boolean!\n  eligible: Boolean!\n  fullPrice: MoneyV2!\n  id: ID!\n  installmentsCount: Count\n  pricePerTerm: MoneyV2!\n}\n\ntype ShopPayPaymentRequest {\n  deliveryMethods: [ShopPayPaymentRequestDeliveryMethod!]! @deprecated(reason: "This field is deprecated and will be removed in a future version.")\n  discountCodes: [String!]!\n  discounts: [ShopPayPaymentRequestDiscount!]\n  lineItems: [ShopPayPaymentRequestLineItem!]!\n  locale: String!\n  presentmentCurrency: CurrencyCode!\n  selectedDeliveryMethodType: ShopPayPaymentRequestDeliveryMethodType!\n  shippingAddress: ShopPayPaymentRequestContactField\n  shippingLines: [ShopPayPaymentRequestShippingLine!]!\n  subtotal: MoneyV2!\n  total: MoneyV2!\n  totalShippingPrice: ShopPayPaymentRequestTotalShippingPrice\n  totalTax: MoneyV2\n}\n\ntype ShopPayPaymentRequestContactField {\n  address1: String!\n  address2: String\n  city: String!\n  companyName: String\n  countryCode: String!\n  email: String\n  firstName: String!\n  lastName: String!\n  phone: String\n  postalCode: String\n  provinceCode: String\n}\n\ntype ShopPayPaymentRequestDeliveryMethod {\n  amount: MoneyV2!\n  code: String!\n  deliveryExpectationLabel: String\n  detail: String\n  label: String!\n  maxDeliveryDate: ISO8601DateTime\n  minDeliveryDate: ISO8601DateTime\n}\n\ninput ShopPayPaymentRequestDeliveryMethodInput {\n  amount: MoneyInput\n  code: String\n  deliveryExpectationLabel: String\n  detail: String\n  label: String\n  maxDeliveryDate: ISO8601DateTime\n  minDeliveryDate: ISO8601DateTime\n}\n\nenum ShopPayPaymentRequestDeliveryMethodType {\n  PICKUP\n  SHIPPING\n}\n\ntype ShopPayPaymentRequestDiscount {\n  amount: MoneyV2!\n  label: String!\n}\n\ninput ShopPayPaymentRequestDiscountInput {\n  amount: MoneyInput\n  label: String\n}\n\ntype ShopPayPaymentRequestImage {\n  alt: String\n  url: String!\n}\n\ninput ShopPayPaymentRequestImageInput {\n  alt: String\n  url: String!\n}\n\ninput ShopPayPaymentRequestInput {\n  deliveryMethods: [ShopPayPaymentRequestDeliveryMethodInput!] @deprecated(reason: "This field is deprecated and will be removed in a future version.")\n  discountCodes: [String!]\n  discounts: [ShopPayPaymentRequestDiscountInput!]\n  lineItems: [ShopPayPaymentRequestLineItemInput!]\n  locale: String!\n  paymentMethod: String\n  presentmentCurrency: CurrencyCode!\n  selectedDeliveryMethodType: ShopPayPaymentRequestDeliveryMethodType\n  shippingLines: [ShopPayPaymentRequestShippingLineInput!]\n  subtotal: MoneyInput!\n  total: MoneyInput!\n  totalShippingPrice: ShopPayPaymentRequestTotalShippingPriceInput\n  totalTax: MoneyInput\n}\n\ntype ShopPayPaymentRequestLineItem {\n  finalItemPrice: MoneyV2!\n  finalLinePrice: MoneyV2!\n  image: ShopPayPaymentRequestImage\n  itemDiscounts: [ShopPayPaymentRequestDiscount!]\n  label: String!\n  lineDiscounts: [ShopPayPaymentRequestDiscount!]\n  originalItemPrice: MoneyV2\n  originalLinePrice: MoneyV2\n  quantity: Int!\n  requiresShipping: Boolean\n  sku: String\n}\n\ninput ShopPayPaymentRequestLineItemInput {\n  finalItemPrice: MoneyInput\n  finalLinePrice: MoneyInput\n  image: ShopPayPaymentRequestImageInput\n  itemDiscounts: [ShopPayPaymentRequestDiscountInput!]\n  label: String\n  lineDiscounts: [ShopPayPaymentRequestDiscountInput!]\n  originalItemPrice: MoneyInput\n  originalLinePrice: MoneyInput\n  quantity: Int!\n  requiresShipping: Boolean\n  sku: String\n}\n\ntype ShopPayPaymentRequestReceipt {\n  paymentRequest: ShopPayPaymentRequest!\n  processingStatusType: String!\n  shopUser: ShopPayPaymentRequestShopUser\n  token: String!\n}\n\ntype ShopPayPaymentRequestSession {\n  checkoutUrl: URL!\n  paymentRequest: ShopPayPaymentRequest @deprecated(reason: "This field is deprecated and will be removed in a future version.")\n  sourceIdentifier: String!\n  token: String!\n}\n\ntype ShopPayPaymentRequestSessionCreatePayload {\n  shopPayPaymentRequestSession: ShopPayPaymentRequestSession\n  userErrors: [UserErrorsShopPayPaymentRequestSessionUserErrors!]!\n}\n\ntype ShopPayPaymentRequestSessionSubmitPayload {\n  paymentRequestReceipt: ShopPayPaymentRequestReceipt\n  userErrors: [UserErrorsShopPayPaymentRequestSessionUserErrors!]!\n}\n\ntype ShopPayPaymentRequestShippingLine {\n  amount: MoneyV2!\n  code: String!\n  label: String!\n}\n\ninput ShopPayPaymentRequestShippingLineInput {\n  amount: MoneyInput\n  code: String\n  label: String\n}\n\ntype ShopPayPaymentRequestShopUser {\n  publicId: String\n}\n\ntype ShopPayPaymentRequestTotalShippingPrice {\n  discounts: [ShopPayPaymentRequestDiscount!]!\n  finalTotal: MoneyV2!\n  originalTotal: MoneyV2\n}\n\ninput ShopPayPaymentRequestTotalShippingPriceInput {\n  discounts: [ShopPayPaymentRequestDiscountInput!]\n  finalTotal: MoneyInput\n  originalTotal: MoneyInput\n}\n\ninput ShopPayWalletContentInput {\n  billingAddress: MailingAddressInput!\n  sessionToken: String!\n}\n\ntype ShopPolicy implements Node {\n  body: String!\n  handle: String!\n  id: ID!\n  title: String!\n  url: URL!\n}\n\ntype ShopPolicyWithDefault {\n  body: String!\n  handle: String!\n  id: ID\n  title: String!\n  url: URL!\n}\n\ntype Sitemap {\n  pagesCount: Count\n  resources(page: Int!): PaginatedSitemapResources\n}\n\ntype SitemapImage {\n  alt: String\n  filepath: String\n  updatedAt: DateTime!\n}\n\ntype SitemapResource implements SitemapResourceInterface {\n  handle: String!\n  image: SitemapImage\n  title: String\n  updatedAt: DateTime!\n}\n\ninterface SitemapResourceInterface {\n  handle: String!\n  updatedAt: DateTime!\n}\n\ntype SitemapResourceMetaobject implements SitemapResourceInterface {\n  handle: String!\n  onlineStoreUrlHandle: String\n  type: String!\n  updatedAt: DateTime!\n}\n\nenum SitemapType {\n  ARTICLE\n  BLOG\n  COLLECTION\n  METAOBJECT\n  PAGE\n  PRODUCT\n}\n\ntype SocialLoginProvider {\n  handle: String!\n}\n\ntype StoreAvailability {\n  available: Boolean!\n  location: Location!\n  pickUpTime: String!\n  quantityAvailable: Int!\n}\n\ntype StoreAvailabilityConnection {\n  edges: [StoreAvailabilityEdge!]!\n  nodes: [StoreAvailability!]!\n  pageInfo: PageInfo!\n}\n\ntype StoreAvailabilityEdge {\n  cursor: String!\n  node: StoreAvailability!\n}\n\ntype StringConnection {\n  edges: [StringEdge!]!\n  nodes: [String!]!\n  pageInfo: PageInfo!\n}\n\ntype StringEdge {\n  cursor: String!\n  node: String!\n}\n\ntype SubmissionError {\n  code: SubmissionErrorCode!\n  message: String\n}\n\nenum SubmissionErrorCode {\n  BUYER_IDENTITY_EMAIL_IS_INVALID\n  BUYER_IDENTITY_EMAIL_REQUIRED\n  BUYER_IDENTITY_PHONE_IS_INVALID\n  DELIVERY_ADDRESS1_INVALID\n  DELIVERY_ADDRESS1_REQUIRED\n  DELIVERY_ADDRESS1_TOO_LONG\n  DELIVERY_ADDRESS2_INVALID\n  DELIVERY_ADDRESS2_REQUIRED\n  DELIVERY_ADDRESS2_TOO_LONG\n  DELIVERY_ADDRESS_REQUIRED\n  DELIVERY_CITY_INVALID\n  DELIVERY_CITY_REQUIRED\n  DELIVERY_CITY_TOO_LONG\n  DELIVERY_COMPANY_INVALID\n  DELIVERY_COMPANY_REQUIRED\n  DELIVERY_COMPANY_TOO_LONG\n  DELIVERY_COUNTRY_REQUIRED\n  DELIVERY_FIRST_NAME_INVALID\n  DELIVERY_FIRST_NAME_REQUIRED\n  DELIVERY_FIRST_NAME_TOO_LONG\n  DELIVERY_INVALID_POSTAL_CODE_FOR_COUNTRY\n  DELIVERY_INVALID_POSTAL_CODE_FOR_ZONE\n  DELIVERY_LAST_NAME_INVALID\n  DELIVERY_LAST_NAME_REQUIRED\n  DELIVERY_LAST_NAME_TOO_LONG\n  DELIVERY_NO_DELIVERY_AVAILABLE\n  DELIVERY_NO_DELIVERY_AVAILABLE_FOR_MERCHANDISE_LINE\n  DELIVERY_OPTIONS_PHONE_NUMBER_INVALID\n  DELIVERY_OPTIONS_PHONE_NUMBER_REQUIRED\n  DELIVERY_PHONE_NUMBER_INVALID\n  DELIVERY_PHONE_NUMBER_REQUIRED\n  DELIVERY_POSTAL_CODE_INVALID\n  DELIVERY_POSTAL_CODE_REQUIRED\n  DELIVERY_ZONE_NOT_FOUND\n  DELIVERY_ZONE_REQUIRED_FOR_COUNTRY\n  ERROR\n  MERCHANDISE_LINE_LIMIT_REACHED\n  MERCHANDISE_NOT_APPLICABLE\n  MERCHANDISE_NOT_ENOUGH_STOCK_AVAILABLE\n  MERCHANDISE_OUT_OF_STOCK\n  MERCHANDISE_PRODUCT_NOT_PUBLISHED\n  NO_DELIVERY_GROUP_SELECTED\n  PAYMENTS_ADDRESS1_INVALID\n  PAYMENTS_ADDRESS1_REQUIRED\n  PAYMENTS_ADDRESS1_TOO_LONG\n  PAYMENTS_ADDRESS2_INVALID\n  PAYMENTS_ADDRESS2_REQUIRED\n  PAYMENTS_ADDRESS2_TOO_LONG\n  PAYMENTS_BILLING_ADDRESS_ZONE_NOT_FOUND\n  PAYMENTS_BILLING_ADDRESS_ZONE_REQUIRED_FOR_COUNTRY\n  PAYMENTS_CITY_INVALID\n  PAYMENTS_CITY_REQUIRED\n  PAYMENTS_CITY_TOO_LONG\n  PAYMENTS_COMPANY_INVALID\n  PAYMENTS_COMPANY_REQUIRED\n  PAYMENTS_COMPANY_TOO_LONG\n  PAYMENTS_COUNTRY_REQUIRED\n  PAYMENTS_CREDIT_CARD_BASE_EXPIRED\n  PAYMENTS_CREDIT_CARD_BASE_GATEWAY_NOT_SUPPORTED\n  PAYMENTS_CREDIT_CARD_BASE_INVALID_START_DATE_OR_ISSUE_NUMBER_FOR_DEBIT\n  PAYMENTS_CREDIT_CARD_BRAND_NOT_SUPPORTED\n  PAYMENTS_CREDIT_CARD_FIRST_NAME_BLANK\n  PAYMENTS_CREDIT_CARD_GENERIC\n  PAYMENTS_CREDIT_CARD_LAST_NAME_BLANK\n  PAYMENTS_CREDIT_CARD_MONTH_INCLUSION\n  PAYMENTS_CREDIT_CARD_NAME_INVALID\n  PAYMENTS_CREDIT_CARD_NUMBER_INVALID\n  PAYMENTS_CREDIT_CARD_NUMBER_INVALID_FORMAT\n  PAYMENTS_CREDIT_CARD_SESSION_ID\n  PAYMENTS_CREDIT_CARD_VERIFICATION_VALUE_BLANK\n  PAYMENTS_CREDIT_CARD_VERIFICATION_VALUE_INVALID_FOR_CARD_TYPE\n  PAYMENTS_CREDIT_CARD_YEAR_EXPIRED\n  PAYMENTS_CREDIT_CARD_YEAR_INVALID_EXPIRY_YEAR\n  PAYMENTS_FIRST_NAME_INVALID\n  PAYMENTS_FIRST_NAME_REQUIRED\n  PAYMENTS_FIRST_NAME_TOO_LONG\n  PAYMENTS_INVALID_POSTAL_CODE_FOR_COUNTRY\n  PAYMENTS_INVALID_POSTAL_CODE_FOR_ZONE\n  PAYMENTS_LAST_NAME_INVALID\n  PAYMENTS_LAST_NAME_REQUIRED\n  PAYMENTS_LAST_NAME_TOO_LONG\n  PAYMENTS_METHOD_REQUIRED\n  PAYMENTS_METHOD_UNAVAILABLE\n  PAYMENTS_PHONE_NUMBER_INVALID\n  PAYMENTS_PHONE_NUMBER_REQUIRED\n  PAYMENTS_POSTAL_CODE_INVALID\n  PAYMENTS_POSTAL_CODE_REQUIRED\n  PAYMENTS_SHOPIFY_PAYMENTS_REQUIRED\n  PAYMENTS_UNACCEPTABLE_PAYMENT_AMOUNT\n  PAYMENTS_WALLET_CONTENT_MISSING\n  REDIRECT_TO_CHECKOUT_REQUIRED\n  TAXES_DELIVERY_GROUP_ID_NOT_FOUND\n  TAXES_LINE_ID_NOT_FOUND\n  TAXES_MUST_BE_DEFINED\n  VALIDATION_CUSTOM\n}\n\ntype SubmitAlreadyAccepted {\n  attemptId: String!\n}\n\ntype SubmitFailed {\n  checkoutUrl: URL\n  errors: [SubmissionError!]!\n}\n\ntype SubmitSuccess {\n  attemptId: String!\n  redirectUrl: URL!\n}\n\ntype SubmitThrottled {\n  pollAfter: DateTime!\n}\n\ntype Swatch {\n  color: Color\n  image: MediaImage\n}\n\ntype TaxonomyCategory implements Node {\n  ancestors: [TaxonomyCategory!]!\n  id: ID!\n  name: String!\n}\n\ninput TaxonomyMetafieldFilter {\n  key: String!\n  namespace: String!\n  value: String!\n}\n\ninterface Trackable {\n  trackingParameters: String\n}\n\ntype Translation {\n  key: String!\n  value: String!\n}\n\nscalar URL\n\ntype UnitPriceMeasurement {\n  measuredType: UnitPriceMeasurementMeasuredType\n  quantityUnit: UnitPriceMeasurementMeasuredUnit\n  quantityValue: Float!\n  referenceUnit: UnitPriceMeasurementMeasuredUnit\n  referenceValue: Int!\n}\n\nenum UnitPriceMeasurementMeasuredType {\n  AREA\n  COUNT\n  LENGTH\n  UNKNOWN\n  VOLUME\n  WEIGHT\n}\n\nenum UnitPriceMeasurementMeasuredUnit {\n  CL\n  CM\n  FLOZ\n  FT\n  FT2\n  G\n  GAL\n  IN\n  ITEM\n  KG\n  L\n  LB\n  M\n  M2\n  M3\n  MG\n  ML\n  MM\n  OZ\n  PT\n  QT\n  UNKNOWN\n  YD\n}\n\nenum UnitSystem {\n  IMPERIAL_SYSTEM\n  METRIC_SYSTEM\n}\n\nscalar UnsignedInt64\n\ntype UrlRedirect implements Node {\n  id: ID!\n  path: String!\n  target: String!\n}\n\ntype UrlRedirectConnection {\n  edges: [UrlRedirectEdge!]!\n  nodes: [UrlRedirect!]!\n  pageInfo: PageInfo!\n}\n\ntype UrlRedirectEdge {\n  cursor: String!\n  node: UrlRedirect!\n}\n\ntype UserError implements DisplayableError {\n  field: [String!]\n  message: String!\n}\n\ntype UserErrorsShopPayPaymentRequestSessionUserErrors implements DisplayableError {\n  code: UserErrorsShopPayPaymentRequestSessionUserErrorsCode\n  field: [String!]\n  message: String!\n}\n\nenum UserErrorsShopPayPaymentRequestSessionUserErrorsCode {\n  IDEMPOTENCY_KEY_ALREADY_USED\n  PAYMENT_REQUEST_INVALID_INPUT\n  PAYMENT_REQUEST_NOT_FOUND\n}\n\ninput VariantOptionFilter {\n  name: String!\n  value: String!\n}\n\ntype Video implements Media & Node {\n  alt: String\n  id: ID!\n  mediaContentType: MediaContentType!\n  presentation: MediaPresentation\n  previewImage: Image\n  sources: [VideoSource!]!\n}\n\ntype VideoSource {\n  format: String!\n  height: Int!\n  mimeType: String!\n  url: String!\n  width: Int!\n}\n\ninput VisitorConsent {\n  analytics: Boolean\n  marketing: Boolean\n  preferences: Boolean\n  saleOfData: Boolean\n}\n\nenum WeightUnit {\n  GRAMS\n  KILOGRAMS\n  OUNCES\n  POUNDS\n}';
function resolveKind(value) {
  if (value && typeof value === "object" && "__kind" in value) {
    const kind = value.__kind;
    if (typeof kind === "string") return kind;
  }
  return void 0;
}
var typeResolvers = {
  Node: resolveKind,
  Media: resolveKind,
  Merchandise: resolveKind,
  BaseCartLine: resolveKind,
  SearchResultItem: resolveKind,
  MenuItemResource: resolveKind,
  MetafieldReference: resolveKind,
  MetafieldParentResource: resolveKind,
  SitemapResourceInterface: resolveKind,
  OnlineStorePublishable: resolveKind,
  HasMetafields: resolveKind,
  Trackable: resolveKind,
  DisplayableError: () => "CartUserError",
  CartDiscountAllocation: resolveKind,
  BaseCartDiscountApplication: resolveKind
};
var allResolvers = {
  ...sharedResolvers,
  ...productResolvers,
  ...collectionResolvers,
  ...cartResolvers,
  ...contentResolvers,
  ...queryResolvers,
  ...mutationResolvers
};
var cachedSchema = null;
var cachedImplementedFields = null;
function getStorefrontSchema() {
  if (cachedSchema) return cachedSchema;
  const schema = buildSchema(STOREFRONT_SDL);
  attachShopifyScalars(schema);
  attachResolvers(schema, {
    resolvers: allResolvers,
    typeResolvers
  });
  cachedSchema = schema;
  return schema;
}
function getImplementedStorefrontFields() {
  if (cachedImplementedFields) return cachedImplementedFields;
  const map = /* @__PURE__ */ new Map();
  for (const [typeName, fields] of Object.entries(allResolvers)) {
    map.set(typeName, new Set(Object.keys(fields)));
  }
  cachedImplementedFields = map;
  return map;
}
var VALID_VERSION_RE = /^\d{4}-(01|04|07|10)$/;
var SUPPORTED_WINDOW = /* @__PURE__ */ new Set(["2026-01", "2026-04", "2026-07", "2026-10", "unstable"]);
function isValidShopifyVersion(version) {
  return version === "unstable" || VALID_VERSION_RE.test(version);
}
function resolveServedApiVersion(requested) {
  if (SUPPORTED_WINDOW.has(requested)) return requested;
  return STOREFRONT_SCHEMA_VERSION;
}
var MAX_BODY_BYTES = 1048576;
async function readBoundedText(c) {
  const contentLength = c.req.header("Content-Length");
  if (contentLength) {
    const declared = Number.parseInt(contentLength, 10);
    if (Number.isFinite(declared) && declared > MAX_BODY_BYTES) {
      return { ok: false, status: 413, message: `Request body exceeds maximum size of ${MAX_BODY_BYTES} bytes.` };
    }
  }
  const stream = c.req.raw.body;
  if (stream) {
    const reader = stream.getReader();
    const chunks = [];
    let total = 0;
    try {
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (!value) continue;
        total += value.byteLength;
        if (total > MAX_BODY_BYTES) {
          await reader.cancel();
          return {
            ok: false,
            status: 413,
            message: `Request body exceeds maximum size of ${MAX_BODY_BYTES} bytes.`
          };
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }
    const decoder = new TextDecoder("utf-8");
    const merged = new Uint8Array(total);
    let offset = 0;
    for (const chunk of chunks) {
      merged.set(chunk, offset);
      offset += chunk.byteLength;
    }
    return { ok: true, text: decoder.decode(merged) };
  }
  const text = await c.req.text();
  if (Buffer.byteLength(text, "utf8") > MAX_BODY_BYTES) {
    return { ok: false, status: 413, message: `Request body exceeds maximum size of ${MAX_BODY_BYTES} bytes.` };
  }
  return { ok: true, text };
}
async function parseGraphQLBody(c) {
  const bounded = await readBoundedText(c);
  if (!bounded.ok) return bounded;
  const contentType = (c.req.header("Content-Type") ?? "").toLowerCase();
  if (contentType.includes("application/graphql")) {
    const query = bounded.text.trim();
    if (!query) return { ok: false, status: 400, message: "GraphQL query body must not be empty." };
    return { ok: true, body: { query } };
  }
  let raw;
  try {
    if (!bounded.text.trim()) return { ok: false, status: 400, message: "Request body must not be empty." };
    raw = JSON.parse(bounded.text);
  } catch {
    return { ok: false, status: 400, message: "Invalid JSON body." };
  }
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { ok: false, status: 400, message: "GraphQL request body must be a JSON object." };
  }
  const record = raw;
  if (typeof record.query !== "string" || !record.query.trim()) {
    return { ok: false, status: 400, message: "Missing required 'query' string." };
  }
  let variables;
  if (record.variables !== void 0 && record.variables !== null) {
    if (typeof record.variables === "string") {
      try {
        const parsed = JSON.parse(record.variables);
        if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
          variables = parsed;
        } else {
          return { ok: false, status: 400, message: "'variables' must be a JSON object." };
        }
      } catch {
        return { ok: false, status: 400, message: "Invalid JSON in 'variables'." };
      }
    } else if (typeof record.variables === "object" && !Array.isArray(record.variables)) {
      variables = record.variables;
    } else {
      return { ok: false, status: 400, message: "'variables' must be a JSON object." };
    }
  }
  let operationName = null;
  if (record.operationName !== void 0 && record.operationName !== null) {
    if (typeof record.operationName !== "string") {
      return { ok: false, status: 400, message: "'operationName' must be a string." };
    }
    operationName = record.operationName;
  }
  return { ok: true, body: { query: record.query, variables, operationName } };
}
function storefrontRoutes({ app, store, baseUrl }) {
  const schema = getStorefrontSchema();
  const implementedFieldsByType = getImplementedStorefrontFields();
  const handleRequest = async (c, requestedVersion) => {
    if (!isValidShopifyVersion(requestedVersion)) {
      return c.json({ errors: `Not Found: invalid Shopify API version '${requestedVersion}'.` }, 404);
    }
    const servedVersion = resolveServedApiVersion(requestedVersion);
    c.header("X-Shopify-API-Version", servedVersion);
    const auth = authenticateStorefrontRequest(c, store);
    if (!auth.ok) {
      return c.json({ errors: auth.message }, auth.status);
    }
    const parsed = await parseGraphQLBody(c);
    if (!parsed.ok) {
      return c.json(
        {
          errors: [
            {
              message: parsed.message,
              extensions: { code: parsed.status === 413 ? "PAYLOAD_TOO_LARGE" : "BAD_REQUEST" }
            }
          ]
        },
        parsed.status
      );
    }
    const result = await executeShopifyGraphQL({
      schema,
      payload: parsed.body,
      implementedFieldsByType,
      buildContext: (inContext) => ({
        store,
        baseUrl,
        apiVersion: servedVersion,
        locale: resolveLocaleContext(store, {
          country: inContext.country,
          language: inContext.language
        }),
        auth,
        unimplemented: /* @__PURE__ */ new Set(),
        resolverCalls: 0,
        workUnits: 0,
        responseBytes: 0,
        responseBudgetExhausted: false
      })
    });
    let measured;
    try {
      measured = measureJsonBytesWithinBudget(result, MAX_RESPONSE_BYTES);
    } catch (error) {
      if (error instanceof UnsupportedResponseValueError) {
        return c.json(
          {
            errors: [
              {
                message: RESPONSE_SERIALIZATION_MESSAGE,
                extensions: { code: "INTERNAL_SERVER_ERROR" }
              }
            ]
          },
          500
        );
      }
      throw error;
    }
    if (measured === null) {
      return c.json(
        {
          errors: [
            {
              message: RESPONSE_BUDGET_MESSAGE,
              extensions: { code: "MAX_COMPLEXITY_EXCEEDED" }
            }
          ]
        },
        200
      );
    }
    const serialized = JSON.stringify(result);
    return new Response(serialized, {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "X-Shopify-API-Version": servedVersion
      }
    });
  };
  app.post("/api/:version/graphql.json", (c) => handleRequest(c, c.req.param("version")));
  app.post("/api/graphql.json", (c) => handleRequest(c, STOREFRONT_SCHEMA_VERSION));
}
var SEED_TIMESTAMP = "2026-01-15T12:00:00.000Z";
function defaultShopifySeedConfig() {
  return {
    shop: {
      name: "Emulate Demo Store",
      myshopify_domain: "emulate-demo.myshopify.com",
      description: "Local Shopify storefront powered by emulate.",
      currency: "USD",
      money_format: "${{amount}}",
      primary_locale: "EN",
      ships_to_countries: ["US", "CA", "DE", "GB"],
      brand_slogan: "Ship commerce locally",
      brand_short_description: "Deterministic local Shopify catalog for dev, CI, and sandboxes.",
      policies: {
        privacyPolicy: {
          title: "Privacy Policy",
          body: "<p>Your local test data stays in memory and never leaves your machine.</p>"
        },
        refundPolicy: {
          title: "Refund Policy",
          body: "<p>Returns accepted within 30 days on unworn items.</p>"
        },
        shippingPolicy: {
          title: "Shipping Policy",
          body: "<p>Orders ship within 1 to 2 business days.</p>"
        },
        termsOfService: {
          title: "Terms of Service",
          body: "<p>Standard local emulator terms of service.</p>"
        }
      }
    },
    markets: [
      {
        handle: "us",
        name: "United States",
        countries: ["US"],
        currency: "USD",
        languages: ["EN"],
        primary: true
      }
    ],
    products: [
      {
        title: "Acme Heavyweight Hoodie",
        handle: "acme-heavyweight-hoodie",
        vendor: "Acme",
        product_type: "Apparel",
        tags: ["hoodie", "apparel", "featured", "winter"],
        description: "480gsm organic cotton fleece pullover hoodie with double-lined hood.",
        description_html: "<p>480gsm organic cotton fleece pullover hoodie with double-lined hood.</p>",
        seo_title: "Acme Heavyweight Hoodie",
        seo_description: "Heavyweight organic cotton hoodie in Obsidian and Chalk.",
        created_at: SEED_TIMESTAMP,
        updated_at: SEED_TIMESTAMP,
        published_at: SEED_TIMESTAMP,
        category: {
          id: "gid://shopify/TaxonomyCategory/aa-1-13-13",
          name: "Hoodies",
          ancestors: [
            { id: "gid://shopify/TaxonomyCategory/aa", name: "Apparel & Accessories" },
            { id: "gid://shopify/TaxonomyCategory/aa-1", name: "Clothing" }
          ]
        },
        images: [
          {
            url: "/cdn/shop/files/acme-hoodie-obsidian.png",
            alt: "Acme Heavyweight Hoodie in Obsidian",
            width: 1200,
            height: 1200
          },
          {
            url: "/cdn/shop/files/acme-hoodie-chalk.png",
            alt: "Acme Heavyweight Hoodie in Chalk",
            width: 1200,
            height: 1200
          }
        ],
        options: [
          {
            name: "Color",
            values: [
              { name: "Obsidian", swatch_color: "#111111" },
              { name: "Chalk", swatch_color: "#f4f4f0" }
            ]
          },
          {
            name: "Size",
            values: ["S", "M", "L"]
          }
        ],
        // Intentionally sparse: Chalk / S does not exist, Obsidian / L is out of stock.
        variants: [
          {
            selected_options: { Color: "Obsidian", Size: "S" },
            sku: "ACME-HD-OBS-S",
            price: "88.00",
            compare_at_price: "110.00",
            inventory_quantity: 12,
            image_url: "/cdn/shop/files/acme-hoodie-obsidian.png"
          },
          {
            selected_options: { Color: "Obsidian", Size: "M" },
            sku: "ACME-HD-OBS-M",
            price: "88.00",
            compare_at_price: "110.00",
            inventory_quantity: 8,
            image_url: "/cdn/shop/files/acme-hoodie-obsidian.png"
          },
          {
            selected_options: { Color: "Obsidian", Size: "L" },
            sku: "ACME-HD-OBS-L",
            price: "88.00",
            compare_at_price: "110.00",
            inventory_quantity: 0,
            image_url: "/cdn/shop/files/acme-hoodie-obsidian.png"
          },
          {
            selected_options: { Color: "Chalk", Size: "M" },
            sku: "ACME-HD-CHK-M",
            price: "92.00",
            inventory_quantity: 5,
            image_url: "/cdn/shop/files/acme-hoodie-chalk.png"
          },
          {
            selected_options: { Color: "Chalk", Size: "L" },
            sku: "ACME-HD-CHK-L",
            price: "92.00",
            inventory_quantity: 3,
            image_url: "/cdn/shop/files/acme-hoodie-chalk.png"
          }
        ],
        metafields: [{ namespace: "custom", key: "fabric_weight", value: "480gsm" }]
      },
      {
        title: "Acme Graphic Tee",
        handle: "acme-graphic-tee",
        vendor: "Acme",
        product_type: "Apparel",
        tags: ["shirt", "apparel", "featured"],
        description: "Relaxed-fit combed cotton crewneck t-shirt.",
        seo_title: "Acme Graphic Tee",
        seo_description: "Relaxed-fit combed cotton tee.",
        created_at: SEED_TIMESTAMP,
        updated_at: SEED_TIMESTAMP,
        published_at: SEED_TIMESTAMP,
        images: [
          { url: "/cdn/shop/files/acme-tee-black.png", alt: "Acme Graphic Tee in Black", width: 1200, height: 1200 }
        ],
        options: [
          {
            name: "Color",
            values: [
              { name: "Black", swatch_color: "#000000" },
              { name: "White", swatch_color: "#ffffff" }
            ]
          },
          {
            name: "Size",
            values: ["S", "M", "L"]
          }
        ],
        price: "34.00",
        inventory_quantity: 20
      },
      {
        title: "Acme Ripstop Cap",
        handle: "acme-ripstop-cap",
        vendor: "Acme",
        product_type: "Accessories",
        tags: ["hat", "accessories", "featured"],
        description: "Six-panel unstructured nylon ripstop cap with tonal embroidery.",
        created_at: SEED_TIMESTAMP,
        updated_at: SEED_TIMESTAMP,
        published_at: SEED_TIMESTAMP,
        images: [{ url: "/cdn/shop/files/acme-cap.png", alt: "Acme Ripstop Cap", width: 1200, height: 1200 }],
        // No options -> canonical Title / Default Title single variant.
        price: "28.00",
        inventory_quantity: 15
      },
      {
        title: "Acme Insulated Tumbler",
        handle: "acme-insulated-tumbler",
        vendor: "Northwind",
        product_type: "Drinkware",
        tags: ["drinkware", "accessories", "bottle"],
        description: "Double-wall vacuum insulated stainless steel 16oz tumbler.",
        created_at: SEED_TIMESTAMP,
        updated_at: SEED_TIMESTAMP,
        published_at: SEED_TIMESTAMP,
        images: [{ url: "/cdn/shop/files/acme-tumbler.png", alt: "Acme Insulated Tumbler", width: 1200, height: 1200 }],
        price: "32.00",
        compare_at_price: "38.00",
        inventory_quantity: 18
      },
      {
        title: "Acme Canvas Tote",
        handle: "acme-canvas-tote",
        vendor: "Northwind",
        product_type: "Accessories",
        tags: ["bag", "accessories"],
        description: "Heavy 16oz brushed cotton canvas everyday carry tote.",
        created_at: SEED_TIMESTAMP,
        updated_at: SEED_TIMESTAMP,
        published_at: SEED_TIMESTAMP,
        images: [{ url: "/cdn/shop/files/acme-tote.png", alt: "Acme Canvas Tote", width: 1200, height: 1200 }],
        price: "24.00",
        inventory_quantity: 25
      }
    ],
    collections: [
      {
        title: "All Products",
        handle: "all",
        description: "Every product in the demo catalog.",
        product_handles: [
          "acme-heavyweight-hoodie",
          "acme-graphic-tee",
          "acme-ripstop-cap",
          "acme-insulated-tumbler",
          "acme-canvas-tote"
        ],
        updated_at: SEED_TIMESTAMP
      },
      {
        title: "Apparel",
        handle: "apparel",
        description: "Hoodies and tees.",
        rules: [{ column: "TYPE", relation: "EQUALS", condition: "Apparel" }],
        updated_at: SEED_TIMESTAMP
      },
      {
        title: "Accessories",
        handle: "accessories",
        description: "Caps, totes, and drinkware.",
        rules: [{ column: "TAG", relation: "EQUALS", condition: "accessories" }],
        updated_at: SEED_TIMESTAMP
      },
      {
        title: "Homepage Featured Items",
        handle: "hidden-homepage-featured-items",
        description: "Featured items for homepage grid.",
        product_handles: ["acme-heavyweight-hoodie", "acme-graphic-tee", "acme-ripstop-cap"],
        updated_at: SEED_TIMESTAMP
      },
      {
        title: "Homepage Carousel",
        handle: "hidden-homepage-carousel",
        description: "Carousel items for homepage.",
        product_handles: ["acme-insulated-tumbler", "acme-canvas-tote", "acme-ripstop-cap"],
        updated_at: SEED_TIMESTAMP
      }
    ],
    discounts: [
      {
        code: "SAVE10",
        kind: "PERCENTAGE",
        value: 10
      },
      {
        code: "FLAT5",
        kind: "FIXED_AMOUNT",
        value: "5.00"
      }
    ],
    pages: [
      {
        handle: "about",
        title: "About",
        body: "<p>Emulate Demo Store is a local Shopify storefront for fast offline testing.</p>",
        created_at: SEED_TIMESTAMP,
        updated_at: SEED_TIMESTAMP
      },
      {
        handle: "faq",
        title: "Frequently Asked Questions",
        body: "<p>All products, carts, and checkouts run locally against emulate.</p>",
        created_at: SEED_TIMESTAMP,
        updated_at: SEED_TIMESTAMP
      }
    ],
    blogs: [
      {
        handle: "journal",
        title: "Journal",
        articles: [
          {
            handle: "welcome-to-local-commerce",
            title: "Welcome to Local Commerce",
            content: "Build and test Shopify storefronts locally without hitting live APIs.",
            content_html: "<p>Build and test Shopify storefronts locally without hitting live APIs.</p>",
            excerpt: "Build and test Shopify storefronts locally.",
            author_name: "Emulate Team",
            tags: ["launch", "guide"],
            image_url: "/cdn/shop/files/journal-welcome.png",
            published_at: SEED_TIMESTAMP
          }
        ]
      }
    ],
    menus: [
      {
        handle: "main-menu",
        title: "Main menu",
        items: [
          { title: "All", url: "/collections/all" },
          { title: "Apparel", url: "/collections/apparel" },
          { title: "Accessories", url: "/collections/accessories" }
        ]
      },
      {
        handle: "next-js-frontend-header-menu",
        title: "Header menu",
        items: [
          { title: "All", url: "/collections/all" },
          { title: "Apparel", url: "/collections/apparel" },
          { title: "Accessories", url: "/collections/accessories" }
        ]
      },
      {
        handle: "next-js-frontend-footer-menu",
        title: "Footer menu",
        items: [
          { title: "Home", url: "/" },
          { title: "About", url: "/pages/about" },
          { title: "FAQ", url: "/pages/faq" }
        ]
      },
      {
        handle: "footer",
        title: "Footer",
        items: [
          { title: "About", url: "/pages/about" },
          { title: "FAQ", url: "/pages/faq" }
        ]
      }
    ],
    metaobjects: [
      {
        type: "announcement",
        handle: "local-dev-banner",
        fields: {
          heading: "Running against emulate",
          cta_label: "Shop apparel",
          cta_url: "/collections/apparel"
        },
        updated_at: SEED_TIMESTAMP
      }
    ],
    storefront_tokens: [
      { token: "shptka_emulate_public", kind: "sf_public" },
      { token: "shptka_emulate_private", kind: "sf_private" }
    ]
  };
}
function formatError(error, c, status) {
  const message = status === 404 ? "Not Found. Supported Storefront GraphQL path: POST /api/:version/graphql.json." : error instanceof Error ? error.message : "Internal Server Error";
  return c.json({ errors: message }, status);
}
function seedFromConfig(store, baseUrl, config) {
  store.reset();
  applyShopifySeed(store, baseUrl, config);
}
var shopifyPlugin = {
  name: "shopify",
  rateLimit: false,
  formatError,
  register(app, store, webhooks, baseUrl, tokenMap) {
    const ctx = { app, store, webhooks, baseUrl, tokenMap };
    storefrontRoutes(ctx);
    checkoutRoutes(ctx);
    cdnRoutes(ctx);
    inspectorRoutes(ctx);
  },
  seed(store, baseUrl) {
    applyShopifySeed(store, baseUrl, defaultShopifySeedConfig());
  }
};
var index_default = shopifyPlugin;
export {
  advanceClockMs,
  index_default as default,
  defaultShopifySeedConfig,
  formatError,
  getCoverageLedger,
  getRuntimeSettings,
  getShopifyStore,
  onDomainEvent,
  seedFromConfig,
  setClockOffsetMs,
  setRuntimeSettings,
  shopifyPlugin
};
/*!
 * This HTTP compatibility layer builds on Hono's API and design.
 * https://github.com/honojs/hono
 * Copyright (c) 2021 - present, Yusuke Wada and Hono contributors
 * MIT license: see THIRD_PARTY_NOTICES.md in the repository and npm packages.
 */
//# sourceMappingURL=dist-GABJP2VB.js.map