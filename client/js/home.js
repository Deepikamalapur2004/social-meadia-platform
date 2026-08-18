import { requireAuth, apiFetch, getCurrentUser, formatTimeAgo, showToast } from './main.js';

requireAuth();

let currentFeedFilter = 'all';
let selectedFile = null;
const currentUser = getCurrentUser();

document.addEventListener('DOMContentLoaded', () => {
  initUserInfo();
  loadNotificationsCount();
  loadPosts();
  loadSuggestedUsers();
  setupEventListeners();
});

function initUserInfo() {
  if (!currentUser) return;

  const avatars = ['sidebarAvatar', 'createPostAvatar'];
  avatars.forEach((id) => {
    const el = document.getElementById(id);
    if (el) {
      el.src = currentUser.profileImage || '/assets/avatar-placeholder.svg';
    }
  });

  const nameEl = document.getElementById('sidebarName');
  if (nameEl) nameEl.textContent = currentUser.name;

  const usernameEl = document.getElementById('sidebarUsername');
  if (usernameEl) usernameEl.textContent = `@${currentUser.username}`;
}

async function loadNotificationsCount() {
  try {
    const notifications = await apiFetch('/notifications');
    if (notifications && Array.isArray(notifications)) {
      const unread = notifications.filter((n) => !n.isRead).length;
      const badge = document.getElementById('navBadge');
      if (badge) {
        if (unread > 0) {
          badge.textContent = unread;
          badge.style.display = 'inline-block';
        } else {
          badge.style.display = 'none';
        }
      }
    }
  } catch (err) {
    console.error('Failed to load notifications count', err);
  }
}

function setupEventListeners() {
  // Image Upload Preview
  const imageInput = document.getElementById('postImageInput');
  const previewContainer = document.getElementById('imagePreviewContainer');
  const previewImg = document.getElementById('imagePreview');
  const removeBtn = document.getElementById('removePreviewBtn');

  if (imageInput) {
    imageInput.addEventListener('change', (e) => {
      const file = e.target.files[0];
      if (file) {
        selectedFile = file;
        const reader = new FileReader();
        reader.onload = (event) => {
          previewImg.src = event.target.result;
          previewContainer.style.display = 'block';
        };
        reader.readAsDataURL(file);
      }
    });
  }

  if (removeBtn) {
    removeBtn.addEventListener('click', () => {
      selectedFile = null;
      if (imageInput) imageInput.value = '';
      previewContainer.style.display = 'none';
      previewImg.src = '';
    });
  }

  // Create Post Submit
  const submitBtn = document.getElementById('submitPostBtn');
  if (submitBtn) {
    submitBtn.addEventListener('click', handleCreatePost);
  }

  // Right sidebar search
  const searchInput = document.getElementById('rightSidebarSearch');
  if (searchInput) {
    let timeout;
    searchInput.addEventListener('input', (e) => {
      clearTimeout(timeout);
      timeout = setTimeout(() => {
        loadPosts(e.target.value.trim());
      }, 400);
    });
  }
}

window.setFeedFilter = (filter) => {
  currentFeedFilter = filter;
  ['tabAll', 'tabFollowing', 'tabPopular'].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.classList.remove('active');
  });

  if (filter === 'all') document.getElementById('tabAll')?.classList.add('active');
  if (filter === 'following') document.getElementById('tabFollowing')?.classList.add('active');
  if (filter === 'popular') document.getElementById('tabPopular')?.classList.add('active');

  loadPosts();
};

