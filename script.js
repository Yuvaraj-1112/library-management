/**
 * BIBLIOTHECA — Library Management System
 * script.js — Main application logic
 * 
 * Modules:
 *  1. State & Storage
 *  2. Sample Data
 *  3. Navigation
 *  4. Dashboard
 *  5. Books Management
 *  6. Users (Members) Management
 *  7. Issue & Return System
 *  8. Transactions
 *  9. Overdue
 * 10. Modals & Forms
 * 11. Toast Notifications
 * 12. Search & Filter
 * 13. Export
 * 14. Theme Toggle
 * 15. Init
 */

/* ============================================================
   1. STATE & STORAGE
============================================================ */

const STORAGE_KEYS = {
  books:        'bib_books',
  users:        'bib_users',
  transactions: 'bib_transactions',
  issued:       'bib_issued',
};

// In-memory state (synced to localStorage)
let state = {
  books:        [],
  users:        [],
  transactions: [],
  issued:       [],  // active issues (pending return)
};

/** Load all state from localStorage */
function loadState() {
  Object.keys(STORAGE_KEYS).forEach(key => {
    const raw = localStorage.getItem(STORAGE_KEYS[key]);
    if (raw) state[key] = JSON.parse(raw);
  });
}

/** Save a specific slice of state */
function saveState(key) {
  localStorage.setItem(STORAGE_KEYS[key], JSON.stringify(state[key]));
}

/** Generate a unique ID */
function uid(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

/** Format a date string (YYYY-MM-DD) to readable form */
function formatDate(dateStr) {
  if (!dateStr) return '—';
  const d = new Date(dateStr + 'T00:00:00');
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

/** Today's date as YYYY-MM-DD */
function today() {
  return new Date().toISOString().split('T')[0];
}

/** Days overdue (negative means not overdue) */
function daysOverdue(dueDateStr) {
  const due  = new Date(dueDateStr + 'T00:00:00');
  const now  = new Date();
  now.setHours(0,0,0,0);
  return Math.floor((now - due) / 86400000);
}

/** Fine amount at ₹5/day */
const FINE_PER_DAY = 5;
function calcFine(dueDateStr) {
  const days = daysOverdue(dueDateStr);
  return days > 0 ? days * FINE_PER_DAY : 0;
}


/* ============================================================
   2. SAMPLE DATA
============================================================ */

function seedSampleData() {
  if (state.books.length > 0) return; // don't re-seed

  // Books
  const sampleBooks = [
    { id: uid('book'), title: 'The Great Gatsby',       author: 'F. Scott Fitzgerald', isbn: '978-0-7432-7356-5', category: 'Fiction',     qty: 4, available: 4 },
    { id: uid('book'), title: 'Sapiens',                author: 'Yuval Noah Harari',   isbn: '978-0-06-231609-7', category: 'Non-Fiction', qty: 3, available: 2 },
    { id: uid('book'), title: 'Atomic Habits',          author: 'James Clear',         isbn: '978-0-73521-129-2', category: 'Self-Help',   qty: 5, available: 3 },
    { id: uid('book'), title: 'A Brief History of Time',author: 'Stephen Hawking',     isbn: '978-0-55338-016-3', category: 'Science',     qty: 2, available: 2 },
    { id: uid('book'), title: 'Clean Code',             author: 'Robert C. Martin',    isbn: '978-0-13235-088-4', category: 'Technology',  qty: 3, available: 1 },
    { id: uid('book'), title: 'Thinking, Fast and Slow',author: 'Daniel Kahneman',     isbn: '978-0-37453-355-7', category: 'Philosophy',  qty: 2, available: 2 },
    { id: uid('book'), title: 'The Alchemist',          author: 'Paulo Coelho',        isbn: '978-0-06231-500-7', category: 'Fiction',     qty: 6, available: 5 },
    { id: uid('book'), title: 'Deep Work',              author: 'Cal Newport',         isbn: '978-1-45554-387-3', category: 'Self-Help',   qty: 3, available: 3 },
  ];

  // Users
  const sampleUsers = [
    { id: uid('usr'), memberId: 'MEM001', name: 'Priya Sharma',   email: 'priya@example.com',  phone: '9876543210', joinDate: '2024-01-15' },
    { id: uid('usr'), memberId: 'MEM002', name: 'Arjun Mehta',    email: 'arjun@example.com',  phone: '9123456780', joinDate: '2024-02-10' },
    { id: uid('usr'), memberId: 'MEM003', name: 'Sneha Pillai',   email: 'sneha@example.com',  phone: '9988776655', joinDate: '2024-03-05' },
    { id: uid('usr'), memberId: 'MEM004', name: 'Rohan Kapoor',   email: 'rohan@example.com',  phone: '9765432198', joinDate: '2024-04-20' },
    { id: uid('usr'), memberId: 'MEM005', name: 'Meera Iyer',     email: 'meera@example.com',  phone: '9654321087', joinDate: '2024-05-01' },
  ];

  state.books = sampleBooks;
  state.users = sampleUsers;

  // Sample issued books (some overdue)
  const yesterday = new Date(); yesterday.setDate(yesterday.getDate() - 1);
  const past14 = new Date(); past14.setDate(past14.getDate() - 14);
  const past3 = new Date(); past3.setDate(past3.getDate() - 3);

  const sampleIssued = [
    {
      id: uid('tx'),
      userId: state.users[0].id,
      bookId: state.books[1].id, // Sapiens
      issueDate: past14.toISOString().split('T')[0],
      dueDate:   past3.toISOString().split('T')[0],  // overdue
      status: 'issued',
    },
    {
      id: uid('tx'),
      userId: state.users[1].id,
      bookId: state.books[4].id, // Clean Code
      issueDate: past3.toISOString().split('T')[0],
      dueDate:   new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0],
      status: 'issued',
    },
  ];

  // Transactions for history
  const sampleTx = [
    {
      id: uid('tx'),
      type: 'returned',
      userId: state.users[2].id,
      bookId: state.books[2].id,
      issueDate: '2025-03-01',
      dueDate:   '2025-03-15',
      returnDate:'2025-03-14',
      fine: 0,
      status: 'returned',
    },
    {
      id: uid('tx'),
      type: 'returned',
      userId: state.users[3].id,
      bookId: state.books[0].id,
      issueDate: '2025-03-10',
      dueDate:   '2025-03-24',
      returnDate:'2025-03-30',
      fine: 30,
      status: 'returned',
    },
    ...sampleIssued.map(i => ({ ...i, type: 'issued', returnDate: null })),
  ];

  state.issued = sampleIssued;
  state.transactions = sampleTx;

  Object.keys(STORAGE_KEYS).forEach(k => saveState(k));
}


/* ============================================================
   3. NAVIGATION
============================================================ */

const sections = ['dashboard', 'books', 'users', 'issue', 'returns', 'transactions', 'overdue'];

function navigate(sectionId) {
  // Update nav links
  document.querySelectorAll('.nav-link').forEach(link => {
    link.classList.toggle('active', link.dataset.section === sectionId);
  });

  // Show/hide sections
  sections.forEach(id => {
    const el = document.getElementById(`section-${id}`);
    if (el) el.classList.toggle('active', id === sectionId);
  });

  // Update breadcrumb
  const labels = {
    dashboard: 'Dashboard',
    books: 'Book Catalogue',
    users: 'Members',
    issue: 'Issue Book',
    returns: 'Return Book',
    transactions: 'Transaction History',
    overdue: 'Overdue Books',
  };
  document.getElementById('breadcrumb').textContent = labels[sectionId] || sectionId;

  // Refresh the section
  const refreshMap = {
    dashboard: renderDashboard,
    books: renderBooks,
    users: renderUsers,
    issue: renderIssueSection,
    returns: renderReturns,
    transactions: renderTransactions,
    overdue: renderOverdue,
  };
  if (refreshMap[sectionId]) refreshMap[sectionId]();

  // Close mobile sidebar
  closeMobileSidebar();
}

function initNavigation() {
  document.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', e => {
      e.preventDefault();
      navigate(link.dataset.section);
    });
  });

  // Sidebar collapse toggle (desktop)
  document.getElementById('sidebarToggle').addEventListener('click', () => {
    const sidebar = document.getElementById('sidebar');
    if (window.innerWidth > 900) {
      sidebar.classList.toggle('collapsed');
    } else {
      toggleMobileSidebar();
    }
  });

  // Mobile menu button
  document.getElementById('mobileMenuBtn').addEventListener('click', toggleMobileSidebar);

  document.getElementById('sidebarOverlay').addEventListener('click', closeMobileSidebar);
}

