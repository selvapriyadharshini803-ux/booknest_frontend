// ============================================
// BookNest — Dashboard View (Patron Home)
// ============================================

/**
 * Render the dashboard/home view.
 * Shows a welcome message and the patron's own fines.
 */
async function renderDashboard(container) {
  const user = getUser();
  const displayName = user ? escapeHtml(user.fullName) : 'User';
  const accountId = user ? user.accountId : null;

  container.innerHTML = `
    <div class="page-header">
      <h1>🏠 Dashboard</h1>
    </div>

    <div class="card mb-2">
      <h2>Welcome back, ${displayName}!</h2>
      <p style="color: var(--color-gray-500); margin-top: 0.35rem; font-size: 0.9rem;">
        Here's an overview of your library activity.
      </p>
    </div>

    <div class="section mt-2">
      <div class="section-title">💰 My Fines</div>
      <div class="card">
        <div class="table-container" id="dashboard-fines-container">
          <div class="loading-center"><div class="spinner"></div> Loading your fines...</div>
        </div>
      </div>
    </div>

    <div class="section mt-2">
      <div class="section-title">Quick Links</div>
      <div class="form-row">
        <a href="#catalog" class="card" style="flex: 1; min-width: 160px; text-align: center; text-decoration: none; color: inherit; transition: box-shadow 0.15s;">
          <div style="font-size: 2rem; margin-bottom: 0.5rem;">📚</div>
          <strong>Browse Catalog</strong>
          <p style="font-size: 0.8rem; color: var(--color-gray-500); margin-top: 0.25rem;">Search and explore books</p>
        </a>
        <a href="#holds" class="card" style="flex: 1; min-width: 160px; text-align: center; text-decoration: none; color: inherit; transition: box-shadow 0.15s;">
          <div style="font-size: 2rem; margin-bottom: 0.5rem;">📌</div>
          <strong>My Holds</strong>
          <p style="font-size: 0.8rem; color: var(--color-gray-500); margin-top: 0.25rem;">Place or view reservations</p>
        </a>
      </div>
    </div>
  `;

  // Load the patron's fines
  await loadDashboardFines(accountId);
}

/**
 * Load and render fines for the currently logged-in patron.
 * Fetches all payments from /payments and filters client-side by accountId.
 */
async function loadDashboardFines(accountId) {
  const finesContainer = document.getElementById('dashboard-fines-container');
  if (!finesContainer) return;

  try {
    const allPayments = await apiRequest('/api/payments');

    // Filter payments for the current patron
    let myPayments = allPayments || [];
    if (accountId) {
      myPayments = myPayments.filter(p => {
        // The DTO has a flat accountId field
        return p.accountId && String(p.accountId) === String(accountId);
      });
    }

    if (!myPayments || myPayments.length === 0) {
      finesContainer.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">✅</div>
          <p>You have no outstanding fines. Keep up the great work!</p>
        </div>
      `;
      return;
    }

    // Calculate totals
    const totalAmount = myPayments.reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);
    const pendingPayments = myPayments.filter(p => p.paymentStatus === 'PENDING');
    const pendingAmount = pendingPayments.reduce((sum, p) => sum + parseFloat(p.amount || 0), 0);

    finesContainer.innerHTML = `
      <div class="form-row mb-2" style="gap: 1rem;">
        <div style="flex: 1; text-align: center; padding: 0.75rem; background: var(--color-gray-50); border-radius: var(--radius);">
          <div style="font-size: 1.25rem; font-weight: 700; color: var(--color-gray-900);">$${totalAmount.toFixed(2)}</div>
          <div style="font-size: 0.8rem; color: var(--color-gray-500);">Total Fines</div>
        </div>
        <div style="flex: 1; text-align: center; padding: 0.75rem; background: ${pendingAmount > 0 ? 'var(--color-warning-light)' : 'var(--color-success-light)'}; border-radius: var(--radius);">
          <div style="font-size: 1.25rem; font-weight: 700; color: ${pendingAmount > 0 ? 'var(--color-warning)' : 'var(--color-success)'};">$${pendingAmount.toFixed(2)}</div>
          <div style="font-size: 0.8rem; color: var(--color-gray-500);">Pending</div>
        </div>
      </div>
      <table>
        <thead>
          <tr>
            <th>Payment ID</th>
            <th>Amount</th>
            <th>Payment Date</th>
            <th>Status</th>
            <th>Issue Record ID</th>
          </tr>
        </thead>
        <tbody>
          ${myPayments.map(p => `
            <tr>
              <td>${p.id || '—'}</td>
              <td>$${parseFloat(p.amount || 0).toFixed(2)}</td>
              <td>${formatDate(p.paymentDate)}</td>
              <td>${getFineStatusBadge(p.paymentStatus)}</td>
              <td>${p.bookIssueRecordId || '—'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  } catch (error) {
    console.error('[BookNest] Failed to load dashboard fines:', error);
    finesContainer.innerHTML = `
      <div class="empty-state">
        <p>Unable to load your fines. ${escapeHtml(error.message)}</p>
      </div>
    `;
  }
}

/**
 * Get a status badge for fine payment statuses.
 */
function getFineStatusBadge(status) {
  const map = {
    PENDING: 'badge-warning',
    PAID: 'badge-success',
    WAIVED: 'badge-gray',
  };
  const cls = map[status] || 'badge-gray';
  return `<span class="badge ${cls}">${status || '—'}</span>`;
}
