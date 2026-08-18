import { requireAuth, apiFetch, getCurrentUser, formatTimeAgo, showToast } from './main.js';

requireAuth();

const currentUser = getCurrentUser();
const urlParams = new URLSearchParams(window.location.search);
const profileUserId = urlParams.get('id') || (currentUser ? currentUser._id : null);

let loadedUser = null;
let loadedPosts = [];
let currentTab = 'posts';

document.addEventListener('DOMContentLoaded', () => {
  initSidebarUser();
  loadProfileData();
  loadSuggestedCreators();
  setupFormListeners();
});

function initSidebarUser() {
  if (!currentUser) return;
  const avatarEl = document.getElementById('sidebarAvatar');
  if (avatarEl) {
    avatarEl.src = currentUser.profileImage || '/assets/avatar-placeholder.svg';
    avatarEl.style.display = 'block';
  }
  const nameEl = document.getElementById('sidebarName');
  if (nameEl) nameEl.textContent = currentUser.name;
  const usernameEl = document.getElementById('sidebarUsername');
  if (usernameEl) usernameEl.textContent = `@${currentUser.username}`;
}

async function loadProfileData() {
  if (!profileUserId) return;

  try {
    const data = await apiFetch(`/users/${profileUserId}`);
    if (!data || !data.user) {
      showToast('User profile not found', 'error');
      return;
    }

    loadedUser = data.user;
    loadedPosts = data.posts || [];

    renderProfileHeader();
    renderPosts();
  } catch (err) {
    console.error('Error loading profile', err);
    showToast('Failed to load user profile', 'error');
  }
}

function renderProfileHeader() {
  if (!loadedUser) return;

  const profileCover = document.getElementById('profileCover');
  const profileAvatar = document.getElementById('profileAvatar');

  profileCover.src = loadedUser.coverImage || '';
  profileCover.style.display = loadedUser.coverImage ? 'block' : 'none';

  profileAvatar.src = loadedUser.profileImage || '/assets/avatar-placeholder.svg';
  profileAvatar.style.display = 'block';

  document.getElementById('profileName').textContent = loadedUser.name;
  document.getElementById('profileUsername').textContent = `@${loadedUser.username}`;
  document.getElementById('profileBio').textContent = loadedUser.bio || 'No bio provided yet.';

  document.getElementById('statPostsCount').textContent = loadedPosts.length;
  document.getElementById('statFollowersCount').textContent = loadedUser.followers ? loadedUser.followers.length : 0;
  document.getElementById('statFollowingCount').textContent = loadedUser.following ? loadedUser.following.length : 0;

  const isSelf = currentUser && currentUser._id === loadedUser._id;
  const actionContainer = document.getElementById('profileActionBtnContainer');

  if (isSelf) {
    actionContainer.innerHTML = `
      <button class="btn-secondary" onclick="openEditModal()">
        <i class="fa-solid fa-pen-to-square"></i> Edit Profile
      </button>
    `;
    document.getElementById('tabSavedPosts').style.display = 'inline-block';
  } else {
    const isFollowing = currentUser.following && currentUser.following.includes(loadedUser._id);
    actionContainer.innerHTML = `
      <div style="display: flex; gap: 8px;">
        <button class="${isFollowing ? 'btn-secondary' : 'btn-primary'}" id="profileFollowBtn" onclick="handleProfileFollowToggle()">
          ${isFollowing ? 'Following' : 'Follow'}
        </button>
        <a href="/messages.html?userId=${loadedUser._id}" class="btn-outline">
          <i class="fa-solid fa-paper-plane"></i> Message
        </a>
      </div>
    `;
    document.getElementById('tabSavedPosts').style.display = 'none';
  }
}

window.switchProfileTab = async (tab) => {
  currentTab = tab;
  document.getElementById('tabUserPosts').classList.toggle('active', tab === 'posts');
  document.getElementById('tabSavedPosts').classList.toggle('active', tab === 'saved');

  if (tab === 'saved') {
    const container = document.getElementById('profilePostsContainer');
    container.innerHTML = '<div class="spinner"></div>';
    try {
      const savedPosts = await apiFetch('/posts/saved');
      renderPostsList(savedPosts || []);
    } catch (err) {
      container.innerHTML = '<p style="color: red; text-align: center;">Failed to load saved posts</p>';
    }
  } else {
    renderPosts();
  }
};

