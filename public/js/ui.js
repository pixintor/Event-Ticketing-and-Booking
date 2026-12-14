// Keotera Event Manager — shared UI helpers, chrome and formatting.
import { getSession, clearSession } from './api.js';

/* ------------------------------ formatting ------------------------------ */

const NGN = new Intl.NumberFormat('en-NG', {
  style: 'currency',
  currency: 'NGN',
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

/** The backend stores money as integer minor units (kobo). 500000 -> ₦5,000 */
export function money(minorUnits) {
  if (minorUnits === null || minorUnits === undefined) return '—';
  const value = Number(minorUnits);
  if (!Number.isFinite(value)) return '—';
  return NGN.format(value / 100);
}

const DATE_TIME = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
  hour: '2-digit', minute: '2-digit', timeZone: 'Africa/Lagos',
});
const DATE_ONLY = new Intl.DateTimeFormat('en-GB', {
  weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'Africa/Lagos',
});
const SHORT_DATE = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit', month: 'short', timeZone: 'Africa/Lagos',
});

export function when(value, { dateOnly = false } = {}) {
  if (!value) return '—';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return (dateOnly ? DATE_ONLY : DATE_TIME).format(date);
}
export function shortDate(value) {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '—' : SHORT_DATE.format(date);
}
export function relativeDays(value) {
  if (!value) return '';
  const diff = Date.parse(value) - Date.now();
  const days = Math.round(diff / 86400000);
  if (Number.isNaN(days)) return '';
  if (days === 0) return 'Today';
  if (days === 1) return 'Tomorrow';
  if (days > 1) return `In ${days} days`;
  if (days === -1) return 'Yesterday';
  return `${Math.abs(days)} days ago`;
}
export function toDateTimeLocal(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
export const STATUS_LABEL = {
  pending: 'Pending payment',
  paid: 'Paid',
  cancelled: 'Cancelled',
  refunded: 'Refunded',
  checked_in: 'Checked in',
  draft: 'Draft',
  published: 'Published',
  active: 'Active',
  offered: 'Offer open',
  expired: 'Expired',
  accepted: 'Accepted',
  waiting: 'Waiting',
};

export function statusBadge(status) {
  const label = STATUS_LABEL[status] || status || '—';
  return `<span class="k-badge k-badge--${escapeAttr(status || '')}">${escapeHtml(label)}</span>`;
}
export function roleBadge(role) {
  const map = { attendee: 'gold', organizer: 'published', staff: 'refunded', admin: 'danger' };
  const label = { attendee: 'Attendee', organizer: 'Organizer', staff: 'Staff', admin: 'Administrator' }[role] || role;
  return `<span class="k-badge k-badge--${map[role] || ''}">${escapeHtml(label)}</span>`;
}
export function initials(name) {
  return String(name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || '').join('') || '?';
}
export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
export const escapeAttr = escapeHtml;

/* ------------------------------ cover art ------------------------------ */

const PALETTES = [
  ['#1a4fd6', '#071527'], ['#0e3b7a', '#08203c'], ['#2445a8', '#0a1730'],
  ['#0b3f6b', '#061a2c'], ['#3b2b85', '#0d1030'], ['#0f5f74', '#062430'],
  ['#7a3b12', '#2a1406'], ['#1d4d3f', '#08211b'],
];
export function coverStyle(seed) {
  let hash = 0;
  const text = String(seed || 'keotera');
  for (let i = 0; i < text.length; i += 1) hash = (hash * 31 + text.charCodeAt(i)) % 100000;
  const [a, b] = PALETTES[hash % PALETTES.length];
  return `--cover: radial-gradient(120% 120% at 78% 8%, ${a} 0%, ${a} 38%, ${b} 100%)`;
}

/* ------------------------------ toasts ------------------------------ */

let toastHost;
export function toast(message, kind = 'info') {
  if (!toastHost) {
    toastHost = document.createElement('div');
    toastHost.className = 'k-toasts';
    toastHost.setAttribute('role', 'status');
    document.body.appendChild(toastHost);
  }
  const node = document.createElement('div');
  node.className = `k-toast k-toast--${kind}`;
  node.textContent = message;
  toastHost.appendChild(node);
  setTimeout(() => node.remove(), 5200);
}

/* ------------------------------ buttons ------------------------------ */

export function busy(button, on, label) {
  if (!button) return;
  if (on) {
    button.dataset.label = button.textContent;
    button.disabled = true;
    button.classList.add('is-loading');
    button.innerHTML = `<span class="k-spinner"></span><span>${escapeHtml(label || 'Working…')}</span>`;
  } else {
    button.disabled = false;
    button.classList.remove('is-loading');
    if (button.dataset.label) button.textContent = button.dataset.label;
  }
}

/* ------------------------------ navigation ------------------------------ */

const PUBLIC_LINKS = [
  { href: '/', label: 'Home' },
  { href: '/explore', label: 'Explore events' },
  { href: '/docs', label: 'API docs' },
];

const ROLE_HOME = {
  attendee: '/my-bookings',
  organizer: '/organizer',
  staff: '/staff',
  admin: '/admin',
};

export function roleHome(role) {
  return ROLE_HOME[role] || '/my-bookings';
}

function brandMarkup(compact = false) {
  return `<a class="k-brand" href="/" aria-label="Keotera Event Manager home">
    <span class="k-brand__mark" aria-hidden="true"></span>
    <span class="k-brand__text">
      <span class="k-brand__name">Keotera${compact ? '' : ' Event Manager'}</span>
      <span class="k-brand__tag">Every Event. Seamlessly Managed.</span>
    </span>
  </a>`;
}

export function mountChrome({ active = '', footer = true } = {}) {
  const header = document.querySelector('[data-site-header]');
  const session = getSession();
  if (header) {
    const links = PUBLIC_LINKS.map(
      (link) => `<a class="k-nav__link${active === link.href ? ' is-active' : ''}" href="${link.href}">${link.label}</a>`,
    ).join('');
    const sessionArea = session
      ? `<div class="k-nav__user">
           <button class="k-nav__userbtn" type="button" data-menu-toggle aria-expanded="false">
             <span class="k-nav__avatar">${escapeHtml(initials(session.user.name))}</span>
             <span>${escapeHtml(session.user.name.split(' ')[0])}</span>
             <span aria-hidden="true">▾</span>
           </button>
           <div class="k-menu" data-menu>
             <div class="k-menu__head">${escapeHtml(session.user.email)}</div>
             <a href="${roleHome(session.user.role)}">My ${dashboardLabel(session.user.role)}</a>
             <button type="button" data-logout>Sign out</button>
           </div>
         </div>`
      : `<a class="k-btn k-btn--ghost k-btn--sm" href="/login">Sign in</a>
         <a class="k-btn k-btn--gold k-btn--sm" href="/register">Create account</a>`;
    header.className = 'k-nav';
    header.innerHTML = `<div class="k-container k-nav__inner">
      ${brandMarkup()}
      <nav class="k-nav__links" data-nav-links aria-label="Primary">${links}</nav>
      <div class="k-nav__right">${sessionArea}</div>
      <button class="k-nav__toggle" type="button" data-nav-toggle aria-expanded="false" aria-controls="primary-nav">☰</button>
    </div>`;
    wireNav(header);
  }
  if (footer) mountFooter();
}

function dashboardLabel(role) {
  return { attendee: 'account', organizer: 'organizer', staff: 'staff', admin: 'admin' }[role] || 'account';
}

function wireNav(header) {
  const links = header.querySelector('[data-nav-links]');
  const toggle = header.querySelector('[data-nav-toggle]');
  toggle?.addEventListener('click', () => {
    const open = links.classList.toggle('is-open');
    toggle.setAttribute('aria-expanded', String(open));
  });
  const menuToggle = header.querySelector('[data-menu-toggle]');
  const menu = header.querySelector('[data-menu]');
  menuToggle?.addEventListener('click', (event) => {
    event.stopPropagation();
    const open = menu.classList.toggle('is-open');
    menuToggle.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', () => menu?.classList.remove('is-open'));
  header.querySelector('[data-logout]')?.addEventListener('click', () => {
    clearSession();
    window.location.href = '/';
  });
}

export function mountFooter() {
  const footer = document.querySelector('[data-site-footer]');
  if (!footer) return;
  footer.className = 'k-footer';
  footer.innerHTML = `<div class="k-container">
    <div class="k-footer__grid">
      <div>
        ${brandMarkup()}
        <p class="k-muted" style="margin-top:1rem;max-width:34ch;color:#93a6bf">Nigeria's home for discovering events and managing every ticket, guest and check-in with confidence.</p>
      </div>
      <div><h4>Discover</h4><a href="/explore">All events</a><a href="/explore?sort=price">From ₦0</a><a href="/explore?city=Lagos">In Lagos</a></div>
      <div><h4>Organisers</h4><a href="/organizer">Organiser dashboard</a><a href="/register">Create an account</a><a href="/login">Sign in</a></div>
      <div><h4>Platform</h4><a href="/docs">API documentation</a><a href="/staff">Staff check-in</a><a href="/admin">Administration</a></div>
    </div>
    <div class="k-footer__bottom">
      <span>© ${new Date().getFullYear()} Keotera Event Manager · Keotera Events</span>
      <span>Every Event. Seamlessly Managed.</span>
    </div>
  </div>`;
}

/* ------------------------------ dashboard shell ------------------------------ */

const DASH_LINKS = {
  attendee: [
    { href: '/my-bookings', label: 'Overview', icon: '◫' },
    { href: '/my-bookings#bookings', label: 'My bookings', icon: '▤' },
    { href: '/offers', label: 'Waitlist & offers', icon: '◈' },
    { href: '/explore', label: 'Discover events', icon: '◎' },
  ],
  organizer: [
    { href: '/organizer', label: 'Overview', icon: '◫' },
    { href: '/organizer#events', label: 'My events', icon: '▤' },
    { href: '/organizer#create', label: 'Create event', icon: '＋' },
    { href: '/organizer#bookings', label: 'Bookings', icon: '◈' },
    { href: '/organizer#staff', label: 'Staff & access', icon: '⛁' },
  ],
  admin: [
    { href: '/admin', label: 'Platform bookings', icon: '▤' },
    { href: '/explore', label: 'Published events', icon: '◎' },
  ],
  staff: [
    { href: '/staff', label: 'Check-in console', icon: '◉' },
    { href: '/staff#manual', label: 'Manual entry', icon: '⌨' },
  ],
};

/**
 * Renders the sidebar + topbar for an authenticated dashboard.
 * Redirects to /login when the session is missing or the role is not allowed.
 */
export function requireSession(allowedRoles = []) {
  const session = getSession();
  if (!session) {
    const next = encodeURIComponent(window.location.pathname + window.location.search);
    window.location.replace(`/login?next=${next}`);
    return null;
  }
  if (allowedRoles.length && !allowedRoles.includes(session.user.role)) {
    document.body.innerHTML = `<div class="k-container" style="padding:80px 22px">
      <h1>Not available for your account</h1>
      <p class="k-lede">Your account is signed in as ${escapeHtml(session.user.role)}. This area is for ${escapeHtml(allowedRoles.join(' or '))} accounts.</p>
      <p><a class="k-btn" href="${roleHome(session.user.role)}">Go to my dashboard</a></p>
    </div>`;
    return null;
  }
  return session;
}

export function mountDashboard({ role, title, subtitle, active, actions = '' }) {
  const session = getSession();
  const links = (DASH_LINKS[role] || [])
    .map((l) => {
      const isActive = active === l.href || active === l.href.split('#')[0] && l.href === active;
      return `<a class="k-side__link${isActive ? ' is-active' : ''}" href="${l.href}"><span class="k-dot"></span>${l.icon} <span>${l.label}</span></a>`;
    })
    .join('');
  const shell = document.querySelector('[data-dash]');
  if (!shell) return;
  shell.className = 'k-app';
  shell.innerHTML = `
    <aside class="k-side" data-side>
      <div class="k-side__brand">${brandMarkup(true)}</div>
      <nav class="k-side__nav" aria-label="Dashboard">
        <div class="k-side__label">${escapeHtml(role)} workspace</div>
        ${links}
      </nav>
      <div class="k-side__foot">
        <div style="color:#fff;font-weight:600">${escapeHtml(session?.user?.name || '')}</div>
        <div>${escapeHtml(session?.user?.email || '')}</div>
      </div>
    </aside>
    <div class="k-main">
      <header class="k-topbar">
        <button class="k-btn k-btn--outline k-btn--sm k-side-toggle" type="button" data-side-toggle aria-label="Toggle menu">☰</button>
        <div>
          <h1>${escapeHtml(title)}</h1>
          <div class="k-topbar__sub">${escapeHtml(subtitle || '')}</div>
        </div>
        <div class="k-topbar__right">
          ${actions}
          <a class="k-btn k-btn--outline k-btn--sm" href="/explore">Explore events</a>
          <button class="k-btn k-btn--outline k-btn--sm" type="button" data-logout>Sign out</button>
        </div>
      </header>
      <div class="k-content" data-dash-content></div>
    </div>`;
  shell.querySelector('[data-side-toggle]')?.addEventListener('click', () => {
    shell.querySelector('[data-side]')?.classList.toggle('is-open');
  });
  shell.querySelector('[data-logout]')?.addEventListener('click', () => {
    clearSession();
    window.location.href = '/';
  });
}

export function content() {
  return document.querySelector('[data-dash-content]');
}

/* ------------------------------ misc helpers ------------------------------ */

export function params() {
  return new URLSearchParams(window.location.search);
}

export function qtyControl(max = 10) {
  return `<div class="k-qty" data-qty>
    <button type="button" data-step="-1" aria-label="Decrease quantity">−</button>
    <input type="number" min="1" max="${max}" value="1" inputmode="numeric" aria-label="Ticket quantity">
    <button type="button" data-step="1" aria-label="Increase quantity">+</button>
  </div>`;
}

export function wireQty(root, onChange) {
  const wrap = root.querySelector('[data-qty]');
  if (!wrap) return () => 1;
  const input = wrap.querySelector('input');
  const clamp = () => {
    const max = Number(input.max || 10);
    let value = Math.floor(Number(input.value) || 1);
    value = Math.min(Math.max(value, 1), max);
    input.value = String(value);
    onChange?.(value);
    return value;
  };
  wrap.querySelectorAll('button').forEach((button) => {
    button.addEventListener('click', () => {
      input.value = String((Number(input.value) || 1) + Number(button.dataset.step));
      clamp();
    });
  });
  input.addEventListener('change', clamp);
  return () => clamp();
}

export function skeletonCards(count = 3) {
  return Array.from({ length: count }, () => `
    <div class="k-card">
      <div class="k-skel" style="aspect-ratio:16/9.4;border-radius:0"></div>
      <div style="padding:1rem;display:grid;gap:.55rem">
        <div class="k-skel" style="height:14px;width:70%"></div>
        <div class="k-skel" style="height:12px;width:45%"></div>
        <div class="k-skel" style="height:12px;width:30%"></div>
      </div>
    </div>`).join('');
}

export function emptyState(title, message, action = '') {
  return `<div class="k-empty"><strong>${escapeHtml(title)}</strong><p>${escapeHtml(message)}</p>${action}</div>`;
}

export function alertBox(message, kind = 'error') {
  return `<div class="k-alert k-alert--${kind}" role="${kind === 'error' ? 'alert' : 'status'}">${escapeHtml(message)}</div>`;
}

/* ------------------------------ event cards ------------------------------ */

export function priceLabel(event) {
  if (event.minPriceCents === null || event.minPriceCents === undefined) return 'Tickets soon';
  return event.minPriceCents === 0 ? 'Free entry' : `From ${money(event.minPriceCents)}`;
}

export function seatsLabel(seats) {
  if (seats === null || seats === undefined) return '';
  if (seats <= 0) return `<span class="k-seats is-out">Sold out</span>`;
  return `<span class="k-seats${seats <= 12 ? ' is-low' : ''}">${seats} seat${seats === 1 ? '' : 's'} left</span>`;
}

/** The event card used on the homepage, the explore grid and dashboards. */
export function eventCard(event) {
  const href = `/event?id=${encodeURIComponent(event.id)}`;
  return `<article class="k-event-card">
    <a class="k-cover" href="${href}" style="${coverStyle(event.id)}" aria-label="${escapeAttr(event.title)}">
      <div class="k-cover__top">
        <span class="k-cover__date">${escapeHtml(shortDate(event.startsAt))} · ${escapeHtml(relativeDays(event.startsAt))}</span>
        <span class="k-cover__city">${escapeHtml(event.city || '')}</span>
      </div>
      <div class="k-cover__bottom"><span class="k-cover__title">${escapeHtml(event.title)}</span></div>
    </a>
    <div class="k-event-card__body">
      <div class="k-event-card__meta">${escapeHtml(event.venue || 'Venue to be announced')}</div>
      <div class="k-event-card__meta">${escapeHtml(when(event.startsAt))}</div>
      <div class="k-event-card__foot">
        <span class="k-price">${escapeHtml(priceLabel(event))}</span>
        ${seatsLabel(event.seatsLeft)}
      </div>
      <a class="k-btn k-btn--soft k-btn--sm k-btn--block" href="${href}">View details &amp; book</a>
    </div>
  </article>`;
}

/** Renders an API error in a container, keeping the backend's own message. */
export function showError(container, error, fallback = 'Something went wrong.') {
  if (!container) return;
  const message = error?.message || fallback;
  container.innerHTML = `<div class="k-alert k-alert--error" role="alert">${escapeHtml(message)}</div>`;
}
