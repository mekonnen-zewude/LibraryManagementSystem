/* =========================================================
   returns.js — Record book returns: search active records,
   process returns, auto quantity update, overdue days and
   fine calculation
   ========================================================= */

(function () {
  const session = requireRole(['Administrator', 'Librarian']);
  if (!session) return;
  initShell('returns');
  initUtils();

  const content = document.getElementById('pageContent');
  const settings = getSettings();

  content.innerHTML = `
    <div class="page-head">
      <div>
        <h2>Book Returns</h2>
        <div class="sub">Late fine: $${settings.dailyFine.toFixed(2)} per day overdue</div>
      </div>
    </div>
    <div class="page-toolbar">
      <div class="search-box">${ICONS.search}<input type="text" id="retSearch" placeholder="Search by student, book, or record ID…" /></div>
    </div>
    <div class="table-card">
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr>
            <th>Record</th><th>Student</th><th>Book</th><th>Borrowed</th>
            <th>Due</th><th>Status</th><th>Overdue / Fine</th><th>Action</th>
          </tr></thead>
          <tbody id="retTableBody"></tbody>
        </table>
      </div>
    </div>`;

  const tbody = document.getElementById('retTableBody');
  let q = '';
  const books = getBooks(), students = getStudents();
  const bookTitle = id => (books.find(b => b.id === id) || {}).title || '—';
  const studentName = id => (students.find(s => s.id === id) || {}).name || '—';

  function render() {
    let recs = getBorrowings().slice().sort((a, b) => b.borrowDate.localeCompare(a.borrowDate));
    if (q) {
      const lq = q.toLowerCase();
      recs = recs.filter(r =>
        r.id.toLowerCase().includes(lq) || studentName(r.studentId).toLowerCase().includes(lq) ||
        r.studentId.toLowerCase().includes(lq) || bookTitle(r.bookId).toLowerCase().includes(lq));
    }
    if (!recs.length) {
      tbody.innerHTML = '<tr><td colspan="8"><div class="empty-state"><p>No matching records.</p></div></td></tr>';
      return;
    }
    tbody.innerHTML = recs.map(r => {
      const st = borrowingStatus(r);
      const overdueCell = r.status === 'returned'
        ? (st.returnedLate ? `<span class="text-warning">${st.overdue} day(s) · $${st.fine.toFixed(2)} fine</span>` : '<span class="text-muted">On time</span>')
        : (st.overdue > 0
            ? `<span class="text-danger">${st.overdue} day(s) · $${st.fine.toFixed(2)}</span>`
            : '<span class="text-success">On time</span>');
      const status = r.status === 'returned'
        ? (st.returnedLate ? '<span class="badge badge-warning">Returned Late</span>' : '<span class="badge badge-success">Returned</span>')
        : (st.overdue > 0 ? '<span class="badge badge-danger">Overdue</span>' : '<span class="badge badge-info">Active</span>');
      const action = r.status === 'active'
        ? `<button class="btn btn-success btn-sm" data-ret="${esc(r.id)}">Record Return</button>`
        : `<small class="text-muted">Returned ${fmtDate(r.returnDate)}</small>`;
      return `<tr>
        <td><strong>${r.id}</strong></td>
        <td>${esc(studentName(r.studentId))}<br><small class="text-muted">${esc(r.studentId)}</small></td>
        <td>${esc(bookTitle(r.bookId))}</td>
        <td>${fmtDate(r.borrowDate)}</td>
        <td>${fmtDate(r.dueDate)}</td>
        <td>${status}</td>
        <td>${overdueCell}</td>
        <td>${action}</td>
      </tr>`;
    }).join('');
  }
  render();

  document.getElementById('retSearch').addEventListener('input', e => { q = e.target.value.trim(); render(); });

  tbody.addEventListener('click', e => {
    const btn = e.target.closest('button[data-ret]');
    if (btn) processReturn(btn.dataset.ret);
  });

  /* ---------- Process a return ---------- */
  function processReturn(recId) {
    const recs = getBorrowings();
    const r = recs.find(x => x.id === recId);
    if (!r || r.status !== 'active') return;

    const today = new Date().toISOString().slice(0, 10);
    const late = daysBetween(r.dueDate, today);
    const fine = late > 0 ? +(late * settings.dailyFine).toFixed(2) : 0;

    const html = `
      <p style="margin-bottom:16px">Confirm the return of this book. Availability will update automatically.</p>
      <div class="detail-grid">
        <div class="detail-item"><label>Student</label><span>${esc(studentName(r.studentId))} (${esc(r.studentId)})</span></div>
        <div class="detail-item"><label>Book</label><span>${esc(bookTitle(r.bookId))}</span></div>
        <div class="detail-item"><label>Borrowed On</label><span>${fmtDate(r.borrowDate)}</span></div>
        <div class="detail-item"><label>Due Date</label><span>${fmtDate(r.dueDate)}</span></div>
        <div class="detail-item"><label>Return Date</label><span>${fmtDate(today)}</span></div>
        <div class="detail-item"><label>Overdue Days</label><span class="${late > 0 ? 'text-danger' : 'text-success'}">${Math.max(0, late)} day(s)</span></div>
        <div class="detail-item"><label>Fine Due</label><span class="${fine > 0 ? 'text-danger' : 'text-success'}">$${fine.toFixed(2)}</span></div>
      </div>
      <form id="retForm">
        <div class="form-group" style="margin-top:16px">
          <label>Fine Status</label>
          <select name="finePaid">
            ${fine > 0
              ? `<option value="${fine}">Fine paid in full ($${fine.toFixed(2)})</option><option value="0">Fine not paid yet</option>`
              : `<option value="0">No fine</option>`}
          </select>
        </div>
        <div class="form-actions">
          <button type="button" class="btn btn-secondary" id="cancelRet">Cancel</button>
          <button type="submit" class="btn btn-success">Confirm Return</button>
        </div>
      </form>`;

    openModal('Record Return — ' + esc(r.id), html, { wide: true });
    document.getElementById('cancelRet').addEventListener('click', closeModal);

    document.getElementById('retForm').addEventListener('submit', function (e) {
      e.preventDefault();
      const finePaid = Number(this.finePaid.value) || 0;
      r.status = 'returned';
      r.returnDate = today;
      r.receivedBy = session.name;
      r.finePaid = finePaid;
      dbSet('borrowings', recs);
      // Availability = quantity - active borrowings, so it updates automatically
      toast(fine > 0
        ? 'Return recorded. Fine $' + fine.toFixed(2) + (finePaid >= fine ? ' collected.' : ' still outstanding.')
        : 'Return recorded. Availability updated.', 'success');
      closeModal();
      location.reload();
    });
  }
})();
