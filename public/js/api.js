// Keotera Event Manager — one reusable API client.
// The backend is authoritative: this module only transports requests and
// surfaces the error codes/messages the server returns. No business rules here.

const CONFIG = (typeof window !== 'undefined' && window.KEOTERA_CONFIG) || {};

/** Configurable API base URL. Defaults to the same-origin /api prefix. */
export const API_BASE_URL = String(CONFIG.apiBaseUrl || '/api').replace(/\/+$/, '');

const SESSION_KEY = 'keotera.session.v1';

export class ApiError extends Error {
  constructor(message, { status = 0, code = 'UNKNOWN', details } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
  get isAuthError() {
    return this.status === 401 || this.code === 'UNAUTHENTICATED';
  }
  get isForbidden() {
    return this.status === 403 || this.code === 'FORBIDDEN';
  }
}

/* ------------------------------- session ------------------------------- */

export function getSession() {
  try {
    const raw = window.localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.accessToken || !parsed?.user?.id) return null;
    if (parsed.expiresAt && Date.parse(parsed.expiresAt) <= Date.now()) {
      window.localStorage.removeItem(SESSION_KEY);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function setSession({ accessToken, user }) {
  const claims = decodeJwtPayload(accessToken);
  const session = {
    accessToken,
    user,
    expiresAt: claims?.exp ? new Date(claims.exp * 1000).toISOString() : null,
  };
  window.localStorage.setItem(SESSION_KEY, JSON.stringify(session));
  window.dispatchEvent(new CustomEvent('keotera:session', { detail: session }));
  return session;
}

export function clearSession() {
  window.localStorage.removeItem(SESSION_KEY);
  window.dispatchEvent(new CustomEvent('keotera:session', { detail: null }));
}

export function getToken() {
  return getSession()?.accessToken ?? null;
}

function decodeJwtPayload(token) {
  try {
    const part = String(token).split('.')[1];
    if (!part) return null;
    const json = atob(part.replace(/-/g, '+').replace(/_/g, '/'));
    return JSON.parse(decodeURIComponent(escape(json)));
  } catch {
    return null;
  }
}

/* ------------------------------- transport ------------------------------- */

function buildUrl(path, query) {
  const url = `${API_BASE_URL}${path}`;
  if (!query) return url;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue;
    params.set(key, String(value));
  }
  const search = params.toString();
  return search ? `${url}?${search}` : url;
}

/**
 * Perform an API call. Throws ApiError carrying the backend's own code and
 * message so pages can display exactly what the server said.
 */
export async function request(path, { method = 'GET', body, query, auth = true, signal } = {}) {
  const headers = { accept: 'application/json' };
  const token = getToken();
  if (auth && token) headers.authorization = `Bearer ${token}`;
  if (body !== undefined) headers['content-type'] = 'application/json';

  let response;
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    });
  } catch (error) {
    if (error?.name === 'AbortError') throw error;
    throw new ApiError('The server could not be reached. Check your connection and try again.', {
      code: 'NETWORK',
    });
  }

  const text = await response.text();
  let payload;
  if (text) {
    try {
      payload = JSON.parse(text);
    } catch {
      payload = undefined;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && auth) {
      clearSession();
      window.dispatchEvent(new CustomEvent('keotera:unauthenticated'));
    }
    const error = payload?.error;
    throw new ApiError(
      error?.message || `Request failed (HTTP ${response.status})`,
      { status: response.status, code: error?.code || `HTTP_${response.status}`, details: error?.details },
    );
  }
  return payload;
}

/* ------------------------------- endpoints ------------------------------- */

export const api = {
  // auth
  register: (input) => request('/auth/register', { method: 'POST', body: input, auth: false }),
  login: (input) => request('/auth/login', { method: 'POST', body: input, auth: false }),
  activateStaff: (input) => request('/auth/activate', { method: 'POST', body: input, auth: false }),

  // events
  listEvents: (query) => request('/events', { query, auth: false }),
  getEvent: (id) => request(`/events/${encodeURIComponent(id)}`),
  createEvent: (body) => request('/events', { method: 'POST', body }),
  addTier: (eventId, body) => request(`/events/${encodeURIComponent(eventId)}/tiers`, { method: 'POST', body }),
  publishEvent: (eventId) => request(`/events/${encodeURIComponent(eventId)}/publish`, { method: 'POST' }),
  unpublishEvent: (eventId) => request(`/events/${encodeURIComponent(eventId)}/unpublish`, { method: 'POST' }),

  // bookings (attendee)
  createBooking: (body) => request('/bookings', { method: 'POST', body }),
  listBookings: (query) => request('/bookings', { query }),
  getBooking: (reference) => request(`/bookings/${encodeURIComponent(reference)}`),
  payBooking: (reference, paymentToken) =>
    request(`/bookings/${encodeURIComponent(reference)}/pay`, { method: 'POST', body: { paymentToken } }),
  getTicket: (reference) => request(`/bookings/${encodeURIComponent(reference)}/ticket`),
  refundPreview: (reference) => request(`/bookings/${encodeURIComponent(reference)}/refund-preview`),
  cancelBooking: (reference) => request(`/bookings/${encodeURIComponent(reference)}/cancel`, { method: 'POST' }),

  // waitlist
  joinWaitlist: (body) => request('/waitlist', { method: 'POST', body }),
  listOffers: () => request('/waitlist/offers'),
  getOffer: (id) => request(`/waitlist/offers/${encodeURIComponent(id)}`),
  acceptOffer: (id) => request(`/waitlist/offers/${encodeURIComponent(id)}/accept`, { method: 'POST' }),

  // organizer
  organizerBookings: (query) => request('/organizer/bookings', { query }),
  organizerEventBookings: (eventId, query) =>
    request(`/organizer/events/${encodeURIComponent(eventId)}/bookings`, { query }),

  // staff management (organizer)
  createStaff: (body) => request('/staff', { method: 'POST', body }),
  renewInvitation: (staffId) => request(`/staff/${encodeURIComponent(staffId)}/invitation`, { method: 'POST' }),
  assignStaff: (staffId, eventId) =>
    request(`/staff/${encodeURIComponent(staffId)}/events/${encodeURIComponent(eventId)}`, { method: 'POST' }),

  // check-in (staff)
  checkIn: (body) => request('/checkin', { method: 'POST', body }),

  // admin
  adminBookings: (query) => request('/admin/bookings', { query }),
};
