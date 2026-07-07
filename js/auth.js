// ============================================
// BookNest — Authentication Module
// ============================================

/**
 * Login with email and password.
 * Stores token, accountId, email, fullName, and role in localStorage.
 */
async function login(email, password) {
  // Pass skipAuthRedirect so a 401 (bad credentials) doesn't auto-redirect
  const data = await apiRequest('/api/auth/login', 'POST', { email, password }, { skipAuthRedirect: true });

  localStorage.setItem('token', data.token);
  localStorage.setItem('accountId', data.accountId);
  localStorage.setItem('email', data.email);
  localStorage.setItem('fullName', data.fullName);
  localStorage.setItem('role', data.role);

  return data;
}

/**
 * Register a new account.
 */
async function register(fullName, email, password, role) {
  // Pass skipAuthRedirect so errors don't trigger a redirect loop
  const data = await apiRequest('/api/auth/register', 'POST', {
    fullName,
    email,
    password,
    role,
  }, { skipAuthRedirect: true });
  return data;
}

/**
 * Logout — clear all stored data and redirect to login.
 */
function logout() {
  localStorage.clear();
  window.location.href = 'index.html';
}

/**
 * Get the current logged-in user info from localStorage.
 * Returns null if not authenticated.
 */
function getUser() {
  const token = localStorage.getItem('token');
  if (!token) return null;

  return {
    token,
    accountId: localStorage.getItem('accountId'),
    email: localStorage.getItem('email'),
    fullName: localStorage.getItem('fullName'),
    role: localStorage.getItem('role'),
  };
}

/**
 * Check if a user is currently authenticated.
 */
function isAuthenticated() {
  return !!localStorage.getItem('token');
}

/**
 * Check if the current user has one of the given roles.
 * @param {...string} roles
 * @returns {boolean}
 */
function hasRole(...roles) {
  const user = getUser();
  return user && roles.includes(user.role);
}
