/* =========================================================
   borrowing.js — Issue books to students, view borrowing
   records, enforce availability and per-student limits.
   Loan period and max-books come from dbuLibrarySettings.
   ========================================================= */

(function () {
  const session = requireRole(['Administrator', 'Librarian']);
  if (!session) return;
  initShell('borrowing');
  initUtils();

  const content = document.getElementById('pageContent');

  /* Merge both settings stores so the page always shows current values */
  function liveSettings() {
    const legacy = getSettings();
    const dbu    = getDbuSettings();
    return {
      // Use != null checks so a saved value of 0 is honoured (0 is valid for finePerDay)
      borrowingDays:      (dbu.loanPeriod      != null && dbu.loanPeriod      > 0) ? dbu.loanPeriod      : (legacy.borrowingDays      || 14),
      dailyFine:          (dbu.finePerDay      != null)                             ? dbu.finePerDay      : (legacy.dailyFine          ?? 0.5),
      maxBooksPerStudent: (dbu.maxBooks        != null && dbu.maxBooks        > 0) ? dbu.maxBooks        : (legacy.maxBooksPerStudent  || 3)
    };
  }
  const settings = liveSettings();
  const today = new Date().toISOString().slice(0, 10);

  content.innerHTML = `
    <div class="page-head">
      <div>
        <h2>Book Borrowing</h2>
        <div class="sub">Borrowing duration: ${settings.borrowingDays} days · Late fine: $${settings.dailyFine.toFixed(2)}/day</div>
      </div>
      <div class="actions"><button class="btn btn-primary" id="issueBtn">${ICONS.plus} Issue a Book</button></div>
    </div>
    <div class="page-toolbar">
      <div class="search-box">${ICONS.search}<input type="text" id="brSearch" placeholder="Search by student, book, or record ID…" /></div>
      <select class="filter-select" id="brStatus">
        <option value="active">Active Only</option>
        <option value="returned">Returned Only</option>
        <option value="all">All Records</option>
      </select>
    </div>
    <div class="table-card">
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr>
            <th>Record</th><th>Student</th><th>Book</th><th>Borrowed</th>
            <th>Due Date</th><th>Issued By</th><th>Status</th>
          </tr></thead>
          <tbody id="brTableBody"></tbody>
        </table>
      </div>
    </div>`;

  const tbody = document.getElementById('brTableBody');
  let q = '', statusFilter = 'active';
  const books = getBooks(), students = getStudents();
  const bookTitle = id => (books.find(b => b.id === id) || {}).title || '—';
  const studentName = id => (students.find(s => s.id === id) || {}).name || '—';

  function render() {
    let recs = getBorrowings().slice().sort((a, b) => b.borrowDate.localeCompare(a.borrowDate));
    if (statusFilter !== 'all') recs = recs.filter(r => r.status === statusFilter);
    if (q) {
      const lq = q.toLowerCase();
      recs = recs.filter(r =>
        r.id.toLowerCase().includes(lq) || studentName(r.studentId).toLowerCase().includes(lq) ||
        r.studentId.toLowerCase().includes(lq) || bookTitle(r.bookId).toLowerCase().includes(lq));
    }
    if (!recs.length) {
      tbody.innerHTML = '<tr><td colspan="7"><div class="empty-state"><p>No borrowing records found.</p></div></td></tr>';
      return;
    }
    tbody.innerHTML = recs.map(r => {
      const st = borrowingStatus(r);
      const status = r.status === 'returned'
        ? (st.returnedLate ? '<span class="badge badge-warning">Returned Late</span>' : '<span class="badge badge-success">Returned</span>')
        : (st.overdue > 0 ? `<span class="badge badge-danger">Overdue ${st.overdue}d · $${st.fine.toFixed(2)}</span>` : '<span class="badge badge-info">Active</span>');
      return `<tr>
        <td><strong>${r.id}</strong></td>
        <td>${esc(studentName(r.studentId))}<br><small class="text-muted">${esc(r.studentId)}</small></td>
        <td>${esc(bookTitle(r.bookId))}<br><small class="text-muted">${esc(r.bookId)}</small></td>
        <td>${fmtDate(r.borrowDate)}</td>
        <td>${fmtDate(r.dueDate)}</td>
        <td>${esc(r.issuedBy || '—')}</td>
        <td>${status}</td>
      </tr>`;
    }).join('');
  }
  render();

  document.getElementById('brSearch').addEventListener('input', e => { q = e.target.value.trim(); render(); });
  document.getElementById('brStatus').addEventListener('change', e => { statusFilter = e.target.value; render(); });
  document.getElementById('issueBtn').addEventListener('click', openIssueForm);

  /* ---------- Issue a book ---------- */
  function openIssueForm() {
    const availBooks = getBooks().filter(b => availableCopies(b.id) > 0);
    if (!availBooks.length) { toast('No books are currently available to borrow.', 'warning'); return; }

    const due = new Date();
    due.setDate(due.getDate() + settings.borrowingDays);
    const dueStr = due.toISOString().slice(0, 10);

    const html = `
      <form id="issueForm" novalidate>
        <div class="form-group"><label>Student *</label>
          <select name="studentId" id="f_student">
            <option value="">— Select student —</option>
            ${getStudents().map(s => `<option value="${esc(s.id)}">${esc(s.id)} — ${esc(s.name)} (${esc(s.department)})</option>`).join('')}
          </select><div class="form-error" id="e_student">Please select a student</div>
        </div>
        <div class="form-group"><label>Book (only available titles shown) *</label>
          <select name="bookId" id="f_book">
            <option value="">— Select book —</option>
            ${availBooks.map(b => `<option value="${esc(b.id)}">${esc(b.title)} — ${esc(b.author)} (${availableCopies(b.id)} available)</option>`).join('')}
          </select><div class="form-error" id="e_book">Please select a book</div>
        </div>
        <div class="form-row">
          <div class="form-group"><label>Borrowing Date</label><input name="borrowDate" id="f_bd" type="date" value="${today}" /></div>
          <div class="form-group"><label>Return Due Date *</label><input name="dueDate" id="f_dd" type="date" value="${dueStr}" /><div class="form-error" id="e_dd">Due date must be after the borrowing date</div></div>
        </div>
        <p class="text-muted" style="font-size:12.5px">A student may borrow up to ${settings.maxBooksPerStudent} books at a time. Fines of $${settings.dailyFine.toFixed(2)} apply per late day.</p>
        <div class="form-actions">
          <button type="button" class="btn btn-secondary" id="cancelIssue">Cancel</button>
          <button type="submit" class="btn btn-primary">Issue Book</button>
        </div>
      </form>`;

    openModal('Issue Book to Student', html);
    document.getElementById('cancelIssue').addEventListener('click', closeModal);

    document.getElementById('issueForm').addEventListener('submit', function (e) {
      e.preventDefault();
      const data = readForm(this);
      let ok = true;
      const show = f => document.getElementById('e_' + f).classList.add('show');
      ['student', 'book', 'dd'].forEach(f => document.getElementById('e_' + f).classList.remove('show'));

      if (!data.studentId) { show('student'); ok = false; }
      if (!data.bookId) { show('book'); ok = false; }
      if (!data.dueDate || data.dueDate <= (data.borrowDate || today)) { show('dd'); ok = false; }
      if (!ok) return;

      // Guard: availability may have changed
      if (availableCopies(data.bookId) <= 0) { toast('No copies of this book are available right now.', 'danger'); return; }

      // Guard: per-student limit
      const activeForStudent = getBorrowings().filter(r => r.studentId === data.studentId && r.status === 'active').length;
      if (activeForStudent >= settings.maxBooksPerStudent) {
        toast('This student already has ' + activeForStudent + ' books out (limit ' + settings.maxBooksPerStudent + ').', 'warning');
        return;
      }

      // Guard: same book already borrowed by the student
      if (getBorrowings().some(r => r.studentId === data.studentId && r.bookId === data.bookId && r.status === 'active')) {
        toast('This student already has this book checked out.', 'warning');
        return;
      }

      const recs = getBorrowings();
      const id = 'BR-' + (1001 + recs.length + Math.floor(Math.random() * 90));
      recs.push({
        id, studentId: data.studentId, bookId: data.bookId,
        borrowDate: data.borrowDate || today, dueDate: data.dueDate,
        returnDate: null, status: 'active',
        issuedBy: session.name
      });
      dbSet('borrowings', recs);
      toast('Book issued successfully. ' + studentName(data.studentId) + ' received "' + bookTitle(data.bookId) + '"');
      closeModal();
      location.reload();
    });
  }
})();