function toggleMobileSidebar() {
  const sidebar = document.getElementById('sidebar');
  const overlay = document.getElementById('sidebarOverlay');
  sidebar.classList.toggle('mobile-open');
  overlay.classList.toggle('active');
}

function closeMobileSidebar() {
  document.getElementById('sidebar').classList.remove('mobile-open');
  document.getElementById('sidebarOverlay').classList.remove('active');
}


/* ============================================================
   4. DASHBOARD
============================================================ */

function renderDashboard() {
  // Stats
  const totalBooks     = state.books.reduce((s, b) => s + b.qty, 0);
  const availableBooks = state.books.reduce((s, b) => s + b.available, 0);
  const issuedCount    = state.issued.length;
  const overdueItems   = state.issued.filter(i => daysOverdue(i.dueDate) > 0);
  const activeUsers    = new Set(state.issued.map(i => i.userId)).size;

  // Returned today
  const todayStr = today();
  const returnedToday = state.transactions.filter(
    t => t.type === 'returned' && t.returnDate === todayStr
  ).length;

  document.getElementById('statTotalBooks').textContent    = totalBooks;
  document.getElementById('statIssuedBooks').textContent   = issuedCount;
  document.getElementById('statReturnedToday').textContent = returnedToday;
  document.getElementById('statActiveUsers').textContent   = activeUsers;
  document.getElementById('statOverdue').textContent       = overdueItems.length;
  document.getElementById('statAvailable').textContent     = availableBooks;

  // Notification badge
  document.getElementById('notifBadge').textContent = overdueItems.length;

  // Recent activity (last 8 transactions)
  const recentList = document.getElementById('recentActivity');
  const recent = [...state.transactions].reverse().slice(0, 8);
  if (recent.length === 0) {
    recentList.innerHTML = '<p class="text-muted" style="font-size:.85rem;padding:.5rem 0">No activity yet.</p>';
  } else {
    recentList.innerHTML = recent.map(tx => {
      const user = getUserById(tx.userId);
      const book = getBookById(tx.bookId);
      const isReturn = tx.type === 'returned';
      return `
        <div class="activity-item">
          <span class="activity-dot ${isReturn ? 'returned' : 'issued'}"></span>
          <span class="activity-text">
            <strong>${user ? user.name : 'Unknown'}</strong>
            <span> ${isReturn ? 'returned' : 'borrowed'} </span>
            <strong>${book ? book.title : 'Unknown Book'}</strong>
          </span>
          <span class="activity-date">${formatDate(isReturn ? tx.returnDate : tx.issueDate)}</span>
        </div>`;
    }).join('');
  }

  // Category breakdown
  const catMap = {};
  state.books.forEach(b => {
    catMap[b.category] = (catMap[b.category] || 0) + b.qty;
  });
  const maxCat = Math.max(...Object.values(catMap), 1);
  const catList = document.getElementById('categoryList');
  catList.innerHTML = Object.entries(catMap)
    .sort((a, b) => b[1] - a[1])
    .map(([cat, count]) => `
      <div class="category-item">
        <span>${cat}</span>
        <div class="category-bar-wrap">
          <div class="category-bar" style="width:${(count / maxCat) * 100}%"></div>
        </div>
        <span class="category-count">${count}</span>
      </div>
    `).join('');

  // Overdue notifications
  renderNotifications(overdueItems);
}

