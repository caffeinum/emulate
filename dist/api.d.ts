import { Server } from "node:http";
type BodyInit = ConstructorParameters<typeof Response>[0];
type HeadersInit = ConstructorParameters<typeof Headers>[0];
type FormDataEntryValue = string | File;
type ContentfulStatusCode = number;
type Next = () => Promise<void>;
type VariablesOf<E> = unknown extends E ? Record<string, any> : E extends {
  Variables: infer V;
} ? V : Record<string, any>;
type HandlerResult = Response | void | Promise<Response | void>;
type Handler<E = unknown, P extends string = string> = (c: Context<E, P>, next: Next) => HandlerResult;
type ErrorHandler<E = unknown> = (err: unknown, c: Context<E>) => Response | Promise<Response>;
interface HttpOptions {
  strictRoutes?: boolean;
  strictJson?: boolean;
  onError?: (error: unknown, request: Request) => void;
}
interface RouteInfo {
  method: string;
  path: string;
  source?: string;
}
interface CorsOptions {
  origin?: string;
  allowMethods?: string[];
  allowHeaders?: string[];
  credentials?: boolean;
  maxAge?: number;
}
declare class HonoRequest<P extends string = string> {
  private readonly params;
  private readonly strictJson;
  readonly raw: Request;
  readonly url: string;
  readonly method: string;
  readonly path: string;
  constructor(request: Request, params: Record<string, string>, strictJson?: boolean);
  header(): Record<string, string>;
  header(name: string): string | undefined;
  query(name: string): string | undefined;
  queries(name: string): string[] | undefined;
  param(): Record<string, string>;
  param(name: string): string;
  json<T = any>(): Promise<T>;
  text(): Promise<string>;
  arrayBuffer(): Promise<ArrayBuffer>;
  parseBody(): Promise<Record<string, FormDataEntryValue | FormDataEntryValue[]>>;
}
declare class Context<E = unknown, P extends string = string> {
  private readonly notFoundHandler;
  private readonly stripHeadBody;
  readonly req: HonoRequest<P>;
  private readonly vars;
  private readonly responseHeaders;
  private readonly headerOperations;
  private readonly appliedHeaders;
  private responseStatus;
  constructor(request: Request, params: Record<string, string>, notFoundHandler: (c: Context<E>) => Response | Promise<Response>, strictJson?: boolean, stripHeadBody?: boolean);
  get<K extends keyof VariablesOf<E> & string>(key: K): VariablesOf<E>[K] | undefined;
  set<K extends keyof VariablesOf<E> & string>(key: K, value: VariablesOf<E>[K]): void;
  header(name: string, value: string, options?: {
    append?: boolean;
  }): void;
  status(status: number): void;
  json(data: unknown, status?: ContentfulStatusCode, headers?: HeadersInit): Response;
  text(text: string, status?: ContentfulStatusCode, headers?: HeadersInit): Response;
  html(html: string, status?: ContentfulStatusCode, headers?: HeadersInit): Response;
  body(body: BodyInit | null, status?: ContentfulStatusCode, headers?: HeadersInit): Response;
  /**
   * Sends bytes a caller uploaded. Browsers may not sniff the type, and types that render as a page
   * are sandboxed, so an uploaded file cannot run script in the origin that serves the emulator.
   */
  file(body: BodyInit, contentType: string, headers?: HeadersInit): Response;
  redirect(location: string, status?: ContentfulStatusCode): Response;
  notFound(): Response | Promise<Response>;
  finalize(response: Response): Response;
  private response;
}
declare class Hono<E = unknown> {
  private readonly options;
  constructor(options?: HttpOptions);
  get routeTable(): RouteInfo[];
  matchedRoute(method: string, path: string): RouteInfo | undefined;
  private readonly middleware;
  private readonly routes;
  private errorHandler;
  private notFoundHandler;
  use<P extends string = string>(path: string, ...handlers: Handler<E, P>[]): this;
  use(...handlers: Handler<E>[]): this;
  on<P extends string = string>(method: string, path: string, ...handlers: Handler<E, P>[]): this;
  get<P extends string = string>(path: string, ...handlers: Handler<E, P>[]): this;
  post<P extends string = string>(path: string, ...handlers: Handler<E, P>[]): this;
  put<P extends string = string>(path: string, ...handlers: Handler<E, P>[]): this;
  patch<P extends string = string>(path: string, ...handlers: Handler<E, P>[]): this;
  delete<P extends string = string>(path: string, ...handlers: Handler<E, P>[]): this;
  onError(handler: ErrorHandler<E>): this;
  notFound(handler: (c: Context<E>) => Response | Promise<Response>): this;
  request(input: string | Request, init?: RequestInit): Promise<Response>;
  fetch: (request: Request) => Promise<Response>;
  private match;
  private dispatch;
}
interface WebhookSubscription {
  id: number;
  url: string;
  events: string[];
  active: boolean;
  secret?: string;
  owner: string;
  repo?: string;
  /** The redirect policy this subscription uses, kept so a redelivery treats redirects the same way. */
  redirect?: WebhookRedirectPolicy;
  /**
   * Restricts the addresses the subscription may reach. Without it the subscription keeps the plain fetch
   * transport, so emulators that address receivers by name see no change.
   */
  egress?: WebhookEgressPolicy;
}
/** One address a subscription hostname resolved to before a connection opened. */
interface WebhookResolvedAddress {
  address: string;
  family: number;
}
/** Resolves a subscription hostname to every address it answers with. */
type WebhookAddressResolver = (hostname: string) => Promise<WebhookResolvedAddress[]>;
/**
 * Decides whether a subscription may connect to one resolved address. The dispatcher asks about every address
 * the hostname answered with, so a name that also points at a blocked address never receives the payload.
 */
