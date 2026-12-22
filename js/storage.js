/* =========================================================
   storage.js - Data layer: LocalStorage persistence, seed
   data, and reusable CRUD helpers for all entities.
   ========================================================= */

const STORAGE_KEYS = {
  books: 'lms_books',
  students: 'lms_students',
  librarians: 'lms_librarians',
  borrowings: 'lms_borrowings',
  users: 'lms_users',
  settings: 'lms_settings',
  session: 'lms_session'
};

/* ---------- Generic helpers ---------- */

// Read a collection from LocalStorage (returns [] if missing)
function dbGet(key) {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS[key] || key);
    return raw ? JSON.parse(raw) : [];
  } catch (e) {
    console.error('dbGet failed for ' + key, e);
    return [];
  }
}

// Save a collection to LocalStorage
function dbSet(key, value) {
  localStorage.setItem(STORAGE_KEYS[key] || key, JSON.stringify(value));
}

// Generate a simple unique id
function genId(prefix) {
  return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

// Format a date string (yyyy-mm-dd) nicely
function fmtDate(d) {
  if (!d) return '-';
  const dt = new Date(d);
  if (isNaN(dt)) return d;
  return dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

// Days between two dates (positive when date2 > date1)
function daysBetween(date1, date2) {
  const a = new Date(date1), b = new Date(date2);
  return Math.floor((b - a) / 86400000);
}

// Escape HTML to prevent injection when rendering user data
function esc(str) {
  return String(str == null ? '' : str)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}

/* ---------- Settings ---------- */

function getSettings() {
  const defaults = {
    libraryName: 'Debre Berhan University Library',
    libraryEmail: 'library@dbu.edu.et',
    libraryPhone: '+1 (555) 234-5678',
    libraryAddress: '1200 University Ave, Springfield',
    borrowingDays: 14,       // default borrowing duration
    dailyFine: 0.5,          // fine per overdue day
    maxBooksPerStudent: 3
  };
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.settings);
    const legacy = raw ? Object.assign({}, defaults, JSON.parse(raw)) : Object.assign({}, defaults);

    // Also merge from dbuLibrarySettings (the richer settings store),
    // so borrowingStatus() and overdue calculations always use the latest values.
    const dbuRaw = localStorage.getItem('dbuLibrarySettings');
    if (dbuRaw) {
      const dbu = JSON.parse(dbuRaw);
      if (dbu.loanPeriod)   legacy.borrowingDays      = dbu.loanPeriod;
      if (dbu.finePerDay != null) legacy.dailyFine     = dbu.finePerDay;
      if (dbu.maxBooks)     legacy.maxBooksPerStudent  = dbu.maxBooks;
      if (dbu.libraryName)  legacy.libraryName         = dbu.libraryName;
      if (dbu.libraryEmail) legacy.libraryEmail        = dbu.libraryEmail;
    }
    return legacy;
  } catch (e) {
    return defaults;
  }
}

function saveSettings(s) {
  localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(s));
}

/* ---------- Borrowing helpers ---------- */

// A borrowing record: { id, studentId, bookId, borrowDate, dueDate, returnDate (null if active), status: 'active'|'returned', issuedBy }

function getBorrowings() { return dbGet('borrowings'); }
function getBooks() { return dbGet('books'); }
function getStudents() { return dbGet('students'); }
function getLibrarians() { return dbGet('librarians'); }

// Compute overdue days and fine for a borrowing record
function borrowingStatus(rec) {
  const settings = getSettings();
  const today = new Date().toISOString().slice(0, 10);
  if (rec.status === 'returned') {
    // if returned late, compute based on return date
    const late = daysBetween(rec.dueDate, rec.returnDate);
    return { overdue: late > 0 ? late : 0, fine: late > 0 ? +(late * settings.dailyFine).toFixed(2) : 0, returnedLate: late > 0 };
  }
  const late = daysBetween(rec.dueDate, today);
  return { overdue: late > 0 ? late : 0, fine: late > 0 ? +(late * settings.dailyFine).toFixed(2) : 0 };
}