function renderNotifications(overdueItems) {
  const list = document.getElementById('notifList');
  if (overdueItems.length === 0) {
    list.innerHTML = '<div class="notif-item">No overdue books!</div>';
    return;
  }
  list.innerHTML = overdueItems.map(item => {
    const user = getUserById(item.userId);
    const book = getBookById(item.bookId);
    const days = daysOverdue(item.dueDate);
    return `
      <div class="notif-item">
        <strong>${user ? user.name : 'Unknown'}</strong>
        ${book ? book.title : 'Unknown Book'} — ${days} day(s) overdue. Fine: ₹${days * FINE_PER_DAY}
      </div>`;
  }).join('');
}


/* ============================================================
   5. BOOKS MANAGEMENT
============================================================ */

let bookFilters = { search: '', category: '', status: '' };

function renderBooks(filters = bookFilters) {
  bookFilters = filters;

  let filtered = state.books.filter(b => {
    const q = filters.search.toLowerCase();
    const matchSearch = !q || b.title.toLowerCase().includes(q) ||
      b.author.toLowerCase().includes(q) || b.isbn.toLowerCase().includes(q);
    const matchCat  = !filters.category || b.category === filters.category;
    const matchStat = !filters.status ||
      (filters.status === 'available' && b.available > 0) ||
      (filters.status === 'unavailable' && b.available === 0);
    return matchSearch && matchCat && matchStat;
  });

  const tbody = document.getElementById('booksTableBody');
  const empty = document.getElementById('booksEmpty');

  if (filtered.length === 0) {
    tbody.innerHTML = '';
    empty.style.display = 'block';
  } else {
    empty.style.display = 'none';
    tbody.innerHTML = filtered.map(b => {
      const isAvail = b.available > 0;
      return `
        <tr>
          <td><strong>${escHtml(b.title)}</strong></td>
          <td>${escHtml(b.author)}</td>
          <td class="monospace">${escHtml(b.isbn)}</td>
          <td><span class="badge badge-slate">${escHtml(b.category)}</span></td>
          <td class="monospace">${b.qty}</td>
          <td class="monospace">${b.available}</td>
          <td>
            <span class="badge ${isAvail ? 'badge-green' : 'badge-red'}">
              ${isAvail ? '✓ Available' : '✕ Out'}
            </span>
          </td>
          <td>
            <div class="action-btns">
              <button class="btn-icon" title="Edit" onclick="openEditBook('${b.id}')">
                <i class="fa-solid fa-pen"></i>
              </button>
              <button class="btn-icon danger" title="Delete" onclick="confirmDelete('book','${b.id}')">
                <i class="fa-solid fa-trash"></i>
              </button>
            </div>
          </td>
        </tr>`;
    }).join('');
  }

  // Populate category filter
  populateBookCategoryFilter();
}

function populateBookCategoryFilter() {
  const cats = [...new Set(state.books.map(b => b.category))].sort();
  const sel = document.getElementById('bookCategoryFilter');
  const current = sel.value;
  sel.innerHTML = '<option value="">All Categories</option>' +
    cats.map(c => `<option value="${c}" ${current === c ? 'selected' : ''}>${c}</option>`).join('');
}

function openAddBook() {
  document.getElementById('bookId').value = '';
  document.getElementById('bookModalTitle').textContent = 'Add Book';
  document.getElementById('bookSubmitBtn').textContent = 'Add Book';
  document.getElementById('bookForm').reset();
  clearFormErrors('bookForm');
  openModal('bookModal');
}

function openEditBook(id) {
  const book = getBookById(id);
  if (!book) return;
  document.getElementById('bookId').value    = book.id;
  document.getElementById('bookTitle').value  = book.title;
  document.getElementById('bookAuthor').value = book.author;
  document.getElementById('bookISBN').value   = book.isbn;
  document.getElementById('bookCategory').value = book.category;
  document.getElementById('bookQty').value    = book.qty;
  document.getElementById('bookModalTitle').textContent = 'Edit Book';
  document.getElementById('bookSubmitBtn').textContent  = 'Save Changes';
  clearFormErrors('bookForm');
  openModal('bookModal');
}