async function handleCreatePost() {
  const captionInput = document.getElementById('postCaption');
  const caption = captionInput ? captionInput.value.trim() : '';
  const submitBtn = document.getElementById('submitPostBtn');

  if (!caption && !selectedFile) {
    return showToast('Please enter a caption or attach an image', 'error');
  }

  submitBtn.disabled = true;
  submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Posting...';

  try {
    const formData = new FormData();
    formData.append('caption', caption);
    if (selectedFile) {
      formData.append('image', selectedFile);
    }

    const newPost = await apiFetch('/posts', {
      method: 'POST',
      body: formData,
    });

    if (newPost) {
      showToast('Post created successfully!');
      captionInput.value = '';
      document.getElementById('removePreviewBtn')?.click();
      loadPosts();
    }
  } catch (err) {
    showToast(err.message || 'Error creating post', 'error');
  } finally {
    submitBtn.disabled = false;
    submitBtn.innerHTML = 'Post';
  }
}

async function loadPosts(searchQuery = '') {
  const container = document.getElementById('postsFeedContainer');
  if (!container) return;

  container.innerHTML = '<div class="spinner"></div>';

  try {
    let url = `/posts?filter=${currentFeedFilter}`;
    if (searchQuery) {
      url += `&search=${encodeURIComponent(searchQuery)}`;
    }

    const posts = await apiFetch(url);

    if (!posts || posts.length === 0) {
      container.innerHTML = `
        <div style="text-align: center; padding: 40px; color: var(--text-muted); background: var(--bg-card); border-radius: var(--radius-lg); border: 1px solid var(--border-color);">
          <i class="fa-solid fa-clone" style="font-size: 2.5rem; margin-bottom: 12px; color: var(--primary);"></i>
          <h3>No posts found</h3>
          <p style="font-size: 0.88rem;">Be the first to share something with the community!</p>
        </div>
      `;
      return;
    }

    container.innerHTML = posts.map((post) => renderPostCard(post)).join('');
  } catch (err) {
    container.innerHTML = `<p style="color: #EF4444; text-align: center;">Failed to load feed</p>`;
  }
}

function renderPostCard(post) {
  const isLiked = post.likes && post.likes.some((u) => (u._id || u) === currentUser._id);
  const isSaved = currentUser.savedPosts && currentUser.savedPosts.includes(post._id);
  const isOwner = post.userId && (post.userId._id || post.userId) === currentUser._id;

  const authorName = post.userId ? post.userId.name : 'Deleted User';
  const authorUsername = post.userId ? post.userId.username : 'unknown';
  const authorAvatar = post.userId ? post.userId.profileImage : '';
  const authorId = post.userId ? (post.userId._id || post.userId) : '#';

  return `
    <div class="post-card" id="post-${post._id}">
      <div class="post-header">
        <a href="/profile.html?id=${authorId}" class="post-author">
          <img src="${authorAvatar || '/assets/avatar-placeholder.svg'}" class="avatar" alt="${authorName}">
          <div>
            <div class="post-author-name">${authorName}</div>
            <div class="post-author-username">@${authorUsername} • <span class="post-time">${formatTimeAgo(post.createdAt)}</span></div>
          </div>
        </a>
        ${
          isOwner
            ? `<button class="post-options-btn" onclick="deletePost('${post._id}')" title="Delete Post">
                <i class="fa-solid fa-trash"></i>
               </button>`
            : ''
        }
      </div>

      ${post.caption ? `<div class="post-caption">${post.caption}</div>` : ''}

      ${
        post.image
          ? `<div class="post-media">
              <img src="${post.image}" alt="Post Image" loading="lazy">
             </div>`
          : ''
      }

      <div class="post-stats">
        <span><strong id="likes-count-${post._id}">${post.likes ? post.likes.length : 0}</strong> Likes</span>
        <span><strong id="comments-count-${post._id}">${post.comments ? post.comments.length : 0}</strong> Comments</span>
      </div>

      <div class="post-actions">
        <button class="post-action-btn ${isLiked ? 'liked' : ''}" id="like-btn-${post._id}" onclick="toggleLike('${post._id}')">
          <i class="${isLiked ? 'fa-solid' : 'fa-regular'} fa-heart"></i>
          <span>Like</span>
        </button>
        <button class="post-action-btn" onclick="toggleCommentsSection('${post._id}')">
          <i class="fa-regular fa-comment"></i>
          <span>Comment</span>
        </button>
        <button class="post-action-btn ${isSaved ? 'saved' : ''}" id="save-btn-${post._id}" onclick="toggleSave('${post._id}')">
          <i class="${isSaved ? 'fa-solid' : 'fa-regular'} fa-bookmark"></i>
          <span>Save</span>
        </button>
      </div>

      <!-- Comment Section -->
      <div class="comments-container" id="comments-sec-${post._id}" style="display: none;">
        <div class="comment-list" id="comment-list-${post._id}">
          ${renderCommentsList(post.comments || [], post._id)}
        </div>
        <form class="add-comment-form" onsubmit="submitComment(event, '${post._id}')">
          <input type="text" class="comment-input" id="comment-input-${post._id}" placeholder="Write a comment..." required>
          <button type="submit" class="btn-primary" style="padding: 6px 16px; font-size: 0.8rem;">Send</button>
        </form>
      </div>
    </div>
  `;
}

