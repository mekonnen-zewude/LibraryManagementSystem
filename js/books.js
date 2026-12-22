/* =========================================================
   books.js — Book management: add, edit, delete, search,
   category filter, details view, availability display
   ========================================================= */

(function () {
  const session = requireRole(['Administrator', 'Librarian']);
  if (!session) return;
  initShell('books');
  initUtils();

  const content = document.getElementById('pageContent');
  const isAdmin = session.role === 'Administrator';

  let filter = { q: '', category: '' };

  content.innerHTML = `
    <div class="page-head">
      <div>
        <h2>Book Management</h2>
        <div class="sub">${getBooks().length} titles in the catalog</div>
      </div>
      <div class="actions">
        <button class="btn btn-primary" id="addBookBtn">${ICONS.plus} Add New Book</button>
      </div>
    </div>
    <div class="page-toolbar">
      <div class="search-box">${ICONS.search}<input type="text" id="bookSearch" placeholder="Search by title, author, ISBN, ID…" /></div>
      <select class="filter-select" id="categoryFilter"><option value="">All Categories</option></select>
    </div>
    <div class="table-card">
      <div class="table-scroll">
        <table class="data-table">
          <thead><tr>
            <th>Cover</th><th>ID</th><th>Title / Author</th><th>ISBN</th><th>Category</th>
            <th>Year</th><th>Qty</th><th>Available</th><th>Status</th><th>Actions</th>
          </tr></thead>
          <tbody id="booksTableBody"></tbody>
        </table>
      </div>
    </div>`;

  const tbody = document.getElementById('booksTableBody');

  // Fill category filter
  const cats = [...new Set(getBooks().map(b => b.category))].sort();
  document.getElementById('categoryFilter').innerHTML =
    '<option value="">All Categories</option>' + cats.map(c => `<option value="${esc(c)}">${esc(c)}</option>`).join('');

  function render() {
    let books = getBooks();
    if (filter.category) books = books.filter(b => b.category === filter.category);
    if (filter.q) {
      const q = filter.q.toLowerCase();
      books = books.filter(b =>
        b.title.toLowerCase().includes(q) || b.author.toLowerCase().includes(q) ||
        b.isbn.toLowerCase().includes(q) || b.id.toLowerCase().includes(q));
    }
    if (!books.length) {
      tbody.innerHTML = `<tr><td colspan="10"><div class="empty-state">
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
        <p>No books match your search.</p></div></td></tr>`;
      return;
    }
    tbody.innerHTML = books.map(b => {
      const avail = availableCopies(b.id);
      return `<tr>
        <td><div class="book-cover-thumb" title="${esc(b.title)}">${esc(b.title[0])}</div></td>
        <td>${esc(b.id)}</td>
        <td><strong>${esc(b.title)}</strong><br><small class="text-muted">${esc(b.author)}</small></td>
        <td>${esc(b.isbn)}</td>
        <td><span class="badge badge-info">${esc(b.category)}</span></td>
        <td>${esc(b.year)}</td>
        <td>${b.quantity}</td>
        <td>${avail}</td>
        <td>${avail > 0 ? '<span class="badge badge-success">Available</span>' : '<span class="badge badge-danger">All Out</span>'}</td>
        <td style="white-space:nowrap">
          <button class="icon-btn" title="View details" data-view="${esc(b.id)}">${ICONS.eye}</button>
          <button class="icon-btn" title="Edit" data-edit="${esc(b.id)}">${ICONS.edit}</button>
          ${isAdmin ? `<button class="icon-btn" title="Delete" data-del="${esc(b.id)}" style="color:var(--danger)">${ICONS.trash}</button>` : ''}
        </td>
      </tr>`;
    }).join('');
  }

  render();

  document.getElementById('bookSearch').addEventListener('input', e => { filter.q = e.target.value.trim(); render(); });
  document.getElementById('categoryFilter').addEventListener('change', e => { filter.category = e.target.value; render(); });
  document.getElementById('addBookBtn').addEventListener('click', () => openBookForm(null));

  // Delegated actions
  tbody.addEventListener('click', e => {
    const btn = e.target.closest('button');
    if (!btn) return;
    const id = btn.dataset.view || btn.dataset.edit || btn.dataset.del;
    if (btn.dataset.view) viewBook(id);
    else if (btn.dataset.edit) openBookForm(id);
    else if (btn.dataset.del) deleteBook(id);
  });

  /* ---------- Add / edit modal ---------- */
  function openBookForm(bookId) {
    const b = bookId ? getBooks().find(x => x.id === bookId) : null;
    const catList = cats.length ? cats : ['Computer Science', 'Mathematics', 'Literature'];
    const html = `
      <form id="bookForm" novalidate>
        <div class="form-row">
          <div class="form-group"><label>ISBN</label><input name="isbn" id="f_isbn" type="text" value="${b ? esc(b.isbn) : ''}" placeholder="978-…" /></div>
          <div class="form-group"><label>Book ID</label><input name="id" id="f_id" type="text" value="${b ? esc(b.id) : ''}" placeholder="Auto (e.g. B1021)" ${b ? 'readonly' : ''} /></div>
        </div>
        <div class="form-group"><label>Book Title *</label><input name="title" id="f_title" type="text" value="${b ? esc(b.title) : ''}" placeholder="Enter book title" /><div class="form-error" id="e_title">Title is required</div></div>
        <div class="form-row">
          <div class="form-group"><label>Author *</label><input name="author" id="f_author" type="text" value="${b ? esc(b.author) : ''}" placeholder="Author name" /><div class="form-error" id="e_author">Author is required</div></div>
          <div class="form-group"><label>Category *</label>
            <select name="category" id="f_category">
              ${['Computer Science','Mathematics','Physics','Literature','History','Biology','Chemistry','Engineering','Philosophy','Economics', ...catList]
                .filter((v, i, a) => a.indexOf(v) === i).map(c => `<option value="${esc(c)}" ${b && b.category === c ? 'selected' : ''}>${esc(c)}</option>`).join('')}
            </select>
          </div>
        </div>
        <div class="form-row">
          <div class="form-group"><label>Publisher</label><input name="publisher" type="text" value="${b ? esc(b.publisher) : ''}" /></div>
          <div class="form-group"><label>Publication Year</label><input name="year" type="number" min="1000" max="2026" value="${b ? b.year : ''}" /></div>
          <div class="form-group"><label>Quantity *</label><input name="quantity" id="f_qty" type="number" min="1" value="${b ? b.quantity : 1}" /><div class="form-error" id="e_qty">Quantity must be at least 1</div></div>
        </div>
        <div class="form-group"><label>Cover Image URL (optional)</label><input name="cover" type="text" value="${b ? esc(b.cover && b.cover.startsWith('http') ? b.cover : '') : ''}" placeholder="https://…/cover.jpg" /></div>
        <div class="form-actions">
          <button type="button" class="btn btn-secondary" id="cancelBook">Cancel</button>
          <button type="submit" class="btn btn-primary">${b ? 'Save Changes' : 'Add Book'}</button>
        </div>
      </form>`;

    openModal(b ? 'Edit Book — ' + esc(b.title) : 'Add New Book', html);
    document.getElementById('cancelBook').addEventListener('click', closeModal);

    document.getElementById('bookForm').addEventListener('submit', function (e) {
      e.preventDefault();
      const data = readForm(this);
      let ok = true;
      ['title', 'author', 'qty'].forEach(f => document.getElementById('e_' + f).classList.remove('show'));
      if (!data.title) { document.getElementById('e_title').classList.add('show'); document.getElementById('f_title').classList.add('invalid'); ok = false; }
      if (!data.author) { document.getElementById('e_author').classList.add('show'); document.getElementById('f_author').classList.add('invalid'); ok = false; }
      if (!data.quantity || data.quantity < 1) { document.getElementById('e_qty').classList.add('show'); ok = false; }
      if (!ok) return;

      const books = getBooks();
      if (b) {
        // Don't allow reducing quantity below currently-borrowed count
        const active = getBorrowings().filter(r => r.bookId === b.id && r.status === 'active').length;
        if (data.quantity < active) { toast('Cannot set quantity below ' + active + ' (currently borrowed copies).', 'warning'); return; }
        Object.assign(b, data);
        dbSet('books', books);
        toast('Book updated successfully.');
      } else {
        let id = data.id || ('B' + (1001 + books.length + Math.floor(Math.random() * 900)));
        while (books.some(x => x.id === id)) id = 'B' + Date.now().toString().slice(-6);
        books.push(Object.assign({}, data, { id, addedDate: new Date().toISOString().slice(0, 10) }));
        dbSet('books', books);
        toast('Book added successfully.');
      }
      closeModal();
      render();
    });
  }

  /* ---------- Details modal ---------- */
  function viewBook(id) {
    const b = getBooks().find(x => x.id === id);
    if (!b) return;
    const avail = availableCopies(b.id);
    const cover = b.cover && String(b.cover).startsWith('http')
      ? `<img src="${esc(b.cover)}" alt="cover" onerror="this.remove()" />` : esc(b.title[0]);
    openModal('Book Details', `
      <div style="display:flex;gap:18px;align-items:flex-start;flex-wrap:wrap">
        <div class="book-cover-thumb" style="width:110px;height:158px;font-size:40px;border-radius:10px">${cover}</div>
        <div class="detail-grid" style="flex:1;min-width:200px">
          <div class="detail-item"><label>Book ID</label><span>${esc(b.id)}</span></div>
          <div class="detail-item"><label>ISBN</label><span>${esc(b.isbn)}</span></div>
          <div class="detail-item" style="grid-column:1/-1"><label>Title</label><span>${esc(b.title)}</span></div>
          <div class="detail-item"><label>Author</label><span>${esc(b.author)}</span></div>
          <div class="detail-item"><label>Publisher</label><span>${esc(b.publisher || '—')}</span></div>
          <div class="detail-item"><label>Category</label><span>${esc(b.category)}</span></div>
          <div class="detail-item"><label>Publication Year</label><span>${esc(b.year || '—')}</span></div>
          <div class="detail-item"><label>Total Quantity</label><span>${b.quantity}</span></div>
          <div class="detail-item"><label>Available Copies</label><span class="${avail ? 'text-success' : 'text-danger'}">${avail}</span></div>
          <div class="detail-item"><label>Added On</label><span>${fmtDate(b.addedDate)}</span></div>
        </div>
      </div>
      <div class="form-actions"><button class="btn btn-secondary" id="closeDetails">Close</button></div>
    `, { wide: true });
    document.getElementById('closeDetails').addEventListener('click', closeModal);
  }

  /* ---------- Delete with confirmation ---------- */
  function deleteBook(id) {
    const b = getBooks().find(x => x.id === id);
    if (!b) return;
    const active = getBorrowings().filter(r => r.bookId === id && r.status === 'active').length;
    if (active > 0) {
      toast('Cannot delete: ' + active + ' copy/copies are still borrowed.', 'danger');
      return;
    }
    confirmDialog('Delete Book', `Are you sure you want to permanently delete <strong>“${esc(b.title)}”</strong>? This cannot be undone.`, () => {
      dbSet('books', getBooks().filter(x => x.id !== id));
      toast('Book deleted.');
      render();
    });
  }
})();
