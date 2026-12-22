/* =========================================================
   app.js - Shared layout (sidebar, topbar), navigation,
   role-based menus, and reusable UI helpers (modals, toasts,
   tables, confirmation). Loaded on every app page.
   ========================================================= */

/* ---------- Icons (inline SVG so no external assets needed) ---------- */
const ICONS = {
  dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="9" rx="1"/><rect x="14" y="3" width="7" height="5" rx="1"/><rect x="14" y="12" width="7" height="9" rx="1"/><rect x="3" y="16" width="7" height="5" rx="1"/></svg>',
  books: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
  students: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>',
  librarians: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>',
  borrowing: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 21h.01"/><path d="M16 5l4 4-4 4"/><path d="M20 9H9a4 4 0 0 0 0 8h1"/></svg>',
  returns: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12a9 9 0 1 0 9-9"/><path d="M3 4v8h8"/><path d="M9 16l5 5 5-5"/><path d="M14 21V12"/></svg>',
  overdue: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>',
  reports: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 20V10"/><path d="M12 20V4"/><path d="M6 20v-6"/></svg>',
  settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>',
  search: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>',
  logout: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/></svg>',
  menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 12h18M3 6h18M3 18h18"/></svg>',
  bell: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 5v14M5 12h14"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.12 2.12 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 6h18"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6"/><path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>',
  eye: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>',
  eyeOff: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94"/><path d="M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19"/><path d="M14.12 14.12a3 3 0 1 1-4.24-4.24"/><path d="M1 1l22 22"/></svg>'
};

/* ---------- Navigation model ---------- */
// Each page declares: admin-only or shared, and the href relative to /pages/
const NAV = [
  { key: 'dashboard',  label: 'Dashboard',   href: 'dashboard.html',  icon: 'dashboard',  roles: ['Administrator'] },
  { key: 'books',      label: 'Books',       href: 'books.html',      icon: 'books',      roles: ['Administrator', 'Librarian'] },
  { key: 'students',   label: 'Students',    href: 'students.html',   icon: 'students',   roles: ['Administrator'] },
  { key: 'librarians', label: 'Librarians', href: 'librarians.html', icon: 'librarians', roles: ['Administrator'] },
  { key: 'borrowing',  label: 'Borrowing',  href: 'borrowing.html',  icon: 'borrowing',  roles: ['Administrator', 'Librarian'] },
  { key: 'returns',    label: 'Returns',    href: 'returns.html',    icon: 'returns',    roles: ['Administrator', 'Librarian'] },
  { key: 'overdue',    label: 'Overdue',    href: 'overdue.html',    icon: 'overdue',    roles: ['Administrator', 'Librarian'] },
  { key: 'reports',    label: 'Reports',    href: 'reports.html',    icon: 'reports',    roles: ['Administrator'] },
  { key: 'settings',   label: 'Settings',    href: 'settings.html',   icon: 'settings',   roles: ['Administrator'] }
];

/* ---------- Page shell ---------- */

// Build the entire app layout (sidebar + topbar) into <body>.
// Page scripts call initShell('books') and then render page content into #page-content.
function initShell(activeKey) {
  const session = getSession();
  if (!session) { window.location.href = '../login.html'; return; }

  const settings = getSettings();
  const items = NAV.filter(n => n.roles.indexOf(session.role) !== -1);

  const sidebarLinks = items.map(n => `
    <a href="${n.href}" class="nav-link ${n.key === activeKey ? 'active' : ''}">
      <span class="nav-icon">${ICONS[n.icon]}</span><span class="nav-label">${n.label}</span>
    </a>`).join('');

  const initials = session.name.split(' ').map(p => p[0]).slice(0, 2).join('').toUpperCase();

  document.body.insertAdjacentHTML('afterbegin', `
  <div class="app-shell">
    <div class="sidebar-overlay" id="sidebarOverlay"></div>
    <aside class="sidebar" id="sidebar">
      <div class="sidebar-brand">
        <div class="brand-logo">
          <img src="../assets/images/dbu-logo.png" alt="Debre Berhan University Logo" class="logo-img" />
        </div>
        <div class="brand-text">
          <h1>DBU Library</h1>
          <span>Debre Berhan University</span>
        </div>
      </div>
      <nav class="sidebar-nav">
        <div class="nav-section">Main</div>
        ${sidebarLinks}
      </nav>
      <div class="sidebar-footer">
        <button class="nav-link logout-btn" id="logoutBtn">
          <span class="nav-icon">${ICONS.logout}</span><span class="nav-label">Logout</span>
        </button>
      </div>
    </aside>

    <div class="main-area">
      <header class="topbar">
        <button class="icon-btn menu-toggle" id="menuToggle" title="Toggle menu">${ICONS.menu}</button>
        <div class="topbar-brand">
          <img src="../assets/images/dbu-logo.png" alt="Debre Berhan University Logo" class="topbar-logo" />
        </div>
        <div class="topbar-title">
          <h2 id="pageTitle">${(NAV.find(n => n.key === activeKey) || {}).label || ''}</h2>
          <span class="topbar-sub">${esc(settings.libraryName)}</span>
        </div>
        <div class="topbar-right">
          <div class="role-badge">${esc(session.role)}</div>
          <div class="user-chip" title="${esc(session.email)}">
            <div class="avatar">${initials}</div>
            <div class="user-meta">
              <strong>${esc(session.name)}</strong>
              <small>@${esc(session.username)}</small>
            </div>
          </div>
        </div>
      </header>
      <main class="page-content" id="pageContent"></main>
    </div>
  </div>`);

  // Wire up shell interactions
  document.getElementById('menuToggle').addEventListener('click', () => {
    document.getElementById('sidebar').classList.add('open');
    document.getElementById('sidebarOverlay').classList.add('visible');
  });
  document.getElementById('sidebarOverlay').addEventListener('click', closeSidebar);
  document.getElementById('logoutBtn').addEventListener('click', () => {
    confirmDialog('Confirm Logout', 'Are you sure you want to log out?', () => logout());
  });

  return session;
}

