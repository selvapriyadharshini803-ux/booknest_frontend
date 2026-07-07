// ============================================
// BookNest — Holds View
// ============================================

/**
 * Render the holds (reservations) view.
 */
async function renderHolds(container) {
  container.innerHTML = `
    <div class="page-header">
      <h1>📌 Book Holds</h1>
    </div>

    <div class="card">
      <div class="card-header">
        <h3>Place a Hold</h3>
      </div>
      <p style="font-size: 0.85rem; color: var(--color-gray-500); margin-bottom: 1rem;">
        Reserve a book that is currently unavailable. You'll be notified when it's ready for pickup.
      </p>
      <div class="form-row">
        <div class="form-group">
          <label class="form-label">Account ID</label>
          <input type="number" class="form-input" id="hold-account-id" placeholder="Your Account ID" min="1" />
        </div>
        <div class="form-group">
          <label class="form-label">Book ID</label>
          <input type="number" class="form-input" id="hold-book-id" placeholder="Book ID to reserve" min="1" />
        </div>
      </div>
      <button class="btn btn-primary" id="btn-place-hold">Place Hold</button>
    </div>

    <div class="section mt-2">
      <div class="section-title">Hold Confirmation</div>
      <div id="hold-result">
        <div class="empty-state">
          <div class="empty-icon">📝</div>
          <p>Place a hold above to see the confirmation here.</p>
        </div>
      </div>
    </div>

    <div class="section mt-2">
      <div class="section-title">All Holds</div>
      <div id="holds-list">
        <div class="loading-center"><div class="spinner"></div> Loading holds...</div>
      </div>
    </div>
  `;

  // Auto-fill account ID if available
  const user = getUser();
  if (user && user.accountId) {
    const accountInput = document.getElementById('hold-account-id');
    if (accountInput) accountInput.value = user.accountId;
  }

  document.getElementById('btn-place-hold')?.addEventListener('click', handlePlaceHold);

  // Load existing holds from the backend
  await loadHolds();
}

/**
 * Load holds from the backend and render them.
 */
async function loadHolds() {
  const holdsListDiv = document.getElementById('holds-list');
  if (!holdsListDiv) return;

  try {
    const holds = await apiRequest('/api/holds');

    if (!holds || holds.length === 0) {
      holdsListDiv.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">📋</div>
          <p>No holds found.</p>
        </div>
      `;
      return;
    }

    holdsListDiv.innerHTML = `
      <div class="card">
        <table>
          <thead>
            <tr>
              <th>Hold ID</th>
              <th>Book</th>
              <th>Account</th>
              <th>Request Date</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            ${holds.map(h => `
              <tr>
                <td>${h.id}</td>
                <td>${escapeHtml(h.bookTitle || '—')} (ID: ${h.bookId})</td>
                <td>${escapeHtml(h.accountName || '—')} (ID: ${h.accountId})</td>
                <td>${formatDate(h.requestDate)}</td>
                <td>${getHoldStatusBadge(h.status)}</td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  } catch (error) {
    console.error('[BookNest] Failed to load holds:', error);
    holdsListDiv.innerHTML = `<div class="empty-state"><p>Failed to load holds. ${escapeHtml(error.message)}</p></div>`;
  }
}

/**
 * Handle placing a hold.
 */
async function handlePlaceHold() {
  const accountId = parseInt(document.getElementById('hold-account-id')?.value, 10);
  const bookId = parseInt(document.getElementById('hold-book-id')?.value, 10);
  const resultDiv = document.getElementById('hold-result');

  if (!accountId || !bookId) {
    showToast('Please enter both Account ID and Book ID.', 'warning');
    return;
  }

  try {
    const hold = await apiRequest(`/api/holds/${accountId}/${bookId}`, 'POST');
    showToast('Hold placed successfully!', 'success');

    // Display the hold confirmation
    if (resultDiv) {
      resultDiv.innerHTML = `
        <div class="card">
          <table>
            <tbody>
              <tr><th style="width: 140px;">Hold ID</th><td>${hold.id}</td></tr>
              <tr><th>Book</th><td>${escapeHtml(hold.bookTitle || '—')} (ID: ${hold.bookId})</td></tr>
              <tr><th>Account</th><td>${escapeHtml(hold.accountName || '—')} (ID: ${hold.accountId})</td></tr>
              <tr><th>Request Date</th><td>${formatDate(hold.requestDate)}</td></tr>
              <tr><th>Status</th><td>${getHoldStatusBadge(hold.status)}</td></tr>
            </tbody>
          </table>
        </div>
      `;
    }

    // Reload the full holds list from the backend
    await loadHolds();

    document.getElementById('hold-book-id').value = '';
  } catch (error) {
    console.error('[BookNest] Failed to place hold:', error);
    showToast(`Failed to place hold: ${error.message}`, 'error');
  }
}

/**
 * Get a status badge for hold statuses.
 */
function getHoldStatusBadge(status) {
  const map = {
    PENDING: 'badge-warning',
    READY_FOR_PICKUP: 'badge-info',
    FULFILLED: 'badge-success',
    CANCELLED: 'badge-danger',
  };
  const cls = map[status] || 'badge-gray';
  const label = status ? status.replace(/_/g, ' ') : '—';
  return `<span class="badge ${cls}">${label}</span>`;
}