function handleBookFormSubmit(e) {
  e.preventDefault();
  const errors = [];

  const id       = document.getElementById('bookId').value;
  const title    = document.getElementById('bookTitle').value.trim();
  const author   = document.getElementById('bookAuthor').value.trim();
  const isbn     = document.getElementById('bookISBN').value.trim();
  const category = document.getElementById('bookCategory').value;
  const qty      = parseInt(document.getElementById('bookQty').value);

  if (!title)    setError('errBookTitle',    'Title is required', 'bookTitle');
  if (!author)   setError('errBookAuthor',   'Author is required', 'bookAuthor');
  if (!isbn)     setError('errBookISBN',     'ISBN is required', 'bookISBN');
  if (!category) setError('errBookCategory', 'Category is required', 'bookCategory');
  if (!qty || qty < 1) setError('errBookQty', 'Quantity must be ≥ 1', 'bookQty');

  if (!title || !author || !isbn || !category || !qty || qty < 1) return;

  // Check duplicate ISBN (excluding self on edit)
  const dupISBN = state.books.find(b => b.isbn === isbn && b.id !== id);
  if (dupISBN) { setError('errBookISBN', 'ISBN already exists', 'bookISBN'); return; }

  if (id) {
    // Edit
    const book = getBookById(id);
    const qtyDiff = qty - book.qty;
    book.title    = title;
    book.author   = author;
    book.isbn     = isbn;
    book.category = category;
    book.qty      = qty;
    book.available = Math.max(0, book.available + qtyDiff);
    showToast('Book updated successfully', 'success');
  } else {
    // Add
    state.books.push({ id: uid('book'), title, author, isbn, category, qty, available: qty });
    showToast('Book added successfully', 'success');
  }

  saveState('books');
  closeModal('bookModal');
  renderBooks();
  renderDashboard();
}

function deleteBook(id) {
  const isIssued = state.issued.some(i => i.bookId === id);
  if (isIssued) {
    showToast('Cannot delete — book is currently issued', 'error');
    return;
  }
  state.books = state.books.filter(b => b.id !== id);
  saveState('books');
  renderBooks();
  renderDashboard();
  showToast('Book deleted', 'success');
}


/* ============================================================
   6. USERS (MEMBERS) MANAGEMENT
============================================================ */

let userSearchQ = '';

function renderUsers(q = userSearchQ) {
  userSearchQ = q;
  let filtered = state.users.filter(u => {
    const search = q.toLowerCase();
    return !search ||
      u.name.toLowerCase().includes(search) ||
      u.email.toLowerCase().includes(search) ||
      u.memberId.toLowerCase().includes(search);
  });

  const tbody = document.getElementById('usersTableBody');
  const empty = document.getElementById('usersEmpty');

  if (filtered.length === 0) {
    tbody.innerHTML = '';
    empty.style.display = 'block';
  } else {
    empty.style.display = 'none';
    tbody.innerHTML = filtered.map(u => {
      const borrowed = state.issued.filter(i => i.userId === u.id).length;
      const hasOverdue = state.issued.some(i => i.userId === u.id && daysOverdue(i.dueDate) > 0);
      return `
        <tr>
          <td class="monospace"><strong>${escHtml(u.memberId)}</strong></td>
          <td>${escHtml(u.name)}</td>
          <td>${escHtml(u.email)}</td>
          <td class="monospace">${escHtml(u.phone)}</td>
          <td>
            <span class="badge ${borrowed > 0 ? 'badge-amber' : 'badge-slate'}">${borrowed}</span>
          </td>
          <td>
            <span class="badge ${hasOverdue ? 'badge-red' : borrowed > 0 ? 'badge-amber' : 'badge-green'}">
              ${hasOverdue ? '⚠ Overdue' : borrowed > 0 ? 'Active' : 'Clear'}
            </span>
          </td>
          <td>
            <div class="action-btns">
              <button class="btn-icon" title="View History" onclick="openUserHistory('${u.id}')">
                <i class="fa-solid fa-clock-rotate-left"></i>
              </button>
              <button class="btn-icon" title="Edit" onclick="openEditUser('${u.id}')">
                <i class="fa-solid fa-pen"></i>
              </button>
              <button class="btn-icon danger" title="Delete" onclick="confirmDelete('user','${u.id}')">
                <i class="fa-solid fa-trash"></i>
              </button>
            </div>
          </td>
        </tr>`;
    }).join('');
  }
}

function openAddUser() {
  document.getElementById('userId').value = '';
  document.getElementById('userModalTitle').textContent = 'Add Member';
  document.getElementById('userSubmitBtn').textContent  = 'Add Member';
  document.getElementById('userForm').reset();
  clearFormErrors('userForm');
  openModal('userModal');
}

function openEditUser(id) {
  const user = getUserById(id);
  if (!user) return;
  document.getElementById('userId').value    = user.id;
  document.getElementById('userName').value  = user.name;
  document.getElementById('userEmail').value = user.email;
  document.getElementById('userPhone').value = user.phone;
  document.getElementById('userModalTitle').textContent = 'Edit Member';
  document.getElementById('userSubmitBtn').textContent  = 'Save Changes';
  clearFormErrors('userForm');
  openModal('userModal');
}

function handleUserFormSubmit(e) {
  e.preventDefault();

  const id    = document.getElementById('userId').value;
  const name  = document.getElementById('userName').value.trim();
  const email = document.getElementById('userEmail').value.trim();
  const phone = document.getElementById('userPhone').value.trim();

  if (!name)  { setError('errUserName',  'Name is required', 'userName');   return; }
  if (!email) { setError('errUserEmail', 'Email is required', 'userEmail'); return; }
  if (!isValidEmail(email)) { setError('errUserEmail', 'Invalid email address', 'userEmail'); return; }
  if (!phone) { setError('errUserPhone', 'Phone is required', 'userPhone'); return; }
  if (!isValidPhone(phone)) { setError('errUserPhone', 'Enter a valid 10-digit phone number', 'userPhone'); return; }

  // Duplicate email check
  const dupEmail = state.users.find(u => u.email === email && u.id !== id);
  if (dupEmail) { setError('errUserEmail', 'Email already registered', 'userEmail'); return; }

  if (id) {
    const user = getUserById(id);
    user.name  = name;
    user.email = email;
    user.phone = phone;
    showToast('Member updated successfully', 'success');
  } else {
    const memberId = `MEM${String(state.users.length + 1).padStart(3, '0')}`;
    state.users.push({
      id: uid('usr'),
      memberId,
      name, email, phone,
      joinDate: today(),
    });
    showToast('Member added successfully', 'success');
  }

  saveState('users');
  closeModal('userModal');
  renderUsers();
}

