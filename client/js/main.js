/* ==========================================================================
   GLOBAL UTILITIES & APP STATE MANAGER
   ========================================================================== */

const API_BASE = '/api';

// Auth State
export function getToken() {
  return localStorage.getItem('social_app_token');
}

export function getCurrentUser() {
  const userStr = localStorage.getItem('social_app_user');
  try {
    return userStr ? JSON.parse(userStr) : null;
  } catch {
    return null;
  }
}

export function setAuth(token, user) {
  localStorage.setItem('social_app_token', token);
  localStorage.setItem('social_app_user', JSON.stringify(user));
}

export function clearAuth() {
  localStorage.removeItem('social_app_token');
  localStorage.removeItem('social_app_user');
  window.location.href = '/login.html';
}

// Sync latest current user state from API
export async function syncCurrentUser() {
  const token = getToken();
  if (!token) return null;
  try {
    const user = await apiFetch('/auth/me');
    if (user) {
      localStorage.setItem('social_app_user', JSON.stringify(user));
    }
    return user;
  } catch (err) {
    console.warn('Failed to sync current user state:', err);
    return null;
  }
}

// Redirect if unauthenticated
export function requireAuth() {
  const token = getToken();
  if (!token) {
    window.location.href = '/login.html';
  } else {
    // Sync fresh user data in background
    syncCurrentUser();
  }
}

// Global API Fetcher Wrapper
export async function apiFetch(endpoint, options = {}) {
  const token = getToken();
  const headers = {
    ...(options.headers || {}),
  };

  if (!(options.body instanceof FormData)) {
    headers['Content-Type'] = 'application/json';
  }

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${API_BASE}${endpoint}`, {
      ...options,
      headers,
    });

    if (response.status === 401) {
      clearAuth();
      return null;
    }

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'API request failed');
    }

    return data;
  } catch (error) {
    console.error(`API Error on ${endpoint}:`, error);
    throw error;
  }
}

// Relative Time Formatter
export function formatTimeAgo(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const seconds = Math.floor((now - date) / 1000);

  if (seconds < 60) return 'Just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  const months = Math.floor(days / 30);
  return `${months}mo ago`;
}

// Toast Notifications
export function showToast(message, type = 'success') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }

  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `
    <i class="fa-solid ${type === 'success' ? 'fa-circle-check' : 'fa-circle-exclamation'}"></i>
    <span>${message}</span>
  `;

  container.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateX(100%)';
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

// Theme Manager
export function initTheme() {
  const savedTheme = localStorage.getItem('social_app_theme') || 'light';
  document.documentElement.setAttribute('data-theme', savedTheme);
  
  const themeToggle = document.getElementById('themeToggleBtn');
  if (themeToggle) {
    themeToggle.innerHTML = savedTheme === 'dark' 
      ? '<i class="fa-solid fa-sun"></i><span>Light Mode</span>' 
      : '<i class="fa-solid fa-moon"></i><span>Dark Mode</span>';
  }
}

export function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'light';
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('social_app_theme', next);
  initTheme();
}

// Initialize Theme on load
document.addEventListener('DOMContentLoaded', () => {
  initTheme();
});