function renderPosts() {
  renderPostsList(loadedPosts);
}

function renderPostsList(posts) {
  const container = document.getElementById('profilePostsContainer');
  if (!container) return;

  if (!posts || posts.length === 0) {
    container.innerHTML = `
      <div style="text-align: center; padding: 40px; color: var(--text-muted); background: var(--bg-card); border-radius: var(--radius-lg); border: 1px solid var(--border-color);">
        <i class="fa-solid fa-folder-open" style="font-size: 2.2rem; margin-bottom: 12px; color: var(--primary);"></i>
        <h3>No posts here yet</h3>
      </div>
    `;
    return;
  }

  container.innerHTML = posts.map((post) => renderPostCard(post)).join('');
}

function renderPostCard(post) {
  const isLiked = post.likes && post.likes.some((u) => (u._id || u) === currentUser._id);
  const isSaved = currentUser.savedPosts && currentUser.savedPosts.includes(post._id);

  const authorName = post.userId ? post.userId.name : 'User';
  const authorUsername = post.userId ? post.userId.username : 'user';
  const authorAvatar = post.userId ? post.userId.profileImage || '/assets/avatar-placeholder.svg' : '/assets/avatar-placeholder.svg';

  return `
    <div class="post-card" id="post-${post._id}">
      <div class="post-header">
        <div class="post-author">
          <img src="${authorAvatar}" class="avatar" alt="${authorName}">
          <div>
            <div class="post-author-name">${authorName}</div>
            <div class="post-author-username">@${authorUsername} • <span class="post-time">${formatTimeAgo(post.createdAt)}</span></div>
          </div>
        </div>
      </div>

      ${post.caption ? `<div class="post-caption">${post.caption}</div>` : ''}

      ${
        post.image
          ? `<div class="post-media">
              <img src="${post.image}" alt="Post Image">
             </div>`
          : ''
      }

      <div class="post-stats">
        <span><strong>${post.likes ? post.likes.length : 0}</strong> Likes</span>
        <span><strong>${post.comments ? post.comments.length : 0}</strong> Comments</span>
      </div>
    </div>
  `;
}

window.handleProfileFollowToggle = async () => {
  const btn = document.getElementById('profileFollowBtn');
  if (!btn || !loadedUser) return;

  const isFollowing = btn.textContent.trim() === 'Following';
  const endpoint = isFollowing ? `/users/unfollow/${loadedUser._id}` : `/users/follow/${loadedUser._id}`;

  try {
    const res = await apiFetch(endpoint, { method: 'PUT' });
    if (res) {
      if (isFollowing) {
        btn.textContent = 'Follow';
        btn.className = 'btn-primary';
        currentUser.following = currentUser.following.filter((id) => id !== loadedUser._id);
      } else {
        btn.textContent = 'Following';
        btn.className = 'btn-secondary';
        currentUser.following.push(loadedUser._id);
      }
      localStorage.setItem('social_app_user', JSON.stringify(currentUser));
      document.getElementById('statFollowersCount').textContent = res.followersCount;
      showToast(res.message);
    }
  } catch (err) {
    showToast('Failed to update follow status', 'error');
  }
};

window.openEditModal = () => {
  document.getElementById('editNameInput').value = loadedUser.name;
  document.getElementById('editUsernameInput').value = loadedUser.username;
  document.getElementById('editBioInput').value = loadedUser.bio || '';
  document.getElementById('editProfileImageInput').value = loadedUser.profileImage || '';
  document.getElementById('editCoverImageInput').value = loadedUser.coverImage || '';

  document.getElementById('editProfileImageFile').value = '';
  document.getElementById('editCoverImageFile').value = '';

  document.getElementById('editProfileModal').classList.add('active');
};

window.closeEditModal = () => {
  document.getElementById('editProfileModal').classList.remove('active');
};

