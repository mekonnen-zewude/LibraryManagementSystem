/* =========================================================
   librarians.js - Librarian management: add, edit, delete,
   view info. Also creates/removes their login account.
   ========================================================= */

(function () {
  const session = requireRole(['Administrator']);
  if (!session) return;
  initShell('librarians');
  initUtils();

  const content = document.getElementById('pageContent');
  let query = '';

  content.innerHTML = `
    <div class="page-head">
      <div>
        <h2>Librarian Management</h2>
        <div class="sub">${getLibrarians().length} librarians on staff</div>
      </div>
      <div class="actions"><button class="btn btn-primary" id="addLibBtn">${ICONS.plus} Add Librarian</button></div>
    </div>
    <div class="page-toolbar">
      <div class="search-box">${ICONS.search}<input type="text" id="libSearch" placeholder="Search by name, ID, email..." /></div>
    </div>
    <div class="table-card">
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Phone</th><th>Shift</th><th>Joined</th><th>Actions</th></tr></thead>
          <tbody id="libTableBody"></tbody>
        </table>
      </div>
    </div>`;

  const tbody = document.getElementById('libTableBody');

  function render() {
    let libs = getLibrarians();
    if (query) {
      const q = query.toLowerCase();
      libs = libs.filter(l => l.name.toLowerCase().includes(q) || l.id.toLowerCase().includes(q) || l.email.toLowerCase().includes(q));
    }
    if (!libs.length) {
      tbody.innerHTML = '<tr><td colspan="7"><div class="empty-state"><p>No librarians found.</p></div></td></tr>';
      return;
    }
    tbody.innerHTML = libs.map(l => `<tr>
      <td><strong>${esc(l.id)}</strong></td>
      <td><div style="display:flex;align-items:center;gap:10px">
        <div class="avatar" style="width:32px;height:32px;font-size:11px">${esc(l.name.split(' ').map(p => p[0]).slice(0, 2).join(''))}</div>
        ${esc(l.name)}</div></td>
      <td>${esc(l.email)}</td>
      <td>${esc(l.phone)}</td>
      <td><span class="badge badge-info">${esc(l.shift)}</span></td>
      <td>${fmtDate(l.joined)}</td>
      <td style="white-space:nowrap">
        <button class="icon-btn" title="View" data-view="${esc(l.id)}">${ICONS.eye}</button>
        <button class="icon-btn" title="Edit" data-edit="${esc(l.id)}">${ICONS.edit}</button>
        <button class="icon-btn" title="Delete" data-del="${esc(l.id)}" style="color:var(--danger)">${ICONS.trash}</button>
      </td>
    </tr>`).join('');
  }
  render();

  document.getElementById('libSearch').addEventListener('input', e => { query = e.target.value.trim(); render(); });
  document.getElementById('addLibBtn').addEventListener('click', () => openLibForm(null));

  tbody.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.dataset.view) viewLib(btn.dataset.view);
    else if (btn.dataset.edit) openLibForm(btn.dataset.edit);
    else if (btn.dataset.del) deleteLib(btn.dataset.del);
  });

  function openLibForm(libId) {
    const l = libId ? getLibrarians().find(x => x.id === libId) : null;
    const html = `
      <form id="libForm" novalidate>
        <div class="form-row">
          <div class="form-group"><label>Librarian ID *</label><input name="id" id="f_id" type="text" value="${l ? esc(l.id) : ''}" placeholder="e.g. L-004" ${l ? 'readonly' : ''} /><div class="form-error" id="e_id">ID required / already exists</div></div>
          <div class="form-group"><label>Full Name *</label><input name="name" id="f_name" type="text" value="${l ? esc(l.name) : ''}" /><div class="form-error" id="e_name">Name is required</div></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label>Email *</label><input name="email" id="f_email" type="text" value="${l ? esc(l.email) : ''}" placeholder="name@dbu.edu.et" /><div class="form-error" id="e_email">Enter a valid email</div></div>
          <div class="form-group"><label>Phone *</label><input name="phone" id="f_phone" type="text" value="${l ? esc(l.phone) : ''}" /><div class="form-error" id="e_phone">Enter a valid phone</div></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label>Shift</label>
            <select name="shift">
              ${['Morning', 'Afternoon', 'Evening'].map(s => `<option ${l && l.shift === s ? 'selected' : ''}>${s}</option>`).join('')}
            </select>
          </div>
          ${!l ? `<div class="form-group"><label>Login Password</label><input name="password" id="f_pw" type="password" value="pass123" /><div class="form-error" id="e_pw">Password required (min 6 chars)</div></div>` : ''}
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-secondary" id="cancelLib">Cancel</button>
          <button type="submit" class="btn btn-primary">${l ? 'Save Changes' : 'Add Librarian'}</button>
        </div>
      </form>`;

    openModal(l ? 'Edit Librarian - ' + esc(l.name) : 'Add New Librarian', html);
    document.getElementById('cancelLib').addEventListener('click', closeModal);

    document.getElementById('libForm').addEventListener('submit', function (e) {
      e.preventDefault();
      const data = readForm(this);
      let ok = true;
      const show = f => document.getElementById('e_' + f).classList.add('show');
      ['id', 'name', 'email', 'phone', 'pw'].forEach(f => { const el = document.getElementById('e_' + f); if (el) el.classList.remove('show'); });

      const libs = getLibrarians();
      const users = dbGet('users');
      if (!data.id || (!l && libs.some(x => x.id.toLowerCase() === data.id.toLowerCase()))) { show('id'); ok = false; }
      if (!data.name) { show('name'); ok = false; }
      if (!emailValid(data.email)) { show('email'); ok = false; }
      if (!phoneValid(data.phone)) { show('phone'); ok = false; }
      if (!l && (!data.password || data.password.length < 6)) { show('pw'); ok = false; }
      if (!ok) return;

      if (l) {
        Object.assign(l, { name: data.name, email: data.email, phone: data.phone, shift: data.shift });
        dbSet('librarians', libs);
        // keep linked login user in sync
        const u = users.find(u => u.id === l.userId);
        if (u) { u.name = data.name; u.email = data.email; dbSet('users', users); }
        toast('Librarian updated successfully.');
      } else {
        // create login account + librarian record
        const userId = genId('u');
        let username = data.email.split('@')[0].replace(/[^a-z0-9]/gi, '').toLowerCase() || ('lib' + Date.now());
        while (users.some(u => u.username === username)) username += Math.floor(Math.random() * 90 + 10);
        users.push({ id: userId, username, email: data.email, password: data.password, role: 'Librarian', name: data.name, librarianId: data.id });
        dbSet('users', users);
        libs.push({ id: data.id, name: data.name, email: data.email, phone: data.phone, shift: data.shift, joined: new Date().toISOString().slice(0, 10), userId });
        dbSet('librarians', libs);
        toast('Librarian added. Login: ' + username + ' / ' + data.password);
      }
      closeModal();
      render();
    });
  }

  function viewLib(id) {
    const l = getLibrarians().find(x => x.id === id);
    if (!l) return;
    const issued = getBorrowings().filter(r => r.issuedBy === l.name).length;
    openModal('Librarian Details', `
      <div class="detail-grid">
        <div class="detail-item"><label>Librarian ID</label><span>${esc(l.id)}</span></div>
        <div class="detail-item"><label>Name</label><span>${esc(l.name)}</span></div>
        <div class="detail-item"><label>Email</label><span>${esc(l.email)}</span></div>
        <div class="detail-item"><label>Phone</label><span>${esc(l.phone)}</span></div>
        <div class="detail-item"><label>Shift</label><span>${esc(l.shift)}</span></div>
        <div class="detail-item"><label>Joined</label><span>${fmtDate(l.joined)}</span></div>
        <div class="detail-item"><label>Records Issued</label><span>${issued}</span></div>
        <div class="detail-item"><label>Login</label><span>${esc((dbGet('users').find(u => u.id === l.userId) || {}).username || '-')}</span></div>
      </div>
      <div class="form-actions"><button class="btn btn-secondary" id="closeView">Close</button></div>
    `, { wide: true });
    document.getElementById('closeView').addEventListener('click', closeModal);
  }

  function deleteLib(id) {
    const l = getLibrarians().find(x => x.id === id);
    if (!l) return;
    const active = getBorrowings().filter(r => r.issuedBy === l.name && r.status === 'active').length;
    if (active > 0) { toast('This librarian has ' + active + ' active issued records and cannot be removed yet.', 'warning'); return; }
    confirmDialog('Delete Librarian', `Remove <strong>${esc(l.name)}</strong> from staff and delete their login account?`, () => {
      dbSet('librarians', getLibrarians().filter(x => x.id !== id));
      dbSet('users', dbGet('users').filter(u => u.id !== l.userId));
      toast('Librarian deleted.');
      render();
    });
  }
})();