function deleteUser(id) {
  const isIssued = state.issued.some(i => i.userId === id);
  if (isIssued) {
    showToast('Cannot delete — member has outstanding books', 'error');
    return;
  }
  state.users = state.users.filter(u => u.id !== id);
  saveState('users');
  renderUsers();
  showToast('Member removed', 'success');
}

function openUserHistory(userId) {
  const user = getUserById(userId);
  if (!user) return;

  const userTx = state.transactions.filter(t => t.userId === userId);
  const activeIssues = state.issued.filter(i => i.userId === userId);

  document.getElementById('historyModalTitle').textContent = `History — ${user.name}`;

  const rows = [
    // Active issues
    ...activeIssues.map(i => {
      const book = getBookById(i.bookId);
      const fine = calcFine(i.dueDate);
      return `
        <tr>
          <td>${book ? escHtml(book.title) : '—'}</td>
          <td>${formatDate(i.issueDate)}</td>
          <td>${formatDate(i.dueDate)}</td>
          <td>—</td>
          <td class="${fine > 0 ? 'fine-amount' : 'fine-zero'}">₹${fine}</td>
          <td><span class="badge ${fine > 0 ? 'badge-red' : 'badge-amber'}">
            ${fine > 0 ? 'Overdue' : 'Issued'}
          </span></td>
        </tr>`;
    }),
    // Returned transactions
    ...userTx.filter(t => t.type === 'returned').map(t => {
      const book = getBookById(t.bookId);
      return `
        <tr>
          <td>${book ? escHtml(book.title) : '—'}</td>
          <td>${formatDate(t.issueDate)}</td>
          <td>${formatDate(t.dueDate)}</td>
          <td>${formatDate(t.returnDate)}</td>
          <td class="${t.fine > 0 ? 'fine-amount' : 'fine-zero'}">₹${t.fine}</td>
          <td><span class="badge badge-green">Returned</span></td>
        </tr>`;
    }),
  ];

  document.getElementById('historyTableBody').innerHTML =
    rows.length ? rows.join('') : '<tr><td colspan="6" class="text-muted" style="text-align:center;padding:2rem">No history found</td></tr>';

  openModal('historyModal');
}


/* ============================================================
   7. ISSUE & RETURN SYSTEM
============================================================ */

function renderIssueSection() {
  // Populate user & book dropdowns
  const userSel = document.getElementById('issueUser');
  const bookSel = document.getElementById('issueBook');

  userSel.innerHTML = '<option value="">-- Choose Member --</option>' +
    state.users.map(u =>
      `<option value="${u.id}">${escHtml(u.name)} (${u.memberId})</option>`
    ).join('');

  // Only available books
  const availBooks = state.books.filter(b => b.available > 0);
  bookSel.innerHTML = '<option value="">-- Choose Book --</option>' +
    availBooks.map(b =>
      `<option value="${b.id}">${escHtml(b.title)} — ${escHtml(b.author)} [${b.available} left]</option>`
    ).join('');

  // Default dates
  const issueDateEl = document.getElementById('issueDate');
  const dueDateEl   = document.getElementById('dueDate');
  issueDateEl.value = today();

  const def14 = new Date();
  def14.setDate(def14.getDate() + 14);
  dueDateEl.value = def14.toISOString().split('T')[0];
  dueDateEl.min   = today();
  issueDateEl.max = today();

  renderCurrentIssued();
}

function renderCurrentIssued() {
  const tbody = document.getElementById('currentIssuedBody');
  const empty = document.getElementById('issuedEmpty');

  if (state.issued.length === 0) {
    tbody.innerHTML = '';
    empty.style.display = 'block';
    return;
  }

  empty.style.display = 'none';
  tbody.innerHTML = state.issued.map(i => {
    const user = getUserById(i.userId);
    const book = getBookById(i.bookId);
    const overdue = daysOverdue(i.dueDate) > 0;
    return `
      <tr class="${overdue ? 'overdue-row' : ''}">
        <td>${user ? escHtml(user.name) : '—'}</td>
        <td>${book ? escHtml(book.title) : '—'}</td>
        <td>${formatDate(i.issueDate)}</td>
        <td>${formatDate(i.dueDate)}</td>
        <td>
          <span class="badge ${overdue ? 'badge-red' : 'badge-amber'}">
            ${overdue ? `⚠ Overdue ${daysOverdue(i.dueDate)}d` : 'Active'}
          </span>
        </td>
      </tr>`;
  }).join('');
}

