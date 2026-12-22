/* =========================================================
   utils.js — Shared utilities: dark-mode, language,
   header profile sync, and app-wide initialisation.
   Loaded on every page AFTER app.js.
   ========================================================= */

/* ---------- Settings key ---------- */
const DBU_SETTINGS_KEY = 'dbuLibrarySettings';

/**
 * Return the full merged settings object.
 * Shape matches storage.js getSettings() plus the new fields.
 */
function getDbuSettings() {
  const defaults = {
    // Profile
    profileName: '',
    profileUsername: '',
    profileEmail: '',
    profilePhone: '',
    profilePhoto: '',          // base64 data-URL or ''
    // Library
    libraryName: 'Debre Berhan University Library',
    libraryEmail: 'library@dbu.edu.et',
    loanPeriod: 14,
    maxBooks: 3,
    finePerDay: 0.5,
    // Appearance
    theme: 'light',            // 'light' | 'dark'
    language: 'en',            // 'en' | 'am'
    // Notifications
    notifyOverdue: true,
    notifyNewBook: false
  };
  try {
    const raw = localStorage.getItem(DBU_SETTINGS_KEY);
    return raw ? Object.assign({}, defaults, JSON.parse(raw)) : Object.assign({}, defaults);
  } catch (e) {
    return Object.assign({}, defaults);
  }
}

/** Persist settings */
function saveDbuSettings(obj) {
  localStorage.setItem(DBU_SETTINGS_KEY, JSON.stringify(obj));
}

/* ---------- Dark-mode ---------- */

/**
 * Apply the saved theme to <html data-theme="light|dark">.
 * CSS uses [data-theme="dark"] selectors defined in style.css.
 */
function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme || 'light');
}

/* ---------- Language strings ---------- */
const LANG = {
  en: {
    dashboard: 'Dashboard', books: 'Books', students: 'Students',
    librarians: 'Librarians', borrowing: 'Borrowing', returns: 'Returns',
    overdue: 'Overdue', reports: 'Reports', settings: 'Settings', logout: 'Logout'
  },
  am: {
    dashboard: 'ዳሽቦርድ', books: 'መጻሕፍት', students: 'ተማሪዎች',
    librarians: 'ቤተ-መጻሕፍት ሰራተኞች', borrowing: 'ማበደር', returns: 'መመለስ',
    overdue: 'ያለፈ ቀን', reports: 'ሪፖርቶች', settings: 'ቅንብሮች', logout: 'ውጣ'
  }
};

/** Apply saved language to nav labels (if nav links are in the DOM) */
function applyLanguage(lang) {
  document.documentElement.setAttribute('lang', lang === 'am' ? 'am' : 'en');
  const strings = LANG[lang] || LANG.en;
  document.querySelectorAll('.nav-link .nav-label').forEach(el => {
    const link = el.closest('.nav-link');
    // find which nav key this link points to
    const href = link && (link.href || link.getAttribute('href') || '');
    const key = Object.keys(LANG.en).find(k => href.includes(k));
    if (key && strings[key]) el.textContent = strings[key];
  });
  // logout button
  const logoutLabel = document.querySelector('.logout-btn .nav-label');
  if (logoutLabel) logoutLabel.textContent = strings.logout;
}

/* ---------- Header profile sync ---------- */

/**
 * Update the topbar avatar and user-meta from dbuLibrarySettings.
 * Falls back to session data if profile fields are empty.
 */
function syncHeaderProfile() {
  const ds = getDbuSettings();
  const session = typeof getSession === 'function' ? getSession() : null;

  const name = ds.profileName || (session && session.name) || '';
  const username = ds.profileUsername || (session && session.username) || '';

  // Avatar element
  const avatarEl = document.querySelector('.user-chip .avatar');
  if (avatarEl) {
    if (ds.profilePhoto) {
      avatarEl.innerHTML = `<img src="${ds.profilePhoto}" alt="avatar" style="width:100%;height:100%;object-fit:cover;border-radius:50%;">`;
    } else {
      const initials = name.split(' ').filter(Boolean).map(p => p[0]).slice(0, 2).join('').toUpperCase() || '?';
      avatarEl.textContent = initials;
    }
  }

  // Name + username in topbar
  const strongEl = document.querySelector('.user-meta strong');
  if (strongEl && name) strongEl.textContent = name;
  const smallEl = document.querySelector('.user-meta small');
  if (smallEl && username) smallEl.textContent = '@' + username;

  // Library name in topbar subtitle
  const subEl = document.querySelector('.topbar-sub');
  if (subEl && ds.libraryName) subEl.textContent = ds.libraryName;
}

/* ---------- Boot on every page ---------- */

/**
 * Called once per page (after initShell).
 * Applies saved appearance settings and syncs the header.
 */
function initUtils() {
  const ds = getDbuSettings();
  applyTheme(ds.theme);
  applyLanguage(ds.language);
  syncHeaderProfile();

  // Also sync the page <title> subtitle if libraryName changed
  if (ds.libraryName) {
    // Update topbar sub (may have already been set above)
    const subEl = document.querySelector('.topbar-sub');
    if (subEl) subEl.textContent = ds.libraryName;
  }
}
