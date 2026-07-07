// ============================================
// BookNest — API Client
// ============================================

// Primary and fallback base URLs.
// Browsers treat "localhost" and "127.0.0.1" as different origins,
// and on some Windows setups "localhost" resolves to IPv6 (::1)
// while the backend only binds to IPv4 (127.0.0.1).
// We probe both to find the one that works.
const API_URLS = [
  'https://booknest-backend-tpur.onrender.com'
];

// This will be set to the first working URL after a successful connection.
let API_BASE = API_URLS[0];
let _baseUrlResolved = false;

/**
 * Probe each candidate URL with a lightweight request to find one that works.
 * Caches the result so subsequent calls skip the probe.
 */
async function resolveApiBase() {
  if (_baseUrlResolved) return API_BASE;

  for (const url of API_URLS) {
    try {
      // Use a simple GET to the auth path (permitAll) as a connectivity test.
      // We expect a 405 (Method Not Allowed) or 404 — that's fine, it means the server responded.
      const response = await fetch(`${url}/api/auth/login`, {
        method: 'OPTIONS',
        mode: 'cors',
      });
      // Any response (even an error status) means the server is reachable.
      console.log(`[BookNest] Connected to backend at ${url}`);
      API_BASE = url;
      _baseUrlResolved = true;
      return API_BASE;
    } catch (err) {
      console.warn(`[BookNest] Cannot reach ${url}:`, err.message);
      // Try the next URL
    }
  }

  // None worked — fall back to the first URL so error messages are sensible
  console.error('[BookNest] Could not connect to any backend URL. Tried:', API_URLS);
  API_BASE = API_URLS[0];
  _baseUrlResolved = true; // Don't keep retrying on every request
  return API_BASE;
}

/**
 * Make an authenticated API request.
 * Automatically attaches the JWT Bearer token from localStorage.
 *
 * @param {string} endpoint - The API path (e.g., '/api/books')
 * @param {string} method - HTTP method (GET, POST, PUT, DELETE, PATCH)
 * @param {object|null} body - Request body (will be JSON.stringify'd)
 * @param {object} options - Additional options
 * @param {boolean} options.skipAuthRedirect - If true, don't auto-redirect on 401 (used for login)
 * @returns {Promise<any>} - Parsed JSON response
 */
async function apiRequest(endpoint, method = 'GET', body = null, options = {}) {
  // Make sure we've resolved the working backend URL
  await resolveApiBase();

  const headers = {};

  // Only set Content-Type for requests that have a body
  if (body && method !== 'GET') {
    headers['Content-Type'] = 'application/json';
  }

  const token = localStorage.getItem('token');
  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  const config = { method, headers };
  if (body && method !== 'GET') {
    config.body = JSON.stringify(body);
  }

  const fullUrl = `${API_BASE}${endpoint}`;
  console.log(`[BookNest] ${method} ${fullUrl}`, body ? JSON.stringify(body) : '');

  let response;
  try {
    response = await fetch(fullUrl, config);
  } catch (networkError) {
    // Network-level failure (backend not running, DNS error, CORS blocking)
    console.error(`[BookNest] Network error on ${method} ${fullUrl}:`, networkError);
    console.error('[BookNest] This usually means:');
    console.error('  1. The Spring Boot backend is not running on port 8080');
    console.error('  2. CORS is blocking the request (check browser Network tab for a failed preflight)');
    console.error('  3. localhost is resolving to IPv6 (::1) but the backend binds to IPv4 (127.0.0.1)');
    throw new Error('Cannot connect to the server. Make sure the backend is running on port 8080. Check the browser console for details.');
  }

  console.log(`[BookNest] Response: ${response.status} ${response.statusText}`);

  // Try to parse as JSON; some endpoints return plain strings
  const text = await response.text();
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    data = text;
  }

  // Handle success
  if (response.ok) {
    return data;
  }

  // --- Error handling below ---

  // Handle 401 — Unauthorized
  if (response.status === 401) {
    if (options.skipAuthRedirect) {
      const message = extractErrorMessage(data) || 'Invalid email or password.';
      console.warn(`[BookNest] Auth error (401): ${message}`);
      throw new Error(message);
    }

    // For all other requests, the token has expired — clear and redirect
    localStorage.clear();
    showToast('Session expired. Please log in again.', 'error');
    setTimeout(() => {
      window.location.href = 'index.html';
    }, 1500);
    throw new Error('Unauthorized');
  }

  // Handle 403 — Forbidden
  if (response.status === 403) {
    console.warn('[BookNest] Forbidden (403):', data);
    showToast('You do not have permission for this action.', 'error');
    throw new Error('Forbidden');
  }

  // Handle 400 — Bad Request (validation errors)
  if (response.status === 400 && typeof data === 'object' && data !== null) {
    const messages = Object.values(data).join(', ');
    console.warn('[BookNest] Validation error (400):', data);
    throw new Error(messages || 'Validation failed.');
  }

  // Handle all other errors
  const message = extractErrorMessage(data) || `Request failed (${response.status})`;
  console.error(`[BookNest] Error ${response.status}:`, data);
  throw new Error(message);
}

/**
 * Extract a human-readable error message from various backend response formats.
 */
function extractErrorMessage(data) {
  if (!data) return null;
  if (typeof data === 'string') return data;
  if (typeof data === 'object') {
    if (data.message) return data.message;
    if (data.error) return data.error;
    const values = Object.values(data);
    if (values.length > 0 && values.every(v => typeof v === 'string')) {
      return values.join(', ');
    }
  }
  return null;
}

// ============================================
// Toast Notification System
// ============================================

function getOrCreateToastContainer() {
  let container = document.getElementById('toast-container');
  if (!container) {
    container = document.createElement('div');
    container.id = 'toast-container';
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  return container;
}

/**
 * Show a toast notification.
 * @param {string} message
 * @param {'success'|'error'|'warning'|'info'} type
 * @param {number} duration - Auto-dismiss in ms
 */
function showToast(message, type = 'info', duration = 3500) {
  const container = getOrCreateToastContainer();
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 200);
  }, duration);
}