function closeSidebar() {
  document.getElementById('sidebar').classList.remove('open');
  document.getElementById('sidebarOverlay').classList.remove('visible');
}

/* ---------- Modal helper ---------- */

// Opens a modal. html is the inner content (form etc).
function openModal(title, html, opts) {
  opts = opts || {};
  closeModal();
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop';
  wrap.id = 'modalBackdrop';
  wrap.innerHTML = `
    <div class="modal ${opts.wide ? 'modal-wide' : ''}" role="dialog" aria-modal="true">
      <div class="modal-head">
        <h3>${title}</h3>
        <button class="icon-btn" id="modalCloseBtn" aria-label="Close">&times;</button>
      </div>
      <div class="modal-body">${html}</div>
    </div>`;
  document.body.appendChild(wrap);
  document.getElementById('modalCloseBtn').addEventListener('click', closeModal);
  wrap.addEventListener('click', e => { if (e.target === wrap) closeModal(); });
  document.addEventListener('keydown', escListener);
  return wrap;
}

function escListener(e) { if (e.key === 'Escape') closeModal(); }

function closeModal() {
  const m = document.getElementById('modalBackdrop');
  if (m) m.remove();
  document.removeEventListener('keydown', escListener);
}

/* ---------- Confirmation dialog (for deletes etc.) ---------- */

function confirmDialog(title, message, onYes) {
  const wrap = document.createElement('div');
  wrap.className = 'modal-backdrop';
  wrap.id = 'confirmBackdrop';
  wrap.innerHTML = `
    <div class="modal modal-sm" role="dialog" aria-modal="true">
      <div class="modal-head"><h3>${title}</h3></div>
      <div class="modal-body">
        <p class="confirm-msg">${message}</p>
        <div class="form-actions">
          <button class="btn btn-secondary" id="cNo">Cancel</button>
          <button class="btn btn-danger" id="cYes">Confirm</button>
        </div>
      </div>
    </div>`;
  document.body.appendChild(wrap);
  const done = () => wrap.remove();
  wrap.querySelector('#cNo').addEventListener('click', done);
  wrap.querySelector('#cYes').addEventListener('click', () => { done(); onYes(); });
}

/* ---------- Toast notifications ---------- */

function toast(message, type) {
  const t = document.createElement('div');
  t.className = 'toast toast-' + (type || 'success');
  t.textContent = message;
  document.getElementById('toastHost') || (() => {
    const host = document.createElement('div');
    host.id = 'toastHost';
    document.body.appendChild(host);
  })();
  document.getElementById('toastHost').appendChild(t);
  setTimeout(() => { t.classList.add('hide'); setTimeout(() => t.remove(), 350); }, 3000);
}

/* ---------- Small form helpers ---------- */

function field(label, inputHtml) {
  return `<div class="form-group"><label>${label}</label>${inputHtml}</div>`;
}

function inputAttr(id, val, type, extra) {
  return `id="${id}" name="${id}" type="${type || 'text'}" value="${val != null ? esc(val) : ''}" ${extra || ''}`;
}

// Read form values from a modal into an object, keyed by [name]
function readForm(container) {
  const out = {};
  container.querySelectorAll('input[name], select[name], textarea[name]').forEach(el => {
    out[el.name] = el.type === 'number' ? (el.value === '' ? null : Number(el.value)) : el.value.trim();
  });
  return out;
}

function emailValid(v) { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v); }

function phoneValid(v) { return /^[+\d][\d\s\-()]{6,}$/.test(v); }
