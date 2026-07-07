// ============================================
// BookNest — Catalog View
// ============================================

let catalogCurrentPage = 0;
const catalogPageSize = 12;

/**
 * Render the book catalog view.
 */
async function renderCatalog(container) {
  const user = getUser();
  const isChief = user && user.role === 'CHIEF_LIBRARIAN';

  container.innerHTML = `
    <div class="page-header">
      <h1>📚 Book Catalog</h1>
      ${isChief ? '<button class="btn btn-primary" id="btn-add-book">+ Add Book</button>' : ''}
    </div>

    <div class="filter-bar">
      <input type="text" class="form-input" id="search-query" placeholder="Search by title or author..." />
      <input type="text" class="form-input" id="search-category" placeholder="Filter by category..." />
      <button class="btn btn-secondary" id="btn-search">Search</button>
    </div>

    <div id="book-grid" class="book-grid"></div>

    <div class="pagination" id="pagination"></div>

    <!-- Add Book Modal -->
    <div class="modal-overlay" id="add-book-modal">
      <div class="modal">
        <div class="modal-header">
          <h2>Add New Book</h2>
          <button class="modal-close" id="close-add-modal">&times;</button>
        </div>
        <div class="form-group">
          <label class="form-label">ISBN</label>
          <input type="text" class="form-input" id="add-isbn" placeholder="e.g., 978-0134685991" />
        </div>
        <div class="form-group">
          <label class="form-label">Title</label>
          <input type="text" class="form-input" id="add-title" placeholder="Book title" />
        </div>
        <div class="form-group">
          <label class="form-label">Author</label>
          <input type="text" class="form-input" id="add-author" placeholder="Author name" />
        </div>
        <div class="form-row">
          <div class="form-group">
            <label class="form-label">Category</label>
            <input type="text" class="form-input" id="add-category" placeholder="e.g., Fiction" />
          </div>
          <div class="form-group">
            <label class="form-label">Total Copies</label>
            <input type="number" class="form-input" id="add-copies" placeholder="1" min="1" />
          </div>
        </div>
        <div class="form-group">
          <label class="form-label">Shelf Location</label>
          <input type="text" class="form-input" id="add-shelf" placeholder="e.g., A-12" />
        </div>
        <div class="modal-footer">
          <button class="btn btn-secondary" id="cancel-add-modal">Cancel</button>
          <button class="btn btn-primary" id="submit-add-book">Add Book</button>
        </div>
      </div>
    </div>
  `;

  // Event listeners
  document.getElementById('btn-search')?.addEventListener('click', () => {
    catalogCurrentPage = 0;
    loadBooks();
  });

  document.getElementById('search-query')?.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      catalogCurrentPage = 0;
      loadBooks();
    }
  });

  if (isChief) {
    document.getElementById('btn-add-book')?.addEventListener('click', () => {
      document.getElementById('add-book-modal').classList.add('active');
    });
    document.getElementById('close-add-modal')?.addEventListener('click', () => {
      document.getElementById('add-book-modal').classList.remove('active');
    });
    document.getElementById('cancel-add-modal')?.addEventListener('click', () => {
      document.getElementById('add-book-modal').classList.remove('active');
    });
    document.getElementById('submit-add-book')?.addEventListener('click', handleAddBook);
  }

  await loadBooks();
}

/**
 * Fetch and render books.
 */