function handleIssueFormSubmit(e) {
  e.preventDefault();

  const userId    = document.getElementById('issueUser').value;
  const bookId    = document.getElementById('issueBook').value;
  const issueDate = document.getElementById('issueDate').value;
  const dueDate   = document.getElementById('dueDate').value;

  let valid = true;
  if (!userId)    { setError('errIssueUser', 'Please select a member', 'issueUser');     valid = false; }
  if (!bookId)    { setError('errIssueBook', 'Please select a book', 'issueBook');       valid = false; }
  if (!issueDate) { setError('errIssueDate', 'Issue date required', 'issueDate');        valid = false; }
  if (!dueDate)   { setError('errDueDate',   'Due date required', 'dueDate');           valid = false; }
  if (dueDate && issueDate && dueDate <= issueDate) {
    setError('errDueDate', 'Due date must be after issue date', 'dueDate');
    valid = false;
  }
  if (!valid) return;

  // Validate book still available
  const book = getBookById(bookId);
  if (!book || book.available <= 0) {
    setError('errIssueBook', 'Book is no longer available', 'issueBook');
    return;
  }

  // Check if user already has this book issued
  const alreadyIssued = state.issued.some(i => i.userId === userId && i.bookId === bookId);
  if (alreadyIssued) {
    setError('errIssueBook', 'This member already has this book', 'issueBook');
    return;
  }

  const txId = uid('tx');
  const issue = { id: txId, userId, bookId, issueDate, dueDate, status: 'issued' };

  state.issued.push(issue);
  book.available = Math.max(0, book.available - 1);

  // Add to transactions
  state.transactions.push({ ...issue, type: 'issued', returnDate: null, fine: 0 });

  saveState('issued');
  saveState('books');
  saveState('transactions');

  document.getElementById('issueForm').reset();
  clearFormErrors('issueForm');
  renderIssueSection();
  renderDashboard();

  const user = getUserById(userId);
  showToast(`Book issued to ${user ? user.name : 'member'} successfully`, 'success');
}

function returnBook(issueId) {
  const issue = state.issued.find(i => i.id === issueId);
  if (!issue) return;

  const book = getBookById(issue.bookId);
  const fine = calcFine(issue.dueDate);
  const returnDate = today();

  // Remove from issued
  state.issued = state.issued.filter(i => i.id !== issueId);

  // Update book availability
  if (book) {
    book.available = Math.min(book.qty, book.available + 1);
  }

  // Update transaction record
  const tx = state.transactions.find(t => t.id === issueId);
  if (tx) {
    tx.type       = 'returned';
    tx.status     = 'returned';
    tx.returnDate = returnDate;
    tx.fine       = fine;
  } else {
    // Create new tx if not found
    state.transactions.push({
      id: issueId,
      type: 'returned',
      userId: issue.userId,
      bookId: issue.bookId,
      issueDate: issue.issueDate,
      dueDate: issue.dueDate,
      returnDate,
      fine,
      status: 'returned',
    });
  }

  saveState('issued');
  saveState('books');
  saveState('transactions');

  const user = getUserById(issue.userId);
  const bookTitle = book ? book.title : 'book';
  const msg = fine > 0
    ? `Book returned. Fine collected: ₹${fine}`
    : `Book returned successfully by ${user ? user.name : 'member'}`;
  showToast(msg, fine > 0 ? 'warning' : 'success');

  renderReturns();
  renderOverdue();
  renderDashboard();
}

let returnSearch = '';

function renderReturns(q = returnSearch) {
  returnSearch = q;
  const tbody = document.getElementById('returnTableBody');
  const empty = document.getElementById('returnEmpty');

  let filtered = state.issued.filter(i => {
    if (!q) return true;
    const user = getUserById(i.userId);
    const book = getBookById(i.bookId);
    return (user && user.name.toLowerCase().includes(q.toLowerCase())) ||
      (book && book.title.toLowerCase().includes(q.toLowerCase()));
  });

  if (filtered.length === 0) {
    tbody.innerHTML = '';
    empty.style.display = 'block';
    return;
  }

  empty.style.display = 'none';
  tbody.innerHTML = filtered.map(i => {
    const user  = getUserById(i.userId);
    const book  = getBookById(i.bookId);
    const days  = daysOverdue(i.dueDate);
    const fine  = calcFine(i.dueDate);
    return `
      <tr class="${days > 0 ? 'overdue-row' : ''}">
        <td>${user ? escHtml(user.name) : '—'}</td>
        <td>${book ? escHtml(book.title) : '—'}</td>
        <td>${formatDate(i.issueDate)}</td>
        <td>${formatDate(i.dueDate)}</td>
        <td class="${days > 0 ? 'text-red' : 'text-muted'} monospace">${days > 0 ? days : '—'}</td>
        <td class="${fine > 0 ? 'fine-amount' : 'fine-zero'}">₹${fine}</td>
        <td>
          <button class="btn btn-success" style="padding:.35rem .9rem;font-size:.8rem" onclick="returnBook('${i.id}')">
            <i class="fa-solid fa-rotate-left"></i> Return
          </button>
        </td>
      </tr>`;
  }).join('');
}


/* ============================================================
   8. TRANSACTIONS
============================================================ */

let txFilters = { search: '', type: '' };