interface WebhookEgressPolicy {
  /**
   * The target URL is passed so a policy can match the exact origin (scheme, host, and port) rather than the
   * hostname alone, which would let any scheme or port reach a host that was allowlisted for another one.
   */
  allowsAddress(url: URL, address: string): boolean;
}
interface WebhookTransportRequest {
  url: URL;
  method: string;
  headers: Record<string, string>;
  body?: string;
  /** The validated address this attempt connects to, even when the hostname resolves elsewhere later. */
  address: WebhookResolvedAddress;
  signal: AbortSignal;
}
interface WebhookTransportResponse {
  status: number;
  ok: boolean;
  /** Present when the receiver answered with a redirect the dispatcher may still follow. */
  location?: string;
}
/** Sends one delivery attempt to the pinned address of a validated subscription. */
type WebhookTransport = (request: WebhookTransportRequest) => Promise<WebhookTransportResponse>;
interface WebhookDispatcherOptions {
  signal?: AbortSignal;
  neutral?: boolean;
  /** Replaces DNS resolution for tests and for runtimes that supply their own resolver. */
  resolver?: WebhookAddressResolver;
  /** Replaces the HTTP client for tests and for runtimes that supply their own transport. */
  transport?: WebhookTransport;
}
interface WebhookDelivery {
  id: number;
  hook_id: number;
  event: string;
  action?: string;
  payload: unknown;
  status_code: number | null;
  delivered_at: string;
  duration: number | null;
  success: boolean;
  redelivery_of?: number;
  redelivery_count?: number;
  /** The policy the attempt used, recorded when redirects were not followed, so a redelivery keeps refusing them. */
  redirect?: WebhookRedirectPolicy;
}
interface WebhookHeaderContext {
  event: string;
  action?: string;
  body: string;
  subscription: Readonly<WebhookSubscription>;
  deliveryId: number;
}
type WebhookHeaderFactory = (context: WebhookHeaderContext) => Record<string, string>;
/**
 * `redirect` decides how the delivery request treats a redirect. The default follows it, which suits receivers
 * that move their own endpoint. A receiver that must never be bounced to an unvalidated destination (for example
 * Slack app event subscriptions) passes `manual`, so the redirect is recorded as the delivery result instead.
 * The policy is kept on the subscription and the delivery, so a redelivery refuses redirects just as the first
 * attempt did.
 */