function setupFormListeners() {
  const editForm = document.getElementById('editProfileForm');
  if (editForm) {
    const removeBtn = document.getElementById('removeProfileImageBtn');
    if (removeBtn) {
      removeBtn.addEventListener('click', () => {
        document.getElementById('editProfileImageInput').value = '';
        document.getElementById('editProfileImageFile').value = '';
        // reflect immediately in modal preview/avatar
        document.getElementById('profileAvatar').src = '/assets/avatar-placeholder.svg';
      });
    }
    editForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      const name = document.getElementById('editNameInput').value.trim();
      const username = document.getElementById('editUsernameInput').value.trim();
      const bio = document.getElementById('editBioInput').value.trim();
      const profileImage = document.getElementById('editProfileImageInput').value.trim();
      const coverImage = document.getElementById('editCoverImageInput').value.trim();

      const profileFile = document.getElementById('editProfileImageFile').files?.[0] || null;
      const coverFile = document.getElementById('editCoverImageFile').files?.[0] || null;

      const btn = document.getElementById('saveProfileBtn');
      btn.disabled = true;
      btn.textContent = 'Saving...';

      try {
        const payload = new FormData();
        payload.append('name', name);
        payload.append('username', username);
        payload.append('bio', bio);
        payload.append('profileImage', profileImage);
        payload.append('coverImage', coverImage);

        if (profileFile) {
          payload.append('profileImageFile', profileFile);
        }
        if (coverFile) {
          payload.append('coverImageFile', coverFile);
        }

        const res = await apiFetch('/users/edit', {
          method: 'PUT',
          body: payload,
        });

        if (res && res.user) {
          showToast('Profile updated!');
          localStorage.setItem('social_app_user', JSON.stringify(res.user));
          closeEditModal();
          window.location.reload();
        }
      } catch (err) {
        showToast(err.message || 'Failed to update profile', 'error');
      } finally {
        btn.disabled = false;
        btn.textContent = 'Save Changes';
      }
    });
  }
}

window.openConnectionsModal = (type) => {
  const modal = document.getElementById('connectionsModal');
  const title = document.getElementById('connectionsModalTitle');
  const container = document.getElementById('connectionsListContainer');

  title.textContent = type === 'followers' ? 'Followers' : 'Following';
  container.innerHTML = '<div class="spinner"></div>';
  modal.classList.add('active');

  const list = type === 'followers' ? loadedUser.followers : loadedUser.following;

  if (!list || list.length === 0) {
    container.innerHTML = `<p style="text-align:center; padding: 20px; color:var(--text-muted);">No ${type} found.</p>`;
    return;
  }

  container.innerHTML = list
    .map((u) => `
    <div class="user-list-item">
      <a href="/profile.html?id=${u._id}" class="user-list-info">
        <img src="${u.profileImage || '/assets/avatar-placeholder.svg'}" class="avatar" style="width: 38px; height: 38px;">
        <div>
          <div style="font-weight: 700; font-size: 0.88rem; color: var(--text-main);">${u.name}</div>
          <div style="font-size: 0.78rem; color: var(--text-muted);">@${u.username}</div>
        </div>
      </a>
    </div>
  `).join('');
};

window.closeConnectionsModal = () => {
  document.getElementById('connectionsModal').classList.remove('active');
};

async function loadSuggestedCreators() {
  const container = document.getElementById('profileSuggestedUsersContainer');
  if (!container) return;

  try {
    const users = await apiFetch('/users');
    if (!users) return;

    const filtered = users.filter((u) => u._id !== currentUser._id).slice(0, 4);
    container.innerHTML = filtered.map((u) => `
      <div class="user-list-item">
        <a href="/profile.html?id=${u._id}" class="user-list-info">
          <img src="${u.profileImage || '/assets/avatar-placeholder.svg'}" class="avatar" style="width:36px; height:36px;">
          <div>
            <div style="font-weight:700; font-size:0.85rem; color:var(--text-main);">${u.name}</div>
            <div style="font-size:0.75rem; color:var(--text-muted);">@${u.username}</div>
          </div>
        </a>
      </div>
    `).join('');
  } catch (err) {
    console.error('Failed to load creators', err);
  }
}
