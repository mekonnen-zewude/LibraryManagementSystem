/* =========================================================
   reports.js — Reports with date filters, summary stats,
   top borrowers, category breakdown, printable output
   ========================================================= */

(function () {
  const session = requireRole(['Administrator']);
  if (!session) return;
  initShell('reports');
  initUtils();

  const content = document.getElementById('pageContent');
  const books = getBooks(), students = getStudents();
  const settings = getSettings();
  const bookTitle = id => (books.find(b => b.id === id) || {}).title || '—';
  const studentName = id => (students.find(s => s.id === id) || {}).name || '—';

  const today = new Date().toISOString().slice(0, 10);
  const monthAgo = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);

  let range = { from: monthAgo, to: today };

  content.innerHTML = `
    <div class="page-head">
      <div><h2>Library Reports</h2><div class="sub">Filter by date and print</div></div>
      <div class="actions">
        <button class="btn btn-secondary no-print" onclick="window.print()">Print Report</button>
      </div>
    </div>
    <div class="page-toolbar no-print">
      <div class="form-group" style="margin:0"><label>From</label><input type="date" id="repFrom" value="${range.from}" /></div>
      <div class="form-group" style="margin:0"><label>To</label><input type="date" id="repTo" value="${range.to}" /></div>
      <button class="btn btn-primary" id="applyRange">Apply</button>
      <button class="btn btn-secondary" id="resetRange">Last 30 Days</button>
    </div>
    <div id="reportBody"></div>`;

  function inRange(dateStr) {
    return (!range.from || dateStr >= range.from) && (!range.to || dateStr <= range.to);
  }

  function render() {
    const all = getBorrowings();
    const borrowings = all.filter(r => inRange(r.borrowDate));
    const returns = all.filter(r => r.status === 'returned' && r.returnDate && inRange(r.returnDate));
    const overdue = all.filter(r => r.status === 'active' && borrowingStatus(r).overdue > 0);

    const active = all.filter(r => r.status === 'active');
    const totalCopies = books.reduce((s, b) => s + b.quantity, 0);
    const totalFines = overdue.reduce((s, r) => s + borrowingStatus(r).fine, 0);
    const finesCollected = all.filter(r => r.status === 'returned' && r.finePaid > 0)
      .reduce((s, r) => s + (r.finePaid || 0), 0);

    /* Top borrowers in range */
    const byStudent = {};
    borrowings.forEach(r => { byStudent[r.studentId] = (byStudent[r.studentId] || 0) + 1; });
    const topBorrowers = Object.keys(byStudent)
      .map(id => ({ id, n: byStudent[id] }))
      .sort((a, b) => b.n - a.n).slice(0, 10);

    /* Category breakdown (all time) */
    const byCat = {};
    books.forEach(b => { byCat[b.category] = (byCat[b.category] || 0) + 1; });
    const catRows = Object.keys(byCat).sort((a, b) => byCat[b] - byCat[a]).map(c =>
      `<tr><td>${esc(c)}</td><td>${byCat[c]} titles</td><td><div class="bar-track" style="max-width:220px;height:10px;background:#F1F5F9;border-radius:5px"><div style="width:${(byCat[c] / books.length) * 100}%;height:100%;background:var(--secondary);border-radius:5px"></div></div></td></tr>`).join('');

    const activityRows = borrowings.slice().sort((a, b) => b.borrowDate.localeCompare(a.borrowDate)).slice(0, 15).map(r => {
      const st = borrowingStatus(r);
      const status = r.status === 'returned'
        ? (st.returnedLate ? '<span class="badge badge-warning">Late</span>' : '<span class="badge badge-success">On time</span>')
        : (st.overdue > 0 ? '<span class="badge badge-danger">Overdue</span>' : '<span class="badge badge-info">Active</span>');
      return `<tr>
        <td>${r.id}</td>
        <td>${esc(studentName(r.studentId))}</td>
        <td>${esc(bookTitle(r.bookId))}</td>
        <td>${fmtDate(r.borrowDate)}</td>
        <td>${r.returnDate ? fmtDate(r.returnDate) : '—'}</td>
        <td>${status}</td>
      </tr>`;
    }).join('');

    document.getElementById('reportBody').innerHTML = `
      <div class="report-summary">
        <div class="report-box"><h4>${books.length}</h4><span>Total Books</span></div>
        <div class="report-box" style="border-color:#16A34A"><h4>${totalCopies - active.length}</h4><span>Available Books</span></div>
        <div class="report-box" style="border-color:#2563EB"><h4>${active.length}</h4><span>Borrowed Books</span></div>
        <div class="report-box" style="border-color:#8B5CF6"><h4>${returns.length}</h4><span>Returned in Range</span></div>
        <div class="report-box" style="border-color:#DC2626"><h4>${overdue.length}</h4><span>Overdue Books</span></div>
      </div>

      <div class="grid-2">
        <div class="panel">
          <div class="panel-head"><h3>Borrowing Activity (${fmtDate(range.from)} → ${fmtDate(range.to)})</h3></div>
          <div class="panel-body no-pad"><div class="table-scroll" style="padding:0 10px">
            <table class="data-table">
              <thead><tr><th>Record</th><th>Student</th><th>Book</th><th>Borrowed</th><th>Returned</th><th>Status</th></tr></thead>
              <tbody>${activityRows || '<tr><td colspan="6" class="text-muted">No activity in this range.</td></tr>'}</tbody>
            </table>
          </div></div>
        </div>

        <div>
          <div class="panel">
            <div class="panel-head"><h3>Top Borrowers in Range</h3></div>
            <div class="panel-body no-pad"><div class="table-scroll" style="padding:0 10px">
              <table class="data-table">
                <thead><tr><th>Student</th><th>Department</th><th>Borrowed</th></tr></thead>
                <tbody>${topBorrowers.map(b => `<tr><td>${esc(studentName(b.id))}<br><small class="text-muted">${esc(b.id)}</small></td><td>${esc((students.find(s => s.id === b.id) || {}).department || '—')}</td><td><strong>${b.n}</strong></td></tr>`).join('') || '<tr><td colspan="3" class="text-muted">No borrowing in range.</td></tr>'}</tbody>
              </table>
            </div></div>
          </div>

          <div class="panel">
            <div class="panel-head"><h3>Fines</h3></div>
            <div class="panel-body">
              <div class="detail-grid">
                <div class="detail-item"><label>Outstanding Fines</label><span class="text-danger">$${totalFines.toFixed(2)}</span></div>
                <div class="detail-item"><label>Fines Collected</label><span class="text-success">$${finesCollected.toFixed(2)}</span></div>
                <div class="detail-item"><label>Daily Rate</label><span>$${settings.dailyFine.toFixed(2)}</span></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div class="panel">
        <div class="panel-head"><h3>Books by Category</h3></div>
        <div class="panel-body no-pad"><div class="table-scroll" style="padding:0 10px">
          <table class="data-table"><thead><tr><th>Category</th><th>Count</th><th>Share</th></tr></thead><tbody>${catRows}</tbody></table>
        </div></div>
      </div>`;
  }
  render();

  document.getElementById('applyRange').addEventListener('click', () => {
    const f = document.getElementById('repFrom').value, t = document.getElementById('repTo').value;
    if (f && t && f > t) { toast('"From" date must be before "To" date.', 'danger'); return; }
    range = { from: f, to: t };
    render();
    toast('Report updated.');
  });
  document.getElementById('resetRange').addEventListener('click', () => {
    document.getElementById('repFrom').value = monthAgo;
    document.getElementById('repTo').value = today;
    range = { from: monthAgo, to: today };
    render();
  });
})();