function renderCommentsList(comments, postId) {
  if (comments.length === 0) {
    return `<p style="font-size: 0.8rem; color: var(--text-light); text-align: center; margin: 8px 0;">No comments yet. Start the conversation!</p>`;
  }

  return comments
    .map((c) => {
      const isCommentOwner = c.userId && (c.userId._id || c.userId) === currentUser._id;
      const uName = c.userId ? c.userId.name : 'User';
      const uAvatar = c.userId ? c.userId.profileImage : '';

      return `
        <div class="comment-item" id="comment-${c._id}">
          <img src="${uAvatar || '/assets/avatar-placeholder.svg'}" class="avatar" style="width: 28px; height: 28px;" alt="${uName}">
          <div class="comment-content">
            <span class="comment-user">${uName}</span>
            <span class="comment-text">${c.text}</span>
            <div class="comment-time">${formatTimeAgo(c.createdAt)}</div>
          </div>
          ${
            isCommentOwner
              ? `<button class="comment-delete-btn" onclick="deleteComment('${c._id}', '${postId}')" title="Delete Comment">
                  <i class="fa-solid fa-xmark"></i>
                 </button>`
              : ''
          }
        </div>
      `;
    })
    .join('');
}

window.toggleLike = async (postId) => {
  const btn = document.getElementById(`like-btn-${postId}`);
  const countEl = document.getElementById(`likes-count-${postId}`);
  if (!btn || !countEl) return;

  const isLiked = btn.classList.contains('liked');
  const endpoint = isLiked ? `/posts/unlike/${postId}` : `/posts/like/${postId}`;

  try {
    const res = await apiFetch(endpoint, { method: 'PUT' });
    if (res) {
      if (isLiked) {
        btn.classList.remove('liked');
        btn.querySelector('i').className = 'fa-regular fa-heart';
      } else {
        btn.classList.add('liked');
        btn.querySelector('i').className = 'fa-solid fa-heart';
      }
      countEl.textContent = res.count;
    }
  } catch (err) {
    showToast('Failed to update like status', 'error');
  }
};

window.toggleSave = async (postId) => {
  const btn = document.getElementById(`save-btn-${postId}`);
  if (!btn) return;

  try {
    const res = await apiFetch(`/posts/save/${postId}`, { method: 'PUT' });
    if (res) {
      if (res.isSaved) {
        btn.classList.add('saved');
        btn.querySelector('i').className = 'fa-solid fa-bookmark';
        showToast('Post saved to bookmarks');
      } else {
        btn.classList.remove('saved');
        btn.querySelector('i').className = 'fa-regular fa-bookmark';
        showToast('Post removed from saved');
      }
      currentUser.savedPosts = res.savedPosts;
      localStorage.setItem('social_app_user', JSON.stringify(currentUser));
    }
  } catch (err) {
    showToast('Failed to save post', 'error');
  }
};