function renderTransactions(filters = txFilters) {
  txFilters = filters;

  let filtered = [...state.transactions].reverse().filter(t => {
    const q    = filters.search.toLowerCase();
    const user = getUserById(t.userId);
    const book = getBookById(t.bookId);
    const matchQ = !q ||
      (user && user.name.toLowerCase().includes(q)) ||
      (book && book.title.toLowerCase().includes(q)) ||
      t.id.toLowerCase().includes(q);
    const matchType = !filters.type || t.type === filters.type;
    return matchQ && matchType;
  });

  const tbody = document.getElementById('txTableBody');
  const empty = document.getElementById('txEmpty');

  if (filtered.length === 0) {
    tbody.innerHTML = '';
    empty.style.display = 'block';
    return;
  }

  empty.style.display = 'none';
  tbody.innerHTML = filtered.map(t => {
    const user = getUserById(t.userId);
    const book = getBookById(t.bookId);
    const isReturn = t.type === 'returned';
    return `
      <tr>
        <td class="monospace" style="font-size:.75rem">${t.id.slice(-8)}</td>
        <td>
          <span class="badge ${isReturn ? 'badge-green' : 'badge-amber'}">
            ${isReturn ? '↩ Returned' : '↗ Issued'}
          </span>
        </td>
        <td>${user ? escHtml(user.name) : '—'}</td>
        <td>${book ? escHtml(book.title) : '—'}</td>
        <td>${formatDate(isReturn ? t.returnDate : t.issueDate)}</td>
        <td>${formatDate(t.dueDate)}</td>
        <td class="${t.fine > 0 ? 'fine-amount' : 'fine-zero'}">₹${t.fine || 0}</td>
        <td>
          <span class="badge ${isReturn ? 'badge-green' : 'badge-blue'}">
            ${isReturn ? 'Returned' : 'Issued'}
          </span>
        </td>
      </tr>`;
  }).join('');
}


/* ============================================================
   9. OVERDUE
============================================================ */

function renderOverdue() {
  const overdueIssued = state.issued.filter(i => daysOverdue(i.dueDate) > 0);
  const tbody = document.getElementById('overdueTableBody');
  const empty = document.getElementById('overdueEmpty');

  if (overdueIssued.length === 0) {
    tbody.innerHTML = '';
    empty.style.display = 'block';
    document.getElementById('notifBadge').textContent = '0';
    return;
  }

  empty.style.display = 'none';
  document.getElementById('notifBadge').textContent = overdueIssued.length;

  tbody.innerHTML = overdueIssued.map(i => {
    const user = getUserById(i.userId);
    const book = getBookById(i.bookId);
    const days = daysOverdue(i.dueDate);
    const fine = calcFine(i.dueDate);
    return `
      <tr class="overdue-row">
        <td>${user ? escHtml(user.name) : '—'}</td>
        <td class="monospace" style="font-size:.8rem">${user ? user.phone : '—'}</td>
        <td>${book ? escHtml(book.title) : '—'}</td>
        <td>${formatDate(i.dueDate)}</td>
        <td class="text-red monospace"><strong>${days}</strong></td>
        <td class="fine-amount">₹${fine}</td>
        <td>
          <button class="btn btn-success" style="padding:.35rem .9rem;font-size:.8rem" onclick="returnBook('${i.id}')">
            <i class="fa-solid fa-rotate-left"></i> Return
          </button>
        </td>
      </tr>`;
  }).join('');
}


/* ============================================================
   10. MODALS & FORMS
============================================================ */

function openModal(id) {
  document.getElementById(id).classList.add('open');
  document.body.style.overflow = 'hidden';
}

function closeModal(id) {
  document.getElementById(id).classList.remove('open');
  document.body.style.overflow = '';
}

function initModals() {
  // Close buttons
  document.querySelectorAll('.modal-close, [data-modal]').forEach(btn => {
    btn.addEventListener('click', () => closeModal(btn.dataset.modal || btn.closest('.modal-overlay').id));
  });

  // Click outside modal
  document.querySelectorAll('.modal-overlay').forEach(overlay => {
    overlay.addEventListener('click', e => {
      if (e.target === overlay) closeModal(overlay.id);
    });
  });

  // ESC key
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      document.querySelectorAll('.modal-overlay.open').forEach(m => closeModal(m.id));
    }
  });
}

// Confirm delete machinery
let pendingDelete = null;

function confirmDelete(type, id) {
  const labels = { book: 'book', user: 'member' };
  document.getElementById('confirmMsg').textContent =
    `Are you sure you want to delete this ${labels[type] || 'item'}? This action cannot be undone.`;
  pendingDelete = { type, id };
  openModal('confirmModal');
}

function initConfirmDelete() {
  document.getElementById('confirmDeleteBtn').addEventListener('click', () => {
    if (!pendingDelete) return;
    const { type, id } = pendingDelete;
    if (type === 'book') deleteBook(id);
    else if (type === 'user') deleteUser(id);
    pendingDelete = null;
    closeModal('confirmModal');
  });
}


/* ============================================================
   11. TOAST NOTIFICATIONS
============================================================ */

