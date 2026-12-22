/* =========================================================
   overdue.js — Overdue books: student info, dates, overdue
   days and live fine amounts, with search and totals
   ========================================================= */

(function () {
  const session = requireRole(['Administrator', 'Librarian']);
  if (!session) return;
  initShell('overdue');
  initUtils();

  const content = document.getElementById('pageContent');
  /* Use merged settings so fine rate is always current */
  const legacy   = getSettings();
  const dbu      = getDbuSettings();
  const settings = {
    dailyFine: dbu.finePerDay != null ? dbu.finePerDay : (legacy.dailyFine || 0.5)
  };
  const books = getBooks(), students = getStudents();
  const bookTitle = id => (books.find(b => b.id === id) || {}).title || '—';
  const studentName = id => (students.find(s => s.id === id) || {}).name || '—';
  let q = '';

  content.innerHTML = `
    <div class="page-head">
      <div>
        <h2>Overdue Books</h2>
        <div class="sub" id="overdueSummary"></div>
      </div>
      <div class="actions">
        <button class="btn btn-secondary no-print" onclick="window.print()">Print List</button>
      </div>
    </div>
    <div class="page-toolbar no-print">
      <div class="search-box">${ICONS.search}<input type="text" id="odSearch" placeholder="Search by student or book…" /></div>
    </div>
    <div class="table-card">
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr>
            <th>Student Name</th><th>Student ID</th><th>Book Title</th>
            <th>Borrowing Date</th><th>Expected Return</th><th>Overdue Days</th><th>Fine Amount</th><th>Contact</th>
          </tr></thead>
          <tbody id="odTableBody"></tbody>
        </table>
      </div>
    </div>`;

  function overdueRecords() {
    return getBorrowings()
      .filter(r => r.status === 'active' && borrowingStatus(r).overdue > 0)
      .sort((a, b) => borrowingStatus(b).overdue - borrowingStatus(a).overdue);
  }

  const tbody = document.getElementById('odTableBody');

  function render() {
    let recs = overdueRecords();
    if (q) {
      const lq = q.toLowerCase();
      recs = recs.filter(r =>
        studentName(r.studentId).toLowerCase().includes(lq) ||
        r.studentId.toLowerCase().includes(lq) ||
        bookTitle(r.bookId).toLowerCase().includes(lq));
    }
    const totalFine = recs.reduce((s, r) => s + borrowingStatus(r).fine, 0);
    document.getElementById('overdueSummary').textContent =
      recs.length + ' overdue record(s) · $' + totalFine.toFixed(2) + ' total fines (at $' + settings.dailyFine.toFixed(2) + '/day)';

    if (!recs.length) {
      tbody.innerHTML = `<tr><td colspan="8"><div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="M22 4L12 14.01l-3-3"/></svg>
        <p>No overdue books. Everything is on time!</p></div></td></tr>`;
      return;
    }
    tbody.innerHTML = recs.map(r => {
      const st = borrowingStatus(r);
      const s = students.find(x => x.id === r.studentId) || {};
      return `<tr>
        <td><strong>${esc(studentName(r.studentId))}</strong></td>
        <td>${esc(r.studentId)}</td>
        <td>${esc(bookTitle(r.bookId))}</td>
        <td>${fmtDate(r.borrowDate)}</td>
        <td>${fmtDate(r.dueDate)}</td>
        <td><span class="badge badge-danger">${st.overdue} day(s)</span></td>
        <td><strong class="text-danger">$${st.fine.toFixed(2)}</strong></td>
        <td><small class="text-muted">${esc(s.email || '—')}<br>${esc(s.phone || '—')}</small></td>
      </tr>`;
    }).join('');
  }
  render();

  document.getElementById('odSearch').addEventListener('input', e => { q = e.target.value.trim(); render(); });
})();
