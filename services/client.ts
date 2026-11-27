import contract from './openapi.json';
import type * as T from './types';

export type Connection = { baseUrl: string; siteId: string; userId: string };
export const initialConnection: Connection = {
  baseUrl: process.env.EXPO_PUBLIC_API_BASE_URL || 'http://localhost:3000',
  siteId: process.env.EXPO_PUBLIC_SITE_ID || '01234',
  userId: process.env.EXPO_PUBLIC_USER_ID || '',
};
export class ApiError extends Error {
  constructor(message: string, public status = 0, public details?: unknown) { super(message); }
}
export function validateConnection(config: Connection) {
  const url = new URL(config.baseUrl);
  if (!['http:', 'https:'].includes(url.protocol) || url.username || url.password || url.search || url.hash || !['', '/'].includes(url.pathname)) {
    throw new Error('Enter an HTTP(S) server origin, without a path, query, or credentials.');
  }
  if (!/^\d{5}$/.test(config.siteId)) throw new Error('Store code must contain exactly five digits, including leading zeros.');
}
// Validate successful responses against the exported contract; never fall back to samples.
type Schema = { $ref?: string; anyOf?: Schema[]; enum?: unknown[]; const?: unknown; type?: string; properties?: Record<string, Schema>; required?: string[]; items?: Schema };
export function matchesSchema(value: unknown, schema: Schema): boolean {
  if (schema.$ref) return matchesSchema(value, (contract.components.schemas as Record<string, Schema>)[schema.$ref.split('/').pop()!]);
  if (schema.anyOf) return schema.anyOf.some(s => matchesSchema(value, s));
  if (schema.enum && !schema.enum.includes(value)) return false;
  if ('const' in schema && value !== schema.const) return false;
  if (schema.type === 'null') return value === null;
  if (schema.type === 'array') return Array.isArray(value) && value.every(v => matchesSchema(v, schema.items || {}));
  if (schema.type === 'object') {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
    const obj = value as Record<string, unknown>;
    return (schema.required || []).every(k => k in obj) && Object.entries(schema.properties || {}).every(([k, s]) => !(k in obj) || matchesSchema(obj[k], s));
  }
  if (schema.type === 'integer') return Number.isInteger(value);
  if (schema.type === 'number') return typeof value === 'number' && Number.isFinite(value);
  return !schema.type || typeof value === schema.type;
}
export function createApi(config: Connection, transport: typeof fetch = fetch, timeoutMs = 20000) {
  async function request<R>(method: 'get' | 'post' | 'patch', route: string, params: Record<string, string> = {}, body?: unknown, query = ''): Promise<R> {
    const op = (contract.paths as Record<string, any>)[route]?.[method];
    if (!op) throw new ApiError('Route is not defined in the deployed contract.');
    const headers: Record<string, string> = { Accept: 'application/json', 'X-Client-App': 'ric-mobile' };
    const needsSite = op.parameters?.some((p: any) => p.in === 'header' && p.name === 'X-Site-Id');
    if (needsSite) { validateConnection(config); headers['X-Site-Id'] = config.siteId; }
    if (config.userId.trim()) headers['X-User'] = config.userId.trim();
    if (body !== undefined) headers['Content-Type'] = 'application/json';
    const path = route.replace(/\{([^}]+)\}/g, (_, key) => {
      if (!params[key]) throw new ApiError(`Missing route parameter: ${key}`);
      return encodeURIComponent(params[key]);
    });
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await transport(config.baseUrl.replace(/\/$/, '') + path + query, {
        method: method.toUpperCase(), headers, signal: controller.signal,
        ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
      });
      const raw = await response.text();
      let data: unknown;
      try { data = raw ? JSON.parse(raw) : null; } catch { throw new ApiError(`Server returned non-JSON content (HTTP ${response.status}). Check the API server or reverse proxy.`, response.status); }
      if (!response.ok) {
        const hint = response.status === 404 && route === '/api/v1/stores'
          ? ' The backend does not have the stores-list route loaded yet. Restart the API service and retry.'
          : response.status === 404 ? ' The store or record was not found.'
          : response.status === 422 ? ' Check the store code and request fields.'
          : response.status === 409 ? ' The record changed or this action cannot be performed now.'
          : response.status === 503 ? ' The service or database is unavailable.' : '';
        throw new ApiError(`API request failed (HTTP ${response.status}).${hint}`, response.status, data);
      }
      // Replay 200 is documented without a schema; backend uses ActionReplyResult for both 200 and 201.
      const schema = op.responses[String(response.status)]?.content?.['application/json']?.schema
        || (route === '/api/v1/actions/{action_id}/responses' && response.status === 200
          ? op.responses['201']?.content?.['application/json']?.schema : undefined);
      if (!schema || !matchesSchema(data, schema)) throw new ApiError('API response does not match the deployed contract.', response.status);
      return data as R;
    } catch (error) {
      if (error instanceof ApiError) throw error;
      if (error instanceof Error && error.name === 'AbortError') throw new ApiError('API request timed out. Check your connection and retry.');
      throw new ApiError(error instanceof Error ? error.message : 'Network request failed.');
    } finally { clearTimeout(timer); }
  }
  return {
    health: () => request<T.HealthResponse>('get', '/health'),
    readiness: () => request<T.ReadyResponse>('get', '/health/ready'),
    stores: () => request<T.StoreListItem[]>('get', '/api/v1/stores'),
    selectStore: (siteCode: string) => {
      if (!/^\d{5}$/.test(siteCode)) throw new Error('Store code must contain exactly five digits, including leading zeros.');
      config.siteId = siteCode;
    },
    store: () => request<T.StoreResponse>('get', '/api/v1/store'),
    network: () => request<T.NetworkResponse>('get', '/api/v1/network'),
    devices: () => request<T.DeviceTile[]>('get', '/api/v1/devices'),
    deviceList: (device_type: string) => request<T.DeviceItem[]>('get', '/api/v1/devices/{device_type}', { device_type }),
    incidents: () => request<T.IncidentItem[]>('get', '/api/v1/incidents'),
    incident: (number: string) => request<T.IncidentDetail>('get', '/api/v1/incidents/{number}', { number }),
    appointments: () => request<T.AppointmentItem[]>('get', '/api/v1/appointments'),
    alerts: () => request<T.AlertItem[]>('get', '/api/v1/alerts'),
    actions: () => request<T.ActionItem[]>('get', '/api/v1/actions'),
    respond: (action_id: string, body: T.ActionReplyRequest) => request<T.ActionReplyResult>('post', '/api/v1/actions/{action_id}/responses', { action_id }, body),
    updateResponse: (action_id: string, body: T.ActionReplyUpdateRequest) => request<T.ActionReplyResult>('patch', '/api/v1/actions/{action_id}/responses', { action_id }, body),
    notifications: (limit = 200) => request<T.NotificationItem[]>('get', '/api/v1/notifications', {}, undefined, `?limit=${Math.min(200, Math.max(1, limit))}`),
    unread: () => request<T.UnreadCount>('get', '/api/v1/notifications/unread-count'),
    readAll: () => request<T.ReadAllResult>('post', '/api/v1/notifications/read-all'),
    read: (notification_id: string) => request<T.ReadResult>('post', '/api/v1/notifications/{notification_id}/read', { notification_id }),
    publish: (body: T.PublishRequest) => request<T.PortalNotification>('post', '/api/v1/portal/notifications', {}, body),
    withdraw: (notification_id: string) => request<T.PortalNotification>('post', '/api/v1/portal/notifications/{notification_id}/withdraw', { notification_id }),
    delivery: (notification_id: string) => request<T.DeliveryReport>('get', '/api/v1/portal/notifications/{notification_id}/delivery', { notification_id }),
  };
}
export type RicApi = ReturnType<typeof createApi>;

export async function loadStoreOptions(client: Pick<RicApi, 'stores' | 'store'>): Promise<{
  stores: T.StoreListItem[];
  hasStoreDirectory: boolean;
}> {
  try {
    return { stores: await client.stores(), hasStoreDirectory: true };
  } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 404) throw error;
    const current = await client.store();
    return {
      stores: [{
        siteCode: current.siteCode,
        name: current.name,
        city: current.city,
        region: current.region,
      }],
      hasStoreDirectory: false,
    };
  }
}