function showToast(message, type = 'success', duration = 3500) {
  const container = document.getElementById('toastContainer');
  const icons = { success: 'fa-circle-check', error: 'fa-circle-xmark', warning: 'fa-triangle-exclamation', info: 'fa-circle-info' };
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<i class="fa-solid ${icons[type] || icons.info}"></i> ${escHtml(message)}`;
  container.appendChild(toast);

  setTimeout(() => {
    toast.classList.add('fade-out');
    setTimeout(() => toast.remove(), 300);
  }, duration);
}


/* ============================================================
   12. SEARCH & FILTER — EVENT BINDINGS
============================================================ */

function initSearchAndFilters() {
  // Books
  document.getElementById('bookSearch').addEventListener('input', e => {
    renderBooks({ ...bookFilters, search: e.target.value });
  });
  document.getElementById('bookCategoryFilter').addEventListener('change', e => {
    renderBooks({ ...bookFilters, category: e.target.value });
  });
  document.getElementById('bookStatusFilter').addEventListener('change', e => {
    renderBooks({ ...bookFilters, status: e.target.value });
  });

  // Users
  document.getElementById('userSearch').addEventListener('input', e => {
    renderUsers(e.target.value);
  });

  // Returns
  document.getElementById('returnSearch').addEventListener('input', e => {
    renderReturns(e.target.value);
  });

  // Transactions
  document.getElementById('txSearch').addEventListener('input', e => {
    renderTransactions({ ...txFilters, search: e.target.value });
  });
  document.getElementById('txTypeFilter').addEventListener('change', e => {
    renderTransactions({ ...txFilters, type: e.target.value });
  });

  // Global search
  document.getElementById('globalSearch').addEventListener('input', e => {
    const q = e.target.value.trim();
    if (q) {
      navigate('books');
      document.getElementById('bookSearch').value = q;
      renderBooks({ search: q, category: '', status: '' });
    }
  });
}


/* ============================================================
   13. EXPORT
============================================================ */

function exportJSON() {
  const data = {
    exportDate: new Date().toISOString(),
    books: state.books,
    users: state.users,
    issued: state.issued,
    transactions: state.transactions,
  };
  downloadFile(JSON.stringify(data, null, 2), 'bibliotheca_export.json', 'application/json');
  showToast('Data exported as JSON', 'success');
}

function exportCSV() {
  const headers = ['Tx ID', 'Type', 'Member', 'Book', 'Issue Date', 'Due Date', 'Return Date', 'Fine'];
  const rows = state.transactions.map(t => {
    const user = getUserById(t.userId);
    const book = getBookById(t.bookId);
    return [
      t.id,
      t.type,
      user ? user.name : '',
      book ? book.title : '',
      t.issueDate || '',
      t.dueDate   || '',
      t.returnDate || '',
      t.fine || 0,
    ].map(v => `"${v}"`).join(',');
  });
  downloadFile([headers.join(','), ...rows].join('\n'), 'transactions.csv', 'text/csv');
  showToast('Transactions exported as CSV', 'success');
}

function downloadFile(content, filename, mimeType) {
  const blob = new Blob([content], { type: mimeType });
  const url  = URL.createObjectURL(blob);
  const a    = Object.assign(document.createElement('a'), { href: url, download: filename });
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}


/* ============================================================
   14. THEME TOGGLE
============================================================ */

function initTheme() {
  const saved = localStorage.getItem('bib_theme') || 'light';
  applyTheme(saved);
  document.getElementById('themeToggle').addEventListener('click', () => {
    const current = document.documentElement.dataset.theme;
    applyTheme(current === 'dark' ? 'light' : 'dark');
  });
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem('bib_theme', theme);
  const icon = document.getElementById('themeIcon');
  const btn  = document.getElementById('themeToggle');
  if (theme === 'dark') {
    icon.className = 'fa-solid fa-sun';
    btn.querySelector('span').textContent = 'Light Mode';
  } else {
    icon.className = 'fa-solid fa-moon';
    btn.querySelector('span').textContent = 'Dark Mode';
  }
}


/* ============================================================
   HELPERS
============================================================ */

function getBookById(id) { return state.books.find(b => b.id === id); }
function getUserById(id) { return state.users.find(u => u.id === id); }

function escHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function isValidPhone(phone) {
  return /^\d{10}$/.test(phone.replace(/[\s\-+]/g, ''));
}

function setError(msgId, message, fieldId) {
  const msg = document.getElementById(msgId);
  if (msg) msg.textContent = message;
  if (fieldId) {
    const field = document.getElementById(fieldId);
    if (field) field.classList.add('error');
  }
}

function clearFormErrors(formId) {
  const form = document.getElementById(formId);
  if (!form) return;
  form.querySelectorAll('.error-msg').forEach(el => el.textContent = '');
  form.querySelectorAll('.error').forEach(el => el.classList.remove('error'));
}

// Clear error on input
function initInputClearErrors() {
  document.querySelectorAll('input, select').forEach(el => {
    el.addEventListener('input', () => {
      el.classList.remove('error');
      const form = el.closest('form');
      if (!form) return;
      const errorEl = form.querySelector(`#err${el.id.charAt(0).toUpperCase() + el.id.slice(1)}`);
      if (errorEl) errorEl.textContent = '';
    });
  });
}


/* ============================================================
   NOTIFICATIONS PANEL
============================================================ */

function initNotifications() {
  const bell  = document.getElementById('notificationBell');
  const panel = document.getElementById('notifPanel');
  const close = document.getElementById('closeNotif');

  bell.addEventListener('click', () => panel.classList.toggle('open'));
  close.addEventListener('click', () => panel.classList.remove('open'));

  document.addEventListener('click', e => {
    if (!panel.contains(e.target) && !bell.contains(e.target)) {
      panel.classList.remove('open');
    }
  });
}


/* ============================================================
   FORM EVENT BINDINGS
============================================================ */

function initForms() {
  // Book form
  document.getElementById('addBookBtn').addEventListener('click', openAddBook);
  document.getElementById('bookForm').addEventListener('submit', handleBookFormSubmit);

  // User form
  document.getElementById('addUserBtn').addEventListener('click', openAddUser);
  document.getElementById('userForm').addEventListener('submit', handleUserFormSubmit);

  // Issue form
  document.getElementById('issueForm').addEventListener('submit', handleIssueFormSubmit);

  // Export buttons
  document.getElementById('exportBtn').addEventListener('click', exportJSON);
  document.getElementById('exportCsvBtn').addEventListener('click', exportCSV);
}


/* ============================================================
   15. INIT
============================================================ */

document.addEventListener('DOMContentLoaded', () => {
  loadState();
  seedSampleData();

  initTheme();
  initNavigation();
  initModals();
  initConfirmDelete();
  initForms();
  initSearchAndFilters();
  initInputClearErrors();
  initNotifications();

  // Render initial dashboard
  renderDashboard();
  navigate('dashboard');
});
