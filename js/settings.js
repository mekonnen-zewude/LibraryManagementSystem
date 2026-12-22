/* =========================================================
   settings.js — Full settings page: Profile, Password,
   Library Settings, Appearance, Notifications, Data.
   Persists everything in localStorage under dbuLibrarySettings.
   ========================================================= */

(function () {
  const session = requireRole(['Administrator']);
  if (!session) return;
  initShell('settings');
  initUtils(); // apply theme/language/profile

  const content = document.getElementById('pageContent');

  /* ---- load current saved values ---- */
  function S() { return getDbuSettings(); }

  /* ---- helpers ---- */
  function showErr(id, msg) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = msg || el.dataset.msg || '';
    el.classList.add('show');
  }
  function hideErr(id) {
    const el = document.getElementById(id);
    if (el) el.classList.remove('show');
  }
  function hideAll(ids) { ids.forEach(hideErr); }

  /* ---- build page ---- */
  content.innerHTML = `
    <div class="page-head">
      <div>
        <h2>Settings</h2>
        <div class="sub">Manage profile, library rules, appearance and data</div>
      </div>
    </div>

    <!-- Settings tabs navigation -->
    <div class="settings-tabs-nav" role="tablist">
      <button class="stab active" data-tab="profile"   role="tab" aria-selected="true">👤 Profile</button>
      <button class="stab"         data-tab="password"  role="tab">🔒 Password</button>
      <button class="stab"         data-tab="library"   role="tab">🏛 Library</button>
      <button class="stab"         data-tab="appearance"role="tab">🎨 Appearance</button>
      <button class="stab"         data-tab="notifications" role="tab">🔔 Notifications</button>
      <button class="stab"         data-tab="data"      role="tab">💾 Data</button>
    </div>

    <!-- ===== PROFILE ===== -->
    <div class="settings-panel active" id="tab-profile">
      <div class="panel">
        <div class="panel-head"><h3>Profile Information</h3></div>
        <div class="panel-body">
          <form id="profileForm" novalidate>
            <!-- Avatar picker -->
            <div class="avatar-picker" id="avatarPicker">
              <div class="avatar-preview" id="avatarPreview"></div>
              <div class="avatar-actions">
                <label class="btn btn-secondary btn-sm" for="photoInput">Upload Photo</label>
                <input type="file" id="photoInput" accept="image/*" style="display:none">
                <button type="button" class="btn btn-secondary btn-sm" id="removePhotoBtn">Remove Photo</button>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Full Name *</label>
                <input name="profileName" id="f_pname" type="text" value="${esc(S().profileName || session.name)}" placeholder="Your full name" />
                <div class="form-error" id="e_pname">Name is required</div>
              </div>
              <div class="form-group">
                <label>Username *</label>
                <input name="profileUsername" id="f_pusr" type="text" value="${esc(S().profileUsername || session.username)}" placeholder="Username" />
                <div class="form-error" id="e_pusr">Username is required</div>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Email *</label>
                <input name="profileEmail" id="f_pemail" type="text" value="${esc(S().profileEmail || session.email)}" placeholder="you@dbu.edu.et" />
                <div class="form-error" id="e_pemail">Enter a valid email</div>
              </div>
              <div class="form-group">
                <label>Phone</label>
                <input name="profilePhone" id="f_pphone" type="text" value="${esc(S().profilePhone)}" placeholder="+251 …" />
                <div class="form-error" id="e_pphone">Enter a valid phone number</div>
              </div>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary">Save Profile</button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- ===== PASSWORD ===== -->
    <div class="settings-panel" id="tab-password">
      <div class="panel">
        <div class="panel-head"><h3>Change Password</h3></div>
        <div class="panel-body">
          <form id="pwForm" novalidate style="max-width:480px">
            <div class="form-group">
              <label>Current Password *</label>
              <div class="pw-wrap">
                <input name="currentPw" id="f_curpw" type="password" autocomplete="current-password" placeholder="Current password" />
                <button type="button" class="toggle-pw" data-target="f_curpw">${ICONS.eye}</button>
              </div>
              <div class="form-error" id="e_curpw">Current password is incorrect</div>
            </div>
            <div class="form-group">
              <label>New Password *</label>
              <div class="pw-wrap">
                <input name="newPw" id="f_newpw" type="password" autocomplete="new-password" placeholder="At least 8 characters" />
                <button type="button" class="toggle-pw" data-target="f_newpw">${ICONS.eye}</button>
              </div>
              <div class="form-error" id="e_newpw">Password must be at least 8 characters</div>
            </div>
            <div class="form-group">
              <label>Confirm New Password *</label>
              <div class="pw-wrap">
                <input name="confirmPw" id="f_confpw" type="password" autocomplete="new-password" placeholder="Repeat new password" />
                <button type="button" class="toggle-pw" data-target="f_confpw">${ICONS.eye}</button>
              </div>
              <div class="form-error" id="e_confpw">Passwords do not match</div>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary">Change Password</button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- ===== LIBRARY SETTINGS ===== -->
    <div class="settings-panel" id="tab-library">
      <div class="panel">
        <div class="panel-head"><h3>Library Settings</h3></div>
        <div class="panel-body">
          <form id="libraryForm" novalidate>
            <div class="form-row">
              <div class="form-group">
                <label>Library Name *</label>
                <input name="libraryName" id="f_lname" type="text" value="${esc(S().libraryName)}" placeholder="Library name" />
                <div class="form-error" id="e_lname">Library name is required</div>
              </div>
              <div class="form-group">
                <label>Library Email *</label>
                <input name="libraryEmail" id="f_lemail" type="text" value="${esc(S().libraryEmail)}" placeholder="library@dbu.edu.et" />
                <div class="form-error" id="e_lemail">Enter a valid email</div>
              </div>
            </div>
            <div class="form-row">
              <div class="form-group">
                <label>Loan Period (days) *</label>
                <input name="loanPeriod" id="f_loan" type="number" min="1" max="90" value="${S().loanPeriod}" />
                <div class="form-error" id="e_loan">Enter a value between 1 and 90</div>
              </div>
              <div class="form-group">
                <label>Max Books per Student *</label>
                <input name="maxBooks" id="f_maxb" type="number" min="1" max="20" value="${S().maxBooks}" />
                <div class="form-error" id="e_maxb">Enter a value between 1 and 20</div>
              </div>
              <div class="form-group">
                <label>Fine per Overdue Day ($) *</label>
                <input name="finePerDay" id="f_fine" type="number" min="0" step="0.05" value="${S().finePerDay}" />
                <div class="form-error" id="e_fine">Enter 0 or more</div>
              </div>
            </div>
            <div class="form-actions">
              <button type="submit" class="btn btn-primary">Save Library Settings</button>
            </div>
          </form>
        </div>
      </div>
    </div>

    <!-- ===== APPEARANCE ===== -->
    <div class="settings-panel" id="tab-appearance">
      <div class="panel">
        <div class="panel-head"><h3>Appearance</h3></div>
        <div class="panel-body settings-section">
          <div class="setting-row">
            <div class="s-text">
              <h4>Dark Mode</h4>
              <p>Switch the entire app between light and dark colour schemes.</p>
            </div>
            <label class="toggle-switch" title="Toggle dark mode">
              <input type="checkbox" id="darkModeToggle" ${S().theme === 'dark' ? 'checked' : ''} />
              <span class="toggle-track"><span class="toggle-thumb"></span></span>
            </label>
          </div>
          <div class="setting-row">
            <div class="s-text">
              <h4>Language</h4>
              <p>Choose the display language for navigation labels.</p>
            </div>
            <select class="filter-select" id="langSelect" style="width:160px">
              <option value="en" ${S().language === 'en' ? 'selected' : ''}>English</option>
              <option value="am" ${S().language === 'am' ? 'selected' : ''}>አማርኛ (Amharic)</option>
            </select>
          </div>
          <div class="form-actions">
            <button class="btn btn-primary" id="saveAppearanceBtn">Save Appearance</button>
          </div>
        </div>
      </div>
    </div>

    <!-- ===== NOTIFICATIONS ===== -->
    <div class="settings-panel" id="tab-notifications">
      <div class="panel">
        <div class="panel-head"><h3>Notification Preferences</h3></div>
        <div class="panel-body settings-section">
          <div class="setting-row">
            <div class="s-text">
              <h4>Overdue Reminders</h4>
              <p>Show a banner on the dashboard when there are overdue books.</p>
            </div>
            <label class="toggle-switch">
              <input type="checkbox" id="notifyOverdueToggle" ${S().notifyOverdue ? 'checked' : ''} />
              <span class="toggle-track"><span class="toggle-thumb"></span></span>
            </label>
          </div>
          <div class="setting-row">
            <div class="s-text">
              <h4>New-Book Alerts</h4>
              <p>Show a notification badge when a new book is added to the catalogue.</p>
            </div>
            <label class="toggle-switch">
              <input type="checkbox" id="notifyNewBookToggle" ${S().notifyNewBook ? 'checked' : ''} />
              <span class="toggle-track"><span class="toggle-thumb"></span></span>
            </label>
          </div>
          <div class="form-actions">
            <button class="btn btn-primary" id="saveNotifBtn">Save Notifications</button>
          </div>
        </div>
      </div>
    </div>

    <!-- ===== DATA ===== -->
    <div class="settings-panel" id="tab-data">
      <div class="panel">
        <div class="panel-head"><h3>Data Management</h3></div>
        <div class="panel-body settings-section">
          <div class="setting-row">
            <div class="s-text">
              <h4>Export Data (JSON)</h4>
              <p>Download all books, students, borrowings and settings as a single JSON backup file.</p>
            </div>
            <button class="btn btn-secondary" id="exportBtn">Export</button>
          </div>
          <div class="setting-row">
            <div class="s-text">
              <h4>Reset to Defaults</h4>
              <p>Restore all original demo data. <strong>All current records will be permanently lost.</strong></p>
            </div>
            <button class="btn btn-danger" id="resetBtn">Reset Data</button>
          </div>
        </div>
      </div>
    </div>`;

  /* ---- Tabs ---- */
  document.querySelectorAll('.stab').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.stab').forEach(b => { b.classList.remove('active'); b.setAttribute('aria-selected', 'false'); });
      document.querySelectorAll('.settings-panel').forEach(p => p.classList.remove('active'));
      btn.classList.add('active');
      btn.setAttribute('aria-selected', 'true');
      document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
    });
  });

  /* ---- Avatar preview ---- */
  let currentPhoto = S().profilePhoto || '';

  function renderAvatar() {
    const preview = document.getElementById('avatarPreview');
    if (!preview) return;
    if (currentPhoto) {
      preview.innerHTML = `<img src="${currentPhoto}" alt="profile photo" />`;
    } else {
      const name = document.getElementById('f_pname') ? document.getElementById('f_pname').value : (session.name || '');
      const initials = name.split(' ').filter(Boolean).map(p => p[0]).slice(0, 2).join('').toUpperCase() || '?';
      preview.innerHTML = `<span>${initials}</span>`;
    }
  }
  renderAvatar();

  document.getElementById('f_pname').addEventListener('input', renderAvatar);

  document.getElementById('photoInput').addEventListener('change', function () {
    const file = this.files[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) { toast('Image must be under 2 MB.', 'warning'); return; }
    const reader = new FileReader();
    reader.onload = e => { currentPhoto = e.target.result; renderAvatar(); };
    reader.readAsDataURL(file);
  });

  document.getElementById('removePhotoBtn').addEventListener('click', () => {
    currentPhoto = '';
    document.getElementById('photoInput').value = '';
    renderAvatar();
  });

  /* ---- Profile form ---- */
  document.getElementById('profileForm').addEventListener('submit', function (e) {
    e.preventDefault();
    const data = readForm(this);
    hideAll(['e_pname', 'e_pusr', 'e_pemail', 'e_pphone']);
    let ok = true;
    if (!data.profileName) { showErr('e_pname'); ok = false; }
    if (!data.profileUsername) { showErr('e_pusr'); ok = false; }
    if (!emailValid(data.profileEmail)) { showErr('e_pemail', 'Enter a valid email'); ok = false; }
    if (data.profilePhone && !phoneValid(data.profilePhone)) { showErr('e_pphone', 'Enter a valid phone number'); ok = false; }
    if (!ok) return;

    const s = getDbuSettings();
    s.profileName = data.profileName;
    s.profileUsername = data.profileUsername;
    s.profileEmail = data.profileEmail;
    s.profilePhone = data.profilePhone;
    s.profilePhoto = currentPhoto;
    saveDbuSettings(s);
    syncHeaderProfile();
    toast('Profile saved successfully.', 'success');
  });

  /* ---- Password show/hide ---- */
  document.querySelectorAll('.toggle-pw').forEach(btn => {
    btn.addEventListener('click', function () {
      const target = document.getElementById(this.dataset.target);
      if (!target) return;
      const isText = target.type === 'text';
      target.type = isText ? 'password' : 'text';
      this.innerHTML = isText ? ICONS.eye : ICONS.eyeOff;
    });
  });

  /* ---- Password form ---- */
  document.getElementById('pwForm').addEventListener('submit', function (e) {
    e.preventDefault();
    const data = readForm(this);
    hideAll(['e_curpw', 'e_newpw', 'e_confpw']);
    let ok = true;

    // Verify current password against stored users
    const users = dbGet('users');
    const me = users.find(u => u.id === session.id);
    if (!me || me.password !== data.currentPw) { showErr('e_curpw', 'Current password is incorrect'); ok = false; }
    if (!data.newPw || data.newPw.length < 8) { showErr('e_newpw', 'Password must be at least 8 characters'); ok = false; }
    if (ok && data.newPw !== data.confirmPw) { showErr('e_confpw', 'Passwords do not match'); ok = false; }
    if (!ok) return;

    me.password = data.newPw;
    dbSet('users', users);
    this.reset();
    toast('Password changed successfully.', 'success');
  });

  /* ---- Library settings form ---- */
  document.getElementById('libraryForm').addEventListener('submit', function (e) {
    e.preventDefault();
    const data = readForm(this);
    hideAll(['e_lname', 'e_lemail', 'e_loan', 'e_maxb', 'e_fine']);
    let ok = true;
    if (!data.libraryName) { showErr('e_lname', 'Library name is required'); ok = false; }
    if (!emailValid(data.libraryEmail)) { showErr('e_lemail', 'Enter a valid email'); ok = false; }
    if (!data.loanPeriod || data.loanPeriod < 1 || data.loanPeriod > 90) { showErr('e_loan', 'Enter 1–90'); ok = false; }
    if (!data.maxBooks || data.maxBooks < 1 || data.maxBooks > 20) { showErr('e_maxb', 'Enter 1–20'); ok = false; }
    if (data.finePerDay == null || data.finePerDay < 0) { showErr('e_fine', 'Enter 0 or more'); ok = false; }
    if (!ok) return;

    // Also sync into the storage.js settings so borrowing.js / overdue.js pick it up
    const legacySettings = getSettings();
    legacySettings.libraryName  = data.libraryName;
    legacySettings.libraryEmail = data.libraryEmail;
    legacySettings.borrowingDays = Number(data.loanPeriod);
    legacySettings.maxBooksPerStudent = Number(data.maxBooks);
    legacySettings.dailyFine = Number(data.finePerDay);
    saveSettings(legacySettings);

    const ds = getDbuSettings();
    ds.libraryName  = data.libraryName;
    ds.libraryEmail = data.libraryEmail;
    ds.loanPeriod   = Number(data.loanPeriod);
    ds.maxBooks     = Number(data.maxBooks);
    ds.finePerDay   = Number(data.finePerDay);
    saveDbuSettings(ds);

    syncHeaderProfile(); // update topbar subtitle
    toast('Library settings saved.', 'success');
  });

  /* ---- Appearance ---- */
  document.getElementById('darkModeToggle').addEventListener('change', function () {
    applyTheme(this.checked ? 'dark' : 'light');
  });

  document.getElementById('saveAppearanceBtn').addEventListener('click', () => {
    const theme    = document.getElementById('darkModeToggle').checked ? 'dark' : 'light';
    const language = document.getElementById('langSelect').value;
    const ds = getDbuSettings();
    ds.theme    = theme;
    ds.language = language;
    saveDbuSettings(ds);
    applyTheme(theme);
    applyLanguage(language);
    toast('Appearance saved. Changes apply to all pages.', 'success');
  });

  /* ---- Notifications ---- */
  document.getElementById('saveNotifBtn').addEventListener('click', () => {
    const ds = getDbuSettings();
    ds.notifyOverdue = document.getElementById('notifyOverdueToggle').checked;
    ds.notifyNewBook = document.getElementById('notifyNewBookToggle').checked;
    saveDbuSettings(ds);
    toast('Notification preferences saved.', 'success');
  });

  /* ---- Export ---- */
  document.getElementById('exportBtn').addEventListener('click', () => {
    const dump = {
      exported: new Date().toISOString(),
      books: getBooks(),
      students: getStudents(),
      librarians: getLibrarians(),
      borrowings: getBorrowings(),
      settings: getSettings(),
      dbuSettings: getDbuSettings()
    };
    const blob = new Blob([JSON.stringify(dump, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'dbu-library-data-' + new Date().toISOString().slice(0, 10) + '.json';
    a.click();
    URL.revokeObjectURL(a.href);
    toast('Data exported as JSON.', 'success');
  });

  /* ---- Reset ---- */
  document.getElementById('resetBtn').addEventListener('click', () => {
    confirmDialog(
      'Reset All Data',
      'This will <strong>permanently erase</strong> all current records and restore the original demo data. You will be logged out. Continue?',
      () => {
        Object.values(STORAGE_KEYS).forEach(k => localStorage.removeItem(k));
        localStorage.removeItem(DBU_SETTINGS_KEY);
        clearSession();
        window.location.href = '../login.html';
      }
    );
  });
})();
