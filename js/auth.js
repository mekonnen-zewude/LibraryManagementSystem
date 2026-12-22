/* =========================================================
   auth.js — Login, logout, session and role-based access
   ========================================================= */

// Get the logged-in user (or null)
function getSession() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.session);
    return raw ? JSON.parse(raw) : null;
  } catch (e) { return null; }
}

function setSession(user) {
  const s = { id: user.id, username: user.username, name: user.name, role: user.role, email: user.email, librarianId: user.librarianId || null, loginAt: new Date().toISOString() };
  localStorage.setItem(STORAGE_KEYS.session, JSON.stringify(s));
  return s;
}

function clearSession() {
  localStorage.removeItem(STORAGE_KEYS.session);
}

// Attempt login. Returns {success, message, user}
function login(identifier, password) {
  const users = dbGet('users');
  const id = identifier.trim().toLowerCase();
  const user = users.find(u =>
    (u.username.toLowerCase() === id || u.email.toLowerCase() === id) && u.password === password
  );
  if (!user) return { success: false, message: 'Invalid credentials. Please try again.' };
  if (user.role !== 'Administrator' && user.role !== 'Librarian') {
    return { success: false, message: 'Unknown role.' };
  }
  return { success: true, user };
}

// Guard: redirect to login if not authenticated.
// Pages call requireRole(['Administrator']) or requireRole(['Administrator','Librarian'])
function requireRole(roles) {
  const s = getSession();
  if (!s) { window.location.href = '../login.html'; return null; }
  if (roles && roles.length && roles.indexOf(s.role) === -1) {
    // Not allowed for this role — send to their home
    window.location.href = s.role === 'Administrator' ? 'dashboard.html' : 'borrowing.html';
    return null;
  }
  return s;
}

function logout() {
  clearSession();
  // Also clear any session-tied UI state
  window.location.replace('../login.html');
}
