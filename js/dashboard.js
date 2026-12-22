/* =========================================================
   dashboard.js — Administrator dashboard: live statistics,
   recent activity, new books, popular books and charts.
   Uses dbuLibrarySettings for library name & profile.
   ========================================================= */

(function () {
  const session = requireRole(['Administrator']);
  if (!session) return;
  initShell('dashboard');
  initUtils(); // apply theme / language / header profile

  const content = document.getElementById('pageContent');

  /* ----- live settings (merged from both settings stores) ----- */
  const appSettings = getSettings();       // storage.js (borrowing rules)
  const dbuSettings = getDbuSettings();    // utils.js (profile + appearance)

  // Library name: prefer the dbuSettings value (editable on settings page)
  const libraryName = dbuSettings.libraryName || appSettings.libraryName || 'Debre Berhan University Library';

  /* ----- compute live statistics from stored data ----- */
  function computeStats() {
    const books = getBooks();
    const borrowings = getBorrowings();
    const active = borrowings.filter(b => b.status === 'active');
    // Overdue = active borrowings whose due date is in the past
    const overdue = active.filter(b => borrowingStatus(b).overdue > 0);
    const totalCopies = books.reduce((s, b) => s + b.quantity, 0);
    const available = totalCopies - active.length;
    return {
      totalBooks: books.length,
      totalCopies,
      available,
      borrowed: active.length,
      students: getStudents().length,
      librarians: getLibrarians().length,
      overdue: overdue.length,   // matches Overdue page exactly
      returned: borrowings.length - active.length
    };
  }

  const s = computeStats();

  const statCards = `
  <div class="stats-grid">
    <div class="stat-card c-primary">
      <div class="stat-icon">${ICONS.books}</div>
      <div class="stat-info"><h3>${s.totalBooks}</h3><span>Total&nbsp;Books&nbsp;(${s.totalCopies}&nbsp;copies)</span></div>
    </div>
    <div class="stat-card c-success">
      <div class="stat-icon">${ICONS.dashboard}</div>
      <div class="stat-info"><h3>${s.available}</h3><span>Available Books</span></div>
    </div>
    <div class="stat-card c-info">
      <div class="stat-icon">${ICONS.borrowing}</div>
      <div class="stat-info"><h3>${s.borrowed}</h3><span>Borrowed Books</span></div>
    </div>
    <div class="stat-card c-purple">
      <div class="stat-icon">${ICONS.students}</div>
      <div class="stat-info"><h3>${s.students}</h3><span>Registered Students</span></div>
    </div>
    <div class="stat-card c-primary">
      <div class="stat-icon">${ICONS.librarians}</div>
      <div class="stat-info"><h3>${s.librarians}</h3><span>Total Librarians</span></div>
    </div>
    <div class="stat-card c-danger">
      <div class="stat-icon">${ICONS.overdue}</div>
      <div class="stat-info"><h3>${s.overdue}</h3><span>Overdue Books</span></div>
    </div>
  </div>`;

  /* ----- recent activity ----- */
  const books = getBooks(), students = getStudents();
  const bookTitle  = id => (books.find(b => b.id === id) || {}).title || 'Unknown';
  const studentName = id => (students.find(x => x.id === id) || {}).name || 'Unknown';

  const recent = getBorrowings()
    .slice()
    .sort((a, b) => (b.borrowDate + (b.returnDate || '')).localeCompare(a.borrowDate + (a.returnDate || '')))
    .slice(0, 6);

  const activityHTML = recent.map(r => {
    const st = borrowingStatus(r);
    let icon, cls, text;
    if (r.status === 'returned') {
      icon = ICONS.returns; cls = 'act-return';
      text = `${esc(studentName(r.studentId))} returned &ldquo;${esc(bookTitle(r.bookId))}&rdquo;` +
             (st.returnedLate ? ` (fine $${st.fine.toFixed(2)})` : '');
    } else if (st.overdue > 0) {
      icon = ICONS.overdue; cls = 'act-overdue';
      text = `${esc(studentName(r.studentId))} &mdash; &ldquo;${esc(bookTitle(r.bookId))}&rdquo; is ${st.overdue} day(s) overdue`;
    } else {
      icon = ICONS.borrowing; cls = 'act-borrow';
      text = `${esc(studentName(r.studentId))} borrowed &ldquo;${esc(bookTitle(r.bookId))}&rdquo;`;
    }
    return `<li>
      <div class="activity-icon ${cls}">${icon}</div>
      <div class="activity-main"><strong>${text}</strong><small>Issued by ${esc(r.issuedBy || '—')}</small></div>
      <div class="activity-side">${fmtDate(r.borrowDate)}</div>
    </li>`;
  }).join('');

  /* ----- recently added books ----- */
  const newBooks = books.slice().sort((a, b) => b.addedDate.localeCompare(a.addedDate)).slice(0, 5);
  const newBooksHTML = newBooks.map(b => `
    <tr>
      <td><div class="book-cover-thumb">${esc(b.title[0])}</div></td>
      <td><strong>${esc(b.title)}</strong><br><small class="text-muted">${esc(b.author)}</small></td>
      <td><span class="badge badge-info">${esc(b.category)}</span></td>
      <td>${availableCopies(b.id) > 0 ? '<span class="badge badge-success">Available</span>' : '<span class="badge badge-danger">All Out</span>'}</td>
    </tr>`).join('');

  /* ----- popular books (by total borrow count) ----- */
  const counts = {};
  getBorrowings().forEach(r => { counts[r.bookId] = (counts[r.bookId] || 0) + 1; });
  const popular = Object.keys(counts)
    .map(id => ({ book: books.find(b => b.id === id), n: counts[id] }))
    .filter(x => x.book)
    .sort((a, b) => b.n - a.n)
    .slice(0, 5);
  const popularHTML = popular.length ? popular.map((p, i) => `
    <li>
      <div class="popular-rank">${i + 1}</div>
      <div class="popular-info"><strong title="${esc(p.book.title)}">${esc(p.book.title)}</strong><small>${esc(p.book.author)}</small></div>
      <div class="popular-count">${p.n}× borrowed</div>
    </li>`).join('') : '<li class="text-muted" style="padding:14px 0">No borrowing data yet.</li>';

  /* ----- charts: category distribution (bars) + status donut ----- */
  const cats = {};
  books.forEach(b => { cats[b.category] = (cats[b.category] || 0) + 1; });
  const catEntries = Object.keys(cats).sort((a, b) => cats[b] - cats[a]).slice(0, 6);
  const catColors = ['#2563EB', '#16A34A', '#F59E0B', '#8B5CF6', '#0EA5E9', '#DC2626'];
  const maxCat = Math.max(1, ...catEntries.map(c => cats[c]));
  const barChart = `
    <div class="bar-chart">
      ${catEntries.map((c, i) => `
        <div class="bar-group">
          <div class="bar-value">${cats[c]}</div>
          <div class="bar-track"><div class="bar-fill" style="height:${(cats[c] / maxCat) * 100}%;background:${catColors[i]}"></div></div>
          <div class="bar-label">${esc(c.length > 14 ? c.slice(0, 12) + '…' : c)}</div>
        </div>`).join('')}
    </div>`;

  // Donut for book status
  const borrowed = s.borrowed, avail = s.available, over = s.overdue;
  const total = Math.max(1, borrowed + avail);
  const pAvail = (avail / total * 100).toFixed(1);
  const pBorr  = (borrowed / total * 100).toFixed(1);
  const pOver  = (over / total * 100).toFixed(1);
  const donut = `
    <div class="donut-wrap">
      <div class="donut" data-total="${total} copies" data-label="All Copies"
           style="background: conic-gradient(#16A34A 0 ${pAvail}%, #2563EB ${pAvail}% ${+pAvail + +pBorr}%, #DC2626 ${+pAvail + +pBorr}% 100%)"></div>
      <ul class="legend">
        <li><span class="swatch" style="background:#16A34A"></span> Available <b>${avail}</b></li>
        <li><span class="swatch" style="background:#2563EB"></span> Borrowed <b>${borrowed}</b></li>
        <li><span class="swatch" style="background:#DC2626"></span> Overdue <b>${over}</b></li>
      </ul>
    </div>`;

  content.innerHTML = `
    <div class="page-head">
      <div>
        <h2>${esc(libraryName)} Dashboard</h2>
        <div class="sub">Overview of library activity and statistics</div>
      </div>
    </div>
    ${statCards}
    <div class="grid-2">
      <div class="panel">
        <div class="panel-head">
          <h3>Recent Borrowing Activities</h3>
          <!-- "View all" links to the Borrowing page (Task 2.4) -->
          <a href="borrowing.html" class="btn btn-secondary btn-sm">View all</a>
        </div>
        <div class="panel-body"><ul class="activity-list">${activityHTML || '<li class="text-muted">No activity yet.</li>'}</ul></div>
      </div>
      <div class="panel">
        <div class="panel-head">
          <h3>Recently Added Books</h3>
          <!-- "View all" links to the Books page (Task 2.4) -->
          <a href="books.html" class="btn btn-secondary btn-sm">View all</a>
        </div>
        <div class="panel-body no-pad"><div class="table-scroll" style="padding:0 10px">
          <table class="data-table"><tbody>${newBooksHTML}</tbody></table>
        </div></div>
      </div>
    </div>
    <div class="grid-2">
      <div class="panel">
        <div class="panel-head"><h3>Books by Category</h3></div>
        <div class="panel-body">${barChart}</div>
      </div>
      <div class="panel">
        <div class="panel-head"><h3>Copy Status</h3></div>
        <div class="panel-body">${donut}</div>
      </div>
    </div>
    <div class="panel">
      <div class="panel-head"><h3>Most Popular Books</h3></div>
      <div class="panel-body"><ul class="popular-list">${popularHTML}</ul></div>
    </div>
  `;
})();
