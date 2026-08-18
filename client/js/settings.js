import { requireAuth, apiFetch, getCurrentUser, clearAuth, showToast } from './main.js';

requireAuth();

const currentUser = getCurrentUser();

document.addEventListener('DOMContentLoaded', () => {
  initSidebar();
  updateThemeButtonLabel();

  const pwForm = document.getElementById('changePasswordForm');
  if (pwForm) {
    pwForm.addEventListener('submit', handleChangePassword);
  }
});

function initSidebar() {
  if (!currentUser) return;
  const avatarEl = document.getElementById('sidebarAvatar');
  if (avatarEl) {
    avatarEl.src = currentUser.profileImage || '/assets/avatar-placeholder.svg';
  }
  const nameEl = document.getElementById('sidebarName');
  if (nameEl) nameEl.textContent = currentUser.name;
  const usernameEl = document.getElementById('sidebarUsername');
  if (usernameEl) usernameEl.textContent = `@${currentUser.username}`;
}

function updateThemeButtonLabel() {
  const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
  const btn = document.getElementById('themeToggleBtn');
  if (btn) {
    if (currentTheme === 'dark') {
      btn.innerHTML = '<i class="fa-solid fa-sun"></i> Light Theme';
    } else {
      btn.innerHTML = '<i class="fa-solid fa-moon"></i> Dark Theme';
    }
  }
}

window.toggleThemeSetting = () => {
  const currentTheme = document.documentElement.getAttribute('data-theme') || 'light';
  const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', newTheme);
  localStorage.setItem('social_app_theme', newTheme);
  updateThemeButtonLabel();
};

async function handleChangePassword(e) {
  e.preventDefault();
  const currentPassword = document.getElementById('currentPasswordInput').value.trim();
  const newPassword = document.getElementById('newPasswordInput').value.trim();

  if (!currentPassword || !newPassword) {
    showToast('Please enter both current and new password', 'error');
    return;
  }

  try {
    const res = await apiFetch('/users/change-password', {
      method: 'PUT',
      body: JSON.stringify({ oldPassword: currentPassword, newPassword }),
    });

    if (res) {
      showToast('Password updated successfully!');
      document.getElementById('changePasswordForm').reset();
    }
  } catch (err) {
    showToast(err.message || 'Failed to update password', 'error');
  }
}

window.handleLogout = () => {
  clearAuth();
  showToast('Logged out successfully');
  window.location.href = '/login.html';
};
