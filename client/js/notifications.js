import { requireAuth, apiFetch, getCurrentUser, formatTimeAgo, showToast } from './main.js';

requireAuth();

const currentUser = getCurrentUser();

document.addEventListener('DOMContentLoaded', () => {
  initSidebar();
  loadNotifications();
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

async function loadNotifications() {
  const container = document.getElementById('notificationsContainer');
  if (!container) return;

  try {
    const notifications = await apiFetch('/notifications');

    if (!notifications || notifications.length === 0) {
      container.innerHTML = `
        <div style="text-align: center; padding: 40px; color: var(--text-muted); background: var(--bg-card); border-radius: var(--radius-lg); border: 1px solid var(--border-color);">
          <i class="fa-solid fa-bell-slash" style="font-size: 2.5rem; margin-bottom: 12px; color: var(--primary);"></i>
          <h3>No notifications yet</h3>
          <p style="font-size: 0.88rem;">When someone interacts with your posts or follows you, you'll see it here.</p>
        </div>
      `;
      return;
    }

    container.innerHTML = notifications.map((n) => renderNotificationCard(n)).join('');
  } catch (err) {
    container.innerHTML = '<p style="color: red; text-align: center;">Failed to load notifications</p>';
  }
}

function renderNotificationCard(n) {
  const sender = n.senderId || { name: 'Someone', username: 'user', profileImage: '' };

  let iconClass = 'fa-bell';
  let iconColor = 'var(--primary)';
  let actionText = 'interacted with your account';

  if (n.type === 'like') {
    iconClass = 'fa-heart';
    iconColor = '#ef4444';
    actionText = 'liked your post';
  } else if (n.type === 'comment') {
    iconClass = 'fa-comment';
    iconColor = '#3b82f6';
    actionText = 'commented on your post';
  } else if (n.type === 'follow') {
    iconClass = 'fa-user-plus';
    iconColor = '#10b981';
    actionText = 'started following you';
  } else if (n.type === 'message') {
    iconClass = 'fa-paper-plane';
    iconColor = '#8b5cf6';
    actionText = 'sent you a direct message';
  }

  return `
    <div class="notification-item ${n.isRead ? '' : 'unread'}" id="notif-${n._id}">
      <div style="position: relative;">
        <img src="${sender.profileImage || '/assets/avatar-placeholder.svg'}" class="avatar" style="width: 44px; height: 44px;">
        <span style="position: absolute; bottom: -2px; right: -2px; background: var(--bg-card); border-radius: 50%; padding: 2px; color: ${iconColor}; font-size: 0.75rem;">
          <i class="fa-solid ${iconClass}"></i>
        </span>
      </div>

      <div style="flex: 1;">
        <div style="font-size: 0.88rem; color: var(--text-main);">
          <strong>${sender.name}</strong> ${actionText}
        </div>
        <div style="font-size: 0.75rem; color: var(--text-muted); margin-top: 4px;">
          ${formatTimeAgo(n.createdAt)}
        </div>
      </div>

      ${!n.isRead ? `<button class="btn-outline" style="padding: 4px 10px; font-size: 0.75rem;" onclick="markSingleRead('${n._id}')">Read</button>` : ''}
    </div>
  `;
}

window.markSingleRead = async (id) => {
  try {
    await apiFetch(`/notifications/${id}/read`, { method: 'PUT' });
    const item = document.getElementById(`notif-${id}`);
    if (item) {
      item.classList.remove('unread');
      const btn = item.querySelector('button');
      if (btn) btn.remove();
    }
  } catch (err) {
    showToast('Failed to mark read', 'error');
  }
};

window.markAllNotificationsRead = async () => {
  try {
    await apiFetch('/notifications/read-all', { method: 'PUT' });
    showToast('All notifications marked as read');
    loadNotifications();
  } catch (err) {
    showToast('Failed to mark all as read', 'error');
  }
};