async function loadBooks() {
  const grid = document.getElementById('book-grid');
  const paginationEl = document.getElementById('pagination');
  if (!grid) return;

  const query = document.getElementById('search-query')?.value || '';
  const category = document.getElementById('search-category')?.value || '';

  let endpoint = `/api/books?page=${catalogCurrentPage}&size=${catalogPageSize}`;
  if (query) endpoint += `&query=${encodeURIComponent(query)}`;
  if (category) endpoint += `&category=${encodeURIComponent(category)}`;

  try {
    const page = await apiRequest(endpoint);
    const books = page.content || [];

    if (books.length === 0) {
      grid.innerHTML = `
        <div class="empty-state" style="grid-column: 1 / -1;">
          <div class="empty-icon">📖</div>
          <p>No books found. Try a different search.</p>
        </div>
      `;
      if (paginationEl) paginationEl.innerHTML = '';
      return;
    }

    const user = getUser();
    const isChief = user && user.role === 'CHIEF_LIBRARIAN';

    grid.innerHTML = books.map(book => `
      <div class="book-card">
        <h3>${escapeHtml(book.title)}</h3>
        <div class="book-author">by ${escapeHtml(book.author)}</div>
        <div class="book-meta"><strong>ISBN:</strong> ${escapeHtml(book.isbn)}</div>
        <div class="book-meta"><strong>Category:</strong> ${escapeHtml(book.category)}</div>
        <div class="book-meta"><strong>Shelf:</strong> ${escapeHtml(book.shelfLocation || '—')}</div>
        <div class="book-footer">
          <span class="badge ${book.availableCopies > 0 ? 'badge-success' : 'badge-danger'}">
            ${book.availableCopies} / ${book.totalCopies} available
          </span>
          ${isChief ? `<button class="btn btn-danger btn-sm" onclick="handleDeleteBook(${book.id})">Delete</button>` : ''}
        </div>
      </div>
    `).join('');

    // Pagination
    if (paginationEl) {
      const totalPages = page.totalPages || 1;
      paginationEl.innerHTML = `
        <button class="btn btn-secondary btn-sm" id="prev-page" ${catalogCurrentPage === 0 ? 'disabled' : ''}>← Previous</button>
        <span>Page ${catalogCurrentPage + 1} of ${totalPages}</span>
        <button class="btn btn-secondary btn-sm" id="next-page" ${catalogCurrentPage >= totalPages - 1 ? 'disabled' : ''}>Next →</button>
      `;
      document.getElementById('prev-page')?.addEventListener('click', () => {
        if (catalogCurrentPage > 0) { catalogCurrentPage--; loadBooks(); }
      });
      document.getElementById('next-page')?.addEventListener('click', () => {
        if (catalogCurrentPage < totalPages - 1) { catalogCurrentPage++; loadBooks(); }
      });
    }
  } catch (error) {
    grid.innerHTML = `<div class="empty-state" style="grid-column: 1 / -1;"><p>Failed to load books. ${escapeHtml(error.message)}</p></div>`;
  }
}

/**
 * Handle adding a new book (CHIEF_LIBRARIAN only).
 */
async function handleAddBook() {
  const isbn = document.getElementById('add-isbn')?.value.trim();
  const title = document.getElementById('add-title')?.value.trim();
  const author = document.getElementById('add-author')?.value.trim();
  const category = document.getElementById('add-category')?.value.trim();
  const totalCopies = parseInt(document.getElementById('add-copies')?.value, 10);
  const shelfLocation = document.getElementById('add-shelf')?.value.trim();

  if (!isbn || !title || !author || !category || !totalCopies || !shelfLocation) {
    showToast('Please fill in all fields.', 'warning');
    return;
  }

  try {
    await apiRequest('/api/books', 'POST', { isbn, title, author, category, totalCopies, shelfLocation });
    showToast('Book added successfully!', 'success');
    document.getElementById('add-book-modal').classList.remove('active');
    catalogCurrentPage = 0;
    await loadBooks();
  } catch (error) {
    showToast(`Failed to add book: ${error.message}`, 'error');
  }
}

/**
 * Handle deleting a book (CHIEF_LIBRARIAN only).
 */
async function handleDeleteBook(bookId) {
  if (!confirm('Are you sure you want to delete this book?')) return;

  try {
    await apiRequest(`/api/books/${bookId}`, 'DELETE');
    showToast('Book deleted successfully.', 'success');
    await loadBooks();
  } catch (error) {
    showToast(`Failed to delete book: ${error.message}`, 'error');
  }
}

/**
 * Escape HTML to prevent XSS.
 */
function escapeHtml(str) {
  if (!str) return '';
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}