window.toggleCommentsSection = (postId) => {
  const sec = document.getElementById(`comments-sec-${postId}`);
  if (sec) {
    sec.style.display = sec.style.display === 'none' ? 'block' : 'none';
  }
};

window.submitComment = async (event, postId) => {
  event.preventDefault();
  const input = document.getElementById(`comment-input-${postId}`);
  const text = input ? input.value.trim() : '';

  if (!text) return;

  try {
    const newComment = await apiFetch(`/comments/${postId}`, {
      method: 'POST',
      body: JSON.stringify({ text }),
    });

    if (newComment) {
      input.value = '';
      loadPosts(); // Refresh post to show new comment
      showToast('Comment added!');
    }
  } catch (err) {
    showToast('Error posting comment', 'error');
  }
};

window.deleteComment = async (commentId, postId) => {
  if (!confirm('Are you sure you want to delete this comment?')) return;

  try {
    await apiFetch(`/comments/${commentId}`, { method: 'DELETE' });
    document.getElementById(`comment-${commentId}`)?.remove();
    showToast('Comment deleted');
  } catch (err) {
    showToast('Error deleting comment', 'error');
  }
};

window.deletePost = async (postId) => {
  if (!confirm('Are you sure you want to delete this post?')) return;

  try {
    await apiFetch(`/posts/${postId}`, { method: 'DELETE' });
    document.getElementById(`post-${postId}`)?.remove();
    showToast('Post deleted');
  } catch (err) {
    showToast('Error deleting post', 'error');
  }
};

async function loadSuggestedUsers() {
  const container = document.getElementById('suggestedUsersContainer');
  if (!container) return;

  try {
    const users = await apiFetch('/users');
    if (!users || users.length === 0) {
      container.innerHTML = '<p style="font-size:0.8rem; color:var(--text-muted);">No suggestions available.</p>';
      return;
    }

    const filtered = users.filter((u) => u._id !== currentUser._id).slice(0, 5);

    container.innerHTML = filtered
      .map((u) => {
        const isFollowing = currentUser.following && currentUser.following.includes(u._id);
        return `
        <div class="user-list-item">
          <a href="/profile.html?id=${u._id}" class="user-list-info">
            <img src="${u.profileImage || '/assets/avatar-placeholder.svg'}" class="avatar" style="width: 38px; height: 38px;" alt="${u.name}">
            <div>
              <div style="font-weight: 700; font-size: 0.85rem; color: var(--text-main);">${u.name}</div>
              <div style="font-size: 0.75rem; color: var(--text-muted);">@${u.username}</div>
            </div>
          </a>
          <button class="${isFollowing ? 'btn-secondary' : 'btn-outline'}" 
                  style="padding: 4px 12px; font-size: 0.75rem;"
                  onclick="toggleFollowUser('${u._id}', this)">
            ${isFollowing ? 'Following' : 'Follow'}
          </button>
        </div>
      `;
      })
      .join('');
  } catch (err) {
    console.error('Failed to load suggested users', err);
  }
}

window.toggleFollowUser = async (userId, buttonEl) => {
  const isFollowing = buttonEl.textContent.trim() === 'Following';
  const endpoint = isFollowing ? `/users/unfollow/${userId}` : `/users/follow/${userId}`;

  try {
    const res = await apiFetch(endpoint, { method: 'PUT' });
    if (res) {
      if (isFollowing) {
        buttonEl.textContent = 'Follow';
        buttonEl.className = 'btn-outline';
        currentUser.following = currentUser.following.filter((id) => id !== userId);
      } else {
        buttonEl.textContent = 'Following';
        buttonEl.className = 'btn-secondary';
        currentUser.following.push(userId);
      }
      localStorage.setItem('social_app_user', JSON.stringify(currentUser));
      showToast(res.message);
    }
  } catch (err) {
    showToast('Failed to change follow state', 'error');
  }
};
