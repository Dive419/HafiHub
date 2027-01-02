const API_URL = 'https://hafihub-service.onrender.com/api';

const token = sessionStorage.getItem('hafihub_token');

let currentUser = null;
let contacts = [];
let selectedUserId = null;
let refreshTimer = null;

try {
    currentUser = JSON.parse(
        sessionStorage.getItem('hafihub_user') || 'null'
    );
} catch {
    currentUser = null;
}

// DOM ELEMENTS
const contactsList = document.getElementById('contactsList');
const contactSearch = document.getElementById('contactSearch');
const chatMessages = document.getElementById('chatMessages');
const emptyChat = document.getElementById('emptyChat');
const activeChat = document.getElementById('activeChat');
const messageForm = document.getElementById('messageForm');
const messageInput = document.getElementById('messageInput');
const messageStatus = document.getElementById('messageStatus');

// AUTHENTICATION
if (!token || !currentUser) {
    window.location.href = 'login.html';
}

// API REQUEST
async function apiRequest(endpoint, options = {}) {
    const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
            ...options.headers
        }
    });

    let data;

    try {
        data = await response.json();
    } catch {
        throw new Error('Invalid server response.');
    }

    if (response.status === 401) {
        sessionStorage.removeItem('hafihub_token');
        sessionStorage.removeItem('hafihub_user');
        window.location.href = 'login.html';

        throw new Error('Session expired. Please login again.');
    }

    if (!response.ok) {
        throw new Error(data.message || 'Something went wrong.');
    }

    return data;
}

// LOAD CONTACTS
async function loadContacts() {
    try {
        const data = await apiRequest('/messages/contacts');

        contacts = data.users || [];

        document.getElementById('totalContacts').textContent =
            `${contacts.length} contacts`;

        renderContacts(contacts);

    } catch (error) {
        contactsList.textContent = error.message;
        console.error('Load contacts:', error);
    }
}

// DISPLAY CONTACTS
function renderContacts(users) {
    contactsList.innerHTML = '';

    if (!users.length) {
        contactsList.textContent = 'No contacts found.';
        return;
    }

    users.forEach(user => {
        const item = document.createElement('div');
        item.className = 'contact-item';

        if (Number(user.id) === Number(selectedUserId)) {
            item.classList.add('selected');
        }

        const avatar = document.createElement('div');
        avatar.className = 'user-avatar';
        avatar.textContent =
            (user.full_name || 'U').charAt(0).toUpperCase();

        const details = document.createElement('div');
        details.className = 'contact-details';

        const name = document.createElement('h4');
        name.textContent = user.full_name || 'Unknown user';

        const preview = document.createElement('p');
        preview.textContent = user.last_message || user.email || '';

        const role = document.createElement('span');
        role.className = 'contact-role';
        role.textContent = user.role || 'User';

        const status = document.createElement('div');

        // Backend currently does not return last_seen.
        status.className = 'offline-status';
        status.textContent = 'Offline';

        details.append(name, preview, role, status);
        item.append(avatar, details);

        if (Number(user.unread_count) > 0) {
            const badge = document.createElement('span');
            badge.className = 'unread-badge';
            badge.textContent = user.unread_count;
            item.appendChild(badge);
        }

        item.addEventListener('click', () => {
            openConversation(user);
        });

        contactsList.appendChild(item);
    });
}

// OPEN CONVERSATION
async function openConversation(user) {
    selectedUserId = Number(user.id);

    emptyChat.classList.add('hidden');
    activeChat.classList.remove('hidden');

    document.getElementById('chatUserName').textContent =
        user.full_name;

    document.getElementById('chatUserRole').textContent =
        user.role;

    document.getElementById('chatAvatar').textContent =
        user.full_name.charAt(0).toUpperCase();

    renderContacts(
        contacts.filter(item =>
            item.full_name.toLowerCase().includes(
                contactSearch.value.toLowerCase()
            ) ||
            item.role.toLowerCase().includes(
                contactSearch.value.toLowerCase()
            )
        )
    );

    await loadConversation();

    messageInput.focus();
}

// LOAD CONVERSATION
async function loadConversation() {
    if (!selectedUserId) return;

    try {
        const data = await apiRequest(
            `/messages/${selectedUserId}`
        );

        chatMessages.innerHTML = '';

        (data.messages || []).forEach(message => {
            const bubble = document.createElement('div');
            bubble.className = 'message-bubble';

            const isSent =
                Number(message.sender_id) === Number(currentUser.id);

            bubble.classList.add(
                isSent ? 'sent' : 'received'
            );

            const content = document.createElement('div');
            content.textContent = message.message;

            const time = document.createElement('span');
            time.className = 'message-time';

            time.textContent = new Date(
                message.created_at
            ).toLocaleString();

            bubble.append(content, time);
            chatMessages.appendChild(bubble);
        });

        chatMessages.scrollTop = chatMessages.scrollHeight;

        await apiRequest(
            `/messages/${selectedUserId}/read`,
            { method: 'PUT' }
        );

        loadUnreadCount();

    } catch (error) {
        chatMessages.textContent = error.message;
        console.error('Load conversation:', error);
    }
}

// SEND MESSAGE
messageForm.addEventListener('submit', async event => {
    event.preventDefault();

    const message = messageInput.value.trim();

    if (!message || !selectedUserId) return;

    const sendButton = document.getElementById('sendMessageBtn');

    sendButton.disabled = true;
    messageStatus.textContent = 'Sending...';

    try {
        await apiRequest('/messages/send', {
            method: 'POST',
            body: JSON.stringify({
                receiver_id: selectedUserId,
                message
            })
        });

        messageInput.value = '';
        messageStatus.textContent = '';

        await loadConversation();
        await loadContacts();

    } catch (error) {
        messageStatus.textContent = error.message;
    } finally {
        sendButton.disabled = false;
    }
});

// SEARCH CONTACTS
contactSearch.addEventListener('input', () => {
    const search = contactSearch.value.toLowerCase();

    const filtered = contacts.filter(user =>
        user.full_name.toLowerCase().includes(search) ||
        user.role.toLowerCase().includes(search)
    );

    renderContacts(filtered);
});

// UNREAD COUNT
async function loadUnreadCount() {
    try {
        const data = await apiRequest('/messages/unread-count');

        document.getElementById('navUnreadCount').textContent =
            Number(data.unread_count) > 0
                ? `(${data.unread_count})`
                : '';

    } catch (error) {
        console.error('Unread count:', error);
    }
}

// LOGOUT
const logoutBtn = document.getElementById('logoutBtn');

if (logoutBtn) {
    logoutBtn.addEventListener('click', event => {
        event.preventDefault();

        sessionStorage.removeItem('hafihub_token');
        sessionStorage.removeItem('hafihub_user');

        window.location.href = 'login.html';
    });
}

// INITIAL LOAD
async function initializeMessages() {
    await loadContacts();
    await loadUnreadCount();
}

initializeMessages();

// AUTO REFRESH
refreshTimer = setInterval(async () => {
    await loadContacts();
    await loadUnreadCount();

    if (selectedUserId) {
        await loadConversation();
    }
}, 10000);