type WebhookRedirectPolicy = "follow" | "manual";
interface WebhookDispatchOptions {
  redirect?: WebhookRedirectPolicy;
}
/** One pinned callback delivery that does not need a registered subscription. */
interface WebhookPinnedRequestOptions {
  url: URL;
  method?: string;
  headers: Record<string, string>;
  body?: string;
  policy: WebhookEgressPolicy;
  redirect?: WebhookRedirectPolicy;
  timeoutMs?: number;
}
declare class WebhookDispatcher {
  private readonly options;
  constructor(options?: WebhookDispatcherOptions);
  private subscriptions;
  private deliveries;
  private subscriptionIdCounter;
  private deliveryIdCounter;
  private headerFactory;
  setHeaderFactory(factory: WebhookHeaderFactory): void;
  register(sub: Omit<WebhookSubscription, "id"> & {
    id?: number;
  }): WebhookSubscription;
  unregister(id: number): boolean;
  getSubscription(id: number): WebhookSubscription | undefined;
  getSubscriptions(owner?: string, repo?: string): WebhookSubscription[];
  updateSubscription(id: number, data: Partial<Pick<WebhookSubscription, "url" | "events" | "active" | "secret" | "egress">>): WebhookSubscription | undefined;
  dispatch(event: string, action: string | undefined, payload: unknown, owner: string, repo?: string, options?: WebhookDispatchOptions): Promise<void>;
  redeliver(deliveryId: number, options?: {
    headers?: Record<string, string>;
  }): Promise<WebhookDelivery | undefined>;
  private deliver;
  private deliverySignal;
  private resolveAddresses;
  /**
   * Reports the first resolved address the policy refuses, so a caller can turn away a request URL before it is
   * stored. An unresolvable or abandoned name is left to the delivery attempt, which refuses to connect without
   * an address.
   */
  findBlockedAddress(url: URL, policy: WebhookEgressPolicy, signal?: AbortSignal): Promise<string | undefined>;
  /**
   * Delivers one request to an address the policy approves without registering a subscription. The hostname is
   * resolved per attempt, every resolved address is checked, and the connection is pinned to an accepted address.
   */
  sendPinned(options: WebhookPinnedRequestOptions): Promise<WebhookTransportResponse>;
  private deliverFetched;
  /**
   * Every attempt resolves the hostname again and checks every resolved address before the connection opens, then
   * connects to one of those accepted addresses, trying the next one when a connection fails. Redirects are
   * followed here rather than inside the transport, so a followed hop is validated the same way, and a redelivery
   * repeats the whole check.
   */
  private deliverPinned;
  getDeliveries(hookId?: number): WebhookDelivery[];
  clear(): void;
}
interface PersistenceAdapter {
  load(): Promise<string | null>;
  save(data: string): Promise<void>;
  initialize?(data: string): Promise<string>;
}
export declare function filePersistence(path: string): PersistenceAdapter;
interface InspectorOptions {
  maxRequests?: number;
  maxBodyBytes?: number;
  redact?: string[];
}
interface EmulatorContext<State extends object> {
  app: Hono;
  state: State;
  baseUrl: string;
  signal: AbortSignal;
  webhooks: WebhookDispatcher;
  onDispose(callback: () => void | Promise<void>): void;
}
interface EmulatorDefinition<State extends object = any> {
  readonly kind: "emulate.http";
  readonly apiVersion: 1;
  readonly name: string;
  readonly stateVersion?: number;
  readonly state: () => State;
  readonly setup: (context: EmulatorContext<State>) => void;
  readonly validateSeed?: (value: unknown) => State;
  readonly cors?: false | CorsOptions;
}
export declare function defineEmulator<State extends object>(definition: {
  name: string;
  stateVersion?: number;
  state: () => State;
  setup: (context: EmulatorContext<NoInfer<State>>) => void;
  validateSeed?: (value: unknown) => NoInfer<State>;
  cors?: false | CorsOptions;
}): EmulatorDefinition<State>;
interface EmulatorSnapshot<State extends object = any> {
  formatVersion: 1;
  definition: string;
  stateVersion: number;
  state: State;
}
interface CustomRuntimeOptions<State extends object = any> {
  seed?: State;
  baseUrl?: string;
  inspector?: boolean | InspectorOptions;
  persistence?: PersistenceAdapter;
  resetPersistence?: boolean;
  shutdownTimeout?: number;
}
interface CustomRuntime<State extends object = any> {
  readonly baseUrl: string;
  readonly inspectorUrl?: string;
  fetch(request: Request): Promise<Response>;
  request(path: string, init?: RequestInit): Promise<Response>;
  snapshot(): EmulatorSnapshot<State>;
  reset(): Promise<void>;
  restore(snapshot: EmulatorSnapshot<State>): Promise<void>;
  close(): Promise<void>;
}
interface ServiceConfig<Definition extends EmulatorDefinition | string = EmulatorDefinition | string> {
  emulator: Definition;
  seed?: Definition extends EmulatorDefinition<infer State> ? State : Record<string, unknown>;
  port?: number;
  baseUrl?: string;
  inspector?: boolean | InspectorOptions;
  persistence?: PersistenceAdapter | string;
}
interface EmulateConfig {
  services: Record<string, ServiceConfig>;
  watch?: string[];
  tokens?: Record<string, {
    login: string;
    scopes?: string[];
  }>;
  /** App environment variables; values may use templates such as "{github.url}" or "{slack.signing_secret}". */
  env?: Record<string, string>;
  /** Shell command `emulate run` executes after the emulators start and before the app, with the same env. */
  prepare?: string;
  /** Shell command `emulate run` executes after the app exits, even when it fails. */
  cleanup?: string;
}
export declare function defineConfig<Definitions extends Record<string, EmulatorDefinition | string>>(config: {
  services: { [Name in keyof Definitions]: ServiceConfig<Definitions[Name]>; };
  watch?: string[];
  tokens?: EmulateConfig["tokens"];
  env?: EmulateConfig["env"];
  prepare?: string;
  cleanup?: string;
}): typeof config;
declare const SERVICE_NAME_LIST: readonly ["vercel", "github", "google", "slack", "apple", "microsoft", "okta", "aws", "resend", "stripe", "mongoatlas", "clerk", "linear", "twilio", "ai", "expo", "webauthn", "shopify", "telegram", "workos"];
type ServiceName = (typeof SERVICE_NAME_LIST)[number];
export interface SeedConfig {
  tokens?: Record<string, {
    login: string;
    scopes?: string[];
  }>;
  [service: string]: unknown;
}
export interface EmulatorOptions {
  service: ServiceName;
  port?: number;
  /** Listening address. Defaults to IPv4 loopback (127.0.0.1). */
  hostname?: string;
  seed?: SeedConfig;
  baseUrl?: string;
}
export interface GeneratedSecret {
  readonly service: ServiceName;
  readonly kind: string;
  readonly id: string;
  readonly label: string;
  readonly value: string;
}
export interface Emulator {
  url: string;
  readonly generatedSecrets: readonly GeneratedSecret[];
  reset(): void;
  close(): Promise<void>;
}
export interface CustomEmulatorOptions<State extends object> extends CustomRuntimeOptions<NoInfer<State>> {
  service: EmulatorDefinition<State>;
  port?: number;
  /** Listening address. Defaults to IPv4 loopback (127.0.0.1). */
  hostname?: string;
  listen?: boolean;
}
export type CustomEmulator<State extends object> = CustomRuntime<State> & {
  readonly generatedSecrets: readonly GeneratedSecret[];
};
export declare function createEmulator(options: EmulatorOptions): Promise<Emulator>;
export declare function createEmulator<State extends object>(options: CustomEmulatorOptions<State> & {
  listen: false;
}): Promise<CustomEmulator<State>>;
export declare function createEmulator<State extends object>(options: CustomEmulatorOptions<State> & {
  listen?: true;
}): Promise<CustomEmulator<State> & {
  url: string;
}>;
export declare function waitForListening(server: Server): Promise<void>;
export declare function closeHttpServer(server: Server): Promise<void>;
export type { EmulateConfig, EmulatorContext, EmulatorDefinition, EmulatorSnapshot, InspectorOptions, PersistenceAdapter, ServiceConfig, ServiceName };
//# sourceMappingURL=api.d.ts.map