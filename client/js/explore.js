import { requireAuth, apiFetch, getCurrentUser, formatTimeAgo, showToast } from './main.js';

requireAuth();

const currentUser = getCurrentUser();
let currentExploreTab = 'trending';

document.addEventListener('DOMContentLoaded', () => {
  initSidebar();
  loadExploreContent();

  const searchInput = document.getElementById('exploreSearchInput');
  if (searchInput) {
    let timeout;
    searchInput.addEventListener('input', (e) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        loadExploreContent(e.target.value.trim());
      }, 350);
    });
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

window.switchExploreTab = (tab) => {
  currentExploreTab = tab;
  document.getElementById('tabTrending').classList.toggle('active', tab === 'trending');
  document.getElementById('tabUsers').classList.toggle('active', tab === 'users');

  const query = document.getElementById('exploreSearchInput')?.value.trim() || '';
  loadExploreContent(query);
};

async function loadExploreContent(searchQuery = '') {
  const container = document.getElementById('exploreContentContainer');
  if (!container) return;

  container.innerHTML = '<div class="spinner"></div>';

  if (currentExploreTab === 'trending') {
    try {
      let url = '/posts?filter=popular';
      if (searchQuery) url += `&search=${encodeURIComponent(searchQuery)}`;

      const posts = await apiFetch(url);

      if (!posts || posts.length === 0) {
        container.innerHTML = '<p style="text-align:center; padding:30px; color:var(--text-muted);">No posts found matching search.</p>';
        return;
      }

      container.innerHTML = posts.map((post) => renderExplorePost(post)).join('');
    } catch (err) {
      container.innerHTML = '<p style="color:red; text-align:center;">Error loading trending posts</p>';
    }
  } else {
    try {
      let url = '/users';
      if (searchQuery) url += `?search=${encodeURIComponent(searchQuery)}`;

      const users = await apiFetch(url);

      if (!users || users.length === 0) {
        container.innerHTML = '<p style="text-align:center; padding:30px; color:var(--text-muted);">No users found.</p>';
        return;
      }

      const filtered = users.filter((u) => u._id !== currentUser._id);

      container.innerHTML = `
        <div class="widget-card">
          ${filtered.map((u) => renderUserCard(u)).join('')}
        </div>
      `;
    } catch (err) {
      container.innerHTML = '<p style="color:red; text-align:center;">Error loading users</p>';
    }
  }
}

function renderExplorePost(post) {
  const isLiked = post.likes && post.likes.some((u) => (u._id || u) === currentUser._id);
  const authorName = post.userId ? post.userId.name : 'User';
  const authorUsername = post.userId ? post.userId.username : 'user';
  const authorAvatar = post.userId ? post.userId.profileImage : '';
  const authorId = post.userId ? (post.userId._id || post.userId) : '#';

  return `
    <div class="post-card">
      <div class="post-header">
        <a href="/profile.html?id=${authorId}" class="post-author">
          <img src="${authorAvatar || '/assets/avatar-placeholder.svg'}" class="avatar" alt="${authorName}">
          <div>
            <div class="post-author-name">${authorName}</div>
            <div class="post-author-username">@${authorUsername} • <span class="post-time">${formatTimeAgo(post.createdAt)}</span></div>
          </div>
        </a>
      </div>

      ${post.caption ? `<div class="post-caption">${post.caption}</div>` : ''}

      ${post.image ? `<div class="post-media"><img src="${post.image}" alt="Post"></div>` : ''}

      <div class="post-stats">
        <span><strong>${post.likes ? post.likes.length : 0}</strong> Likes</span>
        <span><strong>${post.comments ? post.comments.length : 0}</strong> Comments</span>
      </div>
    </div>
  `;
}

function renderUserCard(user) {
  const isFollowing = currentUser.following && currentUser.following.includes(user._id);

  return `
    <div class="user-list-item" style="padding: 12px 0; border-bottom: 1px solid var(--border-color);">
      <a href="/profile.html?id=${user._id}" class="user-list-info">
        <img src="${user.profileImage || '/assets/avatar-placeholder.svg'}" class="avatar" style="width: 44px; height: 44px;">
        <div>
          <div style="font-weight: 700; font-size: 0.92rem; color: var(--text-main);">${user.name}</div>
          <div style="font-size: 0.8rem; color: var(--text-muted);">@${user.username}</div>
          <div style="font-size: 0.78rem; color: var(--text-muted); margin-top:2px;">${user.bio || ''}</div>
        </div>
      </a>
      <button class="${isFollowing ? 'btn-secondary' : 'btn-outline'}" 
              style="padding: 6px 16px; font-size: 0.8rem;"
              onclick="toggleExploreFollow('${user._id}', this)">
        ${isFollowing ? 'Following' : 'Follow'}
      </button>
    </div>
  `;
}

window.toggleExploreFollow = async (userId, btnEl) => {
  const isFollowing = btnEl.textContent.trim() === 'Following';
  const endpoint = isFollowing ? `/users/unfollow/${userId}` : `/users/follow/${userId}`;

  try {
    const res = await apiFetch(endpoint, { method: 'PUT' });
    if (res) {
      if (isFollowing) {
        btnEl.textContent = 'Follow';
        btnEl.className = 'btn-outline';
        currentUser.following = currentUser.following.filter((id) => id !== userId);
      } else {
        btnEl.textContent = 'Following';
        btnEl.className = 'btn-secondary';
        currentUser.following.push(userId);
      }
      localStorage.setItem('social_app_user', JSON.stringify(currentUser));
      showToast(res.message);
    }
  } catch (err) {
    showToast('Failed to change follow status', 'error');
  }
};
