// ============================================
// BookNest — Router (Hash-based view switching)
// ============================================

const VIEWS = {
  dashboard: { label: 'Dashboard', render: renderDashboard, roles: null },
  catalog: { label: 'Catalog', render: renderCatalog, roles: null },
  circulation: { label: 'Circulation', render: renderCirculation, roles: ['CHIEF_LIBRARIAN', 'LIBRARIAN_STAFF'] },
  holds: { label: 'Holds', render: renderHolds, roles: null },
};

/**
 * Initialize the router. Call this on page load.
 */
function initRouter() {
  // Set up user info in navbar
  const user = getUser();
  if (!user) {
    window.location.href = 'index.html';
    return;
  }

  const userNameEl = document.getElementById('user-name');
  const userRoleEl = document.getElementById('user-role');
  if (userNameEl) userNameEl.textContent = user.fullName;
  if (userRoleEl) userRoleEl.textContent = formatRole(user.role);

  // Build navigation links based on role
  buildNavLinks(user);

  // Listen for hash changes
  window.addEventListener('hashchange', handleRoute);

  // Handle initial route
  handleRoute();
}

/**
 * Build nav links, hiding views the user's role doesn't have access to.
 */
function buildNavLinks(user) {
  const navList = document.getElementById('nav-links');
  if (!navList) return;
  navList.innerHTML = '';

  for (const [key, view] of Object.entries(VIEWS)) {
    // Skip if view requires specific roles and user doesn't have them
    if (view.roles && !view.roles.includes(user.role)) {
      continue;
    }

    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = `#${key}`;
    a.textContent = view.label;
    a.id = `nav-${key}`;
    li.appendChild(a);
    navList.appendChild(li);
  }
}

/**
 * Handle the current hash route.
 */
function handleRoute() {
  const hash = window.location.hash.replace('#', '') || 'dashboard';
  navigateTo(hash);
}

/**
 * Navigate to a specific view.
 */
function navigateTo(viewName) {
  const view = VIEWS[viewName];
  const user = getUser();
  const content = document.getElementById('view-content');

  if (!view || !content) {
    window.location.hash = '#dashboard';
    return;
  }

  // Role check
  if (view.roles && (!user || !view.roles.includes(user.role))) {
    showToast('You do not have access to this section.', 'warning');
    window.location.hash = '#dashboard';
    return;
  }

  // Update active nav link
  document.querySelectorAll('#nav-links a').forEach(a => {
    a.classList.remove('active');
  });
  const activeLink = document.getElementById(`nav-${viewName}`);
  if (activeLink) activeLink.classList.add('active');

  // Clear content and render view
  content.innerHTML = '<div class="loading-center"><div class="spinner"></div> Loading...</div>';
  view.render(content);
}

/**
 * Format role string for display.
 * e.g., "CHIEF_LIBRARIAN" → "Chief Librarian"
 */
function formatRole(role) {
  if (!role) return '';
  return role
    .split('_')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}
