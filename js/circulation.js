// ============================================
// BookNest — Circulation View
// ============================================

/**
 * Render the circulation view (staff/librarian only).
 */
async function renderCirculation(container) {
  container.innerHTML = `
    <div class="page-header">
      <h1>🔄 Circulation Desk</h1>
    </div>

    <div class="section">
      <div class="form-row">
        <!-- Issue Book -->
        <div class="card" style="flex: 1; min-width: 280px;">
          <div class="card-header">
            <h3>Issue a Book</h3>
          </div>
          <div class="form-group">
            <label class="form-label">Book ID</label>
            <input type="number" class="form-input" id="issue-book-id" placeholder="Library Book ID" min="1" />
          </div>
          <div class="form-group">
            <label class="form-label">Account ID</label>
            <input type="number" class="form-input" id="issue-account-id" placeholder="Patron Account ID" min="1" />
          </div>
          <button class="btn btn-primary" id="btn-issue">Issue Book</button>
        </div>

        <!-- Return Book -->
        <div class="card" style="flex: 1; min-width: 280px;">
          <div class="card-header">
            <h3>Return a Book</h3>
          </div>
          <div class="form-group">
            <label class="form-label">Issue Record ID</label>
            <input type="number" class="form-input" id="return-issue-id" placeholder="Issue Record ID" min="1" />
          </div>
          <button class="btn btn-success" id="btn-return">Return Book</button>
        </div>
      </div>
    </div>

    <div class="section">
      <div class="section-title">Circulation Records</div>
      <div class="table-container" id="circulation-table-container">
        <div class="loading-center"><div class="spinner"></div> Loading records...</div>
      </div>
    </div>
  `;

  // Event listeners
  document.getElementById('btn-issue')?.addEventListener('click', handleIssueBook);
  document.getElementById('btn-return')?.addEventListener('click', handleReturnBook);

  await loadCirculationRecords();
}

/**
 * Handle issuing a book.
 */
async function handleIssueBook() {
  const libraryBookId = parseInt(document.getElementById('issue-book-id')?.value, 10);
  const libraryAccountId = parseInt(document.getElementById('issue-account-id')?.value, 10);

  if (!libraryBookId || !libraryAccountId) {
    showToast('Please enter both Book ID and Account ID.', 'warning');
    return;
  }

  try {
    await apiRequest('/api/circulation/issue', 'POST', { libraryBookId, libraryAccountId });
    showToast('Book issued successfully!', 'success');
    document.getElementById('issue-book-id').value = '';
    document.getElementById('issue-account-id').value = '';
    await loadCirculationRecords();
  } catch (error) {
    showToast(`Failed to issue book: ${error.message}`, 'error');
  }
}

/**
 * Handle returning a book.
 */
async function handleReturnBook() {
  const issueId = parseInt(document.getElementById('return-issue-id')?.value, 10);

  if (!issueId) {
    showToast('Please enter the Issue Record ID.', 'warning');
    return;
  }

  try {
    await apiRequest(`/api/circulation/return/${issueId}`, 'POST');
    showToast('Book returned successfully!', 'success');
    document.getElementById('return-issue-id').value = '';
    await loadCirculationRecords();
  } catch (error) {
    showToast(`Failed to return book: ${error.message}`, 'error');
  }
}

/**
 * Load and render all circulation records.
 */
async function loadCirculationRecords() {
  const tableContainer = document.getElementById('circulation-table-container');
  if (!tableContainer) return;

  try {
    const records = await apiRequest('/api/circulation/records');

    if (!records || records.length === 0) {
      tableContainer.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">📋</div>
          <p>No circulation records found.</p>
        </div>
      `;
      return;
    }

    tableContainer.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>ID</th>
            <th>Book Title</th>
            <th>Patron</th>
            <th>Issue Date</th>
            <th>Due Date</th>
            <th>Return Date</th>
            <th>Status</th>
            <th>Fine</th>
          </tr>
        </thead>
        <tbody>
          ${records.map(r => `
            <tr>
              <td>${r.id}</td>
              <td>${escapeHtml(r.bookTitle || '—')}</td>
              <td>${escapeHtml(r.accountName || '—')}</td>
              <td>${formatDate(r.issueDate)}</td>
              <td>${formatDate(r.dueDate)}</td>
              <td>${r.returnDate ? formatDate(r.returnDate) : '—'}</td>
              <td>${getStatusBadge(r.status)}</td>
              <td>${r.fineAmount ? '$' + parseFloat(r.fineAmount).toFixed(2) : '$0.00'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  } catch (error) {
    tableContainer.innerHTML = `<div class="empty-state"><p>Failed to load records. ${escapeHtml(error.message)}</p></div>`;
  }
}

/**
 * Get a status badge HTML for issue statuses.
 */
function getStatusBadge(status) {
  const map = {
    ISSUED: 'badge-info',
    RETURNED: 'badge-success',
    OVERDUE: 'badge-danger',
    LOST: 'badge-gray',
  };
  const cls = map[status] || 'badge-gray';
  return `<span class="badge ${cls}">${status || '—'}</span>`;
}

/**
 * Format an ISO datetime string for display.
 */
function formatDate(isoString) {
  if (!isoString) return '—';
  try {
    const date = new Date(isoString);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return isoString;
  }
}
