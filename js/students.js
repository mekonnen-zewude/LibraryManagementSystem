/* =========================================================
   students.js — Student management: register, edit, delete,
   search, view borrowing history
   ========================================================= */

(function () {
  const session = requireRole(['Administrator']);
  if (!session) return;
  initShell('students');
  initUtils();

  const content = document.getElementById('pageContent');
  let query = '';

  content.innerHTML = `
    <div class="page-head">
      <div>
        <h2>Student Management</h2>
        <div class="sub">${getStudents().length} registered students</div>
      </div>
      <div class="actions"><button class="btn btn-primary" id="addStudentBtn">${ICONS.plus} Register Student</button></div>
    </div>
    <div class="page-toolbar">
      <div class="search-box">${ICONS.search}<input type="text" id="studentSearch" placeholder="Search by name, ID, department, email…" /></div>
    </div>
    <div class="table-card">
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr>
            <th>ID</th><th>Full Name</th><th>Department</th><th>Email</th><th>Phone</th>
            <th>Gender</th><th>Registered</th><th>Actions</th>
          </tr></thead>
          <tbody id="studentsTableBody"></tbody>
        </table>
      </div>
    </div>`;

  const tbody = document.getElementById('studentsTableBody');
  const departments = ['Computer Science','Mathematics','Physics','Literature','History','Biology','Chemistry','Engineering','Philosophy','Economics','Business','Medicine'];

  function render() {
    let students = getStudents();
    if (query) {
      const q = query.toLowerCase();
      students = students.filter(s =>
        s.name.toLowerCase().includes(q) || s.id.toLowerCase().includes(q) ||
        s.department.toLowerCase().includes(q) || s.email.toLowerCase().includes(q));
    }
    if (!students.length) {
      tbody.innerHTML = '<tr><td colspan="8"><div class="empty-state"><p>No students found.</p></div></td></tr>';
      return;
    }
    tbody.innerHTML = students.map(s => `<tr>
      <td><strong>${esc(s.id)}</strong></td>
      <td><div style="display:flex;align-items:center;gap:10px">
        <div class="avatar" style="width:32px;height:32px;font-size:11px">${esc(s.name.split(' ').map(p => p[0]).slice(0, 2).join(''))}</div>
        ${esc(s.name)}</div></td>
      <td>${esc(s.department)}</td>
      <td>${esc(s.email)}</td>
      <td>${esc(s.phone)}</td>
      <td>${esc(s.gender)}</td>
      <td>${fmtDate(s.registered)}</td>
      <td style="white-space:nowrap">
        <button class="icon-btn" title="Borrowing history" data-hist="${esc(s.id)}" style="color:var(--secondary)">${ICONS.borrowing}</button>
        <button class="icon-btn" title="Edit" data-edit="${esc(s.id)}">${ICONS.edit}</button>
        <button class="icon-btn" title="Delete" data-del="${esc(s.id)}" style="color:var(--danger)">${ICONS.trash}</button>
      </td>
    </tr>`).join('');
  }
  render();

  document.getElementById('studentSearch').addEventListener('input', e => { query = e.target.value.trim(); render(); });
  document.getElementById('addStudentBtn').addEventListener('click', () => openStudentForm(null));

  tbody.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    if (btn.dataset.hist) viewHistory(btn.dataset.hist);
    else if (btn.dataset.edit) openStudentForm(btn.dataset.edit);
    else if (btn.dataset.del) deleteStudent(btn.dataset.del);
  });

  /* ---------- Add / edit form ---------- */
  function openStudentForm(studentId) {
    const s = studentId ? getStudents().find(x => x.id === studentId) : null;
    const html = `
      <form id="studentForm" novalidate>
        <div class="form-row">
          <div class="form-group"><label>Student ID *</label><input name="id" id="f_id" type="text" value="${s ? esc(s.id) : ''}" placeholder="e.g. S-1011" ${s ? 'readonly' : ''} /><div class="form-error" id="e_id">Student ID is required and must be unique</div></div>
          <div class="form-group"><label>Full Name *</label><input name="name" id="f_name" type="text" value="${s ? esc(s.name) : ''}" placeholder="Student full name" /><div class="form-error" id="e_name">Name is required</div></div>
        </div>
        <div class="form-row">
          <div class="form-group"><label>Department *</label>
            <select name="department">${departments.map(d => `<option ${s && s.department === d ? 'selected' : ''}>${d}</option>`).join('')}</select>
          </div>
          <div class="form-group"><label>Gender</label>
            <select name="gender">
              <option value="Male" ${s && s.gender === 'Male' ? 'selected' : ''}>Male</option>
              <option value="Female" ${s && s.gender === 'Female' ? 'selected' : ''}>Female</option>
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group"><label>Email *</label><input name="email" id="f_email" type="text" value="${s ? esc(s.email) : ''}" placeholder="student@uni.edu" /><div class="form-error" id="e_email">Enter a valid email</div></div>
          <div class="form-group"><label>Phone Number *</label><input name="phone" id="f_phone" type="text" value="${s ? esc(s.phone) : ''}" placeholder="+1 555 …" /><div class="form-error" id="e_phone">Enter a valid phone number</div></div>
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-secondary" id="cancelStudent">Cancel</button>
          <button type="submit" class="btn btn-primary">${s ? 'Save Changes' : 'Register Student'}</button>
        </div>
      </form>`;

    openModal(s ? 'Edit Student — ' + esc(s.name) : 'Register New Student', html);
    document.getElementById('cancelStudent').addEventListener('click', closeModal);

    function show(f) { document.getElementById('e_' + f).classList.add('show'); }

    document.getElementById('studentForm').addEventListener('submit', function (e) {
      e.preventDefault();
      const data = readForm(this);
      let ok = true;
      ['id', 'name', 'email', 'phone'].forEach(f => document.getElementById('e_' + f).classList.remove('show'));

      const students = getStudents();
      if (!data.id || (!s && students.some(x => x.id.toLowerCase() === data.id.toLowerCase()))) { show('id'); ok = false; }
      if (!data.name) { show('name'); ok = false; }
      if (!emailValid(data.email)) { show('email'); ok = false; }
      if (!phoneValid(data.phone)) { show('phone'); ok = false; }
      if (!ok) return;

      if (s) {
        Object.assign(s, data);
        dbSet('students', students);
        toast('Student updated successfully.');
      } else {
        students.push(Object.assign({}, data, { registered: new Date().toISOString().slice(0, 10) }));
        dbSet('students', students);
        toast('Student registered successfully.');
      }
      closeModal();
      render();
    });
  }

  /* ---------- Borrowing history ---------- */
  function viewHistory(id) {
    const student = getStudents().find(x => x.id === id);
    const books = getBooks();
    const recs = getBorrowings().filter(r => r.studentId === id)
      .sort((a, b) => b.borrowDate.localeCompare(a.borrowDate));
    const rows = recs.map(r => {
      const st = borrowingStatus(r);
      const status = r.status === 'returned'
        ? (st.returnedLate ? `<span class="badge badge-warning">Returned Late ($${st.fine.toFixed(2)})</span>` : '<span class="badge badge-success">Returned</span>')
        : (st.overdue > 0 ? `<span class="badge badge-danger">Overdue ${st.overdue}d ($${st.fine.toFixed(2)})</span>` : '<span class="badge badge-info">Active</span>');
      return `<tr>
        <td>${r.id}</td>
        <td><strong>${esc((books.find(b => b.id === r.bookId) || {}).title || '—')}</strong></td>
        <td>${fmtDate(r.borrowDate)}</td>
        <td>${fmtDate(r.dueDate)}</td>
        <td>${r.returnDate ? fmtDate(r.returnDate) : '—'}</td>
        <td>${status}</td>
      </tr>`;
    }).join('');

    openModal(`Borrowing History — ${esc(student.name)} (${esc(id)})`, `
      <p class="text-muted" style="margin-bottom:12px">${recs.length} record(s) in total.</p>
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr><th>Record</th><th>Book</th><th>Borrowed</th><th>Due</th><th>Returned</th><th>Status</th></tr></thead>
          <tbody>${rows || '<tr><td colspan="6" class="text-muted">No borrowing history yet.</td></tr>'}</tbody>
        </table>
      </div>
      <div class="form-actions"><button class="btn btn-secondary" id="closeHist">Close</button></div>
    `, { wide: true });
    document.getElementById('closeHist').addEventListener('click', closeModal);
  }

  /* ---------- Delete ---------- */
  function deleteStudent(id) {
    const s = getStudents().find(x => x.id === id);
    if (!s) return;
    const active = getBorrowings().filter(r => r.studentId === id && r.status === 'active').length;
    if (active > 0) { toast('This student has ' + active + ' active borrowings. All books must be returned first.', 'danger'); return; }
    confirmDialog('Delete Student', `Are you sure you want to delete <strong>${esc(s.name)} (${esc(s.id)})</strong>? Their past borrowing history will also be removed.`, () => {
      dbSet('students', getStudents().filter(x => x.id !== id));
      dbSet('borrowings', getBorrowings().filter(r => r.studentId !== id));
      toast('Student deleted.');
      render();
    });
  }
})();