// Available copies for a book (quantity minus active borrowings)
function availableCopies(bookId) {
  const book = getBooks().find(b => b.id === bookId);
  if (!book) return 0;
  const active = getBorrowings().filter(r => r.bookId === bookId && r.status === 'active').length;
  return Math.max(0, book.quantity - active);
}

/* ---------- Seed data ---------- */

function seedData() {
  if (localStorage.getItem(STORAGE_KEYS.users)) return; // already seeded

  const today = new Date();
  const iso = d => d.toISOString().slice(0, 10);
  const daysAgo = n => { const d = new Date(today); d.setDate(d.getDate() - n); return iso(d); };
  const daysAhead = n => { const d = new Date(today); d.setDate(d.getDate() + n); return iso(d); };

  // Users: 1 admin + 3 librarians (password: pass123 for all, stored plain for demo)
  const users = [
    { id: 'u_admin', username: 'admin', email: 'admin@dbu.edu.et', password: 'admin123', role: 'Administrator', name: 'Dr. Sarah Collins' },
    { id: 'u_lib1', username: 'jdoe', email: 'jdoe@dbu.edu.et', password: 'pass123', role: 'Librarian', name: 'John Doe', librarianId: 'L-001' },
    { id: 'u_lib2', username: 'mgray', email: 'mgray@dbu.edu.et', password: 'pass123', role: 'Librarian', name: 'Mary Gray', librarianId: 'L-002' },
    { id: 'u_lib3', username: 'akhan', email: 'akhan@dbu.edu.et', password: 'pass123', role: 'Librarian', name: 'Ahmed Khan', librarianId: 'L-003' }
  ];

  const categories = ['Computer Science', 'Mathematics', 'Physics', 'Literature', 'History', 'Biology', 'Chemistry', 'Engineering', 'Philosophy', 'Economics'];
  const bookDefs = [
    ['978-0134685991', 'Clean Code', 'Robert C. Martin', 'Computer Science', 'Prentice Hall', 2008, 5, 'clean-code.jpg'],
    ['978-0201616224', 'The Pragmatic Programmer', 'Andrew Hunt', 'Computer Science', 'Addison-Wesley', 1999, 4, 'pragmatic.jpg'],
    ['978-0262033848', 'Introduction to Algorithms', 'Thomas H. Cormen', 'Computer Science', 'MIT Press', 2009, 6, 'algorithms.jpg'],
    ['978-0596000271', 'Learning Python', 'Mark Lutz', 'Computer Science', "O'Reilly Media", 2013, 3, 'python.jpg'],
    ['978-0132350884', 'Clean Architecture', 'Robert C. Martin', 'Computer Science', 'Prentice Hall', 2017, 2, 'architecture.jpg'],
    ['978-0078035769', 'Calculus: Early Transcendentals', 'James Stewart', 'Mathematics', 'McGraw-Hill', 2015, 7, 'calculus.jpg'],
    ['978-0321884077', 'Linear Algebra and Its Applications', 'David C. Lay', 'Mathematics', 'Pearson', 2011, 4, 'linear-algebra.jpg'],
    ['978-0133936651', 'University Physics', 'Hugh D. Young', 'Physics', 'Pearson', 2016, 5, 'physics.jpg'],
    ['978-0544003415', 'A Brief History of Time', 'Stephen Hawking', 'Physics', 'Houghton Mifflin', 1998, 3, 'brief-history.jpg'],
    ['978-0141439518', 'Pride and Prejudice', 'Jane Austen', 'Literature', 'Penguin Classics', 2002, 4, 'pride.jpg'],
    ['978-0451524935', '1984', 'George Orwell', 'Literature', 'Signet Classic', 1961, 6, '1984.jpg'],
    ['978-0060935467', 'To Kill a Mockingbird', 'Harper Lee', 'Literature', 'Harper Perennial', 2002, 3, 'mockingbird.jpg'],
    ['978-0143105982', 'Sapiens: A Brief History', 'Yuval Noah Harari', 'History', 'Penguin', 2015, 5, 'sapiens.jpg'],
    ['978-0062315007', 'The Guns of August', 'Barbara Tuchman', 'History', 'Presidio Press', 1994, 2, 'guns-august.jpg'],
    ['978-0321767412', 'Campbell Biology', 'Lisa A. Urry', 'Biology', 'Pearson', 2016, 6, 'biology.jpg'],
    ['978-0471280621', 'Silent Spring', 'Rachel Carson', 'Biology', 'Houghton Mifflin', 2002, 2, 'silent-spring.jpg'],
    ['978-0134292390', 'Organic Chemistry', 'Paula Yurkanis Bruice', 'Chemistry', 'Pearson', 2016, 4, 'organic-chem.jpg'],
    ['978-0134494392', 'Structures: Or Why Things Fall Down', 'J.E. Gordon', 'Engineering', 'Da Capo Press', 2003, 3, 'structures.jpg'],
    ['978-0674631510', 'The History of Western Philosophy', 'Bertrand Russell', 'Philosophy', 'Simon & Schuster', 1975, 3, 'western-phil.jpg'],
    ['978-0143110527', 'Thinking, Fast and Slow', 'Daniel Kahneman', 'Economics', 'Farrar, Straus', 2011, 5, 'thinking.jpg']
  ];

  const books = bookDefs.map((b, i) => ({
    id: 'B' + String(1001 + i),
    isbn: b[0], title: b[1], author: b[2], category: b[3],
    publisher: b[4], year: b[5], quantity: b[6], cover: b[7],
    addedDate: daysAgo(120 - i * 3)
  }));

  const studentDefs = [
    ['S-1001', 'Emma Watson', 'Computer Science', 'emma.w@uni.edu', '+1 555 010 2001', 'Female'],
    ['S-1002', 'Liam Carter', 'Mathematics', 'liam.c@uni.edu', '+1 555 010 2002', 'Male'],
    ['S-1003', 'Olivia Bennett', 'Physics', 'olivia.b@uni.edu', '+1 555 010 2003', 'Female'],
    ['S-1004', 'Noah Patel', 'Engineering', 'noah.p@uni.edu', '+1 555 010 2004', 'Male'],
    ['S-1005', 'Ava Rodriguez', 'Literature', 'ava.r@uni.edu', '+1 555 010 2005', 'Female'],
    ['S-1006', 'Ethan Brooks', 'Biology', 'ethan.b@uni.edu', '+1 555 010 2006', 'Male'],
    ['S-1007', 'Sophia Kim', 'Chemistry', 'sophia.k@uni.edu', '+1 555 010 2007', 'Female'],
    ['S-1008', 'Mason Reed', 'Economics', 'mason.r@uni.edu', '+1 555 010 2008', 'Male'],
    ['S-1009', 'Isabella Cruz', 'History', 'isabella.c@uni.edu', '+1 555 010 2009', 'Female'],
    ['S-1010', 'Lucas Meyer', 'Philosophy', 'lucas.m@uni.edu', '+1 555 010 2010', 'Male']
  ];

  const students = studentDefs.map((s, i) => ({
    id: s[0], name: s[1], department: s[2], email: s[3], phone: s[4],
    gender: s[5], registered: daysAgo(90 - i * 5)
  }));

  const librarians = [
    { id: 'L-001', name: 'John Doe', email: 'jdoe@dbu.edu.et', phone: '+1 555 100 001', shift: 'Morning', joined: daysAgo(400), userId: 'u_lib1' },
    { id: 'L-002', name: 'Mary Gray', email: 'mgray@dbu.edu.et', phone: '+1 555 100 002', shift: 'Afternoon', joined: daysAgo(320), userId: 'u_lib2' },
    { id: 'L-003', name: 'Ahmed Khan', email: 'akhan@dbu.edu.et', phone: '+1 555 100 003', shift: 'Evening', joined: daysAgo(150), userId: 'u_lib3' }
  ];

  // 10 borrowing records: 6 active (2 overdue), 4 returned
  const borrowings = [
    // Active, on time
    { id: 'BR-1001', studentId: 'S-1001', bookId: 'B1001', borrowDate: daysAgo(3), dueDate: daysAhead(11), returnDate: null, status: 'active', issuedBy: 'John Doe' },
    { id: 'BR-1002', studentId: 'S-1002', bookId: 'B1006', borrowDate: daysAgo(5), dueDate: daysAhead(9), returnDate: null, status: 'active', issuedBy: 'Mary Gray' },
    { id: 'BR-1003', studentId: 'S-1005', bookId: 'B1010', borrowDate: daysAgo(2), dueDate: daysAhead(12), returnDate: null, status: 'active', issuedBy: 'Ahmed Khan' },
    { id: 'BR-1004', studentId: 'S-1003', bookId: 'B1009', borrowDate: daysAgo(6), dueDate: daysAhead(8), returnDate: null, status: 'active', issuedBy: 'John Doe' },
    // Active, overdue
    { id: 'BR-1005', studentId: 'S-1004', bookId: 'B1003', borrowDate: daysAgo(25), dueDate: daysAgo(11), returnDate: null, status: 'active', issuedBy: 'Mary Gray' },
    { id: 'BR-1006', studentId: 'S-1007', bookId: 'B1017', borrowDate: daysAgo(30), dueDate: daysAgo(16), returnDate: null, status: 'active', issuedBy: 'Ahmed Khan' },
    // Returned
    { id: 'BR-1007', studentId: 'S-1001', bookId: 'B1002', borrowDate: daysAgo(40), dueDate: daysAgo(26), returnDate: daysAgo(24), status: 'returned', issuedBy: 'John Doe', receivedBy: 'Mary Gray', finePaid: 1 },
    { id: 'BR-1008', studentId: 'S-1006', bookId: 'B1015', borrowDate: daysAgo(35), dueDate: daysAgo(21), returnDate: daysAgo(20), status: 'returned', issuedBy: 'Mary Gray', receivedBy: 'John Doe', finePaid: 0 },
    { id: 'BR-1009', studentId: 'S-1009', bookId: 'B1013', borrowDate: daysAgo(50), dueDate: daysAgo(36), returnDate: daysAgo(37), status: 'returned', issuedBy: 'Ahmed Khan', receivedBy: 'Ahmed Khan', finePaid: 0 },
    { id: 'BR-1010', studentId: 'S-1010', bookId: 'B1019', borrowDate: daysAgo(28), dueDate: daysAgo(14), returnDate: daysAgo(9), status: 'returned', issuedBy: 'John Doe', receivedBy: 'Mary Gray', finePaid: 2.5 }
  ];

  dbSet('users', users);
  dbSet('books', books);
  dbSet('students', students);
  dbSet('librarians', librarians);
  dbSet('borrowings', borrowings);
  saveSettings(getSettings());
}

// Run seeding on every page load (idempotent)
seedData();

/* ---------- Branding migration (GVU -> DBU) ----------
   Updates data that was seeded/persisted in the browser
   under the previous university name, so existing users
   see the new Debre Berhan University branding. Runs once. */
function migrateBranding() {
  if (localStorage.getItem('lms_dbu_rebrand')) return;
  try {
    // Users + librarians: update email domains
    ['users', 'librarians'].forEach(key => {
      const list = dbGet(key);
      let changed = false;
      list.forEach(u => {
        if (typeof u.email === 'string' && u.email.indexOf('greenvalley.edu') !== -1) {
          u.email = u.email.replace('greenvalley.edu', 'dbu.edu.et'); changed = true;
        }
      });
      if (changed) dbSet(key, list);
    });
    // Settings: update library name/contact if still the old default
    const s = getSettings();
    if (/Green Valley/i.test(s.libraryName) || /greenvalley/i.test(s.libraryEmail)) {
      s.libraryName = 'Debre Berhan University Library';
      s.libraryEmail = 'library@dbu.edu.et';
      saveSettings(s);
    }
  } catch (e) { console.warn('branding migration skipped', e); }
  localStorage.setItem('lms_dbu_rebrand', '1');
}
migrateBranding();
