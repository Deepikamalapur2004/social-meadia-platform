import { requireAuth, apiFetch, getCurrentUser, formatTimeAgo, showToast } from './main.js';

requireAuth();

const currentUser = getCurrentUser();
let activeChatUser = null;
let pollInterval = null;

document.addEventListener('DOMContentLoaded', () => {
  initSidebar();
  loadConversations();

  const urlParams = new URLSearchParams(window.location.search);
  const targetUserId = urlParams.get('userId');
  if (targetUserId) {
    initChatWithUser(targetUserId);
  }

  const sendForm = document.getElementById('sendMessageForm');
  if (sendForm) {
    sendForm.addEventListener('submit', handleSendMessage);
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

async function loadConversations() {
  const container = document.getElementById('conversationsContainer');
  if (!container) return;

  try {
    const data = await apiFetch('/messages/conversations');
    if (!data || data.length === 0) {
      container.innerHTML = '<p style="text-align:center; padding:20px; color:var(--text-muted); font-size:0.85rem;">No recent conversations.</p>';
      return;
    }

    container.innerHTML = data.map((conv) => {
      const other = conv.otherUser;
      if (!other) return '';
      const isActive = activeChatUser && activeChatUser._id === other._id;

      return `
        <div class="conversation-item ${isActive ? 'active' : ''}" onclick="selectConversation('${other._id}')">
          <img src="${other.profileImage || '/assets/avatar-placeholder.svg'}" class="avatar" style="width:42px; height:42px;">
          <div class="conversation-info">
            <div class="conversation-name">${other.name}</div>
            <div class="conversation-last-msg">${conv.lastMessage.text}</div>
          </div>
        </div>
      `;
    }).join('');
  } catch (err) {
    container.innerHTML = '<p style="color:red; text-align:center; padding:20px;">Failed to load conversations</p>';
  }
}

async function initChatWithUser(userId) {
  try {
    const res = await apiFetch(`/users/${userId}`);
    if (res && res.user) {
      activeChatUser = res.user;
      renderChatHeader();
      loadChatThread();
    }
  } catch (err) {
    showToast('Failed to load user chat', 'error');
  }
}

window.selectConversation = (userId) => {
  initChatWithUser(userId);
};

function renderChatHeader() {
  if (!activeChatUser) return;

  const header = document.getElementById('chatHeader');
  header.innerHTML = `
    <a href="/profile.html?id=${activeChatUser._id}" style="display:flex; align-items:center; gap:12px; text-decoration:none;">
      <img src="${activeChatUser.profileImage || '/assets/avatar-placeholder.svg'}" class="avatar" style="width:40px; height:40px;">
      <div>
        <div style="font-weight:700; color:var(--text-main); font-size:0.95rem;">${activeChatUser.name}</div>
        <div style="font-size:0.78rem; color:var(--text-muted);">@${activeChatUser.username}</div>
      </div>
    </a>
  `;

  document.getElementById('sendMessageForm').style.display = 'flex';
}

async function loadChatThread() {
  if (!activeChatUser) return;

  const stream = document.getElementById('chatMessagesStream');

  try {
    const messages = await apiFetch(`/messages/${activeChatUser._id}`);
    renderMessageList(messages || []);
  } catch (err) {
    stream.innerHTML = '<p style="color:red; text-align:center; padding:20px;">Failed to load messages</p>';
  }
}

function renderMessageList(messages) {
  const stream = document.getElementById('chatMessagesStream');

  if (messages.length === 0) {
    stream.innerHTML = `
      <div style="text-align:center; margin-top:80px; color:var(--text-muted);">
        <p style="font-size:0.9rem;">Say hello to <strong>${activeChatUser.name}</strong> 👋</p>
      </div>
    `;
    return;
  }

  stream.innerHTML = messages.map((m) => {
    const isMine = m.senderId === currentUser._id;
    return `
      <div class="message-bubble ${isMine ? 'sent' : 'received'}">
        <div>${m.text}</div>
        <div style="font-size: 0.65rem; opacity: 0.7; margin-top: 4px; text-align: right;">
          ${formatTimeAgo(m.createdAt)}
        </div>
      </div>
    `;
  }).join('');

  stream.scrollTop = stream.scrollHeight;
}

async function handleSendMessage(e) {
  e.preventDefault();
  if (!activeChatUser) return;

  const input = document.getElementById('messageInput');
  const text = input.value.trim();
  if (!text) return;

  input.value = '';

  try {
    const newMsg = await apiFetch('/messages', {
      method: 'POST',
      body: JSON.stringify({
        receiverId: activeChatUser._id,
        text,
      }),
    });

    if (newMsg) {
      loadChatThread();
      loadConversations();
    }
  } catch (err) {
    showToast('Failed to send message', 'error');
  }
}
